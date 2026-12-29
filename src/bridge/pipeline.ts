import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { resolveCredentialHandle } from "./credentials.ts";
import {
  createInitialLedger,
  landCursorLedger,
  loadCursorLedger,
  saveCursorLedgerAtomic,
  stepDriveChangesPage,
  stepGmailHistoryPage,
  type AccountStepBundle,
} from "./cursor.ts";
import {
  assertValidX25519PublicKey,
  buildHozonAttachmentArtifact,
  buildHozonDriveArtifact,
  buildOtegamiEnvelopeBundle,
  deriveDidKeyFromX25519Pub,
  sha256Hex,
  unb64url,
} from "./envelope.ts";
import {
  assertNoSecretLeakage,
  computeValidationDigest,
  evaluateGate,
  validateCredentialHandle,
} from "./gate.ts";
import { fetchDriveAccountPage, fetchGmailAccountPage } from "./google-api.ts";
import { extractManimaniTriageRecord, extractSenderDomainAndOrg } from "./triage.ts";
import {
  ACCOUNT_LABELS,
  BRIDGE_ACTOR_ID,
  DEFAULT_CHUNK_BYTES,
  type AccountLabel,
  type AccountStepSummary,
  type BridgeRunConfig,
  type CursorLedgerState,
  type HozonSealedArtifact,
  type IngestPlanResult,
  type IngestSyncResult,
  type ManimaniTriageRecord,
  type OfflineFixtureBundle,
  type OsdkActionIntent,
  type OtegamiEnvelopeBundle,
  type RawGmailAttachmentInput,
  type RawGmailPayloadPart,
  type SinkWriteReport,
  type TayoriJushinMailProjection,
} from "./types.ts";

function sanitizePathSegment(value: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9._-]/g, "_").slice(0, 96);
  return cleaned.length > 0 && cleaned !== "." && cleaned !== ".." ? cleaned : "item";
}

function defaultInboxId(account: AccountLabel, config: BridgeRunConfig, fixture?: OfflineFixtureBundle): string {
  return config.inboxIds?.[account] ?? fixture?.accounts[account]?.inboxId ?? `inbox_gws_${account}`;
}

function loadFixture(config: BridgeRunConfig): OfflineFixtureBundle {
  if (config.fixture) return config.fixture;
  if (!config.fixturePath) {
    throw new Error("Fixture mode requires --fixture <path> or in-memory fixture");
  }
  const parsed = JSON.parse(readFileSync(config.fixturePath, "utf8")) as OfflineFixtureBundle;
  if (!parsed || typeof parsed !== "object" || !parsed.accounts || typeof parsed.accounts !== "object") {
    throw new Error("Invalid offline fixture JSON (expected object with accounts)");
  }
  return parsed;
}

function getHeaderFromPayload(payload: RawGmailPayloadPart | undefined, name: string): string | null {
  const target = name.toLowerCase();
  for (const h of payload?.headers ?? []) {
    if (h.name.toLowerCase() === target) return h.value;
  }
  return null;
}

function collectPayloadAttachments(
  part: RawGmailPayloadPart | undefined,
  existingIds: Set<string>,
  out: RawGmailAttachmentInput[],
): void {
  if (!part) return;
  if (part.body?.attachmentId && !existingIds.has(part.body.attachmentId)) {
    existingIds.add(part.body.attachmentId);
    out.push({
      attachmentId: part.body.attachmentId,
      ...(part.filename ? { filename: part.filename } : {}),
      mimeType: part.mimeType ?? "application/octet-stream",
      ...(typeof part.body.size === "number" ? { sizeBytes: part.body.size } : {}),
    });
  }
  for (const child of part.parts ?? []) {
    collectPayloadAttachments(child, existingIds, out);
  }
}

