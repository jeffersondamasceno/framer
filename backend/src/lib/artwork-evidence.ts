import type { ModerationStatus } from '@prisma/client';

export const EVIDENCE_LOCKED_MESSAGE =
  'Esta obra já possui o selo de autoria humana e não aceita novas evidências.';

export function canAddEvidence(status: ModerationStatus): boolean {
  return status !== 'approved';
}

export const NO_EVIDENCE_TO_REVIEW_MESSAGE =
  'Esta obra não possui etapas do processo criativo para avaliar.';

export function hasEvidenceToReview(stepsCount: number): boolean {
  return stepsCount > 0;
}

export const HAS_EVIDENCE_FILTER = {
  creativeProcess: { some: {} },
} as const;
