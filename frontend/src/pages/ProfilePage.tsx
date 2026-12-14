import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  Flag,
  Layers,
  Lock,
  Mail,
  Palette,
  Pencil,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';

import ArtworkCard from '../components/home/ArtworkCard';
import type { Artwork, RatingValue } from '../types/artwork';
import type { ProfileRole, UserProfile } from '../types/profile';
import {
  followUser,
  getUserProfile,
  unfollowUser,
  updateMyProfile,
} from '../services/user.service';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import '../styles/profile.css';

interface ProfilePageProps {
  userId: string;
  isAuthenticated: boolean;
  refreshKey: number;
  isArtworkOwner: (artwork: Artwork) => boolean;
  onBack: () => void;
  onRequireAuth: () => void;
  onShowToast: (message: string) => void;
  onOpenArtwork: (artwork: Artwork) => void;
  onRateArtwork: (artwork: Artwork, value: RatingValue) => void;
  applyRating: (artwork: Artwork) => Artwork;
  onAddToCart: (artwork: Artwork) => void;
  onDeleteRequest: (artwork: Artwork) => void;
  onProfileUpdated?: (data: { name: string }) => void;
  onReportUser?: (profile: UserProfile) => void;
}

const ROLE_LABELS: Record<ProfileRole, string> = {
  comprador: 'Comprador',
  artista: 'Artista',
  moderador: 'Moderador',
  administrador: 'Administrador',
};

function formatCount(value: number, singular: string, plural: string) {
  return `${value.toLocaleString('pt-BR')} ${value === 1 ? singular : plural}`;
}

function formatMemberSince(isoDate: string) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

