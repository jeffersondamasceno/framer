import type { CreativeProcessStep } from './artwork';

export type ModerationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'changes_requested';

export type QueueStatusFilter = 'all' | ModerationStatus;

export interface ModerationSubmission {
  id: string;
  title: string;
  description: string;
  category: string;
  technique: string;
  dimensions: string;
  price: number;
  imageUrl: string;
  artistName: string;
  artistHandle: string;
  artistAvatar: string;
  submittedAt: string;
  submittedRelative: string;
  status: ModerationStatus;
  isUnread: boolean;
  creativeProcess: CreativeProcessStep[];
  verdictSummary?: string;
  reviewedAt?: string;
}

export interface ModeratorNotification {
  id: string;
  submissionId: string;
  artworkTitle: string;
  artistName: string;
  artistHandle: string;
  thumbnailUrl: string;
  stepsCount: number;
  createdAt: string;
  isRead: boolean;
  message: string;
}
