import type { Request, Response } from 'express';

const prismaMock: any = {
  artwork: { findMany: jest.fn(), updateMany: jest.fn() },
  order: { create: jest.fn(), findMany: jest.fn() },
  orderItem: { findMany: jest.fn() },
  artistOrder: { findMany: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
  $transaction: jest.fn(),
};
jest.mock('../lib/prisma', () => ({ prisma: prismaMock }));

import { OrderController, formatArtistOrder, syncTimeRules } from './order.controller';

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

const NOW = new Date('2026-12-15T12:00:00Z');
const shipping = {
  fullName: 'Maria Souza',
  phone: '11999999999',
  zipCode: '01310100',
  street: 'Av. Paulista',
  number: '100',
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
};

function makeReq(body: any) {
  return { user: { userId: 'buyer1', role: 'comprador' }, body } as unknown as Request;
}

function validBody(artworkIds: string[]) {
  return { artworkIds, paymentMethod: 'pix', shipping };
}

const freeArtist = {
  id: 'a1',
  name: 'Ana',
  plan: 'gratuito',
  planPeriodEnd: null,
  planCancelAtPeriodEnd: false,
};
const proArtist = {
  id: 'a2',
  name: 'Bia',
  plan: 'pro',
  planPeriodEnd: new Date('2027-01-10T00:00:00Z'),
  planCancelAtPeriodEnd: false,
};

function art(id: string, artist: any, price: number, extra: any = {}) {
  return {
    id,
    title: `Obra ${id}`,
    imageUrl: `http://img/${id}.png`,
    price,
    isAvailable: true,
    artistId: artist.id,
    artist,
    ...extra,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers().setSystemTime(NOW);
  prismaMock.$transaction.mockImplementation(async (cb: any) => cb(prismaMock));
  prismaMock.orderItem.findMany.mockResolvedValue([]);
  prismaMock.artwork.updateMany.mockImplementation(async ({ where }: any) => ({
    count: where.id.in.length,
  }));
  prismaMock.order.create.mockImplementation(async ({ data }: any) => ({
    id: 'o1',
    createdAt: NOW,
    ...data,
    artistOrders: data.artistOrders.create.map((ao: any, i: number) => ({
      id: `ao${i}`,
      status: 'pago',
      trackingCode: null,
      paidAt: NOW,
      shippedAt: null,
      deliveredAt: null,
      payoutReleasedAt: null,
      disputeOpenedAt: null,
      ...ao,
      artist: { id: ao.artistId, name: ao.artistId === 'a1' ? 'Ana' : 'Bia' },
      items: ao.items.create.map((it: any, j: number) => ({ id: `it${i}${j}`, ...it })),
    })),
  }));
});
afterEach(() => jest.useRealTimers());

describe('OrderController.create', () => {
  it('divide o carrinho por artista com a taxa de cada plano', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([
      art('w1', freeArtist, 100),
      art('w2', proArtist, 250.5),
    ]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1', 'w2'])), res);

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toBe('Pedido confirmado (pagamento simulado).');
    const data = prismaMock.order.create.mock.calls[0][0].data;
    expect(data.total).toBe(350.5);
    expect(data.buyerId).toBe('buyer1');
    expect(data.code).toMatch(/^FRM-\d{6}$/);
    const [free, pro] = data.artistOrders.create;
    expect(free).toMatchObject({
      artistId: 'a1',
      commissionRate: 0.15,
      subtotal: 100,
      commissionAmount: 15,
      artistNetAmount: 85,
    });
    expect(pro).toMatchObject({
      artistId: 'a2',
      commissionRate: 0.1,
      subtotal: 250.5,
      commissionAmount: 25.05,
      artistNetAmount: 225.45,
    });
    expect(pro.items.create[0]).toMatchObject({
      artworkId: 'w2',
      title: 'Obra w2',
      price: 250.5,
      commissionAmount: 25.05,
      netAmount: 225.45,
    });
    expect(res.body.order.artistOrders).toHaveLength(2);
    expect(res.body.order.artistOrders[0].commissionRate).toBeUndefined();
    expect(res.body.order.artistOrders[0].artistNetAmount).toBeUndefined();
    expect(res.body.order.artistOrders[0].items[0].commissionAmount).toBeUndefined();
    expect(res.body.order.artistOrders[0].items[0].netAmount).toBeUndefined();
    expect(res.body.order.artistOrders[0].artist).toEqual({ id: 'a1', name: 'Ana' });
  });

  it('soma itens já arredondados no mesmo artista', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([
      art('w1', freeArtist, 10.05),
      art('w2', freeArtist, 10.05),
      art('w3', freeArtist, 0.1),
    ]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1', 'w2', 'w3'])), res);
    const data = prismaMock.order.create.mock.calls[0][0].data;
    const [ao] = data.artistOrders.create;
    expect(ao.items.create.map((i: any) => i.commissionAmount)).toEqual([1.51, 1.51, 0.02]);
    expect(ao.commissionAmount).toBe(3.04);
    expect(ao.subtotal).toBe(20.2);
    expect(ao.artistNetAmount).toBe(17.16);
    expect(data.total).toBe(20.2);
  });

  it('artista Pro cancelado e vencido paga a taxa do Gratuito', async () => {
    const expired = {
      ...proArtist,
      planCancelAtPeriodEnd: true,
      planPeriodEnd: new Date('2026-12-01T00:00:00Z'),
    };
    prismaMock.artwork.findMany.mockResolvedValue([art('w1', expired, 100)]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1'])), res);
    const [ao] = prismaMock.order.create.mock.calls[0][0].data.artistOrders.create;
    expect(ao.commissionRate).toBe(0.15);
    expect(ao.commissionAmount).toBe(15);
  });

  it('recusa obra própria com 409', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([
      art('w1', { ...freeArtist, id: 'buyer1' }, 100, { title: 'Minha Obra' }),
    ]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1'])), res);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe('Você não pode comprar a própria obra: Minha Obra.');
    expect(res.body.artworkIds).toEqual(['w1']);
    expect(prismaMock.order.create).not.toHaveBeenCalled();
  });

  it('recusa obras indisponíveis ou inexistentes com 409', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([
      art('w1', freeArtist, 100, { title: 'Vendida', isAvailable: false }),
      art('w2', proArtist, 50),
    ]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1', 'w2', 'w3'])), res);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe(
      'Estas obras não estão mais disponíveis: Vendida, uma obra removida.',
    );
    expect(res.body.artworkIds).toEqual(['w1', 'w3']);
    expect(prismaMock.artwork.updateMany).not.toHaveBeenCalled();
    expect(prismaMock.order.create).not.toHaveBeenCalled();
  });

  it('artworkIds repetidos retornam 400', async () => {
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1', 'w1'])), res);
    expect(res.statusCode).toBe(400);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('carrinho vazio retorna 400', async () => {
    const res = makeRes();
    await OrderController.create(makeReq(validBody([])), res);
    expect(res.statusCode).toBe(400);
  });

  it('corrida: reconsulta vazia devolve 409 com mensagem genérica', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([art('w1', freeArtist, 100)]);
    prismaMock.artwork.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.artwork.findMany
      .mockResolvedValueOnce([art('w1', freeArtist, 100)])
      .mockResolvedValueOnce([]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1'])), res);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe(
      'Algumas obras do carrinho acabaram de ser compradas. Revise o carrinho e tente novamente.',
    );
    expect(res.body.artworkIds).toEqual([]);
  });

  it('corrida: updateMany com count menor devolve 409 e não cria pedido', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([
      art('w1', freeArtist, 100),
      art('w2', proArtist, 50),
    ]);
    prismaMock.artwork.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.artwork.findMany
      .mockResolvedValueOnce([art('w1', freeArtist, 100), art('w2', proArtist, 50)])
      .mockResolvedValueOnce([{ id: 'w2', title: 'Obra w2' }]);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1', 'w2'])), res);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe('Estas obras não estão mais disponíveis: Obra w2.');
    expect(res.body.artworkIds).toEqual(['w2']);
    expect(prismaMock.artwork.findMany).toHaveBeenLastCalledWith({
      where: { id: { in: ['w1', 'w2'] }, isAvailable: false },
      select: { id: true, title: true },
    });
    expect(prismaMock.order.create).not.toHaveBeenCalled();
  });

  it('tenta de novo quando o código colide (P2002)', async () => {
    prismaMock.artwork.findMany.mockResolvedValue([art('w1', freeArtist, 100)]);
    const real = prismaMock.order.create.getMockImplementation();
    prismaMock.order.create.mockRejectedValueOnce({
      code: 'P2002',
      meta: { target: ['code'] },
    });
    prismaMock.order.create.mockImplementation(real);
    const res = makeRes();
    await OrderController.create(makeReq(validBody(['w1'])), res);
    expect(res.statusCode).toBe(201);
    expect(prismaMock.order.create).toHaveBeenCalledTimes(2);
  });
});

describe('formatArtistOrder', () => {
  const ao: any = {
    id: 'ao1',
    status: 'pago',
    artist: { id: 'a1', name: 'Ana' },
    subtotal: 100,
    commissionRate: 0.15,
    commissionAmount: 15,
    artistNetAmount: 85,
    trackingCode: null,
    paidAt: NOW,
    shippedAt: null,
    deliveredAt: null,
    payoutReleasedAt: null,
    disputeOpenedAt: null,
    items: [
      {
        id: 'i1',
        artworkId: 'w1',
        title: 'T',
        imageUrl: 'u',
        price: 100,
        commissionAmount: 15,
        netAmount: 85,
      },
    ],
  };

  it('visão do artista inclui comissão e repasse', () => {
    const v: any = formatArtistOrder(ao, 'artist');
    expect(v.commissionRate).toBe(0.15);
    expect(v.commissionAmount).toBe(15);
    expect(v.artistNetAmount).toBe(85);
    expect(v.items[0].netAmount).toBe(85);
  });

  it('visão do comprador omite comissão e repasse', () => {
    const v: any = formatArtistOrder(ao, 'buyer');
    expect(v).not.toHaveProperty('commissionRate');
    expect(v).not.toHaveProperty('commissionAmount');
    expect(v).not.toHaveProperty('artistNetAmount');
    expect(v.items[0]).not.toHaveProperty('commissionAmount');
    expect(v.items[0]).not.toHaveProperty('netAmount');
    expect(v.subtotal).toBe(100);
  });
});

describe('listagens e ações', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY);

  function makeAo(extra: any = {}) {
    return {
      id: 'ao1',
      orderId: 'o1',
      artistId: 'a1',
      status: 'pago',
      commissionRate: 0.15,
      subtotal: 100,
      commissionAmount: 15,
      artistNetAmount: 85,
      trackingCode: null,
      paidAt: daysAgo(1),
      shippedAt: null,
      deliveredAt: null,
      payoutReleasedAt: null,
      disputeOpenedAt: null,
      disputeReason: null,
      artist: { id: 'a1', name: 'Ana' },
      order: { buyerId: 'buyer1', code: 'FRM-000001', shipping, buyer: { name: 'Maria' } },
      items: [
        {
          id: 'i1',
          artworkId: 'w1',
          title: 'Obra w1',
          imageUrl: 'u',
          price: 100,
          commissionAmount: 15,
          netAmount: 85,
        },
      ],
      ...extra,
    };
  }

  function actionReq(userId: string, action: string, body: any = {}) {
    return {
      user: { userId, role: 'artista' },
      params: { id: 'ao1', action },
      body,
    } as unknown as Request;
  }

  beforeEach(() => {
    prismaMock.artistOrder.updateMany.mockResolvedValue({ count: 1 });
  });

  it('ship pelo artista grava enviado, shippedAt e trackingCode aparado', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo());
    const res = makeRes();
    await OrderController.applyAction(actionReq('a1', 'ship', { trackingCode: '  BR123  ' }), res);
    expect(res.statusCode).toBe(200);
    expect(prismaMock.artistOrder.updateMany).toHaveBeenCalledWith({
      where: { id: 'ao1', status: 'pago', disputeOpenedAt: null },
      data: { status: 'enviado', shippedAt: NOW, trackingCode: 'BR123' },
    });
    expect(res.body.artistOrder.status).toBe('enviado');
    expect(res.body.artistOrder.trackingCode).toBe('BR123');
    expect(res.body.artistOrder.commissionAmount).toBe(15);
    expect(prismaMock.artwork.updateMany).not.toHaveBeenCalled();
  });

  it('ship sem trackingCode retorna 400', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo());
    const res = makeRes();
    await OrderController.applyAction(actionReq('a1', 'ship', {}), res);
    expect(res.statusCode).toBe(400);
    expect(prismaMock.artistOrder.updateMany).not.toHaveBeenCalled();
  });

  it('terceiro recebe 404', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo());
    const res = makeRes();
    await OrderController.applyAction(actionReq('outro', 'cancel'), res);
    expect(res.statusCode).toBe(404);
    expect(prismaMock.artistOrder.updateMany).not.toHaveBeenCalled();
  });

  it('comprador não pode enviar (403)', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo());
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'ship', { trackingCode: 'BR123' }), res);
    expect(res.statusCode).toBe(403);
  });

  it('cancel pelo comprador devolve as obras à vitrine, sem checar limite', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({
        items: [
          { id: 'i1', artworkId: 'w1', title: 'A', imageUrl: 'u', price: 50, commissionAmount: 7.5, netAmount: 42.5 },
          { id: 'i2', artworkId: null, title: 'Excluída', imageUrl: 'u', price: 50, commissionAmount: 7.5, netAmount: 42.5 },
        ],
      }),
    );
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'cancel'), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.artistOrder.status).toBe('cancelado');
    expect(prismaMock.artwork.updateMany).toHaveBeenCalledTimes(1);
    expect(prismaMock.artwork.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['w1'] } },
      data: { isAvailable: true },
    });
    expect(res.body.artistOrder.items[1]).toMatchObject({
      artworkId: null,
      title: 'Excluída',
      price: 50,
    });
    expect(res.body.artistOrder.commissionAmount).toBeUndefined();
  });

  it('cancel não reabre obra que está em outro sub-pedido ativo', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({
        items: [
          { id: 'i1', artworkId: 'w1', title: 'A', imageUrl: 'u', price: 50, commissionAmount: 7.5, netAmount: 42.5 },
          { id: 'i3', artworkId: 'w3', title: 'C', imageUrl: 'u', price: 50, commissionAmount: 7.5, netAmount: 42.5 },
        ],
      }),
    );
    prismaMock.orderItem.findMany.mockResolvedValue([{ artworkId: 'w1' }]);
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'cancel'), res);
    expect(res.statusCode).toBe(200);
    expect(prismaMock.orderItem.findMany.mock.calls[0][0].where).toMatchObject({
      artworkId: { in: ['w1', 'w3'] },
      artistOrder: { status: { notIn: ['cancelado', 'reembolsado'] } },
    });
    expect(prismaMock.artwork.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['w3'] } },
      data: { isAvailable: true },
    });
  });

  it('cancel com todas as obras ainda vendidas não chama artwork.updateMany', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo());
    prismaMock.orderItem.findMany.mockResolvedValue([{ artworkId: 'w1' }]);
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'cancel'), res);
    expect(res.statusCode).toBe(200);
    expect(prismaMock.artwork.updateMany).not.toHaveBeenCalled();
  });

  it('só itens de obra excluída: não chama artwork.updateMany', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({
        items: [{ id: 'i2', artworkId: null, title: 'X', imageUrl: 'u', price: 50, commissionAmount: 7.5, netAmount: 42.5 }],
      }),
    );
    const res = makeRes();
    await OrderController.applyAction(actionReq('a1', 'cancel'), res);
    expect(res.statusCode).toBe(200);
    expect(prismaMock.artwork.updateMany).not.toHaveBeenCalled();
  });

  it('corrida: gravação condicional sem linhas afetadas retorna 409', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo());
    prismaMock.artistOrder.updateMany.mockResolvedValue({ count: 0 });
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'cancel'), res);
    expect(res.statusCode).toBe(409);
    expect(res.body.message).toBe('Esta ação não está disponível no status atual do pedido.');
    expect(prismaMock.artwork.updateMany).not.toHaveBeenCalled();
  });

  it('ação inválida no status atual retorna 409', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(makeAo({ status: 'enviado', shippedAt: daysAgo(2) }));
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'cancel'), res);
    expect(res.statusCode).toBe(409);
  });

  it('aplica regras de tempo antes da ação: enviado há 20 dias já é entregue', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({ status: 'enviado', shippedAt: daysAgo(20) }),
    );
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'confirm-delivery'), res);
    expect(res.statusCode).toBe(409);
    expect(prismaMock.artistOrder.updateMany).toHaveBeenCalledWith({
      where: { id: 'ao1', status: 'enviado', disputeOpenedAt: null },
      data: expect.objectContaining({ status: 'entregue' }),
    });
  });

  it('request-return libera as obras para a vitrine', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({ status: 'entregue', shippedAt: daysAgo(5), deliveredAt: daysAgo(2) }),
    );
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'request-return'), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.artistOrder.status).toBe('reembolsado');
    expect(prismaMock.artwork.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['w1'] } },
      data: { isAvailable: true },
    });
  });

  it('open-dispute sem reason retorna 400', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({ status: 'enviado', shippedAt: daysAgo(2) }),
    );
    const res = makeRes();
    await OrderController.applyAction(actionReq('buyer1', 'open-dispute', {}), res);
    expect(res.statusCode).toBe(400);
    expect(prismaMock.artistOrder.updateMany).not.toHaveBeenCalled();
  });

  it('open-dispute grava o motivo', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({ status: 'enviado', shippedAt: daysAgo(2) }),
    );
    const res = makeRes();
    await OrderController.applyAction(
      actionReq('buyer1', 'open-dispute', { reason: ' Não chegou ' }),
      res,
    );
    expect(res.statusCode).toBe(200);
    expect(prismaMock.artistOrder.updateMany.mock.calls[0][0].data).toEqual({
      disputeOpenedAt: NOW,
      disputeReason: 'Não chegou',
    });
  });

  it('refund pelo artista com contestação aberta devolve as obras', async () => {
    prismaMock.artistOrder.findUnique.mockResolvedValue(
      makeAo({ status: 'enviado', shippedAt: daysAgo(2), disputeOpenedAt: daysAgo(1) }),
    );
    const res = makeRes();
    await OrderController.applyAction(actionReq('a1', 'refund'), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.artistOrder.status).toBe('reembolsado');
    expect(prismaMock.artwork.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['w1'] } },
      data: { isAvailable: true },
    });
  });

  it('GET /sales com enviado há 23 dias grava concluído e responde concluído', async () => {
    prismaMock.artistOrder.findMany.mockResolvedValue([
      makeAo({ status: 'enviado', shippedAt: daysAgo(23) }),
    ]);
    const res = makeRes();
    await OrderController.listSales(actionReq('a1', 'x'), res);
    expect(prismaMock.artistOrder.updateMany).toHaveBeenCalledWith({
      where: { id: 'ao1', status: 'enviado', disputeOpenedAt: null },
      data: expect.objectContaining({ status: 'concluido' }),
    });
    const [sale] = res.body.sales;
    expect(sale.status).toBe('concluido');
    expect(sale.payoutReleasedAt).toBeInstanceOf(Date);
    expect(sale.orderCode).toBe('FRM-000001');
    expect(sale.buyerName).toBe('Maria');
    expect(sale.shipping).toEqual(shipping);
    expect(sale.commissionAmount).toBe(15);
    expect(sale.artistNetAmount).toBe(85);
    expect(prismaMock.artistOrder.findMany.mock.calls[0][0].where).toEqual({ artistId: 'a1' });
  });

  it('GET /mine responde na visão do comprador, sem comissão', async () => {
    prismaMock.order.findMany.mockResolvedValue([
      {
        id: 'o1',
        code: 'FRM-000001',
        total: 100,
        paymentMethod: 'pix',
        createdAt: NOW,
        artistOrders: [makeAo()],
      },
    ]);
    const res = makeRes();
    await OrderController.listMine(actionReq('buyer1', 'x'), res);
    expect(prismaMock.order.findMany.mock.calls[0][0]).toMatchObject({
      where: { buyerId: 'buyer1' },
      orderBy: { createdAt: 'desc' },
    });
    const [order] = res.body.orders;
    expect(order.code).toBe('FRM-000001');
    const [ao] = order.artistOrders;
    expect(ao).not.toHaveProperty('commissionAmount');
    expect(ao).not.toHaveProperty('artistNetAmount');
    expect(ao.items[0]).not.toHaveProperty('netAmount');
  });

  it('syncTimeRules relê o estado quando a gravação condicional perde a corrida', async () => {
    const stale = makeAo({ status: 'enviado', shippedAt: daysAgo(20) });
    prismaMock.artistOrder.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.artistOrder.findUnique.mockResolvedValue({ ...stale, status: 'cancelado' });
    const [out] = await syncTimeRules([stale]);
    expect(out.status).toBe('cancelado');
  });
});
