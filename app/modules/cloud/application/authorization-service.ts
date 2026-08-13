import { AppError, NotFoundError } from "@/app/core/http/errors";
import { event, type EventPublisherPort } from "@/app/core/events/domain-event";
import {
  type CloudAuthorizationDecision,
  type CloudCapability,
  type CloudPrincipalType,
  type CloudResourceType,
  normalizeLegacyRole,
  roleAllows,
} from "../domain/authorization";
import type { AuthorizationRepository, GrantMutationInput } from "./authorization-ports";

const PRINCIPALS = new Set<CloudPrincipalType>(["user", "group", "organization", "project", "workspace"]);
const IMPLEMENTED_PRINCIPALS = new Set<CloudPrincipalType>(["user", "group"]);

export class CloudAuthorizationService {
  constructor(private readonly repository: AuthorizationRepository, private readonly events?: EventPublisherPort) {}

  async decide(userId: string, resourceType: CloudResourceType, resourceId: string, capability: CloudCapability): Promise<CloudAuthorizationDecision> {
    if ((resourceType !== "file" && resourceType !== "folder") || !resourceId?.trim()) {
      throw new AppError("VALIDATION_ERROR", "Invalid cloud resource", 400);
    }
    const started = performance.now();
    const resource = await this.repository.resource(resourceType, resourceId);
    if (!resource || resource.status === "deleted") throw new NotFoundError(`Cloud ${resourceType}`);
    if(resource.scopeType==="project"&&resource.scopeId){const role=await this.repository.projectRole(userId,resource.scopeId);const allowed=Boolean(role&&roleAllows(role,capability));return {...resource,capability,allowed,reason:allowed?"grant":"no_grant",grantIds:[]};}
    if (resource.ownerUserId === userId) return { ...resource, capability, allowed: true, reason: "owner", grantIds: [] };
    const grants = await this.repository.applicableGrants(userId, resource);
    const denies = grants.filter(grant => grant.effect === "deny" && roleAllows(grant.role, capability));
    const allows = grants.filter(grant => grant.effect === "allow" && roleAllows(grant.role, capability));
    const decision: CloudAuthorizationDecision = {
      ...resource,
      capability,
      allowed: denies.length === 0 && allows.length > 0,
      reason: denies.length ? "explicit_deny" : allows.length ? "grant" : "no_grant",
      grantIds: (denies.length ? denies : allows).map(grant => grant.id),
    };
    void started;
    return decision;
  }

  async require(userId: string, resourceType: CloudResourceType, resourceId: string, capability: CloudCapability) {
    const decision = await this.decide(userId, resourceType, resourceId, capability);
    if (!decision.allowed) throw new NotFoundError(`Cloud ${resourceType}`);
    return decision;
  }

  async filterReadableChildren<T extends { id: string; resourceType: CloudResourceType }>(userId: string, items: T[]) {
    if (!items.length) return items;
    const denied = await this.repository.exactDeniedResourceIds(userId, items.map(item => ({ resourceType: item.resourceType, resourceId: item.id })));
    return items.filter(item => !denied.has(`${item.resourceType}:${item.id}`));
  }

  async create(actorUserId: string, raw: GrantMutationInput, correlationId: string) {
    const input = this.validateMutation(raw);
    const resource = await this.require(actorUserId, input.resourceType, input.resourceId, "MANAGE_ACCESS");
    if (input.principalType === "user" && input.principalId === resource.ownerUserId) {
      throw new AppError("VALIDATION_ERROR", "The owner already has full access", 400);
    }
    await this.repository.validatePrincipal(actorUserId, input.principalType, input.principalId);
    const grant = await this.repository.createGrant(actorUserId, input, resource, correlationId);
    await this.notify("AccessGranted", actorUserId, grant, correlationId);
    return grant;
  }

  async list(actorUserId: string, resourceType: CloudResourceType, resourceId: string) {
    const resource = await this.require(actorUserId, resourceType, resourceId, "MANAGE_ACCESS");
    return { ownerUserId: resource.ownerUserId, grants: await this.repository.listResourceGrants(resource) };
  }

