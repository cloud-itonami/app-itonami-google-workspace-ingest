import {
  type InterfaceType,
  type ObjectType,
  OntologyEntityTypeEnum,
  defineCreateObjectAction,
  defineLink,
  defineObject,
  importOntologyEntity,
  importSharedPropertyType,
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

// Canonical SharedPropertyTypes imported from com-junkawasaki/west-manifest governance-core (zero local duplication)
export const sptValidationDigest = importSharedPropertyType({
  apiName: "validationDigest",
  packageName: "gov",
  typeHint: "string",
});
export const sptExecutionMode = importSharedPropertyType({
  apiName: "executionMode",
  packageName: "gov",
  typeHint: "string",
});
export const sptEgressPermitted = importSharedPropertyType({
  apiName: "egressPermitted",
  packageName: "gov",
  typeHint: "boolean",
});
export const sptGovernanceStatus = importSharedPropertyType({
  apiName: "governanceStatus",
  packageName: "gov",
  typeHint: "string",
});

// Canonical InterfaceType imported from west-manifest.governance-core
export const extDomainGovernedArtifact = {
  __type: OntologyEntityTypeEnum.INTERFACE_TYPE,
  apiName: "gov.DomainGovernedArtifact",
  displayMetadata: {
    displayName: "DomainGovernedArtifact",
    description: "Canonical governed artifact interface imported from west-manifest governance-core.",
  },
  status: { type: "active" as const },
  extendsInterfaces: [],
  links: [],
  propertiesV2: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
  propertiesV3: {
    "gov.validationDigest": { required: true, sharedPropertyType: sptValidationDigest },
    "gov.executionMode": { required: true, sharedPropertyType: sptExecutionMode },
    "gov.egressPermitted": { required: true, sharedPropertyType: sptEgressPermitted },
    "gov.governanceStatus": { required: true, sharedPropertyType: sptGovernanceStatus },
  },
} as const;
importOntologyEntity(extDomainGovernedArtifact as unknown as Parameters<typeof importOntologyEntity>[0]);

// Canonical parent ObjectTypes imported for cross-ontology defineLink
export const extRepositoryAnchor = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "gov.RepositoryAnchor",
  displayName: "Repository Anchor",
  pluralDisplayName: "Repository Anchors",
  primaryKeyPropertyApiName: "repoId",
  titlePropertyApiName: "repoId",
  properties: [
    { apiName: "repoId", type: "string", displayName: "Repository ID" },
    { apiName: "org", type: "string", displayName: "Owned Organization" },
    { apiName: "verificationState", type: "string", displayName: "Verification State" },
  ],
} as const;
importOntologyEntity(extRepositoryAnchor as unknown as Parameters<typeof importOntologyEntity>[0]);

export const extCanonicalParent = {
  __type: OntologyEntityTypeEnum.OBJECT_TYPE,
  apiName: "oac.SekaiShushuDomain",
  displayName: "Sekai Shushu Domain",
  pluralDisplayName: "Sekai Shushu Domains",
  primaryKeyPropertyApiName: "domainId",
  titlePropertyApiName: "domainId",
  properties: [
    { apiName: "domainId", type: "string", displayName: "Canonical Parent ID" },
    { apiName: "canonicalCode", type: "string", displayName: "Canonical Code" },
  ],
} as const;
importOntologyEntity(extCanonicalParent as unknown as Parameters<typeof importOntologyEntity>[0]);

const interfaceMapping = [
  {
    implements: extDomainGovernedArtifact as unknown as InterfaceType,
    propertyMapping: [
      { interfaceProperty: "gov.validationDigest", mapsTo: "validationDigest" },
      { interfaceProperty: "gov.executionMode", mapsTo: "executionMode" },
      { interfaceProperty: "gov.egressPermitted", mapsTo: "egressPermitted" },
      { interfaceProperty: "gov.governanceStatus", mapsTo: "governanceStatus" },
    ],
  },
];

