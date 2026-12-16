import type { ArtistOrderStatus } from '../types/order';

export const orderStatusLabel: Record<ArtistOrderStatus, string> = {
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  enviado: 'Enviado',
  entregue: 'Entregue',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  reembolsado: 'Reembolsado',
};

export function getOrderStatusBadgeClass(status: ArtistOrderStatus): string {
  switch (status) {
    case 'concluido':
      return 'bg-success-subtle text-success border border-success-subtle';
    case 'cancelado':
    case 'reembolsado':
      return 'bg-light text-secondary border border-framer-subtle';
    default:
      return 'bg-framer-surface text-framer border border-framer-subtle';
  }
}
