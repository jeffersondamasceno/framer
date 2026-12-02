import type { Artwork, CartItem } from '../types/artwork';

const CART_STORAGE_PREFIX = 'framer_cart_';

export function getCartStorageKey(userId: string): string {
  return `${CART_STORAGE_PREFIX}${userId}`;
}

function isValidCartItem(item: unknown): item is CartItem {
  if (!item || typeof item !== 'object') {
    return false;
  }

  const candidate = item as Partial<CartItem>;
  const artwork = candidate.artwork as Partial<Artwork> | undefined;

  return Boolean(
    artwork &&
      typeof artwork === 'object' &&
      typeof artwork.id === 'string' &&
      artwork.id.length > 0 &&
      typeof artwork.title === 'string' &&
      typeof artwork.price === 'number' &&
      Number.isFinite(artwork.price) &&
      typeof candidate.quantity === 'number' &&
      Number.isInteger(candidate.quantity) &&
      candidate.quantity > 0
  );
}

export function loadUserCart(userId: string): CartItem[] {
  if (!userId) {
    return [];
  }

  try {
    const raw = localStorage.getItem(getCartStorageKey(userId));
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is CartItem =>
        isValidCartItem(item) && item.artwork.artistId !== userId
    );
  } catch {
    return [];
  }
}

export function saveUserCart(userId: string, items: CartItem[]): void {
  if (!userId) {
    return;
  }

  try {
    const key = getCartStorageKey(userId);
    if (items.length === 0) {
      localStorage.removeItem(key);
      return;
    }

    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignora erros de armazenamento
  }
}

export function addItemToCart(items: CartItem[], artwork: Artwork): CartItem[] {
  const existing = items.find((item) => item.artwork.id === artwork.id);
  if (existing) {
    return items.map((item) =>
      item.artwork.id === artwork.id
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );
  }

  return [...items, { artwork, quantity: 1 }];
}

export function removeItemFromCart(
  items: CartItem[],
  artworkId: string
): CartItem[] {
  return items.filter((item) => item.artwork.id !== artworkId);
}
