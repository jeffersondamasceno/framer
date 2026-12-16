import type { PaymentMethod, ShippingInfo } from './checkout';

export type ArtistOrderStatus =
  | 'aguardando_pagamento'
  | 'pago'
  | 'enviado'
  | 'entregue'
  | 'concluido'
  | 'cancelado'
  | 'reembolsado';

export interface OrderItem {
  id: string;
  artworkId: string | null;
  title: string;
  imageUrl: string;
  price: number;
  commissionAmount?: number;
  netAmount?: number;
}

export interface ArtistOrder {
  id: string;
  status: ArtistOrderStatus;
  artist: { id: string; name: string };
  subtotal: number;
  commissionRate?: number;
  commissionAmount?: number;
  artistNetAmount?: number;
  trackingCode: string | null;
  paidAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  payoutReleasedAt: string | null;
  disputeOpenedAt: string | null;
  items: OrderItem[];
}

export interface Order {
  id: string;
  code: string;
  total: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
  artistOrders: ArtistOrder[];
}

export interface Sale extends ArtistOrder {
  disputeReason: string | null;
  orderCode: string;
  buyerName: string;
  shipping: ShippingInfo;
}
