import type { Request, Response } from 'express';

const prismaMock = {
  artwork: { findMany: jest.fn() },
  follow: { findMany: jest.fn() },
  artistOrder: { findMany: jest.fn(), updateMany: jest.fn(), findUnique: jest.fn() },
  artworkView: { groupBy: jest.fn() },
  artworkRating: { groupBy: jest.fn(), findMany: jest.fn() },
};
jest.mock('../lib/prisma', () => ({ prisma: prismaMock }));

import { UserController } from './user.controller';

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

const req = { user: { userId: 'a1', role: 'artista' } } as unknown as Request;
const NOW = new Date('2026-12-15T12:00:00Z');

function order(id: string, status: string, items: { artworkId: string | null; netAmount: number }[]) {
  return {
    id,
    status,
    shippedAt: null,
    deliveredAt: null,
    disputeOpenedAt: null,
    items,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(NOW);
  prismaMock.artwork.findMany.mockResolvedValue([
    { id: 'w1', title: 'Sol', imageUrl: 'sol.png' },
    { id: 'w2', title: 'Lua', imageUrl: 'lua.png' },
    { id: 'w3', title: 'Mar', imageUrl: 'mar.png' },
  ]);
  prismaMock.follow.findMany.mockResolvedValue([
    { createdAt: new Date('2026-12-01T10:00:00Z') },
    { createdAt: new Date('2026-12-15T08:00:00Z') },
  ]);
  prismaMock.artworkView.groupBy.mockResolvedValue([
    { artworkId: 'w1', _count: 30 },
    { artworkId: 'w2', _count: 10 },
  ]);
  prismaMock.artworkRating.groupBy.mockResolvedValue([
    { artworkId: 'w1', value: 'like', _count: { _all: 5 } },
    { artworkId: 'w1', value: 'dislike', _count: { _all: 1 } },
  ]);
  prismaMock.artworkRating.findMany.mockResolvedValue([]);
});
afterEach(() => jest.useRealTimers());

describe('UserController.getMyStats', () => {
  it('soma visualizações, vendas e receita, separando repasse liberado e excluindo cancelados', async () => {
    prismaMock.artistOrder.findMany.mockResolvedValue([
      order('o1', 'concluido', [{ artworkId: 'w1', netAmount: 85.5 }]),
      order('o2', 'pago', [
        { artworkId: 'w2', netAmount: 100.1 },
        { artworkId: null, netAmount: 50.2 },
      ]),
      order('o3', 'cancelado', [{ artworkId: 'w3', netAmount: 999 }]),
    ]);
    const res = makeRes();
    await UserController.getMyStats(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.totals).toEqual({
      views: 40,
      likes: 5,
      dislikes: 1,
      sales: 3,
      netRevenue: 235.8,
      releasedRevenue: 85.5,
      conversionRate: 3 / 40,
      followers: 2,
    });
    expect(res.body.artworks).toEqual([
      { id: 'w1', title: 'Sol', imageUrl: 'sol.png', views: 30, likes: 5, dislikes: 1, sold: true, netAmount: 85.5 },
      { id: 'w2', title: 'Lua', imageUrl: 'lua.png', views: 10, likes: 0, dislikes: 0, sold: true, netAmount: 100.1 },
      { id: 'w3', title: 'Mar', imageUrl: 'mar.png', views: 0, likes: 0, dislikes: 0, sold: false, netAmount: null },
    ]);
    expect(res.body.followersSeries).toHaveLength(30);
    expect(res.body.followersSeries[29]).toEqual({ date: '2026-12-15', total: 2 });
  });

  it('conversionRate é null sem visualizações', async () => {
    prismaMock.artworkView.groupBy.mockResolvedValue([]);
    prismaMock.artistOrder.findMany.mockResolvedValue([]);
    const res = makeRes();
    await UserController.getMyStats(req, res);
    expect(res.body.totals.conversionRate).toBeNull();
    expect(res.body.totals.sales).toBe(0);
  });
});
