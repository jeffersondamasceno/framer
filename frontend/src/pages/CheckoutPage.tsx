import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  Barcode,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  User,
} from 'lucide-react';

import { ApiError } from '../services/api';
import type { AuthUser } from '../services/api';
import { createOrder } from '../services/order.service';
import type { CartItem } from '../types/artwork';
import type {
  BuyerInfo,
  CreditCardInfo,
  PaymentMethod,
  SimulatedOrder,
} from '../types/checkout';
import {
  BRAZILIAN_STATES,
  formatCardExpiry,
  formatCardNumber,
  formatCep,
  formatCpf,
  formatCurrencyBRL,
  formatPhone,
  buildOrderReceipt,
  validateCheckoutForm,
} from '../utils/checkoutFormatters';
import HomeFooter from '../components/home/HomeFooter';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

interface CheckoutPageProps {
  items: CartItem[];
  total: number;
  currentUser: AuthUser | null;
  onBackToHome: () => void;
  onRemoveItem: (artworkId: string) => void;
  onPaymentSuccess: (order: SimulatedOrder) => void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  subtitle: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: 'credit_card',
    label: 'Cartão de Crédito',
    subtitle: 'Até 6x sem juros',
    icon: CreditCard,
  },
  {
    id: 'pix',
    label: 'Pix',
    subtitle: 'Aprovação imediata',
    icon: QrCode,
  },
  {
    id: 'boleto',
    label: 'Boleto Bancário',
    subtitle: 'Vencimento em 3 dias',
    icon: Barcode,
  },
];

function CheckoutPage({
  items,
  total,
  currentUser,
  onBackToHome,
  onRemoveItem,
  onPaymentSuccess,
}: CheckoutPageProps) {
  const [buyerInfo, setBuyerInfo] = useState<BuyerInfo>({
    fullName: currentUser?.name ?? '',
    email: currentUser?.email ?? '',
    cpf: '',
    phone: '',
    zipCode: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: 'SP',
  });

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('credit_card');
  const [cardInfo, setCardInfo] = useState<CreditCardInfo>({
    cardNumber: '',
    cardHolder: currentUser?.name?.toUpperCase() ?? '',
    expiry: '',
    cvv: '',
    installments: 1,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<SimulatedOrder | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);

  useDocumentTitle(
    completedOrder
      ? `Pedido ${completedOrder.orderNumber} confirmado`
      : 'Finalizar compra'
  );

  const updateBuyerField = (field: keyof BuyerInfo, value: string) => {
    setBuyerInfo((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const updateCardField = <K extends keyof CreditCardInfo>(
    field: K,
    value: CreditCardInfo[K]
  ) => {
    setCardInfo((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handlePaymentMethodChange = (method: PaymentMethod) => {
    setPaymentMethod(method);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.cardNumber;
      delete next.cardHolder;
      delete next.expiry;
      delete next.cvv;
      return next;
    });
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2400);
    } catch {
      // Ignora erro caso a área de transferência não esteja disponível
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (items.length === 0 || isProcessing) return;

    const validationErrors = validateCheckoutForm(
      buyerInfo,
      paymentMethod,
      cardInfo
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorField = Object.keys(validationErrors)[0];
      document
        .getElementById(`checkout-${firstErrorField}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setErrors({});
    setSubmitError(null);
    setIsProcessing(true);

    try {
      const { fullName, phone, zipCode, street, number, complement, neighborhood, city, state } =
        buyerInfo;
      const created = await createOrder({
        artworkIds: items.map((item) => item.artwork.id),
        paymentMethod,
        shipping: {
          fullName,
          phone,
          zipCode,
          street,
          number,
          complement: complement.trim() || undefined,
          neighborhood,
          city,
          state,
        },
      });
      const order = buildOrderReceipt(
        created,
        buyerInfo,
        paymentMethod,
        cardInfo,
        items
      );
      setCompletedOrder(order);
      onPaymentSuccess(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const ids = (err.data as { artworkIds?: unknown } | null)?.artworkIds;
        if (Array.isArray(ids)) {
          const inCart = new Set(items.map((item) => item.artwork.id));
          ids
            .filter((id): id is string => typeof id === 'string' && inCart.has(id))
            .forEach((id) => onRemoveItem(id));
        }
      }
      setSubmitError(
        err instanceof Error ? err.message : 'Erro ao finalizar o pedido.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const renderHeader = () => (
    <header className="sticky-top framer-navbar">
      <div className="container py-3 d-flex align-items-center justify-content-between gap-3">
        <div className="d-flex align-items-center gap-3">
          <button
            type="button"
            onClick={onBackToHome}
            disabled={isProcessing}
            className="btn btn-sm btn-framer-outline rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 fw-semibold"
          >
            <ArrowLeft size={16} />
            <span className="d-none d-sm-inline">Voltar para a vitrine</span>
            <span className="d-sm-none">Voltar</span>
          </button>

          <div className="d-flex flex-column lh-1">
            <span className="framer-script text-framer fs-3">Framer</span>
            <small
              className="text-uppercase text-secondary"
              style={{ fontSize: '0.62rem', letterSpacing: '0.14em' }}
            >
              Finalização de Compra
            </small>
          </div>
        </div>

        <span className="badge rounded-pill bg-framer-surface text-dark border border-framer-subtle px-3 py-2 d-inline-flex align-items-center gap-2 fw-normal">
          <Lock size={14} className="text-framer" />
          <span>Ambiente de Simulação</span>
        </span>
      </div>
    </header>
  );

  if (completedOrder) {
    const paymentLabel =
      completedOrder.paymentMethod === 'credit_card'
        ? `Cartão de Crédito •••• ${completedOrder.cardLast4 ?? '****'} (${
            completedOrder.installments
          }x sem juros)`
        : completedOrder.paymentMethod === 'pix'
          ? 'Pix (Pagamento Simulado Aprovado)'
          : 'Boleto Bancário (Simulado)';

    return (
      <div className="framer-page d-flex flex-column">
        {renderHeader()}

        <main className="container py-5 flex-grow-1">
          <div className="row justify-content-center">
            <div className="col-12 col-lg-8">
              <div className="bg-white rounded-4 border border-framer-subtle p-4 p-md-5 shadow-sm">
                <div className="text-center mb-4 pb-4 border-bottom border-framer-subtle d-flex flex-column align-items-center">
                  <div
                    className="rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center mb-3"
                    style={{ width: '92px', height: '92px' }}
                  >
                    <CheckCircle2 size={52} />
                  </div>
                  <span className="badge rounded-pill bg-success-subtle text-success px-3 py-2 mb-3">
                    Pagamento Concluído
                  </span>
                  <h1 className="h3 framer-serif fw-bold mb-2">
                    Pedido {completedOrder.orderNumber} confirmado!
                  </h1>
                  <p className="text-secondary mb-0">
                    Nenhuma cobrança real foi realizada. Isto é apenas uma simulação.
                  </p>
                </div>

                {completedOrder.pixCode && (
                  <div className="p-3 p-md-4 rounded-3 bg-framer-surface border border-framer-subtle mb-4">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="fw-semibold small d-flex align-items-center gap-2">
                        <QrCode size={18} className="text-framer" />
                        Código Pix Copia e Cola (Simulado)
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(completedOrder.pixCode!)}
                        className="btn btn-sm btn-framer-outline rounded-pill px-3 d-inline-flex align-items-center gap-1"
                      >
                        {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedCode ? 'Copiado' : 'Copiar código'}</span>
                      </button>
                    </div>
                    <code className="d-block small text-break text-secondary bg-white p-2 rounded border border-framer-subtle">
                      {completedOrder.pixCode}
                    </code>
                  </div>
                )}

                {completedOrder.boletoLine && (
                  <div className="p-3 p-md-4 rounded-3 bg-framer-surface border border-framer-subtle mb-4">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className="fw-semibold small d-flex align-items-center gap-2">
                        <Barcode size={18} className="text-framer" />
                        Linha Digitável do Boleto (Simulado)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyCode(completedOrder.boletoLine!)
                        }
                        className="btn btn-sm btn-framer-outline rounded-pill px-3 d-inline-flex align-items-center gap-1"
                      >
                        {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedCode ? 'Copiado' : 'Copiar linha'}</span>
                      </button>
                    </div>
                    <code className="d-block small text-break text-secondary bg-white p-2 rounded border border-framer-subtle">
                      {completedOrder.boletoLine}
                    </code>
                  </div>
                )}

                <div className="row g-4 mb-4">
                  <div className="col-12 col-md-6">
                    <div className="p-3 rounded-3 bg-framer-surface h-100">
                      <h2 className="h6 fw-bold mb-2 d-flex align-items-center gap-2">
                        <User size={16} className="text-framer" />
                        Dados do Comprador
                      </h2>
                      <p className="small mb-1 fw-semibold">
                        {completedOrder.buyer.fullName}
                      </p>
                      <p className="small text-secondary mb-1">
                        {completedOrder.buyer.email}
                      </p>
                      <p className="small text-secondary mb-1">
                        CPF: {completedOrder.buyer.cpf}
                      </p>
                      <p className="small text-secondary mb-0">
                        Tel: {completedOrder.buyer.phone}
                      </p>
                    </div>
                  </div>

                  <div className="col-12 col-md-6">
                    <div className="p-3 rounded-3 bg-framer-surface h-100">
                      <h2 className="h6 fw-bold mb-2 d-flex align-items-center gap-2">
                        <MapPin size={16} className="text-framer" />
                        Entrega &amp; Pagamento
                      </h2>
                      <p className="small mb-1">
                        {completedOrder.buyer.street},{' '}
                        {completedOrder.buyer.number}
                        {completedOrder.buyer.complement
                          ? ` - ${completedOrder.buyer.complement}`
                          : ''}
                      </p>
                      <p className="small text-secondary mb-2">
                        {completedOrder.buyer.neighborhood} &bull;{' '}
                        {completedOrder.buyer.city}/{completedOrder.buyer.state}{' '}
                        &bull; CEP {completedOrder.buyer.zipCode}
                      </p>
                      <p className="small fw-semibold text-framer mb-0">
                        {paymentLabel}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <h2 className="h6 fw-bold mb-3">Obras Adquiridas</h2>
                  <div className="d-flex flex-column gap-2">
                    {completedOrder.items.map((item) => (
                      <div
                        key={item.artwork.id}
                        className="p-3 rounded-3 border border-framer-subtle d-flex align-items-center gap-3"
                      >
                        <img
                          src={item.artwork.imageUrl}
                          alt={item.artwork.title}
                          className="rounded-2 object-fit-cover"
                          style={{ width: '56px', height: '56px' }}
                        />
                        <div className="flex-grow-1 min-w-0">
                          <div className="fw-semibold text-truncate">
                            {item.artwork.title}
                          </div>
                          <small className="text-secondary">
                            {item.artwork.artistName}
                          </small>
                        </div>
                        <span className="fw-bold">
                          {formatCurrencyBRL(item.artwork.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 pt-3 border-top border-framer-subtle">
                  <div>
                    <small className="text-secondary d-block">
                      Total do pedido ({completedOrder.createdAt})
                    </small>
                    <span className="fs-4 fw-bold text-framer">
                      {formatCurrencyBRL(completedOrder.total)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={onBackToHome}
                    className="btn btn-framer rounded-pill px-4 py-2 fw-semibold"
                  >
                    Continuar Explorando a Vitrine
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>

        <HomeFooter />
      </div>
    );
  }

  return (
    <div className="framer-page d-flex flex-column">
      {renderHeader()}

      <main className="container py-4 py-md-5 flex-grow-1">
        <div className="mb-4">
          <h1 className="h2 framer-serif fw-bold mb-1">Finalizar Compra</h1>
          <p className="text-secondary mb-0">
            Preencha suas informações pessoais, endereço de entrega e escolha o
            método de pagamento para simular o pedido.
          </p>
        </div>

        {items.length === 0 && submitError && (
          <div className="alert alert-danger small py-2 mb-3" role="alert">
            {submitError}
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-white rounded-4 border border-framer-subtle p-5 text-center">
            <ShoppingBag size={40} className="text-secondary mb-3" />
            <h2 className="h5 framer-serif fw-bold mb-2">
              Seu carrinho está vazio
            </h2>
            <p className="text-secondary mb-4">
              Adicione obras originais da vitrine antes de prosseguir para o
              pagamento.
            </p>
            <button
              type="button"
              onClick={onBackToHome}
              className="btn btn-framer rounded-pill px-4 py-2 fw-semibold"
            >
              Explorar Vitrine
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-4 align-items-start">
              <div className="col-12 col-lg-7 d-flex flex-column gap-4">
                <section className="bg-white rounded-4 border border-framer-subtle p-4 shadow-sm">
                  <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-framer-subtle">
                    <User size={19} className="text-framer" />
                    <h2 className="h5 framer-serif fw-bold mb-0">
                      1. Informações Pessoais
                    </h2>
                  </div>

                  <div className="row g-3">
                    <div className="col-12">
                      <label
                        htmlFor="checkout-fullName"
                        className="form-label small fw-semibold"
                      >
                        Nome completo
                      </label>
                      <input
                        id="checkout-fullName"
                        type="text"
                        className={`form-control ${
                          errors.fullName ? 'is-invalid' : ''
                        }`}
                        placeholder="Ex.: Maria Clara Souza"
                        value={buyerInfo.fullName}
                        onChange={(e) =>
                          updateBuyerField('fullName', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                      {errors.fullName && (
                        <div className="invalid-feedback">{errors.fullName}</div>
                      )}
                    </div>

                    <div className="col-12 col-md-6">
                      <label
                        htmlFor="checkout-email"
                        className="form-label small fw-semibold"
                      >
                        E-mail para comprovante
                      </label>
                      <input
                        id="checkout-email"
                        type="email"
                        className={`form-control ${
                          errors.email ? 'is-invalid' : ''
                        }`}
                        placeholder="seuemail@exemplo.com"
                        value={buyerInfo.email}
                        onChange={(e) =>
                          updateBuyerField('email', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                      {errors.email && (
                        <div className="invalid-feedback">{errors.email}</div>
                      )}
                    </div>

                    <div className="col-12 col-sm-6 col-md-3">
                      <label
                        htmlFor="checkout-cpf"
                        className="form-label small fw-semibold"
                      >
                        CPF
                      </label>
                      <input
                        id="checkout-cpf"
                        type="text"
                        inputMode="numeric"
                        className={`form-control ${
                          errors.cpf ? 'is-invalid' : ''
                        }`}
                        placeholder="000.000.000-00"
                        value={buyerInfo.cpf}
                        onChange={(e) =>
                          updateBuyerField('cpf', formatCpf(e.target.value))
                        }
                        disabled={isProcessing}
                      />
                      {errors.cpf && (
                        <div className="invalid-feedback">{errors.cpf}</div>
                      )}
                    </div>

                    <div className="col-12 col-sm-6 col-md-3">
                      <label
                        htmlFor="checkout-phone"
                        className="form-label small fw-semibold"
                      >
                        Telefone / WhatsApp
                      </label>
                      <input
                        id="checkout-phone"
                        type="tel"
                        inputMode="numeric"
                        className={`form-control ${
                          errors.phone ? 'is-invalid' : ''
                        }`}
                        placeholder="(11) 99999-9999"
                        value={buyerInfo.phone}
                        onChange={(e) =>
                          updateBuyerField('phone', formatPhone(e.target.value))
                        }
                        disabled={isProcessing}
                      />
                      {errors.phone && (
                        <div className="invalid-feedback">{errors.phone}</div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="bg-white rounded-4 border border-framer-subtle p-4 shadow-sm">
                  <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-framer-subtle">
                    <MapPin size={19} className="text-framer" />
                    <h2 className="h5 framer-serif fw-bold mb-0">
                      2. Endereço de Entrega
                    </h2>
                  </div>

                  <div className="row g-3">
                    <div className="col-12 col-sm-4">
                      <label
                        htmlFor="checkout-zipCode"
                        className="form-label small fw-semibold"
                      >
                        CEP
                      </label>
                      <input
                        id="checkout-zipCode"
                        type="text"
                        inputMode="numeric"
                        className={`form-control ${
                          errors.zipCode ? 'is-invalid' : ''
                        }`}
                        placeholder="00000-000"
                        value={buyerInfo.zipCode}
                        onChange={(e) =>
                          updateBuyerField('zipCode', formatCep(e.target.value))
                        }
                        disabled={isProcessing}
                      />
                      {errors.zipCode && (
                        <div className="invalid-feedback">{errors.zipCode}</div>
                      )}
                    </div>

                    <div className="col-12 col-sm-8">
                      <label
                        htmlFor="checkout-street"
                        className="form-label small fw-semibold"
                      >
                        Rua / Avenida
                      </label>
                      <input
                        id="checkout-street"
                        type="text"
                        className={`form-control ${
                          errors.street ? 'is-invalid' : ''
                        }`}
                        placeholder="Ex.: Rua das Acácias"
                        value={buyerInfo.street}
                        onChange={(e) =>
                          updateBuyerField('street', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                      {errors.street && (
                        <div className="invalid-feedback">{errors.street}</div>
                      )}
                    </div>

                    <div className="col-12 col-sm-4 col-md-3">
                      <label
                        htmlFor="checkout-number"
                        className="form-label small fw-semibold"
                      >
                        Número
                      </label>
                      <input
                        id="checkout-number"
                        type="text"
                        className={`form-control ${
                          errors.number ? 'is-invalid' : ''
                        }`}
                        placeholder="123"
                        value={buyerInfo.number}
                        onChange={(e) =>
                          updateBuyerField('number', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                      {errors.number && (
                        <div className="invalid-feedback">{errors.number}</div>
                      )}
                    </div>

                    <div className="col-12 col-sm-8 col-md-4">
                      <label
                        htmlFor="checkout-complement"
                        className="form-label small fw-semibold"
                      >
                        Complemento (opcional)
                      </label>
                      <input
                        id="checkout-complement"
                        type="text"
                        className="form-control"
                        placeholder="Apto, bloco, ref."
                        value={buyerInfo.complement}
                        onChange={(e) =>
                          updateBuyerField('complement', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                    </div>

                    <div className="col-12 col-md-5">
                      <label
                        htmlFor="checkout-neighborhood"
                        className="form-label small fw-semibold"
                      >
                        Bairro
                      </label>
                      <input
                        id="checkout-neighborhood"
                        type="text"
                        className={`form-control ${
                          errors.neighborhood ? 'is-invalid' : ''
                        }`}
                        placeholder="Centro"
                        value={buyerInfo.neighborhood}
                        onChange={(e) =>
                          updateBuyerField('neighborhood', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                      {errors.neighborhood && (
                        <div className="invalid-feedback">
                          {errors.neighborhood}
                        </div>
                      )}
                    </div>

                    <div className="col-12 col-sm-8">
                      <label
                        htmlFor="checkout-city"
                        className="form-label small fw-semibold"
                      >
                        Cidade
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        className={`form-control ${
                          errors.city ? 'is-invalid' : ''
                        }`}
                        placeholder="Belém"
                        value={buyerInfo.city}
                        onChange={(e) =>
                          updateBuyerField('city', e.target.value)
                        }
                        disabled={isProcessing}
                      />
                      {errors.city && (
                        <div className="invalid-feedback">{errors.city}</div>
                      )}
                    </div>

                    <div className="col-12 col-sm-4">
                      <label
                        htmlFor="checkout-state"
                        className="form-label small fw-semibold"
                      >
                        Estado (UF)
                      </label>
                      <select
                        id="checkout-state"
                        className={`form-select ${
                          errors.state ? 'is-invalid' : ''
                        }`}
                        value={buyerInfo.state}
                        onChange={(e) =>
                          updateBuyerField('state', e.target.value)
                        }
                        disabled={isProcessing}
                      >
                        {BRAZILIAN_STATES.map((uf) => (
                          <option key={uf} value={uf}>
                            {uf}
                          </option>
                        ))}
                      </select>
                      {errors.state && (
                        <div className="invalid-feedback">{errors.state}</div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="bg-white rounded-4 border border-framer-subtle p-4 shadow-sm">
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom border-framer-subtle">
                    <div className="d-flex align-items-center gap-2">
                      <CreditCard size={19} className="text-framer" />
                      <h2 className="h5 framer-serif fw-bold mb-0">
                        3. Método de Pagamento
                      </h2>
                    </div>
                    <small className="text-secondary">Simulação segura</small>
                  </div>

                  <div className="row g-2 mb-4">
                    {PAYMENT_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isSelected = paymentMethod === option.id;
                      return (
                        <div key={option.id} className="col-12 col-md-4">
                          <button
                            type="button"
                            onClick={() => handlePaymentMethodChange(option.id)}
                            disabled={isProcessing}
                            className={`w-100 h-100 text-start p-3 rounded-3 border transition ${
                              isSelected
                                ? 'border-2 bg-framer-surface'
                                : 'bg-white border-framer-subtle'
                            }`}
                            style={
                              isSelected
                                ? { borderColor: 'var(--framer-primary)' }
                                : undefined
                            }
                          >
                            <div className="d-flex align-items-center justify-content-between mb-1">
                              <Icon
                                size={20}
                                className={
                                  isSelected ? 'text-framer' : 'text-secondary'
                                }
                              />
                              <span
                                className={`rounded-circle border d-inline-flex align-items-center justify-content-center ${
                                  isSelected
                                    ? 'bg-framer border-0 text-white'
                                    : 'border-secondary-subtle'
                                }`}
                                style={{ width: '18px', height: '18px' }}
                              >
                                {isSelected && <Check size={12} />}
                              </span>
                            </div>
                            <div className="fw-bold small">{option.label}</div>
                            <small className="text-secondary d-block">
                              {option.subtitle}
                            </small>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {paymentMethod === 'credit_card' && (
                    <div className="row g-3 p-3 rounded-3 bg-framer-surface border border-framer-subtle">
                      <div className="col-12">
                        <label
                          htmlFor="checkout-cardNumber"
                          className="form-label small fw-semibold"
                        >
                          Número do cartão
                        </label>
                        <input
                          id="checkout-cardNumber"
                          type="text"
                          inputMode="numeric"
                          className={`form-control ${
                            errors.cardNumber ? 'is-invalid' : ''
                          }`}
                          placeholder="0000 0000 0000 0000"
                          value={cardInfo.cardNumber}
                          onChange={(e) =>
                            updateCardField(
                              'cardNumber',
                              formatCardNumber(e.target.value)
                            )
                          }
                          disabled={isProcessing}
                        />
                        {errors.cardNumber && (
                          <div className="invalid-feedback">
                            {errors.cardNumber}
                          </div>
                        )}
                      </div>

                      <div className="col-12">
                        <label
                          htmlFor="checkout-cardHolder"
                          className="form-label small fw-semibold"
                        >
                          Nome impresso no cartão
                        </label>
                        <input
                          id="checkout-cardHolder"
                          type="text"
                          className={`form-control ${
                            errors.cardHolder ? 'is-invalid' : ''
                          }`}
                          placeholder="MARIA C SOUZA"
                          value={cardInfo.cardHolder}
                          onChange={(e) =>
                            updateCardField(
                              'cardHolder',
                              e.target.value.toUpperCase()
                            )
                          }
                          disabled={isProcessing}
                        />
                        {errors.cardHolder && (
                          <div className="invalid-feedback">
                            {errors.cardHolder}
                          </div>
                        )}
                      </div>

                      <div className="col-6 col-sm-4">
                        <label
                          htmlFor="checkout-expiry"
                          className="form-label small fw-semibold"
                        >
                          Validade
                        </label>
                        <input
                          id="checkout-expiry"
                          type="text"
                          inputMode="numeric"
                          className={`form-control ${
                            errors.expiry ? 'is-invalid' : ''
                          }`}
                          placeholder="MM/AA"
                          value={cardInfo.expiry}
                          onChange={(e) =>
                            updateCardField(
                              'expiry',
                              formatCardExpiry(e.target.value)
                            )
                          }
                          disabled={isProcessing}
                        />
                        {errors.expiry && (
                          <div className="invalid-feedback">
                            {errors.expiry}
                          </div>
                        )}
                      </div>

                      <div className="col-6 col-sm-4">
                        <label
                          htmlFor="checkout-cvv"
                          className="form-label small fw-semibold"
                        >
                          CVV
                        </label>
                        <input
                          id="checkout-cvv"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          className={`form-control ${
                            errors.cvv ? 'is-invalid' : ''
                          }`}
                          placeholder="123"
                          value={cardInfo.cvv}
                          onChange={(e) =>
                            updateCardField(
                              'cvv',
                              e.target.value.replace(/\D/g, '').slice(0, 4)
                            )
                          }
                          disabled={isProcessing}
                        />
                        {errors.cvv && (
                          <div className="invalid-feedback">{errors.cvv}</div>
                        )}
                      </div>

                      <div className="col-12 col-sm-4">
                        <label
                          htmlFor="checkout-installments"
                          className="form-label small fw-semibold"
                        >
                          Parcelas
                        </label>
                        <select
                          id="checkout-installments"
                          className="form-select"
                          value={cardInfo.installments}
                          onChange={(e) =>
                            updateCardField(
                              'installments',
                              Number(e.target.value)
                            )
                          }
                          disabled={isProcessing}
                        >
                          {[1, 2, 3, 4, 5, 6].map((parcela) => (
                            <option key={parcela} value={parcela}>
                              {parcela}x de{' '}
                              {formatCurrencyBRL(total / parcela)} sem juros
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'pix' && (
                    <div className="p-3 rounded-3 bg-framer-surface border border-framer-subtle d-flex gap-3 align-items-start">
                      <QrCode size={28} className="text-framer flex-shrink-0" />
                      <div>
                        <p className="fw-semibold mb-1">
                          Pagamento instantâneo via Pix (Simulado)
                        </p>
                        <p className="small text-secondary mb-0">
                          Ao confirmar, geraremos um código Pix Copia e Cola
                          fictício e o pagamento será aprovado imediatamente na
                          simulação.
                        </p>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'boleto' && (
                    <div className="p-3 rounded-3 bg-framer-surface border border-framer-subtle d-flex gap-3 align-items-start">
                      <Barcode
                        size={28}
                        className="text-framer flex-shrink-0"
                      />
                      <div>
                        <p className="fw-semibold mb-1">
                          Boleto Bancário (Simulado)
                        </p>
                        <p className="small text-secondary mb-0">
                          Ao confirmar, geraremos uma linha digitável fictícia
                          para demonstração do pedido sem cobrança real.
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              </div>

              <div className="col-12 col-lg-5">
                <aside
                  className="bg-white rounded-4 border border-framer-subtle p-4 shadow-sm sticky-lg-top"
                  style={{ top: '5.5rem' }}
                >
                  <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom border-framer-subtle">
                    <h2 className="h5 framer-serif fw-bold mb-0">
                      Resumo do Pedido
                    </h2>
                    <span className="small text-secondary">
                      {items.length} {items.length === 1 ? 'item' : 'itens'}
                    </span>
                  </div>

                  <div className="d-flex flex-column gap-3 mb-4">
                    {items.map((item) => (
                      <div
                        key={item.artwork.id}
                        className="d-flex align-items-center gap-3 pb-3 border-bottom border-framer-subtle"
                      >
                        <img
                          src={item.artwork.imageUrl}
                          alt={item.artwork.title}
                          className="rounded-2 object-fit-cover flex-shrink-0"
                          style={{ width: '60px', height: '60px' }}
                        />
                        <div className="flex-grow-1 min-w-0">
                          <div className="fw-semibold text-truncate">
                            {item.artwork.title}
                          </div>
                          <small className="text-secondary d-block">
                            {item.artwork.artistName}
                          </small>
                          <small className="fw-semibold text-framer">
                            {formatCurrencyBRL(item.artwork.price)}
                          </small>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.artwork.id)}
                          disabled={isProcessing}
                          className="btn btn-sm btn-link text-danger p-1"
                          aria-label={`Remover ${item.artwork.title}`}
                          title="Remover item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="d-flex flex-column gap-2 mb-4">
                    <div className="d-flex justify-content-between small text-secondary">
                      <span>Subtotal</span>
                      <span>{formatCurrencyBRL(total)}</span>
                    </div>
                    <div className="d-flex justify-content-between small text-secondary">
                      <span>Frete (Embalagem protegida)</span>
                      <span className="text-success fw-semibold">Grátis</span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center pt-2 border-top border-framer-subtle">
                      <span className="fw-bold">Total</span>
                      <span className="fs-4 fw-bold text-framer">
                        {formatCurrencyBRL(total)}
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div className="alert alert-danger small py-2 mb-3" role="alert">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="btn btn-framer w-100 rounded-pill py-2 fw-semibold d-flex align-items-center justify-content-center gap-2"
                  >
                    {isProcessing ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm"
                          role="status"
                          aria-hidden="true"
                        />
                        <span>Processando pagamento...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck size={18} />
                        <span>
                          Confirmar e Pagar {formatCurrencyBRL(total)}
                        </span>
                      </>
                    )}
                  </button>

                  <p className="text-center text-secondary small mt-3 mb-0">
                    Simulação acadêmica — nenhum dado financeiro real é enviado
                    ou armazenado.
                  </p>
                </aside>
              </div>
            </div>
          </form>
        )}
      </main>

      <HomeFooter />
    </div>
  );
}

export default CheckoutPage;