export const objWorkspaceTenant = defineObject({
  apiName: "WorkspaceTenant",
  displayName: "Workspace Tenant",
  pluralDisplayName: "Workspace Tenants",
  description: "A single Google Workspace tenant governed by one resident actor and one ingest gate.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    tenantDomain: str(),
    adminConsentGranted: bool(),
    lastProvisionedAt: ts(),
    isicCode: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objResidentActor = defineObject({
  apiName: "ResidentActor",
  displayName: "Resident Actor",
  pluralDisplayName: "Resident Actors",
  description: "A per-tenant resident process that reads workspace data through the gate without sending HTTP or holding credentials.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    actorLabel: str(),
    isActive: bool(),
    activatedAt: ts(),
    deactivatedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objIngestStream = defineObject({
  apiName: "IngestStream",
  displayName: "Ingest Stream",
  pluralDisplayName: "Ingest Streams",
  description: "One of the three cursor-tracked streams (mail, files, calendar) within a resident actor.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    streamKind: str(),
    apiEndpoint: str(),
    cursorExpiryMode: str(),
    lastSyncedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objCursorState = defineObject({
  apiName: "CursorState",
  displayName: "Cursor State",
  pluralDisplayName: "Cursor States",
  description: "The current cursor position for a single ingest stream, tracking incremental data retrieval.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    cursorValue: str(),
    isExpired: bool(),
    expiredAt: ts(),
    lastAdvancedAt: ts(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objIngestGate = defineObject({
  apiName: "IngestGate",
  displayName: "Ingest Gate",
  pluralDisplayName: "Ingest Gates",
  description: "A deny-by-default gate controlling whether a resident actor may proceed with ingestion for a tenant.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    isAllowlisted: bool(),
    lastToggledAt: ts(),
    statusLabel: str(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const objIngestReceipt = defineObject({
  apiName: "IngestReceipt",
  displayName: "Ingest Receipt",
  pluralDisplayName: "Ingest Receipts",
  description: "An immutable record emitted after a successful ingest cycle, documenting what was processed.",
  primaryKeyPropertyApiName: "entityId",
  titlePropertyApiName: "entityId",
  implementsInterfaces: interfaceMapping,
  properties: {
    entityId: str(),
    receiptDigest: str(),
    itemsProcessed: int(),
    emittedAt: ts(),
    isVerified: bool(),
    repositoryAnchorId: str(),
    canonicalTargetId: str(),
    ontologyVerificationState: str(),
    validationDigest: { type: "string" as const, sharedPropertyType: sptValidationDigest },
    executionMode: { type: "string" as const, sharedPropertyType: sptExecutionMode },
    egressPermitted: { type: "boolean" as const, sharedPropertyType: sptEgressPermitted },
    governanceStatus: { type: "string" as const, sharedPropertyType: sptGovernanceStatus },
    createdAt: ts(),
    updatedAt: ts(),
  },
});

export const linkTenantHasResident = defineLink({
  apiName: "tenantHasResident",
  one: {
    object: objWorkspaceTenant,
    metadata: {
      apiName: "residentActors",
      displayName: "residentActors",
      pluralDisplayName: "residentActors",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objResidentActor,
    metadata: {
      apiName: "tenant",
      displayName: "tenant",
      pluralDisplayName: "tenant",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkResidentOwnsStreams = defineLink({
  apiName: "residentOwnsStreams",
  one: {
    object: objResidentActor,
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
      apiName: "residentActor",
      displayName: "residentActor",
      pluralDisplayName: "residentActor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkStreamTracksCursor = defineLink({
  apiName: "streamTracksCursor",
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
      apiName: "ingestStream",
      displayName: "ingestStream",
      pluralDisplayName: "ingestStream",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkTenantGuardedByGate = defineLink({
  apiName: "tenantGuardedByGate",
  one: {
    object: objWorkspaceTenant,
    metadata: {
      apiName: "ingestGates",
      displayName: "ingestGates",
      pluralDisplayName: "ingestGates",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objIngestGate,
    metadata: {
      apiName: "tenant",
      displayName: "tenant",
      pluralDisplayName: "tenant",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkResidentEmitsReceipt = defineLink({
  apiName: "residentEmitsReceipt",
  one: {
    object: objResidentActor,
    metadata: {
      apiName: "ingestReceipts",
      displayName: "ingestReceipts",
      pluralDisplayName: "ingestReceipts",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objIngestReceipt,
    metadata: {
      apiName: "residentActor",
      displayName: "residentActor",
      pluralDisplayName: "residentActor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "entityId",
});

export const linkToRepositoryAnchor = defineLink({
  apiName: "googleWorkspaceIngestToRepositoryAnchor",
  one: {
    object: extRepositoryAnchor as unknown as ObjectType,
    metadata: {
      apiName: "googleWorkspaceIngestGovernedRecords",
      displayName: "googleWorkspaceIngestGovernedRecords",
      pluralDisplayName: "googleWorkspaceIngestGovernedRecords",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objWorkspaceTenant,
    metadata: {
      apiName: "repositoryAnchor",
      displayName: "repositoryAnchor",
      pluralDisplayName: "repositoryAnchor",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "repositoryAnchorId",
});

export const linkToCanonicalParent = defineLink({
  apiName: "googleWorkspaceIngestToCanonicalParent",
  one: {
    object: extCanonicalParent as unknown as ObjectType,
    metadata: {
      apiName: "googleWorkspaceIngestDomainItems",
      displayName: "googleWorkspaceIngestDomainItems",
      pluralDisplayName: "googleWorkspaceIngestDomainItems",
      visibility: "NORMAL",
    },
  },
  toMany: {
    object: objWorkspaceTenant,
    metadata: {
      apiName: "canonicalDomain",
      displayName: "canonicalDomain",
      pluralDisplayName: "canonicalDomain",
      visibility: "NORMAL",
    },
  },
  manyForeignKeyProperty: "canonicalTargetId",
});

export const actionAdvanceCursor = defineCreateObjectAction({
  objectType: objCursorState,
  apiName: "advance-cursor",
  displayName: "Advance Cursor",
  description: "Advance the cursor value for an ingest stream after a successful incremental read.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    cursorValue: reqStr(),
    isExpired: reqBool(),
    expiredAt: reqTs(),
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
  description: "Mark a cursor as expired, triggering a full replay on the next sync cycle.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    cursorValue: reqStr(),
    isExpired: reqBool(),
    expiredAt: reqTs(),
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
  description: "Deactivate a resident actor, halting all ingest activity for its tenant.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    actorLabel: reqStr(),
    isActive: reqBool(),
    activatedAt: reqTs(),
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
  description: "Toggle the allowlist status of an ingest gate to permit or deny ingestion.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    isAllowlisted: reqBool(),
    lastToggledAt: reqTs(),
    statusLabel: reqStr(),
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
  description: "Emit a new ingest receipt recording the outcome of a completed ingest cycle.",
  status: "active",
  parameterConfiguration: {
    entityId: reqStr(),
    receiptDigest: reqStr(),
    itemsProcessed: reqInt(),
    emittedAt: reqTs(),
    egressPermitted: reqBool(),
    executionMode: reqChoice(["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"]),
    validationDigest: reqStr(),
    governanceStatus: reqChoice(["admitted", "passed", "recorded", "blocked"]),
    createdAt: reqTs(),
  },
});
