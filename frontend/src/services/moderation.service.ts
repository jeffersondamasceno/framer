import { apiRequest } from './api';
import type {
  ModerationCounts,
  ModerationDecision,
  ModerationSubmission,
  ModeratorNotification,
  QueueStatusFilter,
} from '../types/moderation';

export interface ListModerationSubmissionsResponse {
  submissions: ModerationSubmission[];
  counts: ModerationCounts;
}

export interface ListNotificationsResponse {
  notifications: ModeratorNotification[];
  unreadCount: number;
}

export interface ReviewSubmissionPayload {
  decision: ModerationDecision;
  note: string;
  reasons: string[];
  checklist: string[];
}

export interface ReviewSubmissionResponse {
  message: string;
  submission: ModerationSubmission;
}

export async function listModerationSubmissions(
  status: QueueStatusFilter = 'all',
  search = ''
): Promise<ListModerationSubmissionsResponse> {
  const params = new URLSearchParams();
  if (status && status !== 'all') {
    params.set('status', status);
  }
  if (search.trim()) {
    params.set('search', search.trim());
  }

  const queryString = params.toString();
  const endpoint = queryString
    ? `/moderation/submissions?${queryString}`
    : '/moderation/submissions';

  return apiRequest<ListModerationSubmissionsResponse>(endpoint);
}

export async function listModeratorNotifications(): Promise<ListNotificationsResponse> {
  return apiRequest<ListNotificationsResponse>('/moderation/notifications');
}

export async function markNotificationAsRead(
  notificationId: string
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `/moderation/notifications/${notificationId}/read`,
    { method: 'PATCH' }
  );
}

export async function markSubmissionNotificationsAsRead(
  submissionId: string
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    `/moderation/submissions/${submissionId}/notifications/read`,
    { method: 'PATCH' }
  );
}

export async function markAllNotificationsAsRead(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/moderation/notifications/read-all', {
    method: 'PATCH',
  });
}

export async function submitModerationReview(
  submissionId: string,
  payload: ReviewSubmissionPayload
): Promise<ReviewSubmissionResponse> {
  return apiRequest<ReviewSubmissionResponse>(
    `/moderation/submissions/${submissionId}/review`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }
  );
}
