import type {
  TechnicalCapability,
  TechnicalItemType,
  TechnicalPriority,
  TechnicalResourceType,
  TechnicalStatus,
} from "../domain/technical-context";
export type TechnicalContextView = {
  id: string;
  workspaceId: string;
  projectId: string;
  name: string;
  description: string;
  status: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  openItems: number;
  capabilities: readonly TechnicalCapability[];
};
export type TechnicalResponseView = {
  id: string;
  technicalItemId: string;
  authorId: string;
  authorName: string;
  body: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  mentions: { userId: string; displayName: string }[];
  attachments: TechnicalAttachmentView[];
};
export type TechnicalAttachmentView = {
  id: string;
  fileId: string;
  displayName: string;
  sizeBytes: number;
  createdAt: string;
  downloadHref: string;
};
export type TechnicalItemView = {
  id: string;
  technicalContextId: string;
  workspaceId: string;
  projectId: string;
  sequence: number;
  number: string;
  type: TechnicalItemType;
  title: string;
  description: string;
  priority: TechnicalPriority;
  status: TechnicalStatus;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeAvailable: boolean;
  createdBy: string;
  createdByName: string;
  dueAt: string | null;
  overdue: boolean;
  resourceType: TechnicalResourceType;
  resourceId: string;
  resourceLabel: string;
  resourceVersion: number | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  capabilities: readonly TechnicalCapability[];
  history?: unknown[];
  responses?: TechnicalResponseView[];
  attachments?: TechnicalAttachmentView[];
};
export type CreateTechnicalItem = {
  type: TechnicalItemType;
  title: string;
  description: string;
  priority: TechnicalPriority;
  assigneeId?: string | null;
  dueAt?: string | null;
  resourceType: TechnicalResourceType;
  resourceId: string;
  idempotencyKey?: string;
};
export interface TechnicalContextRepository {
  capabilities(
    projectId: string,
    userId: string,
  ): Promise<readonly TechnicalCapability[]>;
  listContexts(
    projectId: string,
    userId: string,
  ): Promise<TechnicalContextView[]>;
  createContext(
    projectId: string,
    userId: string,
    input: { name: string; description: string },
    correlationId: string,
  ): Promise<TechnicalContextView | null>;
  getContext(id: string, userId: string): Promise<TechnicalContextView | null>;
  archiveContext(
    id: string,
    userId: string,
    correlationId: string,
  ): Promise<TechnicalContextView | null>;
  listItems(
    contextId: string,
    userId: string,
    query: {
      type?: string;
      status?: string;
      priority?: string;
      assigneeId?: string;
      createdBy?: string;
      overdue?: boolean;
      from?: string;
      to?: string;
      sort: string;
      direction: "asc" | "desc";
      limit: number;
      cursor?: string;
    },
  ): Promise<{ items: TechnicalItemView[]; nextCursor: string | null }>;
  createItem(
    contextId: string,
    userId: string,
    input: CreateTechnicalItem,
    correlationId: string,
  ): Promise<TechnicalItemView | null>;
  getItem(id: string, userId: string): Promise<TechnicalItemView | null>;
  updateItem(
    id: string,
    userId: string,
    input: {
      title?: string;
      description?: string;
      priority?: TechnicalPriority;
      assigneeId?: string | null;
      dueAt?: string | null;
      expectedVersion?: number;
    },
    correlationId: string,
  ): Promise<TechnicalItemView | null>;
  transitionItem(
    id: string,
    userId: string,
    toStatus: TechnicalStatus,
    reason: string | null,
    expectedVersion: number | undefined,
    correlationId: string,
  ): Promise<TechnicalItemView | null>;
  archiveItem(
    id: string,
    userId: string,
    correlationId: string,
  ): Promise<TechnicalItemView | null>;
  createResponse(
    itemId: string,
    userId: string,
    input: {
      body: string;
      mentionUserIds: string[];
      attachmentFileIds: string[];
      presentedFileVersionId?: string | null;
      idempotencyKey?: string;
      expectedItemVersion?: number;
    },
    correlationId: string,
  ): Promise<TechnicalResponseView | null>;
  updateResponse(
    responseId: string,
    userId: string,
    input: { body: string; expectedVersion: number },
    correlationId: string,
  ): Promise<TechnicalResponseView | null>;
  addItemAttachment(
    itemId: string,
    userId: string,
    fileId: string,
    correlationId: string,
  ): Promise<TechnicalAttachmentView | null>;
}
