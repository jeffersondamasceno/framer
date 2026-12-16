import {
  PLAN_RULES,
  addOneMonth,
  artworkLimitMessage,
  canPublishArtwork,
  currentPeriodEnd,
  getEffectivePlan,
  type PlanState,
} from './plans';

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe('getEffectivePlan', () => {
  it('retorna gratuito para quem está no plano Gratuito', () => {
    const state: PlanState = { plan: 'gratuito', planPeriodEnd: null, planCancelAtPeriodEnd: false };
    expect(getEffectivePlan(state, d('2026-12-15'))).toBe('gratuito');
  });

  it('mantém pro não cancelado mesmo com o período vencido (renovação simulada)', () => {
    const state: PlanState = { plan: 'pro', planPeriodEnd: d('2026-11-10'), planCancelAtPeriodEnd: false };
    expect(getEffectivePlan(state, d('2026-12-15'))).toBe('pro');
  });

  it('mantém pro cancelado até o fim do período', () => {
    const state: PlanState = { plan: 'pro', planPeriodEnd: d('2027-01-10'), planCancelAtPeriodEnd: true };
    expect(getEffectivePlan(state, d('2026-12-15'))).toBe('pro');
  });

  it('volta para gratuito quando o pro cancelado chega ao fim do período', () => {
    const state: PlanState = { plan: 'pro', planPeriodEnd: d('2026-12-15'), planCancelAtPeriodEnd: true };
    expect(getEffectivePlan(state, d('2026-12-15'))).toBe('gratuito');
    expect(getEffectivePlan(state, d('2026-12-20'))).toBe('gratuito');
  });
});

describe('currentPeriodEnd', () => {
  it('avança o fim do período mês a mês até ficar no futuro', () => {
    const state: PlanState = { plan: 'pro', planPeriodEnd: d('2026-11-10'), planCancelAtPeriodEnd: false };
    expect(currentPeriodEnd(state, d('2026-12-15'))).toEqual(d('2027-01-10'));
  });

  it('retorna null para o plano efetivo gratuito', () => {
    const state: PlanState = { plan: 'gratuito', planPeriodEnd: null, planCancelAtPeriodEnd: false };
    expect(currentPeriodEnd(state, d('2026-12-15'))).toBeNull();
  });

  it('retorna null para pro cancelado cujo período acabou', () => {
    const state: PlanState = { plan: 'pro', planPeriodEnd: d('2026-12-01'), planCancelAtPeriodEnd: true };
    expect(currentPeriodEnd(state, d('2026-12-15'))).toBeNull();
  });
});

describe('addOneMonth', () => {
  it('mantém o mesmo dia no mês seguinte', () => {
    expect(addOneMonth(d('2026-11-10'))).toEqual(d('2026-12-10'));
  });

  it('usa o último dia do mês quando o dia não existe', () => {
    expect(addOneMonth(d('2027-01-31'))).toEqual(d('2027-02-28'));
    expect(addOneMonth(d('2028-01-31'))).toEqual(d('2028-02-29'));
  });

  it('vira o ano em dezembro', () => {
    expect(addOneMonth(d('2026-12-15'))).toEqual(d('2027-01-15'));
  });
});

describe('canPublishArtwork', () => {
  it('permite publicar abaixo do limite do plano Gratuito', () => {
    expect(canPublishArtwork('gratuito', 9)).toBe(true);
  });

  it('bloqueia publicar no limite do plano Gratuito', () => {
    expect(canPublishArtwork('gratuito', 10)).toBe(false);
  });

  it('não limita o plano Pro', () => {
    expect(canPublishArtwork('pro', 500)).toBe(true);
  });
});

describe('PLAN_RULES', () => {
  it('define comissão e preço de cada plano', () => {
    expect(PLAN_RULES.gratuito.commissionRate).toBe(0.15);
    expect(PLAN_RULES.pro.commissionRate).toBe(0.1);
    expect(PLAN_RULES.pro.monthlyPrice).toBe(24.9);
    expect(PLAN_RULES.gratuito.monthlyPrice).toBe(0);
    expect(PLAN_RULES.gratuito.maxActiveArtworks).toBe(10);
    expect(PLAN_RULES.pro.maxActiveArtworks).toBeNull();
  });
});

describe('artworkLimitMessage', () => {
  it('monta a mensagem com o limite do plano Gratuito', () => {
    expect(artworkLimitMessage()).toBe(
      'Você atingiu o limite de 10 obras ativas do plano Gratuito. Assine o Pro ou desative uma obra para publicar outra.',
    );
  });
});
