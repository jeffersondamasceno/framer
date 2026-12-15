import {
  FileText,
  Film,
  Flag,
  Image as ImageIcon,
  Layers,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { Artwork, RatingValue } from '../../types/artwork';
import { useState } from 'react';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import ArtworkRating from './ArtworkRating';
import AddEvidenceForm from './AddEvidenceForm';

interface CreativeProcessModalProps {
  artwork: Artwork | null;
  isOwner?: boolean;
  onClose: () => void;
  onRate: (artwork: Artwork, value: RatingValue) => void;
  onAddToCart: (artwork: Artwork) => void;
  onDeleteRequest?: (artwork: Artwork) => void;
  onOpenArtist?: (artistId: string) => void;
  onReport?: (artwork: Artwork) => void;
  onEvidenceAdded?: (artwork: Artwork) => void;
}

function CreativeProcessModal({
  artwork,
  isOwner = false,
  onClose,
  onRate,
  onAddToCart,
  onDeleteRequest,
  onOpenArtist,
  onReport,
  onEvidenceAdded,
}: CreativeProcessModalProps) {
  const [evidenceFormFor, setEvidenceFormFor] = useState<string | null>(null);

  useDocumentTitle(
    artwork ? `${artwork.title} por ${artwork.artistName}` : null,
    'overlay'
  );

  if (!artwork) return null;

  const hasHumanAuthorshipSeal =
    artwork.hasHumanAuthorshipSeal ?? artwork.moderationStatus === 'approved';
  const canAddEvidence =
    isOwner && Boolean(onEvidenceAdded) && artwork.moderationStatus !== 'approved';
  const isAddingEvidence = evidenceFormFor === artwork.id;
  const hasSteps = artwork.creativeProcess.length > 0;

  return (
    <div
      className="framer-backdrop d-flex align-items-center justify-content-center p-3"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-artwork-title"
    >
      <div
        className="bg-white rounded-4 shadow-lg border border-framer-subtle w-100 overflow-hidden d-flex flex-column"
        style={{ maxWidth: '900px', maxHeight: '90vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-bottom border-framer-subtle d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <span className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle px-3 py-2 d-inline-flex align-items-center gap-1">
              <Layers size={14} />
              Documentação do Processo Criativo
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-sm btn-light rounded-circle p-2"
            aria-label="Fechar janela"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 overflow-auto">
          <div className="row g-4">
            <div className="col-md-5">
              <img
                src={artwork.imageUrl}
                alt={artwork.title}
                className="w-100 rounded-3 object-fit-cover border border-framer-subtle mb-3"
                style={{ maxHeight: '280px' }}
              />
              <h4 id="modal-artwork-title" className="framer-serif fw-bold mb-1">
                {artwork.title}
              </h4>
              <p className="small text-secondary mb-2">
                por{' '}
                {onOpenArtist && artwork.artistId ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArtist(artwork.artistId!);
                    }}
                    className="framer-artist-link fw-bold text-dark"
                    title={`Ver perfil de ${artwork.artistName}`}
                  >
                    {artwork.artistName}
                  </button>
                ) : (
                  <strong className="text-dark">{artwork.artistName}</strong>
                )}{' '}
                (
                {artwork.artistHandle})
              </p>
              <p className="small text-secondary mb-3">{artwork.description}</p>

              <div className="mb-3">
                <ArtworkRating
                  artwork={artwork}
                  isOwner={isOwner}
                  size="md"
                  onRate={onRate}
                />
              </div>

              {hasHumanAuthorshipSeal && (
                <div className="p-3 rounded-3 bg-success-subtle border border-success-subtle text-success-emphasis small mb-3">
                  <div className="fw-bold d-flex align-items-center gap-1 mb-1">
                    <ShieldCheck size={15} />
                    <span>Selo Anti-IA: Muito provavelmente não é feita por IA</span>
                  </div>
                  <p className="mb-0">
                    A moderação verificou as etapas do processo artístico enviadas
                    e atestou fortes indícios de autoria humana.
                  </p>
                </div>
              )}

              {isOwner &&
                !hasHumanAuthorshipSeal &&
                artwork.moderationStatus && (
                  <div className="p-3 rounded-3 bg-framer-surface border border-framer-subtle small mb-3">
                    <div className="fw-bold text-dark d-flex align-items-center gap-1 mb-1">
                      <ShieldAlert size={15} className="text-framer" />
                      <span>
                        {!hasSteps
                          ? 'Selo Anti-IA ainda não solicitado'
                          : artwork.moderationStatus === 'pending'
                          ? 'Selo Anti-IA em análise pela moderação'
                          : artwork.moderationStatus === 'changes_requested'
                            ? 'Moderação solicitou mais provas do processo'
                            : 'Selo Anti-IA não concedido nesta análise'}
                      </span>
                    </div>
                    {!hasSteps && (
                      <p className="text-secondary mb-1">
                        Adicione evidências do processo criativo para que a
                        moderação avalie a autoria da obra.
                      </p>
                    )}
                    {hasSteps && artwork.moderationNote && (
                      <p className="text-secondary mb-1">
                        {artwork.moderationNote}
                      </p>
                    )}
                    <small className="text-secondary d-block">
                      Sua obra continua visível normalmente na vitrine.
                    </small>
                  </div>
                )}

              <div className="bg-framer-surface rounded-3 p-3 small">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-secondary">Técnica:</span>
                  <span className="fw-semibold text-end">{artwork.technique}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Dimensões:</span>
                  <span className="fw-semibold">{artwork.dimensions}</span>
                </div>
              </div>

              {!isOwner && onReport && (
                <button
                  type="button"
                  onClick={() => onReport(artwork)}
                  className="framer-report-link mt-3"
                >
                  <Flag size={13} />
                  Denunciar obra
                </button>
              )}
            </div>

            <div className="col-md-7">
              <h5 className="fw-bold mb-1">Linha do Tempo de Criação</h5>
              <p className="small text-secondary mb-3">
                Registros anexados pelo artista comprovando a execução manual da obra.
              </p>

              <div className="d-flex flex-column gap-3">
                {!hasSteps && (
                  <div className="p-3 rounded-3 bg-framer-surface border border-framer-subtle text-center small text-secondary">
                    {canAddEvidence
                      ? 'Nenhuma etapa registrada ainda. Adicione esboços, fotos em andamento ou vídeos para que a moderação possa avaliar a autoria.'
                      : 'O artista ainda não registrou etapas do processo criativo desta obra.'}
                  </div>
                )}
                {artwork.creativeProcess.map((step, index) => (
                  <div
                    key={step.id}
                    className="p-3 rounded-3 border border-framer-subtle bg-light bg-opacity-50"
                  >
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="badge rounded-pill bg-framer text-white">
                        Etapa {index + 1}
                      </span>
                      <span className="small text-secondary d-inline-flex align-items-center gap-1">
                        {step.type === 'sketch' && <FileText size={14} />}
                        {step.type === 'wip' && <ImageIcon size={14} />}
                        {step.type === 'video' && <Film size={14} />}
                        {step.timestamp}
                      </span>
                    </div>

                    <h6 className="fw-bold mb-1">{step.title}</h6>
                    <p className="small text-secondary mb-2">{step.description}</p>
                    {step.type === 'video' &&
                    /\.(mp4|webm|mov|quicktime)(\?.*)?$/i.test(step.mediaUrl) ? (
                      <video
                        src={step.mediaUrl}
                        controls
                        preload="metadata"
                        className="w-100 rounded-2 bg-dark"
                        style={{ height: '180px', objectFit: 'cover' }}
                      />
                    ) : (
                      <img
                        src={step.mediaUrl}
                        alt={step.title}
                        className="w-100 rounded-2 object-fit-cover"
                        style={{ height: '150px' }}
                      />
                    )}
                  </div>
                ))}

                {canAddEvidence &&
                  (isAddingEvidence ? (
                    <AddEvidenceForm
                      artworkId={artwork.id}
                      onCancel={() => setEvidenceFormFor(null)}
                      onAdded={(updated) => {
                        setEvidenceFormFor(null);
                        onEvidenceAdded?.(updated);
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEvidenceFormFor(artwork.id)}
                      className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center justify-content-center gap-1 align-self-start"
                    >
                      <Plus size={15} />
                      Adicionar evidência
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 bg-framer-surface border-top border-framer-subtle d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <small className="text-secondary d-block">Investimento</small>
            <span className="fs-4 fw-bold">
              R$ {artwork.price.toFixed(2).replace('.', ',')}
            </span>
          </div>

          <div className="d-flex gap-2">
            {isOwner ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDeleteRequest?.(artwork);
                }}
                className="btn btn-outline-danger rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2"
              >
                <Trash2 size={16} />
                Excluir Obra
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onAddToCart(artwork);
                  onClose();
                }}
                className="btn btn-framer rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2"
              >
                <ShoppingBag size={16} />
                Adicionar ao Carrinho
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreativeProcessModal;