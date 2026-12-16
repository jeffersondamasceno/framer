import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { resolveAvatarUrl, resolveHandle } from '../lib/user-display';
import { canSwitchOwnRole, SELF_ASSIGNABLE_ROLES } from '../lib/staff-accounts';
import { formatArtworksWithRatings, getRatingSummaries } from './artwork.controller';
import { syncTimeRules } from './order.controller';
import { roundMoney } from '../lib/commission';
import { buildFollowerSeries, conversionRate } from '../lib/artist-stats';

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

  static async getMyStats(req: Request, res: Response): Promise<void> {
    try {
      const artistId = req.user!.userId;

      const [artworks, followRows, rawOrders] = await Promise.all([
        prisma.artwork.findMany({
          where: { artistId },
          select: { id: true, title: true, imageUrl: true },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.follow.findMany({
          where: { followingId: artistId },
          select: { createdAt: true },
        }),
        prisma.artistOrder.findMany({
          where: { artistId },
          include: { items: true },
        }),
      ]);

      const artistOrders = await syncTimeRules(rawOrders);
      const artworkIds = artworks.map((a) => a.id);

      const [viewGroups, ratings] = await Promise.all([
        artworkIds.length === 0
          ? Promise.resolve([])
          : prisma.artworkView.groupBy({
              by: ['artworkId'],
              where: { artworkId: { in: artworkIds } },
              _count: true,
            }),
        getRatingSummaries(artworkIds),
      ]);
      const viewsByArtwork = new Map(
        viewGroups.map((g) => [g.artworkId, g._count as number]),
      );

      const INVALID_SALE = ['cancelado', 'reembolsado', 'aguardando_pagamento'];
      const netByArtwork = new Map<string, number>();
      let sales = 0;
      let netRevenue = 0;
      let releasedRevenue = 0;
      for (const order of artistOrders) {
        if (INVALID_SALE.includes(order.status)) continue;
        for (const item of order.items) {
          sales += 1;
          netRevenue += item.netAmount;
          if (order.status === 'concluido') releasedRevenue += item.netAmount;
          if (item.artworkId) netByArtwork.set(item.artworkId, item.netAmount);
        }
      }

      const artworkStats = artworks.map((a) => {
        const rating = ratings.get(a.id);
        return {
          id: a.id,
          title: a.title,
          imageUrl: a.imageUrl,
          views: viewsByArtwork.get(a.id) ?? 0,
          likes: rating?.likesCount ?? 0,
          dislikes: rating?.dislikesCount ?? 0,
          sold: netByArtwork.has(a.id),
          netAmount: netByArtwork.get(a.id) ?? null,
        };
      });

      const views = artworkStats.reduce((sum, a) => sum + a.views, 0);
      res.status(200).json({
        totals: {
          views,
          likes: artworkStats.reduce((sum, a) => sum + a.likes, 0),
          dislikes: artworkStats.reduce((sum, a) => sum + a.dislikes, 0),
          sales,
          netRevenue: roundMoney(netRevenue),
          releasedRevenue: roundMoney(releasedRevenue),
          conversionRate: conversionRate(sales, views),
          followers: followRows.length,
        },
        artworks: artworkStats,
        followersSeries: buildFollowerSeries(
          followRows.map((f) => f.createdAt),
          new Date(),
        ),
      });
    } catch (error) {
      console.error('Erro ao buscar estatísticas do artista:', error);
      res.status(500).json({ message: 'Erro interno ao buscar estatísticas.' });
    }
  }
}
