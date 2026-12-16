import { apiRequest } from './api';
import type { PlanInfo } from '../types/plan';

export async function getMyPlan(): Promise<PlanInfo> {
  return apiRequest<PlanInfo>('/users/me/plan');
}

export async function subscribePro(): Promise<PlanInfo> {
  return apiRequest<PlanInfo>('/users/me/plan/subscribe', { method: 'POST' });
}

export async function cancelPro(): Promise<PlanInfo> {
  return apiRequest<PlanInfo>('/users/me/plan/cancel', { method: 'POST' });
}
