import { apiRequest } from './api';
import type {
  Artwork,
  ArtworkRatingSummary,
  RatingValue,
} from '../types/artwork';

export async function listArtworks(): Promise<Artwork[]> {
  const { artworks } = await apiRequest<{ artworks: Artwork[] }>('/artworks');
  return artworks;
}

export async function deleteArtwork(artworkId: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/artworks/${artworkId}`, {
    method: 'DELETE',
  });
}

export async function rateArtwork(
  artworkId: string,
  value: RatingValue
): Promise<ArtworkRatingSummary> {
  return apiRequest<ArtworkRatingSummary>(`/artworks/${artworkId}/rating`, {
    method: 'PUT',
    body: JSON.stringify({ value }),
  });
}

export async function removeArtworkRating(
  artworkId: string
): Promise<ArtworkRatingSummary> {
  return apiRequest<ArtworkRatingSummary>(`/artworks/${artworkId}/rating`, {
    method: 'DELETE',
  });
}
