import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { prisma } from '../lib/prisma';
import {
  listModerationQuerySchema,
  reviewSubmissionSchema,
} from '../schemas/moderation.schema';
import { formatDateTimePt, formatRelativeTimePt } from '../lib/date-format';
import {
  HAS_EVIDENCE_FILTER,
  hasEvidenceToReview,
  NO_EVIDENCE_TO_REVIEW_MESSAGE,
} from '../lib/artwork-evidence';
import { getEffectivePlan, PLAN_STATE_SELECT } from '../lib/plans';
import { sortModerationQueue } from '../lib/moderation-queue';

const NOTIFICATION_HAS_EVIDENCE = { artwork: HAS_EVIDENCE_FILTER };

function formatSubmissionResponse(artwork: any) {
  const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    artwork.artist.name
  )}&background=random`;

  const generatedHandle =
    artwork.artist.handle ||
    `@${artwork.artist.name.toLowerCase().replace(/\s+/g, '')}`;

  const unreadNotifications = Array.isArray(artwork.notifications)
    ? artwork.notifications.some((notif: { isRead: boolean }) => !notif.isRead)
    : false;

  return {
    id: artwork.id,
    title: artwork.title,
    description: artwork.description,
    category: artwork.category,
    technique: artwork.technique,
    dimensions: artwork.dimensions,
    price: artwork.price,
    imageUrl: artwork.imageUrl,
    artistId: artwork.artist.id,
    artistName: artwork.artist.name,
    artistHandle: generatedHandle,
    artistAvatar: artwork.artist.avatarUrl || defaultAvatar,
    submittedAt: formatDateTimePt(artwork.submittedAt),
    submittedRelative: formatRelativeTimePt(artwork.submittedAt),
    status: artwork.moderationStatus,
    isUnread: unreadNotifications,
    creativeProcess: artwork.creativeProcess,
    moderationNote: artwork.moderationNote ?? null,
    moderationReasons: artwork.moderationReasons ?? [],
    moderationChecklist: artwork.moderationChecklist ?? [],
    reviewedAt: artwork.reviewedAt ? formatDateTimePt(artwork.reviewedAt) : null,
    reviewedByName: artwork.reviewedBy?.name ?? null,
    hasHumanAuthorshipSeal: artwork.moderationStatus === 'approved',
  };
}

function formatNotificationResponse(notification: any) {
  const generatedHandle =
    notification.artwork.artist.handle ||
    `@${notification.artwork.artist.name.toLowerCase().replace(/\s+/g, '')}`;

  return {
    id: notification.id,
    submissionId: notification.artworkId,
    artworkTitle: notification.artwork.title,
    artistName: notification.artwork.artist.name,
    artistHandle: generatedHandle,
    thumbnailUrl: notification.artwork.imageUrl,
    stepsCount: notification.stepsCount,
    createdAt: formatRelativeTimePt(notification.createdAt),
    isRead: notification.isRead,
    message: notification.message,
  };
}

export class ModerationController {
  async listSubmissions(req: Request, res: Response) {
    try {
      const { status, search } = listModerationQuerySchema.parse(req.query);

      const where: any = { ...HAS_EVIDENCE_FILTER };

      if (status !== 'all') {
        where.moderationStatus = status;
      }

      if (search && search.trim() !== '') {
        where.OR = [
          { title: { contains: search.trim(), mode: 'insensitive' } },
          { category: { contains: search.trim(), mode: 'insensitive' } },
          { technique: { contains: search.trim(), mode: 'insensitive' } },
          {
            artist: {
              name: { contains: search.trim(), mode: 'insensitive' },
            },
          },
        ];
      }

      const [
        artworks,
        totalAll,
        pendingCount,
        approvedCount,
        rejectedCount,
        changesRequestedCount,
        unreadNotificationsCount,
      ] = await Promise.all([
        prisma.artwork.findMany({
          where,
          include: {
            artist: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                handle: true,
                ...PLAN_STATE_SELECT,
              },
            },
            reviewedBy: {
              select: {
                id: true,
                name: true,
              },
            },
            creativeProcess: {
              orderBy: { order: 'asc' },
            },
            notifications: {
              where: { isRead: false },
              select: { id: true, isRead: true },
            },
          },
        }),
        prisma.artwork.count({ where: HAS_EVIDENCE_FILTER }),
        prisma.artwork.count({
          where: { ...HAS_EVIDENCE_FILTER, moderationStatus: 'pending' },
        }),
        prisma.artwork.count({
          where: { ...HAS_EVIDENCE_FILTER, moderationStatus: 'approved' },
        }),
        prisma.artwork.count({
          where: { ...HAS_EVIDENCE_FILTER, moderationStatus: 'rejected' },
        }),
        prisma.artwork.count({
          where: { ...HAS_EVIDENCE_FILTER, moderationStatus: 'changes_requested' },
        }),
        prisma.moderatorNotification.count({
          where: { ...NOTIFICATION_HAS_EVIDENCE, isRead: false },
        }),
      ]);

      const now = new Date();
      const queue = sortModerationQueue(
        artworks.map((artwork) => ({
          artwork,
          status: artwork.moderationStatus,
          submittedAt: artwork.submittedAt,
          artistPlan: getEffectivePlan(artwork.artist, now),
        })),
        now
      );

      return res.json({
        submissions: queue.map(({ artwork }) => formatSubmissionResponse(artwork)),
        counts: {
          all: totalAll,
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
          changes_requested: changesRequestedCount,
          unreadNotifications: unreadNotificationsCount,
        },
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: 'Parâmetros de filtro inválidos.',
          errors: error.errors,
        });
      }
      return res
        .status(500)
        .json({ message: 'Erro ao carregar fila de moderação.' });
    }
  }

  async listNotifications(_req: Request, res: Response) {
    try {
      const [notifications, unreadCount] = await Promise.all([
        prisma.moderatorNotification.findMany({
          where: NOTIFICATION_HAS_EVIDENCE,
          take: 30,
          orderBy: { createdAt: 'desc' },
          include: {
            artwork: {
              select: {
                id: true,
                title: true,
                imageUrl: true,
                artist: {
                  select: {
                    name: true,
                    handle: true,
                  },
                },
              },
            },
          },
        }),
        prisma.moderatorNotification.count({
          where: { ...NOTIFICATION_HAS_EVIDENCE, isRead: false },
        }),
      ]);

      return res.json({
        notifications: notifications.map(formatNotificationResponse),
        unreadCount,
      });
    } catch {
      return res
        .status(500)
        .json({ message: 'Erro ao carregar notificações da moderação.' });
    }
  }

  async markNotificationRead(req: Request, res: Response) {
    try {
      const id = String(req.params.id);

      const existing = await prisma.moderatorNotification.findUnique({
        where: { id },
      });

      if (!existing) {
        return res.status(404).json({ message: 'Notificação não encontrada.' });
      }

      await prisma.moderatorNotification.update({
        where: { id },
        data: { isRead: true },
      });

      return res.json({ message: 'Notificação marcada como lida.' });
    } catch {
      return res
        .status(500)
        .json({ message: 'Erro ao atualizar notificação.' });
    }
  }

  async markSubmissionNotificationsRead(req: Request, res: Response) {
    try {
      const artworkId = String(req.params.id);

      await prisma.moderatorNotification.updateMany({
        where: { artworkId, isRead: false },
        data: { isRead: true },
      });

      return res.json({
        message: 'Notificações da obra marcadas como lidas.',
      });
    } catch {
      return res
        .status(500)
        .json({ message: 'Erro ao marcar notificações como lidas.' });
    }
  }

  async markAllNotificationsRead(_req: Request, res: Response) {
    try {
      await prisma.moderatorNotification.updateMany({
        where: { isRead: false },
        data: { isRead: true },
      });

      return res.json({
        message: 'Todas as notificações foram marcadas como lidas.',
      });
    } catch {
      return res
        .status(500)
        .json({ message: 'Erro ao marcar notificações como lidas.' });
    }
  }

  async reviewSubmission(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const moderatorId = req.user!.userId;
      const data = reviewSubmissionSchema.parse(req.body);

      const existingArtwork = await prisma.artwork.findUnique({
        where: { id },
        include: { _count: { select: { creativeProcess: true } } },
      });

      if (!existingArtwork) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      if (!hasEvidenceToReview(existingArtwork._count.creativeProcess)) {
        return res.status(409).json({ message: NO_EVIDENCE_TO_REVIEW_MESSAGE });
      }

      const updatedArtwork = await prisma.$transaction(async (tx) => {
        const updated = await tx.artwork.update({
          where: { id },
          data: {
            moderationStatus: data.decision,
            moderationNote: data.note || null,
            moderationReasons: data.decision === 'approved' ? [] : data.reasons,
            moderationChecklist: data.checklist,
            reviewedAt: new Date(),
            reviewedById: moderatorId,
          },
          include: {
            artist: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                handle: true,
              },
            },
            reviewedBy: {
              select: {
                id: true,
                name: true,
              },
            },
            creativeProcess: {
              orderBy: { order: 'asc' },
            },
            notifications: {
              where: { isRead: false },
              select: { id: true, isRead: true },
            },
          },
        });

        await tx.moderatorNotification.updateMany({
          where: { artworkId: id, isRead: false },
          data: { isRead: true },
        });

        return updated;
      });

      const responseMessage =
        data.decision === 'approved'
          ? 'Parecer registrado: selo de provável autoria humana concedido à obra.'
          : data.decision === 'changes_requested'
            ? 'Parecer registrado: solicitação de novas provas salva. A obra permanece visível sem o selo.'
            : 'Parecer registrado: selo não concedido. A obra permanece visível na vitrine sem o selo anti-IA.';

      return res.json({
        message: responseMessage,
        submission: formatSubmissionResponse({
          ...updatedArtwork,
          notifications: [],
        }),
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: 'Dados do parecer inválidos.',
          errors: error.errors,
        });
      }
      return res
        .status(500)
        .json({ message: 'Erro ao registrar parecer da moderação.' });
    }
  }
}
