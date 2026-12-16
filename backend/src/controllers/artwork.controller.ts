import fs from 'node:fs/promises';
import path from 'node:path';
import { Request, Response } from 'express';
import type { RatingValue } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { resolveAvatarUrl, resolveHandle } from '../lib/user-display';
import {
  artworkLimitMessage,
  canPublishArtwork,
  getEffectivePlan,
  PLAN_STATE_SELECT,
} from '../lib/plans';
import {
  canAddEvidence,
  EVIDENCE_LOCKED_MESSAGE,
  hasEvidenceToReview,
} from '../lib/artwork-evidence';
import { UPLOADS_DIR } from '../middlewares/upload.middleware';
import {
  createArtworkSchema,
  listArtworksQuerySchema,
  updateArtworkSchema,
  creativeStepSchema,
  rateArtworkSchema,
} from '../schemas/artwork.schema';
import { ZodError } from 'zod';

type UploadedArtworkFiles = {
  image?: Express.Multer.File[];
  stepMedia?: Express.Multer.File[];
};

function buildFileUrl(req: Request, filename: string): string {
  const protocol = req.protocol;
  const host = req.get('host');
  return `${protocol}://${host}/uploads/${filename}`;
}

async function removeUploadedFileByUrl(fileUrl: string): Promise<void> {
  try {
    const parsedUrl = new URL(fileUrl);
    if (!parsedUrl.pathname.startsWith('/uploads/')) return;

    const filename = path.basename(parsedUrl.pathname);
    const filePath = path.join(UPLOADS_DIR, filename);
    await fs.unlink(filePath);
  } catch {
    // Ignora caso seja uma URL externa ou o arquivo já tenha sido removido
  }
}

async function ensureCanActivateArtwork(artistId: string): Promise<boolean> {
  const [state, activeCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: artistId },
      select: PLAN_STATE_SELECT,
    }),
    prisma.artwork.count({ where: { artistId, isAvailable: true } }),
  ]);
  if (!state) return false;
  return canPublishArtwork(getEffectivePlan(state, new Date()), activeCount);
}

async function removeUploadedFiles(
  req: Request,
  files: UploadedArtworkFiles
): Promise<void> {
  const all = [...(files.image ?? []), ...(files.stepMedia ?? [])];
  await Promise.all(
    all.map((file) => removeUploadedFileByUrl(buildFileUrl(req, file.filename)))
  );
}

function parseCreativeProcessBody(
  req: Request,
  rawSteps: unknown,
  stepFiles: Express.Multer.File[]
) {
  if (rawSteps === undefined) return undefined;

  const parsedSteps =
    typeof rawSteps === 'string' ? JSON.parse(rawSteps) : rawSteps;

  if (!Array.isArray(parsedSteps)) {
    return parsedSteps;
  }

  let fileCursor = 0;

  return parsedSteps.map((step: any) => {
    if (step.hasFile && stepFiles[fileCursor]) {
      const file = stepFiles[fileCursor++];
      return {
        ...step,
        mediaUrl: buildFileUrl(req, file.filename),
      };
    }

    return step;
  });
}

const EVIDENCE_ADDED_MESSAGE =
  'Evidência adicionada! A obra foi enviada para análise da moderação.';

export interface ArtworkRatingSummary {
  likesCount: number;
  dislikesCount: number;
  myRating: RatingValue | null;
}

const EMPTY_RATING: ArtworkRatingSummary = {
  likesCount: 0,
  dislikesCount: 0,
  myRating: null,
};

export async function getRatingSummaries(
  artworkIds: string[],
  viewerId?: string
): Promise<Map<string, ArtworkRatingSummary>> {
  const summaries = new Map<string, ArtworkRatingSummary>();
  if (artworkIds.length === 0) return summaries;

  const [counts, viewerRatings] = await Promise.all([
    prisma.artworkRating.groupBy({
      by: ['artworkId', 'value'],
      where: { artworkId: { in: artworkIds } },
      _count: { _all: true },
    }),
    viewerId
      ? prisma.artworkRating.findMany({
          where: { userId: viewerId, artworkId: { in: artworkIds } },
          select: { artworkId: true, value: true },
        })
      : Promise.resolve([]),
  ]);

  const summaryFor = (artworkId: string) => {
    let summary = summaries.get(artworkId);
    if (!summary) {
      summary = { ...EMPTY_RATING };
      summaries.set(artworkId, summary);
    }
    return summary;
  };

  for (const row of counts) {
    const summary = summaryFor(row.artworkId);
    if (row.value === 'like') summary.likesCount = row._count._all;
    else summary.dislikesCount = row._count._all;
  }

  for (const rating of viewerRatings) {
    summaryFor(rating.artworkId).myRating = rating.value;
  }

  return summaries;
}

