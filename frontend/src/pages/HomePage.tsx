import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { MOCK_ARTWORKS } from '../data/mockArtwork';
import type {
  Artwork,
  ArtworkRatingSummary,
  CartItem,
  RatingValue,
} from '../types/artwork';
import type { ReportSubject } from '../types/report';
import type { UserProfile } from '../types/profile';
import type {
  ModerationSubmission,
  ModeratorNotification,
} from '../types/moderation';
import HomeNavbar, {
  type SelfAssignableRole,
  type UserRole,
} from '../components/home/HomeNavbar';
import HeroBanner from '../components/home/HeroBanner';
import CatalogFilters from '../components/home/CatalogFilters';
import ArtworkCard from '../components/home/ArtworkCard';
import CreativeProcessModal from '../components/home/CreativeProcessModal';
import NewArtworkModal from '../components/home/NewArtworkModal';
import DeleteArtworkModal from '../components/home/DeleteArtworkModal';
import CartDrawer from '../components/home/CartDrawer';
import ReportModal from '../components/report/ReportModal';
import HomeFooter from '../components/home/HomeFooter';
import AuthPage from './AuthPage';
import CheckoutPage from './CheckoutPage';
import ModeratorPage from './ModeratorPage';
import AdminPage from './AdminPage';
import ProfilePage from './ProfilePage';
import PlanPage from './PlanPage';
import OrdersPage from './OrdersPage';
import StatsPage from './StatsPage';
import Toast from '../components/common/Toast';
import type { AccountView } from '../types/plan';
import {
  apiRequest,
  resolveUserAvatar,
  TOKEN_KEY,
  type AuthResponse,
  type AuthUser,
} from '../services/api';
import {
  deleteArtwork,
  listArtworks,
  rateArtwork,
  registerArtworkView,
  removeArtworkRating,
} from '../services/artwork.service';
import {
  listModeratorNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/moderation.service';
import {
  addItemToCart,
  loadUserCart,
  removeItemFromCart,
  saveUserCart,
} from '../services/cart.service';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { parsePriceInput } from '../utils/priceFilter';
import '../styles/home.css';

const PROFILE_HASH_PATTERN = /^#\/perfil\/([\w-]+)$/;

function readProfileIdFromHash(): string | null {
  return window.location.hash.match(PROFILE_HASH_PATTERN)?.[1] ?? null;
}

interface HomePageProps {
  onNavigateToAuth?: () => void;
}

function HomePage({ onNavigateToAuth }: HomePageProps) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => Boolean(localStorage.getItem(TOKEN_KEY))
  );
  const [userRole, setUserRole] = useState<UserRole>('comprador');
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);

  const [artworks, setArtworks] = useState<Artwork[]>(MOCK_ARTWORKS);
  const [isLoadingArtworks, setIsLoadingArtworks] = useState<boolean>(false);

  const [isNewArtworkOpen, setIsNewArtworkOpen] = useState<boolean>(false);
  const [artworkToDelete, setArtworkToDelete] = useState<Artwork | null>(null);
  const [isDeletingArtwork, setIsDeletingArtwork] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [onlyDocumentedProcess, setOnlyDocumentedProcess] =
    useState<boolean>(false);
  const [onlyVerifiedSeal, setOnlyVerifiedSeal] = useState<boolean>(false);

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);
  const [ratingOverrides, setRatingOverrides] = useState<
    Record<string, ArtworkRatingSummary>
  >({});
  const pendingRatingsRef = useRef<Set<string>>(new Set());
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const [isModeratorOpen, setIsModeratorOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [accountView, setAccountView] = useState<AccountView | null>(null);
  const [moderatorFocusId, setModeratorFocusId] = useState<string | null>(null);
  const [moderatorNotifications, setModeratorNotifications] = useState<
    ModeratorNotification[]
  >([]);


  const [profileUserId, setProfileUserId] = useState<string | null>(
    readProfileIdFromHash
  );
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);

  const [reportSubject, setReportSubject] = useState<ReportSubject | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const isShowingCatalog =
    !showAuthModal &&
    !isModeratorOpen &&
    !isAdminOpen &&
    !accountView &&
    !isCheckoutOpen &&
    !profileUserId;
  useDocumentTitle(isShowingCatalog ? 'Vitrine de obras' : null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3600);
  }, []);

  const refreshModeratorNotifications = useCallback(async () => {
    try {
      const { notifications } = await listModeratorNotifications();
      setModeratorNotifications(notifications);
    } catch {
      // Silencioso caso o servidor esteja indisponível
    }
  }, []);

  const selectedArtworkId = selectedArtwork?.id;
  useEffect(() => {
    if (!selectedArtworkId) return;
    if (MOCK_ARTWORKS.some((mock) => mock.id === selectedArtworkId)) return;
    void registerArtworkView(selectedArtworkId);
  }, [selectedArtworkId]);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setIsAuthenticated(false);
      return;
    }

    apiRequest<{ user: AuthUser }>('/users/me')
      .then(({ user }) => {
        setCurrentUser(user);
        setUserRole(user.role);
        setIsAuthenticated(true);
        setCart(loadUserCart(user.id));
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setCurrentUser(null);
        setIsAuthenticated(false);
        setCart([]);
        setIsCartOpen(false);
      });
  }, []);

  useEffect(() => {
    const syncProfileWithHash = () => setProfileUserId(readProfileIdFromHash());
    window.addEventListener('hashchange', syncProfileWithHash);
    return () => window.removeEventListener('hashchange', syncProfileWithHash);
  }, []);

  const loadArtworks = useCallback(() => {
    setIsLoadingArtworks(true);
    listArtworks()
      .then((fetchedArtworks) => {
        if (fetchedArtworks.length > 0) {
          setArtworks(fetchedArtworks);
          setRatingOverrides({});
        }
      })
      .catch(() => {
        // Mantém MOCK_ARTWORKS se o servidor estiver offline
      })
      .finally(() => {
        setIsLoadingArtworks(false);
      });
  }, []);

  useEffect(() => {
    loadArtworks();
  }, [loadArtworks]);

  useEffect(() => {
    if (!isAuthenticated || userRole !== 'moderador') {
      setModeratorNotifications([]);
      return;
    }

    refreshModeratorNotifications();
    const intervalId = window.setInterval(refreshModeratorNotifications, 15000);
    return () => window.clearInterval(intervalId);
  }, [isAuthenticated, userRole, refreshModeratorNotifications]);

  const isArtworkOwner = (artwork: Artwork): boolean => {
    return Boolean(
      isAuthenticated &&
        userRole === 'artista' &&
        currentUser &&
        artwork.artistId === currentUser.id
    );
  };

  const handleOpenProfile = (userId: string) => {
    setIsCheckoutOpen(false);
    setAccountView(null);
    setIsModeratorOpen(false);
    setIsAdminOpen(false);
    setIsCartOpen(false);
    if (readProfileIdFromHash() !== userId) {
      window.location.hash = `/perfil/${userId}`;
    }
    setProfileUserId(userId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseProfile = () => {
    if (readProfileIdFromHash()) {
      window.history.pushState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    setProfileUserId(null);
  };

  const handleOpenMyProfile = () => {
    if (!currentUser) {
      showToast('Aguarde o carregamento da sua conta e tente novamente.');
      return;
    }
    handleOpenProfile(currentUser.id);
  };

  const handleOpenAuth = () => {
    if (onNavigateToAuth) {
      onNavigateToAuth();
    } else {
      setShowAuthModal(true);
    }
  };

  const handleAuthSuccess = (data: AuthResponse) => {
    setCurrentUser(data.user);
    setUserRole(data.user.role);
    setIsAuthenticated(true);
    setCart(loadUserCart(data.user.id));
    setIsCartOpen(false);
    setShowAuthModal(false);
    setRatingOverrides({});
    loadArtworks();
    showToast(`Bem-vindo(a), ${data.user.name}!`);
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setCurrentUser(null);
    setIsAuthenticated(false);
    setUserRole('comprador');
    setCart([]);
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    setAccountView(null);
    setIsModeratorOpen(false);
    setIsAdminOpen(false);
    setModeratorNotifications([]);
    setRatingOverrides({});
    loadArtworks();
    showToast('Você saiu da sua conta.');
  };

  const handleRoleChange = async (newRole: SelfAssignableRole) => {
    if (newRole === userRole) return;

    try {
      const data = await apiRequest<{
        message: string;
        user: AuthUser;
        token: string;
      }>('/users/me/role', {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });

      localStorage.setItem(TOKEN_KEY, data.token);
      setCurrentUser(data.user);
      setUserRole(data.user.role);
      setProfileRefreshKey((key) => key + 1);

      if (data.user.role !== 'moderador') {
        setIsModeratorOpen(false);
      }

      showToast(data.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao alterar perfil.');
    }
  };

  const handleArtworkCreated = (newArtwork: Artwork) => {
    setArtworks((prev) => {
      const withoutMocks = prev.filter(
        (item) => !MOCK_ARTWORKS.some((mock) => mock.id === item.id)
      );
      return [newArtwork, ...withoutMocks];
    });
    setProfileRefreshKey((key) => key + 1);
    showToast(
      newArtwork.creativeProcess.length > 0
        ? `Obra "${newArtwork.title}" publicada na vitrine e enviada para análise da moderação!`
        : `Obra "${newArtwork.title}" publicada na vitrine! Adicione etapas do processo criativo para solicitar o selo Anti-IA.`
    );
  };

  const handleEvidenceAdded = (updatedArtwork: Artwork) => {
    setArtworks((prev) =>
      prev.map((item) => (item.id === updatedArtwork.id ? updatedArtwork : item))
    );
    setSelectedArtwork((current) =>
      current?.id === updatedArtwork.id ? updatedArtwork : current
    );
    setProfileRefreshKey((key) => key + 1);
    showToast('Evidência adicionada! A obra foi enviada para análise da moderação.');
  };

  const handleConfirmDeleteArtwork = async () => {
    if (!artworkToDelete) return;

    try {
      setIsDeletingArtwork(true);
      const response = await deleteArtwork(artworkToDelete.id);

      setArtworks((prev) =>
        prev.filter((item) => item.id !== artworkToDelete.id)
      );
      updateCart((prev) => removeItemFromCart(prev, artworkToDelete.id));
      setProfileRefreshKey((key) => key + 1);

      if (selectedArtwork?.id === artworkToDelete.id) {
        setSelectedArtwork(null);
      }

      showToast(response.message || 'Obra removida com sucesso.');
      setArtworkToDelete(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao remover a obra.'
      );
    } finally {
      setIsDeletingArtwork(false);
    }
  };

  const filteredArtworks = useMemo(() => {
    const minPrice = parsePriceInput(minPriceInput);
    const maxPrice = parsePriceInput(maxPriceInput);

    return artworks.filter((art) => {
      const matchesSearch =
        art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.artistName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        art.technique.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        selectedCategory === 'Todas' || art.category === selectedCategory;
      const matchesPrice =
        (minPrice === null || art.price >= minPrice) &&
        (maxPrice === null || art.price <= maxPrice);
      const matchesProcess = !onlyDocumentedProcess || art.hasDocumentedProcess;
      const hasSeal =
        art.hasHumanAuthorshipSeal ?? art.moderationStatus === 'approved';
      const matchesSeal = !onlyVerifiedSeal || hasSeal;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesPrice &&
        matchesProcess &&
        matchesSeal
      );
    });
  }, [
    artworks,
    searchQuery,
    selectedCategory,
    minPriceInput,
    maxPriceInput,
    onlyDocumentedProcess,
    onlyVerifiedSeal,
  ]);

  const updateCart = (updater: (prev: CartItem[]) => CartItem[]) => {
    const next = updater(cart);
    setCart(next);
    if (currentUser) {
      saveUserCart(currentUser.id, next);
    }
  };

  const handleAddToCart = (artwork: Artwork) => {
    if (!isAuthenticated) {
      showToast('Faça login ou cadastre-se para adicionar obras ao carrinho.');
      return;
    }
    if (!currentUser) {
      showToast('Aguarde o carregamento da sua conta e tente novamente.');
      return;
    }
    if (artwork.artistId === currentUser.id) {
      showToast('Você não pode adicionar sua própria obra ao carrinho.');
      return;
    }
    if (cart.some((item) => item.artwork.id === artwork.id)) {
      showToast('Esta obra já está no seu carrinho.');
      return;
    }
    updateCart((prev) => addItemToCart(prev, artwork));
    showToast(`"${artwork.title}" adicionada ao carrinho.`);
  };

  const handleRemoveFromCart = (artworkId: string) => {
    updateCart((prev) => removeItemFromCart(prev, artworkId));
  };


  const applyRating = useCallback(
    (artwork: Artwork): Artwork => {
      const override = ratingOverrides[artwork.id];
      return override ? { ...artwork, ...override } : artwork;
    },
    [ratingOverrides]
  );

  const handleRateArtwork = async (artwork: Artwork, value: RatingValue) => {
    if (!isAuthenticated) {
      showToast('Entre na sua conta para avaliar obras.');
      handleOpenAuth();
      return;
    }
    if (MOCK_ARTWORKS.some((mock) => mock.id === artwork.id)) {
      showToast('Obras de demonstração não podem ser avaliadas.');
      return;
    }
    if (currentUser && artwork.artistId === currentUser.id) {
      showToast('Você não pode avaliar sua própria obra.');
      return;
    }
    if (pendingRatingsRef.current.has(artwork.id)) return;

    const current = applyRating(artwork);
    const previous: ArtworkRatingSummary = {
      likesCount: current.likesCount ?? 0,
      dislikesCount: current.dislikesCount ?? 0,
      myRating: current.myRating ?? null,
    };
    const nextRating = previous.myRating === value ? null : value;
    const countDelta = (rating: RatingValue) =>
      (nextRating === rating ? 1 : 0) - (previous.myRating === rating ? 1 : 0);
    const optimistic: ArtworkRatingSummary = {
      likesCount: previous.likesCount + countDelta('like'),
      dislikesCount: previous.dislikesCount + countDelta('dislike'),
      myRating: nextRating,
    };

    const setOverride = (summary: ArtworkRatingSummary) =>
      setRatingOverrides((prev) => ({ ...prev, [artwork.id]: summary }));

    setOverride(optimistic);
    pendingRatingsRef.current.add(artwork.id);
    try {
      const summary = nextRating
        ? await rateArtwork(artwork.id, nextRating)
        : await removeArtworkRating(artwork.id);
      setOverride(summary);
    } catch (err) {
      setOverride(previous);
      showToast(
        err instanceof Error ? err.message : 'Não foi possível registrar sua avaliação.'
      );
    } finally {
      pendingRatingsRef.current.delete(artwork.id);
    }
  };

  const openReport = (subject: ReportSubject) => {
    if (!isAuthenticated) {
      showToast('Entre na sua conta para enviar uma denúncia.');
      handleOpenAuth();
      return;
    }
    if (MOCK_ARTWORKS.some((mock) => mock.id === subject.id)) {
      showToast('Obras de demonstração não podem ser denunciadas.');
      return;
    }
    setReportSubject(subject);
  };

  const handleReportArtwork = (artwork: Artwork) => {
    setSelectedArtwork(null);
    openReport({
      type: 'artwork',
      id: artwork.id,
      title: artwork.title,
      imageUrl: artwork.imageUrl,
      subtitle: `por ${artwork.artistName} (${artwork.artistHandle})`,
    });
  };

  const handleReportUser = (profile: UserProfile) => {
    openReport({
      type: 'user',
      id: profile.id,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      handle: profile.handle,
    });
  };

  const scrollToCatalog = () => {
    document
      .getElementById('vitrine-filtros')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenModerator = async (
    submissionId?: string,
    notificationId?: string
  ) => {
    if (!isAuthenticated || userRole !== 'moderador') {
      showToast('Apenas contas de moderador acessam o painel de moderação.');
      return;
    }

    if (notificationId) {
      setModeratorNotifications((prev) =>
        prev.map((item) =>
          item.id === notificationId ? { ...item, isRead: true } : item
        )
      );
      markNotificationAsRead(notificationId).catch(() => {});
    }

    setModeratorFocusId(submissionId ?? null);
    setIsModeratorOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMarkAllNotificationsRead = async () => {
    setModeratorNotifications((prev) =>
      prev.map((item) => ({ ...item, isRead: true }))
    );
    try {
      await markAllNotificationsAsRead();
    } catch {
      // Ignora erro pontual
    }
  };

  const handleReviewSuccess = useCallback(
    (updatedSubmission: ModerationSubmission) => {
      setArtworks((prev) =>
        prev.map((art) =>
          art.id === updatedSubmission.id
            ? {
                ...art,
                moderationStatus: updatedSubmission.status,
                moderationNote: updatedSubmission.moderationNote ?? null,
                moderationReasons: updatedSubmission.moderationReasons ?? [],
                reviewedAt: updatedSubmission.reviewedAt ?? null,
                hasHumanAuthorshipSeal: updatedSubmission.status === 'approved',
              }
            : art
        )
      );
    },
    []
  );

  const cartTotal = cart.reduce(
    (acc, item) => acc + item.artwork.price,
    0
  );
  const cartCount = cart.length;

  if (showAuthModal) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  if (isModeratorOpen) {
    return (
      <>
        <Toast message={toastMessage} />
        <ModeratorPage
          initialSubmissionId={moderatorFocusId}
          onBackToHome={() => {
            setIsModeratorOpen(false);
            refreshModeratorNotifications();
          }}
          onShowToast={showToast}
          onReviewSuccess={handleReviewSuccess}
          onNotificationsChange={setModeratorNotifications}
          onOpenProfile={handleOpenProfile}
        />
      </>
    );
  }

  if (isAdminOpen) {
    return (
      <>
        <Toast message={toastMessage} />
        <AdminPage
          onBackToHome={() => setIsAdminOpen(false)}
          onShowToast={showToast}
        />
      </>
    );
  }

  if (accountView === 'plan') {
    return (
      <>
        <Toast message={toastMessage} />
        <PlanPage onBack={() => setAccountView(null)} onShowToast={showToast} />
      </>
    );
  }

  if (accountView === 'stats') {
    return <StatsPage onBack={() => setAccountView(null)} />;
  }

  if (accountView === 'orders') {
    return (
      <>
        <Toast message={toastMessage} />
        <OrdersPage
          isArtist={userRole === 'artista'}
          onBack={() => setAccountView(null)}
          onShowToast={showToast}
        />
      </>
    );
  }

  if (isCheckoutOpen) {
    return (
      <CheckoutPage
        items={cart}
        total={cartTotal}
        currentUser={currentUser}
        onBackToHome={() => setIsCheckoutOpen(false)}
        onRemoveItem={handleRemoveFromCart}
        onPaymentSuccess={(order) => {
          updateCart(() => []);
          loadArtworks();
          showToast(`Pedido ${order.orderNumber} confirmado (simulação)!`);
        }}
      />
    );
  }

  return (
    <div id="top" className="framer-page d-flex flex-column">
      <Toast message={toastMessage} />

      <HomeNavbar
        isAuthenticated={isAuthenticated}
        userName={currentUser?.name ?? null}
        userAvatarUrl={currentUser ? resolveUserAvatar(currentUser) : null}
        userRole={userRole}
        searchQuery={searchQuery}
        cartCount={cartCount}
        moderatorNotifications={moderatorNotifications}
        onSearchChange={setSearchQuery}
        onLogin={handleOpenAuth}
        onLogout={handleLogout}
        onRoleChange={handleRoleChange}
        onNewArtworkClick={() => {
          if (!isAuthenticated) {
            handleOpenAuth();
            return;
          }
          if (userRole !== 'artista') {
            showToast('Altere seu perfil para Artista para publicar obras.');
            return;
          }
          setIsNewArtworkOpen(true);
        }}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenModerator={handleOpenModerator}
        onOpenAdmin={() => {
          setIsAdminOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        onOpenMyProfile={handleOpenMyProfile}
        onOpenAccountView={(view) => {
          setAccountView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {profileUserId ? (
        <ProfilePage
          key={profileUserId}
          userId={profileUserId}
          isAuthenticated={isAuthenticated}
          refreshKey={profileRefreshKey}
          isArtworkOwner={isArtworkOwner}
          onBack={handleCloseProfile}
          onRequireAuth={handleOpenAuth}
          onShowToast={showToast}
          onOpenArtwork={setSelectedArtwork}
          onRateArtwork={handleRateArtwork}
          applyRating={applyRating}
          onAddToCart={handleAddToCart}
          onDeleteRequest={setArtworkToDelete}
          onProfileUpdated={({ name }) =>
            setCurrentUser((prev) => (prev ? { ...prev, name } : prev))
          }
          onReportUser={handleReportUser}
        />
      ) : (
        <>
          <HeroBanner
            isAuthenticated={isAuthenticated}
            onExploreClick={scrollToCatalog}
            onStartSellingClick={() => {
              if (!isAuthenticated) {
                handleOpenAuth();
                return;
              }
              handleRoleChange('artista');
            }}
          />

          <main className="container py-5 flex-grow-1">
            <CatalogFilters
              selectedCategory={selectedCategory}
              minPriceInput={minPriceInput}
              maxPriceInput={maxPriceInput}
              onlyDocumentedProcess={onlyDocumentedProcess}
              onlyVerifiedSeal={onlyVerifiedSeal}
              onSelectCategory={setSelectedCategory}
              onMinPriceInputChange={setMinPriceInput}
              onMaxPriceInputChange={setMaxPriceInput}
              onToggleDocumentedProcess={setOnlyDocumentedProcess}
              onToggleVerifiedSeal={setOnlyVerifiedSeal}
            />

            <div className="d-flex align-items-center justify-content-between mb-4">
              <h2 className="h4 framer-serif fw-bold mb-0">Vitrine de Obras</h2>
              <span className="small text-secondary">
                {isLoadingArtworks
                  ? 'Carregando obras...'
                  : `${filteredArtworks.length} ${
                      filteredArtworks.length === 1
                        ? 'obra encontrada'
                        : 'obras encontradas'
                    }`}
              </span>
            </div>

            {filteredArtworks.length === 0 ? (
              <div className="text-center py-5 bg-white rounded-4 border border-framer-subtle">
                <p className="fw-semibold mb-1">
                  Nenhuma obra corresponde aos filtros selecionados.
                </p>
                <small className="text-secondary d-block mb-3">
                  Tente ajustar a categoria ou ampliar a faixa de preço.
                </small>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('Todas');
                    setMinPriceInput('');
                    setMaxPriceInput('');
                    setOnlyDocumentedProcess(false);
                    setOnlyVerifiedSeal(false);
                  }}
                  className="btn btn-sm btn-framer rounded-pill px-4"
                >
                  Limpar Filtros
                </button>
              </div>
            ) : (
              <div className="row g-4">
                {filteredArtworks.map((artwork) => (
                  <div key={artwork.id} className="col-12 col-sm-6 col-lg-3">
                    <ArtworkCard
                      artwork={applyRating(artwork)}
                      isOwner={isArtworkOwner(artwork)}
                      onOpenArtwork={setSelectedArtwork}
                      onRate={handleRateArtwork}
                      onAddToCart={handleAddToCart}
                      onDeleteRequest={setArtworkToDelete}
                      onOpenArtist={handleOpenProfile}
                    />
                  </div>
                ))}
              </div>
            )}
          </main>
        </>
      )}

      <NewArtworkModal
        isOpen={isNewArtworkOpen}
        onClose={() => setIsNewArtworkOpen(false)}
        onSuccess={handleArtworkCreated}
      />

      <CreativeProcessModal
        artwork={selectedArtwork ? applyRating(selectedArtwork) : null}
        isOwner={selectedArtwork ? isArtworkOwner(selectedArtwork) : false}
        onClose={() => setSelectedArtwork(null)}
        onRate={handleRateArtwork}
        onAddToCart={handleAddToCart}
        onDeleteRequest={setArtworkToDelete}
        onOpenArtist={handleOpenProfile}
        onReport={handleReportArtwork}
        onEvidenceAdded={handleEvidenceAdded}
      />

      <ReportModal
        subject={reportSubject}
        onClose={() => setReportSubject(null)}
        onSubmitted={showToast}
      />

      <DeleteArtworkModal
        artwork={artworkToDelete}
        isDeleting={isDeletingArtwork}
        onConfirm={handleConfirmDeleteArtwork}
        onCancel={() => setArtworkToDelete(null)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        total={cartTotal}
        onClose={() => setIsCartOpen(false)}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />


      <HomeFooter />
    </div>
  );
}

export default HomePage;
