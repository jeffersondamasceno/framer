import { z } from 'zod';

export const ARTWORK_REPORT_REASONS = [
  'ai_generated',
  'plagiarism',
  'inappropriate_content',
  'misleading_info',
  'spam',
  'other',
] as const;

export const USER_REPORT_REASONS = [
  'impersonation',
  'harassment',
  'scam',
  'inappropriate_profile',
  'spam',
  'other',
] as const;

const DETAILS_MAX_LENGTH = 1000;
const OTHER_DETAILS_MIN_LENGTH = 10;

export const createReportSchema = z
  .object({
    targetType: z.enum(['user', 'artwork'], {
      errorMap: () => ({ message: 'Tipo de denúncia deve ser "user" ou "artwork".' }),
    }),
    targetId: z.string().trim().min(1, 'Informe o alvo da denúncia.'),
    reason: z.string().trim().min(1, 'Selecione um motivo para a denúncia.'),
    details: z
      .string()
      .trim()
      .max(DETAILS_MAX_LENGTH, `A descrição deve ter no máximo ${DETAILS_MAX_LENGTH} caracteres.`)
      .optional()
      .default(''),
  })
  .superRefine((data, ctx) => {
    const allowedReasons: readonly string[] =
      data.targetType === 'artwork' ? ARTWORK_REPORT_REASONS : USER_REPORT_REASONS;

    if (!allowedReasons.includes(data.reason)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Motivo de denúncia inválido.',
      });
    }

    if (data.reason === 'other' && data.details.length < OTHER_DETAILS_MIN_LENGTH) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['details'],
        message: `Descreva o motivo com pelo menos ${OTHER_DETAILS_MIN_LENGTH} caracteres.`,
      });
    }
  });

export const listReportsQuerySchema = z.object({
  status: z.enum(['all', 'pending', 'resolved', 'dismissed']).optional().default('pending'),
  type: z.enum(['all', 'user', 'artwork']).optional().default('all'),
});

export const resolveReportSchema = z.object({
  status: z.enum(['resolved', 'dismissed'], {
    errorMap: () => ({ message: 'Decisão deve ser "resolved" ou "dismissed".' }),
  }),
  note: z
    .string()
    .trim()
    .max(2000, 'A observação deve ter no máximo 2000 caracteres.')
    .optional()
    .default(''),
  applyToTarget: z.boolean().optional().default(false),
});
