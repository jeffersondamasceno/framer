import { apiRequest } from './api';
import type { Artwork } from '../types/artwork';

export async function listArtworks(): Promise<Artwork[]> {
  const { artworks } = await apiRequest<{ artworks: Artwork[] }>('/artworks');
  return artworks;
}

export async function deleteArtwork(artworkId: string): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/artworks/${artworkId}`, {
    method: 'DELETE',
  });
}