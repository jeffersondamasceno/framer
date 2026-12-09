import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ReportStatus } from '../types/report';

export function getReportStatusMeta(status: ReportStatus) {
  switch (status) {
    case 'resolved':
      return {
        label: 'Procedente',
        badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle',
        icon: CheckCircle2,
      };
    case 'dismissed':
      return {
        label: 'Improcedente',
        badgeClass: 'bg-light text-secondary border border-framer-subtle',
        icon: XCircle,
      };
    case 'pending':
    default:
      return {
        label: 'Pendente',
        badgeClass: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
        icon: Clock,
      };
  }
}
