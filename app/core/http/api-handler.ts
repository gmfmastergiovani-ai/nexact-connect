import { AppError } from "@/app/core/http/errors";
import { log } from "@/app/core/observability/logger";
import { createRequestContext } from "@/app/core/observability/request-context";
import { getConfig } from "@/app/core/config";
import { enforceRequestIntegrity } from "@/app/core/security/request-integrity";

export interface ApiSuccess<T> {
  data: T;
  meta: { correlationId: string };
}

export interface ApiFailure {
  error: { code: string; message: string; details?: Readonly<Record<string, unknown>> };
  meta: { correlationId: string };
}

export function withApiHandler(
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return async (request) => {
    const context = createRequestContext(request);
    request.headers.set("x-correlation-id", context.correlationId);
    try {
      await enforceRequestIntegrity(request);
      const response = await handler(request);
      response.headers.set("x-correlation-id", context.correlationId);
      applyApiSecurityHeaders(response.headers);
      log("info", "request.completed", {
        correlationId: context.correlationId,
        method: request.method,
        path: new URL(request.url).pathname,
        status: response.status,
        durationMs: Date.now() - context.startedAt,
      });
      return response;
    } catch (error) {
      const known = error instanceof AppError;
      const status = known ? error.status : 500;
      log("error", "request.failed", {
        correlationId: context.correlationId,
        method: request.method,
        path: new URL(request.url).pathname,
        status,
        errorCode: known ? error.code : "INTERNAL_ERROR",
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage: safeErrorMessage(error, known),
      });

      const body: ApiFailure = {
        error: {
          code: known ? error.code : "INTERNAL_ERROR",
          message: known ? error.message : "An unexpected error occurred",
          ...(known && error.details ? { details: error.details } : {}),
        },
        meta: { correlationId: context.correlationId },
      };
      const response = Response.json(body, {
        status,
        headers: { "x-correlation-id": context.correlationId },
      });
      applyApiSecurityHeaders(response.headers);
      return response;
    }
  };
}

function safeErrorMessage(error: unknown, known: boolean): string {
  if (known && error instanceof Error) return error.message.slice(0, 500);
  if (getConfig().environment === "development" && error instanceof Error) {
    return error.message.slice(0, 500);
  }
  return "Unexpected failure details suppressed";
}

function applyApiSecurityHeaders(headers: Headers): void {
  headers.set("cache-control", "no-store, max-age=0");
  headers.set("pragma", "no-cache");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "no-referrer");
  headers.set("x-frame-options", "DENY");
}

export function ok<T>(data: T, request: Request, init?: ResponseInit): Response {
  const correlationId = request.headers.get("x-correlation-id")!;
  const body: ApiSuccess<T> = { data, meta: { correlationId } };
  return Response.json(body, init);
}
