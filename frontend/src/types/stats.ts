export interface ArtistStatsTotals {
  views: number;
  likes: number;
  dislikes: number;
  sales: number;
  netRevenue: number;
  releasedRevenue: number;
  conversionRate: number | null;
  followers: number;
}

export interface ArtistArtworkStats {
  id: string;
  title: string;
  imageUrl: string;
  views: number;
  likes: number;
  dislikes: number;
  sold: boolean;
  netAmount: number | null;
}

export interface FollowerPoint {
  date: string;
  total: number;
}

export interface ArtistStats {
  totals: ArtistStatsTotals;
  artworks: ArtistArtworkStats[];
  followersSeries: FollowerPoint[];
}
