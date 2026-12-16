import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Package } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import {
  listMyOrders,
  listMySales,
  runOrderAction,
  type OrderAction,
} from '../services/order.service';
import type { ArtistOrder, Order, Sale } from '../types/order';
import { getOrderStatusBadgeClass, orderStatusLabel } from '../utils/orderStatus';
import { formatCurrencyBRL } from '../utils/checkoutFormatters';

interface OrdersPageProps {
  isArtist: boolean;
  onBack: () => void;
  onShowToast: (message: string) => void;
}

type Tab = 'purchases' | 'sales';
type ReasonMode = 'dispute' | 'ship';

const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const ACTION_MESSAGES: Record<OrderAction, string> = {
  ship: 'Pedido marcado como enviado.',
  cancel: 'Pedido cancelado.',
  'confirm-delivery': 'Recebimento confirmado.',
  'request-return': 'Devolução solicitada.',
  'open-dispute': 'Contestação aberta. O repasse ao artista está suspenso.',
  refund: 'Pedido reembolsado.',
};

function formatDate(value: string | Date): string {
  return new Date(value).toLocaleDateString('pt-BR');
}

function addSevenDays(value: string): Date {
  return new Date(new Date(value).getTime() + WINDOW_MS);
}

function isWithinReturnWindow(ao: ArtistOrder): boolean {
  return ao.deliveredAt !== null && Date.now() < addSevenDays(ao.deliveredAt).getTime();
}

function formatRate(rate: number): string {
  return `${Math.round(rate * 1000) / 10}%`;
}

