import { applyTimeRules, transitionArtistOrder, type OrderTimeline } from './order-rules';

const now = new Date('2026-12-15T12:00:00Z');

function order(overrides: Partial<OrderTimeline>): OrderTimeline {
  return {
    status: 'pago',
    shippedAt: null,
    deliveredAt: null,
    disputeOpenedAt: null,
    ...overrides,
  };
}

describe('applyTimeRules', () => {
  it('enviado há 16 dias vira entregue com deliveredAt = envio + 15 dias', () => {
    const result = applyTimeRules(
      order({ status: 'enviado', shippedAt: new Date('2026-11-29T12:00:00Z') }),
      now,
    );
    expect(result).toEqual({
      status: 'entregue',
      deliveredAt: new Date('2026-12-14T12:00:00Z'),
    });
  });

  it('enviado há 25 dias vira concluído direto, com repasse liberado', () => {
    const result = applyTimeRules(
      order({ status: 'enviado', shippedAt: new Date('2026-11-20T12:00:00Z') }),
      now,
    );
    expect(result).toEqual({
      status: 'concluido',
      deliveredAt: new Date('2026-12-05T12:00:00Z'),
      payoutReleasedAt: new Date('2026-12-12T12:00:00Z'),
    });
  });

  it('entregue há 5 dias não muda nada', () => {
    const result = applyTimeRules(
      order({ status: 'entregue', deliveredAt: new Date('2026-12-10T12:00:00Z') }),
      now,
    );
    expect(result).toEqual({});
  });

  it('entregue há 7 dias ou mais vira concluído', () => {
    const result = applyTimeRules(
      order({ status: 'entregue', deliveredAt: new Date('2026-12-08T12:00:00Z') }),
      now,
    );
    expect(result).toEqual({
      status: 'concluido',
      payoutReleasedAt: new Date('2026-12-15T12:00:00Z'),
    });
  });

  it('com contestação aberta nada acontece', () => {
    const result = applyTimeRules(
      order({
        status: 'enviado',
        shippedAt: new Date('2026-11-20T12:00:00Z'),
        disputeOpenedAt: new Date('2026-11-25T12:00:00Z'),
      }),
      now,
    );
    expect(result).toEqual({});
  });

  it('enviado recentemente não muda nada', () => {
    const result = applyTimeRules(
      order({ status: 'enviado', shippedAt: new Date('2026-12-10T12:00:00Z') }),
      now,
    );
    expect(result).toEqual({});
  });

  it('pago não muda nada', () => {
    expect(applyTimeRules(order({ status: 'pago' }), now)).toEqual({});
  });
});