function buildOsdkActionIntents(
  summaries: readonly AccountStepSummary[],
  executionMode: "VALIDATE_ONLY" | "VALIDATE_AND_EXECUTE",
  nowIso: string,
  totalNewMessages: number,
): OsdkActionIntent[] {
  const intents: OsdkActionIntent[] = [];

  for (const s of summaries) {
    if (s.gmailResyncRequired) {
      const params: Record<string, unknown> = {
        entityId: `cursor:gmail:${s.account}`,
        cursorValue: "expired",
        isExpired: true,
        expiredAt: nowIso,
        egressPermitted: false,
        executionMode,
        governanceStatus: executionMode === "VALIDATE_ONLY" ? "admitted" : "recorded",
        createdAt: nowIso,
      };
      const digest = computeValidationDigest(params);
      intents.push({
        actionApiName: "mark-cursor-expired",
        executionMode,
        egressPermitted: false,
        validationDigest: digest,
        params: { ...params, validationDigest: digest },
      });
    } else if (s.gmailIncrementalHistoryId !== null) {
      const params: Record<string, unknown> = {
        entityId: `cursor:gmail:${s.account}:${s.gmailIncrementalHistoryId}`,
        cursorValue: s.gmailIncrementalHistoryId,
        isExpired: false,
        expiredAt: nowIso,
        egressPermitted: false,
        executionMode,
        governanceStatus: executionMode === "VALIDATE_ONLY" ? "admitted" : "recorded",
        createdAt: nowIso,
      };
      const digest = computeValidationDigest(params);
      intents.push({
        actionApiName: "advance-cursor",
        executionMode,
        egressPermitted: false,
        validationDigest: digest,
        params: { ...params, validationDigest: digest },
      });
    }

    if (s.driveResyncRequired) {
      const params: Record<string, unknown> = {
        entityId: `cursor:drive:${s.account}`,
        cursorValue: "expired",
        isExpired: true,
        expiredAt: nowIso,
        egressPermitted: false,
        executionMode,
        governanceStatus: executionMode === "VALIDATE_ONLY" ? "admitted" : "recorded",
        createdAt: nowIso,
      };
      const digest = computeValidationDigest(params);
      intents.push({
        actionApiName: "mark-cursor-expired",
        executionMode,
        egressPermitted: false,
        validationDigest: digest,
        params: { ...params, validationDigest: digest },
      });
    } else if (s.driveIncrementalPageToken !== null) {
      const params: Record<string, unknown> = {
        entityId: `cursor:drive:${s.account}:${s.driveIncrementalPageToken}`,
        cursorValue: s.driveIncrementalPageToken,
        isExpired: false,
        expiredAt: nowIso,
        egressPermitted: false,
        executionMode,
        governanceStatus: executionMode === "VALIDATE_ONLY" ? "admitted" : "recorded",
        createdAt: nowIso,
      };
      const digest = computeValidationDigest(params);
      intents.push({
        actionApiName: "advance-cursor",
        executionMode,
        egressPermitted: false,
        validationDigest: digest,
        params: { ...params, validationDigest: digest },
      });
    }
  }

  const receiptDigest = computeValidationDigest({
    actor: BRIDGE_ACTOR_ID,
    nowIso,
    totalNewMessages,
    summaries,
  });
  const receiptParams: Record<string, unknown> = {
    entityId: `receipt:${receiptDigest.slice(0, 16)}`,
    receiptDigest,
    itemsProcessed: totalNewMessages,
    emittedAt: nowIso,
    egressPermitted: false,
    executionMode,
    governanceStatus: executionMode === "VALIDATE_ONLY" ? "admitted" : "recorded",
    createdAt: nowIso,
  };
  const receiptValDigest = computeValidationDigest(receiptParams);
  intents.push({
    actionApiName: "emit-ingest-receipt",
    executionMode,
    egressPermitted: false,
    validationDigest: receiptValDigest,
    params: { ...receiptParams, validationDigest: receiptValDigest },
  });

  return intents;
}

function summarizeAccountStep(account: AccountLabel, step: AccountStepBundle): AccountStepSummary {
  const g = step.gmail;
  const d = step.drive;
  return {
    account,
    gmailOutcome: g ? g.outcome : "skipped",
    gmailResyncRequired: g ? g.resyncRequired : false,
    ...(g?.note ? { gmailNote: g.note } : {}),
    gmailFetchedCount: g ? g.fetchedCount : 0,
    gmailNewCount: g ? g.newMessages.length : 0,
    gmailSkippedDuplicates: g ? g.skippedDuplicates : 0,
    gmailTombstoneCount: g ? g.tombstones.length : 0,
    gmailNextPageToken: g ? g.nextPageToken : null,
    gmailIncrementalHistoryId: g ? g.incrementalHistoryId : null,
    driveOutcome: d ? d.outcome : "skipped",
    driveResyncRequired: d ? d.resyncRequired : false,
    ...(d?.note ? { driveNote: d.note } : {}),
    driveLiveFileCount: d ? d.liveFiles.length : 0,
    driveTombstoneCount: d ? d.tombstones.length : 0,
    driveNextPageToken: d ? d.nextPageToken : null,
    driveIncrementalPageToken: d ? d.incrementalPageToken : null,
  };
}

