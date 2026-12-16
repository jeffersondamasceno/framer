import type { Request, Response } from 'express';

const prismaMock = {
  artwork: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
  moderatorNotification: { findMany: jest.fn(), count: jest.fn() },
  $transaction: jest.fn(),
};
jest.mock('../lib/prisma', () => ({ prisma: prismaMock }));

import { ModerationController } from './moderation.controller';

function makeRes() {
  const res = {} as Response & { statusCode: number; body: any };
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

const hasSteps = { creativeProcess: { some: {} } };

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.artwork.findMany.mockResolvedValue([]);
  prismaMock.artwork.count.mockResolvedValue(0);
  prismaMock.moderatorNotification.findMany.mockResolvedValue([]);
  prismaMock.moderatorNotification.count.mockResolvedValue(0);
});

describe('ModerationController', () => {
  it('a fila e as contagens só consideram obras com etapas', async () => {
    const res = makeRes();
    await new ModerationController().listSubmissions(
      { query: { status: 'all' } } as unknown as Request,
      res
    );

    expect(prismaMock.artwork.findMany.mock.calls[0][0].where).toMatchObject(hasSteps);
    for (const [args] of prismaMock.artwork.count.mock.calls) {
      expect(args.where).toMatchObject(hasSteps);
    }
    for (const [args] of prismaMock.moderatorNotification.count.mock.calls) {
      expect(args.where).toMatchObject({ artwork: hasSteps });
    }
  });

  it('lista a obra do artista Pro primeiro e não expõe o plano', async () => {
    const base = {
      description: 'd',
      category: 'c',
      technique: 't',
      dimensions: '1x1',
      price: 10,
      imageUrl: 'u',
      moderationStatus: 'pending',
      creativeProcess: [],
      notifications: [],
    };
    const now = Date.now();
    prismaMock.artwork.findMany.mockResolvedValue([
      {
        ...base,
        id: 'gratuita',
        title: 'Gratuita',
        submittedAt: new Date(now - 24 * 3600 * 1000),
        createdAt: new Date(now - 24 * 3600 * 1000),
        artist: {
          id: 'a1',
          name: 'Ana',
          avatarUrl: null,
          handle: null,
          plan: 'gratuito',
          planPeriodEnd: null,
          planCancelAtPeriodEnd: false,
        },
      },
      {
        ...base,
        id: 'pro',
        title: 'Pro',
        submittedAt: new Date(now - 3600 * 1000),
        createdAt: new Date(now - 3600 * 1000),
        artist: {
          id: 'a2',
          name: 'Bia',
          avatarUrl: null,
          handle: null,
          plan: 'pro',
          planPeriodEnd: null,
          planCancelAtPeriodEnd: false,
        },
      },
    ]);

    const res = makeRes();
    await new ModerationController().listSubmissions(
      { query: { status: 'all' } } as unknown as Request,
      res
    );

    expect(res.body.submissions.map((s: any) => s.id)).toEqual(['pro', 'gratuita']);
    for (const submission of res.body.submissions) {
      for (const key of ['plan', 'artistPlan', 'planPeriodEnd', 'planCancelAtPeriodEnd']) {
        expect(submission).not.toHaveProperty(key);
      }
    }
    expect(prismaMock.artwork.findMany.mock.calls[0][0]).not.toHaveProperty('orderBy');
  });

  it('o sino só mostra notificações de obras com etapas', async () => {
    const res = makeRes();
    await new ModerationController().listNotifications({} as Request, res);

    expect(prismaMock.moderatorNotification.findMany.mock.calls[0][0].where).toMatchObject({
      artwork: hasSteps,
    });
    expect(prismaMock.moderatorNotification.count.mock.calls[0][0].where).toMatchObject({
      artwork: hasSteps,
    });
  });

  it('recusa parecer sobre obra sem etapas', async () => {
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      _count: { creativeProcess: 0 },
    });
    const res = makeRes();

    await new ModerationController().reviewSubmission(
      {
        params: { id: 'art-1' },
        user: { userId: 'mod-1', role: 'moderador' },
        body: { decision: 'approved', reasons: [], checklist: [], note: '' },
      } as unknown as Request,
      res
    );

    expect(res.statusCode).toBe(409);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});
