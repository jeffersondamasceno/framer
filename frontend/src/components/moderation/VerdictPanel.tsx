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
import type { ModerationSubmission } from '../../types/moderation';

type VisualVerdictChoice = 'approved' | 'changes_requested' | 'rejected';

interface VerdictPanelProps {
  submission: ModerationSubmission;
  onVisualSubmitNotice?: () => void;
}

function VerdictPanel({ submission, onVisualSubmitNotice }: VerdictPanelProps) {
  const [selectedVerdict, setSelectedVerdict] =
    useState<VisualVerdictChoice>('approved');
  const [checkedCriteria, setCheckedCriteria] = useState<string[]>([
    'check-sketch',
    'check-progression',
  ]);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [justification, setJustification] = useState('');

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

  return (
    <section className="bg-framer-surface rounded-4 border border-framer-subtle p-3 p-md-4 mt-4">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div>
          <h4 className="h5 framer-serif fw-bold mb-1 d-flex align-items-center gap-2">
            <ShieldCheck size={20} className="text-framer" />
            Veredito da Moderação
          </h4>
          <p className="small text-secondary mb-0">
            Confira os critérios de autoria humana e registre sua decisão sobre a
            publicação na vitrine.
          </p>
        </div>

        <span className="badge rounded-pill bg-white text-secondary border border-framer-subtle px-3 py-2">
          Pré-visualização visual
        </span>
      </div>

      {submission.status !== 'pending' && submission.verdictSummary && (
        <div
          className={`p-3 rounded-3 border mb-3 small ${
            submission.status === 'approved'
              ? 'bg-success-subtle border-success-subtle text-success-emphasis'
              : 'bg-danger-subtle border-danger-subtle text-danger-emphasis'
          }`}
        >
          <div className="fw-bold mb-1">
            Veredito registrado anteriormente ({submission.reviewedAt})
          </div>
          <p className="mb-0">{submission.verdictSummary}</p>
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
            onClick={() => setSelectedVerdict('approved')}
            className={`framer-verdict-option is-approve w-100 p-3 h-100 ${
              selectedVerdict === 'approved' ? 'is-active' : ''
            }`}
          >
            <div className="d-flex align-items-center gap-2 mb-1 text-success fw-bold small">
              <CheckCircle2 size={17} />
              <span>Aprovar Obra</span>
            </div>
            <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
              Comprovação válida. Obra liberada com selo de autoria humana.
            </p>
          </button>
        </div>

        <div className="col-md-4">
          <button
            type="button"
            onClick={() => setSelectedVerdict('changes_requested')}
            className={`framer-verdict-option is-changes w-100 p-3 h-100 ${
              selectedVerdict === 'changes_requested' ? 'is-active' : ''
            }`}
          >
            <div className="d-flex align-items-center gap-2 mb-1 text-warning-emphasis fw-bold small">
              <AlertTriangle size={17} />
              <span>Solicitar Mais Provas</span>
            </div>
            <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
              Pedir ao artista novas fotos, camadas ou timelapse complementar.
            </p>
          </button>
        </div>

        <div className="col-md-4">
          <button
            type="button"
            onClick={() => setSelectedVerdict('rejected')}
            className={`framer-verdict-option is-reject w-100 p-3 h-100 ${
              selectedVerdict === 'rejected' ? 'is-active' : ''
            }`}
          >
            <div className="d-flex align-items-center gap-2 mb-1 text-danger fw-bold small">
              <XCircle size={17} />
              <span>Rejeitar Obra</span>
            </div>
            <p className="small text-secondary mb-0" style={{ fontSize: '0.78rem' }}>
              Etapas inconsistentes ou fortes indícios de geração por IA.
            </p>
          </button>
        </div>
      </div>

      {selectedVerdict !== 'approved' && (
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
          htmlFor="moderator-verdict-note"
          className="form-label small fw-semibold text-dark"
        >
          Parecer do Moderador (será exibido ao artista)
        </label>
        <textarea
          id="moderator-verdict-note"
          className="form-control bg-white"
          rows={3}
          value={justification}
          onChange={(e) => setJustification(e.target.value)}
          placeholder={
            selectedVerdict === 'approved'
              ? 'Ex: Etapas consistentes entre o esboço inicial, camadas intermediárias e obra final. Autoria confirmada.'
              : 'Descreva claramente quais etapas faltaram ou por que a obra não atendeu aos critérios de comprovação...'
          }
        />
      </div>

      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top border-framer-subtle">
        <small className="text-secondary">
          A integração de envio e notificação ao artista será conectada na próxima
          etapa.
        </small>

        <button
          type="button"
          onClick={onVisualSubmitNotice}
          className={`btn rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2 ${
            selectedVerdict === 'approved'
              ? 'btn-success'
              : selectedVerdict === 'rejected'
                ? 'btn-danger'
                : 'btn-framer'
          }`}
        >
          <Send size={15} />
          <span>
            {selectedVerdict === 'approved'
              ? 'Confirmar Aprovação'
              : selectedVerdict === 'rejected'
                ? 'Confirmar Rejeição'
                : 'Solicitar Complemento'}
          </span>
        </button>
      </div>
    </section>
  );
}

export default VerdictPanel;
