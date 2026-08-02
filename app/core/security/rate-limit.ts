import { RateLimitError } from "@/app/core/http/errors";

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function enforceRateLimit(
  db: D1Database,
  scope: string,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<void> {
  const now = Math.floor(Date.now() / 1_000);
  const windowStart = now - (now % windowSeconds);
  const expiresAt = windowStart + windowSeconds * 2;
  const keyHash = await sha256(`${scope}:${key}`);
  await db.prepare(`INSERT INTO rate_limit_buckets (scope,key_hash,window_start,count,expires_at)
    VALUES (?,?,?,1,?) ON CONFLICT(scope,key_hash,window_start)
    DO UPDATE SET count=count+1,expires_at=excluded.expires_at`)
    .bind(scope, keyHash, windowStart, expiresAt).run();
  const row = await db.prepare(`SELECT count FROM rate_limit_buckets
    WHERE scope=? AND key_hash=? AND window_start=?`)
    .bind(scope, keyHash, windowStart).first<{ count: number }>();
  if (Math.random() < 0.01) void db.prepare("DELETE FROM rate_limit_buckets WHERE expires_at<?").bind(now).run();
  if ((row?.count ?? 0) > limit) throw new RateLimitError(windowStart + windowSeconds - now);
}
