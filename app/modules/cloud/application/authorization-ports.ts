import type {
  CloudAccessRole,
  CloudGrant,
  CloudGrantEffect,
  CloudPrincipalType,
  CloudResourceContext,
  CloudResourceType,
} from "../domain/authorization";

export interface GrantMutationInput {
  resourceType: CloudResourceType;
  resourceId: string;
  principalType: CloudPrincipalType;
  principalId: string;
  role: CloudAccessRole;
  effect?: CloudGrantEffect;
  inherit?: boolean;
  expiresAt?: string | null;
}

export interface AuthorizationRepository {
  resource(resourceType: CloudResourceType, resourceId: string): Promise<CloudResourceContext | null>;
  applicableGrants(userId: string, resource: CloudResourceContext): Promise<CloudGrant[]>;
  projectRole(userId:string, projectId:string):Promise<CloudAccessRole|null>;
  exactDeniedResourceIds(userId: string, resources: Array<{ resourceType: CloudResourceType; resourceId: string }>): Promise<Set<string>>;
  validatePrincipal(actorUserId: string, principalType: CloudPrincipalType, principalId: string): Promise<void>;
  createGrant(actorUserId: string, input: GrantMutationInput, resource: CloudResourceContext, correlationId: string): Promise<CloudGrant>;
  grant(grantId: string): Promise<CloudGrant | null>;
  updateGrant(actorUserId: string, grantId: string, input: Partial<Pick<GrantMutationInput, "role" | "effect" | "inherit" | "expiresAt">>, correlationId: string): Promise<CloudGrant>;
  revokeGrant(actorUserId: string, grantId: string, correlationId: string): Promise<void>;
  listResourceGrants(resource: CloudResourceContext): Promise<CloudGrant[]>;
  listShared(userId: string, direction: "with_me" | "by_me"): Promise<Array<Record<string, unknown>>>;
}
