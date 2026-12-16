/**
 * Safe image validation & client-side compression helper for question illustrations.
 * Strictly allows only raster image data URLs (PNG, JPEG, WebP, GIF) — blocks SVG/HTML/JS schemes.
 */

const SAFE_IMAGE_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
export const MAX_IMAGE_DATA_URL_BYTES = 1_800_000; // ~1.8MB base64 limit

export function isSafeImageDataUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_IMAGE_DATA_URL_BYTES) return false;
  return SAFE_IMAGE_DATA_URL_REGEX.test(trimmed);
}

export function sanitizeImageCaption(caption: unknown): string | undefined {
  if (typeof caption !== 'string') return undefined;
  const clean = caption.trim().slice(0, 180);
  return clean.length > 0 ? clean : undefined;
}

const ALLOWED_FILE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);

export async function readAndCompressQuestionImage(
  file: File,
  maxDimension = 960
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!ALLOWED_FILE_MIMES.has(file.type.toLowerCase())) {
    return {
      ok: false,
      error: 'Format gambar harus PNG, JPG/JPEG, WebP, atau GIF.',
    };
  }
  if (file.size > 8 * 1024 * 1024) {
    return {
      ok: false,
      error: 'Ukuran file gambar maksimal 8 MB.',
    };
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  }).catch(() => '');

  if (!isSafeImageDataUrl(rawDataUrl)) {
    return { ok: false, error: 'File gambar tidak valid atau terlalu besar.' };
  }

  // Keep small PNG/GIF as-is if already compact
  if (rawDataUrl.length < 320_000) {
    return { ok: true, dataUrl: rawDataUrl };
  }

  // Resize large photos via offscreen canvas for crisp A4 print + fast sync
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat pratinjau gambar.'));
      el.src = rawDataUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { ok: true, dataUrl: rawDataUrl };

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const compressed = canvas.toDataURL('image/jpeg', 0.84);
    if (isSafeImageDataUrl(compressed)) {
      return { ok: true, dataUrl: compressed };
    }
    return { ok: true, dataUrl: rawDataUrl };
  } catch {
    return { ok: true, dataUrl: rawDataUrl };
  }
}
