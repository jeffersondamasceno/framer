import { Image as ImageIcon, User } from 'lucide-react';
import { getReportReasonLabel } from '../../data/reportReasons';
import type {
  ModerationReport,
  ReportStatusFilter,
  ReportTypeFilter,
} from '../../types/report';
import { getReportStatusMeta } from '../../utils/reportStatus';

interface ReportQueueProps {
  reports: ModerationReport[];
  selectedId: string;
  statusFilter: ReportStatusFilter;
  typeFilter: ReportTypeFilter;
  isLoading?: boolean;
  onSelectReport: (id: string) => void;
  onStatusFilterChange: (filter: ReportStatusFilter) => void;
  onTypeFilterChange: (filter: ReportTypeFilter) => void;
}

const STATUS_OPTIONS: { id: ReportStatusFilter; label: string }[] = [
  { id: 'pending', label: 'Pendentes' },
  { id: 'resolved', label: 'Procedentes' },
  { id: 'dismissed', label: 'Improcedentes' },
  { id: 'all', label: 'Todas' },
];

const TYPE_OPTIONS: { id: ReportTypeFilter; label: string }[] = [
  { id: 'all', label: 'Obras e usuários' },
  { id: 'artwork', label: 'Só obras' },
  { id: 'user', label: 'Só usuários' },
];

function getTargetSummary(report: ModerationReport) {
  const target = report.target;
  if (!target) {
    return { imageUrl: '', title: 'Alvo removido', subtitle: '', isRound: false };
  }
  if (target.kind === 'artwork') {
    return {
      imageUrl: target.imageUrl,
      title: target.title,
      subtitle: `${target.artistName} (${target.artistHandle})`,
      isRound: false,
    };
  }
  return {
    imageUrl: target.avatarUrl,
    title: target.name,
    subtitle: target.handle,
    isRound: true,
  };
}

function ReportQueue({
  reports,
  selectedId,
  statusFilter,
  typeFilter,
  isLoading = false,
  onSelectReport,
  onStatusFilterChange,
  onTypeFilterChange,
}: ReportQueueProps) {
  return (
    <aside className="bg-white rounded-4 border border-framer-subtle p-3 p-md-4 shadow-sm h-100 d-flex flex-column">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h2 className="h5 framer-serif fw-bold mb-0">Denúncias</h2>
          <small className="text-secondary">
            Selecione uma denúncia para analisar
          </small>
        </div>
        <span className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle px-2.5 py-2">
          {reports.length}
        </span>
      </div>

      <div className="d-flex flex-wrap gap-1 mb-2">
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onStatusFilterChange(option.id)}
            aria-pressed={statusFilter === option.id}
            className={`btn btn-sm rounded-pill px-3 fw-semibold ${
              statusFilter === option.id ? 'btn-framer' : 'btn-framer-outline'
            }`}
            style={{ fontSize: '0.78rem' }}
          >
            {option.label}
          </button>
        ))}
      </div>

      <select
        className="form-select form-select-sm rounded-pill mb-3"
        value={typeFilter}
        onChange={(e) => onTypeFilterChange(e.target.value as ReportTypeFilter)}
        aria-label="Filtrar denúncias por tipo"
      >
        {TYPE_OPTIONS.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>

      <div className="framer-queue-list d-flex flex-column gap-2 pe-1">
        {isLoading && reports.length === 0 ? (
          <div className="text-center py-5 px-3 bg-framer-surface rounded-3 border border-framer-subtle">
            <div className="spinner-border spinner-border-sm text-framer mb-2" role="status" />
            <p className="small text-secondary mb-0">Carregando denúncias...</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-5 px-3 bg-framer-surface rounded-3 border border-framer-subtle">
            <p className="small fw-semibold mb-1 text-dark">
              Nenhuma denúncia encontrada
            </p>
            <small className="text-secondary">
              {statusFilter === 'pending'
                ? 'Tudo em dia! Novas denúncias aparecerão aqui.'
                : 'Ajuste os filtros para ver outras denúncias.'}
            </small>
          </div>
        ) : (
          reports.map((report) => {
            const isSelected = report.id === selectedId;
            const statusMeta = getReportStatusMeta(report.status);
            const StatusIcon = statusMeta.icon;
            const summary = getTargetSummary(report);
            const TypeIcon = report.targetType === 'artwork' ? ImageIcon : User;

            return (
              <button
                key={report.id}
                type="button"
                onClick={() => onSelectReport(report.id)}
                className={`framer-queue-item w-100 p-3 d-flex gap-3 align-items-start ${
                  isSelected ? 'is-selected' : ''
                }`}
              >
                {summary.imageUrl ? (
                  <img
                    src={summary.imageUrl}
                    alt=""
                    className={`object-fit-cover border border-framer-subtle flex-shrink-0 ${
                      summary.isRound ? 'rounded-circle' : 'rounded-3'
                    }`}
                    style={{ width: '56px', height: '56px' }}
                  />
                ) : (
                  <span
                    className="rounded-3 bg-framer-surface border border-framer-subtle flex-shrink-0"
                    style={{ width: '56px', height: '56px' }}
                  />
                )}

                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <span
                      className={`badge rounded-pill d-inline-flex align-items-center gap-1 ${statusMeta.badgeClass}`}
                      style={{ fontSize: '0.68rem' }}
                    >
                      <StatusIcon size={11} />
                      {statusMeta.label}
                    </span>
                    <small className="text-secondary" style={{ fontSize: '0.72rem' }}>
                      {report.createdRelative}
                    </small>
                  </div>

                  <h3 className="h6 fw-bold text-dark mb-0 text-truncate d-flex align-items-center gap-1">
                    <TypeIcon size={13} className="text-secondary flex-shrink-0" />
                    <span className="text-truncate">{summary.title}</span>
                  </h3>
                  {summary.subtitle && (
                    <small className="text-secondary d-block text-truncate mb-1">
                      {summary.subtitle}
                    </small>
                  )}

                  <div className="d-flex flex-wrap align-items-center gap-1">
                    <span
                      className="badge rounded-pill bg-light text-dark border border-framer-subtle text-truncate"
                      style={{ fontSize: '0.7rem', maxWidth: '100%' }}
                    >
                      {getReportReasonLabel(report.targetType, report.reason)}
                    </span>
                    {report.status === 'pending' && report.pendingReportsOnTarget > 1 && (
                      <span
                        className="badge rounded-pill bg-danger text-white"
                        style={{ fontSize: '0.66rem' }}
                        title="Denúncias pendentes sobre o mesmo alvo"
                      >
                        {report.pendingReportsOnTarget} denúncias
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}

export default ReportQueue;