export async function formatArtworksWithRatings(artworks: any[], viewerId?: string) {
  const summaries = await getRatingSummaries(
    artworks.map((artwork) => artwork.id),
    viewerId
  );
  return artworks.map((artwork) =>
    formatArtworkResponse(artwork, summaries.get(artwork.id))
  );
}

export function formatArtworkResponse(
  artwork: any,
  rating: ArtworkRatingSummary = EMPTY_RATING
) {
  return {
    id: artwork.id,
    title: artwork.title,
    description: artwork.description,
    category: artwork.category,
    technique: artwork.technique,
    dimensions: artwork.dimensions,
    price: artwork.price,
    imageUrl: artwork.imageUrl,
    isAvailable: artwork.isAvailable,
    artistId: artwork.artist.id,
    artistName: artwork.artist.name,
    artistAvatar: resolveAvatarUrl(artwork.artist),
    artistHandle: resolveHandle(artwork.artist),
    hasDocumentedProcess: artwork.creativeProcess.length > 0,
    creativeProcess: artwork.creativeProcess,
    moderationStatus: artwork.moderationStatus,
    moderationNote: artwork.moderationNote ?? null,
    moderationReasons: artwork.moderationReasons ?? [],
    reviewedAt: artwork.reviewedAt ?? null,
    hasHumanAuthorshipSeal: artwork.moderationStatus === 'approved',
    likesCount: rating.likesCount,
    dislikesCount: rating.dislikesCount,
    myRating: rating.myRating,
    createdAt: artwork.createdAt,
  };
}

export class ArtworkController {
  async list(req: Request, res: Response) {
    try {
      const { search, category, maxPrice, onlyDocumentedProcess } =
        listArtworksQuerySchema.parse(req.query);

      const where: any = {
        isAvailable: true,
      };

      if (category && category !== 'Todas') {
        where.category = category;
      }

      if (maxPrice !== undefined) {
        where.price = { lte: maxPrice };
      }

      if (onlyDocumentedProcess) {
        where.creativeProcess = {
          some: {},
        };
      }

      if (search && search.trim() !== '') {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { technique: { contains: search, mode: 'insensitive' } },
          { artist: { name: { contains: search, mode: 'insensitive' } } },
        ];
      }

      const artworks = await prisma.artwork.findMany({
        where,
        include: {
          artist: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              handle: true,
            },
          },
          creativeProcess: {
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        artworks: await formatArtworksWithRatings(artworks, req.user?.userId),
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res
          .status(400)
          .json({ message: 'Parâmetros de filtro inválidos.', errors: error.errors });
      }
      return res.status(500).json({ message: 'Erro ao listar obras.' });
    }
  }

  async listMyArtworks(req: Request, res: Response) {
    try {
      const artistId = req.user!.userId;

      const artworks = await prisma.artwork.findMany({
        where: { artistId },
        include: {
          artist: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              handle: true,
            },
          },
          creativeProcess: {
            orderBy: { order: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({
        artworks: await formatArtworksWithRatings(artworks, req.user?.userId),
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar suas obras.' });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const id = String(req.params.id);

      const artwork = await prisma.artwork.findUnique({
        where: { id },
        include: {
          artist: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              handle: true,
            },
          },
          creativeProcess: {
            orderBy: { order: 'asc' },
          },
        },
      });

      if (!artwork) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      const [formatted] = await formatArtworksWithRatings([artwork], req.user?.userId);
      return res.json({ artwork: formatted });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar detalhes da obra.' });
    }
  }

  async create(req: Request, res: Response) {
    try {
      const artistId = req.user!.userId;
      const files = (req.files as UploadedArtworkFiles) || {};

      const mainImageFile = files.image?.[0];
      const stepFiles = files.stepMedia ?? [];

      const imageUrl = mainImageFile
        ? buildFileUrl(req, mainImageFile.filename)
        : req.body.imageUrl;

      const creativeProcess = parseCreativeProcessBody(
        req,
        req.body.creativeProcess,
        stepFiles
      );

      const rawPayload = {
        ...req.body,
        price:
          req.body.price !== undefined ? Number(req.body.price) : undefined,
        imageUrl,
        ...(creativeProcess !== undefined && { creativeProcess }),
      };

      const data = createArtworkSchema.parse(rawPayload);

      if (!(await ensureCanActivateArtwork(artistId))) {
        await removeUploadedFiles(req, files);
        return res.status(409).json({ message: artworkLimitMessage() });
      }

      const artwork = await prisma.$transaction(async (tx) => {
        const created = await tx.artwork.create({
          data: {
            title: data.title,
            description: data.description,
            category: data.category,
            technique: data.technique,
            dimensions: data.dimensions,
            price: data.price,
            imageUrl: data.imageUrl,
            artistId,
            moderationStatus: 'pending',
            submittedAt: new Date(),
            creativeProcess: {
              create: data.creativeProcess.map((step, idx) => ({
                title: step.title,
                description: step.description,
                type: step.type,
                mediaUrl: step.mediaUrl,
                timestamp: step.timestamp,
                order: step.order ?? idx,
              })),
            },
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
            creativeProcess: {
              orderBy: { order: 'asc' },
            },
          },
        });

        const stepsCount = created.creativeProcess.length;
        if (hasEvidenceToReview(stepsCount)) {
          await tx.moderatorNotification.create({
            data: {
              artworkId: created.id,
              stepsCount,
              message: `enviou uma nova obra com ${stepsCount} ${
                stepsCount === 1 ? 'etapa' : 'etapas'
              } de processo para análise anti-IA.`,
            },
          });
        }

        return created;
      });

      return res.status(201).json({
        message: 'Obra publicada com sucesso!',
        artwork: formatArtworkResponse(artwork),
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: 'Dados inválidos.', errors: error.errors });
      }
      if (error instanceof SyntaxError) {
        return res.status(400).json({ message: 'Formato inválido nas etapas do processo criativo.' });
      }
      return res.status(500).json({ message: 'Erro ao cadastrar obra.' });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const artistId = req.user!.userId;
      const files = (req.files as UploadedArtworkFiles) || {};

      const mainImageFile = files.image?.[0];
      const stepFiles = files.stepMedia ?? [];

      const imageUrl = mainImageFile
        ? buildFileUrl(req, mainImageFile.filename)
        : req.body.imageUrl;

      const creativeProcess = parseCreativeProcessBody(
        req,
        req.body.creativeProcess,
        stepFiles
      );

      const rawPayload = {
        ...req.body,
        ...(req.body.price !== undefined && { price: Number(req.body.price) }),
        ...(req.body.isAvailable !== undefined && {
          isAvailable:
            req.body.isAvailable === true || req.body.isAvailable === 'true',
        }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(creativeProcess !== undefined && { creativeProcess }),
      };

      const data = updateArtworkSchema.parse(rawPayload);

      const existingArtwork = await prisma.artwork.findUnique({ where: { id } });

      if (!existingArtwork) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      if (existingArtwork.artistId !== artistId) {
        return res.status(403).json({ message: 'Você só pode editar suas próprias obras.' });
      }

      if (data.isAvailable === true && !existingArtwork.isAvailable) {
        const activeSales = await prisma.orderItem.count({
          where: {
            artworkId: id,
            artistOrder: { status: { notIn: ['cancelado', 'reembolsado'] } },
          },
        });
        if (activeSales > 0) {
          await removeUploadedFiles(req, files);
          return res.status(409).json({
            message: 'Esta obra já foi vendida e não pode voltar à vitrine.',
          });
        }
      }

      if (
        data.isAvailable === true &&
        !existingArtwork.isAvailable &&
        !(await ensureCanActivateArtwork(artistId))
      ) {
        await removeUploadedFiles(req, files);
        return res.status(409).json({ message: artworkLimitMessage() });
      }

      const updatedArtwork = await prisma.$transaction(async (tx) => {
        if (data.creativeProcess) {
          await tx.creativeProcessStep.deleteMany({ where: { artworkId: id } });
        }

        const updated = await tx.artwork.update({
          where: { id },
          data: {
            title: data.title,
            description: data.description,
            category: data.category,
            technique: data.technique,
            dimensions: data.dimensions,
            price: data.price,
            imageUrl: data.imageUrl,
            isAvailable: data.isAvailable,
            ...(data.creativeProcess && {
              moderationStatus: 'pending',
              submittedAt: new Date(),
              moderationNote: null,
              moderationReasons: [],
              reviewedAt: null,
              reviewedById: null,
              creativeProcess: {
                create: data.creativeProcess.map((step, idx) => ({
                  title: step.title,
                  description: step.description,
                  type: step.type,
                  mediaUrl: step.mediaUrl,
                  timestamp: step.timestamp,
                  order: step.order ?? idx,
                })),
              },
            }),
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
            creativeProcess: {
              orderBy: { order: 'asc' },
            },
          },
        });

        const updatedStepsCount = updated.creativeProcess.length;
        if (data.creativeProcess && hasEvidenceToReview(updatedStepsCount)) {
          const stepsCount = updatedStepsCount;
          await tx.moderatorNotification.create({
            data: {
              artworkId: updated.id,
              stepsCount,
              message: `atualizou as etapas do processo criativo (${stepsCount} ${
                stepsCount === 1 ? 'etapa' : 'etapas'
              }) para nova análise.`,
            },
          });
        }

        return updated;
      });

      const [formatted] = await formatArtworksWithRatings([updatedArtwork], artistId);
      return res.json({
        message: 'Obra atualizada com sucesso!',
        artwork: formatted,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: 'Dados inválidos.', errors: error.errors });
      }
      if (error instanceof SyntaxError) {
        return res.status(400).json({ message: 'Formato inválido nas etapas do processo criativo.' });
      }
      return res.status(500).json({ message: 'Erro ao atualizar obra.' });
    }
  }

  async addProcessStep(req: Request, res: Response) {
    const files = (req.files as UploadedArtworkFiles) || {};
    const allUploads = [...(files.stepMedia ?? []), ...(files.image ?? [])];
    const stepFile = allUploads[0];
    const uploadedUrl = stepFile ? buildFileUrl(req, stepFile.filename) : null;
    let savedStep: unknown = null;

    try {
      const id = String(req.params.id);
      const artistId = req.user!.userId;

      const rawStep = {
        ...req.body,
        ...(req.body.order !== undefined && { order: Number(req.body.order) }),
        mediaUrl: uploadedUrl ?? req.body.mediaUrl,
      };

      const stepData = creativeStepSchema.parse(rawStep);

      const artwork = await prisma.artwork.findUnique({
        where: { id },
      });

      if (!artwork) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      if (artwork.artistId !== artistId) {
        return res.status(403).json({ message: 'Permissão negada para esta obra.' });
      }

      if (!canAddEvidence(artwork.moderationStatus)) {
        return res.status(409).json({ message: EVIDENCE_LOCKED_MESSAGE });
      }

      const currentStepsCount = await prisma.creativeProcessStep.count({
        where: { artworkId: id },
      });

      const step = await prisma.$transaction(async (tx) => {
        const createdStep = await tx.creativeProcessStep.create({
          data: {
            title: stepData.title,
            description: stepData.description,
            type: stepData.type,
            mediaUrl: stepData.mediaUrl,
            timestamp: stepData.timestamp,
            order: stepData.order ?? currentStepsCount,
            artworkId: id,
          },
        });

        const updatedCount = currentStepsCount + 1;

        await tx.artwork.update({
          where: { id },
          data: {
            moderationStatus: 'pending',
            submittedAt: new Date(),
            moderationNote: null,
            moderationReasons: [],
            reviewedAt: null,
            reviewedById: null,
          },
        });

        await tx.moderatorNotification.create({
          data: {
            artworkId: id,
            stepsCount: updatedCount,
            message: `adicionou uma nova etapa de processo (${updatedCount} no total) para análise anti-IA.`,
          },
        });

        return createdStep;
      });
      savedStep = step;

      const updatedArtwork = await prisma.artwork.findUniqueOrThrow({
        where: { id },
        include: {
          artist: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              handle: true,
            },
          },
          creativeProcess: {
            orderBy: { order: 'asc' },
          },
        },
      });
      const [formatted] = await formatArtworksWithRatings([updatedArtwork], artistId);

      return res.status(201).json({
        message: EVIDENCE_ADDED_MESSAGE,
        step,
        artwork: formatted,
      });
    } catch (error) {
      if (savedStep) {
        return res.status(201).json({
          message: EVIDENCE_ADDED_MESSAGE,
          step: savedStep,
          artwork: null,
        });
      }
      if (error instanceof ZodError) {
        return res
          .status(400)
          .json({ message: 'Dados da etapa inválidos.', errors: error.errors });
      }
      return res.status(500).json({ message: 'Erro ao adicionar etapa.' });
    } finally {
      const filesToRemove = savedStep ? allUploads.slice(1) : allUploads;
      await Promise.all(
        filesToRemove.map((file) =>
          removeUploadedFileByUrl(buildFileUrl(req, file.filename))
        )
      );
    }
  }

  async rate(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const userId = req.user!.userId;
      const { value } = rateArtworkSchema.parse(req.body);

      const artwork = await prisma.artwork.findUnique({
        where: { id },
        select: { artistId: true, isAvailable: true },
      });

      if (!artwork || (!artwork.isAvailable && artwork.artistId !== userId)) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      if (artwork.artistId === userId) {
        return res.status(400).json({ message: 'Você não pode avaliar sua própria obra.' });
      }

      await prisma.artworkRating.upsert({
        where: { userId_artworkId: { userId, artworkId: id } },
        create: { userId, artworkId: id, value },
        update: { value },
      });

      const summaries = await getRatingSummaries([id], userId);
      return res.json(summaries.get(id) ?? EMPTY_RATING);
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      return res.status(500).json({ message: 'Erro ao avaliar obra.' });
    }
  }

  async removeRating(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const userId = req.user!.userId;

      await prisma.artworkRating.deleteMany({ where: { userId, artworkId: id } });

      const summaries = await getRatingSummaries([id], userId);
      return res.json(summaries.get(id) ?? EMPTY_RATING);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao remover avaliação.' });
    }
  }

  async registerView(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const viewerId = req.user?.userId ?? null;

      const artwork = await prisma.artwork.findUnique({
        where: { id },
        select: { id: true, artistId: true },
      });

      if (!artwork) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      if (viewerId) {
        if (artwork.artistId === viewerId) return res.status(204).end();

        const recent = await prisma.artworkView.findFirst({
          where: {
            artworkId: id,
            viewerId,
            createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
          },
          select: { id: true },
        });
        if (recent) return res.status(204).end();
      }

      await prisma.artworkView.create({ data: { artworkId: id, viewerId } });
      return res.status(204).end();
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao registrar visualização.' });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = String(req.params.id);
      const artistId = req.user!.userId;

      const existingArtwork = await prisma.artwork.findUnique({
        where: { id },
        include: {
          creativeProcess: {
            select: { mediaUrl: true },
          },
        },
      });

      if (!existingArtwork) {
        return res.status(404).json({ message: 'Obra não encontrada.' });
      }

      if (existingArtwork.artistId !== artistId) {
        return res.status(403).json({ message: 'Você só pode remover suas próprias obras.' });
      }

      const hasOrders =
        (await prisma.orderItem.count({ where: { artworkId: id } })) > 0;

      await prisma.artwork.delete({ where: { id } });

      const urlsToRemove = [
        ...(hasOrders ? [] : [existingArtwork.imageUrl]),
        ...existingArtwork.creativeProcess.map((step) => step.mediaUrl),
      ];
      await Promise.all(urlsToRemove.map(removeUploadedFileByUrl));

      return res.json({ message: 'Obra removida com sucesso.' });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao remover obra.' });
    }
  }
}