import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { WorkspaceTenant } from './WorkspaceTenant.js';
import type { CursorState } from './CursorState.js';
import type { IngestReceipt } from './IngestReceipt.js';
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

export namespace IngestStream {
  export type PropertyKeys =
    | 'apiEndpoint'
    | 'createdAt'
    | 'cursorExpired'
    | 'cursorType'
    | 'egressPermitted'
    | 'executionMode'
    | 'governanceStatus'
    | 'lastCursorAdvance'
    | 'streamId'
    | 'tenantId'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly cursorStates: CursorState.ObjectSet;
    readonly receipts: IngestReceipt.ObjectSet;
    readonly tenant: $SingleLinkAccessor<WorkspaceTenant>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'ApiEndpoint'
     */
    readonly apiEndpoint: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CursorExpired'
     */
    readonly cursorExpired: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CursorType'
     */
    readonly cursorType: $PropType['string'] | undefined;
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
     *   display name: 'LastCursorAdvance'
     */
    readonly lastCursorAdvance: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'StreamId'
     */
    readonly streamId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'TenantId'
     */
    readonly tenantId: $PropType['string'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<IngestStream, IngestStream.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof IngestStream.Props = keyof IngestStream.Props,
  > = $Osdk.Instance<IngestStream, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof IngestStream.Props = keyof IngestStream.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface IngestStream extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'IngestStream';
  primaryKeyApiName: 'streamId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: IngestStream.ObjectSet;
    props: IngestStream.Props;
    linksType: IngestStream.Links;
    strictProps: IngestStream.StrictProps;
    requiredProps: 'streamId';
    apiName: 'IngestStream';
    description: 'One of the three delta-tracking streams (mail, files, calendar) managed by the importer actor. Each stream has its own cursor semantics.';
    displayName: 'Ingest Stream';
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
      cursorStates: $ObjectMetadata.Link<CursorState, true>;
      receipts: $ObjectMetadata.Link<IngestReceipt, true>;
      tenant: $ObjectMetadata.Link<WorkspaceTenant, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'streamId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'ApiEndpoint'
       */
      apiEndpoint: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CursorExpired'
       */
      cursorExpired: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CursorType'
       */
      cursorType: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'LastCursorAdvance'
       */
      lastCursorAdvance: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'StreamId'
       */
      streamId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'TenantId'
       */
      tenantId: $PropertyDef<'string', 'nullable', 'single'>;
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
    rid: 'ri.IngestStream';
    status: 'ACTIVE';
    titleProperty: 'streamId';
    type: 'object';
    visibility: undefined;
  };
}

export const IngestStream = {
  type: 'object',
  apiName: 'IngestStream',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'streamId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.IngestStream',
  },
} satisfies IngestStream & { internalDoNotUseMetadata: { rid: string } } as IngestStream;
