import { CheckCircle2, Clock, ShieldAlert, XCircle } from 'lucide-react';
import type { ModerationStatus } from '../types/moderation';

export function getModerationStatusMeta(status: ModerationStatus) {
  switch (status) {
    case 'approved':
      return {
        label: 'Aprovada',
        badgeClass: 'bg-success-subtle text-success border border-success-subtle',
        icon: CheckCircle2,
      };
    case 'rejected':
      return {
        label: 'Rejeitada',
        badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle',
        icon: XCircle,
      };
    case 'changes_requested':
      return {
        label: 'Mais Provas',
        badgeClass:
          'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        icon: ShieldAlert,
      };
    case 'pending':
    default:
      return {
        label: 'Pendente',
        badgeClass: 'bg-framer-surface text-framer border border-framer-subtle',
        icon: Clock,
      };
  }
}
