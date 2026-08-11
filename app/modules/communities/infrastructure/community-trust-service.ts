import { ForbiddenError, NotFoundError, ValidationError } from "@/app/core/http/errors";

type TrustStatus = "normal" | "verified" | "official";
type TrustAction = "grant_verified" | "revoke_verified" | "grant_official" | "revoke_official";

const ACTIONS = new Set<TrustAction>(["grant_verified", "revoke_verified", "grant_official", "revoke_official"]);
const ACTIVE_CONTENT = /<\/?(?:script|iframe|object|embed|svg|math)|javascript:|data:text\/html|vbscript:/i;

export class CommunityTrustService {
  constructor(private readonly db: D1Database) {}

  async history(communityId: string, userId: string) {
    await this.visible(communityId, userId);
    const rows = await this.db.prepare(`SELECT id,trust_status trustStatus,verification_type verificationType,status,
      verified_at verifiedAt,revoked_at revokedAt,reason,internal_reference internalReference
      FROM community_verification_records WHERE community_id=? ORDER BY verified_at DESC`).bind(communityId).all();
    return { items: rows.results };
  }

  async change(communityId: string, userId: string, raw: Record<string, unknown>, correlationId: string) {
    const started = Date.now();
    const action = String(raw.action ?? "") as TrustAction;
    if (!ACTIONS.has(action)) throw new ValidationError("Invalid trust operation");
    const reason = this.clean(raw.reason, "Reason", 8, 500);
    const internalReference = raw.internalReference == null ? null : this.clean(raw.internalReference, "Internal reference", 2, 160);
    const requiredRole = action.includes("official") ? "platform_admin" : "trust_admin";
    await this.requireAdmin(userId, requiredRole, action, correlationId, started);
    const current = await this.db.prepare("SELECT id,trust_status trustStatus,platform_managed platformManaged,context_type contextType,context_id contextId,owner_user_id ownerUserId,name,slug FROM communities WHERE id=? AND lifecycle_status<>'deleted'").bind(communityId).first<Record<string, unknown>>();
    if (!current) throw new NotFoundError("Community");
    const previous = String(current.trustStatus) as TrustStatus;
    const next: TrustStatus = action === "grant_official" ? "official" : action === "grant_verified" ? "verified" : "normal";
    if (action === "revoke_verified" && previous !== "verified") throw new ValidationError("Community is not verified");
    if (action === "revoke_official" && previous !== "official") throw new ValidationError("Community is not official");
    if (action === "grant_verified" && previous === "official") throw new ValidationError("Official is already the higher institutional trust level");
    const now = new Date().toISOString();
    const active = await this.db.prepare("SELECT id FROM community_verification_records WHERE community_id=? AND status='active' ORDER BY verified_at DESC LIMIT 1").bind(communityId).first<{ id: string }>();
    const statements = [];
    if (active) statements.push(this.db.prepare("UPDATE community_verification_records SET status='revoked',revoked_at=?,revoked_by=? WHERE id=? AND status='active'").bind(now, userId, active.id));
    if (next !== "normal") statements.push(this.db.prepare(`INSERT INTO community_verification_records
      (id,community_id,trust_status,verification_type,status,verified_at,verified_by,reason,internal_reference,created_at)
      VALUES (?,?,?,?, 'active',?,?,?,?,?)`).bind(crypto.randomUUID(), communityId, next, next === "official" ? "nexact_platform" : "institutional_identity", now, userId, reason, internalReference, now));
    statements.push(this.db.prepare("UPDATE communities SET trust_status=?,updated_at=?,version=version+1 WHERE id=?").bind(next, now, communityId));
    statements.push(this.audit(userId, `community.trust.${action}`, communityId, correlationId, { previous: { trustStatus: previous }, next: { trustStatus: next }, reason, internalReference }));
    statements.push(this.metric(action, "success", next, Date.now() - started));
    await this.db.batch(statements);
    return { communityId, previousTrustStatus: previous, trustStatus: next, changedAt: now };
  }

