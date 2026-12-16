export type ArtistPlan = 'gratuito' | 'pro';

export interface PlanRule {
  commissionRate: number;
  maxActiveArtworks: number | null;
  monthlyPrice: number;
}

export interface PlanInfo {
  plan: ArtistPlan;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  activeArtworks: number;
  rules: Record<ArtistPlan, PlanRule>;
  message?: string;
}

export type AccountView = 'plan' | 'orders' | 'stats';
