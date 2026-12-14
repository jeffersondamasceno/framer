import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';

export function requireArtistRole(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({ message: 'Usuário não autenticado.' });
  }

  if (req.user.role !== 'artista') {
    return res.status(403).json({
      message: 'Acesso negado. Apenas usuários com perfil de artista podem realizar esta ação.',
    });
  }

  return next();
}

type StaffRole = 'moderador' | 'administrador';

const STAFF_ROLE_DENIED_MESSAGE: Record<StaffRole, string> = {
  moderador:
    'Acesso negado. Apenas usuários com perfil de moderador podem realizar esta ação.',
  administrador:
    'Acesso negado. Apenas o administrador do sistema pode realizar esta ação.',
};

function requireActiveStaffRole(role: StaffRole) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Usuário não autenticado.' });
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId },
        select: { role: true, isActive: true },
      });

      if (!user || user.role !== role) {
        return res.status(403).json({ message: STAFF_ROLE_DENIED_MESSAGE[role] });
      }

      if (!user.isActive) {
        return res.status(403).json({ message: 'Esta conta foi desativada.' });
      }

      return next();
    } catch (error) {
      console.error('Erro ao verificar permissões:', error);
      return res.status(500).json({ message: 'Erro interno ao verificar permissões.' });
    }
  };
}

export const requireModeratorRole = requireActiveStaffRole('moderador');
export const requireAdminRole = requireActiveStaffRole('administrador');
