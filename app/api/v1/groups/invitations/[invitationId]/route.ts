import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { groupContainer } from "@/app/modules/groups/api/container";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const PATCH = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const input = await request.json() as { decision?: "accepted" | "declined" };
  if (input.decision !== "accepted" && input.decision !== "declined") throw new ValidationError("Decisão de convite inválida");
  const invitationId = new URL(request.url).pathname.split("/").at(-1)!;
  return ok(await (await groupContainer()).respond(invitationId, session.userId, input.decision, request.headers.get("x-correlation-id")!), request);
});

export const DELETE = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const invitationId = new URL(request.url).pathname.split("/").at(-1)!;
  return ok(await (await groupContainer()).cancelInvitation(invitationId, session.userId, request.headers.get("x-correlation-id")!), request);
});
