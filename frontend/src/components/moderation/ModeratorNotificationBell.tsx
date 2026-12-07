import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bell, CheckCheck, Layers, ShieldCheck } from 'lucide-react';
import type { ModeratorNotification } from '../../types/moderation';
import '../../styles/moderation.css';

interface ModeratorNotificationBellProps {
  notifications: ModeratorNotification[];
  onOpenModerator: (submissionId?: string, notificationId?: string) => void;
  onMarkAllRead?: () => void;
  buttonVariant?: 'outline' | 'subtle';
}

function ModeratorNotificationBell({
  notifications,
  onOpenModerator,
  onMarkAllRead,
  buttonVariant = 'outline',
}: ModeratorNotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div ref={wrapperRef} className="framer-notif-wrapper">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`btn btn-sm ${
          buttonVariant === 'outline'
            ? 'btn-framer-outline'
            : 'btn-light border border-framer-subtle'
        } rounded-pill position-relative p-2 d-inline-flex align-items-center justify-content-center`}
        aria-label="Notificações da moderação"
        aria-expanded={isOpen}
        title="Notificações de obras enviadas para moderação"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-framer"
            style={{ fontSize: '0.68rem' }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="framer-notif-popover"
          role="dialog"
          aria-label="Notificações de moderação"
        >
          <div className="px-3 py-3 border-bottom border-framer-subtle bg-framer-surface d-flex align-items-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2">
              <ShieldCheck size={17} className="text-framer" />
              <span className="fw-bold small text-dark">
                Notificações de Moderação
              </span>
            </div>

            <div className="d-flex align-items-center gap-2">
              {unreadCount > 0 && (
                <>
                  <span className="badge rounded-pill bg-framer text-white">
                    {unreadCount} {unreadCount === 1 ? 'nova' : 'novas'}
                  </span>
                  {onMarkAllRead && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="btn btn-link btn-sm p-0 text-framer text-decoration-none d-inline-flex align-items-center gap-1"
                      title="Marcar todas como lidas"
                    >
                      <CheckCheck size={14} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <div
            className="d-flex flex-column"
            style={{ maxHeight: '340px', overflowY: 'auto' }}
          >
            {notifications.length === 0 ? (
              <div className="p-4 text-center small text-secondary">
                Nenhuma notificação registrada até o momento.
              </div>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenModerator(notif.submissionId, notif.id);
                  }}
                  className={`framer-notif-item w-100 border-0 border-bottom border-framer-subtle p-3 text-start d-flex align-items-start gap-3 ${
                    notif.isRead ? 'bg-white' : 'is-unread'
                  }`}
                >
                  <img
                    src={notif.thumbnailUrl}
                    alt={notif.artworkTitle}
                    className="rounded-2 object-fit-cover border border-framer-subtle flex-shrink-0"
                    style={{ width: '48px', height: '48px' }}
                  />

                  <div className="flex-grow-1 min-w-0">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                      <span className="small fw-bold text-dark text-truncate">
                        {notif.artistName}
                      </span>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        <small
                          className="text-secondary"
                          style={{ fontSize: '0.72rem' }}
                        >
                          {notif.createdAt}
                        </small>
                        {!notif.isRead && <span className="framer-unread-dot" />}
                      </div>
                    </div>

                    <p className="small text-secondary mb-1 lh-sm">
                      <strong className="text-dark">{notif.artworkTitle}</strong>{' '}
                      — {notif.message}
                    </p>

                    <span
                      className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle d-inline-flex align-items-center gap-1"
                      style={{ fontSize: '0.7rem' }}
                    >
                      <Layers size={11} />
                      {notif.stepsCount}{' '}
                      {notif.stepsCount === 1
                        ? 'etapa anexada'
                        : 'etapas anexadas'}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="p-2 bg-white text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenModerator();
              }}
              className="btn btn-sm btn-framer w-100 rounded-pill fw-semibold d-inline-flex align-items-center justify-content-center gap-1"
            >
              <span>Abrir Central de Moderação</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ModeratorNotificationBell;
