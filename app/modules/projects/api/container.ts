import { ensureDatabase } from "@/db/bootstrap";
import { ProjectService } from "../application/project-service";
import { D1ProjectRepository } from "../infrastructure/d1-project-repository";

export async function projectContainer() {
  const { env } = await import("cloudflare:workers");
  const runtime = env as unknown as { DB: D1Database };
  await ensureDatabase(runtime.DB);
  const repository = new D1ProjectRepository(runtime.DB);
  return { repository, service: new ProjectService(repository) };
}

