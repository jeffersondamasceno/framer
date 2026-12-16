import { useEffect, useRef, useState } from 'react';
import { BarChart3, ChevronDown, Crown, LogOut, Package, User } from 'lucide-react';
import type { AccountView } from '../../types/plan';

interface UserMenuProps {
  userName: string;
  avatarUrl: string;
  userRole?: string;
  onOpenProfile: () => void;
  onOpenAccountView?: (view: AccountView) => void;
  onLogout: () => void;
}

function UserMenu({
  userName,
  avatarUrl,
  userRole,
  onOpenProfile,
  onOpenAccountView,
  onLogout,
}: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (action: () => void) => {
    setIsOpen(false);
    action();
  };

  return (
    <div ref={wrapperRef} className="framer-user-menu ps-2 border-start border-framer-subtle">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="framer-user-menu-trigger btn btn-sm rounded-pill d-inline-flex align-items-center gap-2"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Menu da conta de ${userName}`}
      >
        <img
          src={avatarUrl}
          alt=""
          className="rounded-circle object-fit-cover flex-shrink-0"
          width={30}
          height={30}
        />
        <span className="framer-user-menu-name d-none d-sm-inline fw-semibold small text-dark text-truncate">
          {userName}
        </span>
        <ChevronDown
          size={14}
          className={`text-secondary framer-user-menu-chevron ${isOpen ? 'is-open' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="framer-user-menu-popover" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => handleSelect(onOpenProfile)}
            className="framer-user-menu-item"
          >
            <User size={16} />
            Acessar perfil
          </button>
          {onOpenAccountView && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSelect(() => onOpenAccountView('orders'))}
              className="framer-user-menu-item"
            >
              <Package size={16} />
              Pedidos
            </button>
          )}
          {userRole === 'artista' && onOpenAccountView && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSelect(() => onOpenAccountView('plan'))}
              className="framer-user-menu-item"
            >
              <Crown size={16} />
              Meu plano
            </button>
          )}
          {userRole === 'artista' && onOpenAccountView && (
            <button
              type="button"
              role="menuitem"
              onClick={() => handleSelect(() => onOpenAccountView('stats'))}
              className="framer-user-menu-item"
            >
              <BarChart3 size={16} />
              Estatísticas
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => handleSelect(onLogout)}
            className="framer-user-menu-item text-danger"
          >
            <LogOut size={16} />
            Sair
          </button>
        </div>
      )}
    </div>
  );
}

export default UserMenu;
