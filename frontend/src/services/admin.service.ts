import { apiRequest } from './api';
import type { CreateModeratorInput, Moderator, ModeratorList } from '../types/admin';

export async function listModerators(): Promise<ModeratorList> {
  return apiRequest<ModeratorList>('/admin/moderators');
}

export async function createModerator(
  input: CreateModeratorInput
): Promise<{ message: string; moderator: Moderator }> {
  return apiRequest('/admin/moderators', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function setModeratorActive(
  moderatorId: string,
  isActive: boolean
): Promise<{ message: string; moderator: Moderator }> {
  return apiRequest(`/admin/moderators/${encodeURIComponent(moderatorId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}
