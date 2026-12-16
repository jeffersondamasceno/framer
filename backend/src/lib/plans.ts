import type { ArtistPlan } from '@prisma/client';

export type { ArtistPlan };

export type PlanState = {
  plan: ArtistPlan;
  planPeriodEnd: Date | null;
  planCancelAtPeriodEnd: boolean;
};

export const PLAN_RULES: Record<
  ArtistPlan,
  { commissionRate: number; maxActiveArtworks: number | null; monthlyPrice: number }
> = {
  gratuito: { commissionRate: 0.15, maxActiveArtworks: 10, monthlyPrice: 0 },
  pro: { commissionRate: 0.1, maxActiveArtworks: null, monthlyPrice: 24.9 },
};

export const PLAN_STATE_SELECT = {
  plan: true,
  planPeriodEnd: true,
  planCancelAtPeriodEnd: true,
} as const;

export const PRIORITY_AFTER_DAYS = 3;

export function getEffectivePlan(state: PlanState, now: Date): ArtistPlan {
  if (state.plan !== 'pro') return 'gratuito';
  if (!state.planCancelAtPeriodEnd) return 'pro';
  if (state.planPeriodEnd && now < state.planPeriodEnd) return 'pro';
  return 'gratuito';
}

export function addOneMonth(date: Date): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const lastDayOfNextMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const result = new Date(date);
  result.setUTCDate(1);
  result.setUTCMonth(month);
  result.setUTCDate(Math.min(date.getUTCDate(), lastDayOfNextMonth));
  return result;
}

export function currentPeriodEnd(state: PlanState, now: Date): Date | null {
  if (getEffectivePlan(state, now) !== 'pro' || !state.planPeriodEnd) return null;
  let end = state.planPeriodEnd;
  while (end <= now) end = addOneMonth(end);
  return end;
}

export function canPublishArtwork(plan: ArtistPlan, activeCount: number): boolean {
  const max = PLAN_RULES[plan].maxActiveArtworks;
  return max === null || activeCount < max;
}

export function artworkLimitMessage(): string {
  return `Você atingiu o limite de ${PLAN_RULES.gratuito.maxActiveArtworks} obras ativas do plano Gratuito. Assine o Pro ou desative uma obra para publicar outra.`;
}
