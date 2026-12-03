export const CARD_IMAGE_BUCKET = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET || 'business-card-images';

/** Accept the original Supabase public URLs as well as new private object keys. */
export function getCardImageKey(value: string | null): string | null {
  if (!value) return null;
  let key = value;
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const prefix = `/storage/v1/object/public/${CARD_IMAGE_BUCKET}/`;
      if (url.origin !== new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin || !url.pathname.startsWith(prefix)) return null;
      key = decodeURIComponent(url.pathname.slice(prefix.length));
    } catch {
      return null;
    }
  }
  if (!key || key.length > 1024 || key.includes('\\') || /[\u0000-\u001f\u007f]/u.test(key)) return null;
  return key.split('/').every((part) => part && part !== '.' && part !== '..') ? key : null;
}

export function getCardImageSrc(value: string | null): string | null {
  const key = getCardImageKey(value);
  return key ? `/api/card-image?key=${encodeURIComponent(key)}` : null;
}
