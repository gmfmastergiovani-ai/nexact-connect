import { AppError, NotFoundError, ValidationError } from "@/app/core/http/errors";
import type { ProjectRepository } from "@/app/modules/projects/application/ports";
import {
  CAD_API_VERSION,
  CAD_APPLICATION_ID,
  CAD_MINIMUM_CLIENT_VERSION,
  cadCapabilityMap,
  cadClientVersionCompatible,
  cadProjectAllowsRemoteWrites,
  negotiateCadCapabilities,
  type CadClientDescriptor,
  type CadProjectContextView,
} from "../domain/cad-integration";
import type { CadAuthenticatedSession, CadIntegrationRepository } from "./ports";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PLATFORMS = new Set(["windows", "macos", "linux"]);

export class CadIntegrationService {
  constructor(private readonly repository: CadIntegrationRepository, private readonly projects: ProjectRepository) {}

  negotiate(raw: unknown): CadClientDescriptor & { negotiatedCapabilities: readonly string[] } {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new ValidationError("CAD client descriptor is required");
    const input = raw as Record<string, unknown>;
    const allowed=new Set(["applicationVersion","platform","applicationInstanceId","requestedCapabilities"]);
    for (const key of ["applicationId", "userId", "actorId", "workspaceId", "projectId", "tenantId", "capabilities", "trusted"]) {
      if (key in input) throw new ValidationError(`${key} is server-controlled`);
    }
    if(Object.keys(input).some(key=>!allowed.has(key)))throw new ValidationError("CAD client descriptor contains unsupported fields");
    const applicationVersion = String(input.applicationVersion ?? "").trim();
    if (!/^(\d+)\.(\d+)\.(\d+)(?:[-+][0-9A-Za-z.-]+)?$/.test(applicationVersion)) throw new ValidationError("applicationVersion must be semantic versioning");
    if (!cadClientVersionCompatible(applicationVersion)) throw new AppError("CAD_CLIENT_INCOMPATIBLE", "This NexactCAD version is not compatible with the Connect API", 426, { apiVersion: CAD_API_VERSION, minimumClientVersion: CAD_MINIMUM_CLIENT_VERSION });
    const platform = String(input.platform ?? "").toLowerCase();
    if (!PLATFORMS.has(platform)) throw new ValidationError("Unsupported CAD platform");
    const applicationInstanceId = String(input.applicationInstanceId ?? "");
    if (!UUID.test(applicationInstanceId)) throw new ValidationError("applicationInstanceId must be a UUID");
    const requested = input.requestedCapabilities ?? [];
    if (!Array.isArray(requested) || requested.length > 20 || requested.some((item) => typeof item !== "string" || item.length > 80)) throw new ValidationError("requestedCapabilities is invalid");
    const unique = [...new Set(requested as string[])];
    const negotiatedCapabilities = negotiateCadCapabilities(unique);
    return { applicationVersion, platform, applicationInstanceId, requestedCapabilities: unique, negotiatedCapabilities };
  }

  capabilities(clientVersion?: string) {
    if (clientVersion) this.negotiate({ applicationVersion: clientVersion, platform: "windows", applicationInstanceId: "00000000-0000-4000-8000-000000000000", requestedCapabilities: [] });
    return { applicationId: CAD_APPLICATION_ID, apiVersion: CAD_API_VERSION, minimumClientVersion: CAD_MINIMUM_CLIENT_VERSION, supportedClientMajor: 1, capabilities: cadCapabilityMap(), deprecations: [], offlineCadCoreRequired: true, authorizationRequiredPerOperation: true };
  }

  async selectProject(session: CadAuthenticatedSession, projectId: string, correlationId: string): Promise<CadProjectContextView> {
    if (!UUID.test(projectId)) throw new NotFoundError("Project");
    const project = await this.projects.findById(projectId, session.userId);
    if (!project) throw new NotFoundError("Project");
    await this.repository.setProjectContext(session.authSessionId, session.userId, project.workspaceId, project.id, correlationId);
    return this.contextView(session.cad.id, project, new Date().toISOString());
  }

  async projectContext(session: CadAuthenticatedSession): Promise<CadProjectContextView | null> {
    const current = await this.repository.getProjectContext(session.authSessionId);
    if (!current) return null;
    const project = await this.projects.findById(current.projectId, session.userId);
    if (!project) throw new NotFoundError("Project");
    return this.contextView(session.cad.id, project, current.selectedAt);
  }

  private contextView(sessionId: string, project: Awaited<ReturnType<ProjectRepository["findById"]>> & {}, selectedAt: string): CadProjectContextView {
    return {
      sessionId,
      workspaceId: project.workspaceId,
      projectId: project.id,
      projectName: project.name,
      projectStatus: project.status,
      cloudRootFolderId: project.cloudRootFolderId,
      capabilities: { view: project.capabilities.view, edit: project.capabilities.edit, manage: project.capabilities.manage },
      remoteWritesAllowed: cadProjectAllowsRemoteWrites(project.status,project.capabilities.edit),
      selectedAt,
      revalidatedAt: new Date().toISOString(),
    };
  }
}
