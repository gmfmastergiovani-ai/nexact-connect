export const DECISION_TYPES = [
  "approved",
  "approved_with_comments",
  "rejected",
] as const;
export type DecisionType = (typeof DECISION_TYPES)[number];
export type DecisionStatus = "current" | "superseded";

export const DECISION_LABELS: Record<DecisionType, string> = {
  approved: "APPROVED",
  approved_with_comments: "APPROVED_WITH_COMMENTS",
  rejected: "REJECTED",
};

export function rationaleRequired(type: DecisionType) {
  return type !== "approved";
}

export const TECHNICAL_APPROVAL_DISCLAIMER =
  "A decisao e um registro tecnico no NEXACT Connect e nao uma assinatura digital certificada.";
