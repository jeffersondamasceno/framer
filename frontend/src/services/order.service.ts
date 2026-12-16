import { apiRequest } from './api';
import type { PaymentMethod, ShippingInfo } from '../types/checkout';
import type { ArtistOrder, Order, Sale } from '../types/order';

export interface CreateOrderInput {
  artworkIds: string[];
  paymentMethod: PaymentMethod;
  shipping: ShippingInfo;
}

export type OrderAction =
  | 'ship'
  | 'cancel'
  | 'confirm-delivery'
  | 'request-return'
  | 'open-dispute'
  | 'refund';

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const data = await apiRequest<{ message: string; order: Order }>('/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.order;
}

export async function listMyOrders(): Promise<Order[]> {
  const data = await apiRequest<{ orders: Order[] }>('/orders/mine');
  return data.orders;
}

export async function listMySales(): Promise<Sale[]> {
  const data = await apiRequest<{ sales: Sale[] }>('/orders/sales');
  return data.sales;
}

export async function runOrderAction(
  artistOrderId: string,
  action: OrderAction,
  body?: { trackingCode?: string; reason?: string }
): Promise<ArtistOrder> {
  const data = await apiRequest<{ message: string; artistOrder: ArtistOrder }>(
    `/orders/artist-orders/${artistOrderId}/${action}`,
    { method: 'PATCH', body: JSON.stringify(body ?? {}) }
  );
  return data.artistOrder;
}
