import { apiRequest } from './api';
import type {
  ModerationReport,
  ReportCounts,
  ReportDecision,
  ReportStatusFilter,
  ReportTargetType,
  ReportTypeFilter,
} from '../types/report';

export interface CreateReportPayload {
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  details?: string;
}

export interface ListReportsResponse {
  reports: ModerationReport[];
  counts: ReportCounts;
}

export interface ResolveReportPayload {
  status: ReportDecision;
  note: string;
  applyToTarget: boolean;
}

export async function createReport(
  payload: CreateReportPayload
): Promise<{ message: string; reportId: string }> {
  return apiRequest('/reports', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listReports(
  status: ReportStatusFilter = 'pending',
  type: ReportTypeFilter = 'all'
): Promise<ListReportsResponse> {
  const params = new URLSearchParams({ status, type });
  return apiRequest<ListReportsResponse>(`/moderation/reports?${params}`);
}

export async function resolveReport(
  reportId: string,
  payload: ResolveReportPayload
): Promise<{ message: string; affected: number }> {
  return apiRequest(`/moderation/reports/${encodeURIComponent(reportId)}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
