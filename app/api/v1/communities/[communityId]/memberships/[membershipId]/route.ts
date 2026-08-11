import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { createRequestContext } from "@/app/core/observability/request-context";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic = "force-dynamic";
export const PATCH = withApiHandler(async request => { const session = await requireSession(request); await enforceRateLimit(await getRuntimeDatabase(), "communities.members.moderate", session.userId, 30, 3_600); const parts = new URL(request.url).pathname.split("/"); const membershipId = decodeURIComponent(parts.at(-1) ?? ""), communityId = decodeURIComponent(parts.at(-3) ?? ""); const { memberships } = await communityContainer(); return ok({ membership: await memberships.moderate(communityId, membershipId, session.userId, await request.json() as Record<string, unknown>, createRequestContext(request).correlationId) }, request); });
