import { apiRequest } from './api';
import type {
  Artwork,
  ArtworkRatingSummary,
  CreativeProcessStep,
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

export class EvidenceSavedError extends Error {
  constructor() {
    super(
      'Evidência enviada, mas não foi possível atualizar a tela. Recarregue a página para vê-la.'
    );
  }
}

export interface NewEvidenceInput {
  title: string;
  description: string;
  type: CreativeProcessStep['type'];
  timestamp: string;
  file: File;
}

export async function addArtworkEvidence(
  artworkId: string,
  input: NewEvidenceInput
): Promise<Artwork> {
  const formData = new FormData();
  formData.append('title', input.title.trim());
  formData.append('description', input.description.trim());
  formData.append('type', input.type);
  formData.append('timestamp', input.timestamp.trim());
  formData.append('stepMedia', input.file);

  const { artwork } = await apiRequest<{
    message: string;
    artwork: Artwork | null;
  }>(`/artworks/${artworkId}/steps`, { method: 'POST', body: formData });
  if (artwork) return artwork;

  try {
    const refreshed = await apiRequest<{ artwork: Artwork }>(
      `/artworks/${artworkId}`
    );
    return refreshed.artwork;
  } catch {
    throw new EvidenceSavedError();
  }
}

export async function registerArtworkView(artworkId: string): Promise<void> {
  try {
    await apiRequest<void>(`/artworks/${artworkId}/view`, { method: 'POST' });
  } catch {
    // Visualização é métrica secundária: falhas não devem afetar a navegação.
  }
}
