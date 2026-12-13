export type HeroImagePresetId = 'preset:studio' | 'preset:van' | 'preset:brake';

export interface HeroImagePresetMeta {
  id: HeroImagePresetId;
  label: string;
  caption: string;
  defaultAlt: string;
}

export const DEFAULT_HERO_IMAGE_ALT =
  'Matte black commuter electric scooter inside a minimalist dark concrete studio overlooking rainy Seattle twilight';

export const HERO_IMAGE_PRESETS: readonly HeroImagePresetMeta[] = [
  {
    id: 'preset:studio',
    label: 'Seattle Studio Scooter',
    caption: 'Default dark studio backdrop',
    defaultAlt: DEFAULT_HERO_IMAGE_ALT,
  },
  {
    id: 'preset:van',
    label: 'Mobile Workshop Van',
    caption: 'On-site mobile repair rig',
    defaultAlt: 'Rain City Scooter mobile electric scooter repair workshop van in Seattle',
  },
  {
    id: 'preset:brake',
    label: 'Hub Motor & Brake',
    caption: 'Close-up disc brake & wheel',
    defaultAlt: 'Electric scooter hub motor wheel, slotted hydraulic brake rotor, and tubeless tire',
  },
] as const;

const VALID_PRESET_IDS = new Set<string>(HERO_IMAGE_PRESETS.map((p) => p.id));
const SAFE_SERVER_ASSET_PATH_REGEX =
  /^\/(?:uploads|assets|src\/assets\/images)(?:\/[a-zA-Z0-9._-]+){1,4}\.(?:jpg|jpeg|png|webp|gif|avif)$/i;

export const MAX_HERO_IMAGE_URL_LEN = 500;
export const MAX_HERO_IMAGE_ALT_LEN = 200;
export const MAX_HERO_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function isHeroImagePresetId(value: string): value is HeroImagePresetId {
  return VALID_PRESET_IDS.has(value);
}

/**
 * Validates and normalizes a landing-page hero image value before storing or rendering.
 * Allows:
 * - '' (default Seattle Studio Scooter photo)
 * - Built-in preset IDs ('preset:studio', 'preset:van', 'preset:brake')
 * - Server-uploaded safe paths ('/uploads/hero-....jpg|png|webp')
 * - Absolute http:// or https:// image URLs (<= 500 chars)
 * Rejects javascript:, data:, vbscript:, file:, path traversal, or oversized strings.
 */
export function sanitizeHeroImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_HERO_IMAGE_URL_LEN) {
    return '';
  }

  if (isHeroImagePresetId(trimmed)) {
    return trimmed;
  }

  if (
    !trimmed.includes('..') &&
    !trimmed.includes('/.') &&
    SAFE_SERVER_ASSET_PATH_REGEX.test(trimmed)
  ) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href.slice(0, MAX_HERO_IMAGE_URL_LEN);
      }
    } catch {
      return '';
    }
  }

  return '';
}

export function validateHeroImageUrlInput(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true };
  if (trimmed.length > MAX_HERO_IMAGE_URL_LEN) {
    return {
      valid: false,
      error: `Image URL must be ${MAX_HERO_IMAGE_URL_LEN} characters or fewer.`,
    };
  }
  const sanitized = sanitizeHeroImageUrl(trimmed);
  if (!sanitized) {
    return {
      valid: false,
      error: 'Enter a valid https:// image link, upload a JPG/PNG/WebP photo, or choose a preset.',
    };
  }
  return { valid: true };
}

/**
 * Inspects binary file headers (magic bytes) to verify genuine JPEG, PNG, or WebP images.
 * Blocks disguised HTML, SVG, script, or arbitrary files even if renamed.
 */
export function detectImageMagicType(
  bytes: Uint8Array,
): { mime: 'image/jpeg' | 'image/png' | 'image/webp'; ext: 'jpg' | 'png' | 'webp' } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

export function validateClientImageFile(file: {
  type: string;
  size: number;
}): { valid: boolean; error?: string } {
  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowedMimes.has(file.type.toLowerCase())) {
    return {
      valid: false,
      error: 'Please choose a JPG, PNG, or WebP image file.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'Selected image file is empty.' };
  }
  if (file.size > MAX_HERO_UPLOAD_BYTES) {
    return {
      valid: false,
      error: 'Image file must be 5 MB or smaller.',
    };
  }
  return { valid: true };
}
