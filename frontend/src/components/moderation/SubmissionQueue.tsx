import { Layers, Search } from 'lucide-react';
import type {
  ModerationSubmission,
  QueueStatusFilter,
} from '../../types/moderation';
import { getModerationStatusMeta } from '../../utils/moderationStatus';

interface SubmissionQueueProps {
  submissions: ModerationSubmission[];
  selectedId: string;
  statusFilter: QueueStatusFilter;
  searchQuery: string;
  isLoading?: boolean;
  onSelectSubmission: (id: string) => void;
  onStatusFilterChange: (filter: QueueStatusFilter) => void;
  onSearchChange: (value: string) => void;
}

const FILTER_OPTIONS: { id: QueueStatusFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'changes_requested', label: 'Mais Provas' },
  { id: 'approved', label: 'Aprovadas' },
  { id: 'rejected', label: 'Rejeitadas' },
];

function SubmissionQueue({
  submissions,
  selectedId,
  statusFilter,
  searchQuery,
  isLoading = false,
  onSelectSubmission,
  onStatusFilterChange,
  onSearchChange,
}: SubmissionQueueProps) {
  return (
    <aside className="bg-white rounded-4 border border-framer-subtle p-3 p-md-4 shadow-sm h-100 d-flex flex-column">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h2 className="h5 framer-serif fw-bold mb-0">Obras Recebidas</h2>
          <small className="text-secondary">
            Selecione uma obra para analisar as etapas
          </small>
        </div>
        <span className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle px-2.5 py-2">
          {submissions.length}
        </span>
      </div>

      <div className="input-group input-group-sm mb-3">
        <span className="input-group-text bg-white border-end-0 text-secondary rounded-start-pill ps-3">
          <Search size={14} />
        </span>
        <input
          type="search"
          className="form-control border-start-0 rounded-end-pill shadow-none"
          placeholder="Buscar obra ou artista..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Buscar obra ou artista na fila de moderação"
        />
      </div>

      <div className="d-flex flex-wrap gap-1 mb-3">
        {FILTER_OPTIONS.map((option) => {
          const isActive = statusFilter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onStatusFilterChange(option.id)}
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                isActive ? 'btn-framer' : 'btn-framer-outline'
              }`}
              style={{ fontSize: '0.78rem' }}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="framer-queue-list d-flex flex-column gap-2 pe-1">
        {isLoading && submissions.length === 0 ? (
          <div className="text-center py-5 px-3 bg-framer-surface rounded-3 border border-framer-subtle">
            <div className="spinner-border spinner-border-sm text-framer mb-2" role="status" />
            <p className="small text-secondary mb-0">Carregando submissões...</p>
          </div>
        ) : submissions.length === 0 ? (
          <div className="text-center py-5 px-3 bg-framer-surface rounded-3 border border-framer-subtle">
            <p className="small fw-semibold mb-1 text-dark">
              Nenhuma submissão encontrada
            </p>
            <small className="text-secondary">
              Quando artistas publicarem obras ou você ajustar o filtro, elas
              aparecerão aqui.
            </small>
          </div>
        ) : (
          submissions.map((item) => {
            const isSelected = item.id === selectedId;
            const statusMeta = getModerationStatusMeta(item.status);
            const StatusIcon = statusMeta.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSubmission(item.id)}
                className={`framer-queue-item w-100 p-3 d-flex gap-3 align-items-start ${
                  isSelected ? 'is-selected' : ''
                }`}
              >
                <div className="position-relative flex-shrink-0">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="rounded-3 object-fit-cover border border-framer-subtle"
                    style={{ width: '68px', height: '68px' }}
                  />
                  {item.isUnread && (
                    <span
                      className="position-absolute top-0 start-0 translate-middle badge rounded-pill bg-framer border border-white"
                      style={{ fontSize: '0.62rem' }}
                    >
                      Nova
                    </span>
                  )}
                </div>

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
                      {item.submittedRelative}
                    </small>
                  </div>

                  <h3 className="h6 fw-bold text-dark mb-1 text-truncate">
                    {item.title}
                  </h3>

                  <div className="d-flex align-items-center gap-2 mb-2">
                    <img
                      src={item.artistAvatar}
                      alt={item.artistName}
                      className="rounded-circle object-fit-cover"
                      style={{ width: '18px', height: '18px' }}
                    />
                    <span className="small text-secondary text-truncate">
                      {item.artistName} ({item.artistHandle})
                    </span>
                  </div>

                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span
                      className="badge rounded-pill bg-light text-dark border border-framer-subtle d-inline-flex align-items-center gap-1"
                      style={{ fontSize: '0.7rem' }}
                    >
                      <Layers size={11} className="text-framer" />
                      {item.creativeProcess.length}{' '}
                      {item.creativeProcess.length === 1 ? 'etapa' : 'etapas'}
                    </span>
                    <span className="small text-secondary" style={{ fontSize: '0.72rem' }}>
                      {item.category}
                    </span>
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

export default SubmissionQueue;
