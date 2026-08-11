import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { communityContainer } from "@/app/modules/communities/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";
export const dynamic = "force-dynamic";
export const GET = withApiHandler(async request => { const session = await requireSession(request); await enforceRateLimit(await getRuntimeDatabase(), "communities.members.summary", session.userId, 180, 60); const id = decodeURIComponent(new URL(request.url).pathname.split("/").at(-3) ?? ""); const { memberships } = await communityContainer(); return ok(await memberships.summary(id, session.userId), request); });
