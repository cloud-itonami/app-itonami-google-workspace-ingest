import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace deactivateResident {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    active: {
      displayName: 'Active';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    actorManifestRef: {
      displayName: 'ActorManifestRef';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    blueprintId: {
      displayName: 'BlueprintId';
      multiplicity: false;
      nullable: false;
      type: 'string';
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
    isicCode: {
      displayName: 'IsicCode';
      multiplicity: false;
      nullable: false;
      type: 'string';
    };
    residentId: {
      displayName: 'ResidentId';
      multiplicity: false;
      nullable: false;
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
   * Mark a resident actor as inactive, halting all stream processing for its associated tenant.
   */
  export interface Params {
    readonly active?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly actorManifestRef: ActionParam.PrimitiveType<'string'>;

    readonly blueprintId: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly isicCode: ActionParam.PrimitiveType<'string'>;

    readonly residentId: ActionParam.PrimitiveType<'string'>;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Mark a resident actor as inactive, halting all stream processing for its associated tenant.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: deactivateResident.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<deactivateResident.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Mark a resident actor as inactive, halting all stream processing for its associated tenant.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"boolean">} [active]
 * @param {ActionParam.PrimitiveType<"string">} actorManifestRef
 * @param {ActionParam.PrimitiveType<"string">} blueprintId
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"string">} isicCode
 * @param {ActionParam.PrimitiveType<"string">} residentId
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface deactivateResident extends ActionDefinition<deactivateResident.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'deactivateResident';
    description: 'Mark a resident actor as inactive, halting all stream processing for its associated tenant.';
    displayName: 'Deactivate Resident';
    modifiedEntities: {
      ResidentActor: {
        created: true;
        modified: false;
      };
    };
    parameters: deactivateResident.ParamsDefinition;
    rid: 'ri.action.deactivate-resident';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'deactivate-resident';

    signatures: deactivateResident.Signatures;
  };
  apiName: 'deactivateResident';
  type: 'action';
  unsanitizedApiName: 'deactivate-resident';
  osdkMetadata: typeof $osdkMetadata;
}

export const deactivateResident: deactivateResident = {
  apiName: 'deactivateResident',
  type: 'action',
  unsanitizedApiName: 'deactivate-resident',
  osdkMetadata: $osdkMetadata,
};