function ProfilePage({
  userId,
  isAuthenticated,
  refreshKey,
  isArtworkOwner,
  onBack,
  onRequireAuth,
  onShowToast,
  onOpenArtwork,
  onRateArtwork,
  applyRating,
  onAddToCart,
  onDeleteRequest,
  onProfileUpdated,
  onReportUser,
}: ProfilePageProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFollowPending, setIsFollowPending] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useDocumentTitle(
    profile
      ? `${profile.name} (${profile.handle})`
      : isLoading
        ? 'Carregando perfil...'
        : 'Perfil não encontrado'
  );

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    setLoadError(null);

    getUserProfile(userId)
      .then((data) => {
        if (isActive) setProfile(data);
      })
      .catch((err) => {
        if (!isActive) return;
        setProfile(null);
        setLoadError(
          err instanceof Error ? err.message : 'Não foi possível carregar o perfil.'
        );
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [userId, isAuthenticated, refreshKey]);

  const handleToggleFollow = async () => {
    if (!profile) return;
    if (!isAuthenticated) {
      onShowToast('Entre na sua conta para seguir perfis.');
      onRequireAuth();
      return;
    }

    setIsFollowPending(true);
    try {
      const result = profile.isFollowing
        ? await unfollowUser(profile.id)
        : await followUser(profile.id);

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: result.isFollowing,
              followersCount: result.followersCount,
              followingCount: result.followingCount,
            }
          : prev
      );
      onShowToast(result.message);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Erro ao atualizar seguimento.');
    } finally {
      setIsFollowPending(false);
    }
  };

  const startEditing = () => {
    if (!profile) return;
    setDraftName(profile.name);
    setDraftBio(profile.bio ?? '');
    setIsEditing(true);
  };

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profile) return;

    setIsSaving(true);
    try {
      const { message, user } = await updateMyProfile({
        name: draftName.trim(),
        bio: draftBio.trim() || null,
      });
      setProfile((prev) =>
        prev ? { ...prev, name: user.name, bio: user.bio } : prev
      );
      onProfileUpdated?.({ name: user.name });
      onShowToast(message);
      setIsEditing(false);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Erro ao salvar perfil.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading && !profile) {
    return (
      <main className="container py-5 flex-grow-1">
        <div className="framer-profile-header bg-white rounded-4 border border-framer-subtle overflow-hidden">
          <div className="framer-profile-cover" />
          <div className="p-4 d-flex align-items-center gap-3">
            <div className="framer-profile-skeleton rounded-circle" style={{ width: 96, height: 96 }} />
            <div className="flex-grow-1">
              <div className="framer-profile-skeleton rounded mb-2" style={{ width: '40%', height: 22 }} />
              <div className="framer-profile-skeleton rounded" style={{ width: '25%', height: 14 }} />
            </div>
          </div>
        </div>
        <p className="text-secondary small text-center mt-4" role="status">
          Carregando perfil...
        </p>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="container py-5 flex-grow-1">
        <div className="text-center py-5 bg-white rounded-4 border border-framer-subtle">
          <p className="fw-semibold mb-1">Perfil indisponível</p>
          <small className="text-secondary d-block mb-3">
            {loadError ?? 'Não encontramos este usuário.'}
          </small>
          <button
            type="button"
            onClick={onBack}
            className="btn btn-sm btn-framer rounded-pill px-4"
          >
            Voltar para a vitrine
          </button>
        </div>
      </main>
    );
  }

  const isArtist = profile.role === 'artista';
  const memberSince = formatMemberSince(profile.memberSince);
  const artworks = profile.artworks ?? [];
  const stats = profile.stats;

  return (
    <main className="container py-4 py-md-5 flex-grow-1">
      <button
        type="button"
        onClick={onBack}
        className="btn btn-sm btn-link text-secondary text-decoration-none px-0 mb-3 d-inline-flex align-items-center gap-1"
      >
        <ArrowLeft size={16} />
        Voltar para a vitrine
      </button>

      <section
        className="framer-profile-header bg-white rounded-4 border border-framer-subtle overflow-hidden mb-4"
        aria-labelledby="profile-name"
      >
        <div className={`framer-profile-cover ${isArtist ? 'is-artist' : ''}`} />

        <div className="px-3 px-md-4 pb-4">
          <div className="d-flex flex-column flex-md-row align-items-center align-items-md-end gap-3">
            <img
              src={profile.avatarUrl}
              alt={`Foto de ${profile.name}`}
              className="framer-profile-avatar rounded-circle object-fit-cover"
            />

            <div className="flex-grow-1 text-center text-md-start">
              <div className="d-flex flex-wrap align-items-center justify-content-center justify-content-md-start gap-2 mb-1">
                <h1 id="profile-name" className="h3 framer-serif fw-bold mb-0">
                  {profile.name}
                </h1>
                <span
                  className={`badge rounded-pill px-2.5 py-1 fw-semibold ${
                    isArtist
                      ? 'bg-framer text-white'
                      : 'bg-framer-surface text-dark border border-framer-subtle'
                  }`}
                  style={{ fontSize: '0.72rem' }}
                >
                  {isArtist && <Palette size={12} className="me-1" />}
                  {ROLE_LABELS[profile.role]}
                </span>
                {profile.isPrivate && (
                  <span
                    className="badge rounded-pill bg-light text-secondary border border-framer-subtle px-2.5 py-1 d-inline-flex align-items-center gap-1"
                    style={{ fontSize: '0.72rem' }}
                  >
                    <Lock size={11} />
                    Perfil privado
                  </span>
                )}
              </div>
              <p className="text-secondary small mb-0">
                {profile.handle}
                {memberSince && (
                  <span className="ms-2 d-inline-flex align-items-center gap-1">
                    <CalendarDays size={13} />
                    Na Framer desde {memberSince}
                  </span>
                )}
              </p>
            </div>

            <div className="d-flex gap-2">
              {profile.isOwnProfile ? (
                !isEditing && (
                  <button
                    type="button"
                    onClick={startEditing}
                    className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
                  >
                    <Pencil size={14} />
                    Editar perfil
                  </button>
                )
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    disabled={isFollowPending}
                    aria-pressed={profile.isFollowing}
                    className={`btn btn-sm rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1 framer-follow-btn ${
                      profile.isFollowing ? 'btn-framer-outline is-following' : 'btn-framer'
                    }`}
                  >
                    {profile.isFollowing ? <UserCheck size={15} /> : <UserPlus size={15} />}
                    <span className="framer-follow-label">
                      {profile.isFollowing ? 'Seguindo' : 'Seguir'}
                    </span>
                    {profile.isFollowing && (
                      <span className="framer-unfollow-label">Deixar de seguir</span>
                    )}
                  </button>
                  {onReportUser && (
                    <button
                      type="button"
                      onClick={() => onReportUser(profile)}
                      className="btn btn-sm btn-light rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1 text-secondary"
                      title={`Denunciar ${profile.name}`}
                    >
                      <Flag size={14} />
                      <span className="d-none d-sm-inline">Denunciar</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <dl className="framer-profile-stats d-flex justify-content-center justify-content-md-start gap-4 mt-4 mb-0">
            {isArtist && stats && (
              <div>
                <dt>Obras</dt>
                <dd>{stats.artworksCount.toLocaleString('pt-BR')}</dd>
              </div>
            )}
            <div>
              <dt>Seguidores</dt>
              <dd>{profile.followersCount.toLocaleString('pt-BR')}</dd>
            </div>
            <div>
              <dt>Seguindo</dt>
              <dd>{profile.followingCount.toLocaleString('pt-BR')}</dd>
            </div>
          </dl>
        </div>
      </section>

      {profile.isOwnProfile && isEditing && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white rounded-4 border border-framer-subtle p-4 mb-4"
        >
          <h2 className="h6 fw-bold mb-3">Editar perfil</h2>
          <div className="mb-3">
            <label htmlFor="profile-edit-name" className="form-label small fw-semibold">
              Nome
            </label>
            <input
              id="profile-edit-name"
              className="form-control"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              minLength={2}
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="profile-edit-bio" className="form-label small fw-semibold">
              Bio
            </label>
            <textarea
              id="profile-edit-bio"
              className="form-control"
              rows={3}
              maxLength={280}
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              placeholder={
                isArtist
                  ? 'Conte sobre sua trajetória, técnicas e inspirações.'
                  : 'Uma breve descrição sobre você.'
              }
            />
            <div className="d-flex justify-content-between mt-1">
              <small className="text-secondary">
                {isArtist
                  ? 'Visível para todos que acessarem seu perfil.'
                  : 'Visível apenas para você enquanto seu perfil não for de artista.'}
              </small>
              <small className="text-secondary">{draftBio.length}/280</small>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="btn btn-sm btn-light rounded-pill px-3"
              disabled={isSaving}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-sm btn-framer rounded-pill px-4 fw-semibold"
              disabled={isSaving}
            >
              {isSaving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      )}

      {profile.isPrivate ? (
        <section className="text-center py-5 px-3 bg-white rounded-4 border border-framer-subtle">
          <span className="framer-profile-lock d-inline-flex align-items-center justify-content-center rounded-circle mb-3">
            <Lock size={22} />
          </span>
          <h2 className="h5 fw-bold mb-1">Este perfil é privado</h2>
          <p className="small text-secondary mb-0 mx-auto" style={{ maxWidth: 420 }}>
            {profile.name} participa da Framer como {ROLE_LABELS[profile.role].toLowerCase()}.
            Coleções, compras e demais atividades ficam visíveis apenas para o próprio
            usuário.
          </p>
        </section>
      ) : (
        <div className="row g-4">
          <aside className="col-lg-4">
            <div className="bg-white rounded-4 border border-framer-subtle p-4 mb-4">
              <h2 className="h6 fw-bold mb-2">Sobre</h2>
              {profile.bio ? (
                <p className="small text-secondary mb-0 framer-profile-bio">{profile.bio}</p>
              ) : (
                <p className="small text-secondary fst-italic mb-0">
                  {profile.isOwnProfile
                    ? 'Você ainda não escreveu uma bio.'
                    : 'Este artista ainda não escreveu uma bio.'}
                </p>
              )}

              {profile.isOwnProfile && profile.email && (
                <div className="mt-3 pt-3 border-top border-framer-subtle small">
                  <div className="d-flex align-items-center gap-2 text-secondary">
                    <Mail size={14} />
                    <span className="text-truncate">{profile.email}</span>
                  </div>
                  <small className="d-block text-secondary mt-1" style={{ fontSize: '0.72rem' }}>
                    Somente você vê seu e-mail.
                  </small>
                </div>
              )}
            </div>

            {isArtist && stats && (
              <div className="bg-white rounded-4 border border-framer-subtle p-4">
                <h2 className="h6 fw-bold mb-3">Procedência das obras</h2>
                <div className="d-flex align-items-start gap-2 small mb-2">
                  <ShieldCheck size={16} className="text-success flex-shrink-0 mt-1" />
                  <span>
                    <strong>{stats.verifiedCount}</strong> de {stats.artworksCount}{' '}
                    {stats.artworksCount === 1 ? 'obra possui' : 'obras possuem'} o selo de
                    provável autoria humana.
                  </span>
                </div>
                <div className="d-flex align-items-start gap-2 small">
                  <Layers size={16} className="text-framer flex-shrink-0 mt-1" />
                  <span>
                    {formatCount(
                      stats.documentedCount,
                      'obra com processo criativo documentado.',
                      'obras com processo criativo documentado.'
                    )}
                  </span>
                </div>

                {stats.categories.length > 0 && (
                  <>
                    <h3 className="small fw-bold text-secondary text-uppercase mt-4 mb-2" style={{ letterSpacing: '0.08em', fontSize: '0.7rem' }}>
                      Categorias
                    </h3>
                    <div className="d-flex flex-wrap gap-1">
                      {stats.categories.map((category) => (
                        <span
                          key={category}
                          className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle fw-medium px-2.5 py-1"
                        >
                          {category}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {!isArtist && profile.isOwnProfile && (
              <div className="bg-framer-surface rounded-4 border border-framer-subtle p-4 small">
                <div className="fw-bold d-flex align-items-center gap-1 mb-1">
                  <Lock size={14} />
                  Seu perfil é privado
                </div>
                <p className="text-secondary mb-0">
                  Outras pessoas veem apenas seu nome, foto, @ e número de seguidores e
                  seguindo. Ao se tornar artista, sua bio e suas obras passam a ser públicas.
                </p>
              </div>
            )}
          </aside>

          <section className="col-lg-8" aria-labelledby="profile-artworks-title">
            {isArtist ? (
              <>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h2 id="profile-artworks-title" className="h5 framer-serif fw-bold mb-0">
                    {profile.isOwnProfile ? 'Suas obras' : `Obras de ${profile.name}`}
                  </h2>
                  <span className="small text-secondary">
                    {formatCount(artworks.length, 'obra', 'obras')}
                  </span>
                </div>

                {artworks.length === 0 ? (
                  <div className="text-center py-5 bg-white rounded-4 border border-framer-subtle">
                    <p className="fw-semibold mb-1">Nenhuma obra publicada ainda.</p>
                    <small className="text-secondary">
                      {profile.isOwnProfile
                        ? 'Use "Publicar Obra" no menu para começar seu portfólio.'
                        : 'Siga este artista para acompanhar as próximas publicações.'}
                    </small>
                  </div>
                ) : (
                  <div className="row g-4">
                    {artworks.map((artwork) => (
                      <div key={artwork.id} className="col-12 col-sm-6 col-xl-4">
                        <ArtworkCard
                          artwork={applyRating(artwork)}
                          isOwner={isArtworkOwner(artwork)}
                          onOpenArtwork={onOpenArtwork}
                          onRate={onRateArtwork}
                          onAddToCart={onAddToCart}
                          onDeleteRequest={onDeleteRequest}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-5 px-3 bg-white rounded-4 border border-framer-subtle">
                <p className="fw-semibold mb-1">
                  Perfis de {ROLE_LABELS[profile.role].toLowerCase()} não exibem obras.
                </p>
                <small className="text-secondary">
                  Ative o modo Artista no menu para publicar obras e montar seu portfólio
                  público.
                </small>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default ProfilePage;