function writeDefaultOutputs(params: {
  readonly outDir: string;
  readonly bundles: readonly OtegamiEnvelopeBundle[];
  readonly hozonArtifacts: readonly HozonSealedArtifact[];
  readonly triageRecords: readonly ManimaniTriageRecord[];
  readonly tayoriMails: readonly TayoriJushinMailProjection[];
  readonly receipt: Record<string, unknown>;
}): { readonly report: SinkWriteReport; readonly outputPaths: Record<string, string> } {
  const outDir = params.outDir;
  const otegamiDir = join(outDir, "otegami");
  const hozonDir = join(outDir, "hozon");
  const manimaniDir = join(outDir, "manimani");
  mkdirSync(otegamiDir, { recursive: true });
  mkdirSync(hozonDir, { recursive: true });
  mkdirSync(manimaniDir, { recursive: true });

  let persistedCount = 0;

  for (const bundle of params.bundles) {
    const msgDir = join(otegamiDir, "envelopes", bundle.account, bundle.shortId);
    const rawDir = join(msgDir, "raw");
    const parsedDir = join(msgDir, "parsed");
    mkdirSync(rawDir, { recursive: true });
    mkdirSync(parsedDir, { recursive: true });

    writeFileSync(join(msgDir, "envelope.json"), `${JSON.stringify(bundle.envelope, null, 2)}\n`, "utf8");
    writeFileSync(join(msgDir, "index.json"), `${JSON.stringify(bundle.clearIndex, null, 2)}\n`, "utf8");
    bundle.rawChunksBase64url.forEach((chunkB64, idx) => {
      writeFileSync(join(rawDir, `${idx}.bin`), unb64url(chunkB64));
    });
    bundle.parsedChunksBase64url.forEach((chunkB64, idx) => {
      writeFileSync(join(parsedDir, `${idx}.bin`), unb64url(chunkB64));
    });
    persistedCount++;
  }

  for (const artifact of params.hozonArtifacts) {
    if (artifact.envelope && artifact.sealedChunks) {
      const safeId = sanitizePathSegment(artifact.manifest.attachmentId);
      const artDir = join(hozonDir, "sealed", artifact.manifest.account, safeId);
      const chunksDir = join(artDir, "chunks");
      mkdirSync(chunksDir, { recursive: true });
      writeFileSync(join(artDir, "envelope.json"), `${JSON.stringify(artifact.envelope, null, 2)}\n`, "utf8");
      artifact.sealedChunks.forEach((chunk, idx) => {
        writeFileSync(join(chunksDir, `${idx}.bin`), chunk);
      });
    }
    persistedCount++;
  }

  const bundlesPath = join(otegamiDir, "bundles.json");
  const hozonManifestsPath = join(hozonDir, "manifests.json");
  const triagePath = join(manimaniDir, "triage-records.json");
  const tayoriPath = join(manimaniDir, "tayori-mails.json");
  const receiptPath = join(outDir, "receipt.json");

  writeFileSync(bundlesPath, `${JSON.stringify(params.bundles, null, 2)}\n`, "utf8");
  writeFileSync(
    hozonManifestsPath,
    `${JSON.stringify(params.hozonArtifacts.map((a) => a.manifest), null, 2)}\n`,
    "utf8",
  );
  writeFileSync(triagePath, `${JSON.stringify(params.triageRecords, null, 2)}\n`, "utf8");
  persistedCount += params.triageRecords.length;
  writeFileSync(tayoriPath, `${JSON.stringify(params.tayoriMails, null, 2)}\n`, "utf8");
  persistedCount += params.tayoriMails.length;
  writeFileSync(receiptPath, `${JSON.stringify(params.receipt, null, 2)}\n`, "utf8");

  const plannedCount =
    params.bundles.length +
    params.hozonArtifacts.length +
    params.triageRecords.length +
    params.tayoriMails.length;

  return {
    report: { plannedCount, persistedCount },
    outputPaths: {
      otegamiBundles: bundlesPath,
      hozonManifests: hozonManifestsPath,
      manimaniTriage: triagePath,
      tayoriMails: tayoriPath,
      receipt: receiptPath,
    },
  };
}

