import type { ModerationStatus } from './moderation';

export interface CreativeProcessStep {
  id: string;
  title: string;
  description: string;
  type: 'sketch' | 'wip' | 'video';
  timestamp: string;
  mediaUrl: string;
}

export type RatingValue = 'like' | 'dislike';

export interface ArtworkRatingSummary {
  likesCount: number;
  dislikesCount: number;
  myRating: RatingValue | null;
}

export interface Artwork {
  id: string;
  title: string;
  description: string;
  category: string;
  technique: string;
  dimensions: string;
  price: number;
  imageUrl: string;
  isAvailable?: boolean;
  artistId?: string;
  artistName: string;
  artistAvatar: string;
  artistHandle: string;
  hasDocumentedProcess: boolean;
  creativeProcess: CreativeProcessStep[];
  moderationStatus?: ModerationStatus;
  moderationNote?: string | null;
  moderationReasons?: string[];
  reviewedAt?: string | null;
  hasHumanAuthorshipSeal?: boolean;
  likesCount?: number;
  dislikesCount?: number;
  myRating?: RatingValue | null;
}

export interface CartItem {
  artwork: Artwork;
  quantity: number;
}
