import { ok, withApiHandler } from "@/app/core/http/api-handler";
import { ValidationError } from "@/app/core/http/errors";
import { enforceRateLimit } from "@/app/core/security/rate-limit";
import { getRuntimeDatabase } from "@/app/infrastructure/persistence/runtime-database";
import { fileContainer } from "@/app/modules/files/api/container";
import type { FileContextType } from "@/app/modules/files/domain/file";
import { requireSession } from "@/app/modules/identity/api/require-session";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request) => {
  const session = await requireSession(request);
  const url = new URL(request.url);
  const contextType = url.searchParams.get("contextType") as FileContextType | null;
  const contextId = url.searchParams.get("contextId") ?? undefined;
  if ((contextType && !contextId) || (!contextType && contextId)) throw new ValidationError("Filtros de contexto incompletos");
  const files = await (await fileContainer()).list(session.userId, contextType ?? undefined, contextId);
  return ok({ files }, request);
});
export const POST = withApiHandler(async (request) => {
  const session = await requireSession(request);
  await enforceRateLimit(await getRuntimeDatabase(), "files.upload", session.userId, 30, 3_600);
  const form = await request.formData();
  const contextType = form.get("contextType") as FileContextType;
  const contextId = String(form.get("contextId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File)) throw new ValidationError("Arquivo não informado");
  const created = await (await fileContainer()).upload(session.userId, contextType, contextId, file, request.headers.get("x-correlation-id")!,request.headers.get("idempotency-key"));
  return ok({ file: created }, request, { status: 201 });
});
