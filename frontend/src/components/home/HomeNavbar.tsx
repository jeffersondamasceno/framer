import {
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import type { ModeratorNotification } from '../../types/moderation';
import ModeratorNotificationBell from '../moderation/ModeratorNotificationBell';

export type UserRole = 'comprador' | 'artista' | 'moderador';

interface HomeNavbarProps {
  isAuthenticated: boolean;
  userRole: UserRole;
  searchQuery: string;
  cartCount: number;
  moderatorNotifications: ModeratorNotification[];
  onSearchChange: (value: string) => void;
  onLogin: () => void;
  onLogout: () => void;
  onRoleChange: (role: UserRole) => void;
  onNewArtworkClick: () => void;
  onOpenCart: () => void;
  onOpenModerator: (submissionId?: string, notificationId?: string) => void;
  onMarkAllNotificationsRead: () => void;
  onOpenMyProfile: () => void;
}

function HomeNavbar({
  isAuthenticated,
  userRole,
  searchQuery,
  cartCount,
  moderatorNotifications,
  onSearchChange,
  onLogin,
  onLogout,
  onRoleChange,
  onNewArtworkClick,
  onOpenCart,
  onOpenModerator,
  onMarkAllNotificationsRead,
  onOpenMyProfile,
}: HomeNavbarProps) {
  return (
    <header className="sticky-top framer-navbar">
      <div className="container py-2 py-md-3">
        <div className="d-flex align-items-center justify-content-between gap-3">
          <a href="#top" className="text-decoration-none d-flex flex-column lh-1">
            <span className="framer-script text-framer fs-2">Framer</span>
            <small
              className="text-uppercase text-secondary mt-1"
              style={{ fontSize: '0.65rem', letterSpacing: '0.16em' }}
            >
              Arte &amp; Artesanato
            </small>
          </a>

          <div className="d-none d-md-block flex-grow-1 mx-lg-4" style={{ maxWidth: '420px' }}>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-secondary rounded-start-pill ps-3">
                <Search size={16} />
              </span>
              <input
                type="search"
                className="form-control border-start-0 rounded-end-pill shadow-none"
                placeholder="Buscar obras, artistas ou técnicas..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label="Buscar obras, artistas ou técnicas"
              />
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            {!isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={onLogin}
                  className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold"
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={onLogin}
                  className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold"
                >
                  Cadastrar
                </button>
              </>
            ) : (
              <>
                <div
                  className="btn-group btn-group-sm d-none d-sm-inline-flex bg-framer-surface p-1 rounded-pill border border-framer-subtle"
                  role="group"
                  aria-label="Alternar perfil de visualização"
                >
                  <button
                    type="button"
                    onClick={() => onRoleChange('comprador')}
                    className={`btn btn-sm rounded-pill px-3 fw-semibold border-0 ${
                      userRole === 'comprador'
                        ? 'bg-white text-dark shadow-sm'
                        : 'text-secondary'
                    }`}
                  >
                    Comprador
                  </button>
                  <button
                    type="button"
                    onClick={() => onRoleChange('artista')}
                    className={`btn btn-sm rounded-pill px-3 fw-semibold border-0 ${
                      userRole === 'artista'
                        ? 'btn-framer shadow-sm'
                        : 'text-secondary'
                    }`}
                  >
                    Artista
                  </button>
                  <button
                    type="button"
                    onClick={() => onRoleChange('moderador')}
                    className={`btn btn-sm rounded-pill px-3 fw-semibold border-0 ${
                      userRole === 'moderador'
                        ? 'btn-framer shadow-sm'
                        : 'text-secondary'
                    }`}
                  >
                    Moderador
                  </button>
                </div>

                {userRole === 'artista' && (
                  <button
                    type="button"
                    onClick={onNewArtworkClick}
                    className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                  >
                    <Plus size={16} />
                    <span className="d-none d-lg-inline">Publicar Obra</span>
                  </button>
                )}

                {userRole === 'moderador' && (
                  <>
                    <ModeratorNotificationBell
                      notifications={moderatorNotifications}
                      onOpenModerator={onOpenModerator}
                      onMarkAllRead={onMarkAllNotificationsRead}
                    />
                    <button
                      type="button"
                      onClick={() => onOpenModerator()}
                      className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                    >
                      <ShieldCheck size={16} />
                      <span className="d-none d-lg-inline">
                        Painel de Moderação
                      </span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onOpenCart}
                  className="btn btn-sm btn-framer-outline rounded-pill position-relative p-2 d-inline-flex align-items-center justify-content-center"
                  aria-label="Abrir carrinho de compras"
                >
                  <ShoppingBag size={18} />
                  {cartCount > 0 && (
                    <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-framer">
                      {cartCount}
                    </span>
                  )}
                </button>

                <div className="d-flex align-items-center gap-1 ps-2 border-start border-framer-subtle">
                  <button
                    type="button"
                    onClick={onOpenMyProfile}
                    className="btn btn-framer-outline rounded-circle p-0 d-inline-flex align-items-center justify-content-center"
                    style={{ width: '34px', height: '34px' }}
                    title="Meu perfil"
                    aria-label="Abrir meu perfil"
                  >
                    <User size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="btn btn-sm btn-link text-secondary p-1"
                    title="Sair da conta"
                    aria-label="Sair da conta"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="d-md-none mt-2">
          <div className="input-group input-group-sm">
            <span className="input-group-text bg-white border-end-0 text-secondary rounded-start-pill ps-3">
              <Search size={14} />
            </span>
            <input
              type="search"
              className="form-control border-start-0 rounded-end-pill shadow-none"
              placeholder="Buscar obras, artistas ou técnicas..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          {isAuthenticated && (
            <div className="d-flex justify-content-center mt-2">
              <div
                className="btn-group btn-group-sm bg-framer-surface p-1 rounded-pill border border-framer-subtle"
                role="group"
                aria-label="Alternar perfil no celular"
              >
                <button
                  type="button"
                  onClick={() => onRoleChange('comprador')}
                  className={`btn btn-sm rounded-pill px-2.5 fw-semibold border-0 ${
                    userRole === 'comprador'
                      ? 'bg-white text-dark shadow-sm'
                      : 'text-secondary'
                  }`}
                >
                  Comprador
                </button>
                <button
                  type="button"
                  onClick={() => onRoleChange('artista')}
                  className={`btn btn-sm rounded-pill px-2.5 fw-semibold border-0 ${
                    userRole === 'artista'
                      ? 'btn-framer shadow-sm'
                      : 'text-secondary'
                  }`}
                >
                  Artista
                </button>
                <button
                  type="button"
                  onClick={() => onRoleChange('moderador')}
                  className={`btn btn-sm rounded-pill px-2.5 fw-semibold border-0 ${
                    userRole === 'moderador'
                      ? 'btn-framer shadow-sm'
                      : 'text-secondary'
                  }`}
                >
                  Moderador
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default HomeNavbar;
