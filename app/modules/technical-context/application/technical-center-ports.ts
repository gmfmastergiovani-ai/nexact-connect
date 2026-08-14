import type {
  TechnicalCenterItem,
  TechnicalCenterQuery,
  TechnicalCenterSummary,
} from "../domain/technical-center";

export type TechnicalCenterResult = {
  summary: TechnicalCenterSummary;
  items: TechnicalCenterItem[];
  recentReviews: TechnicalCenterItem[];
  recentDecisions: TechnicalCenterItem[];
  nextCursor: string | null;
  scope: { type: string; workspaceId: string | null; projectId: string | null };
  partial: { recentReviews: boolean; recentDecisions: boolean };
  performance: { totalMs: number; authorizationMs: number; aggregationMs: number };
};

export interface TechnicalCenterRepository {
  get(userId: string, query: TechnicalCenterQuery): Promise<TechnicalCenterResult>;
}