describe('transitionArtistOrder', () => {
  it('artista envia pedido pago', () => {
    expect(transitionArtistOrder(order({ status: 'pago' }), 'ship', 'artist', now)).toEqual({
      ok: true,
      patch: { status: 'enviado', shippedAt: now },
    });
  });

  it('comprador cancela pedido pago', () => {
    expect(transitionArtistOrder(order({ status: 'pago' }), 'cancel', 'buyer', now)).toEqual({
      ok: true,
      patch: { status: 'cancelado', cancelledAt: now },
    });
  });

  it('artista cancela pedido pago', () => {
    expect(transitionArtistOrder(order({ status: 'pago' }), 'cancel', 'artist', now)).toEqual({
      ok: true,
      patch: { status: 'cancelado', cancelledAt: now },
    });
  });

  it('comprador confirma entrega de pedido enviado', () => {
    const result = transitionArtistOrder(
      order({ status: 'enviado', shippedAt: new Date('2026-12-10T12:00:00Z') }),
      'confirm_delivery',
      'buyer',
      now,
    );
    expect(result).toEqual({ ok: true, patch: { status: 'entregue', deliveredAt: now } });
  });

  it('comprador pede devolução dentro dos 7 dias', () => {
    const result = transitionArtistOrder(
      order({ status: 'entregue', deliveredAt: new Date('2026-12-10T12:00:00Z') }),
      'request_return',
      'buyer',
      now,
    );
    expect(result).toEqual({ ok: true, patch: { status: 'reembolsado', refundedAt: now } });
  });

  it('comprador abre contestação em pedido enviado', () => {
    const result = transitionArtistOrder(
      order({ status: 'enviado', shippedAt: new Date('2026-12-10T12:00:00Z') }),
      'open_dispute',
      'buyer',
      now,
    );
    expect(result).toEqual({ ok: true, patch: { disputeOpenedAt: now } });
  });

  it('comprador abre contestação em pedido entregue dentro dos 7 dias', () => {
    const result = transitionArtistOrder(
      order({ status: 'entregue', deliveredAt: new Date('2026-12-10T12:00:00Z') }),
      'open_dispute',
      'buyer',
      now,
    );
    expect(result).toEqual({ ok: true, patch: { disputeOpenedAt: now } });
  });

  it('artista reembolsa com contestação aberta', () => {
    const result = transitionArtistOrder(
      order({
        status: 'enviado',
        shippedAt: new Date('2026-12-01T12:00:00Z'),
        disputeOpenedAt: new Date('2026-12-12T12:00:00Z'),
      }),
      'refund',
      'artist',
      now,
    );
    expect(result).toEqual({ ok: true, patch: { status: 'reembolsado', refundedAt: now } });
  });

  it('enviar pelo comprador retorna 403', () => {
    expect(transitionArtistOrder(order({ status: 'pago' }), 'ship', 'buyer', now)).toEqual({
      ok: false,
      status: 403,
      message: 'Você não pode realizar esta ação neste pedido.',
    });
  });

  it('ator errado tem prioridade sobre estado errado', () => {
    const result = transitionArtistOrder(order({ status: 'enviado' }), 'ship', 'buyer', now);
    expect(result).toMatchObject({ ok: false, status: 403 });
  });

  it('cancelar pedido enviado retorna 409', () => {
    expect(
      transitionArtistOrder(
        order({ status: 'enviado', shippedAt: new Date('2026-12-10T12:00:00Z') }),
        'cancel',
        'buyer',
        now,
      ),
    ).toEqual({
      ok: false,
      status: 409,
      message: 'Esta ação não está disponível no status atual do pedido.',
    });
  });

  it('devolução no 8º dia retorna 409', () => {
    const result = transitionArtistOrder(
      order({ status: 'entregue', deliveredAt: new Date('2026-12-07T12:00:00Z') }),
      'request_return',
      'buyer',
      now,
    );
    expect(result).toMatchObject({ ok: false, status: 409 });
  });

  it('contestação em pedido entregue fora dos 7 dias retorna 409', () => {
    const result = transitionArtistOrder(
      order({ status: 'entregue', deliveredAt: new Date('2026-12-07T12:00:00Z') }),
      'open_dispute',
      'buyer',
      now,
    );
    expect(result).toMatchObject({ ok: false, status: 409 });
  });

  it('abrir contestação já aberta retorna 409', () => {
    const result = transitionArtistOrder(
      order({
        status: 'enviado',
        shippedAt: new Date('2026-12-01T12:00:00Z'),
        disputeOpenedAt: new Date('2026-12-12T12:00:00Z'),
      }),
      'open_dispute',
      'buyer',
      now,
    );
    expect(result).toMatchObject({ ok: false, status: 409 });
  });

  it('reembolsar sem contestação retorna 409', () => {
    const result = transitionArtistOrder(
      order({ status: 'enviado', shippedAt: new Date('2026-12-01T12:00:00Z') }),
      'refund',
      'artist',
      now,
    );
    expect(result).toMatchObject({ ok: false, status: 409 });
  });

  it.each(['reembolsado', 'cancelado', 'concluido'] as const)(
    'reembolsar pedido %s com contestação registrada retorna 409',
    (status) => {
      const result = transitionArtistOrder(
        order({ status, disputeOpenedAt: new Date('2026-12-12T12:00:00Z') }),
        'refund',
        'artist',
        now,
      );
      expect(result).toMatchObject({ ok: false, status: 409 });
    },
  );

  it.each(['pago', 'concluido'] as const)('abrir contestação em pedido %s retorna 409', (status) => {
    const result = transitionArtistOrder(order({ status }), 'open_dispute', 'buyer', now);
    expect(result).toMatchObject({ ok: false, status: 409 });
  });

  it('pedir devolução de pedido concluído retorna 409', () => {
    const result = transitionArtistOrder(
      order({ status: 'concluido', deliveredAt: new Date('2026-12-10T12:00:00Z') }),
      'request_return',
      'buyer',
      now,
    );
    expect(result).toMatchObject({ ok: false, status: 409 });
  });
});
