import { useState } from 'react';
import type { FormEvent } from 'react';
import { Flag, X } from 'lucide-react';

import {
  OTHER_DETAILS_MIN_LENGTH,
  OTHER_REASON_ID,
  REPORT_DETAILS_MAX_LENGTH,
  REPORT_REASONS,
} from '../../data/reportReasons';
import { createReport } from '../../services/report.service';
import type { ReportSubject } from '../../types/report';

interface ReportModalProps {
  subject: ReportSubject | null;
  onClose: () => void;
  onSubmitted: (message: string) => void;
}

function ReportModal({ subject, onClose, onSubmitted }: ReportModalProps) {
  if (!subject) return null;
  return (
    <ReportModalContent
      key={`${subject.type}-${subject.id}`}
      subject={subject}
      onClose={onClose}
      onSubmitted={onSubmitted}
    />
  );
}

function ReportModalContent({
  subject,
  onClose,
  onSubmitted,
}: ReportModalProps & { subject: ReportSubject }) {
  const [reason, setReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reasons = REPORT_REASONS[subject.type];
  const isOther = reason === OTHER_REASON_ID;
  const trimmedDetails = details.trim();
  const canSubmit =
    Boolean(reason) &&
    (!isOther || trimmedDetails.length >= OTHER_DETAILS_MIN_LENGTH) &&
    !isSubmitting;

  const title = subject.type === 'artwork' ? 'Denunciar obra' : 'Denunciar usuário';

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!reason || !canSubmit) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const { message } = await createReport({
        targetType: subject.type,
        targetId: subject.id,
        reason,
        details: isOther ? trimmedDetails : undefined,
      });
      onSubmitted(message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível enviar a denúncia.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="framer-backdrop d-flex align-items-center justify-content-center p-3"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-4 shadow-lg border border-framer-subtle w-100 overflow-hidden d-flex flex-column"
        style={{ maxWidth: '520px', maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-bottom border-framer-subtle d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2 text-danger fw-semibold">
            <Flag size={18} />
            <span id="report-modal-title">{title}</span>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="btn btn-sm btn-light rounded-circle p-2"
            aria-label="Fechar denúncia"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 overflow-auto">
          <div className="d-flex align-items-center gap-3 p-3 rounded-3 bg-framer-surface border border-framer-subtle mb-3">
            <img
              src={subject.type === 'artwork' ? subject.imageUrl : subject.avatarUrl}
              alt=""
              className={`object-fit-cover flex-shrink-0 ${
                subject.type === 'artwork' ? 'rounded-2' : 'rounded-circle'
              }`}
              style={{ width: '48px', height: '48px' }}
            />
            <div className="min-w-0">
              <div className="fw-bold text-truncate">
                {subject.type === 'artwork' ? subject.title : subject.name}
              </div>
              <small className="text-secondary d-block text-truncate">
                {subject.type === 'artwork' ? subject.subtitle : subject.handle}
              </small>
            </div>
          </div>

          <fieldset>
            <legend className="small fw-semibold mb-2">
              Qual o motivo da denúncia?
            </legend>
            <div className="d-flex flex-column gap-2">
              {reasons.map((option) => {
                const isSelected = reason === option.id;
                return (
                  <label
                    key={option.id}
                    className={`framer-report-option d-flex gap-2 align-items-start p-2 px-3 ${
                      isSelected ? 'is-active' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={option.id}
                      checked={isSelected}
                      onChange={() => {
                        setReason(option.id);
                        setError(null);
                      }}
                      className="form-check-input mt-1 flex-shrink-0"
                    />
                    <span>
                      <span className="d-block small fw-semibold">{option.label}</span>
                      <span className="d-block text-secondary" style={{ fontSize: '0.76rem' }}>
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {isOther && (
            <div className="mt-3">
              <label htmlFor="report-details" className="form-label small fw-semibold">
                Descreva o motivo
              </label>
              <textarea
                id="report-details"
                className="form-control"
                rows={4}
                maxLength={REPORT_DETAILS_MAX_LENGTH}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Explique o que aconteceu para que a moderação possa analisar."
                required
                autoFocus
              />
              <div className="d-flex justify-content-between mt-1">
                <small className="text-secondary">
                  Mínimo de {OTHER_DETAILS_MIN_LENGTH} caracteres.
                </small>
                <small className="text-secondary">
                  {details.length}/{REPORT_DETAILS_MAX_LENGTH}
                </small>
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert-danger py-2 small mt-3 mb-0" role="alert">
              {error}
            </div>
          )}

          <p className="text-secondary mt-3 mb-0" style={{ fontSize: '0.76rem' }}>
            Sua denúncia é anônima para o denunciado e será analisada pela equipe de
            moderação da Framer.
          </p>
        </div>

        <div className="px-4 py-3 bg-framer-surface border-top border-framer-subtle d-flex justify-content-end gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="btn btn-sm btn-framer-outline rounded-pill px-4 fw-semibold"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="btn btn-sm btn-danger rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2"
          >
            <Flag size={15} />
            <span>{isSubmitting ? 'Enviando...' : 'Enviar denúncia'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default ReportModal;
