import type { CreativeProcessStep } from './artwork';

export type ModerationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'changes_requested';

export type ModerationDecision = 'approved' | 'changes_requested' | 'rejected';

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
  artistId?: string;
  artistName: string;
  artistHandle: string;
  artistAvatar: string;
  submittedAt: string;
  submittedRelative: string;
  status: ModerationStatus;
  isUnread: boolean;
  creativeProcess: CreativeProcessStep[];
  moderationNote?: string | null;
  moderationReasons?: string[];
  moderationChecklist?: string[];
  reviewedAt?: string | null;
  reviewedByName?: string | null;
  hasHumanAuthorshipSeal?: boolean;
}

export interface ModerationCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  changes_requested: number;
  unreadNotifications: number;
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
