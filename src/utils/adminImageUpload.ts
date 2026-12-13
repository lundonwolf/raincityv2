import { auth } from '../lib/firebase';
import { MAX_HERO_UPLOAD_BYTES } from './heroImage';

const DIRECT_UPLOAD_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_CLIENT_SOURCE_BYTES = 25 * 1024 * 1024; // 25 MB before client-side downscale
const AUTO_OPTIMIZE_THRESHOLD_BYTES = 1_200_000;

// Each chunk is ~90 KB binary (~120 KB JSON) so even strict 256 KB / 512 KB / 1 MB reverse proxies never return 413.
export const DEFAULT_UPLOAD_CHUNK_BYTES = 90 * 1024;
export const FALLBACK_UPLOAD_CHUNK_BYTES = 32 * 1024;

export interface CompressionStep {
  maxDimension: number;
  quality: number;
}

export const COMPRESSION_STEPS: readonly CompressionStep[] = [
  { maxDimension: 1920, quality: 0.86 },
  { maxDimension: 1600, quality: 0.8 },
  { maxDimension: 1400, quality: 0.74 },
  { maxDimension: 1200, quality: 0.66 },
];

export function isSupportedImageFile(file: { type?: string; name?: string }): boolean {
  const mime = (file.type || '').toLowerCase().trim();
  if (mime.startsWith('image/')) {
    return mime !== 'image/svg+xml';
  }
  const name = (file.name || '').toLowerCase();
  return /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(name);
}

export function bytesToBase64(bytes: Uint8Array): string {
  const sliceSize = 0x4000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += sliceSize) {
    const slice = bytes.subarray(i, i + sliceSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function splitBytesIntoChunks(
  bytes: Uint8Array,
  chunkSizeBytes = DEFAULT_UPLOAD_CHUNK_BYTES,
): Uint8Array[] {
  const safeChunkSize = Math.max(8 * 1024, Math.floor(chunkSizeBytes));
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < bytes.length; offset += safeChunkSize) {
    chunks.push(bytes.subarray(offset, Math.min(bytes.length, offset + safeChunkSize)));
  }
  return chunks;
}

export function createUploadSessionId(): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `img_${Date.now().toString(36)}_${rand}`;
}

export function parseUploadApiError(
  status: number,
  bodyText: string,
  sentBytes?: number,
): string {
  const sizeTag = sentBytes ? `${Math.max(1, Math.round(sentBytes / 1024))} KB` : '';
  if (bodyText) {
    try {
      const parsed = JSON.parse(bodyText) as { error?: unknown; message?: unknown; code?: unknown };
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
    return `Admin upload was rejected (HTTP ${status}). Please sign out and sign back in with your admin Google account.`;
  }
  if (status === 413) {
    return sizeTag
      ? `Upload chunk (${sizeTag}) was rejected by the hosting proxy (HTTP 413).`
      : 'Upload chunk was rejected by the hosting proxy (HTTP 413).';
  }
  if (status === 404) {
    return 'Upload server route (/api/admin/upload-hero-image) was not found on this host.';
  }
  return `Upload failed (HTTP ${status}${sizeTag ? `, ${sizeTag}` : ''}). Please try again.`;
}

async function compressImageFileInBrowser(
  file: File,
  targetMaxBytes: number,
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

    let smallest: { bytes: Uint8Array; mimeType: string } | null = null;

    for (const step of COMPRESSION_STEPS) {
      const scale = Math.min(1, step.maxDimension / Math.max(srcW, srcH));
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((result) => resolve(result), 'image/jpeg', step.quality),
      );
      if (!blob || blob.size <= 0) continue;

      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (!smallest || bytes.length < smallest.bytes.length) {
        smallest = { bytes, mimeType: 'image/jpeg' };
      }
      if (bytes.length <= targetMaxBytes) {
        return { bytes, mimeType: 'image/jpeg' };
      }
    }

    if (smallest && smallest.bytes.length <= MAX_HERO_UPLOAD_BYTES) {
      return smallest;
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

interface UploadApiResponse {
  ok?: boolean;
  partial?: boolean;
  url?: string;
  mimeType?: string;
  bytes?: number;
  error?: string;
}

async function sendChunkedUpload(
  idToken: string,
  bytes: Uint8Array,
  mimeType: string,
  chunkSizeBytes: number,
): Promise<
  | { ok: true; result: UploadedAdminImageResult }
  | { ok: false; status: number; bodyText: string; chunkBytes: number }
> {
  const chunks = splitBytesIntoChunks(bytes, chunkSizeBytes);
  const uploadId = createUploadSessionId();

  for (let i = 0; i < chunks.length; i += 1) {
    const chunk = chunks[i];
    const body = JSON.stringify({
      idToken,
      uploadId,
      chunkIndex: i,
      totalChunks: chunks.length,
      chunkBase64: bytesToBase64(chunk),
      mimeType,
    });

    const response = await fetch('/api/admin/upload-hero-image', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Firebase-Id-Token': idToken,
      },
      body,
    });

    const bodyText = await response.text();
    let parsed: UploadApiResponse = {};
    try {
      parsed = bodyText ? (JSON.parse(bodyText) as UploadApiResponse) : {};
    } catch {
      parsed = {};
    }

    if (!response.ok || !parsed.ok) {
      return {
        ok: false,
        status: response.status,
        bodyText,
        chunkBytes: body.length,
      };
    }

    if (i === chunks.length - 1) {
      if (!parsed.url) {
        return {
          ok: false,
          status: response.status,
          bodyText,
          chunkBytes: body.length,
        };
      }
      return {
        ok: true,
        result: {
          url: parsed.url,
          mimeType: parsed.mimeType || mimeType,
          bytes: parsed.bytes ?? bytes.length,
        },
      };
    }
  }

  return {
    ok: false,
    status: 400,
    bodyText: '',
    chunkBytes: 0,
  };
}

/**
 * Validates, auto-optimizes very large or non-JPEG/PNG/WebP photos in-browser,
 * and uploads to `/api/admin/upload-hero-image` in small (~90 KB) proxy-safe chunks
 * (automatically falling back to 32 KB chunks if a strict proxy ever returns HTTP 413).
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
    !DIRECT_UPLOAD_MIMES.has(normalizedMime) || file.size > AUTO_OPTIMIZE_THRESHOLD_BYTES;

  if (needsConversionOrShrink) {
    const compressed = await compressImageFileInBrowser(file, AUTO_OPTIMIZE_THRESHOLD_BYTES);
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
    throw new Error('Photo must be 5 MB or smaller after optimization.');
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Admin session expired. Please sign in again to upload photos.');
  }
  const idToken = await currentUser.getIdToken(true);
  if (!idToken) {
    throw new Error('Could not obtain a verified admin session token. Please sign in again.');
  }

  let attempt = await sendChunkedUpload(idToken, bytes, mimeType, DEFAULT_UPLOAD_CHUNK_BYTES);

  // If a proxy still rejects ~120 KB chunks with 413, retry automatically with tiny 32 KB chunks (~44 KB JSON).
  if (!attempt.ok && attempt.status === 413) {
    attempt = await sendChunkedUpload(idToken, bytes, mimeType, FALLBACK_UPLOAD_CHUNK_BYTES);
  }

  if (!attempt.ok) {
    throw new Error(parseUploadApiError(attempt.status, attempt.bodyText, attempt.chunkBytes));
  }

  return attempt.result;
}
