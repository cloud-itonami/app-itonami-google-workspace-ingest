import {
  defineCreateObjectAction,
  defineInterface,
  defineLink,
  defineObject,
  defineSharedPropertyType,
} from "@osdk/maker";

const str = () => ({ type: "string" as const });
const int = () => ({ type: "integer" as const });
const dbl = () => ({ type: "double" as const });
const bool = () => ({ type: "boolean" as const });
const ts = () => ({ type: "timestamp" as const });

const oneOf = (values: readonly string[]) => ({
  type: "oneOf" as const,
  oneOf: values.map((value) => ({
    label: value,
    value: { type: "string" as const, string: value },
  })),
});

const reqStr = () => ({ customParameterType: "string" as const, required: true });
const reqInt = () => ({ customParameterType: "integer" as const, required: true });
const reqDbl = () => ({ customParameterType: "double" as const, required: true });
const reqBool = () => ({ customParameterType: "boolean" as const, required: true });
const reqTs = () => ({ customParameterType: "timestamp" as const, required: true });
const reqChoice = (values: readonly string[]) => ({
  customParameterType: "string" as const,
  required: true,
  allowedValues: oneOf(values),
});

export const sptValidationDigest = defineSharedPropertyType({
  apiName: "validationDigest",
  displayName: "Validation Digest",
  type: "string",
  description: "SHA-256 digest binding VALIDATE_ONLY admission to VALIDATE_AND_EXECUTE.",
});
export const sptExecutionMode = defineSharedPropertyType({
  apiName: "executionMode",
  displayName: "Execution Mode",
  type: "string",
  description: "Palantir OSDK governed execution mode.",
});
export const sptEgressPermitted = defineSharedPropertyType({
  apiName: "egressPermitted",
  displayName: "Egress Permitted",
  type: "boolean",
  description: "Green-Cross ADR-2608130100 egress posture (false by default).",
});
export const sptGovernanceStatus = defineSharedPropertyType({
  apiName: "governanceStatus",
  displayName: "Governance Status",
  type: "string",
  description: "Fail-closed OSDK governance state.",
});

export const domainGovernedArtifact = defineInterface({
  apiName: "DomainGovernedArtifact",
  displayName: "DomainGovernedArtifact",
  description: "Common governed interface for cloud-itonami/app-itonami-google-workspace-ingest under ADR-2608130100 and ADR-0093.",
  properties: {
    validationDigest: sptValidationDigest,
    executionMode: sptExecutionMode,
    egressPermitted: sptEgressPermitted,
    governanceStatus: sptGovernanceStatus,
  },
});

