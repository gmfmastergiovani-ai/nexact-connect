export type ActivityCategory =
  | "projects"
  | "files"
  | "people"
  | "communication";

export interface ActivityItem {
  id: string;
  workspaceId: string;
  projectId: string | null;
  actorId: string;
  actorName: string;
  eventType: string;
  category: ActivityCategory;
  resourceType: string;
  resourceId: string;
  timestamp: string;
  summary: string;
  source: "connect-web" | "connect-api" | "nexact-cloud" | "nexactcad-desktop";
  visibility: "workspace" | "project";
  href: string;
  data: Readonly<Record<string, string | number | boolean | null>>;
}

export interface WorkEventContract {
  eventId: string;
  userId: string;
  workspaceId: string;
  projectId: string | null;
  applicationId: string;
  sessionId: string | null;
  eventType:
    | "work.session.started"
    | "work.session.ended"
    | "work.project.opened"
    | "work.project.closed"
    | "work.document.modified"
    | "work.deliverable.created";
  timestamp: string;
  metadata: Readonly<Record<string, string | number | boolean | null>>;
}

export const WORK_INTELLIGENCE_DOMAINS = [
  "live-view",
  "worklog",
  "performance",
] as const;

export const activityDescriptor = (eventType: string) => {
  const normalized = eventType.toLowerCase();
  if (normalized.includes("technicaldecision")) {
    const verb = normalized.includes("approvedwithcomments")
      ? "aprovou tecnicamente com ressalvas"
      : normalized.includes("approved")
        ? "aprovou tecnicamente uma versao"
        : normalized.includes("rejected")
          ? "rejeitou tecnicamente uma versao"
          : normalized.includes("superseded")
            ? "substituiu uma decisao tecnica"
            : "reabriu um processo tecnico decidido";
    return {
      category: "projects" as const,
      resourceType: "technical_decision",
      verb,
    };
  }
  if (normalized.includes("review")) {
    if (normalized.includes("changesrequested"))
      return {
        category: "projects" as const,
        resourceType: "technical_review",
        verb: "solicitou alterações em uma revisão",
      };
    if (normalized.includes("cyclestarted"))
      return {
        category: "projects" as const,
        resourceType: "technical_review",
        verb: "iniciou um ciclo de revisão",
      };
    if (normalized.includes("requested"))
      return {
        category: "projects" as const,
        resourceType: "technical_review",
        verb: "solicitou uma revisão técnica",
      };
    if (normalized.includes("completed"))
      return {
        category: "projects" as const,
        resourceType: "technical_review",
        verb: "concluiu uma revisão",
      };
    if (normalized.includes("reopened"))
      return {
        category: "projects" as const,
        resourceType: "technical_review",
        verb: "reabriu uma revisão",
      };
    return null;
  }
  if (normalized.includes("technicalitem"))
    return {
      category: "projects" as const,
      resourceType: "technical_item",
      verb: normalized.includes("assign")
        ? "atribuiu um item técnico"
        : normalized.includes("status") || normalized.includes("cancel")
          ? "alterou o status de um item técnico"
          : "registrou um item técnico",
    };
  if (normalized.includes("fileversion") || normalized.includes("file.version"))
    return {
      category: "files" as const,
      resourceType: "file",
      verb: normalized.includes("restor")
        ? "restaurou uma versão"
        : "publicou uma versão",
    };
  if (normalized.includes("message"))
    return {
      category: "communication" as const,
      resourceType: "conversation",
      verb: "publicou uma atualização na conversa",
    };
  if (
    normalized.includes("participant") ||
    normalized.includes("member") ||
    normalized.includes("team")
  )
    return {
      category: "people" as const,
      resourceType: "participant",
      verb:
        normalized.includes("remov") || normalized.includes("revok")
          ? "removeu um acesso"
          : "atualizou participantes",
    };
  if (normalized.includes("status") || normalized.includes("archiv"))
    return {
      category: "projects" as const,
      resourceType: "project",
      verb: normalized.includes("archiv")
        ? "arquivou o Projeto"
        : "alterou o status do Projeto",
    };
  if (normalized.includes("project"))
    return {
      category: "projects" as const,
      resourceType: "project",
      verb: normalized.includes("creat")
        ? "criou o Projeto"
        : "atualizou o Projeto",
    };
  if (normalized.includes("workspace"))
    return {
      category: "people" as const,
      resourceType: "workspace",
      verb: "atualizou o Workspace",
    };
  return null;
};
