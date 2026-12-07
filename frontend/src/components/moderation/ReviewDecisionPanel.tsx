import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  REJECTION_QUICK_REASONS,
  VERIFICATION_CHECKLIST_ITEMS,
} from '../../data/mockModeration';
import type {
  ModerationDecision,
  ModerationSubmission,
} from '../../types/moderation';
import type { ReviewSubmissionPayload } from '../../services/moderation.service';

interface ReviewDecisionPanelProps {
  submission: ModerationSubmission;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmitReview: (payload: ReviewSubmissionPayload) => Promise<void>;
}

function getInitialDecision(
  status: ModerationSubmission['status']
): ModerationDecision {
  if (
    status === 'approved' ||
    status === 'changes_requested' ||
    status === 'rejected'
  ) {
    return status;
  }
  return 'approved';
}

function ReviewDecisionPanel({
  submission,
  isSubmitting,
  errorMessage,
  onSubmitReview,
}: ReviewDecisionPanelProps) {
  const [selectedDecision, setSelectedDecision] = useState<ModerationDecision>(
    () => getInitialDecision(submission.status)
  );
  const [checkedCriteria, setCheckedCriteria] = useState<string[]>(() =>
    submission.moderationChecklist && submission.moderationChecklist.length > 0
      ? submission.moderationChecklist
      : []
  );
  const [selectedReasons, setSelectedReasons] = useState<string[]>(() =>
    submission.moderationReasons ?? []
  );
  const [justification, setJustification] = useState(
    () => submission.moderationNote ?? ''
  );

  const toggleCriteria = (id: string) => {
    setCheckedCriteria((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleReason = (reason: string) => {
    setSelectedReasons((prev) =>
      prev.includes(reason)
        ? prev.filter((item) => item !== reason)
        : [...prev, reason]
    );
  };

  const handleSubmit = async () => {
    await onSubmitReview({
      decision: selectedDecision,
      note: justification.trim(),
      reasons: selectedDecision === 'approved' ? [] : selectedReasons,
      checklist: checkedCriteria,
    });
  };

  return (
    <section className="bg-framer-surface rounded-4 border border-framer-subtle p-3 p-md-4 mt-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h4 className="h5 framer-serif fw-bold mb-1 d-flex align-items-center gap-2">
            <ShieldCheck size={20} className="text-framer" />
            Parecer da Moderação
          </h4>
          <p className="small text-secondary mb-0">
            Confira os critérios de autoria humana e defina se esta obra receberá
            o selo de provável autoria humana (não feita por IA).
          </p>
        </div>

        <span className="badge rounded-pill bg-white text-dark border border-framer-subtle px-3 py-2">
          {submission.status === 'approved'
            ? 'Selo concedido'
            : submission.status === 'rejected'
              ? 'Sem selo (rejeitado)'
              : submission.status === 'changes_requested'
                ? 'Aguardando novas provas'
                : 'Análise pendente'}
        </span>
      </div>

      {errorMessage && (
        <div className="alert alert-danger py-2 small mb-3" role="alert">
          {errorMessage}
        </div>
      )}

      {submission.status !== 'pending' && submission.reviewedAt && (
        <div
          className={`p-3 rounded-3 border mb-3 small ${
            submission.status === 'approved'
              ? 'bg-success-subtle border-success-subtle text-success-emphasis'
              : submission.status === 'changes_requested'
                ? 'bg-warning-subtle border-warning-subtle text-warning-emphasis'
                : 'bg-danger-subtle border-danger-subtle text-danger-emphasis'
          }`}
        >
          <div className="fw-bold mb-1">
            Parecer registrado anteriormente ({submission.reviewedAt}
            {submission.reviewedByName
              ? ` • por ${submission.reviewedByName}`
              : ''}
            )
          </div>
          {submission.moderationNote ? (
            <p className="mb-0">{submission.moderationNote}</p>
          ) : (
            <p className="mb-0">Sem observações adicionais registradas.</p>
          )}
        </div>
      )}

      <div className="bg-white rounded-3 border border-framer-subtle p-3 mb-3">
        <div className="small fw-bold text-dark mb-2 d-flex align-items-center gap-1">
          <ClipboardCheck size={15} className="text-framer" />
          Checklist Visual de Autenticidade
        </div>

        <div className="row g-2">
          {VERIFICATION_CHECKLIST_ITEMS.map((item) => {
            const isChecked = checkedCriteria.includes(item.id);
            return (
              <div key={item.id} className="col-md-6">
                <label className="form-check d-flex align-items-start gap-2 small mb-0 cursor-pointer">
                  <input
                    type="checkbox"
                    className="form-check-input framer-check mt-1 flex-shrink-0"
                    checked={isChecked}
                    onChange={() => toggleCriteria(item.id)}
                    disabled={isSubmitting}
                  />
                  <span className="form-check-label text-dark">{item.label}</span>
                </label>
              </div>
            );
          })}
        </div>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-md-4">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setSelectedDecision('approved')}
            className={`framer-review-option is-approve w-100 p-3 h-100 ${
              selectedDecision === 'approved' ? 'is-active' : ''
            }`}
          >
            <div className="d-flex align-items-center gap-2 mb-1 text-success fw-bold small">
              <CheckCircle2 size={17} />
              <span>Conceder Selo Anti-IA</span>
            </div>
            <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
              Comprovação consistente. A obra exibe o selo indicando que muito
              provavelmente não é feita por IA.
            </p>
          </button>
        </div>

        <div className="col-md-4">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setSelectedDecision('changes_requested')}
            className={`framer-review-option is-changes w-100 p-3 h-100 ${
              selectedDecision === 'changes_requested' ? 'is-active' : ''
            }`}
          >
            <div className="d-flex align-items-center gap-2 mb-1 text-warning-emphasis fw-bold small">
              <AlertTriangle size={17} />
              <span>Solicitar Mais Provas</span>
            </div>
            <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
              Pedir novas etapas ao artista. A obra segue visível na vitrine
              sem o selo até nova análise.
            </p>
          </button>
        </div>

        <div className="col-md-4">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setSelectedDecision('rejected')}
            className={`framer-review-option is-reject w-100 p-3 h-100 ${
              selectedDecision === 'rejected' ? 'is-active' : ''
            }`}
          >
            <div className="d-flex align-items-center gap-2 mb-1 text-danger fw-bold small">
              <XCircle size={17} />
              <span>Rejeitar Selo</span>
            </div>
            <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
              Provas insuficientes ou indícios de IA. A obra permanece visível,
              mas sem o selo de autoria humana.
            </p>
          </button>
        </div>
      </div>

      {selectedDecision !== 'approved' && (
        <div className="mb-3">
          <label className="form-label small fw-semibold text-dark mb-2">
            Motivos rápidos (opcional):
          </label>
          <div className="d-flex flex-wrap gap-2">
            {REJECTION_QUICK_REASONS.map((reason) => {
              const active = selectedReasons.includes(reason);
              return (
                <button
                  key={reason}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => toggleReason(reason)}
                  className={`btn btn-sm rounded-pill px-3 ${
                    active ? 'btn-dark' : 'btn-framer-outline'
                  }`}
                  style={{ fontSize: '0.76rem' }}
                >
                  {reason}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mb-3">
        <label
          htmlFor="moderator-review-note"
          className="form-label small fw-semibold text-dark"
        >
          Observações do Parecer (visível ao artista)
        </label>
        <textarea
          id="moderator-review-note"
          className="form-control bg-white"
          rows={3}
          disabled={isSubmitting}
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
          placeholder={
            selectedDecision === 'approved'
              ? 'Ex: Etapas consistentes entre o esboço inicial, camadas intermediárias e obra final. Selo Anti-IA concedido.'
              : 'Descreva quais etapas faltaram ou por que o selo não foi concedido...'
          }
        />
      </div>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-framer-subtle">
        <small className="text-secondary">
          Rejeitar não oculta a obra da vitrine — ela apenas não recebe o selo
          Anti-IA.
        </small>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={handleSubmit}
          className={`btn rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2 ${
            selectedDecision === 'approved'
              ? 'btn-success'
              : selectedDecision === 'rejected'
                ? 'btn-danger'
                : 'btn-framer'
          }`}
        >
          <Send size={15} />
          <span>
            {isSubmitting
              ? 'Salvando parecer...'
              : selectedDecision === 'approved'
                ? 'Conceder Selo Anti-IA'
                : selectedDecision === 'rejected'
                  ? 'Registrar Rejeição do Selo'
                  : 'Solicitar Novas Provas'}
          </span>
        </button>
      </div>
    </section>
  );
}

export default ReviewDecisionPanel;
