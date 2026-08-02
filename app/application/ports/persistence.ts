export interface UnitOfWork {
  execute<T>(operation: () => Promise<T>): Promise<T>;
}

export interface HealthProbe {
  check(): Promise<{ healthy: boolean; latencyMs?: number }>;
}

