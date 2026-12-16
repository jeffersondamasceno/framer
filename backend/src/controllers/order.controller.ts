import { Request, Response } from 'express';
import type { ArtistOrderStatus } from '@prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../lib/prisma';
import { calculateCommission, roundMoney } from '../lib/commission';
import { PLAN_RULES, PLAN_STATE_SELECT, getEffectivePlan } from '../lib/plans';
import {
  createOrderSchema,
  openDisputeSchema,
  shipOrderSchema,
} from '../schemas/order.schema';
import {
  applyTimeRules,
  CONFLICT_MESSAGE,
  transitionArtistOrder,
  type OrderAction,
  type OrderTimeline,
} from '../lib/order-rules';

const CODE_ATTEMPTS = 5;

export class OrderConflictError extends Error {
  constructor(
    message: string,
    public readonly artworkIds: string[],
  ) {
    super(message);
  }
}

class ArtworkClaimRaceError extends Error {
  constructor(public readonly artworkIds: string[]) {
    super('Obras reivindicadas por outro pedido.');
  }
}

type OrderItemRecord = {
  id: string;
  artworkId: string | null;
  title: string;
  imageUrl: string;
  price: number;
  commissionAmount: number;
  netAmount: number;
};

export type ArtistOrderRecord = {
  id: string;
  status: ArtistOrderStatus;
  artist: { id: string; name: string };
  subtotal: number;
  commissionRate: number;
  commissionAmount: number;
  artistNetAmount: number;
  trackingCode: string | null;
  paidAt: Date;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  payoutReleasedAt: Date | null;
  disputeOpenedAt: Date | null;
  items: OrderItemRecord[];
};

export function formatArtistOrder(
  ao: ArtistOrderRecord,
  viewer: 'buyer' | 'artist',
) {
  const isArtist = viewer === 'artist';
  return {
    id: ao.id,
    status: ao.status,
    artist: { id: ao.artist.id, name: ao.artist.name },
    subtotal: ao.subtotal,
    ...(isArtist && {
      commissionRate: ao.commissionRate,
      commissionAmount: ao.commissionAmount,
      artistNetAmount: ao.artistNetAmount,
    }),
    trackingCode: ao.trackingCode,
    paidAt: ao.paidAt,
    shippedAt: ao.shippedAt,
    deliveredAt: ao.deliveredAt,
    payoutReleasedAt: ao.payoutReleasedAt,
    disputeOpenedAt: ao.disputeOpenedAt,
    items: ao.items.map((item) => ({
      id: item.id,
      artworkId: item.artworkId,
      title: item.title,
      imageUrl: item.imageUrl,
      price: item.price,
      ...(isArtist && {
        commissionAmount: item.commissionAmount,
        netAmount: item.netAmount,
      }),
    })),
  };
}

function generateOrderCode(): string {
  const digits = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, '0');
  return `FRM-${digits}`;
}

function isCodeCollision(error: unknown): boolean {
  const e = error as { code?: string; meta?: { target?: unknown } };
  if (e?.code !== 'P2002') return false;
  const target = e.meta?.target;
  return Array.isArray(target) ? target.includes('code') : true;
}

function unavailableMessage(titles: string[]): string {
  return `Estas obras não estão mais disponíveis: ${titles.join(', ')}.`;
}

const ACTION_BY_URL: Record<string, OrderAction> = {
  ship: 'ship',
  cancel: 'cancel',
  'confirm-delivery': 'confirm_delivery',
  'request-return': 'request_return',
  'open-dispute': 'open_dispute',
  refund: 'refund',
};

const ACTION_MESSAGES: Record<OrderAction, string> = {
  ship: 'Pedido marcado como enviado.',
  cancel: 'Pedido cancelado.',
  confirm_delivery: 'Recebimento confirmado.',
  request_return: 'Devolução solicitada. O pedido foi reembolsado.',
  open_dispute: 'Contestação aberta.',
  refund: 'Pedido reembolsado.',
};

const ARTIST_ORDER_INCLUDE = {
  artist: { select: { id: true, name: true } },
  items: true,
} as const;

class StateConflictError extends Error {}

export async function syncTimeRules<T extends OrderTimeline & { id: string }>(
  artistOrders: T[],
): Promise<T[]> {
  const now = new Date();
  return Promise.all(
    artistOrders.map(async (ao) => {
      const patch = applyTimeRules(ao, now);
      if (Object.keys(patch).length === 0) return ao;
      const { count } = await prisma.artistOrder.updateMany({
        where: { id: ao.id, status: ao.status, disputeOpenedAt: null },
        data: patch,
      });
      if (count === 1) return { ...ao, ...patch };
      const fresh = await prisma.artistOrder.findUnique({ where: { id: ao.id } });
      return fresh ? { ...ao, ...fresh } : ao;
    }),
  );
}

