import type { Artwork } from './artwork';

export type ProfileRole = 'comprador' | 'artista' | 'moderador' | 'administrador';

export interface ArtistProfileStats {
  artworksCount: number;
  verifiedCount: number;
  documentedCount: number;
  categories: string[];
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  role: ProfileRole;
  memberSince: string;
  followersCount: number;
  followingCount: number;
  isOwnProfile: boolean;
  isFollowing: boolean;
  isPrivate: boolean;
  email?: string;
  bio?: string | null;
  artworks?: Artwork[];
  stats?: ArtistProfileStats;
}

export interface FollowResponse {
  message: string;
  isFollowing: boolean;
  followersCount: number;
  followingCount: number;
}
