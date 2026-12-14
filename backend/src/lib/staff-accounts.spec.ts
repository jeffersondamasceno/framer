import {
  buildCompanyEmail,
  canSwitchOwnRole,
  isCompanyEmail,
} from './staff-accounts';

describe('staff-accounts', () => {
  const originalDomain = process.env.COMPANY_EMAIL_DOMAIN;

  afterEach(() => {
    if (originalDomain === undefined) delete process.env.COMPANY_EMAIL_DOMAIN;
    else process.env.COMPANY_EMAIL_DOMAIN = originalDomain;
  });

  beforeEach(() => {
    delete process.env.COMPANY_EMAIL_DOMAIN;
  });

  describe('isCompanyEmail', () => {
    it('reconhece o domínio da empresa sem diferenciar maiúsculas', () => {
      expect(isCompanyEmail('Ana@Framer.com')).toBe(true);
    });

    it('recusa domínio que apenas começa com o da empresa', () => {
      expect(isCompanyEmail('ana@framer.com.br')).toBe(false);
    });

    it('recusa domínio que apenas termina com o da empresa', () => {
      expect(isCompanyEmail('ana@notframer.com')).toBe(false);
    });

    it('ignora espaços nas pontas', () => {
      expect(isCompanyEmail('  ana@framer.com ')).toBe(true);
    });
  });

  describe('buildCompanyEmail', () => {
    it('monta o e-mail em minúsculas com o domínio padrão', () => {
      expect(buildCompanyEmail('Ana.Silva')).toBe('ana.silva@framer.com');
    });

    it('recusa usuário com @', () => {
      expect(() => buildCompanyEmail('ana@x')).toThrow();
    });

    it('recusa usuário vazio', () => {
      expect(() => buildCompanyEmail('')).toThrow();
    });

    it('recusa usuário com espaços internos', () => {
      expect(() => buildCompanyEmail('ana silva')).toThrow();
    });

    it('usa o domínio configurado em COMPANY_EMAIL_DOMAIN', () => {
      process.env.COMPANY_EMAIL_DOMAIN = 'empresa.com';
      expect(buildCompanyEmail('a')).toBe('a@empresa.com');
    });
  });

  describe('canSwitchOwnRole', () => {
    it('permite comprador virar artista', () => {
      expect(canSwitchOwnRole('comprador', 'artista')).toBe(true);
    });

    it('permite artista virar comprador', () => {
      expect(canSwitchOwnRole('artista', 'comprador')).toBe(true);
    });

    it('impede comprador de virar moderador', () => {
      expect(canSwitchOwnRole('comprador', 'moderador')).toBe(false);
    });

    it('impede comprador de virar administrador', () => {
      expect(canSwitchOwnRole('comprador', 'administrador')).toBe(false);
    });

    it('impede moderador de trocar o próprio papel', () => {
      expect(canSwitchOwnRole('moderador', 'comprador')).toBe(false);
    });

    it('impede administrador de trocar o próprio papel', () => {
      expect(canSwitchOwnRole('administrador', 'artista')).toBe(false);
    });
  });
});
