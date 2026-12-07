import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Play,
  Sparkles,
} from 'lucide-react';
import type { ModerationSubmission } from '../../types/moderation';
import type { ReviewSubmissionPayload } from '../../services/moderation.service';
import { getModerationStatusMeta } from '../../utils/moderationStatus';
import ReviewDecisionPanel from './ReviewDecisionPanel';

interface InspectedMedia {
  url: string;
  title: string;
  subtitle?: string;
  isVideo?: boolean;
}

interface SubmissionInspectorProps {
  submission: ModerationSubmission | null;
  isLoading?: boolean;
  isSubmittingReview: boolean;
  reviewError: string | null;
  onInspectMedia: (media: InspectedMedia) => void;
  onSubmitReview: (payload: ReviewSubmissionPayload) => Promise<void>;
}

function getStepTypeBadge(type: 'sketch' | 'wip' | 'video') {
  switch (type) {
    case 'sketch':
      return { label: 'Esboço (Sketch)', icon: FileText };
    case 'video':
      return { label: 'Vídeo / Timelapse', icon: Film };
    case 'wip':
    default:
      return { label: 'Em andamento (WIP)', icon: ImageIcon };
  }
}

function isVideoFileUrl(url: string): boolean {
  return /\.(mp4|webm|mov|quicktime)(\?.*)?$/i.test(url);
}

