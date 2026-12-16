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
    count: jest.fn(),
    delete: jest.fn(),
  },
  user: { findUnique: jest.fn() },
  orderItem: { count: jest.fn() },
  creativeProcessStep: { count: jest.fn(), create: jest.fn() },
  moderatorNotification: { create: jest.fn() },
  artworkRating: { groupBy: jest.fn(), findMany: jest.fn() },
  artworkView: { findFirst: jest.fn(), create: jest.fn() },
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
  res.end = jest.fn(() => res) as any;
  return res;
}

const removedFiles = () =>
  unlink.mock.calls.map(([p]) => String(p).split(/[\\/]/).pop());

const freePlan = { plan: 'gratuito', planPeriodEnd: null, planCancelAtPeriodEnd: false };

const savedStep = { id: 'step-1', title: 'Esboço' };

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.artwork.findUnique.mockResolvedValue({
    id: 'art-1',
    artistId: 'artist-1',
    moderationStatus: 'changes_requested',
  });
  prismaMock.creativeProcessStep.count.mockResolvedValue(0);
  prismaMock.user.findUnique.mockResolvedValue(freePlan);
  prismaMock.artwork.count.mockResolvedValue(0);
  prismaMock.orderItem.count.mockResolvedValue(0);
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

  it('Gratuito com 10 obras ativas recebe 409 e os arquivos enviados são apagados', async () => {
    prismaMock.artwork.count.mockResolvedValue(10);
    const res = makeRes();
    const step = {
      title: 'Esboço',
      description: 'Primeiro esboço',
      type: 'sketch',
      timestamp: '15/12/2026',
      hasFile: true,
    };

    await new ArtworkController().create(createReq([step], [file('s.png')]), res);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toContain('limite de 10 obras ativas');
    expect(removedFiles().sort()).toEqual(['main.png', 's.png']);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
    expect(prismaMock.artwork.count).toHaveBeenCalledWith({
      where: { artistId: 'artist-1', isAvailable: true },
    });
  });

  it('Gratuito com 9 obras ativas publica', async () => {
    runTransactionWith(0);
    prismaMock.artwork.count.mockResolvedValue(9);
    const res = makeRes();

    await new ArtworkController().create(createReq([]), res);

    expect(res.statusCode).toBe(201);
    expect(unlink).not.toHaveBeenCalled();
  });

  it('Pro com 50 obras ativas publica', async () => {
    runTransactionWith(0);
    prismaMock.user.findUnique.mockResolvedValue({
      plan: 'pro',
      planPeriodEnd: new Date('2099-01-01'),
      planCancelAtPeriodEnd: false,
    });
    prismaMock.artwork.count.mockResolvedValue(50);
    const res = makeRes();

    await new ArtworkController().create(createReq([]), res);

    expect(res.statusCode).toBe(201);
  });

  it('Pro cancelado com período vencido vale Gratuito e recebe 409 com 10 ativas', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      plan: 'pro',
      planPeriodEnd: new Date('2020-01-01'),
      planCancelAtPeriodEnd: true,
    });
    prismaMock.artwork.count.mockResolvedValue(10);
    const res = makeRes();

    await new ArtworkController().create(createReq([]), res);

    expect(res.statusCode).toBe(409);
    expect(removedFiles()).toEqual(['main.png']);
  });
});

describe('ArtworkController.update (limite de obras ativas)', () => {
  function updateReq(isAvailable: string) {
    return {
      params: { id: 'art-1' },
      user: { userId: 'artist-1', role: 'artista' },
      files: {},
      body: { isAvailable },
      protocol: 'http',
      get: () => 'localhost:3333',
    } as unknown as Request;
  }

  function runTransaction() {
    const tx = {
      creativeProcessStep: { deleteMany: jest.fn() },
      artwork: {
        update: jest.fn().mockResolvedValue({
          id: 'art-1',
          artist: { id: 'artist-1', name: 'Ana', avatarUrl: null, handle: null },
          creativeProcess: [],
          moderationStatus: 'approved',
        }),
      },
      moderatorNotification: { create: jest.fn() },
    };
    prismaMock.$transaction.mockImplementation((cb: (t: typeof tx) => unknown) => cb(tx));
    return tx;
  }

  it('reativar obra oculta com Gratuito no limite recebe 409', async () => {
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      artistId: 'artist-1',
      isAvailable: false,
    });
    prismaMock.artwork.count.mockResolvedValue(10);
    const res = makeRes();

    await new ArtworkController().update(updateReq('true'), res);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toContain('limite de 10 obras ativas');
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('reativar obra vendida em sub-pedido ativo recebe 409', async () => {
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      artistId: 'artist-1',
      isAvailable: false,
    });
    prismaMock.orderItem.count.mockResolvedValue(1);
    const res = makeRes();

    await new ArtworkController().update(updateReq('true'), res);

    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe('Esta obra já foi vendida e não pode voltar à vitrine.');
    expect(prismaMock.orderItem.count).toHaveBeenCalledWith({
      where: {
        artworkId: 'art-1',
        artistOrder: { status: { notIn: ['cancelado', 'reembolsado'] } },
      },
    });
    expect(prismaMock.artwork.count).not.toHaveBeenCalled();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('reativar obra oculta abaixo do limite segue', async () => {
    runTransaction();
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      artistId: 'artist-1',
      isAvailable: false,
    });
    prismaMock.artwork.count.mockResolvedValue(9);
    const res = makeRes();

    await new ArtworkController().update(updateReq('true'), res);

    expect(res.statusCode).toBeUndefined();
    expect(res.body.message).toBe('Obra atualizada com sucesso!');
  });

  it('isAvailable true numa obra já disponível não consulta o limite', async () => {
    runTransaction();
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      artistId: 'artist-1',
      isAvailable: true,
    });
    prismaMock.artwork.count.mockResolvedValue(10);
    const res = makeRes();

    await new ArtworkController().update(updateReq('true'), res);

    expect(res.body.message).toBe('Obra atualizada com sucesso!');
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.artwork.count).not.toHaveBeenCalled();
  });
});

describe('ArtworkController.delete', () => {
  const deleteReq = () =>
    ({
      params: { id: 'art-1' },
      user: { userId: 'artist-1', role: 'artista' },
      protocol: 'http',
      get: () => 'localhost:3333',
    }) as unknown as Request;

  beforeEach(() => {
    prismaMock.artwork.findUnique.mockResolvedValue({
      id: 'art-1',
      artistId: 'artist-1',
      imageUrl: 'http://localhost:3333/uploads/main.png',
      creativeProcess: [{ mediaUrl: 'http://localhost:3333/uploads/step.png' }],
    });
    prismaMock.artwork.delete.mockResolvedValue({});
  });

  it('obra com itens de pedido preserva a imagem principal', async () => {
    prismaMock.orderItem.count.mockResolvedValue(2);
    const res = makeRes();

    await new ArtworkController().delete(deleteReq(), res);

    expect(res.body.message).toBe('Obra removida com sucesso.');
    expect(removedFiles()).toEqual(['step.png']);
  });

  it('obra sem pedidos remove a imagem principal e as etapas', async () => {
    prismaMock.orderItem.count.mockResolvedValue(0);
    const res = makeRes();

    await new ArtworkController().delete(deleteReq(), res);

    expect(removedFiles().sort()).toEqual(['main.png', 'step.png']);
  });
});

describe('ArtworkController.registerView', () => {
  const viewReq = (userId?: string) =>
    ({
      params: { id: 'art-1' },
      user: userId ? { userId, role: 'cliente' } : undefined,
    }) as unknown as Request;

  beforeEach(() => {
    prismaMock.artwork.findUnique.mockResolvedValue({ id: 'art-1', artistId: 'artist-1' });
    prismaMock.artworkView.findFirst.mockResolvedValue(null);
    prismaMock.artworkView.create.mockResolvedValue({});
  });

  it('grava a visualização de um visitante anônimo', async () => {
    const res = makeRes();
    await new ArtworkController().registerView(viewReq(), res);

    expect(prismaMock.artworkView.findFirst).not.toHaveBeenCalled();
    expect(prismaMock.artworkView.create).toHaveBeenCalledWith({
      data: { artworkId: 'art-1', viewerId: null },
    });
    expect(res.statusCode).toBe(204);
    expect(res.end).toHaveBeenCalled();
  });

  it('não grava quando quem visualiza é o artista dono da obra', async () => {
    const res = makeRes();
    await new ArtworkController().registerView(viewReq('artist-1'), res);

    expect(prismaMock.artworkView.create).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(204);
  });

  it('não grava quando o usuário já visualizou há 2 horas', async () => {
    prismaMock.artworkView.findFirst.mockResolvedValue({ id: 'v-1' });
    const res = makeRes();
    await new ArtworkController().registerView(viewReq('buyer-1'), res);

    const where = prismaMock.artworkView.findFirst.mock.calls[0][0].where;
    expect(where.artworkId).toBe('art-1');
    expect(where.viewerId).toBe('buyer-1');
    const cutoff = Date.now() - where.createdAt.gte.getTime();
    expect(Math.abs(cutoff - 24 * 60 * 60 * 1000)).toBeLessThan(5000);
    expect(prismaMock.artworkView.create).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(204);
  });

  it('grava quando a última visualização do usuário foi há 25 horas', async () => {
    prismaMock.artworkView.findFirst.mockResolvedValue(null);
    const res = makeRes();
    await new ArtworkController().registerView(viewReq('buyer-1'), res);

    expect(prismaMock.artworkView.create).toHaveBeenCalledWith({
      data: { artworkId: 'art-1', viewerId: 'buyer-1' },
    });
    expect(res.statusCode).toBe(204);
  });

  it('responde 404 quando a obra não existe', async () => {
    prismaMock.artwork.findUnique.mockResolvedValue(null);
    const res = makeRes();
    await new ArtworkController().registerView(viewReq('buyer-1'), res);

    expect(res.statusCode).toBe(404);
    expect(prismaMock.artworkView.create).not.toHaveBeenCalled();
  });
});
