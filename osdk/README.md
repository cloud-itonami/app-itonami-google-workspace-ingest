<!-- Auto-generated from osdk/ontology.mts + osdk/ontology.oac.kotoba. Do not hand-edit. -->
# cloud-itonami/app-itonami-google-workspace-ingest — Palantir OSDK & Kotoba OaC

- **Ontology RID**: `ri.ontology.main.ontology.cloud-itonami-app-itonami-google-workspace-inges-v1`
- **Display Name**: Google Workspace Ingest Ontology
- **Verification State**: `hypothesis`
- **Canonical Interface**: `gov.DomainGovernedArtifact` (zero local interface duplication)
- **Canonical Parent Target**: `oac.SekaiShushuDomain`
- **Cross-Ontology Links (2)**: `googleWorkspaceIngestToRepositoryAnchor` -> `gov.RepositoryAnchor`, `googleWorkspaceIngestToCanonicalParent` -> `oac.SekaiShushuDomain`
- **Indexed Markdown Artifacts**: 1 (`osdk/docs-manifest.oac.kotoba`)

## Local ObjectTypes (6)
- `WorkspaceTenant` (PK: `entityId`) — A single Google Workspace tenant governed by one resident actor and one ingest gate.
- `ResidentActor` (PK: `entityId`) — A per-tenant resident process that reads workspace data through the gate without sending HTTP or holding credentials.
- `IngestStream` (PK: `entityId`) — One of the three cursor-tracked streams (mail, files, calendar) within a resident actor.
- `CursorState` (PK: `entityId`) — The current cursor position for a single ingest stream, tracking incremental data retrieval.
- `IngestGate` (PK: `entityId`) — A deny-by-default gate controlling whether a resident actor may proceed with ingestion for a tenant.
- `IngestReceipt` (PK: `entityId`) — An immutable record emitted after a successful ingest cycle, documenting what was processed.
