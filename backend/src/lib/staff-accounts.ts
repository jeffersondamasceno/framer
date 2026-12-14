const DEFAULT_COMPANY_EMAIL_DOMAIN = 'framer.com';
const EMAIL_USERNAME_PATTERN = /^[a-z0-9._-]+$/i;

export const SELF_ASSIGNABLE_ROLES = ['comprador', 'artista'] as const;

export type SelfAssignableRole = (typeof SELF_ASSIGNABLE_ROLES)[number];

export function getCompanyEmailDomain(): string {
  const configured = process.env.COMPANY_EMAIL_DOMAIN?.trim().toLowerCase();
  return configured || DEFAULT_COMPANY_EMAIL_DOMAIN;
}

export function isCompanyEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@').pop();
  return domain === getCompanyEmailDomain();
}

export function buildCompanyEmail(username: string): string {
  const normalized = username.trim().toLowerCase();
  if (!EMAIL_USERNAME_PATTERN.test(normalized)) {
    throw new Error(
      'O usuário do e-mail deve conter apenas letras, números, ponto, hífen ou sublinhado.'
    );
  }
  return `${normalized}@${getCompanyEmailDomain()}`;
}

function isSelfAssignable(role: string): role is SelfAssignableRole {
  return (SELF_ASSIGNABLE_ROLES as readonly string[]).includes(role);
}

export function canSwitchOwnRole(currentRole: string, targetRole: string): boolean {
  return isSelfAssignable(currentRole) && isSelfAssignable(targetRole);
}
