import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import {
  PLAN_RULES,
  addOneMonth,
  currentPeriodEnd,
  getEffectivePlan,
  PLAN_STATE_SELECT,
  type PlanState,
} from '../lib/plans';

async function buildPlanResponse(userId: string, state: PlanState, now: Date) {
  const activeArtworks = await prisma.artwork.count({
    where: { artistId: userId, isAvailable: true },
  });
  return {
    plan: getEffectivePlan(state, now),
    periodEnd: currentPeriodEnd(state, now)?.toISOString() ?? null,
    cancelAtPeriodEnd: state.planCancelAtPeriodEnd,
    activeArtworks,
    rules: PLAN_RULES,
  };
}


async function loadState(userId: string): Promise<PlanState | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PLAN_STATE_SELECT,
  });
  return user
    ? {
        plan: user.plan,
        planPeriodEnd: user.planPeriodEnd,
        planCancelAtPeriodEnd: user.planCancelAtPeriodEnd,
      }
    : null;
}

export class PlanController {
  static async getMyPlan(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const state = await loadState(userId);
      if (!state) return res.status(404).json({ message: 'Usuário não encontrado.' });
      return res.json(await buildPlanResponse(userId, state, new Date()));
    } catch (error) {
      console.error('Erro ao buscar plano:', error);
      return res.status(500).json({ message: 'Erro interno ao buscar o plano.' });
    }
  }

  static async subscribe(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const now = new Date();
      const state = await loadState(userId);
      if (!state) return res.status(404).json({ message: 'Usuário não encontrado.' });

      const effective = getEffectivePlan(state, now);
      if (effective === 'pro' && !state.planCancelAtPeriodEnd) {
        return res.status(409).json({ message: 'Você já é assinante do plano Pro.' });
      }

      const reactivating = effective === 'pro';
      const data = reactivating
        ? { planCancelAtPeriodEnd: false }
        : {
            plan: 'pro' as const,
            planPeriodEnd: addOneMonth(now),
            planCancelAtPeriodEnd: false,
          };
      const updated = await prisma.user.update({
        where: { id: userId },
        data,
        select: PLAN_STATE_SELECT,
      });

      return res.json({
        ...(await buildPlanResponse(userId, updated, now)),
        message: reactivating
          ? 'Cancelamento desfeito. Sua assinatura Pro continua ativa.'
          : 'Assinatura Pro ativada (pagamento simulado).',
      });
    } catch (error) {
      console.error('Erro ao assinar plano:', error);
      return res.status(500).json({ message: 'Erro interno ao assinar o plano.' });
    }
  }

  static async cancel(req: Request, res: Response) {
    try {
      const userId = req.user!.userId;
      const now = new Date();
      const state = await loadState(userId);
      if (!state) return res.status(404).json({ message: 'Usuário não encontrado.' });

      if (getEffectivePlan(state, now) !== 'pro' || state.planCancelAtPeriodEnd) {
        return res
          .status(409)
          .json({ message: 'Você não tem uma assinatura Pro ativa para cancelar.' });
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          planCancelAtPeriodEnd: true,
          planPeriodEnd: currentPeriodEnd(state, now),
        },
        select: PLAN_STATE_SELECT,
      });

      return res.json({
        ...(await buildPlanResponse(userId, updated, now)),
        message: 'Assinatura cancelada. Os benefícios do Pro valem até o fim do período pago.',
      });
    } catch (error) {
      console.error('Erro ao cancelar plano:', error);
      return res.status(500).json({ message: 'Erro interno ao cancelar o plano.' });
    }
  }
}