function emptyPlanFailure(params: {
  readonly mode: "fixture" | "live";
  readonly egressPermitted: boolean;
  readonly gate: ReturnType<typeof evaluateGate>;
  readonly reason: string;
  readonly evaluatedAt: string;
}): IngestPlanResult {
  const validationDigest = computeValidationDigest({
    ok: false,
    mode: params.mode,
    egressPermitted: params.egressPermitted,
    reason: params.reason,
    gate: params.gate,
    evaluatedAt: params.evaluatedAt,
  });
  return {
    ok: false,
    executionMode: "VALIDATE_ONLY",
    mode: params.mode,
    egressPermitted: params.egressPermitted,
    gate: params.gate,
    reason: params.reason,
    validationDigest,
    accounts: [],
    plannedNewMessages: 0,
    skippedDuplicates: 0,
    plannedDriveFiles: 0,
    credentialHandlesVerified: {},
    osdkActionIntents: [],
    evaluatedAt: params.evaluatedAt,
  };
}

export async function planIngest(config: BridgeRunConfig): Promise<IngestPlanResult> {
  const evaluatedAt = config.nowIso ?? new Date().toISOString();
  const egressPermitted = config.egressPermitted === true;
  const accounts = config.accounts ?? ACCOUNT_LABELS;
  const gate = evaluateGate(config.attestations);

  if (gate.status !== "ready") {
    return emptyPlanFailure({
      mode: config.mode,
      egressPermitted,
      gate,
      reason: `gate-blocked: missing attestations (${gate.missing.join(", ")})`,
      evaluatedAt,
    });
  }

  let recipientPubRaw: Uint8Array;
  try {
    recipientPubRaw = assertValidX25519PublicKey(config.recipientPubB64url ?? "");
  } catch (err) {
    return emptyPlanFailure({
      mode: config.mode,
      egressPermitted,
      gate,
      reason: err instanceof Error ? err.message : "Invalid X25519 recipient public key",
      evaluatedAt,
    });
  }
  const recipientPubFingerprint = `sha256:${await sha256Hex(recipientPubRaw)}`;
  const recipientId = config.recipientId ?? deriveDidKeyFromX25519Pub(recipientPubRaw);

  let ledger: CursorLedgerState;
  try {
    ledger = config.ledgerPath
      ? loadCursorLedger(config.ledgerPath, evaluatedAt)
      : createInitialLedger(evaluatedAt);
  } catch (err) {
    return emptyPlanFailure({
      mode: config.mode,
      egressPermitted,
      gate,
      reason: err instanceof Error ? err.message : "Failed to load cursor ledger",
      evaluatedAt,
    });
  }

  const credentialHandlesVerified: Partial<Record<AccountLabel, string>> = {};
  const summaries: AccountStepSummary[] = [];
  let plannedNewMessages = 0;
  let skippedDuplicates = 0;
  let plannedDriveFiles = 0;

  if (config.mode === "live") {
    if (!egressPermitted) {
      return emptyPlanFailure({
        mode: "live",
        egressPermitted,
        gate,
        reason: "egress-disabled: live Gmail/Drive ingest requires explicit egress approval",
        evaluatedAt,
      });
    }
    for (const account of accounts) {
      const handle = config.oauthHandles?.[account];
      if (!handle) {
        return emptyPlanFailure({
          mode: "live",
          egressPermitted,
          gate,
          reason: `missing-oauth-handle: account "${account}" requires env://, kagitaba://, or fd:// handle`,
          evaluatedAt,
        });
      }
      try {
        validateCredentialHandle(handle);
        const resolved = await resolveCredentialHandle(handle, {
          env: config.env,
          kagitabaBin: config.kagitabaBin,
          allowEgressForRefresh: egressPermitted,
          fetchFn: config.fetchFn,
        });
        credentialHandlesVerified[account] = resolved.handleRef;
      } catch (err) {
        return emptyPlanFailure({
          mode: "live",
          egressPermitted,
          gate,
          reason: err instanceof Error ? err.message : `Failed to verify credential handle for ${account}`,
          evaluatedAt,
        });
      }
      summaries.push({
        account,
        gmailOutcome: "skipped",
        gmailResyncRequired: ledger.gmail[account].resyncRequired,
        driveOutcome: "skipped",
        driveResyncRequired: ledger.drive[account].resyncRequired,
        gmailFetchedCount: 0,
        gmailNewCount: 0,
        gmailSkippedDuplicates: 0,
        gmailTombstoneCount: 0,
        gmailNextPageToken: null,
        gmailIncrementalHistoryId: null,
        driveLiveFileCount: 0,
        driveTombstoneCount: 0,
        driveNextPageToken: null,
        driveIncrementalPageToken: null,
      });
    }
  } else {
    let fixture: OfflineFixtureBundle;
    try {
      fixture = loadFixture(config);
    } catch (err) {
      return emptyPlanFailure({
        mode: "fixture",
        egressPermitted,
        gate,
        reason: err instanceof Error ? err.message : "Failed to load fixture",
        evaluatedAt,
      });
    }
    for (const account of accounts) {
      const acctData = fixture.accounts[account];
      const gmailStep = acctData?.gmail
        ? stepGmailHistoryPage(acctData.gmail, account, ledger.seen)
        : undefined;
      const driveStep = acctData?.drive
        ? stepDriveChangesPage(acctData.drive, account)
        : undefined;
      const summary = summarizeAccountStep(account, { account, gmail: gmailStep, drive: driveStep });
      summaries.push(summary);
      plannedNewMessages += summary.gmailNewCount;
      skippedDuplicates += summary.gmailSkippedDuplicates;
      plannedDriveFiles += summary.driveLiveFileCount;
    }
  }

  const osdkActionIntents = buildOsdkActionIntents(
    summaries,
    "VALIDATE_ONLY",
    evaluatedAt,
    plannedNewMessages,
  );

  const digestPayload: Record<string, unknown> = {
    mode: config.mode,
    egressPermitted,
    accounts,
    recipientId,
    recipientPubFingerprint,
    ledgerCursorSnapshot: {
      gmail: ledger.gmail,
      drive: ledger.drive,
      seenCount: Object.keys(ledger.seen).length,
    },
    summaries,
    plannedNewMessages,
    skippedDuplicates,
    plannedDriveFiles,
    credentialHandlesVerified,
  };
  const validationDigest = computeValidationDigest(digestPayload);

  const result: IngestPlanResult = {
    ok: true,
    executionMode: "VALIDATE_ONLY",
    mode: config.mode,
    egressPermitted,
    gate,
    validationDigest,
    accounts: summaries,
    plannedNewMessages,
    skippedDuplicates,
    plannedDriveFiles,
    credentialHandlesVerified,
    osdkActionIntents,
    evaluatedAt,
  };
  assertNoSecretLeakage(result, config.forbiddenPlaintextMarkers);
  return result;
}

