import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Image as ImageIcon,
  Send,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import { getReportReasonLabel, OTHER_REASON_ID } from '../../data/reportReasons';
import type { ResolveReportPayload } from '../../services/report.service';
import type { ModerationReport, ReportDecision } from '../../types/report';
import { getModerationStatusMeta } from '../../utils/moderationStatus';
import { getReportStatusMeta } from '../../utils/reportStatus';

interface ReportInspectorProps {
  report: ModerationReport | null;
  isLoading: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  onResolve: (payload: ResolveReportPayload) => Promise<void>;
  onOpenArtworkReview: (artworkId: string) => void;
  onOpenProfile?: (userId: string) => void;
}

const ROLE_LABELS = {
  comprador: 'Comprador',
  artista: 'Artista',
  moderador: 'Moderador',
  administrador: 'Administrador',
} as const;

function ReportInspector({
  report,
  isLoading,
  isSubmitting,
  errorMessage,
  onResolve,
  onOpenArtworkReview,
  onOpenProfile,
}: ReportInspectorProps) {
  if (!report) {
    return (
      <section className="bg-white rounded-4 border border-framer-subtle p-5 shadow-sm text-center">
        {isLoading ? (
          <div className="spinner-border spinner-border-sm text-framer" role="status" />
        ) : (
          <>
            <ShieldCheck size={32} className="text-framer mb-2" />
            <p className="fw-semibold mb-1">Nenhuma denúncia selecionada</p>
            <small className="text-secondary">
              Escolha uma denúncia na lista para ver os detalhes e registrar sua decisão.
            </small>
          </>
        )}
      </section>
    );
  }

  return (
    <ReportInspectorContent
      key={report.id}
      report={report}
      isSubmitting={isSubmitting}
      errorMessage={errorMessage}
      onResolve={onResolve}
      onOpenArtworkReview={onOpenArtworkReview}
      onOpenProfile={onOpenProfile}
    />
  );
}

