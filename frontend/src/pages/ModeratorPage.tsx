import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Flag,
  Image as ImageIcon,
  RefreshCw,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ModerationCounts,
  ModerationSubmission,
  ModeratorNotification,
  QueueStatusFilter,
} from '../types/moderation';
import type {
  ModerationReport,
  ReportCounts,
  ReportStatusFilter,
  ReportTypeFilter,
} from '../types/report';
import {
  listModerationSubmissions,
  listModeratorNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markSubmissionNotificationsAsRead,
  submitModerationReview,
  type ReviewSubmissionPayload,
} from '../services/moderation.service';
import {
  listReports,
  resolveReport,
  type ResolveReportPayload,
} from '../services/report.service';
import ModeratorNotificationBell from '../components/moderation/ModeratorNotificationBell';
import SubmissionInspector from '../components/moderation/SubmissionInspector';
import SubmissionQueue from '../components/moderation/SubmissionQueue';
import ReportQueue from '../components/moderation/ReportQueue';
import ReportInspector from '../components/moderation/ReportInspector';
import HomeFooter from '../components/home/HomeFooter';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import '../styles/moderation.css';

interface ModeratorPageProps {
  initialSubmissionId?: string | null;
  onBackToHome: () => void;
  onShowToast?: (message: string) => void;
  onReviewSuccess?: (submission: ModerationSubmission) => void;
  onNotificationsChange?: (notifications: ModeratorNotification[]) => void;
  onOpenProfile?: (userId: string) => void;
}

type ModeratorTab = 'authorship' | 'reports';

const INITIAL_COUNTS: ModerationCounts = {
  all: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  changes_requested: 0,
  unreadNotifications: 0,
};

const INITIAL_REPORT_COUNTS: ReportCounts = {
  all: 0,
  pending: 0,
  resolved: 0,
  dismissed: 0,
  pendingUser: 0,
  pendingArtwork: 0,
};

