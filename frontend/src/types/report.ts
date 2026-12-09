import type { ModerationStatus } from './moderation';
import type { ProfileRole } from './profile';

export type ReportTargetType = 'user' | 'artwork';

export type ReportStatus = 'pending' | 'resolved' | 'dismissed';

export type ReportStatusFilter = 'all' | ReportStatus;

export type ReportTypeFilter = 'all' | ReportTargetType;

export type ReportDecision = Exclude<ReportStatus, 'pending'>;

export type ReportSubject =
  | {
      type: 'artwork';
      id: string;
      title: string;
      imageUrl: string;
      subtitle: string;
    }
  | {
      type: 'user';
      id: string;
      name: string;
      avatarUrl: string;
      handle: string;
    };

export interface ReportUser {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
}

export type ReportTarget =
  | {
      kind: 'artwork';
      id: string;
      title: string;
      imageUrl: string;
      category: string;
      moderationStatus: ModerationStatus;
      artistId: string;
      artistName: string;
      artistHandle: string;
      artistAvatar: string;
    }
  | (ReportUser & { kind: 'user'; role: ProfileRole });

export interface ModerationReport {
  id: string;
  targetType: ReportTargetType;
  reason: string;
  details: string | null;
  status: ReportStatus;
  resolutionNote: string | null;
  createdAt: string;
  createdRelative: string;
  resolvedAt: string | null;
  resolvedByName: string | null;
  reporter: ReportUser;
  target: ReportTarget | null;
  pendingReportsOnTarget: number;
}

export interface ReportCounts {
  all: number;
  pending: number;
  resolved: number;
  dismissed: number;
  pendingUser: number;
  pendingArtwork: number;
}
