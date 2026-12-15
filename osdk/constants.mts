export const REPO_FULL_NAME = "cloud-itonami/app-itonami-google-workspace-ingest" as const;
export const ONTOLOGY_RID = "ri.ontology.main.ontology.cloud-itonami-app-itonami-google-workspace-inges-v1" as const;
export const ONTOLOGY_NAMESPACE = "cloud.itonami.googleworkspaceingest" as const;
export const ONTOLOGY_API_NAME = "cloudItonamiAppItonamiGoogleWorkspaceIngest" as const;
export const ONTOLOGY_DISPLAY_NAME = "Google Workspace Ingest Ontology" as const;
export const ONTOLOGY_SUMMARY = "Ontology for a single-tenant Google Workspace importer actor that tracks Gmail, Drive, and Calendar delta streams via three independent cursors behind a deny-by-default gate." as const;
export const INTERFACE_API_NAME = "DomainGovernedArtifact" as const;
export const SDK_PACKAGE_NAME = "@itonami/google-workspace-ingest-osdk/1" as const;
export const GREEN_CROSS_ADR = "ADR-2608130100" as const;
export const CREDENTIAL_CARDS_ADR = "ADR-0093" as const;
export const RESERVED_YATAVERSE_PORT = 8788 as const;

export const EXECUTION_MODES = ["VALIDATE_ONLY", "VALIDATE_AND_EXECUTE"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const GOVERNANCE_STATUSES = ["admitted", "passed", "recorded", "blocked"] as const;
export type GovernanceStatus = (typeof GOVERNANCE_STATUSES)[number];

export const OBJECT_TYPE_PRIMARY_KEYS = {
  "WorkspaceTenant": "tenantId",
  "IngestStream": "streamId",
  "CursorState": "cursorStateId",
  "IngestGate": "gateId",
  "IngestReceipt": "receiptId",
  "ResidentActor": "residentId"
} as const;
export const ACTION_BINDINGS = {
  "advance-cursor": {
    "objectType": "CursorState",
    "primaryKey": "cursorStateId"
  },
  "mark-cursor-expired": {
    "objectType": "CursorState",
    "primaryKey": "cursorStateId"
  },
  "emit-ingest-receipt": {
    "objectType": "IngestReceipt",
    "primaryKey": "receiptId"
  },
  "toggle-gate-allowlist": {
    "objectType": "IngestGate",
    "primaryKey": "gateId"
  },
  "deactivate-resident": {
    "objectType": "ResidentActor",
    "primaryKey": "residentId"
  }
} as const;
export type ActionApiName = keyof typeof ACTION_BINDINGS;