function OrdersPage({ isArtist, onBack, onShowToast }: OrdersPageProps) {
  useDocumentTitle('Pedidos');

  const [tab, setTab] = useState<Tab>('purchases');
  const [orders, setOrders] = useState<Order[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);
  const [formFor, setFormFor] = useState<{ id: string; mode: ReasonMode } | null>(null);
  const [formText, setFormText] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.all([listMyOrders(), isArtist ? listMySales() : Promise.resolve<Sale[]>([])])
      .then(([myOrders, mySales]) => {
        if (cancelled) return;
        setOrders(myOrders);
        setSales(mySales);
        setLoadError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Erro ao carregar seus pedidos.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isArtist, reloadKey]);

  const handleRetry = () => {
    setLoadError(null);
    setIsLoading(true);
    setReloadKey((key) => key + 1);
  };

  const openForm = (id: string, mode: ReasonMode) => {
    setFormFor({ id, mode });
    setFormText('');
  };

  const closeForm = () => {
    setFormFor(null);
    setFormText('');
  };

  const runAction = async (
    id: string,
    action: OrderAction,
    side: 'buyer' | 'artist',
    body?: { trackingCode?: string; reason?: string }
  ) => {
    setBusyId(id);
    setActionError(null);
    try {
      const updated = await runOrderAction(id, action, body);
      if (side === 'buyer') {
        setOrders((prev) =>
          prev.map((order) => ({
            ...order,
            artistOrders: order.artistOrders.map((ao) => (ao.id === id ? updated : ao)),
          }))
        );
      } else {
        setSales((prev) => prev.map((sale) => (sale.id === id ? { ...sale, ...updated } : sale)));
      }
      closeForm();
      onShowToast(ACTION_MESSAGES[action]);
    } catch (err) {
      setActionError({
        id,
        message: err instanceof Error ? err.message : 'Erro ao atualizar o pedido.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const renderItems = (ao: ArtistOrder) => (
    <ul className="list-unstyled mb-2">
      {ao.items.map((item) => (
        <li key={item.id} className="d-flex align-items-center gap-2 mb-2">
          <img
            src={item.imageUrl}
            alt=""
            width={40}
            height={40}
            className="rounded-2 object-fit-cover flex-shrink-0"
          />
          <span className="flex-grow-1 text-truncate">{item.title}</span>
          <span className="small fw-semibold">{formatCurrencyBRL(item.price)}</span>
        </li>
      ))}
    </ul>
  );

  const renderReasonForm = (ao: ArtistOrder, mode: ReasonMode, side: 'buyer' | 'artist') => {
    if (formFor?.id !== ao.id || formFor.mode !== mode) return null;
    const isShip = mode === 'ship';
    const text = formText.trim();
    return (
      <div className="mt-2">
        <label className="form-label small fw-semibold" htmlFor={`form-${ao.id}`}>
          {isShip ? 'Código de rastreio' : 'Motivo do problema'}
        </label>
        <input
          id={`form-${ao.id}`}
          type="text"
          className="form-control mb-2"
          value={formText}
          onChange={(event) => setFormText(event.target.value)}
          minLength={isShip ? 3 : 5}
          maxLength={isShip ? 50 : 500}
        />
        <div className="d-flex gap-2">
          <button
            type="button"
            disabled={busyId === ao.id || text.length < (isShip ? 3 : 5)}
            onClick={() =>
              runAction(
                ao.id,
                isShip ? 'ship' : 'open-dispute',
                side,
                isShip ? { trackingCode: text } : { reason: text }
              )
            }
            className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold"
          >
            {isShip ? 'Confirmar envio' : 'Enviar'}
          </button>
          <button
            type="button"
            onClick={closeForm}
            className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold"
          >
            Voltar
          </button>
        </div>
      </div>
    );
  };

  const renderActionError = (ao: ArtistOrder) =>
    actionError?.id === ao.id && (
      <p className="small text-danger mt-2 mb-0" role="alert">
        {actionError.message}
      </p>
    );

  const actionButton = (
    ao: ArtistOrder,
    label: string,
    onClick: () => void,
    variant: 'primary' | 'outline' = 'outline'
  ) => (
    <button
      type="button"
      disabled={busyId === ao.id}
      onClick={onClick}
      className={`btn btn-sm rounded-pill px-3 fw-semibold ${
        variant === 'primary' ? 'btn-framer' : 'btn-framer-outline'
      }`}
    >
      {label}
    </button>
  );

  const renderBuyerBlock = (ao: ArtistOrder) => {
    const inWindow = ao.status === 'entregue' && isWithinReturnWindow(ao);
    return (
      <div key={ao.id} className="p-3 rounded-3 border border-framer-subtle mb-3">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <span className="fw-semibold">Artista: {ao.artist.name}</span>
          <span className={`badge rounded-pill ${getOrderStatusBadgeClass(ao.status)}`}>
            {orderStatusLabel[ao.status]}
          </span>
        </div>
        {renderItems(ao)}
        {ao.trackingCode && (
          <p className="small text-secondary mb-2">Rastreio: {ao.trackingCode}</p>
        )}
        {ao.disputeOpenedAt && ao.status !== 'reembolsado' && (
          <p className="small text-danger d-flex align-items-center gap-1 mb-2">
            <AlertTriangle size={14} />
            Contestação aberta — repasse suspenso
          </p>
        )}
        <div className="d-flex flex-wrap gap-2">
          {ao.status === 'pago' &&
            actionButton(ao, 'Cancelar', () => runAction(ao.id, 'cancel', 'buyer'))}
          {ao.status === 'enviado' &&
            actionButton(
              ao,
              'Confirmar recebimento',
              () => runAction(ao.id, 'confirm-delivery', 'buyer'),
              'primary'
            )}
          {inWindow &&
            actionButton(ao, 'Solicitar devolução', () =>
              runAction(ao.id, 'request-return', 'buyer')
            )}
          {!ao.disputeOpenedAt && (ao.status === 'enviado' || inWindow) &&
            actionButton(ao, 'Informar problema', () => openForm(ao.id, 'dispute'))}
        </div>
        {renderReasonForm(ao, 'dispute', 'buyer')}
        {renderActionError(ao)}
      </div>
    );
  };

  const renderSaleBlock = (sale: Sale) => {
    const rate = sale.commissionRate ?? 0;
    const payoutDate = sale.deliveredAt ? addSevenDays(sale.deliveredAt) : null;
    const { shipping } = sale;
    return (
      <div key={sale.id} className="p-4 rounded-4 bg-white border border-framer-subtle mb-3">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <div>
            <span className="fw-bold">{sale.orderCode}</span>
            <span className="small text-secondary ms-2">
              {formatDate(sale.paidAt)} · {sale.buyerName}
            </span>
          </div>
          <span className={`badge rounded-pill ${getOrderStatusBadgeClass(sale.status)}`}>
            {orderStatusLabel[sale.status]}
          </span>
        </div>
        {renderItems(sale)}

        <dl className="row small mb-2">
          <dt className="col-6 col-md-3 fw-normal text-secondary">Valor bruto</dt>
          <dd className="col-6 col-md-3 mb-1">{formatCurrencyBRL(sale.subtotal)}</dd>
          <dt className="col-6 col-md-3 fw-normal text-secondary">
            Comissão ({formatRate(rate)})
          </dt>
          <dd className="col-6 col-md-3 mb-1">
            {formatCurrencyBRL(sale.commissionAmount ?? 0)}
          </dd>
          <dt className="col-6 col-md-3 fw-normal text-secondary">Valor líquido</dt>
          <dd className="col-6 col-md-3 mb-1 fw-semibold">
            {formatCurrencyBRL(sale.artistNetAmount ?? 0)}
          </dd>
        </dl>

        {sale.status === 'concluido' && sale.payoutReleasedAt && (
          <p className="small text-success mb-2">
            Repasse liberado em {formatDate(sale.payoutReleasedAt)}
          </p>
        )}
        {sale.status === 'entregue' && !sale.disputeOpenedAt && payoutDate && (
          <p className="small text-secondary mb-2">
            Repasse previsto para {formatDate(payoutDate)}
          </p>
        )}
        {sale.trackingCode && (
          <p className="small text-secondary mb-2">Rastreio: {sale.trackingCode}</p>
        )}
        {sale.disputeOpenedAt && sale.status !== 'reembolsado' && (
          <p className="small text-danger mb-2">
            <span className="d-inline-flex align-items-center gap-1 fw-semibold">
              <AlertTriangle size={14} />
              Contestação aberta — repasse suspenso
            </span>
            {sale.disputeReason && <span className="d-block">Motivo: {sale.disputeReason}</span>}
          </p>
        )}

        <p className="small text-secondary mb-2">
          Entrega: {shipping.fullName}, {shipping.street}, {shipping.number}
          {shipping.complement ? ` ${shipping.complement}` : ''} — {shipping.neighborhood},{' '}
          {shipping.city}/{shipping.state}, CEP {shipping.zipCode}
        </p>

        <div className="d-flex flex-wrap gap-2">
          {sale.status === 'pago' &&
            actionButton(sale, 'Marcar como enviado', () => openForm(sale.id, 'ship'), 'primary')}
          {sale.status === 'pago' &&
            actionButton(sale, 'Cancelar', () => runAction(sale.id, 'cancel', 'artist'))}
          {sale.disputeOpenedAt && (sale.status === 'enviado' || sale.status === 'entregue') &&
            actionButton(sale, 'Reembolsar', () => runAction(sale.id, 'refund', 'artist'))}
        </div>
        {renderReasonForm(sale, 'ship', 'artist')}
        {renderActionError(sale)}
      </div>
    );
  };

  const renderPurchases = () => {
    if (orders.length === 0) {
      return <p className="text-secondary">Você ainda não fez nenhuma compra.</p>;
    }
    return orders.map((order) => (
      <div key={order.id} className="p-4 rounded-4 bg-white border border-framer-subtle mb-3">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <span className="fw-bold">{order.code}</span>
            <span className="small text-secondary ms-2">{formatDate(order.createdAt)}</span>
          </div>
          <span className="fw-bold">{formatCurrencyBRL(order.total)}</span>
        </div>
        {order.artistOrders.map(renderBuyerBlock)}
      </div>
    ));
  };

  const renderSales = () => {
    if (sales.length === 0) {
      return <p className="text-secondary">Você ainda não fez nenhuma venda.</p>;
    }
    return sales.map(renderSaleBlock);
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
              <Package size={13} />
              <span className="d-none d-md-inline">Pedidos</span>
            </span>
          </div>
        </div>
      </header>

      <main className="container py-4 py-md-5 flex-grow-1">
        <h1 className="h3 fw-bold mb-4">Pedidos</h1>

        {isArtist && (
          <div className="d-flex gap-2 mb-4">
            <button
              type="button"
              onClick={() => setTab('purchases')}
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                tab === 'purchases' ? 'btn-framer' : 'btn-framer-outline'
              }`}
            >
              Compras
            </button>
            <button
              type="button"
              onClick={() => setTab('sales')}
              className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                tab === 'sales' ? 'btn-framer' : 'btn-framer-outline'
              }`}
            >
              Vendas
            </button>
          </div>
        )}

        {isLoading && <p className="text-secondary">Carregando seus pedidos...</p>}

        {loadError && (
          <div className="alert alert-danger d-flex align-items-center justify-content-between">
            <span>{loadError}</span>
            <button type="button" className="btn btn-sm btn-framer-outline" onClick={handleRetry}>
              Tentar novamente
            </button>
          </div>
        )}

        {!isLoading && !loadError && (isArtist && tab === 'sales' ? renderSales() : renderPurchases())}
      </main>
    </div>
  );
}

export default OrdersPage;
