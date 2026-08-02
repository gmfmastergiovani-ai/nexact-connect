export interface RequestContext {
  correlationId: string;
  startedAt: number;
}

const CORRELATION_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;

export function getCorrelationId(request: Request): string {
  const candidate = request.headers.get("x-correlation-id");
  return candidate && CORRELATION_ID.test(candidate) ? candidate : crypto.randomUUID();
}

export function createRequestContext(request: Request): RequestContext {
  return {
    correlationId: getCorrelationId(request),
    startedAt: Date.now(),
  };
}
