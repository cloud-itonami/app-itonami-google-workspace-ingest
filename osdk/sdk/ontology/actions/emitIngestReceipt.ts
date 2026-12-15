import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace emitIngestReceipt {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    completedAt: {
      displayName: 'CompletedAt';
      multiplicity: false;
      nullable: true;
      type: 'timestamp';
    };
    coveragePercent: {
      displayName: 'CoveragePercent';
      multiplicity: false;
      nullable: false;
      type: 'double';
    };
    createdAt: {
      displayName: 'CreatedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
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
    governanceStatus: {
      displayName: 'GovernanceStatus';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    receiptId: {
      displayName: 'ReceiptId';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    recordsProcessed: {
      displayName: 'RecordsProcessed';
      multiplicity: false;
      nullable: false;
      type: 'integer';
    };
    startedAt: {
      displayName: 'StartedAt';
      multiplicity: false;
      nullable: false;
      type: 'timestamp';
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
   * Produce a governance receipt after a stream sync completes, recording records processed, coverage, and timing.
   */
  export interface Params {
    readonly completedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly coveragePercent: ActionParam.PrimitiveType<'double'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly receiptId: ActionParam.PrimitiveType<'string'>;

    readonly recordsProcessed: ActionParam.PrimitiveType<'integer'>;

    readonly startedAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly streamId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Produce a governance receipt after a stream sync completes, recording records processed, coverage, and timing.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: emitIngestReceipt.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<emitIngestReceipt.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Produce a governance receipt after a stream sync completes, recording records processed, coverage, and timing.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"timestamp">} [completedAt]
 * @param {ActionParam.PrimitiveType<"double">} coveragePercent
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} receiptId
 * @param {ActionParam.PrimitiveType<"integer">} recordsProcessed
 * @param {ActionParam.PrimitiveType<"timestamp">} startedAt
 * @param {ActionParam.PrimitiveType<"string">} [streamId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface emitIngestReceipt extends ActionDefinition<emitIngestReceipt.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'emitIngestReceipt';
    description: 'Produce a governance receipt after a stream sync completes, recording records processed, coverage, and timing.';
    displayName: 'Emit Ingest Receipt';
    modifiedEntities: {
      IngestReceipt: {
        created: true;
        modified: false;
      };
    };
    parameters: emitIngestReceipt.ParamsDefinition;
    rid: 'ri.action.emit-ingest-receipt';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'emit-ingest-receipt';

    signatures: emitIngestReceipt.Signatures;
  };
  apiName: 'emitIngestReceipt';
  type: 'action';
  unsanitizedApiName: 'emit-ingest-receipt';
  osdkMetadata: typeof $osdkMetadata;
}

export const emitIngestReceipt: emitIngestReceipt = {
  apiName: 'emitIngestReceipt',
  type: 'action',
  unsanitizedApiName: 'emit-ingest-receipt',
  osdkMetadata: $osdkMetadata,
};
