const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a clean, URL-safe, Firestore-valid unique Product ID (matches ^[a-zA-Z0-9_-]{1,128}$).
 */
export function generateUniqueProductId(existingIds: string[] = []): string {
  const existingSet = new Set(existingIds);
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += ID_CHARS[Math.floor(Math.random() * ID_CHARS.length)];
    }
    const candidate = `EXP-${suffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `EXP-${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Builds the canonical shareable URL for any product (existing or newly created).
 * Uses root query parameter (?product=...) so Vite relative assets (`base: './'`) always resolve cleanly.
 */
export function getProductShareUrl(productId: string): string {
  const encodedId = encodeURIComponent(productId.trim());
  if (typeof window === 'undefined') {
    return `/?product=${encodedId}`;
  }
  const cleanPath = window.location.pathname.replace(/\/product\/[^/?#]+.*$/i, '/');
  return `${window.location.origin}${cleanPath}?product=${encodedId}`;
}

/**
 * Extracts a shared product ID from URL query (?product=), hash (#product=), or /product/<id>.
 */
export function extractSharedProductIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('product')?.trim();
    if (fromQuery) return fromQuery;

    if (window.location.hash) {
      const hashStr = window.location.hash.replace(/^#\/?/, '');
      if (hashStr.startsWith('product=')) {
        const val = decodeURIComponent(hashStr.slice('product='.length)).trim();
        if (val) return val;
      }
      const hashParams = new URLSearchParams(hashStr);
      const fromHash = hashParams.get('product')?.trim();
      if (fromHash) return fromHash;
    }

    const pathMatch = window.location.pathname.match(/\/product\/([^/?#]+)/i);
    if (pathMatch?.[1]) {
      return decodeURIComponent(pathMatch[1]).trim();
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Copies text to clipboard with fallback for restricted/non-HTTPS contexts.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }

  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
