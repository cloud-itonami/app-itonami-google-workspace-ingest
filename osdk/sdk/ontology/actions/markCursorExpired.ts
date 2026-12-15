import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace markCursorExpired {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
    };
    cursorStateId: {
      displayName: 'CursorStateId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    cursorValue: {
      displayName: 'CursorValue';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    egressPermitted: {
      displayName: 'EgressPermitted';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    executionMode: {
      displayName: 'ExecutionMode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    expiryReason: {
      displayName: 'ExpiryReason';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    lastUpdated: {
      displayName: 'LastUpdated';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    requiresFullReread: {
      displayName: 'RequiresFullReread';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    streamId: {
      displayName: 'StreamId';
      multiplicity: false;
      nullable: true;
      type: 'string';
    };
    updatedAt: {
      displayName: 'UpdatedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    validationDigest: {
      displayName: 'ValidationDigest';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
  };

  /**
   * Flag a cursor as expired when the API returns a 404 (too old), 410 (gone), or when a newStartPageToken is received.
   */
  export interface Params {
    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly cursorStateId: ActionParam.PrimitiveType<'string'>;

    readonly cursorValue: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly expiryReason: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly lastUpdated?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly requiresFullReread: ActionParam.PrimitiveType<'boolean'>;

    readonly streamId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Flag a cursor as expired when the API returns a 404 (too old), 410 (gone), or when a newStartPageToken is received.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: markCursorExpired.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<markCursorExpired.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Flag a cursor as expired when the API returns a 404 (too old), 410 (gone), or when a newStartPageToken is received.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"string">} cursorStateId
 * @param {ActionParam.PrimitiveType<"string">} cursorValue
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} expiryReason
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"timestamp">} [lastUpdated]
 * @param {ActionParam.PrimitiveType<"boolean">} requiresFullReread
 * @param {ActionParam.PrimitiveType<"string">} [streamId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface markCursorExpired extends ActionDefinition<markCursorExpired.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'markCursorExpired';
    description: 'Flag a cursor as expired when the API returns a 404 (too old), 410 (gone), or when a newStartPageToken is received.';
    displayName: 'Mark Cursor Expired';
    modifiedEntities: {
      CursorState: {
        created: true;
        modified: false;
      };
    };
    parameters: markCursorExpired.ParamsDefinition;
    rid: 'ri.action.mark-cursor-expired';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'mark-cursor-expired';

    signatures: markCursorExpired.Signatures;
  };
  apiName: 'markCursorExpired';
  type: 'action';
  unsanitizedApiName: 'mark-cursor-expired';
  osdkMetadata: typeof $osdkMetadata;
}

export const markCursorExpired: markCursorExpired = {
  apiName: 'markCursorExpired',
  type: 'action',
  unsanitizedApiName: 'mark-cursor-expired',
  osdkMetadata: $osdkMetadata,
};
