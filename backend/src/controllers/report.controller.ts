import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { prisma } from '../lib/prisma';
import { formatDateTimePt, formatRelativeTimePt } from '../lib/date-format';
import { resolveAvatarUrl, resolveHandle } from '../lib/user-display';
import {
  createReportSchema,
  listReportsQuerySchema,
  resolveReportSchema,
} from '../schemas/report.schema';

const userDisplaySelect = {
  id: true,
  name: true,
  avatarUrl: true,
  handle: true,
  role: true,
} as const;

const reportInclude = {
  reporter: { select: userDisplaySelect },
  reportedUser: { select: userDisplaySelect },
  resolvedBy: { select: { id: true, name: true } },
  artwork: {
    select: {
      id: true,
      title: true,
      imageUrl: true,
      category: true,
      moderationStatus: true,
      artist: { select: userDisplaySelect },
    },
  },
} satisfies Prisma.ReportInclude;

type ReportWithRelations = Prisma.ReportGetPayload<{ include: typeof reportInclude }>;

type DisplayUser = { id: string; name: string; avatarUrl: string | null; handle: string | null };

function formatUser(user: DisplayUser) {
  return {
    id: user.id,
    name: user.name,
    handle: resolveHandle(user),
    avatarUrl: resolveAvatarUrl(user),
  };
}

function formatReportTarget(report: ReportWithRelations) {
  if (report.targetType === 'artwork' && report.artwork) {
    const artist = formatUser(report.artwork.artist);
    return {
      kind: 'artwork' as const,
      id: report.artwork.id,
      title: report.artwork.title,
      imageUrl: report.artwork.imageUrl,
      category: report.artwork.category,
      moderationStatus: report.artwork.moderationStatus,
      artistId: artist.id,
      artistName: artist.name,
      artistHandle: artist.handle,
      artistAvatar: artist.avatarUrl,
    };
  }

  if (report.targetType === 'user' && report.reportedUser) {
    return {
      kind: 'user' as const,
      ...formatUser(report.reportedUser),
      role: report.reportedUser.role,
    };
  }

  return null;
}

function formatReportResponse(report: ReportWithRelations, pendingCountsByTarget: Map<string, number>) {
  const targetId = report.artworkId ?? report.reportedUserId ?? '';

  return {
    id: report.id,
    targetType: report.targetType,
    reason: report.reason,
    details: report.details,
    status: report.status,
    resolutionNote: report.resolutionNote,
    createdAt: formatDateTimePt(report.createdAt),
    createdRelative: formatRelativeTimePt(report.createdAt),
    resolvedAt: report.resolvedAt ? formatDateTimePt(report.resolvedAt) : null,
    resolvedByName: report.resolvedBy?.name ?? null,
    reporter: formatUser(report.reporter),
    target: formatReportTarget(report),
    pendingReportsOnTarget: pendingCountsByTarget.get(targetId) ?? 0,
  };
}

async function countPendingReportsByTarget(reports: ReportWithRelations[]) {
  const artworkIds = [...new Set(reports.map((r) => r.artworkId).filter((id): id is string => Boolean(id)))];
  const userIds = [...new Set(reports.map((r) => r.reportedUserId).filter((id): id is string => Boolean(id)))];

  const [byArtwork, byUser] = await Promise.all([
    artworkIds.length
      ? prisma.report.groupBy({
          by: ['artworkId'],
          where: { status: 'pending', artworkId: { in: artworkIds } },
          _count: { _all: true },
        })
      : Promise.resolve([]),
    userIds.length
      ? prisma.report.groupBy({
          by: ['reportedUserId'],
          where: { status: 'pending', reportedUserId: { in: userIds } },
          _count: { _all: true },
        })
      : Promise.resolve([]),
  ]);

  const counts = new Map<string, number>();
  for (const row of byArtwork) if (row.artworkId) counts.set(row.artworkId, row._count._all);
  for (const row of byUser) if (row.reportedUserId) counts.set(row.reportedUserId, row._count._all);
  return counts;
}

async function loadReportCounts() {
  const [all, pending, resolved, dismissed, pendingUser, pendingArtwork] = await Promise.all([
    prisma.report.count(),
    prisma.report.count({ where: { status: 'pending' } }),
    prisma.report.count({ where: { status: 'resolved' } }),
    prisma.report.count({ where: { status: 'dismissed' } }),
    prisma.report.count({ where: { status: 'pending', targetType: 'user' } }),
    prisma.report.count({ where: { status: 'pending', targetType: 'artwork' } }),
  ]);
  return { all, pending, resolved, dismissed, pendingUser, pendingArtwork };
}

