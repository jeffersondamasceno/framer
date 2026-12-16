import type { Request, Response } from 'express';

const prismaMock = {
  user: { findUnique: jest.fn(), update: jest.fn() },
  artwork: { count: jest.fn() },
};
jest.mock('../lib/prisma', () => ({ prisma: prismaMock }));

import { PlanController } from './plan.controller';
import { PLAN_RULES } from '../lib/plans';

function makeRes() {
  const res = {} as Response & { statusCode: number; body: any };
  res.statusCode = 200;
  res.status = jest.fn((code: number) => {
    res.statusCode = code;
    return res;
  }) as any;
  res.json = jest.fn((body: any) => {
    res.body = body;
    return res;
  }) as any;
  return res;
}

const req = { user: { userId: 'u1', role: 'artista' } } as unknown as Request;
const NOW = new Date('2026-12-15T12:00:00Z');

function mockUser(state: {
  plan: 'gratuito' | 'pro';
  planPeriodEnd: Date | null;
  planCancelAtPeriodEnd: boolean;
}) {
  prismaMock.user.findUnique.mockResolvedValue({ id: 'u1', ...state });
  prismaMock.user.update.mockImplementation(async ({ data }: any) => ({
    id: 'u1',
    ...state,
    ...data,
  }));
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(NOW);
  prismaMock.artwork.count.mockResolvedValue(4);
});
afterEach(() => jest.useRealTimers());

describe('PlanController', () => {
  it('subscribe de Gratuito grava Pro com período de um mês', async () => {
    mockUser({ plan: 'gratuito', planPeriodEnd: null, planCancelAtPeriodEnd: false });
    const res = makeRes();
    await PlanController.subscribe(req, res);

    expect(prismaMock.user.update.mock.calls[0][0].data).toEqual({
      plan: 'pro',
      planPeriodEnd: new Date('2027-01-15T12:00:00Z'),
      planCancelAtPeriodEnd: false,
    });
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({
      plan: 'pro',
      periodEnd: '2027-01-15T12:00:00.000Z',
      cancelAtPeriodEnd: false,
      activeArtworks: 4,
      rules: PLAN_RULES,
      message: 'Assinatura Pro ativada (pagamento simulado).',
    });
  });

  it('subscribe de Pro vencido e cancelado sobrescreve os três campos', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2026-12-01T12:00:00Z'),
      planCancelAtPeriodEnd: true,
    });
    const res = makeRes();
    await PlanController.subscribe(req, res);

    expect(prismaMock.user.update.mock.calls[0][0].data).toEqual({
      plan: 'pro',
      planPeriodEnd: new Date('2027-01-15T12:00:00Z'),
      planCancelAtPeriodEnd: false,
    });
  });

  it('subscribe de Pro ativo responde 409', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2027-01-01T12:00:00Z'),
      planCancelAtPeriodEnd: false,
    });
    const res = makeRes();
    await PlanController.subscribe(req, res);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe('Você já é assinante do plano Pro.');
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('subscribe de Pro cancelado só desfaz o cancelamento', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2027-01-01T12:00:00Z'),
      planCancelAtPeriodEnd: true,
    });
    const res = makeRes();
    await PlanController.subscribe(req, res);

    expect(prismaMock.user.update.mock.calls[0][0].data).toEqual({
      planCancelAtPeriodEnd: false,
    });
    expect(res.body.plan).toBe('pro');
    expect(res.body.periodEnd).toBe('2027-01-01T12:00:00.000Z');
    expect(res.body.cancelAtPeriodEnd).toBe(false);
    expect(res.body.message).toBe('Cancelamento desfeito. Sua assinatura Pro continua ativa.');
  });

  it('cancel de Gratuito responde 409', async () => {
    mockUser({ plan: 'gratuito', planPeriodEnd: null, planCancelAtPeriodEnd: false });
    const res = makeRes();
    await PlanController.cancel(req, res);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe('Você não tem uma assinatura Pro ativa para cancelar.');
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('cancel de Pro já cancelado responde 409', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2027-01-01T12:00:00Z'),
      planCancelAtPeriodEnd: true,
    });
    const res = makeRes();
    await PlanController.cancel(req, res);
    expect(res.statusCode).toBe(409);
  });

  it('cancel de Pro ativo marca o cancelamento no fim do período', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2027-01-01T12:00:00Z'),
      planCancelAtPeriodEnd: false,
    });
    const res = makeRes();
    await PlanController.cancel(req, res);

    expect(prismaMock.user.update.mock.calls[0][0].data).toEqual({
      planCancelAtPeriodEnd: true,
      planPeriodEnd: new Date('2027-01-01T12:00:00Z'),
    });
    expect(res.body).toMatchObject({
      plan: 'pro',
      cancelAtPeriodEnd: true,
      message: 'Assinatura cancelada. Os benefícios do Pro valem até o fim do período pago.',
    });
  });

  it('cancel após renovação automática grava o fim do período vigente', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2026-11-10T12:00:00Z'),
      planCancelAtPeriodEnd: false,
    });
    const res = makeRes();
    await PlanController.cancel(req, res);

    expect(prismaMock.user.update.mock.calls[0][0].data).toEqual({
      planCancelAtPeriodEnd: true,
      planPeriodEnd: new Date('2027-01-10T12:00:00Z'),
    });
    expect(res.body).toMatchObject({
      plan: 'pro',
      periodEnd: '2027-01-10T00:00:00.000Z'.replace('00:00:00', '12:00:00'),
      cancelAtPeriodEnd: true,
    });
  });

  it('GET de Pro cancelado vencido responde Gratuito sem período', async () => {
    mockUser({
      plan: 'pro',
      planPeriodEnd: new Date('2026-12-01T12:00:00Z'),
      planCancelAtPeriodEnd: true,
    });
    const res = makeRes();
    await PlanController.getMyPlan(req, res);

    expect(res.body).toMatchObject({
      plan: 'gratuito',
      periodEnd: null,
      activeArtworks: 4,
      rules: PLAN_RULES,
    });
    expect(prismaMock.artwork.count).toHaveBeenCalledWith({
      where: { artistId: 'u1', isAvailable: true },
    });
  });
});
