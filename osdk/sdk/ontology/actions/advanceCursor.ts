import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace advanceCursor {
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
   * Advance the cursor value for a stream after a successful delta fetch, recording the new token and resetting expiry flags.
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
     * Advance the cursor value for a stream after a successful delta fetch, recording the new token and resetting expiry flags.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: advanceCursor.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<advanceCursor.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Advance the cursor value for a stream after a successful delta fetch, recording the new token and resetting expiry flags.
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
export interface advanceCursor extends ActionDefinition<advanceCursor.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'advanceCursor';
    description: 'Advance the cursor value for a stream after a successful delta fetch, recording the new token and resetting expiry flags.';
    displayName: 'Advance Cursor';
    modifiedEntities: {
      CursorState: {
        created: true;
        modified: false;
      };
    };
    parameters: advanceCursor.ParamsDefinition;
    rid: 'ri.action.advance-cursor';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'advance-cursor';

    signatures: advanceCursor.Signatures;
  };
  apiName: 'advanceCursor';
  type: 'action';
  unsanitizedApiName: 'advance-cursor';
  osdkMetadata: typeof $osdkMetadata;
}

export const advanceCursor: advanceCursor = {
  apiName: 'advanceCursor',
  type: 'action',
  unsanitizedApiName: 'advance-cursor',
  osdkMetadata: $osdkMetadata,
};
