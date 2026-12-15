import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { IngestStream } from './IngestStream.js';
import type { ResidentActor } from './ResidentActor.js';
import type {
  PropertyKeys as $PropertyKeys,
  ObjectTypeDefinition as $ObjectTypeDefinition,
  ObjectMetadata as $ObjectMetadata,
} from '@osdk/client';
import type {
  ObjectSet as $ObjectSet,
  Osdk as $Osdk,
  OsdkObject as $OsdkObject,
  PropertyValueWireToClient as $PropType,
  SingleLinkAccessor as $SingleLinkAccessor,
} from '@osdk/client';

export namespace WorkspaceTenant {
  export type PropertyKeys =
    | 'adminConsentGranted'
    | 'createdAt'
    | 'displayName'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'lastSyncedAt'
    | 'residentId'
    | 'tenantId'
    | 'throttleBudgetRemaining'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly ingestStreams: IngestStream.ObjectSet;
    readonly residentActors: $SingleLinkAccessor<ResidentActor>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'AdminConsentGranted'
     */
    readonly adminConsentGranted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'DisplayName'
     */
    readonly displayName: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'EgressPermitted'
     */
    readonly egressPermitted: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ExecutionMode'
     */
    readonly executionMode: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LastSyncedAt'
     */
    readonly lastSyncedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ResidentId'
     */
    readonly residentId: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'TenantId'
     */
    readonly tenantId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'ThrottleBudgetRemaining'
     */
    readonly throttleBudgetRemaining: $PropType['integer'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'UpdatedAt'
     */
    readonly updatedAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'ValidationDigest'
     */
    readonly validationDigest: $PropType['string'] | undefined;
  }
  export type StrictProps = Props;

  export interface ObjectSet extends $ObjectSet<WorkspaceTenant, WorkspaceTenant.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof WorkspaceTenant.Props = keyof WorkspaceTenant.Props,
  > = $Osdk.Instance<WorkspaceTenant, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof WorkspaceTenant.Props = keyof WorkspaceTenant.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface WorkspaceTenant extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'WorkspaceTenant';
  primaryKeyApiName: 'tenantId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: WorkspaceTenant.ObjectSet;
    props: WorkspaceTenant.Props;
    linksType: WorkspaceTenant.Links;
    strictProps: WorkspaceTenant.StrictProps;
    requiredProps: 'tenantId';
    apiName: 'WorkspaceTenant';
    description: 'A single Google Workspace tenant that the importer actor is scoped to. Holds the admin consent grant and throttle budget.';
    displayName: 'Workspace Tenant';
    icon: {
      type: 'blueprint';
      color: '#2D72D2';
      name: 'cube';
    };
    implements: [];
    interfaceMap: {
      DomainGovernedArtifact: {};
    };
    inverseInterfaceMap: {
      DomainGovernedArtifact: {};
    };
    links: {
      ingestStreams: $ObjectMetadata.Link<IngestStream, true>;
      residentActors: $ObjectMetadata.Link<ResidentActor, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'tenantId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'AdminConsentGranted'
       */
      adminConsentGranted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'DisplayName'
       */
      displayName: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'EgressPermitted'
       */
      egressPermitted: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ExecutionMode'
       */
      executionMode: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LastSyncedAt'
       */
      lastSyncedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ResidentId'
       */
      residentId: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TenantId'
       */
      tenantId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ThrottleBudgetRemaining'
       */
      throttleBudgetRemaining: $PropertyDef<'integer', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'UpdatedAt'
       */
      updatedAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'ValidationDigest'
       */
      validationDigest: $PropertyDef<'string', 'nullable', 'single'>;
    };
    rid: 'ri.WorkspaceTenant';
    status: 'ACTIVE';
    titleProperty: 'tenantId';
    type: 'object';
    visibility: undefined;
  };
}

export const WorkspaceTenant = {
  type: 'object',
  apiName: 'WorkspaceTenant',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'tenantId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.WorkspaceTenant',
  },
} satisfies WorkspaceTenant & { internalDoNotUseMetadata: { rid: string } } as WorkspaceTenant;
