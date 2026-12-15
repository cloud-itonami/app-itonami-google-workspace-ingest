import type {
  ActionDefinition,
  ActionMetadata,
  ActionParam,
  ActionReturnTypeForOptions,
  ApplyActionOptions,
  ApplyBatchActionOptions,
} from '@osdk/client';
import { $osdkMetadata } from '../../OntologyMetadata.js';

export namespace toggleGateAllowlist {
  // Represents the definition of the parameters for the action
  export type ParamsDefinition = {
    allowlistedTenants: {
      displayName: 'AllowlistedTenants';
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
    credentialFree: {
      displayName: 'CredentialFree';
      multiplicity: false;
      nullable: true;
      type: 'boolean';
    };
    defaultPolicy: {
      displayName: 'DefaultPolicy';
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
    gateId: {
      displayName: 'GateId';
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
    httpDisabled: {
      displayName: 'HttpDisabled';
      multiplicity: false;
      nullable: false;
      type: 'boolean';
    };
    residentId: {
      displayName: 'ResidentId';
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
   * Add or remove a tenant ID from the gate's allowlist to control which tenants may execute the importer.
   */
  export interface Params {
    readonly allowlistedTenants: ActionParam.PrimitiveType<'string'>;

    readonly createdAt: ActionParam.PrimitiveType<'timestamp'>;

    readonly credentialFree?: ActionParam.PrimitiveType<'boolean'> | null;

    readonly defaultPolicy: ActionParam.PrimitiveType<'string'>;

    readonly egressPermitted: ActionParam.PrimitiveType<'boolean'>;

    readonly executionMode: ActionParam.PrimitiveType<'string'>;

    readonly gateId: ActionParam.PrimitiveType<'string'>;

    readonly governanceStatus: ActionParam.PrimitiveType<'string'>;

    readonly httpDisabled: ActionParam.PrimitiveType<'boolean'>;

    readonly residentId?: ActionParam.PrimitiveType<'string'> | null;

    readonly updatedAt?: ActionParam.PrimitiveType<'timestamp'> | null;

    readonly validationDigest: ActionParam.PrimitiveType<'string'>;
  }

  // Represents a fqn of the action
  export interface Signatures {
    /**
     * Add or remove a tenant ID from the gate's allowlist to control which tenants may execute the importer.
     */
    applyAction<OP extends ApplyActionOptions>(
      args: toggleGateAllowlist.Params,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;

    batchApplyAction<OP extends ApplyBatchActionOptions>(
      args: ReadonlyArray<toggleGateAllowlist.Params>,
      options?: OP,
    ): Promise<ActionReturnTypeForOptions<OP>>;
  }
}

/**
 * Add or remove a tenant ID from the gate's allowlist to control which tenants may execute the importer.
 *
 * **Note on null values:** _For optional parameters, explicitly providing a null value instead of undefined
 * can change the behavior of the applied action. If prefills are configured, null prevents them
 * from being applied. If a parameter modifies an object's property, null will clear the data from
 * the object, whereas undefined would not modify that property._
 * @param {ActionParam.PrimitiveType<"string">} allowlistedTenants
 * @param {ActionParam.PrimitiveType<"timestamp">} createdAt
 * @param {ActionParam.PrimitiveType<"boolean">} [credentialFree]
 * @param {ActionParam.PrimitiveType<"string">} defaultPolicy
 * @param {ActionParam.PrimitiveType<"boolean">} egressPermitted
 * @param {ActionParam.PrimitiveType<"string">} executionMode
 * @param {ActionParam.PrimitiveType<"string">} gateId
 * @param {ActionParam.PrimitiveType<"string">} governanceStatus
 * @param {ActionParam.PrimitiveType<"boolean">} httpDisabled
 * @param {ActionParam.PrimitiveType<"string">} [residentId]
 * @param {ActionParam.PrimitiveType<"timestamp">} [updatedAt]
 * @param {ActionParam.PrimitiveType<"string">} validationDigest
 */
export interface toggleGateAllowlist extends ActionDefinition<toggleGateAllowlist.Signatures> {
  __DefinitionMetadata?: {
    apiName: 'toggleGateAllowlist';
    description: "Add or remove a tenant ID from the gate's allowlist to control which tenants may execute the importer.";
    displayName: 'Toggle Gate Allowlist';
    modifiedEntities: {
      IngestGate: {
        created: true;
        modified: false;
      };
    };
    parameters: toggleGateAllowlist.ParamsDefinition;
    rid: 'ri.action.toggle-gate-allowlist';
    status: 'ACTIVE';
    type: 'action';
    unsanitizedApiName: 'toggle-gate-allowlist';

    signatures: toggleGateAllowlist.Signatures;
  };
  apiName: 'toggleGateAllowlist';
  type: 'action';
  unsanitizedApiName: 'toggle-gate-allowlist';
  osdkMetadata: typeof $osdkMetadata;
}

export const toggleGateAllowlist: toggleGateAllowlist = {
  apiName: 'toggleGateAllowlist',
  type: 'action',
  unsanitizedApiName: 'toggle-gate-allowlist',
  osdkMetadata: $osdkMetadata,
};
