import { apiRequest, type AuthUser } from './api';
import type { FollowResponse, UserProfile } from '../types/profile';

export async function getUserProfile(userId: string): Promise<UserProfile> {
  const { profile } = await apiRequest<{ profile: UserProfile }>(
    `/users/${encodeURIComponent(userId)}/profile`
  );
  return profile;
}

export async function followUser(userId: string): Promise<FollowResponse> {
  return apiRequest<FollowResponse>(`/users/${encodeURIComponent(userId)}/follow`, {
    method: 'POST',
  });
}

export async function unfollowUser(userId: string): Promise<FollowResponse> {
  return apiRequest<FollowResponse>(`/users/${encodeURIComponent(userId)}/follow`, {
    method: 'DELETE',
  });
}

export async function updateMyProfile(data: {
  name?: string;
  bio?: string | null;
}): Promise<{ message: string; user: AuthUser & { bio: string | null } }> {
  return apiRequest('/users/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}