export async function syncIngest(config: BridgeRunConfig): Promise<IngestSyncResult> {
  const completedAt = config.nowIso ?? new Date().toISOString();
  const plan = await planIngest({ ...config, nowIso: completedAt });

  if (!plan.ok) {
    return {
      ok: false,
      executionMode: "VALIDATE_AND_EXECUTE",
      mode: config.mode,
      egressPermitted: config.egressPermitted === true,
      gate: plan.gate,
      reason: plan.reason,
      validationDigest: plan.validationDigest,
      accounts: plan.accounts,
      newMessages: 0,
      skippedDuplicates: 0,
      otegamiBundles: [],
      hozonManifests: [],
      triageRecords: [],
      tayoriMails: [],
      ledgerUpdated: false,
      osdkActionIntents: [],
      completedAt,
    };
  }

  if (
    config.expectedValidationDigest &&
    config.expectedValidationDigest !== plan.validationDigest
  ) {
    return {
      ok: false,
      executionMode: "VALIDATE_AND_EXECUTE",
      mode: config.mode,
      egressPermitted: plan.egressPermitted,
      gate: plan.gate,
      reason: "validation-digest-mismatch",
      validationDigest: plan.validationDigest,
      accounts: plan.accounts,
      newMessages: 0,
      skippedDuplicates: 0,
      otegamiBundles: [],
      hozonManifests: [],
      triageRecords: [],
      tayoriMails: [],
      ledgerUpdated: false,
      osdkActionIntents: [],
      completedAt,
    };
  }

  const accounts = config.accounts ?? ACCOUNT_LABELS;
  const recipientPubRaw = assertValidX25519PublicKey(config.recipientPubB64url!);
  const recipientId = config.recipientId ?? deriveDidKeyFromX25519Pub(recipientPubRaw);
  const chunkBytes = config.chunkBytes ?? DEFAULT_CHUNK_BYTES;

  const ledger = config.ledgerPath
    ? loadCursorLedger(config.ledgerPath, completedAt)
    : createInitialLedger(completedAt);
  const fixture = config.mode === "fixture" ? loadFixture(config) : undefined;

  const accountSteps: AccountStepBundle[] = [];
  const summaries: AccountStepSummary[] = [];
  const otegamiBundles: OtegamiEnvelopeBundle[] = [];
  const hozonArtifacts: HozonSealedArtifact[] = [];
  const triageRecords: ManimaniTriageRecord[] = [];
  const tayoriMails: TayoriJushinMailProjection[] = [];

  for (const account of accounts) {
    let gmailStep: AccountStepBundle["gmail"];
    let driveStep: AccountStepBundle["drive"];

    if (config.mode === "live") {
      const handle = config.oauthHandles![account]!;
      const resolved = await resolveCredentialHandle(handle, {
        env: config.env,
        kagitabaBin: config.kagitabaBin,
        allowEgressForRefresh: plan.egressPermitted,
        fetchFn: config.fetchFn,
      });
      const gmailPage = await fetchGmailAccountPage({
        cursor: ledger.gmail[account],
        accessToken: resolved.accessToken,
        egressPermitted: plan.egressPermitted,
        maxResults: config.maxResults,
        fetchFn: config.fetchFn,
      });
      const drivePage = await fetchDriveAccountPage({
        cursor: ledger.drive[account],
        accessToken: resolved.accessToken,
        egressPermitted: plan.egressPermitted,
        fetchFn: config.fetchFn,
      });
      gmailStep = stepGmailHistoryPage(gmailPage, account, ledger.seen);
      driveStep = stepDriveChangesPage(drivePage, account);
    } else {
      const acctData = fixture!.accounts[account];
      gmailStep = acctData?.gmail
        ? stepGmailHistoryPage(acctData.gmail, account, ledger.seen)
        : undefined;
      driveStep = acctData?.drive
        ? stepDriveChangesPage(acctData.drive, account)
        : undefined;
    }

    const bundleStep: AccountStepBundle = { account, gmail: gmailStep, drive: driveStep };
    accountSteps.push(bundleStep);
    summaries.push(summarizeAccountStep(account, bundleStep));

    const inboxId = defaultInboxId(account, config, fixture);

    if (gmailStep && gmailStep.outcome === "synced") {
      for (const prepared of gmailStep.newMessages) {
        const receivedAt =
          prepared.internalDateMs !== null
            ? new Date(prepared.internalDateMs).toISOString()
            : completedAt;

        const msgAttachments: RawGmailAttachmentInput[] = [...(prepared.raw.attachments ?? [])];
        const existingAttIds = new Set(msgAttachments.map((a) => a.attachmentId));
        collectPayloadAttachments(prepared.raw.payload, existingAttIds, msgAttachments);

        const msgHozonArtifacts: HozonSealedArtifact[] = [];
        for (const att of msgAttachments) {
          const artifact = await buildHozonAttachmentArtifact({
            account,
            sourceMessageDigest: prepared.messageDigestId,
            attachment: att,
            recipientId,
            recipientPubB64url: config.recipientPubB64url!,
            chunkBytes,
          });
          msgHozonArtifacts.push(artifact);
          hozonArtifacts.push(artifact);
        }

        const fromHeader = getHeaderFromPayload(prepared.raw.payload, "From");
        const { senderDomain } = extractSenderDomainAndOrg(fromHeader);

        const envelopeBundle = await buildOtegamiEnvelopeBundle({
          account,
          inboxId,
          messageDigestId: prepared.messageDigestId,
          threadKey: prepared.threadKey,
          receivedAt,
          senderDomain,
          msg: prepared.raw,
          attachmentIds: msgHozonArtifacts.map((a) => a.manifest.attachmentId),
          recipientId,
          recipientPubB64url: config.recipientPubB64url!,
          chunkBytes,
        });
        otegamiBundles.push(envelopeBundle);

        const triage = extractManimaniTriageRecord({
          account,
          inboxId,
          messageDigestId: prepared.messageDigestId,
          threadKey: prepared.threadKey,
          receivedAt,
          msg: prepared.raw,
          hozonManifests: msgHozonArtifacts.map((a) => a.manifest),
          otegamiEnvelopeCid: envelopeBundle.cid,
        });
        triageRecords.push(triage);
        tayoriMails.push(triage.tayoriProjection);
      }
    }

    if (driveStep && driveStep.outcome === "synced") {
      for (const file of driveStep.liveFiles) {
        const artifact = await buildHozonDriveArtifact({
          account,
          file,
          recipientId,
          recipientPubB64url: config.recipientPubB64url!,
          chunkBytes,
        });
        hozonArtifacts.push(artifact);
      }
    }
  }

  const hozonManifests = hozonArtifacts.map((a) => a.manifest);
  const newMessages = otegamiBundles.length;
  const skippedDuplicates = summaries.reduce((sum, s) => sum + s.gmailSkippedDuplicates, 0);
  const osdkActionIntents = buildOsdkActionIntents(
    summaries,
    "VALIDATE_AND_EXECUTE",
    completedAt,
    newMessages,
  );

  const receipt: Record<string, unknown> = {
    schema: "itonami.gws-bridge.receipt.v1",
    actor: BRIDGE_ACTOR_ID,
    mode: config.mode,
    egressPermitted: plan.egressPermitted,
    validationDigest: plan.validationDigest,
    completedAt,
    newMessages,
    skippedDuplicates,
    hozonManifestCount: hozonManifests.length,
    accounts: summaries,
    osdkActionIntents,
  };

  // Fail closed before persisting if ANY secret or forbidden plaintext marker appears in cleartext outputs.
  const cleartextCheckSurface = {
    clearIndexes: otegamiBundles.map((b) => b.clearIndex),
    envelopes: otegamiBundles.map((b) => b.envelope),
    hozonManifests,
    triageRecords,
    tayoriMails,
    receipt,
  };
  assertNoSecretLeakage(cleartextCheckSurface, config.forbiddenPlaintextMarkers);

  const plannedCount =
    otegamiBundles.length + hozonArtifacts.length + triageRecords.length + tayoriMails.length;
  let sinkReport: SinkWriteReport = { plannedCount, persistedCount: plannedCount };
  let outputPaths: Record<string, string> | undefined;

  if (config.sinkWriter) {
    sinkReport = await config.sinkWriter({
      outDir: config.outDir,
      bundles: otegamiBundles,
      hozonArtifacts,
      triageRecords,
      tayoriMails,
      receipt,
    });
  } else if (config.outDir) {
    const written = writeDefaultOutputs({
      outDir: config.outDir,
      bundles: otegamiBundles,
      hozonArtifacts,
      triageRecords,
      tayoriMails,
      receipt,
    });
    sinkReport = written.report;
    outputPaths = written.outputPaths;
  }

  const landed = landCursorLedger(ledger, accountSteps, sinkReport, completedAt);
  let ledgerUpdated = false;
  if (landed.heldReason !== "partial-write" && config.ledgerPath) {
    saveCursorLedgerAtomic(config.ledgerPath, landed.ledger);
    ledgerUpdated = true;
  }

  assertNoSecretLeakage(landed.ledger, config.forbiddenPlaintextMarkers);

  return {
    ok: landed.ok && landed.heldReason === undefined,
    executionMode: "VALIDATE_AND_EXECUTE",
    mode: config.mode,
    egressPermitted: plan.egressPermitted,
    gate: plan.gate,
    ...(landed.heldReason ? { heldReason: landed.heldReason, reason: `sink-${landed.heldReason}` } : {}),
    validationDigest: plan.validationDigest,
    accounts: summaries,
    newMessages,
    skippedDuplicates,
    otegamiBundles,
    hozonManifests,
    triageRecords,
    tayoriMails,
    ledgerUpdated,
    osdkActionIntents,
    ...(outputPaths ? { outputPaths } : {}),
    completedAt,
  };
}
