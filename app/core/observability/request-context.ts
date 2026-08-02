export interface RequestContext {
  correlationId: string;
  startedAt: number;
}

export function createRequestContext(request: Request): RequestContext {
  return {
    correlationId: request.headers.get("x-correlation-id") ?? crypto.randomUUID(),
    startedAt: Date.now(),
  };
}

