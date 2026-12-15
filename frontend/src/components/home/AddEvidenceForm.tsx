import { useState } from 'react';
import type { FormEvent } from 'react';
import { Upload } from 'lucide-react';
import type { Artwork, CreativeProcessStep } from '../../types/artwork';
import {
  addArtworkEvidence,
  EvidenceSavedError,
} from '../../services/artwork.service';

interface AddEvidenceFormProps {
  artworkId: string;
  onAdded: (artwork: Artwork) => void;
  onCancel: () => void;
}

type StepType = CreativeProcessStep['type'];

export default function AddEvidenceForm({
  artworkId,
  onAdded,
  onCancel,
}: AddEvidenceFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<StepType>('sketch');
  const [timestamp, setTimestamp] = useState(() =>
    new Date().toLocaleDateString('pt-BR')
  );
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedWithoutRefresh, setSavedWithoutRefresh] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting || savedWithoutRefresh) return;
    setErrorMessage(null);

    if (!file) {
      setErrorMessage('Envie a imagem ou o vídeo desta etapa.');
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await addArtworkEvidence(artworkId, {
        title,
        description,
        type,
        timestamp,
        file,
      });
      onAdded(updated);
    } catch (err) {
      if (err instanceof EvidenceSavedError) {
        setSavedWithoutRefresh(true);
        return;
      }
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar a evidência. Tente novamente.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3 rounded-3 border border-framer-subtle bg-light bg-opacity-50"
      aria-label="Adicionar evidência do processo criativo"
    >
      <h6 className="fw-bold mb-1">Nova evidência</h6>
      <p className="small text-secondary mb-2">
        Ao enviar, a obra vai para análise da moderação.
      </p>

      {savedWithoutRefresh && (
        <div className="alert alert-warning py-2 small mb-2" role="status">
          {new EvidenceSavedError().message}
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-danger py-2 small mb-2" role="alert">
          {errorMessage}
        </div>
      )}

      <div className="row g-2">
        <div className="col-md-5">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Título (ex: Esboço inicial a lápis)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={2}
            required
          />
        </div>

        <div className="col-md-4">
          <select
            className="form-select form-select-sm"
            value={type}
            onChange={(e) => {
              setType(e.target.value as StepType);
              setFile(null);
            }}
            aria-label="Tipo da etapa"
          >
            <option value="sketch">Esboço (Sketch)</option>
            <option value="wip">Em andamento (WIP)</option>
            <option value="video">Vídeo / Timelapse</option>
          </select>
        </div>

        <div className="col-md-3">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Data/Hora"
            value={timestamp}
            onChange={(e) => setTimestamp(e.target.value)}
            required
          />
        </div>

        <div className="col-12">
          <div className="input-group input-group-sm">
            <span className="input-group-text">
              <Upload size={13} />
            </span>
            <input
              key={type}
              type="file"
              accept={
                type === 'video'
                  ? 'video/mp4,video/webm,video/quicktime'
                  : 'image/jpeg,image/png,image/webp,image/gif'
              }
              className="form-control form-control-sm"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              aria-label="Arquivo da etapa"
              required
            />
          </div>
        </div>

        <div className="col-12">
          <input
            type="text"
            className="form-control form-control-sm"
            placeholder="Breve descrição do que foi feito nesta etapa..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            minLength={5}
            required
          />
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-3">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold"
          disabled={isSubmitting}
        >
          {savedWithoutRefresh ? 'Fechar' : 'Cancelar'}
        </button>
        {!savedWithoutRefresh && (
          <button
            type="submit"
            className="btn btn-sm btn-framer rounded-pill px-3 fw-semibold"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Enviando...' : 'Enviar evidência'}
          </button>
        )}
      </div>
    </form>
  );
}
