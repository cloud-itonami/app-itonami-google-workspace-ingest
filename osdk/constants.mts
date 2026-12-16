export const REPO_FULL_NAME = "cloud-itonami/app-itonami-google-workspace-ingest" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-google-workspace-inges-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.googleworkspaceingest" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiGoogleWorkspaceIngest" as const;
export const ONTOLOGY_DISPLAY_NAME = "Google Workspace Ingest Ontology" as const;
export const ONTOLOGY_SUMMARY = "Ontology for a deny-by-default Google Workspace importer actor that tracks three cursor streams (mail, files, calendar) per tenant without sending HTTP or holding credentials." as const;
export const INTERFACE_API_NAME = "gov.DomainGovernedArtifact" as const;
export const CROSS_ONTOLOGY_MODE = true as const;
export const ONTOLOGY_VERIFICATION_STATE = "hypothesis" as const;
export const CANONICAL_PARENT_OBJECT = "oac.SekaiShushuDomain" as const;
export const CANONICAL_PARENT_INTERFACE = "gov.DomainGovernedArtifact" as const;
export const IMPORTED_ONTOLOGY_REFS = ["west-manifest.governance-core (gov.DomainGovernedArtifact, gov.RepositoryAnchor)","itonami.oac.keisan.shushu (oac.SekaiShushuDomain)"] as const;
export const CROSS_ONTOLOGY_LINKS = [
  {
    "apiName": "googleWorkspaceIngestToRepositoryAnchor",
    "fromObject": "WorkspaceTenant",
    "targetObject": "gov.RepositoryAnchor",
    "targetOntology": "west-manifest.governance-core",
    "foreignKey": "repositoryAnchorId"
  },
  {
    "apiName": "googleWorkspaceIngestToCanonicalParent",
    "fromObject": "WorkspaceTenant",
    "targetObject": "oac.SekaiShushuDomain",
    "targetOntology": "itonami.oac.keisan.shushu",
    "foreignKey": "canonicalTargetId"
  }
] as const;
export const MD_DOCS_INDEXED = 1 as const;
export const SDK_PACKAGE_NAME = "@itonami/google-workspace-ingest-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "WorkspaceTenant": "entityId",
  "ResidentActor": "entityId",
  "IngestStream": "entityId",
  "CursorState": "entityId",
  "IngestGate": "entityId",
  "IngestReceipt": "entityId"
} as const;
export const ACTION_BINDINGS = {
  "advance-cursor": {
    "objectType": "CursorState",
    "primaryKey": "entityId"
  },
  "mark-cursor-expired": {
    "objectType": "CursorState",
    "primaryKey": "entityId"
  },
  "deactivate-resident": {
    "objectType": "ResidentActor",
    "primaryKey": "entityId"
  },
  "toggle-gate-allowlist": {
    "objectType": "IngestGate",
    "primaryKey": "entityId"
  },
  "emit-ingest-receipt": {
    "objectType": "IngestReceipt",
    "primaryKey": "entityId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
