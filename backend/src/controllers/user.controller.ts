import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { resolveAvatarUrl, resolveHandle } from '../lib/user-display';
import { canSwitchOwnRole, SELF_ASSIGNABLE_ROLES } from '../lib/staff-accounts';
import { formatArtworksWithRatings } from './artwork.controller';

const updateRoleSchema = z.object({
  role: z.enum(SELF_ASSIGNABLE_ROLES, {
    errorMap: () => ({
      message: 'Perfil deve ser "comprador" ou "artista".',
    }),
  }),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'O nome deve ter pelo menos 2 caracteres.').optional(),
    bio: z
      .string()
      .trim()
      .max(280, 'A bio deve ter no máximo 280 caracteres.')
      .nullable()
      .optional(),
  })
  .refine((data) => data.name !== undefined || data.bio !== undefined, {
    message: 'Informe ao menos um campo para atualizar.',
  });

const artworkProfileInclude = {
  artist: {
    select: { id: true, name: true, avatarUrl: true, handle: true },
  },
  creativeProcess: { orderBy: { order: 'asc' as const } },
};

async function countFollows(userId: string) {
  const [followersCount, followingCount] = await Promise.all([
    prisma.follow.count({ where: { followingId: userId } }),
    prisma.follow.count({ where: { followerId: userId } }),
  ]);
  return { followersCount, followingCount };
}

export class UserController {
  static async getMe(req: Request, res: Response): Promise<void> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
          createdAt: true,
        },
      });

      if (!user) {
        res.status(404).json({ message: 'Usuário não encontrado.' });
        return;
      }

      res.status(200).json({ user });
    } catch (error) {
      console.error('Erro ao buscar perfil:', error);
      res.status(500).json({ message: 'Erro interno ao carregar perfil.' });
    }
  }

  static async updateRole(req: Request, res: Response): Promise<void> {
    const parsed = updateRoleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.errors[0].message });
      return;
    }

    const { role } = parsed.data;

    try {
      const currentUser = await prisma.user.findUnique({
        where: { id: req.user!.userId },
        select: { role: true },
      });

      if (!currentUser) {
        res.status(404).json({ message: 'Usuário não encontrado.' });
        return;
      }

      if (!canSwitchOwnRole(currentUser.role, role)) {
        res.status(403).json({
          message: 'Contas da equipe do Framer não podem alterar o próprio perfil.',
        });
        return;
      }

      const updatedUser = await prisma.user.update({
        where: { id: req.user!.userId },
        data: { role },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
        },
      });

      const token = jwt.sign(
        { userId: updatedUser.id, role: updatedUser.role },
        process.env.JWT_SECRET as string,
        { expiresIn: '7d' }
      );

      res.status(200).json({
        message: `Perfil alterado para ${updatedUser.role}.`,
        user: updatedUser,
        token,
      });
    } catch (error) {
      console.error('Erro ao alterar perfil:', error);
      res.status(500).json({ message: 'Erro interno ao atualizar perfil.' });
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: parsed.error.errors[0].message });
      return;
    }

    try {
      const updatedUser = await prisma.user.update({
        where: { id: req.user!.userId },
        data: {
          ...(parsed.data.name !== undefined && { name: parsed.data.name }),
          ...(parsed.data.bio !== undefined && { bio: parsed.data.bio || null }),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          bio: true,
        },
      });

      res.status(200).json({
        message: 'Dados atualizados com sucesso!',
        user: updatedUser,
      });
    } catch (error) {
      console.error('Erro ao atualizar dados:', error);
      res.status(500).json({ message: 'Erro interno ao atualizar dados.' });
    }
  }

  static async getProfile(req: Request, res: Response): Promise<void> {
    const profileId = String(req.params.id);
    const viewerId = req.user?.userId;

    try {
      const user = await prisma.user.findUnique({
        where: { id: profileId },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
          handle: true,
          bio: true,
          createdAt: true,
        },
      });

      if (!user) {
        res.status(404).json({ message: 'Usuário não encontrado.' });
        return;
      }

      const isOwnProfile = viewerId === user.id;
      const isArtist = user.role === 'artista';

      const [counts, existingFollow] = await Promise.all([
        countFollows(user.id),
        viewerId && !isOwnProfile
          ? prisma.follow.findUnique({
              where: {
                followerId_followingId: {
                  followerId: viewerId,
                  followingId: user.id,
                },
              },
            })
          : Promise.resolve(null),
      ]);

      const profile: Record<string, unknown> = {
        id: user.id,
        name: user.name,
        handle: resolveHandle(user),
        avatarUrl: resolveAvatarUrl(user),
        role: user.role,
        memberSince: user.createdAt,
        followersCount: counts.followersCount,
        followingCount: counts.followingCount,
        isOwnProfile,
        isFollowing: Boolean(existingFollow),
        isPrivate: !isArtist && !isOwnProfile,
      };

      if (isOwnProfile) {
        profile.email = user.email;
      }

      if (isArtist || isOwnProfile) {
        profile.bio = user.bio ?? null;
      }

      if (isArtist) {
        const artworks = await prisma.artwork.findMany({
          where: {
            artistId: user.id,
            ...(!isOwnProfile && { isAvailable: true }),
          },
          include: artworkProfileInclude,
          orderBy: { createdAt: 'desc' },
        });

        const formatted = await formatArtworksWithRatings(artworks, viewerId);
        profile.artworks = formatted;
        profile.stats = {
          artworksCount: formatted.length,
          verifiedCount: formatted.filter((a) => a.hasHumanAuthorshipSeal).length,
          documentedCount: formatted.filter((a) => a.hasDocumentedProcess).length,
          categories: [...new Set(formatted.map((a) => a.category))],
        };
      }

      res.status(200).json({ profile });
    } catch (error) {
      console.error('Erro ao carregar perfil público:', error);
      res.status(500).json({ message: 'Erro interno ao carregar perfil.' });
    }
  }

  static async follow(req: Request, res: Response): Promise<void> {
    const followerId = req.user!.userId;
    const followingId = String(req.params.id);

    if (followerId === followingId) {
      res.status(400).json({ message: 'Você não pode seguir a si mesmo.' });
      return;
    }

    try {
      const target = await prisma.user.findUnique({
        where: { id: followingId },
        select: { id: true, name: true },
      });

      if (!target) {
        res.status(404).json({ message: 'Usuário não encontrado.' });
        return;
      }

      await prisma.follow.upsert({
        where: { followerId_followingId: { followerId, followingId } },
        create: { followerId, followingId },
        update: {},
      });

      const counts = await countFollows(followingId);
      res.status(200).json({
        message: `Você agora segue ${target.name}.`,
        isFollowing: true,
        ...counts,
      });
    } catch (error) {
      console.error('Erro ao seguir usuário:', error);
      res.status(500).json({ message: 'Erro interno ao seguir usuário.' });
    }
  }

  static async unfollow(req: Request, res: Response): Promise<void> {
    const followerId = req.user!.userId;
    const followingId = String(req.params.id);

    try {
      await prisma.follow.deleteMany({ where: { followerId, followingId } });

      const counts = await countFollows(followingId);
      res.status(200).json({
        message: 'Você deixou de seguir este perfil.',
        isFollowing: false,
        ...counts,
      });
    } catch (error) {
      console.error('Erro ao deixar de seguir usuário:', error);
      res.status(500).json({ message: 'Erro interno ao deixar de seguir.' });
    }
  }
}