function ModeratorPage({
  initialSubmissionId,
  onBackToHome,
  onShowToast,
  onReviewSuccess,
  onNotificationsChange,
  onOpenProfile,
}: ModeratorPageProps) {
  const [activeTab, setActiveTab] = useState<ModeratorTab>('authorship');
  useDocumentTitle(
    activeTab === 'reports' ? 'Moderação · Denúncias' : 'Moderação · Autoria'
  );
  const [submissions, setSubmissions] = useState<ModerationSubmission[]>([]);
  const [counts, setCounts] = useState<ModerationCounts>(INITIAL_COUNTS);
  const [notifications, setNotifications] = useState<ModeratorNotification[]>([]);

  const [selectedId, setSelectedId] = useState<string>(
    initialSubmissionId ?? ''
  );
  const [statusFilter, setStatusFilter] = useState<QueueStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [reportCounts, setReportCounts] = useState<ReportCounts>(
    INITIAL_REPORT_COUNTS
  );
  const [selectedReportId, setSelectedReportId] = useState('');
  const [reportStatusFilter, setReportStatusFilter] =
    useState<ReportStatusFilter>('pending');
  const [reportTypeFilter, setReportTypeFilter] =
    useState<ReportTypeFilter>('all');
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [reportsLoadError, setReportsLoadError] = useState<string | null>(null);
  const [isResolvingReport, setIsResolvingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [zoomMedia, setZoomMedia] = useState<{
    url: string;
    title: string;
    subtitle?: string;
    isVideo?: boolean;
  } | null>(null);

  const fetchModerationData = useCallback(
    async (status: QueueStatusFilter, search: string) => {
      setIsLoading(true);
      setLoadError(null);

      try {
        const [submissionsRes, notificationsRes] = await Promise.all([
          listModerationSubmissions(status, search),
          listModeratorNotifications(),
        ]);

        setSubmissions(submissionsRes.submissions);
        setCounts(submissionsRes.counts);
        setNotifications(notificationsRes.notifications);
        onNotificationsChange?.(notificationsRes.notifications);

        setSelectedId((prev) => {
          if (
            prev &&
            submissionsRes.submissions.some((item) => item.id === prev)
          ) {
            return prev;
          }
          if (
            initialSubmissionId &&
            submissionsRes.submissions.some(
              (item) => item.id === initialSubmissionId
            )
          ) {
            return initialSubmissionId;
          }
          return submissionsRes.submissions[0]?.id ?? '';
        });
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Erro ao carregar dados da moderação.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [initialSubmissionId, onNotificationsChange]
  );

  useEffect(() => {
    fetchModerationData(statusFilter, searchQuery);
  }, [fetchModerationData, statusFilter, searchQuery]);

  const fetchReports = useCallback(
    async (status: ReportStatusFilter, type: ReportTypeFilter) => {
      setIsLoadingReports(true);
      setReportsLoadError(null);
      try {
        const response = await listReports(status, type);
        setReports(response.reports);
        setReportCounts(response.counts);
        setSelectedReportId((prev) =>
          response.reports.some((item) => item.id === prev)
            ? prev
            : (response.reports[0]?.id ?? '')
        );
      } catch (err) {
        setReportsLoadError(
          err instanceof Error ? err.message : 'Erro ao carregar denúncias.'
        );
      } finally {
        setIsLoadingReports(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchReports(reportStatusFilter, reportTypeFilter);
  }, [fetchReports, reportStatusFilter, reportTypeFilter]);

  const selectedReport =
    reports.find((item) => item.id === selectedReportId) ?? reports[0] ?? null;

  const handleResolveReport = async (payload: ResolveReportPayload) => {
    if (!selectedReport) return;

    setIsResolvingReport(true);
    setReportError(null);
    try {
      const response = await resolveReport(selectedReport.id, payload);
      onShowToast?.(response.message);
      await fetchReports(reportStatusFilter, reportTypeFilter);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao registrar decisão.';
      setReportError(msg);
      onShowToast?.(msg);
    } finally {
      setIsResolvingReport(false);
    }
  };

  const handleOpenArtworkReview = (artworkId: string) => {
    setActiveTab('authorship');
    setStatusFilter('all');
    setSearchQuery('');
    setSelectedId(artworkId);
    setReviewError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRefresh = () => {
    fetchModerationData(statusFilter, searchQuery);
    fetchReports(reportStatusFilter, reportTypeFilter);
  };

  const selectedSubmission =
    submissions.find((item) => item.id === selectedId) ?? submissions[0] ?? null;

  const markSubmissionReadLocally = useCallback(
    (submissionId: string) => {
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === submissionId ? { ...item, isUnread: false } : item
        )
      );
      setNotifications((prev) => {
        const updated = prev.map((notif) =>
          notif.submissionId === submissionId
            ? { ...notif, isRead: true }
            : notif
        );
        onNotificationsChange?.(updated);
        setCounts((curr) => ({
          ...curr,
          unreadNotifications: updated.filter((n) => !n.isRead).length,
        }));
        return updated;
      });
    },
    [onNotificationsChange]
  );

  const handleSelectSubmission = async (submissionId: string) => {
    setSelectedId(submissionId);
    setReviewError(null);

    const target = submissions.find((item) => item.id === submissionId);
    if (target?.isUnread) {
      markSubmissionReadLocally(submissionId);
      try {
        await markSubmissionNotificationsAsRead(submissionId);
      } catch {
        // Falha silenciosa apenas na marcação de leitura
      }
    }
  };

  const handleSelectFromNotification = async (
    submissionId?: string,
    notificationId?: string
  ) => {
    if (!submissionId) return;
    setStatusFilter('all');
    setSearchQuery('');
    setSelectedId(submissionId);
    setReviewError(null);

    markSubmissionReadLocally(submissionId);

    try {
      if (notificationId) {
        await markNotificationAsRead(notificationId);
      } else {
        await markSubmissionNotificationsAsRead(submissionId);
      }
    } catch {
      // Ignora erro de rede pontual ao marcar como lida
    }
  };

  const handleMarkAllRead = async () => {
    setNotifications((prev) => {
      const updated = prev.map((item) => ({ ...item, isRead: true }));
      onNotificationsChange?.(updated);
      return updated;
    });
    setSubmissions((prev) =>
      prev.map((item) => ({ ...item, isUnread: false }))
    );
    setCounts((prev) => ({ ...prev, unreadNotifications: 0 }));

    try {
      await markAllNotificationsAsRead();
    } catch {
      // Ignora erro pontual
    }
  };

  const handleSubmitReview = async (payload: ReviewSubmissionPayload) => {
    if (!selectedSubmission) return;

    setIsSubmittingReview(true);
    setReviewError(null);

    try {
      const response = await submitModerationReview(
        selectedSubmission.id,
        payload
      );

      markSubmissionReadLocally(selectedSubmission.id);
      onReviewSuccess?.(response.submission);
      onShowToast?.(response.message);

      await fetchModerationData(statusFilter, searchQuery);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao registrar parecer.';
      setReviewError(msg);
      onShowToast?.(msg);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const latestUnreadNotification =
    notifications.find((n) => !n.isRead) ?? notifications[0];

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
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || isLoadingReports}
              className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
              title="Atualizar fila, denúncias e notificações"
            >
              <RefreshCw
                size={14}
                className={isLoading || isLoadingReports ? 'spin' : ''}
              />
              <span className="d-none d-md-inline">Atualizar</span>
            </button>

            <span className="small text-secondary d-none d-lg-inline">
              Perfil: <strong className="text-dark">Moderador</strong>
            </span>
            <ModeratorNotificationBell
              notifications={notifications}
              onOpenModerator={handleSelectFromNotification}
              onMarkAllRead={handleMarkAllRead}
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
              {activeTab === 'authorship' ? (
                <>
                  <h1 className="h2 framer-serif fw-bold mb-1">
                    Verificação de Processo Artístico
                  </h1>
                  <p className="small text-secondary mb-0" style={{ maxWidth: '640px' }}>
                    Inspecione as obras enviadas pelos artistas, compare os esboços,
                    etapas em andamento e timelapses e registre o parecer sobre o
                    selo de provável autoria humana (Anti-IA).
                  </p>
                </>
              ) : (
                <>
                  <h1 className="h2 framer-serif fw-bold mb-1">
                    Denúncias da Comunidade
                  </h1>
                  <p className="small text-secondary mb-0" style={{ maxWidth: '640px' }}>
                    Analise as denúncias de obras e usuários enviadas pela
                    comunidade, verifique o conteúdo denunciado e registre se a
                    denúncia é procedente ou improcedente.
                  </p>
                </>
              )}
            </div>

            <div className="col-lg-5">
              {activeTab === 'authorship' ? (
                <div className="row g-2">
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Aguardando análise
                        </small>
                        <span className="fs-4 fw-bold text-dark">
                          {counts.pending}
                        </span>
                      </div>
                      <Clock size={20} className="text-framer" />
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Notificações novas
                        </small>
                        <span className="fs-4 fw-bold text-framer">
                          {counts.unreadNotifications}
                        </span>
                      </div>
                      <BellRing size={20} className="text-framer" />
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Com selo Anti-IA
                        </small>
                        <span className="fs-4 fw-bold text-success">
                          {counts.approved}
                        </span>
                      </div>
                      <CheckCircle2 size={20} className="text-success" />
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Selo rejeitado
                        </small>
                        <span className="fs-4 fw-bold text-danger">
                          {counts.rejected}
                        </span>
                      </div>
                      <XCircle size={20} className="text-danger" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="row g-2">
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Denúncias pendentes
                        </small>
                        <span className="fs-4 fw-bold text-danger">
                          {reportCounts.pending}
                        </span>
                      </div>
                      <Flag size={20} className="text-danger" />
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Sobre obras
                        </small>
                        <span className="fs-4 fw-bold text-dark">
                          {reportCounts.pendingArtwork}
                        </span>
                      </div>
                      <ImageIcon size={20} className="text-framer" />
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Sobre usuários
                        </small>
                        <span className="fs-4 fw-bold text-dark">
                          {reportCounts.pendingUser}
                        </span>
                      </div>
                      <User size={20} className="text-framer" />
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="bg-white rounded-3 border border-framer-subtle p-3 d-flex align-items-center justify-content-between">
                      <div>
                        <small
                          className="text-secondary d-block"
                          style={{ fontSize: '0.72rem' }}
                        >
                          Procedentes
                        </small>
                        <span className="fs-4 fw-bold text-dark">
                          {reportCounts.resolved}
                        </span>
                      </div>
                      <CheckCircle2 size={20} className="text-success" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {activeTab === 'authorship' && latestUnreadNotification && (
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
                    {latestUnreadNotification.isRead
                      ? 'Última notificação recebida'
                      : 'Nova obra recebida para moderação'}{' '}
                    ({latestUnreadNotification.createdAt})
                  </div>
                  <div className="small text-secondary text-truncate">
                    <strong className="text-dark">
                      {latestUnreadNotification.artistName}
                    </strong>{' '}
                    ({latestUnreadNotification.artistHandle}) —{' '}
                    <strong className="text-dark">
                      &ldquo;{latestUnreadNotification.artworkTitle}&rdquo;
                    </strong>{' '}
                    ({latestUnreadNotification.stepsCount}{' '}
                    {latestUnreadNotification.stepsCount === 1
                      ? 'etapa'
                      : 'etapas'}
                    )
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSelectFromNotification(
                    latestUnreadNotification.submissionId,
                    latestUnreadNotification.id
                  )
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
        <nav
          className="framer-mod-tabs d-flex gap-1 mb-4"
          role="tablist"
          aria-label="Áreas da moderação"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'authorship'}
            onClick={() => setActiveTab('authorship')}
            className={`framer-mod-tab ${activeTab === 'authorship' ? 'is-active' : ''}`}
          >
            <ShieldCheck size={16} />
            Verificação de autoria
            {counts.pending > 0 && (
              <span className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle">
                {counts.pending}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'reports'}
            onClick={() => setActiveTab('reports')}
            className={`framer-mod-tab ${activeTab === 'reports' ? 'is-active' : ''}`}
          >
            <Flag size={16} />
            Denúncias
            {reportCounts.pending > 0 && (
              <span className="badge rounded-pill bg-danger text-white">
                {reportCounts.pending}
              </span>
            )}
          </button>
        </nav>

        {activeTab === 'reports' ? (
          <>
            {reportsLoadError && (
              <div className="alert alert-danger d-flex align-items-center justify-content-between gap-2 mb-4">
                <span className="small">{reportsLoadError}</span>
                <button
                  type="button"
                  onClick={() => fetchReports(reportStatusFilter, reportTypeFilter)}
                  className="btn btn-sm btn-outline-danger rounded-pill px-3"
                >
                  Tentar novamente
                </button>
              </div>
            )}

            <div className="row g-4 align-items-start">
              <div className="col-lg-5 col-xl-4">
                <ReportQueue
                  reports={reports}
                  selectedId={selectedReport?.id ?? ''}
                  statusFilter={reportStatusFilter}
                  typeFilter={reportTypeFilter}
                  isLoading={isLoadingReports}
                  onSelectReport={(id) => {
                    setSelectedReportId(id);
                    setReportError(null);
                  }}
                  onStatusFilterChange={setReportStatusFilter}
                  onTypeFilterChange={setReportTypeFilter}
                />
              </div>

              <div className="col-lg-7 col-xl-8">
                <ReportInspector
                  report={selectedReport}
                  isLoading={isLoadingReports}
                  isSubmitting={isResolvingReport}
                  errorMessage={reportError}
                  onResolve={handleResolveReport}
                  onOpenArtworkReview={handleOpenArtworkReview}
                  onOpenProfile={onOpenProfile}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            {loadError && (
              <div className="alert alert-danger d-flex align-items-center justify-content-between gap-2 mb-4">
                <span className="small">{loadError}</span>
                <button
                  type="button"
                  onClick={() => fetchModerationData(statusFilter, searchQuery)}
                  className="btn btn-sm btn-outline-danger rounded-pill px-3"
                >
                  Tentar novamente
                </button>
              </div>
            )}

            <div className="row g-4 align-items-start">
              <div className="col-lg-5 col-xl-4">
                <SubmissionQueue
                  submissions={submissions}
                  selectedId={selectedSubmission?.id ?? ''}
                  statusFilter={statusFilter}
                  searchQuery={searchQuery}
                  isLoading={isLoading}
                  onSelectSubmission={handleSelectSubmission}
                  onStatusFilterChange={setStatusFilter}
                  onSearchChange={setSearchQuery}
                />
              </div>

              <div className="col-lg-7 col-xl-8">
                <SubmissionInspector
                  submission={selectedSubmission}
                  isLoading={isLoading}
                  isSubmittingReview={isSubmittingReview}
                  reviewError={reviewError}
                  onInspectMedia={setZoomMedia}
                  onSubmitReview={handleSubmitReview}
                />
              </div>
            </div>
          </>
        )}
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
              {zoomMedia.isVideo ? (
                <video
                  src={zoomMedia.url}
                  controls
                  autoPlay
                  className="w-100 rounded-3 border border-framer-subtle bg-dark"
                  style={{ maxHeight: '72vh' }}
                />
              ) : (
                <img
                  src={zoomMedia.url}
                  alt={zoomMedia.title}
                  className="img-fluid rounded-3 border border-framer-subtle"
                  style={{ maxHeight: '72vh', objectFit: 'contain' }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      <HomeFooter />
    </div>
  );
}

export default ModeratorPage;