export class ReportController {
  static async create(req: Request, res: Response) {
    try {
      const reporterId = req.user!.userId;
      const data = createReportSchema.parse(req.body);

      if (data.targetType === 'artwork') {
        const artwork = await prisma.artwork.findUnique({
          where: { id: data.targetId },
          select: { id: true, artistId: true },
        });
        if (!artwork) {
          return res.status(404).json({ message: 'Obra não encontrada.' });
        }
        if (artwork.artistId === reporterId) {
          return res.status(400).json({ message: 'Você não pode denunciar sua própria obra.' });
        }
      } else {
        if (data.targetId === reporterId) {
          return res.status(400).json({ message: 'Você não pode denunciar a si mesmo.' });
        }
        const user = await prisma.user.findUnique({
          where: { id: data.targetId },
          select: { id: true },
        });
        if (!user) {
          return res.status(404).json({ message: 'Usuário não encontrado.' });
        }
      }

      const targetWhere =
        data.targetType === 'artwork'
          ? { artworkId: data.targetId }
          : { reportedUserId: data.targetId };

      const existingPending = await prisma.report.findFirst({
        where: { reporterId, status: 'pending', ...targetWhere },
        select: { id: true },
      });

      if (existingPending) {
        return res.status(409).json({
          message:
            data.targetType === 'artwork'
              ? 'Você já denunciou esta obra. A denúncia está em análise pela moderação.'
              : 'Você já denunciou este usuário. A denúncia está em análise pela moderação.',
        });
      }

      const report = await prisma.report.create({
        data: {
          targetType: data.targetType,
          reason: data.reason,
          details: data.details || null,
          reporterId,
          ...targetWhere,
        },
        select: { id: true },
      });

      return res.status(201).json({
        message: 'Denúncia enviada. Nossa equipe de moderação vai analisá-la em breve.',
        reportId: report.id,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: error.errors[0]?.message ?? 'Dados da denúncia inválidos.',
          errors: error.errors,
        });
      }
      console.error('Erro ao registrar denúncia:', error);
      return res.status(500).json({ message: 'Erro ao registrar denúncia.' });
    }
  }

  static async list(req: Request, res: Response) {
    try {
      const { status, type } = listReportsQuerySchema.parse(req.query);

      const where: Prisma.ReportWhereInput = {
        ...(status !== 'all' && { status }),
        ...(type !== 'all' && { targetType: type }),
      };

      const [reports, counts] = await Promise.all([
        prisma.report.findMany({
          where,
          include: reportInclude,
          orderBy: { createdAt: 'desc' },
          take: 200,
        }),
        loadReportCounts(),
      ]);

      const pendingCountsByTarget = await countPendingReportsByTarget(reports);

      return res.json({
        reports: reports.map((report) => formatReportResponse(report, pendingCountsByTarget)),
        counts,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: 'Parâmetros de filtro inválidos.',
          errors: error.errors,
        });
      }
      console.error('Erro ao listar denúncias:', error);
      return res.status(500).json({ message: 'Erro ao carregar denúncias.' });
    }
  }

  static async resolve(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const moderatorId = req.user!.userId;
      const data = resolveReportSchema.parse(req.body);

      const existing = await prisma.report.findUnique({
        where: { id },
        select: { id: true, artworkId: true, reportedUserId: true },
      });

      if (!existing) {
        return res.status(404).json({ message: 'Denúncia não encontrada.' });
      }

      const decision = {
        status: data.status,
        resolutionNote: data.note || null,
        resolvedAt: new Date(),
        resolvedById: moderatorId,
      };

      const targetWhere = existing.artworkId
        ? { artworkId: existing.artworkId }
        : { reportedUserId: existing.reportedUserId };

      const affected = await prisma.$transaction(async (tx) => {
        await tx.report.update({ where: { id }, data: decision });
        if (!data.applyToTarget) return 1;

        const siblings = await tx.report.updateMany({
          where: { ...targetWhere, status: 'pending', id: { not: id } },
          data: decision,
        });
        return 1 + siblings.count;
      });

      const verdict = data.status === 'resolved' ? 'procedente' : 'improcedente';

      return res.json({
        message:
          affected > 1
            ? `${affected} denúncias marcadas como ${verdict}s.`
            : `Denúncia marcada como ${verdict}.`,
        affected,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          message: error.errors[0]?.message ?? 'Dados da decisão inválidos.',
          errors: error.errors,
        });
      }
      console.error('Erro ao resolver denúncia:', error);
      return res.status(500).json({ message: 'Erro ao registrar decisão sobre a denúncia.' });
    }
  }
}
