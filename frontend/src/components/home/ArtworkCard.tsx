import type { MouseEvent } from 'react';
import { Layers, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import type { Artwork, RatingValue } from '../../types/artwork';
import ArtworkRating from './ArtworkRating';

interface ArtworkCardProps {
  artwork: Artwork;
  isOwner?: boolean;
  onOpenArtwork: (artwork: Artwork) => void;
  onRate: (artwork: Artwork, value: RatingValue) => void;
  onAddToCart: (artwork: Artwork) => void;
  onDeleteRequest?: (artwork: Artwork) => void;
  onOpenArtist?: (artistId: string) => void;
}

function ArtworkCard({
  artwork,
  isOwner = false,
  onOpenArtwork,
  onRate,
  onAddToCart,
  onDeleteRequest,
  onOpenArtist,
}: ArtworkCardProps) {
  const canOpenArtist = Boolean(onOpenArtist && artwork.artistId);

  const hasHumanAuthorshipSeal =
    artwork.hasHumanAuthorshipSeal ?? artwork.moderationStatus === 'approved';

  const runWithoutOpening =
    (action: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      action();
    };

  return (
    <article
      className="framer-card framer-card-clickable h-100 d-flex flex-column"
      onClick={() => onOpenArtwork(artwork)}
    >
      <div className="ratio ratio-4x3 position-relative overflow-hidden bg-framer-surface">
        <img
          src={artwork.imageUrl}
          alt={artwork.title}
          className="framer-card-img w-100 h-100"
        />

        {artwork.hasDocumentedProcess && (
          <span
            className="framer-card-badge-top bg-white bg-opacity-95 border border-framer-subtle rounded-pill px-2.5 py-1 shadow-sm d-inline-flex align-items-center gap-1 fw-semibold text-dark"
            style={{ fontSize: '0.75rem' }}
          >
            <Layers size={13} className="text-framer" />
            <span>{artwork.creativeProcess.length} etapas registradas</span>
          </span>
        )}

        <span
          className="framer-card-badge-bottom badge rounded-pill bg-dark bg-opacity-75 text-white fw-medium px-2.5 py-1"
          style={{ fontSize: '0.72rem' }}
        >
          {artwork.category}
        </span>
      </div>

      <div className="p-3 p-md-4 d-flex flex-column flex-grow-1">
        {canOpenArtist ? (
          <button
            type="button"
            onClick={runWithoutOpening(() => onOpenArtist?.(artwork.artistId!))}
            className="framer-artist-link d-flex align-items-center gap-2 mb-2 small text-secondary fw-medium mw-100"
            title={`Ver perfil de ${artwork.artistName}`}
          >
            <img
              src={artwork.artistAvatar}
              alt=""
              className="rounded-circle object-fit-cover border border-framer-subtle flex-shrink-0"
              style={{ width: '26px', height: '26px' }}
            />
            <span className="text-truncate">{artwork.artistName}</span>
          </button>
        ) : (
          <div className="d-flex align-items-center gap-2 mb-2">
            <img
              src={artwork.artistAvatar}
              alt={artwork.artistName}
              className="rounded-circle object-fit-cover border border-framer-subtle"
              style={{ width: '26px', height: '26px' }}
            />
            <span className="small text-secondary fw-medium text-truncate">
              {artwork.artistName}
            </span>
          </div>
        )}

        {hasHumanAuthorshipSeal && (
          <div className="mb-2">
            <span
              className="badge rounded-pill bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1 px-2.5 py-1 fw-semibold"
              style={{ fontSize: '0.7rem' }}
              title="Avaliada pela moderação: esta obra muito provavelmente não é feita por IA."
            >
              <ShieldCheck size={12} />
              <span>Provável autoria humana (Anti-IA)</span>
            </span>
          </div>
        )}

        <h3 className="h5 framer-serif fw-bold mb-1">
          <button
            type="button"
            className="framer-card-title-btn"
            title={`Ver obra "${artwork.title}"`}
          >
            {artwork.title}
          </button>
        </h3>
        <p className="small text-secondary mb-3 flex-grow-1">
          {artwork.technique} &bull; {artwork.dimensions}
        </p>

        <div className="mb-3">
          <ArtworkRating artwork={artwork} isOwner={isOwner} onRate={onRate} />
        </div>

        <div className="pt-3 border-top border-framer-subtle d-flex align-items-center justify-content-between gap-2">
          <div>
            <small className="d-block text-secondary" style={{ fontSize: '0.7rem' }}>
              Valor da obra
            </small>
            <span className="fw-bold fs-5 text-dark">
              R$ {artwork.price.toFixed(2).replace('.', ',')}
            </span>
          </div>

          <div className="d-flex align-items-center gap-1">
            {isOwner ? (
              <button
                type="button"
                onClick={runWithoutOpening(() => onDeleteRequest?.(artwork))}
                className="btn btn-sm btn-outline-danger rounded-circle p-2 d-inline-flex align-items-center justify-content-center"
                title="Excluir obra"
                aria-label={`Excluir obra ${artwork.title}`}
              >
                <Trash2 size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={runWithoutOpening(() => onAddToCart(artwork))}
                className="btn btn-sm btn-framer rounded-circle p-2 d-inline-flex align-items-center justify-content-center"
                title="Adicionar ao carrinho"
                aria-label={`Adicionar ${artwork.title} ao carrinho`}
              >
                <ShoppingBag size={15} />
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default ArtworkCard;
