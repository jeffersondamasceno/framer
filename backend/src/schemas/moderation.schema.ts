import { z } from 'zod';

export const listModerationQuerySchema = z.object({
  status: z
    .enum(['all', 'pending', 'approved', 'rejected', 'changes_requested'])
    .optional()
    .default('all'),
  search: z.string().optional(),
});

export const reviewSubmissionSchema = z.object({
  decision: z.enum(['approved', 'changes_requested', 'rejected'], {
    errorMap: () => ({
      message:
        'Decisão deve ser "approved", "changes_requested" ou "rejected".',
    }),
  }),
  note: z
    .string()
    .trim()
    .max(2000, 'O parecer deve ter no máximo 2000 caracteres.')
    .optional()
    .default(''),
  reasons: z.array(z.string().trim().min(1)).optional().default([]),
  checklist: z.array(z.string().trim().min(1)).optional().default([]),
});
