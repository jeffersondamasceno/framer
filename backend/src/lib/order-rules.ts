import type { ArtistOrderStatus } from '@prisma/client';

export type { ArtistOrderStatus };

export type OrderTimeline = {
  status: ArtistOrderStatus;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  disputeOpenedAt: Date | null;
};

export type OrderAction =
  | 'ship'
  | 'cancel'
  | 'confirm_delivery'
  | 'request_return'
  | 'open_dispute'
  | 'refund';

export type OrderActor = 'buyer' | 'artist';

export type TimeRulesPatch = Partial<{
  status: ArtistOrderStatus;
  deliveredAt: Date;
  payoutReleasedAt: Date;
}>;

export type TransitionResult =
  | { ok: true; patch: Record<string, unknown> }
  | { ok: false; status: 403 | 409; message: string };

export const AUTO_DELIVERY_DAYS = 15;
export const PAYOUT_HOLD_DAYS = 7;
export const RETURN_WINDOW_DAYS = PAYOUT_HOLD_DAYS;

const DAY_MS = 24 * 60 * 60 * 1000;

const FORBIDDEN_MESSAGE = 'Você não pode realizar esta ação neste pedido.';
export const CONFLICT_MESSAGE = 'Esta ação não está disponível no status atual do pedido.';

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function applyTimeRules(order: OrderTimeline, now: Date): TimeRulesPatch {
  if (order.disputeOpenedAt) return {};

  const patch: TimeRulesPatch = {};
  let status = order.status;
  let deliveredAt = order.deliveredAt;

  if (status === 'enviado' && order.shippedAt) {
    const autoDelivery = addDays(order.shippedAt, AUTO_DELIVERY_DAYS);
    if (autoDelivery <= now) {
      status = 'entregue';
      deliveredAt = autoDelivery;
      patch.status = 'entregue';
      patch.deliveredAt = autoDelivery;
    }
  }

  if (status === 'entregue' && deliveredAt) {
    const payoutRelease = addDays(deliveredAt, PAYOUT_HOLD_DAYS);
    if (payoutRelease <= now) {
      patch.status = 'concluido';
      patch.payoutReleasedAt = payoutRelease;
    }
  }

  return patch;
}

const ALLOWED_ACTORS: Record<OrderAction, OrderActor[]> = {
  ship: ['artist'],
  cancel: ['buyer', 'artist'],
  confirm_delivery: ['buyer'],
  request_return: ['buyer'],
  open_dispute: ['buyer'],
  refund: ['artist'],
};

function withinReturnWindow(order: OrderTimeline, now: Date): boolean {
  return order.deliveredAt !== null && now < addDays(order.deliveredAt, RETURN_WINDOW_DAYS);
}

export function transitionArtistOrder(
  order: OrderTimeline,
  action: OrderAction,
  actor: OrderActor,
  now: Date,
): TransitionResult {
  if (!ALLOWED_ACTORS[action].includes(actor)) {
    return { ok: false, status: 403, message: FORBIDDEN_MESSAGE };
  }

  const conflict: TransitionResult = { ok: false, status: 409, message: CONFLICT_MESSAGE };

  switch (action) {
    case 'ship':
      if (order.status !== 'pago') return conflict;
      return { ok: true, patch: { status: 'enviado', shippedAt: now } };
    case 'cancel':
      if (order.status !== 'pago') return conflict;
      return { ok: true, patch: { status: 'cancelado', cancelledAt: now } };
    case 'confirm_delivery':
      if (order.status !== 'enviado') return conflict;
      return { ok: true, patch: { status: 'entregue', deliveredAt: now } };
    case 'request_return':
      if (order.status !== 'entregue' || !withinReturnWindow(order, now)) return conflict;
      return { ok: true, patch: { status: 'reembolsado', refundedAt: now } };
    case 'open_dispute': {
      if (order.disputeOpenedAt) return conflict;
      const open =
        order.status === 'enviado' ||
        (order.status === 'entregue' && withinReturnWindow(order, now));
      if (!open) return conflict;
      return { ok: true, patch: { disputeOpenedAt: now } };
    }
    case 'refund':
      if (!order.disputeOpenedAt) return conflict;
      if (order.status !== 'enviado' && order.status !== 'entregue') return conflict;
      return { ok: true, patch: { status: 'reembolsado', refundedAt: now } };
  }
}
