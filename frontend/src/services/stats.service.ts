import { apiRequest } from './api';
import type { ArtistStats } from '../types/stats';

export async function getMyStats(): Promise<ArtistStats> {
  return apiRequest<ArtistStats>('/users/me/stats');
}
