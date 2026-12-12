import type { MouseEvent } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import type { Artwork, RatingValue } from '../../types/artwork';

interface ArtworkRatingProps {
  artwork: Artwork;
  isOwner?: boolean;
  size?: 'sm' | 'md';
  onRate: (artwork: Artwork, value: RatingValue) => void;
}

function ArtworkRating({
  artwork,
  isOwner = false,
  size = 'sm',
  onRate,
}: ArtworkRatingProps) {
  const likes = artwork.likesCount ?? 0;
  const dislikes = artwork.dislikesCount ?? 0;
  const myRating = artwork.myRating ?? null;
  const iconSize = size === 'sm' ? 14 : 16;

  const handleClick = (event: MouseEvent, value: RatingValue) => {
    event.stopPropagation();
    if (!isOwner) onRate(artwork, value);
  };

  const options: {
    value: RatingValue;
    count: number;
    Icon: typeof ThumbsUp;
    label: string;
  }[] = [
    { value: 'like', count: likes, Icon: ThumbsUp, label: 'Gostei' },
    { value: 'dislike', count: dislikes, Icon: ThumbsDown, label: 'Não gostei' },
  ];

  return (
    <div
      className={`framer-rating framer-rating-${size}`}
      role="group"
      aria-label="Avaliação da obra"
    >
      {options.map(({ value, count, Icon, label }) => {
        const isActive = myRating === value;
        return (
          <button
            key={value}
            type="button"
            onClick={(event) => handleClick(event, value)}
            disabled={isOwner}
            aria-pressed={isActive}
            aria-label={`${label} (${count})`}
            title={
              isOwner
                ? 'Você não pode avaliar sua própria obra'
                : isActive
                  ? `Remover "${label}"`
                  : label
            }
            className={`framer-rating-btn framer-rating-${value}${
              isActive ? ' is-active' : ''
            }`}
          >
            <Icon size={iconSize} fill={isActive ? 'currentColor' : 'none'} />
            <span>{count.toLocaleString('pt-BR')}</span>
          </button>
        );
      })}
    </div>
  );
}

export default ArtworkRating;
