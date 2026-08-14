import type {
  DomainEvent,
  EventPublisherPort,
} from "@/app/core/events/domain-event";
import type {
  NotificationCategory,
  NotificationPreferences,
} from "../domain/notification";
import type {
  NotificationDeliveryProvider,
  NotificationRepositoryPort,
} from "./ports";

const descriptor: Record<
  DomainEvent["type"],
  {
    category: NotificationCategory;
    title: (actor: string) => string;
    summary: string;
    priority: "low" | "normal" | "high";
  }
> = {
  MessageCreated: {
    category: "messages",
    title: (a) => `${a} enviou uma mensagem`,
    summary: "Nova atividade em uma conversa autorizada.",
    priority: "normal",
  },
  GroupCreated: {
    category: "groups",
    title: (a) => `${a} criou um grupo`,
    summary: "Um novo contexto colaborativo foi criado.",
    priority: "low",
  },
  GroupInviteCreated: {
    category: "invitations",
    title: (a) => `${a} convidou você para um grupo`,
    summary: "Revise o convite no contexto de grupos.",
    priority: "high",
  },
  GroupMemberAdded: {
    category: "groups",
    title: (a) => `${a} entrou no grupo`,
    summary: "A composição do grupo foi atualizada.",
    priority: "normal",
  },
  GroupRoleChanged: {
    category: "administrative",
    title: (a) => `${a} alterou seu papel`,
    summary: "Suas permissões no grupo foram atualizadas.",
    priority: "high",
  },
  GroupMemberRemoved: {
    category: "administrative",
    title: (a) => `${a} removeu um participante`,
    summary: "A composição do grupo foi atualizada.",
    priority: "high",
  },
  FileShared: {
    category: "files",
    title: (a) => `${a} compartilhou um arquivo`,
    summary: "Novo arquivo disponível em um contexto autorizado.",
    priority: "normal",
  },
  FileRemoved: {
    category: "files",
    title: (a) => `${a} removeu um arquivo`,
    summary: "Um arquivo deixou de estar disponível.",
    priority: "low",
  },
  AccessGranted: {
    category: "files",
    title: (a) => `${a} compartilhou um recurso`,
    summary: "Um arquivo ou pasta foi disponibilizado no NEXACT Cloud.",
    priority: "normal",
  },
  AccessChanged: {
    category: "administrative",
    title: (a) => `${a} alterou uma permissão`,
    summary: "Seu nível de acesso no NEXACT Cloud foi atualizado.",
    priority: "high",
  },
  AccessRevoked: {
    category: "administrative",
    title: (a) => `${a} revogou um acesso`,
    summary: "Um recurso deixou de estar disponível no NEXACT Cloud.",
    priority: "high",
  },
  CommunityJoinRequested: {
    category: "administrative",
    title: (a) => `${a} solicitou participação`,
    summary: "Há uma solicitação de entrada aguardando revisão.",
    priority: "normal",
  },
  CommunityMemberJoined: {
    category: "administrative",
    title: (a) => `${a} entrou na comunidade`,
    summary: "A participação na comunidade está ativa.",
    priority: "normal",
  },
  CommunityInviteCreated: {
    category: "invitations",
    title: (a) => `${a} convidou você para uma comunidade`,
    summary: "Revise o convite com segurança no NEXACT Connect.",
    priority: "high",
  },
  CommunityInviteAccepted: {
    category: "administrative",
    title: (a) => `${a} aceitou o convite`,
    summary: "Um convite de comunidade foi aceito.",
    priority: "normal",
  },
  CommunityMemberRemoved: {
    category: "administrative",
    title: (a) => `${a} encerrou uma participação`,
    summary: "Uma participação na comunidade foi encerrada.",
    priority: "high",
  },
  CommunityMemberSuspended: {
    category: "administrative",
    title: (a) => `${a} suspendeu uma participação`,
    summary: "Interações na comunidade foram temporariamente bloqueadas.",
    priority: "high",
  },
  CommunityMemberBanned: {
    category: "administrative",
    title: (a) => `${a} aplicou um banimento`,
    summary: "A participação e o acesso protegido foram bloqueados.",
    priority: "high",
  },
  CommunityRoleChanged: {
    category: "administrative",
    title: (a) => `${a} alterou um papel na comunidade`,
    summary: "As capacidades da participação foram atualizadas.",
    priority: "high",
  },
  CommunityReportCreated: {
    category: "administrative",
    title: (a) => `${a} registrou uma denúncia`,
    summary: "Uma ocorrência foi registrada para revisão autorizada.",
    priority: "normal",
  },
  CommunityReplyCreated: {
    category: "messages",
    title: (a) => `${a} respondeu à sua discussão`,
    summary: "Há uma nova resposta em uma discussão acompanhada.",
    priority: "normal",
  },
  CommunityMentioned: {
    category: "mentions",
    title: (a) => `${a} mencionou você`,
    summary: "Você foi mencionado em conteúdo de uma comunidade autorizada.",
    priority: "high",
  },
  CommunityContentModerated: {
    category: "administrative",
    title: (a) => `${a} moderou um conteúdo`,
    summary: "Uma ação de moderação foi registrada na comunidade.",
    priority: "high",
  },
  ProjectCreated: {
    category: "administrative",
    title: (a) => `${a} criou um projeto`,
    summary: "Um novo projeto foi criado no Workspace.",
    priority: "low",
  },
  ProjectUpdated: {
    category: "administrative",
    title: (a) => `${a} atualizou um projeto`,
    summary: "Informações profissionais do projeto foram atualizadas.",
    priority: "low",
  },
  ProjectStatusChanged: {
    category: "administrative",
    title: (a) => `${a} alterou o status de um projeto`,
    summary: "O ciclo de vida do projeto foi atualizado.",
    priority: "normal",
  },
  ProjectArchived: {
    category: "administrative",
    title: (a) => `${a} arquivou um projeto`,
    summary: "O projeto permanece disponível para consulta histórica.",
    priority: "normal",
  },
  TechnicalItemCreated: {
    category: "administrative",
    title: (a) => `${a} criou um item técnico`,
    summary: "Um novo item foi registrado no Contexto Técnico do Projeto.",
    priority: "normal",
  },
  TechnicalItemAssigned: {
    category: "administrative",
    title: (a) => `${a} atribuiu um item técnico a você`,
    summary: "Há uma nova responsabilidade no Contexto Técnico do Projeto.",
    priority: "high",
  },
  TechnicalItemStatusChanged: {
    category: "administrative",
    title: (a) => `${a} alterou um item técnico`,
    summary: "O estado de um item técnico do Projeto foi atualizado.",
    priority: "normal",
  },
  TechnicalItemCancelled: {
    category: "administrative",
    title: (a) => `${a} cancelou um item técnico`,
    summary: "Um item técnico do Projeto foi cancelado com justificativa.",
    priority: "normal",
  },
  TechnicalResponseCreated: {
    category: "mentions",
    title: (a) => `${a} respondeu a um item técnico`,
    summary: "Há uma nova resposta formal em um item técnico autorizado.",
    priority: "normal",
  },
  TechnicalResponseUpdated: {
    category: "administrative",
    title: (a) => `${a} editou uma resposta técnica`,
    summary: "Uma resposta técnica foi editada com rastreabilidade.",
    priority: "low",
  },
  TechnicalMentioned: {
    category: "mentions",
    title: (a) => `${a} mencionou você em um item técnico`,
    summary: "Você foi mencionado em uma colaboração técnica autorizada.",
    priority: "high",
  },
  TechnicalItemResolved: {
    category: "administrative",
    title: (a) => `${a} resolveu um item técnico`,
    summary: "Um item técnico acompanhado foi resolvido.",
    priority: "normal",
  },
  TechnicalItemReopened: {
    category: "administrative",
    title: (a) => `${a} reabriu um item técnico`,
    summary: "Um item técnico voltou a exigir acompanhamento.",
    priority: "high",
  },
  ReviewRequested: {
    category: "administrative",
    title: (a) => `${a} solicitou uma revisao tecnica`,
    summary: "Uma revisao foi atribuida e aguarda analise.",
    priority: "high",
  },
  ReviewCycleStarted: {
    category: "administrative",
    title: (a) => `${a} iniciou um ciclo de revisao`,
    summary: "A analise tecnica esta em andamento.",
    priority: "normal",
  },
  ReviewChangesRequested: {
    category: "administrative",
    title: (a) => `${a} solicitou alteracoes`,
    summary: "A revisao aguarda resposta e uma eventual nova versao.",
    priority: "high",
  },
  ReviewResponded: {
    category: "administrative",
    title: (a) => `${a} respondeu a revisao`,
    summary: "Uma resposta foi registrada para nova analise.",
    priority: "high",
  },
  ReviewCompleted: {
    category: "administrative",
    title: (a) => `${a} concluiu uma revisao`,
    summary: "O workflow foi concluido; isso nao representa aprovacao final.",
    priority: "normal",
  },
  ReviewReopened: {
    category: "administrative",
    title: (a) => `${a} reabriu uma revisao`,
    summary: "Um novo ciclo tecnico foi aberto.",
    priority: "high",
  },
  ReviewCancelled: {
    category: "administrative",
    title: (a) => `${a} cancelou uma revisao`,
    summary: "A revisao foi encerrada sem apagar o historico.",
    priority: "normal",
  },
  TechnicalDecisionApproved: {
    category: "administrative",
    title: (a) => `${a} aprovou tecnicamente uma versao`,
    summary: "Uma decisao APPROVED foi registrada no workflow tecnico.",
    priority: "high",
  },
  TechnicalDecisionApprovedWithComments: {
    category: "administrative",
    title: (a) => `${a} aprovou uma versao com ressalvas`,
    summary: "Consulte as ressalvas nao impeditivas da decisao tecnica.",
    priority: "high",
  },
  TechnicalDecisionRejected: {
    category: "administrative",
    title: (a) => `${a} rejeitou tecnicamente uma versao`,
    summary: "Uma decisao REJECTED foi registrada com justificativa.",
    priority: "high",
  },
  TechnicalDecisionSuperseded: {
    category: "administrative",
    title: (a) => `${a} substituiu uma decisao tecnica`,
    summary:
      "A cadeia historica foi preservada e uma nova decisao esta vigente.",
    priority: "high",
  },
  TechnicalDecisionProcessReopened: {
    category: "administrative",
    title: (a) => `${a} reabriu um processo decidido`,
    summary:
      "Um novo ciclo de Review foi aberto sem apagar a decisao anterior.",
    priority: "high",
  },
};

