import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Crown, X } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { cancelPro, getMyPlan, subscribePro } from '../services/plan.service';
import type { ArtistPlan, PlanInfo, PlanRule } from '../types/plan';

interface PlanPageProps {
  onBack: () => void;
  onShowToast: (message: string) => void;
}

const PLAN_LABELS: Record<ArtistPlan, string> = { gratuito: 'Gratuito', pro: 'Pro' };

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('pt-BR');
}

function formatPrice(value: number): string {
  return value === 0
    ? 'R$ 0'
    : `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês`;
}

function formatCommission(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`;
}

function describeArtworkLimit(rule: PlanRule): string {
  return rule.maxActiveArtworks === null
    ? 'Obras ativas ilimitadas'
    : `Até ${rule.maxActiveArtworks} obras ativas`;
}

function PlanPage({ onBack, onShowToast }: PlanPageProps) {
  useDocumentTitle('Meu plano');

  const [info, setInfo] = useState<PlanInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getMyPlan()
      .then((data) => {
        if (cancelled) return;
        setInfo(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar o plano.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setIsLoading(true);
    setReloadKey((key) => key + 1);
  };

  const runAction = async (action: () => Promise<PlanInfo>) => {
    setIsSubmitting(true);
    try {
      const updated = await action();
      setInfo(updated);
      if (updated.message) onShowToast(updated.message);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Erro ao atualizar o plano.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPlanCard = (planInfo: PlanInfo, plan: ArtistPlan) => {
    const rule = planInfo.rules[plan];
    const isCurrent = planInfo.plan === plan;
    const isPro = plan === 'pro';
    const periodEnd = planInfo.periodEnd ? formatDate(planInfo.periodEnd) : null;

    const features: { label: string; included: boolean }[] = [
      { label: describeArtworkLimit(rule), included: true },
      { label: `Comissão de ${formatCommission(rule.commissionRate)} por venda`, included: true },
      { label: 'Estatísticas', included: true },
      { label: 'Prioridade na verificação', included: isPro },
    ];

    return (
      <div className="col-12 col-md-6" key={plan}>
        <div
          className={`h-100 p-4 rounded-4 bg-white border ${
            isCurrent ? 'border-2 border-framer' : 'border-framer-subtle'
          }`}
        >
          <div className="d-flex align-items-center justify-content-between mb-2">
            <h2 className="h5 fw-bold mb-0 d-inline-flex align-items-center gap-2">
              {isPro && <Crown size={18} />}
              {PLAN_LABELS[plan]}
            </h2>
            {isCurrent && (
              <span className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle">
                Plano atual
              </span>
            )}
          </div>
          <p className="fs-4 fw-bold mb-3">{formatPrice(rule.monthlyPrice)}</p>

          <ul className="list-unstyled mb-3">
            {features.map((feature) => (
              <li
                key={feature.label}
                className={`d-flex align-items-center gap-2 mb-2 ${
                  feature.included ? '' : 'text-secondary'
                }`}
              >
                {feature.included ? (
                  <Check size={16} className="text-success flex-shrink-0" />
                ) : (
                  <X size={16} className="flex-shrink-0" />
                )}
                {feature.label}
              </li>
            ))}
          </ul>

          {isCurrent && plan === 'gratuito' && (
            <p className="small text-secondary mb-3">
              {planInfo.activeArtworks} de {rule.maxActiveArtworks} obras ativas
            </p>
          )}
          {isCurrent && isPro && periodEnd && (
            <p className="small text-secondary mb-3">
              {planInfo.cancelAtPeriodEnd
                ? `Benefícios do Pro até ${periodEnd}`
                : `Renova em ${periodEnd}`}
            </p>
          )}

          {!isPro && planInfo.plan === 'gratuito' && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => runAction(subscribePro)}
              className="btn btn-framer rounded-pill px-4 fw-semibold"
            >
              Assinar Pro (simulado)
            </button>
          )}
          {isPro && isCurrent && !planInfo.cancelAtPeriodEnd && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => runAction(cancelPro)}
              className="btn btn-framer-outline rounded-pill px-4 fw-semibold"
            >
              Cancelar assinatura
            </button>
          )}
          {isPro && isCurrent && planInfo.cancelAtPeriodEnd && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => runAction(subscribePro)}
              className="btn btn-framer rounded-pill px-4 fw-semibold"
            >
              Manter assinatura
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="framer-page d-flex flex-column">
      <header className="sticky-top framer-navbar">
        <div className="container py-2 py-md-3 d-flex align-items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
          >
            <ArrowLeft size={16} />
            <span className="d-none d-sm-inline">Voltar para Vitrine</span>
          </button>
          <div className="d-flex align-items-center gap-2">
            <span className="framer-script text-framer fs-3 lh-1">Framer</span>
            <span className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle px-2.5 py-1 d-inline-flex align-items-center gap-1">
              <Crown size={13} />
              <span className="d-none d-md-inline">Meu plano</span>
            </span>
          </div>
        </div>
      </header>

      <main className="container py-4 py-md-5 flex-grow-1">
        <h1 className="h3 fw-bold mb-4">Meu plano</h1>

        {isLoading && <p className="text-secondary">Carregando seu plano...</p>}

        {loadError && (
          <div className="alert alert-danger d-flex align-items-center justify-content-between">
            <span>{loadError}</span>
            <button type="button" className="btn btn-sm btn-framer-outline" onClick={handleRetry}>
              Tentar novamente
            </button>
          </div>
        )}

        {info && (
          <div className="row g-4">
            {renderPlanCard(info, 'gratuito')}
            {renderPlanCard(info, 'pro')}
          </div>
        )}
      </main>
    </div>
  );
}

export default PlanPage;
