import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { canonicalizeJsonValue } from "./gate.ts";
import {
  ACCOUNT_LABELS,
  CURSOR_LEDGER_SCHEMA,
  type AccountLabel,
  type CursorLedgerState,
  type DedupeEntry,
  type DriveChangeItemInput,
  type DriveChangesPageInput,
  type DriveFileInput,
  type GmailHistoryPageInput,
  type RawGmailMessageInput,
  type SinkWriteReport,
} from "./types.ts";

export interface GmailTombstone {
  readonly providerId: string;
  readonly reason: "deleted";
}

export interface DriveTombstone {
  readonly providerId: string;
  readonly reason: "removed";
}

export interface PreparedGmailMessage {
  readonly account: AccountLabel;
  readonly messageId: string;
  readonly threadKey: string;
  readonly internalDateMs: number | null;
  readonly payloadHash: string;
  readonly dedupeKey: string;
  readonly messageDigestId: string;
  readonly raw: RawGmailMessageInput;
}

export interface GmailStepResult {
  readonly account: AccountLabel;
  readonly outcome: "synced" | "unmeasured" | "failed";
  readonly resyncRequired: boolean;
  readonly note?: string;
  readonly fetchIds: readonly string[];
  readonly fetchedCount: number;
  readonly newMessages: readonly PreparedGmailMessage[];
  readonly skippedDuplicates: number;
  readonly tombstones: readonly GmailTombstone[];
  readonly nextPageToken: string | null;
  readonly incrementalHistoryId: string | null;
  readonly maxInternalDateMs: number | null;
}

export interface DriveStepResult {
  readonly account: AccountLabel;
  readonly outcome: "synced" | "unmeasured" | "failed";
  readonly resyncRequired: boolean;
  readonly note?: string;
  readonly liveFiles: readonly DriveFileInput[];
  readonly tombstones: readonly DriveTombstone[];
  readonly nextPageToken: string | null;
  readonly incrementalPageToken: string | null;
}

export interface AccountStepBundle {
  readonly account: AccountLabel;
  readonly gmail?: GmailStepResult;
  readonly drive?: DriveStepResult;
}

export interface LandLedgerResult {
  readonly ok: boolean;
  readonly outcome: "synced" | "held" | "failed";
  readonly heldReason?: string;
  readonly ledger: CursorLedgerState;
}

export function createInitialLedger(nowIso: string): CursorLedgerState {
  return {
    schema: CURSOR_LEDGER_SCHEMA,
    version: 1,
    gmail: {
      personal: {
        account: "personal",
        historyId: null,
        lastInternalDateMs: null,
        pageToken: null,
        state: "active",
        resyncRequired: false,
        updatedAt: nowIso,
      },
      work: {
        account: "work",
        historyId: null,
        lastInternalDateMs: null,
        pageToken: null,
        state: "active",
        resyncRequired: false,
        updatedAt: nowIso,
      },
    },
    drive: {
      personal: {
        account: "personal",
        pageToken: null,
        state: "active",
        resyncRequired: false,
        updatedAt: nowIso,
      },
      work: {
        account: "work",
        pageToken: null,
        state: "active",
        resyncRequired: false,
        updatedAt: nowIso,
      },
    },
    seen: {},
  };
}

export function loadCursorLedger(filePath: string, nowIso: string): CursorLedgerState {
  if (!existsSync(filePath)) {
    return createInitialLedger(nowIso);
  }
  const raw = JSON.parse(readFileSync(filePath, "utf8")) as Partial<CursorLedgerState>;
  if (raw.schema !== CURSOR_LEDGER_SCHEMA || raw.version !== 1) {
    throw new Error(`Unsupported cursor ledger schema in ${filePath}`);
  }
  const base = createInitialLedger(nowIso);
  for (const acct of ACCOUNT_LABELS) {
    if (!raw.gmail?.[acct] || !raw.drive?.[acct]) {
      throw new Error(`Cursor ledger missing account "${acct}"`);
    }
  }
  return {
    schema: CURSOR_LEDGER_SCHEMA,
    version: 1,
    gmail: {
      personal: raw.gmail!.personal,
      work: raw.gmail!.work,
    },
    drive: {
      personal: raw.drive!.personal,
      work: raw.drive!.work,
    },
    seen: raw.seen && typeof raw.seen === "object" ? { ...raw.seen } : base.seen,
  };
}

export function saveCursorLedgerAtomic(filePath: string, ledger: CursorLedgerState): void {
  const dir = dirname(filePath);
  mkdirSync(dir, { recursive: true });
  const tmpPath = join(dir, `.cursor-ledger-${process.pid}-${Date.now()}.tmp`);
  writeFileSync(tmpPath, `${JSON.stringify(ledger, null, 2)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
  renameSync(tmpPath, filePath);
}

export function computePayloadHash(msg: RawGmailMessageInput): string {
  const canonical = canonicalizeJsonValue({
    id: msg.id,
    threadId: msg.threadId ?? null,
    internalDate: msg.internalDate ?? null,
    raw: msg.raw ?? null,
    payload: msg.payload ?? null,
    attachments: msg.attachments ?? null,
  });
  return createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
}

export function computeDedupeKey(
  account: AccountLabel,
  messageId: string,
  payloadHash: string,
): string {
  return `${account}:${messageId}:${payloadHash}`;
}

export function computeMessageDigestId(
  account: AccountLabel,
  messageId: string,
  payloadHash: string,
): string {
  return createHash("sha256")
    .update(`itonami:gws:msg:v1|${account}|${messageId}|${payloadHash}`, "utf8")
    .digest("hex");
}

function parseInternalDateMs(value: string | number | undefined): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number.parseInt(value.trim(), 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function uniqueStrings(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of values) {
    if (v && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out;
}

export function stepGmailHistoryPage(
  page: GmailHistoryPageInput,
  account: AccountLabel,
  seen: Readonly<Record<string, DedupeEntry>>,
): GmailStepResult {
  const status = page.status;
  if (status === 404) {
    return {
      account,
      outcome: "failed",
      resyncRequired: true,
      note: "startHistoryId is older than Gmail keeps history; this mailbox needs a full read",
      fetchIds: [],
      fetchedCount: 0,
      newMessages: [],
      skippedDuplicates: 0,
      tombstones: [],
      nextPageToken: null,
      incrementalHistoryId: null,
      maxInternalDateMs: null,
    };
  }
  if (status === null || status === 429 || status >= 500) {
    return {
      account,
      outcome: "unmeasured",
      resyncRequired: false,
      note: `Gmail answered ${String(status)}; nothing was read`,
      fetchIds: [],
      fetchedCount: 0,
      newMessages: [],
      skippedDuplicates: 0,
      tombstones: [],
      nextPageToken: null,
      incrementalHistoryId: null,
      maxInternalDateMs: null,
    };
  }
  if (status !== 200) {
    return {
      account,
      outcome: "failed",
      resyncRequired: false,
      note: `Gmail answered ${status}`,
      fetchIds: [],
      fetchedCount: 0,
      newMessages: [],
      skippedDuplicates: 0,
      tombstones: [],
      nextPageToken: null,
      incrementalHistoryId: null,
      maxInternalDateMs: null,
    };
  }

  const history = page.body.history ?? [];
  const addedRaw: string[] = [];
  const deletedRaw: string[] = [];
  for (const entry of history) {
    for (const item of entry.messagesAdded ?? []) {
      if (item?.message?.id) addedRaw.push(item.message.id);
    }
    for (const item of entry.messagesDeleted ?? []) {
      if (item?.message?.id) deletedRaw.push(item.message.id);
    }
  }
  const want = uniqueStrings(addedRaw);
  const tombstones: GmailTombstone[] = uniqueStrings(deletedRaw).map((providerId) => ({
    providerId,
    reason: "deleted",
  }));

  const fetchedMap = page.fetchedMessages ?? {};
  const have: RawGmailMessageInput[] = [];
  for (const id of want) {
    const msg = fetchedMap[id];
    if (msg) have.push(msg);
  }
  const short = want.length - have.length;
  if (short > 0) {
    return {
      account,
      outcome: "unmeasured",
      resyncRequired: false,
      note: `${short} of ${want.length} messages named by this history page were not fetched; advancing would lose them permanently`,
      fetchIds: want,
      fetchedCount: have.length,
      newMessages: [],
      skippedDuplicates: 0,
      tombstones,
      nextPageToken: null,
      incrementalHistoryId: null,
      maxInternalDateMs: null,
    };
  }

  const newMessages: PreparedGmailMessage[] = [];
  let skippedDuplicates = 0;
  let maxInternalDateMs: number | null = null;

  for (const msg of have) {
    const payloadHash = computePayloadHash(msg);
    const dedupeKey = computeDedupeKey(account, msg.id, payloadHash);
    const internalDateMs = parseInternalDateMs(msg.internalDate);
    if (internalDateMs !== null && (maxInternalDateMs === null || internalDateMs > maxInternalDateMs)) {
      maxInternalDateMs = internalDateMs;
    }
    if (Object.hasOwn(seen, dedupeKey)) {
      skippedDuplicates++;
      continue;
    }
    const messageDigestId = computeMessageDigestId(account, msg.id, payloadHash);
    newMessages.push({
      account,
      messageId: msg.id,
      threadKey: `${account}:${msg.threadId ?? msg.id}`,
      internalDateMs,
      payloadHash,
      dedupeKey,
      messageDigestId,
      raw: msg,
    });
  }

  const nextPageToken =
    typeof page.body.nextPageToken === "string" && page.body.nextPageToken.length > 0
      ? page.body.nextPageToken
      : null;
  const rawHistoryId = page.body.historyId;
  const incrementalHistoryId =
    nextPageToken === null && rawHistoryId !== undefined && rawHistoryId !== null && String(rawHistoryId).length > 0
      ? String(rawHistoryId)
      : null;

  return {
    account,
    outcome: "synced",
    resyncRequired: false,
    fetchIds: want,
    fetchedCount: have.length,
    newMessages,
    skippedDuplicates,
    tombstones,
    nextPageToken,
    incrementalHistoryId,
    maxInternalDateMs,
  };
}

function isDriveRemoved(change: DriveChangeItemInput): boolean {
  return Boolean(change.removed || !change.file);
}

export function stepDriveChangesPage(
  page: DriveChangesPageInput,
  account: AccountLabel,
): DriveStepResult {
  const status = page.status;
  if (status === 410) {
    return {
      account,
      outcome: "failed",
      resyncRequired: true,
      note: "the Drive page token is no longer valid",
      liveFiles: [],
      tombstones: [],
      nextPageToken: null,
      incrementalPageToken: null,
    };
  }
  if (status === null || status === 429 || status >= 500) {
    return {
      account,
      outcome: "unmeasured",
      resyncRequired: false,
      note: `Drive answered ${String(status)}; nothing was read`,
      liveFiles: [],
      tombstones: [],
      nextPageToken: null,
      incrementalPageToken: null,
    };
  }
  if (status !== 200) {
    return {
      account,
      outcome: "failed",
      resyncRequired: false,
      note: `Drive answered ${status}`,
      liveFiles: [],
      tombstones: [],
      nextPageToken: null,
      incrementalPageToken: null,
    };
  }

  const liveFiles: DriveFileInput[] = [];
  const tombstones: DriveTombstone[] = [];
  for (const ch of page.body.changes ?? []) {
    if (isDriveRemoved(ch)) {
      tombstones.push({
        providerId: `gdrive:${ch.fileId}`,
        reason: "removed",
      });
    } else if (ch.file) {
      liveFiles.push(ch.file);
    }
  }

  const nextPageToken =
    typeof page.body.nextPageToken === "string" && page.body.nextPageToken.length > 0
      ? page.body.nextPageToken
      : null;
  const incrementalPageToken =
    nextPageToken === null &&
    typeof page.body.newStartPageToken === "string" &&
    page.body.newStartPageToken.length > 0
      ? page.body.newStartPageToken
      : null;

  return {
    account,
    outcome: "synced",
    resyncRequired: false,
    liveFiles,
    tombstones,
    nextPageToken,
    incrementalPageToken,
  };
}

export function landCursorLedger(
  ledger: CursorLedgerState,
  accountSteps: readonly AccountStepBundle[],
  sinkReport: SinkWriteReport,
  nowIso: string,
): LandLedgerResult {
  if (sinkReport.persistedCount !== sinkReport.plannedCount) {
    return {
      ok: false,
      outcome: "failed",
      heldReason: "partial-write",
      ledger,
    };
  }

  const nextGmail = { ...ledger.gmail };
  const nextDrive = { ...ledger.drive };
  const nextSeen: Record<string, DedupeEntry> = { ...ledger.seen };
  let hadFailure = false;
  let hadUnmeasured = false;

  for (const step of accountSteps) {
    const account = step.account;

    if (step.gmail) {
      const prev = nextGmail[account];
      const g = step.gmail;
      if (g.outcome === "synced") {
        for (const msg of g.newMessages) {
          nextSeen[msg.dedupeKey] = {
            account: msg.account,
            messageId: msg.messageId,
            payloadHash: msg.payloadHash,
            messageDigestId: msg.messageDigestId,
            recordedAt: nowIso,
          };
        }
        const updatedMaxDate =
          g.maxInternalDateMs !== null &&
          (prev.lastInternalDateMs === null || g.maxInternalDateMs > prev.lastInternalDateMs)
            ? g.maxInternalDateMs
            : prev.lastInternalDateMs;

        if (g.incrementalHistoryId !== null) {
          nextGmail[account] = {
            account,
            historyId: g.incrementalHistoryId,
            lastInternalDateMs: updatedMaxDate,
            pageToken: null,
            state: "active",
            resyncRequired: false,
            updatedAt: nowIso,
          };
        } else {
          // Mid-run nextPageToken: do NOT promote historyId until the final page lands.
          nextGmail[account] = {
            account,
            historyId: prev.historyId,
            lastInternalDateMs: updatedMaxDate,
            pageToken: g.nextPageToken,
            state: "active",
            resyncRequired: false,
            updatedAt: nowIso,
          };
        }
      } else if (g.resyncRequired) {
        hadFailure = true;
        nextGmail[account] = {
          ...prev,
          state: "expired",
          resyncRequired: true,
          updatedAt: nowIso,
        };
      } else {
        hadUnmeasured = true;
        nextGmail[account] = {
          ...prev,
          state: "held",
          updatedAt: nowIso,
        };
      }
    }

    if (step.drive) {
      const prev = nextDrive[account];
      const d = step.drive;
      if (d.outcome === "synced") {
        if (d.incrementalPageToken !== null) {
          nextDrive[account] = {
            account,
            pageToken: d.incrementalPageToken,
            state: "active",
            resyncRequired: false,
            updatedAt: nowIso,
          };
        } else {
          // Mid-run nextPageToken: preserve starting pageToken until newStartPageToken lands.
          nextDrive[account] = {
            ...prev,
            state: "active",
            resyncRequired: false,
            updatedAt: nowIso,
          };
        }
      } else if (d.resyncRequired) {
        hadFailure = true;
        nextDrive[account] = {
          ...prev,
          state: "expired",
          resyncRequired: true,
          updatedAt: nowIso,
        };
      } else {
        hadUnmeasured = true;
        nextDrive[account] = {
          ...prev,
          state: "held",
          updatedAt: nowIso,
        };
      }
    }
  }

  return {
    ok: !hadFailure,
    outcome: hadFailure ? "failed" : hadUnmeasured ? "held" : "synced",
    ledger: {
      schema: CURSOR_LEDGER_SCHEMA,
      version: 1,
      gmail: nextGmail,
      drive: nextDrive,
      seen: nextSeen,
    },
  };
}
