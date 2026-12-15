import type { PropertyDef as $PropertyDef } from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';
import type { $ExpectedClientVersion } from '../../OntologyMetadata.js';
import type { IngestStream } from './IngestStream.js';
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

export namespace CursorState {
  export type PropertyKeys =
    | 'createdAt'
    | 'cursorStateId'
    | 'cursorValue'
    | 'egressPermitted'
    | 'executionMode'
    | 'expiryReason'
    | 'governanceStatus'
    | 'lastUpdated'
    | 'requiresFullReread'
    | 'streamId'
    | 'updatedAt'
    | 'validationDigest';

  export interface Links {
    readonly stream: $SingleLinkAccessor<IngestStream>;
  }

  export interface Props {
    /**
     *   property status: active
     *
     *   display name: 'CreatedAt'
     */
    readonly createdAt: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'CursorStateId'
     */
    readonly cursorStateId: $PropType['string'];
    /**
     *   property status: active
     *
     *   display name: 'CursorValue'
     */
    readonly cursorValue: $PropType['string'] | undefined;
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
     *   display name: 'ExpiryReason'
     */
    readonly expiryReason: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'GovernanceStatus'
     */
    readonly governanceStatus: $PropType['string'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'LastUpdated'
     */
    readonly lastUpdated: $PropType['timestamp'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'RequiresFullReread'
     */
    readonly requiresFullReread: $PropType['boolean'] | undefined;
    /**
     *   property status: active
     *
     *   display name: 'StreamId'
     */
    readonly streamId: $PropType['string'] | undefined;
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

  export interface ObjectSet extends $ObjectSet<CursorState, CursorState.ObjectSet> {}

  export type OsdkInstance<
    OPTIONS extends never | '$rid' = never,
    K extends keyof CursorState.Props = keyof CursorState.Props,
  > = $Osdk.Instance<CursorState, OPTIONS, K>;

  /** @deprecated use OsdkInstance */
  export type OsdkObject<
    OPTIONS extends never | '$rid' = never,
    K extends keyof CursorState.Props = keyof CursorState.Props,
  > = OsdkInstance<OPTIONS, K>;
}

export interface CursorState extends $ObjectTypeDefinition {
  osdkMetadata: typeof $osdkMetadata;
  type: 'object';
  apiName: 'CursorState';
  primaryKeyApiName: 'cursorStateId';
  primaryKeyType: 'string';
  __DefinitionMetadata?: {
    objectSet: CursorState.ObjectSet;
    props: CursorState.Props;
    linksType: CursorState.Links;
    strictProps: CursorState.StrictProps;
    requiredProps: 'cursorStateId';
    apiName: 'CursorState';
    description: 'The persisted cursor value for a given ingest stream, including expiry tracking and re-read triggers.';
    displayName: 'Cursor State';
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
      stream: $ObjectMetadata.Link<IngestStream, false>;
    };
    pluralDisplayName: '';
    primaryKeyApiName: 'cursorStateId';
    primaryKeyType: 'string';
    properties: {
      /**
       *   property status: active
       *
       *   display name: 'CreatedAt'
       */
      createdAt: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CursorStateId'
       */
      cursorStateId: $PropertyDef<'string', 'non-nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'CursorValue'
       */
      cursorValue: $PropertyDef<'string', 'nullable', 'single'>;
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
       *   display name: 'ExpiryReason'
       */
      expiryReason: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'GovernanceStatus'
       */
      governanceStatus: $PropertyDef<'string', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'LastUpdated'
       */
      lastUpdated: $PropertyDef<'timestamp', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'RequiresFullReread'
       */
      requiresFullReread: $PropertyDef<'boolean', 'nullable', 'single'>;
      /**
       *   property status: active
       *
       *   display name: 'StreamId'
       */
      streamId: $PropertyDef<'string', 'nullable', 'single'>;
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
    rid: 'ri.CursorState';
    status: 'ACTIVE';
    titleProperty: 'cursorStateId';
    type: 'object';
    visibility: undefined;
  };
}

export const CursorState = {
  type: 'object',
  apiName: 'CursorState',
  osdkMetadata: $osdkMetadata,
  primaryKeyApiName: 'cursorStateId',
  primaryKeyType: 'string',
  internalDoNotUseMetadata: {
    rid: 'ri.CursorState',
  },
} satisfies CursorState & { internalDoNotUseMetadata: { rid: string } } as CursorState;
