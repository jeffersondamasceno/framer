import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, RefreshCw, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import {
  createModerator,
  listModerators,
  setModeratorActive,
} from '../services/admin.service';
import type { Moderator } from '../types/admin';

interface AdminPageProps {
  onBackToHome: () => void;
  onShowToast: (message: string) => void;
}

const DEFAULT_EMAIL_DOMAIN = 'framer.com';
const EMPTY_FORM = { name: '', username: '', password: '' };

function formatCreatedAt(value: string): string {
  return new Date(value).toLocaleDateString('pt-BR');
}

function AdminPage({ onBackToHome, onShowToast }: AdminPageProps) {
  useDocumentTitle('Administração · Moderadores');

  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [emailDomain, setEmailDomain] = useState(DEFAULT_EMAIL_DOMAIN);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadModerators = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await listModerators();
      setModerators(data.moderators);
      setEmailDomain(data.emailDomain);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Erro ao carregar moderadores.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModerators();
  }, [loadModerators]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);
    try {
      const { message, moderator } = await createModerator(form);
      setModerators((prev) => [moderator, ...prev]);
      setForm(EMPTY_FORM);
      onShowToast(message);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao criar moderador.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (moderator: Moderator) => {
    setUpdatingId(moderator.id);
    try {
      const { message, moderator: updated } = await setModeratorActive(
        moderator.id,
        !moderator.isActive
      );
      setModerators((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      onShowToast(message);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'Erro ao atualizar moderador.');
    } finally {
      setUpdatingId(null);
    }
  };

  const activeCount = moderators.filter((item) => item.isActive).length;

  return (
    <div className="framer-page d-flex flex-column">
      <header className="sticky-top framer-navbar">
        <div className="container py-2 py-md-3 d-flex align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
            >
              <ArrowLeft size={16} />
              <span className="d-none d-sm-inline">Voltar para Vitrine</span>
            </button>

            <div className="d-flex align-items-center gap-2">
              <span className="framer-script text-framer fs-3 lh-1">Framer</span>
              <span className="badge rounded-pill bg-framer-surface text-framer border border-framer-subtle px-2.5 py-1 d-inline-flex align-items-center gap-1">
                <KeyRound size={13} />
                <span className="d-none d-md-inline">Administração</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={loadModerators}
            disabled={isLoading}
            className="btn btn-sm btn-framer-outline rounded-pill px-3 fw-semibold d-inline-flex align-items-center gap-1"
            title="Atualizar lista de moderadores"
          >
            <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
            <span className="d-none d-md-inline">Atualizar</span>
          </button>
        </div>
      </header>

      <section className="framer-hero py-4">
        <div className="container">
          <span className="badge rounded-pill bg-white text-framer border border-framer-subtle px-3 py-2 mb-2 d-inline-flex align-items-center gap-1">
            <ShieldCheck size={14} />
            Equipe de moderação
          </span>
          <h1 className="h2 framer-serif fw-bold mb-1">Contas de moderador</h1>
          <p className="small text-secondary mb-0" style={{ maxWidth: '640px' }}>
            Crie contas para a equipe que revisa autoria e denúncias. Toda conta de
            moderador usa o e-mail da empresa (@{emailDomain}) e não pode trocar de
            perfil.
          </p>
        </div>
      </section>

      <main className="container py-4 flex-grow-1">
        <div className="row g-4">
          <div className="col-lg-5">
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-framer-subtle rounded-4 p-4 shadow-sm"
              noValidate
            >
              <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2">
                <UserPlus size={18} className="text-framer" />
                Novo moderador
              </h2>

              <div className="mb-3">
                <label htmlFor="moderator-name" className="form-label small fw-semibold">
                  Nome
                </label>
                <input
                  id="moderator-name"
                  type="text"
                  className="form-control"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                  minLength={2}
                  autoComplete="off"
                />
              </div>

              <div className="mb-3">
                <label htmlFor="moderator-username" className="form-label small fw-semibold">
                  E-mail da empresa
                </label>
                <div className="input-group">
                  <input
                    id="moderator-username"
                    type="text"
                    className="form-control"
                    value={form.username}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, username: e.target.value }))
                    }
                    placeholder="nome.sobrenome"
                    required
                    autoComplete="off"
                    aria-describedby="moderator-username-domain"
                  />
                  <span className="input-group-text" id="moderator-username-domain">
                    @{emailDomain}
                  </span>
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="moderator-password" className="form-label small fw-semibold">
                  Senha inicial
                </label>
                <input
                  id="moderator-password"
                  type="password"
                  className="form-control"
                  value={form.password}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
                <div className="form-text">
                  Mínimo de 6 caracteres. Repasse ao moderador por um canal seguro.
                </div>
              </div>

              {formError && (
                <div className="alert alert-danger small py-2" role="alert">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn btn-framer rounded-pill px-4 fw-semibold w-100"
              >
                {isSubmitting ? 'Criando conta...' : 'Criar conta de moderador'}
              </button>
            </form>
          </div>

          <div className="col-lg-7">
            <div className="bg-white border border-framer-subtle rounded-4 p-4 shadow-sm">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2">
                  <Users size={18} className="text-framer" />
                  Moderadores
                </h2>
                <span className="small text-secondary">
                  {activeCount} ativo{activeCount === 1 ? '' : 's'} de {moderators.length}
                </span>
              </div>

              {loadError ? (
                <div className="alert alert-danger small py-2 mb-0" role="alert">
                  {loadError}
                </div>
              ) : isLoading && moderators.length === 0 ? (
                <p className="small text-secondary mb-0">Carregando moderadores...</p>
              ) : moderators.length === 0 ? (
                <p className="small text-secondary mb-0">
                  Nenhum moderador cadastrado ainda. Crie a primeira conta ao lado.
                </p>
              ) : (
                <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                  {moderators.map((moderator) => (
                    <li
                      key={moderator.id}
                      className="border border-framer-subtle rounded-3 p-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
                    >
                      <div className="text-break">
                        <div className="fw-semibold d-flex align-items-center gap-2">
                          {moderator.name}
                          <span
                            className={`badge rounded-pill ${
                              moderator.isActive
                                ? 'bg-success-subtle text-success-emphasis'
                                : 'bg-secondary-subtle text-secondary-emphasis'
                            }`}
                          >
                            {moderator.isActive ? 'Ativo' : 'Desativado'}
                          </span>
                        </div>
                        <div className="small text-secondary">{moderator.email}</div>
                        <div className="small text-secondary">
                          Desde {formatCreatedAt(moderator.createdAt)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(moderator)}
                        disabled={updatingId === moderator.id}
                        className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                          moderator.isActive ? 'btn-outline-danger' : 'btn-framer-outline'
                        }`}
                      >
                        {moderator.isActive ? 'Desativar' : 'Reativar'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminPage;
