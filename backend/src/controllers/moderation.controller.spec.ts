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
