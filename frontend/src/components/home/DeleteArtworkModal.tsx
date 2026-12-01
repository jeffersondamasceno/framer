import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { Artwork } from '../../types/artwork';

interface DeleteArtworkModalProps {
  artwork: Artwork | null;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteArtworkModal({
  artwork,
  isDeleting,
  onConfirm,
  onCancel,
}: DeleteArtworkModalProps) {
  if (!artwork) return null;

  return (
    <div
      className="framer-backdrop d-flex align-items-center justify-content-center p-3"
      onClick={() => !isDeleting && onCancel()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-artwork-title"
    >
      <div
        className="bg-white rounded-4 shadow-lg border border-framer-subtle w-100 overflow-hidden"
        style={{ maxWidth: '460px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-bottom border-framer-subtle d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2 text-danger fw-semibold">
            <AlertTriangle size={18} />
            <span>Excluir Obra</span>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="btn btn-sm btn-light rounded-circle p-2"
            aria-label="Fechar confirmação"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4">
          <div className="d-flex align-items-center gap-3 p-3 rounded-3 bg-framer-surface border border-framer-subtle mb-3">
            <img
              src={artwork.imageUrl}
              alt={artwork.title}
              className="rounded-2 object-fit-cover flex-shrink-0"
              style={{ width: '56px', height: '56px' }}
            />
            <div className="min-w-0">
              <h6 id="delete-artwork-title" className="fw-bold mb-1 text-truncate">
                {artwork.title}
              </h6>
              <small className="text-secondary d-block">
                {artwork.category} &bull; R${' '}
                {artwork.price.toFixed(2).replace('.', ',')}
              </small>
            </div>
          </div>

          <p className="small text-secondary mb-0">
            Tem certeza que deseja deletar esta obra? Todos os registros do
            processo criativo vinculados a ela também serão removidos
            permanentemente.
          </p>
        </div>

        <div className="px-4 py-3 bg-framer-surface border-top border-framer-subtle d-flex justify-content-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="btn btn-sm btn-framer-outline rounded-pill px-4 fw-semibold"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="btn btn-sm btn-danger rounded-pill px-4 fw-semibold d-inline-flex align-items-center gap-2"
          >
            <Trash2 size={15} />
            <span>{isDeleting ? 'Excluindo...' : 'Excluir Obra'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteArtworkModal;