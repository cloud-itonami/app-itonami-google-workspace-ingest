export const ACCOUNT_LABELS = ["personal", "work"] as const;
export type AccountLabel = (typeof ACCOUNT_LABELS)[number];

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const TRIAGE_CATEGORIES = [
  "travel-ticket",
  "action-required",
  "billing",
  "security",
  "social",
  "newsletter",
  "other",
] as const;
export type TriageCategory = (typeof TRIAGE_CATEGORIES)[number];

export const SUGGESTED_APPS = ["otegami", "hozon", "yotei", "linear"] as const;
export type SuggestedApp = (typeof SUGGESTED_APPS)[number];

export const REQUIRED_ATTESTATIONS = [
  "council-charter-attestation",
  "tenant-consent-recorded",
  "delegation-scope-is-read-only",
  "no-platform-held-key-baseline",
  "retention-policy-bound",
  "murakumo-only-inference-baseline",
  "append-only-gate-baseline",
] as const;
export type RequiredAttestation = (typeof REQUIRED_ATTESTATIONS)[number];

export const CURSOR_LEDGER_SCHEMA = "itonami.gws-bridge.cursor-ledger.v1" as const;
export const OTEGAMI_BUNDLE_SCHEMA = "itonami.otegami.envelope-bundle.v1" as const;
export const HOZON_MANIFEST_SCHEMA = "itonami.hozon.attachment-manifest.v1" as const;
export const MANIMANI_TRIAGE_SCHEMA = "itonami.manimani.triage-record.v1" as const;
export const RELAY_COMPAT_SCHEMA = "awai-email-inbound.v1" as const;
export const STORE_SCHEMA = "mail-relay.store.v1" as const;
export const SNAPSHOT_COMPAT = "b2-snapshot-v2" as const;
export const ENVELOPE_VERSION = 1 as const;
export const DEFAULT_CHUNK_BYTES = 1024 * 1024;
export const BRIDGE_ACTOR_ID = "cloud-itonami/actor-google-workspace-ingest" as const;

export interface WsjfReadyFields {
  readonly status: "unmeasured" | "measured";
  readonly userBusinessValue: number | null;
  readonly timeCriticality: number | null;
  readonly riskReductionOpportunityEnablement: number | null;
  readonly jobSize: number | null;
  readonly score: number | null;
}

export function createUnmeasuredWsjf(): WsjfReadyFields {
  return {
    status: "unmeasured",
    userBusinessValue: null,
    timeCriticality: null,
    riskReductionOpportunityEnablement: null,
    jobSize: null,
    score: null,
  };
}

export type GateAttestationsInput =
  | ReadonlySet<string>
  | readonly string[]
  | Readonly<Record<string, boolean | undefined>>
  | null
  | undefined;

export interface GateVerdict {
  readonly status: "ready" | "blocked";
  readonly missing: readonly RequiredAttestation[];
  readonly required: readonly RequiredAttestation[];
}

export type CursorStateKind = "active" | "held" | "expired";

export interface GmailAccountCursor {
  readonly account: AccountLabel;
  readonly historyId: string | null;
  readonly lastInternalDateMs: number | null;
  readonly pageToken: string | null;
  readonly state: CursorStateKind;
  readonly resyncRequired: boolean;
  readonly updatedAt: string;
}

export interface DriveAccountCursor {
  readonly account: AccountLabel;
  readonly pageToken: string | null;
  readonly state: CursorStateKind;
  readonly resyncRequired: boolean;
  readonly updatedAt: string;
}

export interface DedupeEntry {
  readonly account: AccountLabel;
  readonly messageId: string;
  readonly payloadHash: string;
  readonly messageDigestId: string;
  readonly recordedAt: string;
}

export interface CursorLedgerState {
  readonly schema: typeof CURSOR_LEDGER_SCHEMA;
  readonly version: 1;
  readonly gmail: Record<AccountLabel, GmailAccountCursor>;
  readonly drive: Record<AccountLabel, DriveAccountCursor>;
  readonly seen: Record<string, DedupeEntry>;
}

export interface RawGmailHeader {
  readonly name: string;
  readonly value: string;
}

export interface RawGmailAttachmentInput {
  readonly attachmentId: string;
  readonly filename?: string;
  readonly mimeType: string;
  readonly sizeBytes?: number;
  readonly dataBase64url?: string;
}

export interface RawGmailPayloadBody {
  readonly size?: number;
  readonly data?: string;
  readonly attachmentId?: string;
}

export interface RawGmailPayloadPart {
  readonly partId?: string;
  readonly mimeType?: string;
  readonly filename?: string;
  readonly headers?: readonly RawGmailHeader[];
  readonly body?: RawGmailPayloadBody;
  readonly parts?: readonly RawGmailPayloadPart[];
}

export interface RawGmailMessageInput {
  readonly id: string;
  readonly threadId?: string;
  readonly labelIds?: readonly string[];
  readonly snippet?: string;
  readonly internalDate?: string | number;
  readonly raw?: string;
  readonly payload?: RawGmailPayloadPart;
  readonly attachments?: readonly RawGmailAttachmentInput[];
}

export interface GmailHistoryStub {
  readonly id: string;
  readonly threadId?: string;
  readonly labelIds?: readonly string[];
}

export interface GmailHistoryEntry {
  readonly id?: string;
  readonly messagesAdded?: readonly { readonly message: GmailHistoryStub }[];
  readonly messagesDeleted?: readonly { readonly message: GmailHistoryStub }[];
}

export interface GmailHistoryPageInput {
  readonly status: number | null;
  readonly body: {
    readonly history?: readonly GmailHistoryEntry[];
    readonly historyId?: string | number;
    readonly nextPageToken?: string;
  };
  readonly fetchedMessages?: Readonly<Record<string, RawGmailMessageInput>>;
}

export interface DriveFileInput {
  readonly id: string;
  readonly name?: string;
  readonly mimeType?: string;
  readonly modifiedTime?: string;
  readonly size?: string | number;
  readonly sha256Checksum?: string;
  readonly dataBase64url?: string;
}

export interface DriveChangeItemInput {
  readonly fileId: string;
  readonly removed?: boolean;
  readonly file?: DriveFileInput | null;
}

export interface DriveChangesPageInput {
  readonly status: number | null;
  readonly body: {
    readonly changes?: readonly DriveChangeItemInput[];
    readonly nextPageToken?: string;
    readonly newStartPageToken?: string;
  };
}

export interface OfflineFixtureAccountData {
  readonly inboxId?: string;
  readonly gmail?: GmailHistoryPageInput;
  readonly drive?: DriveChangesPageInput;
}

export interface OfflineFixtureBundle {
  readonly schema?: string;
  readonly accounts: Partial<Record<AccountLabel, OfflineFixtureAccountData>>;
}

export interface EnvelopeRecipient {
  readonly "recipient/id": string;
  readonly "recipient/kind": "did";
  readonly "recipient/pub": string;
  readonly "recipient/ephemeral-pub": string;
  readonly "recipient/iv": string;
  readonly "recipient/wrapped": string;
}

export interface EnvelopeDescriptor {
  readonly "envelope/id": string;
  readonly "envelope/version": typeof ENVELOPE_VERSION;
  readonly "envelope/alg": "aes-256-gcm";
  readonly "envelope/kdf": "hkdf-sha256";
  readonly "envelope/kem": "x25519";
  readonly "envelope/chunk-bytes": number;
  readonly "envelope/chunks": number;
  readonly "envelope/nonce-epoch": number;
  readonly "envelope/recipients": readonly EnvelopeRecipient[];
}

export interface OtegamiClearIndex {
  readonly id: string;
  readonly inbox: string;
  readonly account: AccountLabel;
  readonly senderDomain: string;
  readonly receivedAt: string;
  readonly size: number;
  readonly ciphertextDigest: string;
  readonly cid: string;
  readonly custody: "self";
  readonly sealed: true;
}

export interface OtegamiObjectKeys {
  readonly raw: string;
  readonly parsed: string;
  readonly envelope: string;
  readonly index: string;
}

export interface OtegamiEnvelopeBundle {
  readonly schema: typeof OTEGAMI_BUNDLE_SCHEMA;
  readonly relayCompatSchema: typeof RELAY_COMPAT_SCHEMA;
  readonly storeSchema: typeof STORE_SCHEMA;
  readonly snapshotCompat: typeof SNAPSHOT_COMPAT;
  readonly account: AccountLabel;
  readonly inboxId: string;
  readonly messageDigestId: string;
  readonly shortId: string;
  readonly sourceMessageId: string;
  readonly threadKey: string;
  readonly receivedAt: string;
  readonly custody: "self";
  readonly cidCovers: "ciphertext";
  readonly ciphertextDigest: string;
  readonly cid: string;
  readonly sizeBytes: number;
  readonly objectKeys: OtegamiObjectKeys;
  readonly envelope: {
    readonly raw: EnvelopeDescriptor;
    readonly parsed: EnvelopeDescriptor;
    readonly schema: typeof RELAY_COMPAT_SCHEMA;
    readonly custody: "self";
    readonly cidCovers: "ciphertext";
    readonly storeSchema: typeof STORE_SCHEMA;
  };
  readonly rawChunksBase64url: readonly string[];
  readonly parsedChunksBase64url: readonly string[];
  readonly clearIndex: OtegamiClearIndex;
  readonly attachmentIds: readonly string[];
}

export interface HozonAttachmentManifest {
  readonly schema: typeof HOZON_MANIFEST_SCHEMA;
  readonly attachmentId: string;
  readonly source: "gmail-attachment" | "drive-file";
  readonly account: AccountLabel;
  readonly sha256: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly sealedRef: string;
  readonly sourceMessageDigest: string;
  readonly ciphertextDigest: string | null;
  readonly cid: string | null;
  readonly envelopeId: string | null;
  readonly modifiedAt?: string;
}

export interface HozonSealedArtifact {
  readonly manifest: HozonAttachmentManifest;
  readonly envelope?: EnvelopeDescriptor;
  readonly sealedChunks?: readonly Uint8Array[];
}

export interface TayoriJushinMailProjection {
  readonly messageId: string;
  readonly inboxId: string;
  readonly providerKind: "kagi_gmail";
  readonly personaAddress: string;
  readonly senderDomain: string;
  readonly subjectRedacted: string;
  readonly ciphertextCid: string;
  readonly receivedAtUnix: number;
  readonly sealedAdr0046: true;
}

export interface ManimaniTriageRecord {
  readonly schema: typeof MANIMANI_TRIAGE_SCHEMA;
  readonly id: string;
  readonly messageDigestId: string;
  readonly account: AccountLabel;
  readonly threadKey: string;
  readonly receivedAt: string;
  readonly senderDomain: string;
  readonly senderOrg: string;
  readonly category: TriageCategory;
  readonly actionSummary: string;
  readonly actionHint: string;
  readonly deadline: string | null;
  readonly unreadBody: boolean;
  readonly requiresOwner: boolean;
  readonly suggestedApp: SuggestedApp;
  readonly linearLinkCandidate: string | null;
  readonly attachmentCount: number;
  readonly hozonRefs: readonly string[];
  readonly otegamiEnvelopeCid: string;
  readonly wsjf: WsjfReadyFields;
  readonly tayoriProjection: TayoriJushinMailProjection;
}

export type OsdkBridgeActionName =
  | "advance-cursor"
  | "mark-cursor-expired"
  | "emit-ingest-receipt";

export interface OsdkActionIntent {
  readonly actionApiName: OsdkBridgeActionName;
  readonly executionMode: ExecutionMode;
  readonly egressPermitted: boolean;
  readonly validationDigest: string;
  readonly params: Readonly<Record<string, unknown>>;
}

