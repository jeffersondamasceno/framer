export const PRICE_SLIDER_MIN = 100;
export const PRICE_SLIDER_MAX = 1500;
export const PRICE_SLIDER_STEP = 50;

export function sanitizePriceInput(raw: string): string {
  return raw.replace(/[^\d.,]/g, '');
}

export function parsePriceInput(raw: string): number | null {
  const text = raw.trim();
  if (!text) return null;

  let normalized = text;
  if (normalized.includes(',')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    normalized = normalized.replace(/\./g, '');
  }

  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function formatPriceLabel(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;
}
