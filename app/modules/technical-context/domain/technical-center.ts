export const TECHNICAL_CENTER_SCOPES = ["personal", "workspace", "project"] as const;
export const TECHNICAL_CENTER_VIEWS = [
  "all",
  "mine",
  "pending",
  "requests",
  "reviews",
  "decisions",
] as const;
export const TECHNICAL_CENTER_SORTS = ["priority", "dueAt", "updatedAt", "createdAt"] as const;

export type TechnicalCenterScope = (typeof TECHNICAL_CENTER_SCOPES)[number];
export type TechnicalCenterView = (typeof TECHNICAL_CENTER_VIEWS)[number];
export type TechnicalCenterSort = (typeof TECHNICAL_CENTER_SORTS)[number];
export type TechnicalCenterKind = "technical_item" | "review" | "decision";

export type TechnicalCenterQuery = {
  scope: TechnicalCenterScope;
  workspaceId?: string;
  projectId?: string;
  view: TechnicalCenterView;
  type?: string;
  status?: string;
  priority?: string;
  responsibleId?: string;
  reviewerId?: string;
  deciderId?: string;
  dueFrom?: string;
  dueTo?: string;
  overdue?: boolean;
  sort: TechnicalCenterSort;
  direction: "asc" | "desc";
  cursor?: string;
  limit: number;
};

export type TechnicalCenterItem = {
  id: string;
  kind: TechnicalCenterKind;
  number: string;
  title: string;
  description: string;
  workspaceId: string;
  projectId: string;
  projectName: string;
  type: string;
  status: string;
  priority: string | null;
  responsibleId: string | null;
  responsibleName: string | null;
  reviewerId: string | null;
  reviewerName: string | null;
  deciderId: string | null;
  deciderName: string | null;
  dueAt: string | null;
  overdue: boolean;
  createdAt: string;
  updatedAt: string;
  resourceType: string;
  resourceId: string;
  resourceLabel: string;
  analysedVersion: number | null;
  currentVersion: number | null;
  result: string | null;
  newerVersionPending: boolean;
  href: string;
};

export type TechnicalCenterSummary = {
  myPending: number;
  awaitingResponse: number;
  awaitingReview: number;
  awaitingDecision: number;
  overdue: number;
  priority: number;
};