export interface AccountStepSummary {
  readonly account: AccountLabel;
  readonly gmailOutcome: "synced" | "unmeasured" | "failed" | "skipped";
  readonly gmailResyncRequired: boolean;
  readonly gmailNote?: string;
  readonly gmailFetchedCount: number;
  readonly gmailNewCount: number;
  readonly gmailSkippedDuplicates: number;
  readonly gmailTombstoneCount: number;
  readonly gmailNextPageToken: string | null;
  readonly gmailIncrementalHistoryId: string | null;
  readonly driveOutcome: "synced" | "unmeasured" | "failed" | "skipped";
  readonly driveResyncRequired: boolean;
  readonly driveNote?: string;
  readonly driveLiveFileCount: number;
  readonly driveTombstoneCount: number;
  readonly driveNextPageToken: string | null;
  readonly driveIncrementalPageToken: string | null;
}

export interface SinkWriteReport {
  readonly plannedCount: number;
  readonly persistedCount: number;
}

export type SinkWriterFn = (artifacts: {
  readonly outDir?: string;
  readonly bundles: readonly OtegamiEnvelopeBundle[];
  readonly hozonArtifacts: readonly HozonSealedArtifact[];
  readonly triageRecords: readonly ManimaniTriageRecord[];
  readonly tayoriMails: readonly TayoriJushinMailProjection[];
  readonly receipt: Record<string, unknown>;
}) => Promise<SinkWriteReport> | SinkWriteReport;

export interface BridgeRunConfig {
  readonly mode: "fixture" | "live";
  readonly accounts?: readonly AccountLabel[];
  readonly egressPermitted?: boolean;
  readonly attestations?: GateAttestationsInput;
  readonly oauthHandles?: Partial<Record<AccountLabel, string>>;
  readonly inboxIds?: Partial<Record<AccountLabel, string>>;
  readonly recipientPubB64url?: string;
  readonly recipientId?: string;
  readonly fixturePath?: string;
  readonly fixture?: OfflineFixtureBundle;
  readonly ledgerPath?: string;
  readonly outDir?: string;
  readonly expectedValidationDigest?: string;
  readonly nowIso?: string;
  readonly chunkBytes?: number;
  readonly maxResults?: number;
  readonly env?: NodeJS.ProcessEnv;
  readonly kagitabaBin?: string;
  readonly fetchFn?: typeof fetch;
  readonly sinkWriter?: SinkWriterFn;
  readonly forbiddenPlaintextMarkers?: readonly string[];
}

export interface IngestPlanResult {
  readonly ok: boolean;
  readonly executionMode: "VALIDATE_ONLY";
  readonly mode: "fixture" | "live";
  readonly egressPermitted: boolean;
  readonly gate: GateVerdict;
  readonly reason?: string;
  readonly validationDigest: string;
  readonly accounts: readonly AccountStepSummary[];
  readonly plannedNewMessages: number;
  readonly skippedDuplicates: number;
  readonly plannedDriveFiles: number;
  readonly credentialHandlesVerified: Readonly<Partial<Record<AccountLabel, string>>>;
  readonly osdkActionIntents: readonly OsdkActionIntent[];
  readonly evaluatedAt: string;
}

export interface IngestSyncResult {
  readonly ok: boolean;
  readonly executionMode: "VALIDATE_AND_EXECUTE";
  readonly mode: "fixture" | "live";
  readonly egressPermitted: boolean;
  readonly gate: GateVerdict;
  readonly reason?: string;
  readonly heldReason?: string;
  readonly validationDigest: string;
  readonly accounts: readonly AccountStepSummary[];
  readonly newMessages: number;
  readonly skippedDuplicates: number;
  readonly otegamiBundles: readonly OtegamiEnvelopeBundle[];
  readonly hozonManifests: readonly HozonAttachmentManifest[];
  readonly triageRecords: readonly ManimaniTriageRecord[];
  readonly tayoriMails: readonly TayoriJushinMailProjection[];
  readonly ledgerUpdated: boolean;
  readonly osdkActionIntents: readonly OsdkActionIntent[];
  readonly outputPaths?: Readonly<Record<string, string>>;
  readonly completedAt: string;
}
