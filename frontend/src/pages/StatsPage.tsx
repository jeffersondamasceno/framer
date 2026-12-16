import { useEffect, useState } from 'react';
import { ArrowLeft, BarChart3 } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getMyStats } from '../services/stats.service';
import { formatCurrencyBRL } from '../utils/checkoutFormatters';
import type { ArtistStats } from '../types/stats';

interface StatsPageProps {
  onBack: () => void;
}

function formatConversion(rate: number | null): string {
  return rate === null ? '—' : `${(rate * 100).toFixed(1).replace('.', ',')}%`;
}

function formatShortDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'UTC',
      });
}

function StatsPage({ onBack }: StatsPageProps) {
  useDocumentTitle('Estatísticas');

  const [stats, setStats] = useState<ArtistStats | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getMyStats()
      .then((data) => {
        if (cancelled) return;
        setStats(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar as estatísticas.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = () => {
    setLoadError(null);
    setIsLoading(true);
    setReloadKey((key) => key + 1);
  };

  const renderIndicators = (data: ArtistStats) => {
    const { totals } = data;
    const items: { label: string; value: string }[] = [
      { label: 'Visualizações', value: String(totals.views) },
      { label: 'Gostei', value: String(totals.likes) },
      { label: 'Não gostei', value: String(totals.dislikes) },
      { label: 'Vendas', value: String(totals.sales) },
      { label: 'Receita líquida', value: formatCurrencyBRL(totals.netRevenue) },
      { label: 'Repasse liberado', value: formatCurrencyBRL(totals.releasedRevenue) },
      { label: 'Conversão', value: formatConversion(totals.conversionRate) },
      { label: 'Seguidores', value: String(totals.followers) },
    ];
    return (
      <div className="row g-3 mb-4">
        {items.map((item) => (
          <div className="col-6 col-md-4 col-lg-3" key={item.label}>
            <div className="p-3 rounded-4 bg-white border border-framer-subtle h-100">
              <p className="small text-secondary mb-1">{item.label}</p>
              <p className="fs-5 fw-bold mb-0">{item.value}</p>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderArtworks = (data: ArtistStats) => {
    if (data.artworks.length === 0) {
      return (
        <div className="p-4 rounded-4 bg-white border border-framer-subtle text-center text-secondary">
          Você ainda não publicou nenhuma obra. Quando publicar, as estatísticas aparecem aqui.
        </div>
      );
    }
    return (
      <div className="table-responsive rounded-4 bg-white border border-framer-subtle">
        <table className="table align-middle mb-0">
          <thead>
            <tr>
              <th scope="col">Obra</th>
              <th scope="col" className="text-end">Visualizações</th>
              <th scope="col" className="text-end">Gostei</th>
              <th scope="col" className="text-end">Não gostei</th>
              <th scope="col">Venda</th>
            </tr>
          </thead>
          <tbody>
            {data.artworks.map((artwork) => (
              <tr key={artwork.id}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    <img
                      src={artwork.imageUrl}
                      alt=""
                      width={40}
                      height={40}
                      className="rounded object-fit-cover flex-shrink-0"
                    />
                    <span className="fw-semibold">{artwork.title}</span>
                  </div>
                </td>
                <td className="text-end">{artwork.views}</td>
                <td className="text-end">{artwork.likes}</td>
                <td className="text-end">{artwork.dislikes}</td>
                <td>
                  {artwork.sold && artwork.netAmount !== null
                    ? `Vendida · ${formatCurrencyBRL(artwork.netAmount)}`
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderFollowers = (data: ArtistStats) => {
    const series = data.followersSeries;
    const max = Math.max(1, ...series.map((point) => point.total));
    return (
      <section className="mt-4">
        <h2 className="h5 fw-bold mb-3">Evolução de seguidores (30 dias)</h2>
        <div className="p-3 rounded-4 bg-white border border-framer-subtle">
          <div
            className="d-flex align-items-end gap-1"
            style={{ height: 120 }}
            role="img"
            aria-label="Gráfico de barras da evolução de seguidores nos últimos 30 dias"
          >
            {series.map((point) => (
              <div
                key={point.date}
                className="flex-fill bg-framer rounded-top"
                style={{
                  height: `${Math.max(2, (point.total / max) * 100)}%`,
                  minWidth: 2,
                }}
                title={`${formatShortDate(point.date)}: ${point.total}`}
              />
            ))}
          </div>
          {series.length > 0 && (
            <div className="d-flex justify-content-between small text-secondary mt-1">
              <span>{formatShortDate(series[0].date)}</span>
              <span>{formatShortDate(series[series.length - 1].date)}</span>
            </div>
          )}
          <p className="small text-secondary mb-0 mt-2">
            Seguidores atuais por data em que começaram a seguir
          </p>
        </div>
      </section>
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
              <BarChart3 size={13} />
              <span className="d-none d-md-inline">Estatísticas</span>
            </span>
          </div>
        </div>
      </header>

      <main className="container py-4 py-md-5 flex-grow-1">
        <h1 className="h3 fw-bold mb-4">Estatísticas</h1>

        {isLoading && <p className="text-secondary">Carregando suas estatísticas...</p>}

        {loadError && (
          <div className="alert alert-danger d-flex align-items-center justify-content-between">
            <span>{loadError}</span>
            <button type="button" className="btn btn-sm btn-framer-outline" onClick={handleRetry}>
              Tentar novamente
            </button>
          </div>
        )}

        {stats && (
          <>
            {renderIndicators(stats)}
            <h2 className="h5 fw-bold mb-3">Suas obras</h2>
            {renderArtworks(stats)}
            {renderFollowers(stats)}
          </>
        )}
      </main>
    </div>
  );
}

export default StatsPage;
