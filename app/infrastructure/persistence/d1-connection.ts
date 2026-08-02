import type { HealthProbe } from "@/app/application/ports/persistence";

export interface D1Connection {
  prepare(query: string): { first<T>(): Promise<T | null> };
}

export class D1HealthProbe implements HealthProbe {
  constructor(private readonly connection: D1Connection) {}

  async check(): Promise<{ healthy: boolean; latencyMs: number }> {
    const startedAt = Date.now();
    const row = await this.connection.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return { healthy: row?.ok === 1, latencyMs: Date.now() - startedAt };
  }
}