function ReportInspectorContent({
  report,
  isSubmitting,
  errorMessage,
  onResolve,
  onOpenArtworkReview,
  onOpenProfile,
}: Omit<ReportInspectorProps, 'report' | 'isLoading'> & { report: ModerationReport }) {
  const [decision, setDecision] = useState<ReportDecision | null>(
    report.status === 'pending' ? null : report.status
  );
  const [note, setNote] = useState(report.resolutionNote ?? '');
  const [applyToTarget, setApplyToTarget] = useState(false);

  const statusMeta = getReportStatusMeta(report.status);
  const StatusIcon = statusMeta.icon;
  const target = report.target;
  const isArtwork = report.targetType === 'artwork';
  const otherPendingOnTarget =
    report.pendingReportsOnTarget - (report.status === 'pending' ? 1 : 0);

  const handleSubmit = async () => {
    if (!decision) return;
    await onResolve({
      status: decision,
      note: note.trim(),
      applyToTarget: applyToTarget && otherPendingOnTarget > 0,
    });
  };

  return (
    <section className="bg-white rounded-4 border border-framer-subtle p-3 p-md-4 shadow-sm">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle px-3 py-2 d-inline-flex align-items-center gap-1">
            {isArtwork ? <ImageIcon size={13} /> : <User size={13} />}
            {isArtwork ? 'Denúncia de obra' : 'Denúncia de usuário'}
          </span>
          <span
            className={`badge rounded-pill px-3 py-2 d-inline-flex align-items-center gap-1 ${statusMeta.badgeClass}`}
          >
            <StatusIcon size={13} />
            {statusMeta.label}
          </span>
        </div>
        <small className="text-secondary">Recebida em {report.createdAt}</small>
      </div>

      <div className="p-3 rounded-3 border border-framer-subtle bg-framer-surface mb-3">
        {!target ? (
          <p className="small text-secondary mb-0">
            O alvo desta denúncia não existe mais na plataforma.
          </p>
        ) : target.kind === 'artwork' ? (
          <div className="d-flex flex-column flex-sm-row gap-3">
            <img
              src={target.imageUrl}
              alt={target.title}
              className="rounded-3 object-fit-cover border border-framer-subtle flex-shrink-0"
              style={{ width: '120px', height: '120px' }}
            />
            <div className="min-w-0 flex-grow-1">
              <h3 className="h5 framer-serif fw-bold mb-1">{target.title}</h3>
              <div className="d-flex align-items-center gap-2 small text-secondary mb-2">
                <img
                  src={target.artistAvatar}
                  alt=""
                  className="rounded-circle object-fit-cover"
                  style={{ width: '20px', height: '20px' }}
                />
                {target.artistName} ({target.artistHandle}) &bull; {target.category}
              </div>
              {(() => {
                const sealMeta = getModerationStatusMeta(target.moderationStatus);
                const SealIcon = sealMeta.icon;
                return (
                  <span
                    className={`badge rounded-pill d-inline-flex align-items-center gap-1 mb-3 ${sealMeta.badgeClass}`}
                    style={{ fontSize: '0.7rem' }}
                  >
                    <SealIcon size={11} />
                    Verificação de autoria: {sealMeta.label}
                  </span>
                );
              })()}
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onOpenArtworkReview(target.id)}
                  className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                >
                  <ShieldCheck size={14} />
                  Abrir na verificação de autoria
                </button>
                {onOpenProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenProfile(target.artistId)}
                    className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                  >
                    <ExternalLink size={14} />
                    Perfil do artista
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="d-flex align-items-center gap-3">
            <img
              src={target.avatarUrl}
              alt={target.name}
              className="rounded-circle object-fit-cover border border-framer-subtle flex-shrink-0"
              style={{ width: '72px', height: '72px' }}
            />
            <div className="min-w-0 flex-grow-1">
              <h3 className="h5 framer-serif fw-bold mb-0">{target.name}</h3>
              <small className="text-secondary d-block mb-2">
                {target.handle} &bull; {ROLE_LABELS[target.role]}
              </small>
              {onOpenProfile && (
                <button
                  type="button"
                  onClick={() => onOpenProfile(target.id)}
                  className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                >
                  <ExternalLink size={14} />
                  Ver perfil
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="p-3 rounded-3 border border-danger-subtle bg-danger-subtle bg-opacity-25 mb-3">
        <div className="small fw-bold text-danger-emphasis d-flex align-items-center gap-1 mb-1">
          <Flag size={14} />
          {getReportReasonLabel(report.targetType, report.reason)}
        </div>
        {report.details ? (
          <p className="small mb-0 text-dark" style={{ whiteSpace: 'pre-wrap' }}>
            {report.details}
          </p>
        ) : (
          report.reason !== OTHER_REASON_ID && (
            <p className="small text-secondary mb-0">Sem descrição adicional.</p>
          )
        )}
        <div className="d-flex align-items-center gap-2 mt-2 pt-2 border-top border-danger-subtle small text-secondary">
          <img
            src={report.reporter.avatarUrl}
            alt=""
            className="rounded-circle object-fit-cover"
            style={{ width: '20px', height: '20px' }}
          />
          <span>
            Denunciado por{' '}
            {onOpenProfile ? (
              <button
                type="button"
                className="framer-artist-link fw-semibold text-dark"
                onClick={() => onOpenProfile(report.reporter.id)}
              >
                {report.reporter.name}
              </button>
            ) : (
              <strong className="text-dark">{report.reporter.name}</strong>
            )}{' '}
            ({report.reporter.handle}) &bull; {report.createdRelative}
          </span>
        </div>
      </div>

      {report.status === 'pending' && otherPendingOnTarget > 0 && (
        <div className="alert alert-warning py-2 small mb-3">
          Há mais <strong>{otherPendingOnTarget}</strong>{' '}
          {otherPendingOnTarget === 1 ? 'denúncia pendente' : 'denúncias pendentes'} sobre{' '}
          {isArtwork ? 'esta obra' : 'este usuário'}.
        </div>
      )}

      <div className="bg-framer-surface rounded-4 border border-framer-subtle p-3 p-md-4">
        <h4 className="h6 fw-bold mb-1 d-flex align-items-center gap-2">
          <ShieldCheck size={18} className="text-framer" />
          Decisão da moderação
        </h4>

        {report.status !== 'pending' && report.resolvedAt && (
          <p className="small text-secondary mb-3">
            Decidida em {report.resolvedAt}
            {report.resolvedByName ? ` por ${report.resolvedByName}` : ''}. Você pode
            revisar a decisão abaixo.
          </p>
        )}

        {errorMessage && (
          <div className="alert alert-danger py-2 small mb-3" role="alert">
            {errorMessage}
          </div>
        )}

        <div className="row g-2 my-2">
          <div className="col-sm-6">
            <button
              type="button"
              onClick={() => setDecision('resolved')}
              aria-pressed={decision === 'resolved'}
              className={`framer-review-option is-reject w-100 p-3 h-100 ${
                decision === 'resolved' ? 'is-active' : ''
              }`}
            >
              <div className="fw-bold small d-flex align-items-center gap-1 text-danger">
                <CheckCircle2 size={15} />
                Procedente
              </div>
              <small className="text-secondary d-block" style={{ fontSize: '0.74rem' }}>
                A denúncia tem fundamento e providências foram tomadas.
              </small>
            </button>
          </div>
          <div className="col-sm-6">
            <button
              type="button"
              onClick={() => setDecision('dismissed')}
              aria-pressed={decision === 'dismissed'}
              className={`framer-review-option is-approve w-100 p-3 h-100 ${
                decision === 'dismissed' ? 'is-active' : ''
              }`}
            >
              <div className="fw-bold small d-flex align-items-center gap-1 text-success">
                <XCircle size={15} />
                Improcedente
              </div>
              <small className="text-secondary d-block" style={{ fontSize: '0.74rem' }}>
                Nenhuma violação encontrada; a denúncia é arquivada.
              </small>
            </button>
          </div>
        </div>

        <label htmlFor="report-resolution-note" className="form-label small fw-semibold mt-2">
          Observação interna (opcional)
        </label>
        <textarea
          id="report-resolution-note"
          className="form-control mb-3"
          rows={3}
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Registre o que foi verificado e quais providências foram tomadas."
        />

        {otherPendingOnTarget > 0 && (
          <div className="form-check mb-3">
            <input
              id="report-apply-to-target"
              type="checkbox"
              className="form-check-input framer-check"
              checked={applyToTarget}
              onChange={(e) => setApplyToTarget(e.target.checked)}
            />
            <label htmlFor="report-apply-to-target" className="form-check-label small">
              Aplicar a mesma decisão{' '}
              {otherPendingOnTarget === 1
                ? 'à outra denúncia pendente'
                : `às outras ${otherPendingOnTarget} denúncias pendentes`}{' '}
              sobre {isArtwork ? 'esta obra' : 'este usuário'}
            </label>
          </div>
        )}

        <div className="d-flex justify-content-end">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!decision || isSubmitting}
            className="btn btn-framer rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2"
          >
            <Send size={15} />
            {isSubmitting ? 'Registrando...' : 'Registrar decisão'}
          </button>
        </div>
      </div>
    </section>
  );
}

export default ReportInspector;
