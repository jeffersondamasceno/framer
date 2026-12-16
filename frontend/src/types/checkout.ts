import type { CartItem } from './artwork';

export type PaymentMethod = 'credit_card' | 'pix' | 'boleto';

export interface BuyerInfo {
  fullName: string;
  email: string;
  cpf: string;
  phone: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface ShippingInfo {
  fullName: string;
  phone: string;
  zipCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface CreditCardInfo {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvv: string;
  installments: number;
}

export interface SimulatedOrder {
  orderNumber: string;
  createdAt: string;
  buyer: BuyerInfo;
  paymentMethod: PaymentMethod;
  installments?: number;
  cardLast4?: string;
  pixCode?: string;
  boletoLine?: string;
  items: CartItem[];
  total: number;
}
