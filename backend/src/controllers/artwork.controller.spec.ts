import type { Request, Response } from 'express';

const unlink = jest.fn().mockResolvedValue(undefined);
jest.mock('node:fs/promises', () => ({
  __esModule: true,
  default: { unlink: (...args: unknown[]) => unlink(...args) },
}));

const prismaMock = {
  artwork: {
    findUnique: jest.fn(),
    findUniqueOrThrow: jest.fn(),
    update: jest.fn(),
  },
  creativeProcessStep: { count: jest.fn(), create: jest.fn() },
  moderatorNotification: { create: jest.fn() },
  artworkRating: { groupBy: jest.fn(), findMany: jest.fn() },
  $transaction: jest.fn(),
};
jest.mock('../lib/prisma', () => ({ prisma: prismaMock }));

import { ArtworkController } from './artwork.controller';

const file = (filename: string) => ({ filename }) as Express.Multer.File;

function makeReq(files: Record<string, Express.Multer.File[]>) {
  return {
    params: { id: 'art-1' },
    user: { userId: 'artist-1', role: 'artista' },
    files,
    body: {
      title: 'Esboço',
      description: 'Primeiro esboço a lápis',
      type: 'sketch',
      timestamp: '15/12/2026',
    },
    protocol: 'http',
    get: () => 'localhost:3333',
  } as unknown as Request;
}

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

const removedFiles = () =>
  unlink.mock.calls.map(([p]) => String(p).split(/[\\/]/).pop());

const savedStep = { id: 'step-1', title: 'Esboço' };

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.artwork.findUnique.mockResolvedValue({
    id: 'art-1',
    artistId: 'artist-1',
    moderationStatus: 'changes_requested',
  });
  prismaMock.creativeProcessStep.count.mockResolvedValue(0);
  prismaMock.$transaction.mockResolvedValue(savedStep);
  prismaMock.artworkRating.groupBy.mockResolvedValue([]);
  prismaMock.artworkRating.findMany.mockResolvedValue([]);
});

describe('ArtworkController.addProcessStep', () => {
  it('recusa obra aprovada e apaga o arquivo enviado', async () => {
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      artistId: 'artist-1',
      moderationStatus: 'approved',
    });
    const res = makeRes();

    await new ArtworkController().addProcessStep(
      makeReq({ stepMedia: [file('a.png')] }),
      res
    );

    expect(res.statusCode).toBe(409);
    expect(removedFiles()).toEqual(['a.png']);
  });

  it('apaga arquivos extras enviados além da mídia da etapa', async () => {
    prismaMock.artwork.findUniqueOrThrow.mockResolvedValue({
      id: 'art-1',
      artist: { id: 'artist-1', name: 'Ana', avatarUrl: null, handle: null },
      creativeProcess: [savedStep],
      moderationStatus: 'pending',
    });
    const res = makeRes();

    await new ArtworkController().addProcessStep(
      makeReq({
        stepMedia: [file('step.png'), file('extra.png')],
        image: [file('main.png')],
      }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(removedFiles().sort()).toEqual(['extra.png', 'main.png']);
  });

  it('não acusa erro quando a etapa já foi salva e só a releitura falha', async () => {
    prismaMock.artwork.findUniqueOrThrow.mockRejectedValue(new Error('db down'));
    const res = makeRes();

    await new ArtworkController().addProcessStep(
      makeReq({ stepMedia: [file('step.png')] }),
      res
    );

    expect(res.statusCode).toBe(201);
    expect(res.body.step).toEqual(savedStep);
    expect(res.body.artwork).toBeNull();
    expect(removedFiles()).toEqual([]);
  });
});

describe('ArtworkController.create', () => {
  function createReq(creativeProcess: unknown[], stepFiles: Express.Multer.File[] = []) {
    return {
      user: { userId: 'artist-1', role: 'artista' },
      files: { image: [file('main.png')], stepMedia: stepFiles },
      body: {
        title: 'Obra',
        description: 'Descrição detalhada da obra',
        category: 'Pintura',
        technique: 'Óleo',
        dimensions: '10x10',
        price: '10',
        creativeProcess: JSON.stringify(creativeProcess),
      },
      protocol: 'http',
      get: () => 'localhost:3333',
    } as unknown as Request;
  }

  function runTransactionWith(stepsCount: number) {
    const tx = {
      artwork: {
        create: jest.fn().mockResolvedValue({
          id: 'art-1',
          artist: { id: 'artist-1', name: 'Ana', avatarUrl: null, handle: null },
          creativeProcess: Array.from({ length: stepsCount }, (_, i) => ({ id: `s${i}` })),
          moderationStatus: 'pending',
        }),
      },
      moderatorNotification: { create: jest.fn() },
    };
    prismaMock.$transaction.mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx));
    return tx;
  }

  it('obra sem etapas não gera notificação para a moderação', async () => {
    const tx = runTransactionWith(0);
    const res = makeRes();

    await new ArtworkController().create(createReq([]), res);

    expect(res.statusCode).toBe(201);
    expect(tx.moderatorNotification.create).not.toHaveBeenCalled();
  });

  it('obra com etapas notifica a moderação', async () => {
    const tx = runTransactionWith(1);
    const res = makeRes();
    const step = {
      title: 'Esboço',
      description: 'Primeiro esboço',
      type: 'sketch',
      timestamp: '15/12/2026',
      hasFile: true,
    };

    await new ArtworkController().create(createReq([step], [file('s.png')]), res);

    expect(res.statusCode).toBe(201);
    expect(tx.moderatorNotification.create).toHaveBeenCalledTimes(1);
  });
});
