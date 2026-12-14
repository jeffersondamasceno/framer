import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { buildCompanyEmail, getCompanyEmailDomain } from '../lib/staff-accounts';

const createModeratorSchema = z.object({
  name: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.'),
  username: z.string().trim().min(1, 'Informe o usuário do e-mail.'),
  password: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.'),
});

const updateModeratorSchema = z.object({
  isActive: z.boolean({
    required_error: 'Informe se a conta deve ficar ativa.',
    invalid_type_error: 'O campo isActive deve ser verdadeiro ou falso.',
  }),
});

const moderatorSelect = {
  id: true,
  name: true,
  email: true,
  isActive: true,
  createdAt: true,
} as const;

export class AdminController {
  static async listModerators(_req: Request, res: Response): Promise<void> {
    try {
      const moderators = await prisma.user.findMany({
        where: { role: 'moderador' },
        select: moderatorSelect,
        orderBy: { createdAt: 'desc' },
      });

      res.status(200).json({ moderators, emailDomain: getCompanyEmailDomain() });
    } catch (error) {
      console.error('Erro ao listar moderadores:', error);
      res.status(500).json({ message: 'Erro interno ao listar moderadores.' });
    }
  }

  static async createModerator(req: Request, res: Response): Promise<void> {
    const parsed = createModeratorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.errors[0].message });
      return;
    }

    const { name, username, password } = parsed.data;

    let email: string;
    try {
      email = buildCompanyEmail(username);
    } catch (error) {
      res.status(400).json({
        message: error instanceof Error ? error.message : 'Usuário do e-mail inválido.',
      });
      return;
    }

    try {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        res.status(409).json({ message: `O e-mail ${email} já está em uso.` });
        return;
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const moderator = await prisma.user.create({
        data: { name, email, passwordHash, role: 'moderador' },
        select: moderatorSelect,
      });

      res.status(201).json({
        message: `Conta de moderador criada para ${moderator.email}.`,
        moderator,
      });
    } catch (error) {
      console.error('Erro ao criar moderador:', error);
      res.status(500).json({ message: 'Erro interno ao criar moderador.' });
    }
  }

  static async updateModerator(req: Request, res: Response): Promise<void> {
    const parsed = updateModeratorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.errors[0].message });
      return;
    }

    const moderatorId = String(req.params.id);

    try {
      const target = await prisma.user.findUnique({
        where: { id: moderatorId },
        select: { role: true },
      });

      if (!target || target.role !== 'moderador') {
        res.status(404).json({ message: 'Moderador não encontrado.' });
        return;
      }

      const moderator = await prisma.user.update({
        where: { id: moderatorId },
        data: { isActive: parsed.data.isActive },
        select: moderatorSelect,
      });

      res.status(200).json({
        message: moderator.isActive
          ? `Conta de ${moderator.name} reativada.`
          : `Conta de ${moderator.name} desativada.`,
        moderator,
      });
    } catch (error) {
      console.error('Erro ao atualizar moderador:', error);
      res.status(500).json({ message: 'Erro interno ao atualizar moderador.' });
    }
  }
}
