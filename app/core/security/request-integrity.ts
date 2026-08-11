import { ForbiddenError, PayloadTooLargeError, ValidationError } from "@/app/core/http/errors";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const MAX_API_BODY_BYTES = 64 * 1024;
const MAX_UPLOAD_BODY_BYTES = 21 * 1024 * 1024;

function bodyLimit(request: Request): number {
  const { pathname } = new URL(request.url);
  return request.method === "POST" && (pathname === "/api/v1/files" || pathname === "/api/v1/cloud/files" || pathname === "/api/v1/cloud/sync/content")
    ? MAX_UPLOAD_BODY_BYTES
    : MAX_API_BODY_BYTES;
}

async function exceedsStreamLimit(request: Request, limit: number): Promise<boolean> {
  const reader = request.clone().body?.getReader();
  if (!reader) return false;
  let received = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return false;
      received += value.byteLength;
      if (received > limit) return true;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export async function enforceRequestIntegrity(request: Request): Promise<void> {
  if (SAFE_METHODS.has(request.method)) return;

  const target = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin && origin !== target.origin) {
    throw new ForbiddenError("Cross-origin mutation is not allowed");
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new ForbiddenError("Cross-site mutation is not allowed");
  }

  const rawLength = request.headers.get("content-length");
  if (!rawLength) {
    const limit = bodyLimit(request);
    if (limit === MAX_API_BODY_BYTES && await exceedsStreamLimit(request, limit)) {
      throw new PayloadTooLargeError();
    }
    return;
  }
  if (!/^\d+$/.test(rawLength)) throw new ValidationError("Invalid Content-Length header");
  if (Number(rawLength) > bodyLimit(request)) throw new PayloadTooLargeError();
}
