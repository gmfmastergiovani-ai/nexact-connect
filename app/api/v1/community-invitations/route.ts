import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic = "force-dynamic";
export const GET = withApiHandler(async request => { const session = await requireSession(request); await enforceRateLimit(await getRuntimeDatabase(), "communities.invites.received", session.userId, 90, 60); const { memberships } = await communityContainer(); return ok({ items: await memberships.invitations(session.userId) }, request); });
