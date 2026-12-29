import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  closeSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { resolveCredentialHandle } from "../../src/bridge/credentials.ts";
import {
  createInitialLedger,
  loadCursorLedger,
  stepDriveChangesPage,
  stepGmailHistoryPage,
} from "../../src/bridge/cursor.ts";
import {
  b64url,
  buildHozonAttachmentArtifact,
  generateX25519Keypair,
  openBytes,
  openOtegamiEnvelopeBundle,
  unb64url,
  utf8,
} from "../../src/bridge/envelope.ts";
import {
  assertAllowedGoogleEndpoint,
  assertNoSecretArgv,
  assertNoSecretLeakage,
  evaluateGate,
  validateCredentialHandle,
} from "../../src/bridge/gate.ts";
import { planIngest, syncIngest } from "../../src/bridge/pipeline.ts";
import { extractKotobaLinearCandidate } from "../../src/bridge/triage.ts";
import {
  REQUIRED_ATTESTATIONS,
  type OfflineFixtureBundle,
} from "../../src/bridge/types.ts";

const testDir = import.meta.dirname;
const repoRoot = join(testDir, "..", "..");
const fixturePath = join(testDir, "fixtures", "synthetic-two-account.json");
const attestationsPath = join(testDir, "fixtures", "synthetic-attestations.json");
const cliPath = join(repoRoot, "src", "bridge", "cli.ts");

const FULL_ATTESTATIONS = Object.fromEntries(
  REQUIRED_ATTESTATIONS.map((key) => [key, true]),
) as Record<string, boolean>;

const FORBIDDEN_CANARIES = [
  "SYNTHETIC_CRUISE_BODY_SECRET_CANARY_4778",
  "SYNTHETIC_CRUISE_SUBJ_CANARY_4778",
  "SYNTHETIC_CRUISE_SNIPPET_CANARY_4778",
  "SYNTHETIC_CRUISE_PDF_CANARY_4778",
  "SYNTHETIC_LINKEDIN_BODY_CANARY_4778",
  "SYNTHETIC_LINKEDIN_SUBJ_CANARY_4778",
  "SYNTHETIC_LINKEDIN_SNIPPET_CANARY_4778",
  "SYNTHETIC_NEWSLETTER_CANARY_4778",
  "SYNTHETIC_NEWSLETTER_SUBJ_CANARY_4778",
  "SYNTHETIC_WORK_ACTION_CANARY_4778",
  "SYNTHETIC_WORK_SUBJ_CANARY_4778",
  "SYNTHETIC_BILLING_CANARY_4778",
  "SYNTHETIC_BILLING_SUBJ_CANARY_4778",
  "SYNTHETIC_INVOICE_PDF_CANARY_4778",
  "SYNTHETIC_SECURITY_CANARY_4778",
  "SYNTHETIC_SECURITY_SUBJ_CANARY_4778",
  "ya29.synthetic_canary_token_never_leak_99999999",
  "owner-demo@example.invalid",
  "work-demo@example.invalid",
  "bookings@marina-cruise.example",
  "messages-noreply@linkedin.com",
  "ops@partner-vendor.example",
  "billing@cloud-infra.example",
  "security@vault-demo.example",
];

function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), "awai-4778-bridge-"));
  return fn(dir).finally(() => rmSync(dir, { recursive: true, force: true }));
}