export class OrderController {
  static async create(req: Request, res: Response) {
    try {
      const buyerId = req.user!.userId;
      const { artworkIds, paymentMethod, shipping } = createOrderSchema.parse(
        req.body,
      );
      const now = new Date();

      for (let attempt = 1; attempt <= CODE_ATTEMPTS; attempt++) {
        try {
          const order = await prisma.$transaction(async (tx) => {
            const artworks = await tx.artwork.findMany({
              where: { id: { in: artworkIds } },
              select: {
                id: true,
                title: true,
                imageUrl: true,
                price: true,
                isAvailable: true,
                artistId: true,
                artist: {
                  select: { id: true, name: true, ...PLAN_STATE_SELECT },
                },
              },
            });
            const byId = new Map(artworks.map((a) => [a.id, a]));

            const own = artworks.filter((a) => a.artistId === buyerId);
            if (own.length > 0) {
              throw new OrderConflictError(
                `Você não pode comprar a própria obra: ${own
                  .map((a) => a.title)
                  .join(', ')}.`,
                own.map((a) => a.id),
              );
            }

            const unavailable = artworkIds.filter((id) => {
              const artwork = byId.get(id);
              return !artwork || !artwork.isAvailable;
            });
            if (unavailable.length > 0) {
              throw new OrderConflictError(
                unavailableMessage(
                  unavailable.map((id) => byId.get(id)?.title ?? 'uma obra removida'),
                ),
                unavailable,
              );
            }

            const claimed = await tx.artwork.updateMany({
              where: { id: { in: artworkIds }, isAvailable: true },
              data: { isAvailable: false },
            });
            if (claimed.count !== artworkIds.length) {
              throw new ArtworkClaimRaceError(artworkIds);
            }

            const groups = new Map<string, typeof artworks>();
            for (const artwork of artworks) {
              const list = groups.get(artwork.artistId) ?? [];
              list.push(artwork);
              groups.set(artwork.artistId, list);
            }

            const artistOrders = [...groups.entries()].map(([artistId, list]) => {
              const rate =
                PLAN_RULES[getEffectivePlan(list[0].artist, now)].commissionRate;
              const items = list.map((a) => {
                const { commission, net } = calculateCommission(a.price, rate);
                return {
                  artworkId: a.id,
                  title: a.title,
                  imageUrl: a.imageUrl,
                  price: a.price,
                  commissionAmount: commission,
                  netAmount: net,
                };
              });
              const sum = (pick: (i: (typeof items)[number]) => number) =>
                roundMoney(items.reduce((acc, i) => acc + pick(i), 0));
              return {
                artistId,
                commissionRate: rate,
                subtotal: sum((i) => i.price),
                commissionAmount: sum((i) => i.commissionAmount),
                artistNetAmount: sum((i) => i.netAmount),
                items: { create: items },
              };
            });

            return tx.order.create({
              data: {
                code: generateOrderCode(),
                buyerId,
                paymentMethod,
                total: roundMoney(
                  artistOrders.reduce((acc, ao) => acc + ao.subtotal, 0),
                ),
                shipping,
                artistOrders: { create: artistOrders },
              },
              include: {
                artistOrders: {
                  include: {
                    artist: { select: { id: true, name: true } },
                    items: true,
                  },
                },
              },
            });
          });

          return res.status(201).json({
            message: 'Pedido confirmado (pagamento simulado).',
            order: {
              id: order.id,
              code: order.code,
              total: order.total,
              paymentMethod: order.paymentMethod,
              createdAt: order.createdAt,
              artistOrders: order.artistOrders.map((ao) =>
                formatArtistOrder(ao, 'buyer'),
              ),
            },
          });
        } catch (error) {
          if (isCodeCollision(error) && attempt < CODE_ATTEMPTS) continue;
          throw error;
        }
      }
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: error.errors[0]?.message ?? 'Dados do pedido inválidos.',
          errors: error.errors,
        });
      }
      if (error instanceof OrderConflictError) {
        return res
          .status(409)
          .json({ message: error.message, artworkIds: error.artworkIds });
      }
      if (error instanceof ArtworkClaimRaceError) {
        const lost = await prisma.artwork.findMany({
          where: { id: { in: error.artworkIds }, isAvailable: false },
          select: { id: true, title: true },
        });
        return res.status(409).json({
          message:
            lost.length > 0
              ? unavailableMessage(lost.map((a) => a.title))
              : 'Algumas obras do carrinho acabaram de ser compradas. Revise o carrinho e tente novamente.',
          artworkIds: lost.map((a) => a.id),
        });
      }
      console.error(error);
      return res.status(500).json({ message: 'Erro ao criar o pedido.' });
    }
  }
  static async listMine(req: Request, res: Response) {
    try {
      const orders = await prisma.order.findMany({
        where: { buyerId: req.user!.userId },
        orderBy: { createdAt: 'desc' },
        include: { artistOrders: { include: ARTIST_ORDER_INCLUDE } },
      });
      const result = await Promise.all(
        orders.map(async (order) => {
          const artistOrders = await syncTimeRules(order.artistOrders);
          return {
            id: order.id,
            code: order.code,
            total: order.total,
            paymentMethod: order.paymentMethod,
            createdAt: order.createdAt,
            artistOrders: artistOrders.map((ao) => formatArtistOrder(ao, 'buyer')),
          };
        }),
      );
      return res.json({ orders: result });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao listar seus pedidos.' });
    }
  }

  static async listSales(req: Request, res: Response) {
    try {
      const records = await prisma.artistOrder.findMany({
        where: { artistId: req.user!.userId },
        orderBy: { paidAt: 'desc' },
        include: {
          ...ARTIST_ORDER_INCLUDE,
          order: {
            select: {
              code: true,
              shipping: true,
              buyer: { select: { name: true } },
            },
          },
        },
      });
      const synced = await syncTimeRules(records);
      return res.json({
        sales: synced.map((ao) => ({
          ...formatArtistOrder(ao, 'artist'),
          disputeReason: ao.disputeReason ?? null,
          orderCode: ao.order.code,
          buyerName: ao.order.buyer.name,
          shipping: ao.order.shipping,
        })),
      });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: 'Erro ao listar suas vendas.' });
    }
  }

  static async applyAction(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const id = String(req.params.id);
      const action = ACTION_BY_URL[String(req.params.action)];
      if (!action) {
        return res.status(404).json({ message: 'Ação não encontrada.' });
      }

      const found = await prisma.artistOrder.findUnique({
        where: { id },
        include: {
          ...ARTIST_ORDER_INCLUDE,
          order: { select: { buyerId: true } },
        },
      });
      const actor =
        found && userId === found.artistId
          ? 'artist'
          : found && userId === found.order.buyerId
            ? 'buyer'
            : null;
      if (!found || !actor) {
        return res.status(404).json({ message: 'Pedido não encontrado.' });
      }

      const extra: Record<string, unknown> = {};
      if (action === 'ship') {
        extra.trackingCode = shipOrderSchema.parse(req.body).trackingCode;
      } else if (action === 'open_dispute') {
        extra.disputeReason = openDisputeSchema.parse(req.body).reason;
      }

      const [current] = await syncTimeRules([found]);
      const now = new Date();
      const result = transitionArtistOrder(current, action, actor, now);
      if (!result.ok) {
        return res.status(result.status).json({ message: result.message });
      }
      const patch = { ...result.patch, ...extra };

      await prisma.$transaction(async (tx) => {
        const { count } = await tx.artistOrder.updateMany({
          where: {
            id,
            status: current.status,
            disputeOpenedAt: current.disputeOpenedAt,
          },
          data: patch,
        });
        if (count === 0) throw new StateConflictError();

        if (action === 'cancel' || action === 'refund' || action === 'request_return') {
          const artworkIds = current.items
            .map((item) => item.artworkId)
            .filter((artworkId): artworkId is string => artworkId !== null);
          if (artworkIds.length > 0) {
            const stillSold = await tx.orderItem.findMany({
              where: {
                artworkId: { in: artworkIds },
                artistOrderId: { not: id },
                artistOrder: { status: { notIn: ['cancelado', 'reembolsado'] } },
              },
              select: { artworkId: true },
            });
            const blocked = new Set(stillSold.map((item) => item.artworkId));
            const relist = artworkIds.filter((artworkId) => !blocked.has(artworkId));
            if (relist.length > 0) {
              await tx.artwork.updateMany({
                where: { id: { in: relist } },
                data: { isAvailable: true },
              });
            }
          }
        }
      });

      const { order: _order, ...record } = current;
      return res.json({
        message: ACTION_MESSAGES[action],
        artistOrder: formatArtistOrder({ ...record, ...patch }, actor),
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: error.errors[0]?.message ?? 'Dados inválidos.',
          errors: error.errors,
        });
      }
      if (error instanceof StateConflictError) {
        return res.status(409).json({ message: CONFLICT_MESSAGE });
      }
      console.error(error);
      return res.status(500).json({ message: 'Erro ao atualizar o pedido.' });
    }
  }
}