const href = (event: DomainEvent) =>
  event.type.startsWith("Access")
    ? "/cloud?shared=with_me"
    : event.contextType === "conversation"
      ? `/conversations?context=${event.contextId}`
      : event.contextType === "group"
        ? `/groups?context=${event.contextId}`
        : event.contextType === "project"
          ? `/projects/${event.contextId}`
          : event.contextType === "community"
            ? "/communities"
            : "/settings";

export class NotificationService implements EventPublisherPort {
  constructor(
    private readonly repository: NotificationRepositoryPort,
    private readonly provider: NotificationDeliveryProvider,
  ) {}
  async publish(domainEvent: DomainEvent) {
    if (!(await this.repository.claim(domainEvent))) return;
    const [actor, recipients] = await Promise.all([
      this.repository.actorName(domainEvent.actorUserId),
      this.repository.recipients(domainEvent),
    ]);
    const copy = descriptor[domainEvent.type];
    for (const recipientUserId of recipients) {
      const preferences = await this.repository.preferences(recipientUserId);
      if (!preferences.inApp || !preferences[copy.category]) continue;
      const id = await this.repository.create({
        event: domainEvent,
        recipientUserId,
        category: copy.category,
        title: copy.title(actor),
        summary: copy.summary,
        href: href(domainEvent),
        priority: copy.priority,
      });
      if (!id) continue;
      try {
        await this.provider.deliver(id);
      } catch {
        await this.repository.markFailed(id);
      }
    }
    await this.repository.completeEvent(domainEvent.id);
  }
  list = async (userId: string, cursor?: string, limit?: number) => ({
    ...(await this.repository.list(userId, cursor, limit)),
    unreadCount: await this.repository.unreadCount(userId),
  });
  unreadCount = (userId: string) => this.repository.unreadCount(userId);
  markRead = (id: string, userId: string) =>
    this.repository.markRead(id, userId);
  markAllRead = (userId: string) => this.repository.markAllRead(userId);
  preferences = (userId: string) => this.repository.preferences(userId);
  updatePreferences = (
    userId: string,
    patch: Partial<NotificationPreferences>,
  ) => this.repository.updatePreferences(userId, patch);
}