function SubmissionInspector({
  submission,
  isLoading = false,
  isSubmittingReview,
  reviewError,
  onInspectMedia,
  onSubmitReview,
}: SubmissionInspectorProps) {
  if (isLoading && !submission) {
    return (
      <section className="bg-white rounded-4 border border-framer-subtle p-5 text-center shadow-sm h-100 d-flex flex-column align-items-center justify-content-center">
        <div className="spinner-border text-framer mb-3" role="status" />
        <p className="small text-secondary mb-0">
          Carregando detalhes da submissão...
        </p>
      </section>
    );
  }

  if (!submission) {
    return (
      <section className="bg-white rounded-4 border border-framer-subtle p-5 text-center shadow-sm h-100 d-flex flex-column align-items-center justify-content-center">
        <Layers size={36} className="text-framer mb-3" />
        <h3 className="h5 framer-serif fw-bold mb-1">
          Nenhuma obra selecionada
        </h3>
        <p className="small text-secondary mb-0" style={{ maxWidth: '380px' }}>
          Escolha uma submissão na lista ao lado para inspecionar a obra final,
          conferir as etapas do processo criativo e registrar o parecer da
          moderação.
        </p>
      </section>
    );
  }

  const statusMeta = getModerationStatusMeta(submission.status);
  const StatusIcon = statusMeta.icon;

  return (
    <section className="bg-white rounded-4 border border-framer-subtle p-3 p-md-4 shadow-sm">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 pb-3 mb-4 border-bottom border-framer-subtle">
        <div>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <span
              className={`badge rounded-pill px-3 py-2 d-inline-flex align-items-center gap-1 ${statusMeta.badgeClass}`}
            >
              <StatusIcon size={13} />
              {statusMeta.label}
            </span>
            <span className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle px-3 py-2">
              {submission.category}
            </span>
            <span className="small text-secondary d-inline-flex align-items-center gap-1">
              <Calendar size={13} />
              Enviada em {submission.submittedAt}
            </span>
          </div>

          <h2 className="h3 framer-serif fw-bold mb-2">{submission.title}</h2>

          <div className="d-flex align-items-center gap-2">
            <img
              src={submission.artistAvatar}
              alt={submission.artistName}
              className="rounded-circle object-fit-cover border border-framer-subtle"
              style={{ width: '30px', height: '30px' }}
            />
            <span className="small text-secondary">
              Enviada por{' '}
              <strong className="text-dark">{submission.artistName}</strong> (
              {submission.artistHandle})
            </span>
          </div>
        </div>

        <div className="bg-framer-surface rounded-3 border border-framer-subtle px-3 py-2 text-md-end">
          <small className="text-secondary d-block" style={{ fontSize: '0.72rem' }}>
            Valor declarado
          </small>
          <span className="fs-5 fw-bold text-dark">
            R$ {submission.price.toFixed(2).replace('.', ',')}
          </span>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-md-6">
          <div className="position-relative rounded-4 overflow-hidden border border-framer-subtle bg-framer-surface">
            <img
              src={submission.imageUrl}
              alt={submission.title}
              className="w-100 object-fit-cover"
              style={{ height: '300px' }}
            />
            <button
              type="button"
              onClick={() =>
                onInspectMedia({
                  url: submission.imageUrl,
                  title: submission.title,
                  subtitle: `Obra final enviada por ${submission.artistName}`,
                })
              }
              className="btn btn-sm bg-white bg-opacity-95 border border-framer-subtle rounded-pill px-3 py-1 shadow-sm position-absolute bottom-0 end-0 m-3 d-inline-flex align-items-center gap-1 fw-semibold text-dark"
            >
              <Maximize2 size={13} className="text-framer" />
              <span>Ampliar Obra Final</span>
            </button>
          </div>
        </div>

        <div className="col-md-6 d-flex flex-column justify-content-between">
          <div>
            <span className="small text-uppercase fw-bold text-framer d-inline-flex align-items-center gap-1 mb-2">
              <Sparkles size={13} />
              Ficha da Obra Submetida
            </span>
            <p className="small text-secondary lh-base mb-3">
              {submission.description}
            </p>
          </div>

          <div className="bg-framer-surface rounded-3 border border-framer-subtle p-3 small d-flex flex-column gap-2">
            <div className="d-flex justify-content-between gap-2">
              <span className="text-secondary">Técnica:</span>
              <span className="fw-semibold text-dark text-end">
                {submission.technique}
              </span>
            </div>
            <div className="d-flex justify-content-between gap-2">
              <span className="text-secondary">Dimensões:</span>
              <span className="fw-semibold text-dark text-end">
                {submission.dimensions}
              </span>
            </div>
            <div className="d-flex justify-content-between gap-2">
              <span className="text-secondary">Provas anexadas:</span>
              <span className="fw-semibold text-framer text-end">
                {submission.creativeProcess.length}{' '}
                {submission.creativeProcess.length === 1
                  ? 'etapa documentada'
                  : 'etapas documentadas'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-3 border-top border-framer-subtle">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h3 className="h5 framer-serif fw-bold mb-1 d-flex align-items-center gap-2">
              <Layers size={18} className="text-framer" />
              Etapas do Processo Artístico (Anti-IA)
            </h3>
            <p className="small text-secondary mb-0">
              Compare cada registro com a obra final para validar a autoria manual.
            </p>
          </div>

          <span className="badge rounded-pill bg-framer text-white px-3 py-2">
            {submission.creativeProcess.length}{' '}
            {submission.creativeProcess.length === 1
              ? 'etapa enviada'
              : 'etapas enviadas'}
          </span>
        </div>

        {submission.creativeProcess.length === 0 ? (
          <div className="p-4 rounded-3 bg-framer-surface border border-framer-subtle text-center">
            <AlertCircle size={24} className="text-warning-emphasis mb-2" />
            <p className="small fw-semibold text-dark mb-1">
              O artista não anexou etapas do processo criativo nesta obra.
            </p>
            <small className="text-secondary">
              Sem comprovação do processo, você pode solicitar novas provas ou
              rejeitar a concessão do selo Anti-IA.
            </small>
          </div>
        ) : (
          <div className="framer-step-timeline row g-3">
            {submission.creativeProcess.map((step, index) => {
              const typeMeta = getStepTypeBadge(step.type);
              const TypeIcon = typeMeta.icon;
              const isRealVideo =
                step.type === 'video' && isVideoFileUrl(step.mediaUrl);

              return (
                <div key={step.id} className="col-md-6">
                  <article className="framer-step-card p-3 h-100 d-flex flex-column">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="badge rounded-pill bg-framer text-white">
                        Etapa {index + 1}
                      </span>

                      <span className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle d-inline-flex align-items-center gap-1">
                        <TypeIcon size={12} className="text-framer" />
                        {typeMeta.label}
                      </span>
                    </div>

                    <h4 className="h6 fw-bold mb-1 text-dark">{step.title}</h4>
                    <small className="text-secondary d-block mb-2">
                      Registro em {step.timestamp}
                    </small>
                    <p className="small text-secondary mb-3 flex-grow-1">
                      {step.description}
                    </p>

                    {isRealVideo ? (
                      <div className="framer-video-frame border border-framer-subtle bg-dark">
                        <video
                          src={step.mediaUrl}
                          controls
                          preload="metadata"
                          className="w-100"
                          style={{ height: '175px', objectFit: 'cover' }}
                        />
                      </div>
                    ) : step.type === 'video' ? (
                      <div className="framer-video-frame border border-framer-subtle">
                        <img
                          src={step.mediaUrl}
                          alt={step.title}
                          className="w-100 object-fit-cover"
                          style={{ height: '175px' }}
                        />
                        <div className="framer-video-overlay">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectMedia({
                                url: step.mediaUrl,
                                title: `Etapa ${index + 1}: ${step.title}`,
                                subtitle:
                                  'Pré-visualização do vídeo / timelapse enviado pelo artista',
                                isVideo: false,
                              })
                            }
                            className="btn btn-light rounded-pill px-3 py-2 shadow d-inline-flex align-items-center gap-2 fw-semibold small"
                          >
                            <Play size={15} className="text-framer" />
                            <span>Visualizar Timelapse</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="position-relative rounded-3 overflow-hidden border border-framer-subtle">
                        <img
                          src={step.mediaUrl}
                          alt={step.title}
                          className="w-100 object-fit-cover"
                          style={{ height: '175px' }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onInspectMedia({
                              url: step.mediaUrl,
                              title: `Etapa ${index + 1}: ${step.title}`,
                              subtitle: `${typeMeta.label} • ${step.timestamp}`,
                            })
                          }
                          className="btn btn-sm bg-white bg-opacity-90 border border-framer-subtle rounded-circle p-2 position-absolute top-0 end-0 m-2 shadow-sm"
                          title="Ampliar imagem da etapa"
                          aria-label={`Ampliar ${step.title}`}
                        >
                          <Maximize2 size={14} className="text-dark" />
                        </button>
                      </div>
                    )}

                    <div className="mt-2 pt-2 border-top border-framer-subtle d-flex align-items-center justify-content-between small">
                      <span className="text-secondary d-inline-flex align-items-center gap-1">
                        <CheckCircle2 size={13} className="text-success" />
                        Mídia anexada
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectMedia({
                            url: step.mediaUrl,
                            title: `Etapa ${index + 1}: ${step.title}`,
                            subtitle: step.description,
                            isVideo: isRealVideo,
                          })
                        }
                        className="btn btn-link btn-sm p-0 text-framer text-decoration-none fw-semibold"
                      >
                        Inspecionar registro
                      </button>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ReviewDecisionPanel
        key={`${submission.id}-${submission.status}-${submission.reviewedAt ?? 'pending'}`}
        submission={submission}
        isSubmitting={isSubmittingReview}
        errorMessage={reviewError}
        onSubmitReview={onSubmitReview}
      />
    </section>
  );
}

export default SubmissionInspector;