function listFilesRecursive(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...listFilesRecursive(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

describe("AWAI-4778 / AWAI-2963 / JUN-385 Google Workspace Ingest Bridge", () => {
  it("advances 2-account cursors incrementally and replays idempotently", async () => {
    await withTempDir(async (dir) => {
      const kp = await generateX25519Keypair();
      const ledgerPath = join(dir, "cursor-ledger.json");
      const outDir = join(dir, "out");
      const now1 = "2026-12-29T08:00:00.000Z";

      const plan = await planIngest({
        mode: "fixture",
        fixturePath,
        ledgerPath,
        attestations: FULL_ATTESTATIONS,
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        nowIso: now1,
      });
      assert.equal(plan.ok, true);
      assert.equal(plan.executionMode, "VALIDATE_ONLY");
      assert.equal(plan.plannedNewMessages, 6);
      assert.equal(plan.skippedDuplicates, 0);
      assert.equal(plan.plannedDriveFiles, 2);

      const sync1 = await syncIngest({
        mode: "fixture",
        fixturePath,
        ledgerPath,
        outDir,
        attestations: FULL_ATTESTATIONS,
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        expectedValidationDigest: plan.validationDigest,
        nowIso: now1,
      });
      assert.equal(sync1.ok, true);
      assert.equal(sync1.newMessages, 6);
      assert.equal(sync1.skippedDuplicates, 0);
      assert.equal(sync1.ledgerUpdated, true);

      const ledger1 = loadCursorLedger(ledgerPath, now1);
      assert.equal(ledger1.gmail.personal.historyId, "1001");
      assert.equal(ledger1.gmail.work.historyId, "2001");
      assert.equal(ledger1.drive.personal.pageToken, "drive-pers-start-2");
      assert.equal(ledger1.drive.work.pageToken, "drive-work-start-2");
      assert.equal(Object.keys(ledger1.seen).length, 6);

      // Replay identical fixture: idempotent, 0 new messages, 6 skipped duplicates.
      const replay = await syncIngest({
        mode: "fixture",
        fixturePath,
        ledgerPath,
        outDir: join(dir, "out-replay"),
        attestations: FULL_ATTESTATIONS,
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        nowIso: "2026-12-29T08:05:00.000Z",
      });
      assert.equal(replay.ok, true);
      assert.equal(replay.newMessages, 0);
      assert.equal(replay.skippedDuplicates, 6);

      const ledgerAfterReplay = loadCursorLedger(ledgerPath, now1);
      assert.equal(ledgerAfterReplay.gmail.personal.historyId, "1001");
      assert.equal(ledgerAfterReplay.gmail.work.historyId, "2001");

      // Page 2 adds 1 new message on work account only.
      const page2: OfflineFixtureBundle = {
        accounts: {
          work: {
            gmail: {
              status: 200,
              body: {
                historyId: "2002",
                history: [
                  {
                    id: "2001",
                    messagesAdded: [{ message: { id: "m-work-page2", threadId: "t-work-p2" } }],
                  },
                ],
              },
              fetchedMessages: {
                "m-work-page2": {
                  id: "m-work-page2",
                  threadId: "t-work-p2",
                  labelIds: ["INBOX"],
                  internalDate: "1798552800000",
                  payload: {
                    mimeType: "text/plain",
                    headers: [
                      { name: "From", "value": "Ops <ops@example.com>" },
                      { name: "Subject", "value": "Follow-up KOTOBA-42" },
                    ],
                    body: { data: b64url(utf8("Please review KOTOBA-42")) },
                  },
                },
              },
            },
          },
        },
      };
      const sync2 = await syncIngest({
        mode: "fixture",
        fixture: page2,
        ledgerPath,
        attestations: FULL_ATTESTATIONS,
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        nowIso: "2026-12-29T08:10:00.000Z",
      });
      assert.equal(sync2.ok, true);
      assert.equal(sync2.newMessages, 1);
      assert.equal(sync2.triageRecords[0].linearLinkCandidate, "KOTOBA-42");

      const ledger2 = loadCursorLedger(ledgerPath, now1);
      assert.equal(ledger2.gmail.personal.historyId, "1001");
      assert.equal(ledger2.gmail.work.historyId, "2002");
      assert.equal(Object.keys(ledger2.seen).length, 7);
    });
  });

  it("holds cursor on missing fetched stubs, mid-run nextPageToken, partial writes, and marks 404/410 expired", async () => {
    const emptySeen = {};
    const partial = stepGmailHistoryPage(
      {
        status: 200,
        body: {
          historyId: "99",
          history: [
            {
              messagesAdded: [
                { message: { id: "m1" } },
                { message: { id: "m2" } },
              ],
            },
          ],
        },
        fetchedMessages: { m1: { id: "m1" } },
      },
      "personal",
      emptySeen,
    );
    assert.equal(partial.outcome, "unmeasured");
    assert.match(partial.note ?? "", /1 of 2/);
    assert.equal(partial.incrementalHistoryId, null);

    const midPage = stepGmailHistoryPage(
      {
        status: 200,
        body: {
          historyId: "100",
          nextPageToken: "next-tok",
          history: [{ messagesAdded: [{ message: { id: "m1" } }] }],
        },
        fetchedMessages: { m1: { id: "m1" } },
      },
      "personal",
      emptySeen,
    );
    assert.equal(midPage.outcome, "synced");
    assert.equal(midPage.nextPageToken, "next-tok");
    assert.equal(midPage.incrementalHistoryId, null);

    const driveMid = stepDriveChangesPage(
      { status: 200, body: { nextPageToken: "d-next", changes: [] } },
      "work",
    );
    assert.equal(driveMid.nextPageToken, "d-next");
    assert.equal(driveMid.incrementalPageToken, null);

    const g404 = stepGmailHistoryPage({ status: 404, body: {} }, "personal", emptySeen);
    assert.equal(g404.outcome, "failed");
    assert.equal(g404.resyncRequired, true);

    const d410 = stepDriveChangesPage({ status: 410, body: {} }, "work");
    assert.equal(d410.outcome, "failed");
    assert.equal(d410.resyncRequired, true);

    // Partial sink write holds cursor without updating ledger file.
    await withTempDir(async (dir) => {
      const kp = await generateX25519Keypair();
      const ledgerPath = join(dir, "ledger.json");
      const res = await syncIngest({
        mode: "fixture",
        fixturePath,
        ledgerPath,
        attestations: FULL_ATTESTATIONS,
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        nowIso: "2026-12-29T08:00:00.000Z",
        sinkWriter: ({ bundles }) => ({
          plannedCount: bundles.length + 1,
          persistedCount: 0,
        }),
      });
      assert.equal(res.ok, false);
      assert.equal(res.heldReason, "partial-write");
      assert.equal(res.ledgerUpdated, false);
      const ledger = loadCursorLedger(ledgerPath, "2026-12-29T08:00:00.000Z");
      assert.equal(ledger.gmail.personal.historyId, null);
    });

    // 404/410 persists expired state + resyncRequired=true.
    await withTempDir(async (dir) => {
      const kp = await generateX25519Keypair();
      const ledgerPath = join(dir, "ledger-exp.json");
      const expiredFixture: OfflineFixtureBundle = {
        accounts: {
          personal: { gmail: { status: 404, body: {} } },
          work: { drive: { status: 410, body: {} } },
        },
      };
      const res = await syncIngest({
        mode: "fixture",
        fixture: expiredFixture,
        ledgerPath,
        attestations: FULL_ATTESTATIONS,
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        nowIso: "2026-12-29T08:00:00.000Z",
      });
      assert.equal(res.ok, false);
      const ledger = loadCursorLedger(ledgerPath, "2026-12-29T08:00:00.000Z");
      assert.equal(ledger.gmail.personal.state, "expired");
      assert.equal(ledger.gmail.personal.resyncRequired, true);
      assert.equal(ledger.drive.work.state, "expired");
      assert.equal(ledger.drive.work.resyncRequired, true);
    });
  });

  it("classifies cruise ticket, unread LinkedIn, billing, security, newsletter, and Kotoba-only Linear links", async () => {
    const kp = await generateX25519Keypair();
    const res = await syncIngest({
      mode: "fixture",
      fixturePath,
      attestations: FULL_ATTESTATIONS,
      recipientPubB64url: kp.pubB64url,
      recipientId: kp.didKey,
      nowIso: "2026-12-29T08:00:00.000Z",
      forbiddenPlaintextMarkers: FORBIDDEN_CANARIES,
    });
    assert.equal(res.ok, true);

    const byDomain = new Map(res.triageRecords.map((r) => [r.senderDomain, r]));

    // Marina cruise ticket
    const cruise = byDomain.get("marina-cruise.example");
    assert.ok(cruise);
    assert.equal(cruise.account, "personal");
    assert.equal(cruise.category, "travel-ticket");
    assert.equal(cruise.deadline, "2027-01-15T09:30:00.000Z");
    assert.equal(cruise.suggestedApp, "yotei");
    assert.equal(cruise.requiresOwner, true);
    assert.equal(cruise.attachmentCount, 1);
    assert.equal(cruise.wsjf.status, "unmeasured");
    assert.equal(cruise.wsjf.score, null);
    assert.equal(cruise.wsjf.userBusinessValue, null);
    assert.equal(cruise.wsjf.timeCriticality, null);
    assert.equal(cruise.wsjf.riskReductionOpportunityEnablement, null);
    assert.equal(cruise.wsjf.jobSize, null);
    assert.equal(cruise.tayoriProjection.providerKind, "kagi_gmail");
    assert.equal(cruise.tayoriProjection.sealedAdr0046, true);
    assert.equal(cruise.tayoriProjection.ciphertextCid, cruise.otegamiEnvelopeCid);

    const cruiseAtt = res.hozonManifests.find((m) => m.attachmentId === "att-cruise-pdf-1");
    assert.ok(cruiseAtt);
    assert.match(cruiseAtt.sha256, /^[0-9a-f]{64}$/);
    assert.ok(cruiseAtt.sizeBytes > 0);
    assert.match(cruiseAtt.sealedRef, /^hozon:\/\/personal\/.+#cid:b[a-z2-7]+$/);
    assert.equal(cruiseAtt.sourceMessageDigest, cruise.messageDigestId);

    // Unread LinkedIn notice
    const li = byDomain.get("linkedin.com");
    assert.ok(li);
    assert.equal(li.category, "social");
    assert.equal(li.unreadBody, true);
    assert.equal(li.suggestedApp, "otegami");
    assert.equal(li.requiresOwner, false);
    assert.equal(li.wsjf.status, "unmeasured");
    assert.equal(li.wsjf.score, null);

    // Newsletter
    const news = byDomain.get("tech-digest.example");
    assert.ok(news);
    assert.equal(news.category, "newsletter");
    assert.equal(news.requiresOwner, false);
    assert.equal(news.suggestedApp, "otegami");
    assert.equal(news.linearLinkCandidate, null);

    // Work action required
    const action = byDomain.get("partner-vendor.example");
    assert.ok(action);
    assert.equal(action.category, "action-required");
    assert.equal(action.deadline, "2027-01-20");
    assert.equal(action.suggestedApp, "linear");
    assert.equal(action.requiresOwner, true);
    assert.equal(action.linearLinkCandidate, "AWAI-4778");

    // Work billing with attachment
    const billing = byDomain.get("cloud-infra.example");
    assert.ok(billing);
    assert.equal(billing.category, "billing");
    assert.equal(billing.deadline, "2027-01-31");
    assert.equal(billing.suggestedApp, "hozon");
    assert.equal(billing.requiresOwner, true);

    // Work security alert
    const sec = byDomain.get("vault-demo.example");
    assert.ok(sec);
    assert.equal(sec.category, "security");
    assert.equal(sec.suggestedApp, "otegami");
    assert.equal(sec.requiresOwner, true);

    // Kotoba-only Linear link filter (never MITHRIL or GFTD)
    assert.equal(extractKotobaLinearCandidate("See MITHRIL-999 and GFTD-42", "other"), null);
    assert.equal(extractKotobaLinearCandidate("See MITHRIL-999 and GFTD-42", "billing"), "JUN-385");
    assert.equal(extractKotobaLinearCandidate("Ref JUN-385", "other"), "JUN-385");
  });

  it("round-trips X25519 + AES-256-GCM Otegami and multi-chunk Hozon envelopes and rejects tampering", async () => {
    const kp = await generateX25519Keypair();
    const other = await generateX25519Keypair();

    const sync = await syncIngest({
      mode: "fixture",
      fixturePath,
      attestations: FULL_ATTESTATIONS,
      recipientPubB64url: kp.pubB64url,
      recipientId: kp.didKey,
      nowIso: "2026-12-29T08:00:00.000Z",
    });
    const cruiseBundle = sync.otegamiBundles.find((b) => b.clearIndex.senderDomain === "marina-cruise.example");
    assert.ok(cruiseBundle);
    assert.equal(cruiseBundle.envelope.raw["envelope/alg"], "aes-256-gcm");
    assert.equal(cruiseBundle.envelope.raw["envelope/kdf"], "hkdf-sha256");
    assert.equal(cruiseBundle.envelope.raw["envelope/kem"], "x25519");

    const opened = await openOtegamiEnvelopeBundle(cruiseBundle, kp.pkcs8, kp.didKey);
    const plaintext = new TextDecoder().decode(opened.rawPlaintext);
    assert.ok(plaintext.includes("SYNTHETIC_CRUISE_BODY_SECRET_CANARY_4778"));
    assert.ok(opened.parsedEdnText.includes("mail-relay.store.v1"));
    assert.equal(opened.cid, cruiseBundle.cid);
    assert.match(opened.cid, /^b[a-z2-7]+$/);

    // Wrong private key fails
    await assert.rejects(() => openOtegamiEnvelopeBundle(cruiseBundle, other.pkcs8, kp.didKey));

    // Tampered ciphertext byte fails AES-GCM auth tag
    const rawChunk = unb64url(cruiseBundle.rawChunksBase64url[0]);
    rawChunk[0] ^= 0xff;
    const tampered = {
      ...cruiseBundle,
      rawChunksBase64url: [b64url(rawChunk), ...cruiseBundle.rawChunksBase64url.slice(1)],
    };
    await assert.rejects(() => openOtegamiEnvelopeBundle(tampered, kp.pkcs8, kp.didKey));

    // Multi-chunk (>1 MiB) attachment round-trip
    const bigBytes = new Uint8Array(1024 * 1024 + 4096);
    for (let i = 0; i < bigBytes.length; i++) bigBytes[i] = i % 251;
    const artifact = await buildHozonAttachmentArtifact({
      account: "work",
      sourceMessageDigest: "c".repeat(64),
      attachment: {
        attachmentId: "att-big-bin",
        mimeType: "application/octet-stream",
        dataBase64url: b64url(bigBytes),
      },
      recipientId: kp.didKey,
      recipientPubB64url: kp.pubB64url,
    });
    assert.ok(artifact.envelope);
    assert.ok(artifact.sealedChunks);
    assert.equal(artifact.envelope["envelope/chunks"], 2);
    const openedBig = await openBytes(artifact.envelope, kp.didKey, kp.pkcs8, artifact.sealedChunks);
    assert.deepEqual(openedBig, bigBytes);
  });

  it("enforces fail-closed gate, egress, credential handle, SSRF, argv, and zero-leak guarantees", async () => {
    const kp = await generateX25519Keypair();

    // Missing attestation blocks
    assert.equal(evaluateGate({}).status, "blocked");
    assert.equal(
      evaluateGate({ ...FULL_ATTESTATIONS, "no-platform-held-key-baseline": false }).status,
      "blocked",
    );
    const blockedSync = await syncIngest({
      mode: "fixture",
      fixturePath,
      attestations: { ...FULL_ATTESTATIONS, "retention-policy-bound": false },
      recipientPubB64url: kp.pubB64url,
    });
    assert.equal(blockedSync.ok, false);
    assert.equal(blockedSync.otegamiBundles.length, 0);
    assert.equal(blockedSync.triageRecords.length, 0);

    // Live mode with egress off fails closed
    const liveNoEgress = await planIngest({
      mode: "live",
      egressPermitted: false,
      attestations: FULL_ATTESTATIONS,
      oauthHandles: { personal: "env://GWS_TEST_PERS", work: "env://GWS_TEST_WORK" },
      recipientPubB64url: kp.pubB64url,
    });
    assert.equal(liveNoEgress.ok, false);
    assert.match(liveNoEgress.reason ?? "", /egress-disabled/);

    // Live mode with missing OAuth handle fails closed
    const liveNoHandle = await planIngest({
      mode: "live",
      egressPermitted: true,
      attestations: FULL_ATTESTATIONS,
      oauthHandles: { personal: "env://GWS_TEST_PERS" },
      env: { GWS_TEST_PERS: "synthetic-ephemeral-token" },
      recipientPubB64url: kp.pubB64url,
    });
    assert.equal(liveNoHandle.ok, false);
    assert.match(liveNoHandle.reason ?? "", /missing-oauth-handle/);

    // Live mode with missing env var fails closed
    const liveMissingEnv = await planIngest({
      mode: "live",
      egressPermitted: true,
      attestations: FULL_ATTESTATIONS,
      oauthHandles: { personal: "env://GWS_MISSING_PERS", work: "env://GWS_MISSING_WORK" },
      env: {},
      recipientPubB64url: kp.pubB64url,
    });
    assert.equal(liveMissingEnv.ok, false);
    assert.match(liveMissingEnv.reason ?? "", /Missing OAuth credential material/);

    // Validation digest mismatch fails closed
    const plan = await planIngest({
      mode: "fixture",
      fixturePath,
      attestations: FULL_ATTESTATIONS,
      recipientPubB64url: kp.pubB64url,
      nowIso: "2026-12-29T08:00:00.000Z",
    });
    const badDigest = await syncIngest({
      mode: "fixture",
      fixturePath,
      attestations: FULL_ATTESTATIONS,
      recipientPubB64url: kp.pubB64url,
      expectedValidationDigest: "0".repeat(64),
      nowIso: "2026-12-29T08:00:00.000Z",
    });
    assert.equal(plan.ok, true);
    assert.equal(badDigest.ok, false);
    assert.equal(badDigest.reason, "validation-digest-mismatch");

    // Credential handle validators
    assert.equal(validateCredentialHandle("env://GMAIL_TOKEN_PERSONAL").kind, "env");
    assert.equal(validateCredentialHandle("kagitaba://personal/gmail-oauth#access").kind, "kagitaba");
    assert.equal(validateCredentialHandle("fd://3").kind, "fd");
    assert.throws(() => validateCredentialHandle("ya29.raw_token_should_be_rejected_123456"));
    assert.throws(() => validateCredentialHandle("/etc/passwd"));

    // Refresh bundle fails closed when egress disabled
    await assert.rejects(() =>
      resolveCredentialHandle("env://GWS_REFRESH_JSON", {
        env: {
          GWS_REFRESH_JSON: JSON.stringify({
            clientId: "cid",
            clientSecret: "csec",
            refreshToken: "rtok",
          }),
        },
        allowEgressForRefresh: false,
      }),
    );

    // fd:// credential handle resolution
    await withTempDir(async (dir) => {
      const secretFile = join(dir, "tok.txt");
      writeFileSync(secretFile, "synthetic-fd-token\n", { mode: 0o600 });
      const fd = openSync(secretFile, "r");
      try {
        const resolved = await resolveCredentialHandle(`fd://${fd}`);
        assert.equal(resolved.accessToken, "synthetic-fd-token");
        assert.equal(resolved.sourceKind, "fd");
      } finally {
        closeSync(fd);
      }
    });

    // SSRF & endpoint allowlist checks
    assert.equal(
      assertAllowedGoogleEndpoint("https://gmail.googleapis.com/gmail/v1/users/me/profile").hostname,
      "gmail.googleapis.com",
    );
    assert.throws(() => assertAllowedGoogleEndpoint("http://gmail.googleapis.com/gmail/v1/users/me/profile"));
    assert.throws(() => assertAllowedGoogleEndpoint("https://127.0.0.1/gmail/v1"));
    assert.throws(() => assertAllowedGoogleEndpoint("https://169.254.169.254/latest/meta-data"));
    assert.throws(() => assertAllowedGoogleEndpoint("https://evil.example/gmail/v1"));

    // Argv secret rejection
    assert.throws(() => assertNoSecretArgv(["sync", "--access-token", "abc"]));
    assert.throws(() => assertNoSecretArgv(["sync", "--token=abc"]));
    assert.throws(() => assertNoSecretArgv(["sync", "ya29.synthetic_secret_pattern_1234567890"]));

    // Secret leakage guard catches forbidden keys and patterns
    assert.throws(() => assertNoSecretLeakage({ access_token: "x" }));
    assert.throws(() => assertNoSecretLeakage({ note: "ya29.synthetic_secret_pattern_1234567890" }));
  });

  it("supports live read-only adapter via mocked fetchFn and keeps zero plaintext leakage on disk", async () => {
    await withTempDir(async (dir) => {
      const kp = await generateX25519Keypair();
      const ledgerPath = join(dir, "live-ledger.json");
      const outDir = join(dir, "live-out");
      const initial = createInitialLedger("2026-12-29T08:00:00.000Z");
      assert.equal(initial.gmail.personal.state, "active");

      const mockFetch: typeof fetch = async (input) => {
        const url = input instanceof URL ? input.toString() : String(input);
        if (url.includes("/gmail/v1/users/me/profile")) {
          return new Response(JSON.stringify({ historyId: "500" }), { status: 200 });
        }
        if (url.includes("/gmail/v1/users/me/messages?")) {
          return new Response(JSON.stringify({ messages: [{ id: "live-m1", threadId: "live-t1" }] }), {
            status: 200,
          });
        }
        if (url.includes("/gmail/v1/users/me/messages/live-m1?")) {
          return new Response(
            JSON.stringify({
              id: "live-m1",
              threadId: "live-t1",
              labelIds: ["INBOX"],
              internalDate: "1798531200000",
              payload: {
                headers: [
                  { name: "From", value: "Airline <notify@airline-demo.example>" },
                  { name: "Subject", value: "Flight confirmation SYNTHETIC_LIVE_SUBJ_CANARY" },
                ],
                body: { data: b64url(utf8("Check-in opens 2027-02-01. SYNTHETIC_LIVE_BODY_CANARY")) },
              },
            }),
            { status: 200 },
          );
        }
        if (url.includes("/drive/v3/changes/startPageToken")) {
          return new Response(JSON.stringify({ startPageToken: "drv-500" }), { status: 200 });
        }
        if (url.includes("/drive/v3/changes?")) {
          return new Response(JSON.stringify({ newStartPageToken: "drv-501", changes: [] }), {
            status: 200,
          });
        }
        return new Response("{}", { status: 404 });
      };

      const res = await syncIngest({
        mode: "live",
        egressPermitted: true,
        attestations: FULL_ATTESTATIONS,
        oauthHandles: {
          personal: "env://MOCK_PERS_TOKEN",
          work: "env://MOCK_WORK_TOKEN",
        },
        env: {
          MOCK_PERS_TOKEN: "synthetic-pers-mem-only",
          MOCK_WORK_TOKEN: "synthetic-work-mem-only",
        },
        recipientPubB64url: kp.pubB64url,
        recipientId: kp.didKey,
        ledgerPath,
        outDir,
        fetchFn: mockFetch,
        nowIso: "2026-12-29T08:00:00.000Z",
        forbiddenPlaintextMarkers: [
          "SYNTHETIC_LIVE_SUBJ_CANARY",
          "SYNTHETIC_LIVE_BODY_CANARY",
          "synthetic-pers-mem-only",
          "synthetic-work-mem-only",
        ],
      });
      assert.equal(res.ok, true);
      assert.equal(res.newMessages, 2);
      assert.equal(res.triageRecords[0].category, "travel-ticket");
      assert.equal(res.triageRecords[0].deadline, "2027-02-01");
      assert.equal(res.ledgerUpdated, true);
    });
  });

  it("runs CLI subprocess plan/sync offline, verifies zero leakage across all written files, and rejects secret argv", async () => {
    await withTempDir(async (dir) => {
      const kp = await generateX25519Keypair();
      const ledgerPath = join(dir, "cli-ledger.json");
      const outDir = join(dir, "cli-out");

      const planOut = execFileSync(
        process.execPath,
        [
          cliPath,
          "plan",
          "--fixture",
          fixturePath,
          "--attestations",
          attestationsPath,
          "--ledger",
          ledgerPath,
          "--recipient-pub",
          kp.pubB64url,
          "--recipient-id",
          kp.didKey,
          "--now",
          "2026-12-29T08:00:00.000Z",
        ],
        { encoding: "utf8" },
      );
      const planJson = JSON.parse(planOut) as { ok: boolean; validationDigest: string; plannedNewMessages: number };
      assert.equal(planJson.ok, true);
      assert.equal(planJson.plannedNewMessages, 6);

      const syncOut = execFileSync(
        process.execPath,
        [
          cliPath,
          "sync",
          "--fixture",
          fixturePath,
          "--attestations",
          attestationsPath,
          "--ledger",
          ledgerPath,
          "--out-dir",
          outDir,
          "--recipient-pub",
          kp.pubB64url,
          "--recipient-id",
          kp.didKey,
          "--validation-digest",
          planJson.validationDigest,
          "--now",
          "2026-12-29T08:00:00.000Z",
        ],
        { encoding: "utf8" },
      );
      const syncJson = JSON.parse(syncOut) as { ok: boolean; newMessages: number };
      assert.equal(syncJson.ok, true);
      assert.equal(syncJson.newMessages, 6);

      // Verify zero plaintext canary, token, email localpart, or unmeasured DID leakage across ALL written text files
      const unmeasuredDidPrefix = ["did", "web", ""].join(":");
      const allFiles = [...listFilesRecursive(outDir), ledgerPath];
      for (const file of allFiles) {
        if (file.endsWith(".bin")) continue;
        const text = readFileSync(file, "utf8");
        assert.equal(text.includes(unmeasuredDidPrefix), false, `Unmeasured DID leaked into ${file}`);
        for (const canary of FORBIDDEN_CANARIES) {
          assert.equal(text.includes(canary), false, `Canary leaked into ${file}: ${canary}`);
        }
      }

      // Fail-closed exit code 1 when attestations are absent
      const denied = spawnSync(
        process.execPath,
        [cliPath, "plan", "--fixture", fixturePath, "--recipient-pub", kp.pubB64url],
        { encoding: "utf8" },
      );
      assert.equal(denied.status, 1);

      // Fail-closed exit code 1 when --access-token passed on argv
      const secretArgv = spawnSync(
        process.execPath,
        [cliPath, "sync", "--access-token", "forbidden"],
        { encoding: "utf8" },
      );
      assert.equal(secretArgv.status, 1);
    });
  });
});
