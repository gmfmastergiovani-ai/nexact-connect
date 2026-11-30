"use client";
import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, BadgeCheck, RotateCcw } from "lucide-react";
import { Button } from "@/app/components/ui/Button";
import { api } from "@/app/lib/client-api";
import { OpenInNexactCadButton } from "@/app/components/cad/OpenInNexactCadButton";

type Decision = {
  id: string;
  number: string;
  decisionType: "approved" | "approved_with_comments" | "rejected";
  decidedByName: string;
  decidedAt: string;
  rationale: string;
  status: "current" | "superseded";
  supersedesDecisionId: string | null;
  supersededByDecisionId: string | null;
  resourceDisplayName: string;
  versionNumber: number | null;
  currentVersionNumber: number | null;
  selfApproval: boolean;
  version: number;
  capabilities: string[];
};
type ReviewDecisionContext = {
  id: string;
  status: string;
  version: number;
  resourceDisplayName: string;
  originalVersionNumber: number | null;
  currentVersionNumber: number | null;
  requestedBy: string;
  capabilities: string[];
};
const labels = {
  approved: "APPROVED",
  approved_with_comments: "APPROVED_WITH_COMMENTS",
  rejected: "REJECTED",
} as const;

export function TechnicalDecisionsPanel({
  review,
  projectId,
  currentUserId,
  onChanged,
}: {
  review: ReviewDecisionContext;
  projectId: string;
  currentUserId: string;
  onChanged: () => Promise<void>;
}) {
  const [decisions, setDecisions] = useState<Decision[]>([]),
    [mode, setMode] = useState<"issue" | "supersede" | "reopen" | null>(null),
    [error, setError] = useState("");
  const load = async () => {
    const response = await api<{ data: { decisions: Decision[] } }>(
      `/api/v1/technical-reviews/${review.id}/decisions`,
    );
    setDecisions(response.data.decisions);
  };
  useEffect(() => {
    let active = true;
    void api<{ data: { decisions: Decision[] } }>(
      `/api/v1/technical-reviews/${review.id}/decisions`,
    )
      .then((response) => {
        if (active) setDecisions(response.data.decisions);
      })
      .catch(() => {
        if (active) setError("Nao foi possivel carregar as decisoes.");
      });
    return () => {
      active = false;
    };
  }, [review.id]);
  const current =
    decisions.find((decision) => decision.status === "current") ?? null;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      if (mode === "reopen" && current) {
        await api(`/api/v1/technical-decisions/${current.id}/reopen`, {
          method: "POST",
          headers: { "idempotency-key": crypto.randomUUID() },
          body: JSON.stringify({
            reason: form.get("rationale"),
            expectedDecisionVersion: current.version,
            expectedReviewVersion: review.version,
          }),
        });
      } else {
        const body = {
          decisionType: form.get("decisionType"),
          rationale: form.get("rationale"),
          expectedReviewVersion: review.version,
          ...(mode === "supersede" && current
            ? { expectedDecisionVersion: current.version }
            : {}),
        };
        await api(
          mode === "supersede" && current
            ? `/api/v1/technical-decisions/${current.id}/supersede`
            : `/api/v1/technical-reviews/${review.id}/decisions`,
          {
            method: "POST",
            headers: { "idempotency-key": crypto.randomUUID() },
            body: JSON.stringify(body),
          },
        );
      }
      setMode(null);
      await onChanged();
      await load();
    } catch {
      setError(
        "Operacao recusada por autorizacao, estado, pendencia impeditiva ou concorrencia.",
      );
    }
  }
  const canIssue =
    review.status === "completed" &&
    !current &&
    review.capabilities.includes("CREATE_TECHNICAL_DECISION");
  return (
    <section className="technical-decisions" aria-labelledby="decision-title">
      <header>
        <div>
          <span className="eyebrow">Decision nao e assinatura digital</span>
          <h3 id="decision-title">
            <BadgeCheck size={17} /> Decisoes tecnicas
          </h3>
        </div>
        {canIssue ? (
          <Button onClick={() => setMode("issue")}>Emitir decisao</Button>
        ) : null}
      </header>
      <p className="technical-review-note">
        Registro tecnico rastreavel no NEXACT Connect; nao constitui assinatura
        digital certificada.
      </p>
      {review.originalVersionNumber &&
      review.currentVersionNumber &&
      review.currentVersionNumber > review.originalVersionNumber ? (
        <div className="decision-version-warning">
          <AlertTriangle size={16} /> V{review.originalVersionNumber} e a versao
          analisada. Existe V{review.currentVersionNumber} ainda sem decisao.
        </div>
      ) : null}
      {error ? (
        <div className="form-error" role="alert">
          {error}
        </div>
      ) : null}
      <div className="decision-chain">
        {decisions.map((decision) => (
          <article
            key={decision.id}
            className={`decision-card ${decision.status}`}
          >
            <div>
              <strong>
                {decision.number} · {labels[decision.decisionType]}
              </strong>
              <span>
                {decision.status === "current" ? "Vigente" : "Substituida"}
              </span>
            </div>
            <p>
              {decision.resourceDisplayName}
              {decision.versionNumber ? ` · V${decision.versionNumber}` : ""}
            </p>
            <small>
              {decision.decidedByName} ·{" "}
              {new Date(decision.decidedAt).toLocaleString("pt-BR")}
              {decision.selfApproval
                ? " · self-approval permitido por policy"
                : ""}
            </small>
            {decision.rationale ? (
              <blockquote>{decision.rationale}</blockquote>
            ) : null}
            {decision.versionNumber?<OpenInNexactCadButton intent={{action:"open-decision",projectId,decisionId:decision.id}} label={`Abrir V${decision.versionNumber} no NexactCAD`}/>:null}
          </article>
        ))}
        {!decisions.length ? (
          <p className="empty-copy">
            Nenhuma decisao emitida para esta Review.
          </p>
        ) : null}
      </div>
      {current && review.status === "completed" ? (
        <div className="technical-edit-actions">
          {current.capabilities.includes("SUPERSEDE_TECHNICAL_DECISION") ? (
            <Button className="secondary" onClick={() => setMode("supersede")}>
              Substituir decisao
            </Button>
          ) : null}
          {current.capabilities.includes("REOPEN_AFTER_DECISION") ? (
            <Button className="secondary" onClick={() => setMode("reopen")}>
              <RotateCcw size={14} /> Reabrir processo
            </Button>
          ) : null}
        </div>
      ) : null}
      {mode ? (
        <form className="decision-confirmation" onSubmit={submit}>
          <h3>
            {mode === "issue"
              ? "Emitir decisao"
              : mode === "supersede"
                ? "Substituir decisao vigente"
                : "Reabrir processo decidido"}
          </h3>
          <p>
            Voce esta agindo especificamente sobre{" "}
            <strong>
              {review.resourceDisplayName}
              {review.originalVersionNumber
                ? ` · V${review.originalVersionNumber}`
                : ""}
            </strong>
            .
          </p>
          {mode !== "reopen" ? (
            <label className="field">
              Resultado
              <select name="decisionType" defaultValue="approved">
                <option value="approved">APPROVED</option>
                <option value="approved_with_comments">
                  APPROVED_WITH_COMMENTS
                </option>
                <option value="rejected">REJECTED</option>
              </select>
            </label>
          ) : null}
          <label className="field">
            {mode === "reopen"
              ? "Motivo da reabertura"
              : "Justificativa / ressalvas"}
            <textarea
              name="rationale"
              minLength={mode === "reopen" ? 3 : undefined}
              maxLength={8000}
              required={mode === "reopen"}
            />
          </label>
          {review.requestedBy === currentUserId ? (
            <p className="decision-version-warning">
              Self-approval: permitido somente porque sua autoridade atual
              possui capability explicita. O fato sera auditado.
            </p>
          ) : null}
          <div className="technical-edit-actions">
            <Button
              type="button"
              className="secondary"
              onClick={() => setMode(null)}
            >
              Voltar
            </Button>
            <Button type="submit">Confirmar decisao</Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
