import { ensureDatabase } from "@/db/bootstrap";

export async function getRuntimeDatabase(): Promise<D1Database> {
  const { env } = await import("cloudflare:workers");
  const connection = (env as unknown as { DB?: D1Database }).DB;
  if (!connection) throw new Error("Required D1 binding DB is not configured");
  await ensureDatabase(connection);
  return connection;
}
