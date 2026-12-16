import { z } from 'zod';

export const shippingSchema = z.object({
  fullName: z.string().trim().min(2, 'Informe o nome completo.'),
  phone: z.string().trim().min(8, 'Informe um telefone válido.'),
  zipCode: z.string().trim().min(8, 'Informe um CEP válido.'),
  street: z.string().trim().min(2, 'Informe a rua.'),
  number: z.string().trim().min(1, 'Informe o número.'),
  complement: z.string().trim().optional(),
  neighborhood: z.string().trim().min(2, 'Informe o bairro.'),
  city: z.string().trim().min(2, 'Informe a cidade.'),
  state: z.string().trim().min(2, 'Informe o estado.'),
});

export const createOrderSchema = z.object({
  artworkIds: z
    .array(z.string().min(1))
    .min(1, 'Seu carrinho está vazio.')
    .max(50, 'O pedido pode ter no máximo 50 obras.')
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'O carrinho contém obras repetidas.',
    }),
  paymentMethod: z.enum(['credit_card', 'pix', 'boleto'], {
    errorMap: () => ({ message: 'Forma de pagamento inválida.' }),
  }),
  shipping: shippingSchema,
});

export const shipOrderSchema = z.object({
  trackingCode: z
    .string({ required_error: 'Informe o código de rastreio.' })
    .trim()
    .min(3, 'O código de rastreio deve ter ao menos 3 caracteres.')
    .max(50, 'O código de rastreio deve ter no máximo 50 caracteres.'),
});

export const openDisputeSchema = z.object({
  reason: z
    .string({ required_error: 'Informe o motivo da contestação.' })
    .trim()
    .min(5, 'O motivo deve ter ao menos 5 caracteres.')
    .max(500, 'O motivo deve ter no máximo 500 caracteres.'),
});
