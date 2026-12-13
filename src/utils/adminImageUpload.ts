import { auth } from '../lib/firebase';
import { MAX_HERO_UPLOAD_BYTES } from './heroImage';

const DIRECT_UPLOAD_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const AUTO_COMPRESS_THRESHOLD_BYTES = 1_500_000;
const MAX_UPLOAD_DIMENSION_PX = 1920;
const MAX_CLIENT_SOURCE_BYTES = 25 * 1024 * 1024; // 25 MB before client-side downscale

export function isSupportedImageFile(file: { type?: string; name?: string }): boolean {
  const mime = (file.type || '').toLowerCase().trim();
  if (mime.startsWith('image/')) {
    return mime !== 'image/svg+xml';
  }
  const name = (file.name || '').toLowerCase();
  return /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(name);
}

export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function buildImageUploadPayload(input: {
  idToken: string;
  bytes: Uint8Array;
  mimeType: string;
}): { idToken: string; imageBase64: string; mimeType: string } {
  return {
    idToken: input.idToken,
    imageBase64: bytesToBase64(input.bytes),
    mimeType: input.mimeType || 'image/jpeg',
  };
}

export function parseUploadApiError(
  status: number,
  bodyText: string,
): string {
  if (bodyText) {
    try {
      const parsed = JSON.parse(bodyText) as { error?: unknown; message?: unknown };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        return parsed.error.trim();
      }
      if (typeof parsed.message === 'string' && parsed.message.trim()) {
        return parsed.message.trim();
      }
    } catch {
      // Fall through to status-based message
    }
  }
  if (status === 401 || status === 403) {
    return `Admin upload was rejected (${status}). Please sign out and sign back in with your admin Google account.`;
  }
  if (status === 413) {
    return 'Photo is too large for the server limit (max 5 MB). Try a smaller photo.';
  }
  if (status === 404) {
    return 'Upload server route (/api/admin/upload-hero-image) was not found on this host.';
  }
  return `Upload failed (HTTP ${status}). Please try again.`;
}

async function compressImageFileInBrowser(
  file: File,
): Promise<{ bytes: Uint8Array; mimeType: string } | null> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return null;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode this image file.'));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return null;

    const scale = Math.min(1, MAX_UPLOAD_DIMENSION_PX / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Try JPEG at decreasing qualities until comfortably under MAX_HERO_UPLOAD_BYTES
    for (const quality of [0.86, 0.74, 0.62]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/jpeg', quality),
      );
      if (blob && blob.size > 0 && blob.size <= MAX_HERO_UPLOAD_BYTES) {
        const buffer = await blob.arrayBuffer();
        return { bytes: new Uint8Array(buffer), mimeType: 'image/jpeg' };
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface UploadedAdminImageResult {
  url: string;
  mimeType: string;
  bytes: number;
}

/**
 * Validates, auto-optimizes oversized or non-JPEG/PNG/WebP photos in-browser,
 * and uploads to `/api/admin/upload-hero-image` as a proxy-safe JSON POST request
 * carrying the verified Firebase ID token in both the JSON body and header.
 */
export async function uploadAdminImageFile(file: File): Promise<UploadedAdminImageResult> {
  if (!isSupportedImageFile(file)) {
    throw new Error('Please choose a JPG, PNG, or WebP photo.');
  }
  if (file.size <= 0) {
    throw new Error('Selected image file is empty.');
  }
  if (file.size > MAX_CLIENT_SOURCE_BYTES) {
    throw new Error('Selected photo is larger than 25 MB. Please choose a smaller file.');
  }

  const normalizedMime = file.type.toLowerCase() === 'image/jpg'
    ? 'image/jpeg'
    : file.type.toLowerCase();

  let bytes: Uint8Array;
  let mimeType = normalizedMime || 'image/jpeg';

  const needsConversionOrShrink =
    !DIRECT_UPLOAD_MIMES.has(normalizedMime) || file.size > AUTO_COMPRESS_THRESHOLD_BYTES;

  if (needsConversionOrShrink) {
    const compressed = await compressImageFileInBrowser(file);
    if (compressed) {
      bytes = compressed.bytes;
      mimeType = compressed.mimeType;
    } else {
      if (file.size > MAX_HERO_UPLOAD_BYTES) {
        throw new Error(
          'Photo is larger than 5 MB and could not be auto-resized in this browser. Please export as JPG or PNG under 5 MB.',
        );
      }
      if (!DIRECT_UPLOAD_MIMES.has(normalizedMime)) {
        throw new Error(
          'This photo format (such as HEIC) could not be converted automatically. Please save as JPG, PNG, or WebP and upload again.',
        );
      }
      bytes = new Uint8Array(await file.arrayBuffer());
    }
  } else {
    bytes = new Uint8Array(await file.arrayBuffer());
  }

  if (bytes.length === 0) {
    throw new Error('Could not read the selected image file. Please try again.');
  }
  if (bytes.length > MAX_HERO_UPLOAD_BYTES) {
    throw new Error('Photo must be 5 MB or smaller after compression.');
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Admin session expired. Please sign in again to upload photos.');
  }
  const idToken = await currentUser.getIdToken(true);
  if (!idToken) {
    throw new Error('Could not obtain a verified admin session token. Please sign in again.');
  }

  const payload = buildImageUploadPayload({ idToken, bytes, mimeType });
  const response = await fetch('/api/admin/upload-hero-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Firebase-Id-Token': idToken,
    },
    body: JSON.stringify(payload),
  });

  const bodyText = await response.text();
  let parsed: { ok?: boolean; url?: string; mimeType?: string; bytes?: number; error?: string } = {};
  try {
    parsed = bodyText ? (JSON.parse(bodyText) as typeof parsed) : {};
  } catch {
    parsed = {};
  }

  if (!response.ok || !parsed.ok || !parsed.url) {
    throw new Error(parseUploadApiError(response.status, bodyText));
  }

  return {
    url: parsed.url,
    mimeType: parsed.mimeType || mimeType,
    bytes: parsed.bytes ?? bytes.length,
  };
}
