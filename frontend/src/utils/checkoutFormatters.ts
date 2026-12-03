import type { CartItem } from '../types/artwork';
import type {
  BuyerInfo,
  CreditCardInfo,
  PaymentMethod,
  SimulatedOrder,
} from '../types/checkout';

export const BRAZILIAN_STATES = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export function formatCurrencyBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`;
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

export function formatPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatCep(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  return digits.replace(/(\d{5})(\d)/, '$1-$2');
}

export function formatCardNumber(value: string): string {
  const digits = onlyDigits(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export function formatCardExpiry(value: string): string {
  const digits = onlyDigits(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function validateCheckoutForm(
  buyer: BuyerInfo,
  paymentMethod: PaymentMethod,
  card: CreditCardInfo
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (buyer.fullName.trim().length < 3) {
    errors.fullName = 'Informe seu nome completo.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email.trim())) {
    errors.email = 'Informe um e-mail válido.';
  }

  if (onlyDigits(buyer.cpf).length !== 11) {
    errors.cpf = 'Informe um CPF com 11 dígitos.';
  }

  const phoneDigits = onlyDigits(buyer.phone);
  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    errors.phone = 'Informe um telefone com DDD.';
  }

  if (onlyDigits(buyer.zipCode).length !== 8) {
    errors.zipCode = 'Informe um CEP válido com 8 dígitos.';
  }

  if (buyer.street.trim().length < 3) {
    errors.street = 'Informe o logradouro.';
  }

  if (!buyer.number.trim()) {
    errors.number = 'Informe o número.';
  }

  if (buyer.neighborhood.trim().length < 2) {
    errors.neighborhood = 'Informe o bairro.';
  }

  if (buyer.city.trim().length < 2) {
    errors.city = 'Informe a cidade.';
  }

  if (!buyer.state.trim()) {
    errors.state = 'Selecione o estado.';
  }

  if (paymentMethod === 'credit_card') {
    if (onlyDigits(card.cardNumber).length < 13) {
      errors.cardNumber = 'Informe um número de cartão válido.';
    }

    if (card.cardHolder.trim().length < 3) {
      errors.cardHolder = 'Informe o nome impresso no cartão.';
    }

    const expiryMatch = /^(\d{2})\/(\d{2})$/.exec(card.expiry.trim());
    if (!expiryMatch) {
      errors.expiry = 'Use o formato MM/AA.';
    } else {
      const month = Number(expiryMatch[1]);
      if (month < 1 || month > 12) {
        errors.expiry = 'Mês de validade inválido.';
      }
    }

    const cvvDigits = onlyDigits(card.cvv);
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      errors.cvv = 'CVV deve ter 3 ou 4 dígitos.';
    }
  }

  return errors;
}

export function simulateOrderPayment(
  buyer: BuyerInfo,
  paymentMethod: PaymentMethod,
  card: CreditCardInfo,
  items: CartItem[],
  total: number
): Promise<SimulatedOrder> {
  return new Promise((resolve) => {
    setTimeout(() => {
      const randomCode = Math.floor(100000 + Math.random() * 900000);
      const orderNumber = `FRM-${randomCode}`;
      const cardDigits = onlyDigits(card.cardNumber);

      resolve({
        orderNumber,
        createdAt: new Date().toLocaleString('pt-BR'),
        buyer: { ...buyer },
        paymentMethod,
        installments:
          paymentMethod === 'credit_card' ? card.installments : undefined,
        cardLast4:
          paymentMethod === 'credit_card' && cardDigits.length >= 4
            ? cardDigits.slice(-4)
            : undefined,
        pixCode:
          paymentMethod === 'pix'
            ? `00020126580014BR.GOV.BCB.PIX0136framer-marketplace-${randomCode}5204000053039865802BR5918FRAMER ARTE LTDA6009SAO PAULO62070503***6304ABCD`
            : undefined,
        boletoLine:
          paymentMethod === 'boleto'
            ? `23793.38128 60000.000003 00000.${randomCode}0 1 998500000${Math.round(
                total * 100
              )
                .toString()
                .padStart(5, '0')}`
            : undefined,
        items: items.map((item) => ({ ...item })),
        total,
      });
    }, 1300);
  });
}