  async update(actorUserId: string, grantId: string, raw: Partial<Pick<GrantMutationInput, "role" | "effect" | "inherit" | "expiresAt">>, correlationId: string) {
    const current = await this.repository.grant(grantId);
    if (!current) throw new NotFoundError("Cloud grant");
    await this.require(actorUserId, current.resourceType, current.resourceId, "MANAGE_ACCESS");
    const role = raw.role === undefined ? undefined : normalizeLegacyRole(raw.role);
    if (raw.role !== undefined && !role) throw new AppError("VALIDATION_ERROR", "Invalid access role", 400);
    this.validateExpiry(raw.expiresAt);
    if (raw.effect !== undefined && raw.effect !== "allow" && raw.effect !== "deny") throw new AppError("VALIDATION_ERROR", "Invalid grant effect", 400);
    const grant = await this.repository.updateGrant(actorUserId, grantId, { ...raw, ...(role ? { role } : {}) }, correlationId);
    await this.notify("AccessChanged", actorUserId, grant, correlationId);
    return grant;
  }

  async revoke(actorUserId: string, grantId: string, correlationId: string) {
    const current = await this.repository.grant(grantId);
    if (!current) throw new NotFoundError("Cloud grant");
    await this.require(actorUserId, current.resourceType, current.resourceId, "MANAGE_ACCESS");
    await this.repository.revokeGrant(actorUserId, grantId, correlationId);
    await this.notify("AccessRevoked", actorUserId, current, correlationId);
    return { revoked: true };
  }

  shared = (userId: string, direction: "with_me" | "by_me") => this.repository.listShared(userId, direction);

  private validateMutation(raw: GrantMutationInput): GrantMutationInput {
    if (raw.resourceType !== "file" && raw.resourceType !== "folder") throw new AppError("VALIDATION_ERROR", "Invalid resource type", 400);
    if (!PRINCIPALS.has(raw.principalType)) throw new AppError("VALIDATION_ERROR", "Invalid principal type", 400);
    if (!IMPLEMENTED_PRINCIPALS.has(raw.principalType)) throw new AppError("PRINCIPAL_NOT_SUPPORTED", "This principal type is reserved for a future integration", 422);
    const role = normalizeLegacyRole(raw.role);
    if (!role) throw new AppError("VALIDATION_ERROR", "Invalid access role", 400);
    if (!raw.resourceId?.trim() || !raw.principalId?.trim()) throw new AppError("VALIDATION_ERROR", "Resource and principal are required", 400);
    const effect = raw.effect ?? "allow";
    if (effect !== "allow" && effect !== "deny") throw new AppError("VALIDATION_ERROR", "Invalid grant effect", 400);
    this.validateExpiry(raw.expiresAt);
    return { ...raw, role, effect, inherit: raw.inherit ?? raw.resourceType === "folder", expiresAt: raw.expiresAt ?? null };
  }

  private validateExpiry(value?: string | null) {
    if (value !== undefined && value !== null && (!Date.parse(value) || Date.parse(value) <= Date.now())) {
      throw new AppError("VALIDATION_ERROR", "Grant expiration must be in the future", 400);
    }
  }

  private async notify(type: "AccessGranted" | "AccessChanged" | "AccessRevoked", actorUserId: string, grant: Awaited<ReturnType<AuthorizationRepository["createGrant"]>>, correlationId: string) {
    if (!this.events || grant.effect === "deny") return;
    await this.events.publish(event({
      id: `${type}:${grant.id}:${grant.updatedAt}`,
      type,
      aggregateId: grant.resourceId,
      actorUserId,
      correlationId,
      contextType: grant.principalType === "group" ? "group" : "account",
      contextId: grant.principalId,
      targetUserId: grant.principalType === "user" ? grant.principalId : undefined,
      metadata: { resourceType: grant.resourceType, role: grant.role },
    }));
  }
}
