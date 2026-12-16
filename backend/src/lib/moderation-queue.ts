import type { ModerationStatus } from '@prisma/client';
import { PRIORITY_AFTER_DAYS, type ArtistPlan } from './plans';

export type QueueEntry = {
  status: ModerationStatus;
  submittedAt: Date;
  artistPlan: ArtistPlan;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function isPrioritized(entry: QueueEntry, now: Date): boolean {
  return (
    entry.artistPlan === 'pro' ||
    now.getTime() - entry.submittedAt.getTime() > PRIORITY_AFTER_DAYS * DAY_MS
  );
}

export function sortModerationQueue<T extends QueueEntry>(entries: T[], now: Date): T[] {
  const time = (e: T) => e.submittedAt.getTime();
  const pending = entries.filter((e) => e.status === 'pending');
  const others = entries.filter((e) => e.status !== 'pending');
  const prioritized = pending.filter((e) => isPrioritized(e, now)).sort((a, b) => time(a) - time(b));
  const regular = pending.filter((e) => !isPrioritized(e, now)).sort((a, b) => time(a) - time(b));
  others.sort((a, b) => time(b) - time(a));
  return [...prioritized, ...regular, ...others];
}