const interfaceMapping = [
  {
    implements: domainGovernedArtifact,
    propertyMapping: [
      { interfaceProperty: "validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objWorkspaceTenant = defineObject({
  apiName: "WorkspaceTenant",
  displayName: "Workspace Tenant",
  pluralDisplayName: "Workspace Tenants",
  description: "A single Google Workspace tenant that the importer actor is scoped to. Holds the admin consent grant and throttle budget.",
  primaryKeyPropertyApiName: "tenantId",
  titlePropertyApiName: "tenantId",
  implementsInterfaces: interfaceMapping,
  properties: {
    tenantId: str(),
    displayName: str(),
    adminConsentGranted: bool(),
    throttleBudgetRemaining: int(),
    lastSyncedAt: ts(),
    residentId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objIngestStream = defineObject({
  apiName: "IngestStream",
  displayName: "Ingest Stream",
  pluralDisplayName: "Ingest Streams",
  description: "One of the three delta-tracking streams (mail, files, calendar) managed by the importer actor. Each stream has its own cursor semantics.",
  primaryKeyPropertyApiName: "streamId",
  titlePropertyApiName: "streamId",
  implementsInterfaces: interfaceMapping,
  properties: {
    streamId: str(),
    apiEndpoint: str(),
    cursorType: str(),
    cursorExpired: bool(),
    lastCursorAdvance: ts(),
    tenantId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objCursorState = defineObject({
  apiName: "CursorState",
  displayName: "Cursor State",
  pluralDisplayName: "Cursor States",
  description: "The persisted cursor value for a given ingest stream, including expiry tracking and re-read triggers.",
  primaryKeyPropertyApiName: "cursorStateId",
  titlePropertyApiName: "cursorStateId",
  implementsInterfaces: interfaceMapping,
  properties: {
    cursorStateId: str(),
    cursorValue: str(),
    expiryReason: str(),
    requiresFullReread: bool(),
    lastUpdated: ts(),
    streamId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objIngestGate = defineObject({
  apiName: "IngestGate",
  displayName: "Ingest Gate",
  pluralDisplayName: "Ingest Gates",
  description: "The deny-by-default gate that sits in front of the importer actor, controlling which tenants and streams are permitted to execute.",
  primaryKeyPropertyApiName: "gateId",
  titlePropertyApiName: "gateId",
  implementsInterfaces: interfaceMapping,
  properties: {
    gateId: str(),
    defaultPolicy: str(),
    allowlistedTenants: str(),
    httpDisabled: bool(),
    credentialFree: bool(),
    residentId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objIngestReceipt = defineObject({
  apiName: "IngestReceipt",
  displayName: "Ingest Receipt",
  pluralDisplayName: "Ingest Receipts",
  description: "A governance record produced after a successful stream sync, documenting coverage, cursor advancement, and timing.",
  primaryKeyPropertyApiName: "receiptId",
  titlePropertyApiName: "receiptId",
  implementsInterfaces: interfaceMapping,
  properties: {
    receiptId: str(),
    recordsProcessed: int(),
    coveragePercent: dbl(),
    startedAt: ts(),
    completedAt: ts(),
    streamId: str(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objResidentActor = defineObject({
  apiName: "ResidentActor",
  displayName: "Resident Actor",
  pluralDisplayName: "Resident Actors",
  description: "The single resident actor per tenant that runs the importer. Bots read from it but never execute it directly.",
  primaryKeyPropertyApiName: "residentId",
  titlePropertyApiName: "residentId",
  implementsInterfaces: interfaceMapping,
  properties: {
    residentId: str(),
    actorManifestRef: str(),
    blueprintId: str(),
    isicCode: str(),
    active: bool(),
    validationDigest: str(),
    executionMode: str(),
    egressPermitted: bool(),
    governanceStatus: str(),
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkTenantHasStreams = defineLink({
  apiName: "tenantHasStreams",
  one: {
    object: objWorkspaceTenant,
    metadata: {
      apiName: "ingestStreams",
      displayName: "ingestStreams",
      pluralDisplayName: "ingestStreams",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objIngestStream,
    metadata: {
      apiName: "tenant",
      displayName: "tenant",
      pluralDisplayName: "tenant",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "tenantId",
});

export const linkStreamHasCursorState = defineLink({
  apiName: "streamHasCursorState",
  one: {
    object: objIngestStream,
    metadata: {
      apiName: "cursorStates",
      displayName: "cursorStates",
      pluralDisplayName: "cursorStates",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objCursorState,
    metadata: {
      apiName: "stream",
      displayName: "stream",
      pluralDisplayName: "stream",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "streamId",
});

export const linkStreamProducedReceipt = defineLink({
  apiName: "streamProducedReceipt",
  one: {
    object: objIngestStream,
    metadata: {
      apiName: "receipts",
      displayName: "receipts",
      pluralDisplayName: "receipts",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objIngestReceipt,
    metadata: {
      apiName: "stream",
      displayName: "stream",
      pluralDisplayName: "stream",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "streamId",
});

export const linkResidentActorGatedBy = defineLink({
  apiName: "residentActorGatedBy",
  one: {
    object: objResidentActor,
    metadata: {
      apiName: "gates",
      displayName: "gates",
      pluralDisplayName: "gates",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objIngestGate,
    metadata: {
      apiName: "residentActors",
      displayName: "residentActors",
      pluralDisplayName: "residentActors",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "residentId",
});

export const linkResidentActorServesTenant = defineLink({
  apiName: "residentActorServesTenant",
  one: {
    object: objResidentActor,
    metadata: {
      apiName: "servedTenants",
      displayName: "servedTenants",
      pluralDisplayName: "servedTenants",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objWorkspaceTenant,
    metadata: {
      apiName: "residentActors",
      displayName: "residentActors",
      pluralDisplayName: "residentActors",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "residentId",
});

export const actionAdvanceCursor = defineCreateObjectAction({
  objectType: objCursorState,
  apiName: "advance-cursor",
  displayName: "Advance Cursor",
  description: "Advance the cursor value for a stream after a successful delta fetch, recording the new token and resetting expiry flags.",
  status: "active",
  parameterConfiguration: {
    cursorStateId: reqStr(),
    cursorValue: reqStr(),
    expiryReason: reqStr(),
    requiresFullReread: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionMarkCursorExpired = defineCreateObjectAction({
  objectType: objCursorState,
  apiName: "mark-cursor-expired",
  displayName: "Mark Cursor Expired",
  description: "Flag a cursor as expired when the API returns a 404 (too old), 410 (gone), or when a newStartPageToken is received.",
  status: "active",
  parameterConfiguration: {
    cursorStateId: reqStr(),
    cursorValue: reqStr(),
    expiryReason: reqStr(),
    requiresFullReread: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionEmitIngestReceipt = defineCreateObjectAction({
  objectType: objIngestReceipt,
  apiName: "emit-ingest-receipt",
  displayName: "Emit Ingest Receipt",
  description: "Produce a governance receipt after a stream sync completes, recording records processed, coverage, and timing.",
  status: "active",
  parameterConfiguration: {
    receiptId: reqStr(),
    recordsProcessed: reqInt(),
    coveragePercent: reqDbl(),
    startedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionToggleGateAllowlist = defineCreateObjectAction({
  objectType: objIngestGate,
  apiName: "toggle-gate-allowlist",
  displayName: "Toggle Gate Allowlist",
  description: "Add or remove a tenant ID from the gate's allowlist to control which tenants may execute the importer.",
  status: "active",
  parameterConfiguration: {
    gateId: reqStr(),
    defaultPolicy: reqStr(),
    allowlistedTenants: reqStr(),
    httpDisabled: reqBool(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});

export const actionDeactivateResident = defineCreateObjectAction({
  objectType: objResidentActor,
  apiName: "deactivate-resident",
  displayName: "Deactivate Resident",
  description: "Mark a resident actor as inactive, halting all stream processing for its associated tenant.",
  status: "active",
  parameterConfiguration: {
    residentId: reqStr(),
    actorManifestRef: reqStr(),
    blueprintId: reqStr(),
    isicCode: reqStr(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