  async updateIdentity(communityId: string, userId: string, raw: Record<string, unknown>, correlationId: string) {
    const started = Date.now();
    await this.requireAdmin(userId, "platform_admin", "identity_update", correlationId, started);
    const community = await this.db.prepare("SELECT id,trust_status trustStatus,owner_user_id ownerUserId,name,slug,lifecycle_status lifecycleStatus FROM communities WHERE id=? AND lifecycle_status<>'deleted'").bind(communityId).first<{ id: string; trustStatus: string; ownerUserId: string; name: string; slug: string; lifecycleStatus: string }>();
    if (!community) throw new NotFoundError("Community");
    if (community.trustStatus === "normal") throw new ValidationError("Institutional identity requires verified or official trust");
    const current = await this.db.prepare("SELECT owner_type ownerType,owner_id ownerId,product_key productKey,product_name productName,external_reference externalReference,metadata_json metadataJson FROM community_institutional_identities WHERE community_id=?").bind(communityId).first<Record<string, unknown>>();
    const ownerType = String(raw.ownerType ?? current?.ownerType ?? "");
    if (!['platform','organization'].includes(ownerType)) throw new ValidationError("Invalid institutional owner type");
    const ownerId = this.clean(raw.ownerId ?? current?.ownerId, "Institutional owner", 2, 120);
    const productKey = raw.productKey == null ? String(current?.productKey ?? "") || null : this.clean(raw.productKey, "Product key", 2, 80);
    const productName = raw.productName == null ? String(current?.productName ?? "") || null : this.clean(raw.productName, "Product name", 2, 120);
    const externalReference = raw.externalReference == null ? String(current?.externalReference ?? "") || null : this.clean(raw.externalReference, "External reference", 2, 160);
    const name = raw.name == null ? community.name : this.clean(raw.name, "Community name", 3, 100);
    const communitySlug = raw.slug == null ? community.slug : String(raw.slug).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(communitySlug) || communitySlug.length > 87) throw new ValidationError("Invalid institutional slug");
    const collision = await this.db.prepare("SELECT 1 ok FROM communities WHERE slug=? AND id<>? LIMIT 1").bind(communitySlug, communityId).first();
    if (collision) throw new ValidationError("Institutional slug is already in use");
    const lifecycleStatus = raw.lifecycleStatus == null ? community.lifecycleStatus : String(raw.lifecycleStatus);
    if (!["active", "suspended", "archived"].includes(lifecycleStatus)) throw new ValidationError("Invalid institutional lifecycle status");
    const ownerUserId = raw.ownerUserId == null ? community.ownerUserId : String(raw.ownerUserId);
    if (ownerUserId !== community.ownerUserId) {
      const principal = await this.db.prepare("SELECT 1 ok FROM user_profiles WHERE id=? AND issuer='nexact-platform' AND status='service'").bind(ownerUserId).first();
      if (!principal) throw new ValidationError("Official ownership requires a platform service principal");
    }
    const now = new Date().toISOString();
    await this.db.batch([
      this.db.prepare(`INSERT INTO community_institutional_identities (community_id,owner_type,owner_id,product_key,product_name,external_reference,metadata_json,created_at,updated_at)
      VALUES (?,?,?,?,?,?,'{}',?,?) ON CONFLICT(community_id) DO UPDATE SET owner_type=excluded.owner_type,owner_id=excluded.owner_id,product_key=excluded.product_key,product_name=excluded.product_name,external_reference=excluded.external_reference,updated_at=excluded.updated_at`).bind(communityId, ownerType, ownerId, productKey, productName, externalReference, now, now),
      this.db.prepare("UPDATE communities SET owner_user_id=?,name=?,normalized_name=?,slug=?,lifecycle_status=?,updated_at=?,version=version+1 WHERE id=?").bind(ownerUserId, name, name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""), communitySlug, lifecycleStatus, now, communityId),
      this.audit(userId, "community.institutional_identity.updated", communityId, correlationId, { previous: { identity: current ?? null, community }, next: { ownerType, ownerId, productKey, productName, externalReference, ownerUserId, name, slug: communitySlug, lifecycleStatus } }),
      this.metric("identity_update", "success", community.trustStatus, Date.now() - started),
    ]);
    return { communityId, ownerType, ownerId, productKey, productName, externalReference, ownerUserId, name, slug: communitySlug, lifecycleStatus, updatedAt: now };
  }

  private async visible(communityId: string, userId: string) {
    const row = await this.db.prepare(`SELECT 1 ok FROM communities c LEFT JOIN community_memberships m ON m.community_id=c.id AND m.user_id=?
      WHERE c.id=? AND c.lifecycle_status<>'deleted' AND (c.owner_user_id=? OR m.status='active' OR (c.lifecycle_status='active' AND c.visibility<>'private' AND COALESCE(m.status,'none')<>'banned'))`).bind(userId, communityId, userId).first();
    if (!row) throw new NotFoundError("Community");
  }

  private async requireAdmin(userId: string, requiredRole: string, operation: string, correlationId: string, started: number) {
    const row = await this.db.prepare("SELECT role FROM platform_admin_assignments WHERE user_id=? AND status='active' AND (expires_at IS NULL OR expires_at>?)").bind(userId, new Date().toISOString()).first<{ role: string }>();
    const allowed = row && (row.role === "platform_admin" || (requiredRole === "trust_admin" && row.role === "trust_admin"));
    if (allowed) return;
    await this.db.batch([
      this.audit(userId, "community.trust.admin_denied", null, correlationId, { operation, requiredRole }, "denied"),
      this.metric(operation, "denied", null, Date.now() - started),
    ]);
    throw new ForbiddenError("Trusted administrative context required");
  }

  private clean(value: unknown, label: string, min: number, max: number) {
    if (typeof value !== "string") throw new ValidationError(`${label} is required`);
    const next = value.normalize("NFKC").replace(/\s+/g, " ").trim();
    if (next.length < min || next.length > max || ACTIVE_CONTENT.test(next)) throw new ValidationError(`${label} is invalid or unsafe`);
    return next;
  }

  private audit(actorId: string, action: string, resourceId: string | null, correlationId: string, context: Record<string, unknown>, outcome = "success") {
    return this.db.prepare("INSERT INTO audit_events (id,actor_id,action,resource_type,resource_id,outcome,correlation_id,origin,context_json) VALUES (?,?,?,'community',?,?,?,?,?)")
      .bind(crypto.randomUUID(), actorId, action, resourceId, outcome, correlationId, "connect-api", JSON.stringify(context));
  }

  private metric(operation: string, outcome: string, trustStatus: string | null, latencyMs: number) {
    return this.db.prepare("INSERT INTO community_trust_metrics (id,operation,outcome,trust_status,latency_ms,created_at) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), operation, outcome, trustStatus, latencyMs, new Date().toISOString());
  }
}
