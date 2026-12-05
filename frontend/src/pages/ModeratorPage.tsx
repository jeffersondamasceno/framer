import { useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  MOCK_MODERATION_SUBMISSIONS,
  MOCK_MODERATOR_NOTIFICATIONS,
} from '../data/mockModeration';
import ModeratorNotificationBell from '../components/moderation/ModeratorNotificationBell';
import SubmissionInspector from '../components/moderation/SubmissionInspector';
import SubmissionQueue from '../components/moderation/SubmissionQueue';
import type { QueueStatusFilter } from '../types/moderation';
import HomeFooter from '../components/home/HomeFooter';
import '../styles/moderation.css';

interface ModeratorPageProps {
  initialSubmissionId?: string | null;
  onBackToHome: () => void;
  onShowToast?: (message: string) => void;
}

function ModeratorPage({
  initialSubmissionId,
  onBackToHome,
  onShowToast,
}: ModeratorPageProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialSubmissionId || MOCK_MODERATION_SUBMISSIONS[0].id
  );
  const [statusFilter, setStatusFilter] = useState<QueueStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomMedia, setZoomMedia] = useState<{
    url: string;
    title: string;
    subtitle?: string;
  } | null>(null);

  const submissions = MOCK_MODERATION_SUBMISSIONS;
  const notifications = MOCK_MODERATOR_NOTIFICATIONS;

  const selectedSubmission =
    submissions.find((item) => item.id === selectedId) ?? submissions[0] ?? null;

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const unreadNotifCount = notifications.filter((n) => !n.isRead).length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  const rejectedCount = submissions.filter((s) => s.status === 'rejected').length;
  const latestNotification = notifications.find((n) => !n.isRead) ?? notifications[0];

  const handleSelectFromNotification = (submissionId?: string) => {
    if (!submissionId) return;
    setStatusFilter('all');
    setSearchQuery('');
    setSelectedId(submissionId);
  };

  return (
    <div className="framer-page d-flex flex-column">
      <header className="sticky-top framer-navbar">
        <div className="container py-2 py-md-3 d-flex align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
            >
              <ArrowLeft size={16} />
              <span className="d-none d-sm-inline">Voltar para Vitrine</span>
            </button>

            <div className="d-flex align-items-center gap-2">
              <span className="framer-script text-framer fs-3 lh-1">Framer</span>
              <span className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle px-2.5 py-1 d-inline-flex align-items-center gap-1">
                <ShieldCheck size={13} />
                <span className="d-none d-md-inline">Moderação Anti-IA</span>
              </span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <span className="small text-secondary d-none d-lg-inline">
              Perfil: <strong className="text-dark">Moderador</strong>
            </span>
            <ModeratorNotificationBell
              notifications={notifications}
              onOpenModerator={handleSelectFromNotification}
            />
          </div>
        </div>
      </header>

      <section className="framer-hero py-4">
        <div className="container">
          <div className="row align-items-center g-3">
            <div className="col-lg-7">
              <span className="badge rounded-pill bg-white text-framer border border-framer-subtle px-3 py-2 mb-2 d-inline-flex align-items-center gap-1">
                <ShieldCheck size={14} />
                Central de Curadoria &amp; Verificação
              </span>
              <h1 className="h2 framer-serif fw-bold mb-1">
                Verificação de Processo Artístico
              </h1>
              <p className="small text-secondary mb-0" style={{ maxWidth: '620px' }}>
                Inspecione as obras submetidas pelos artistas, compare os esboços,
                etapas em andamento e timelapses enviados como prova anti-IA e
                registre seu veredito.
              </p>
            </div>

            <div className="col-lg-5">
              <div className="row g-2">
                <div className="col-6">
                  <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                    <div>
                      <small className="text-secondary d-block" style={{ fontSize: '0.72rem' }}>
                        Aguardando análise
                      </small>
                      <span className="fs-4 fw-bold text-dark">{pendingCount}</span>
                    </div>
                    <Clock size={20} className="text-framer" />
                  </div>
                </div>
                <div className="col-6">
                  <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                    <div>
                      <small className="text-secondary d-block" style={{ fontSize: '0.72rem' }}>
                        Notificações novas
                      </small>
                      <span className="fs-4 fw-bold text-framer">{unreadNotifCount}</span>
                    </div>
                    <BellRing size={20} className="text-framer" />
                  </div>
                </div>
                <div className="col-6">
                  <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                    <div>
                      <small className="text-secondary d-block" style={{ fontSize: '0.72rem' }}>
                        Obras aprovadas
                      </small>
                      <span className="fs-4 fw-bold text-success">{approvedCount}</span>
                    </div>
                    <CheckCircle2 size={20} className="text-success" />
                  </div>
                </div>
                <div className="col-6">
                  <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                    <div>
                      <small className="text-secondary d-block" style={{ fontSize: '0.72rem' }}>
                        Obras rejeitadas
                      </small>
                      <span className="fs-4 fw-bold text-danger">{rejectedCount}</span>
                    </div>
                    <XCircle size={20} className="text-danger" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {latestNotification && (
            <div className="framer-mod-alert rounded-4 p-3 mt-4 d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3 min-w-0">
                <span
                  className="rounded-circle bg-framer text-white d-inline-flex align-items-center justify-content-center flex-shrink-0"
                  style={{ width: '38px', height: '38px' }}
                >
                  <BellRing size={18} />
                </span>
                <div className="min-w-0">
                  <div className="small fw-bold text-dark">
                    Nova obra recebida para moderação ({latestNotification.createdAt})
                  </div>
                  <div className="small text-secondary text-truncate">
                    <strong className="text-dark">
                      {latestNotification.artistName}
                    </strong>{' '}
                    ({latestNotification.artistHandle}) enviou{' '}
                    <strong className="text-dark">
                      &ldquo;{latestNotification.artworkTitle}&rdquo;
                    </strong>{' '}
                    com {latestNotification.stepsCount} etapas de comprovação.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSelectFromNotification(latestNotification.submissionId)
                }
                className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold"
              >
                Selecionar obra para análise
              </button>
            </div>
          )}
        </div>
      </section>

      <main className="container py-4 flex-grow-1">
        <div className="row g-4 align-items-start">
          <div className="col-lg-5 col-xl-4">
            <SubmissionQueue
              submissions={submissions}
              selectedId={selectedSubmission?.id ?? ''}
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              onSelectSubmission={setSelectedId}
              onStatusFilterChange={setStatusFilter}
              onSearchChange={setSearchQuery}
            />
          </div>

          <div className="col-lg-7 col-xl-8">
            <SubmissionInspector
              submission={selectedSubmission}
              onInspectMedia={setZoomMedia}
              onVisualSubmitNotice={() =>
                onShowToast?.(
                  'Pré-visualização visual: o envio do veredito será implementado na próxima etapa.'
                )
              }
            />
          </div>
        </div>
      </main>

      {zoomMedia && (
        <div
          className="framer-backdrop d-flex align-items-center justify-content-center p-3"
          onClick={() => setZoomMedia(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="zoom-media-title"
        >
          <div
            className="bg-white rounded-4 shadow-lg border border-framer-subtle w-100 overflow-hidden"
            style={{ maxWidth: '820px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-bottom border-framer-subtle d-flex align-items-center justify-content-between gap-2">
              <div className="min-w-0">
                <h5 id="zoom-media-title" className="fw-bold mb-0 text-truncate">
                  {zoomMedia.title}
                </h5>
                {zoomMedia.subtitle && (
                  <small className="text-secondary d-block text-truncate">
                    {zoomMedia.subtitle}
                  </small>
                )}
              </div>
              <button
                type="button"
                onClick={() => setZoomMedia(null)}
                className="btn btn-sm btn-light rounded-circle p-2"
                aria-label="Fechar ampliação"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-3 bg-framer-surface text-center">
              <img
                src={zoomMedia.url}
                alt={zoomMedia.title}
                className="img-fluid rounded-3 border border-framer-subtle"
                style={{ maxHeight: '72vh', objectFit: 'contain' }}
              />
            </div>
          </div>
        </div>
      )}

      <HomeFooter />
    </div>
  );
}

export default ModeratorPage;
