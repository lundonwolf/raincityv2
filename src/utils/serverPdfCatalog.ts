export type ServerPdfFolder = 'assets' | 'pdfs' | 'docs' | 'uploads';

export interface ServerPdfOption {
  url: string;
  name: string;
  folder: ServerPdfFolder;
  folderLabel: string;
  sizeBytes: number;
  updatedAtIso: string;
  savedManually?: boolean;
}

export interface ParsedPdfEmbed {
  url: string;
  embedUrl: string;
  downloadUrl: string;
  title: string;
  height: number;
  provider: 'direct' | 'google-drive';
  sourceLabel: string;
}

export const MAX_BLOG_PDF_URL_LEN = 500;
export const DEFAULT_PDF_EMBED_HEIGHT = 640;
export const MIN_PDF_EMBED_HEIGHT = 320;
export const MAX_PDF_EMBED_HEIGHT = 1200;

const SAFE_SERVER_PDF_PATH_REGEX =
  /^\/(?:assets|uploads|pdfs|docs)(?:\/[a-zA-Z0-9._-]+){1,4}\.pdf$/i;
const PDF_EXTENSION_REGEX = /\.pdf$/i;
const GOOGLE_DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{10,80}$/;
const STORAGE_KEY = 'rcs_saved_server_pdfs_v1';
const MAX_SAVED_PDFS = 60;

export const PDF_FOLDER_PREFIX_MAP: Record<ServerPdfFolder, { prefix: string; label: string }> = {
  assets: { prefix: '/assets/', label: '/assets' },
  pdfs: { prefix: '/pdfs/', label: '/pdfs' },
  docs: { prefix: '/docs/', label: '/docs' },
  uploads: { prefix: '/uploads/', label: '/uploads' },
};

const FOLDER_SORT_ORDER: Record<ServerPdfFolder, number> = {
  assets: 0,
  pdfs: 1,
  docs: 2,
  uploads: 3,
};

/**
 * Validates and normalizes a PDF URL for blog embedding or manual attachment.
 * Allows:
 * - Safe server-relative PDF paths (`/assets/...pdf`, `/uploads/...pdf`, `/pdfs/...pdf`, `/docs/...pdf`)
 * - Valid `https://` or `http://` URLs (<= 500 chars)
 * Blocks `javascript:`, `data:`, `vbscript:`, `file:`, `blob:`, protocol-relative `//`, and `..` traversal.
 */
export function sanitizeBlogPdfUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_BLOG_PDF_URL_LEN) {
    return '';
  }

  if (
    !trimmed.includes('..') &&
    !trimmed.includes('/.') &&
    !trimmed.includes('\\') &&
    SAFE_SERVER_PDF_PATH_REGEX.test(trimmed)
  ) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href.slice(0, MAX_BLOG_PDF_URL_LEN);
      }
    } catch {
      return '';
    }
  }

  return '';
}

function extractGoogleDriveFileId(parsed: URL): string | null {
  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'drive.google.com') return null;

  const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,80})(?:\/|$)/);
  if (fileMatch?.[1] && GOOGLE_DRIVE_FILE_ID_REGEX.test(fileMatch[1])) {
    return fileMatch[1];
  }

  const queryId = parsed.searchParams.get('id') || '';
  if (
    (parsed.pathname === '/open' || parsed.pathname === '/uc') &&
    GOOGLE_DRIVE_FILE_ID_REGEX.test(queryId)
  ) {
    return queryId;
  }

  return null;
}

export function isPdfOrDriveManualUrl(raw: unknown): boolean {
  const safe = sanitizeBlogPdfUrl(raw);
  if (!safe) return false;
  if (SAFE_SERVER_PDF_PATH_REGEX.test(safe)) return true;
  try {
    const parsed = new URL(safe);
    if (extractGoogleDriveFileId(parsed)) return true;
    return PDF_EXTENSION_REGEX.test(parsed.pathname);
  } catch {
    return false;
  }
}

export function formatPdfFilenameAsTitle(urlOrPath: string): string {
  const withoutQuery = urlOrPath.split(/[?#]/)[0] || '';
  const segments = withoutQuery.split('/').filter(Boolean);
  const last = segments[segments.length - 1] || '';
  if (!last) return 'Embedded PDF Document';
  let decoded = last;
  try {
    decoded = decodeURIComponent(last);
  } catch {
    // Keep original segment if malformed percent encoding
  }
  const cleaned = decoded
    .replace(/\.pdf$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Embedded PDF Document';
}

export function clampPdfEmbedHeight(raw?: number | string): number {
  const numeric =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string'
        ? Number.parseInt(raw.trim().replace(/px$/i, ''), 10)
        : Number.NaN;
  if (!Number.isFinite(numeric)) return DEFAULT_PDF_EMBED_HEIGHT;
  return Math.max(MIN_PDF_EMBED_HEIGHT, Math.min(MAX_PDF_EMBED_HEIGHT, Math.round(numeric)));
}

/**
 * Parses a PDF URL + optional title + optional height into a safe embed descriptor.
 * Automatically converts Google Drive share URLs into `/preview` iframe URLs.
 */
export function parseSafePdfEmbed(
  rawUrl: string,
  rawTitle?: string,
  rawHeight?: number | string,
): ParsedPdfEmbed | null {
  const safeUrl = sanitizeBlogPdfUrl(rawUrl);
  if (!safeUrl) return null;

  const height = clampPdfEmbedHeight(rawHeight);
  const customTitle = (rawTitle || '').trim().slice(0, 140);

  if (SAFE_SERVER_PDF_PATH_REGEX.test(safeUrl)) {
    const title = customTitle || formatPdfFilenameAsTitle(safeUrl);
    return {
      url: safeUrl,
      embedUrl: `${safeUrl}#view=FitH`,
      downloadUrl: safeUrl,
      title,
      height,
      provider: 'direct',
      sourceLabel: safeUrl,
    };
  }

  try {
    const parsed = new URL(safeUrl);
    const driveId = extractGoogleDriveFileId(parsed);
    if (driveId) {
      return {
        url: safeUrl,
        embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
        downloadUrl: `https://drive.google.com/uc?export=download&id=${driveId}`,
        title: customTitle || 'Google Drive PDF Document',
        height,
        provider: 'google-drive',
        sourceLabel: 'drive.google.com',
      };
    }

    const host = parsed.hostname.replace(/^www\./, '');
    const title = customTitle || formatPdfFilenameAsTitle(parsed.pathname);
    const embedUrl = parsed.hash ? safeUrl : `${safeUrl}#view=FitH`;
    return {
      url: safeUrl,
      embedUrl,
      downloadUrl: safeUrl,
      title,
      height,
      provider: 'direct',
      sourceLabel: host || safeUrl,
    };
  } catch {
    return null;
  }
}

function isValidServerPdfItem(item: unknown): item is ServerPdfOption {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  if (typeof candidate.url !== 'string' || typeof candidate.name !== 'string') return false;
  const trimmedUrl = candidate.url.trim();
  if (!SAFE_SERVER_PDF_PATH_REGEX.test(trimmedUrl) || sanitizeBlogPdfUrl(trimmedUrl) !== trimmedUrl) {
    return false;
  }
  return (
    candidate.folder === 'assets' ||
    candidate.folder === 'pdfs' ||
    candidate.folder === 'docs' ||
    candidate.folder === 'uploads'
  );
}

/**
 * Parses JSON from `/api/server-pdfs` or `/pdfs-manifest.json`.
 * Returns `null` when the server returns an HTML SPA fallback or invalid JSON.
 */
export function parseServerPdfJsonResponse(
  contentType: string | null | undefined,
  bodyText: string,
): ServerPdfOption[] | null {
  const trimmed = bodyText.trim();
  if (!trimmed) return null;

  const lowerCt = (contentType || '').toLowerCase();
  if (lowerCt.includes('text/html') || trimmed.startsWith('<!') || trimmed.startsWith('<html')) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as { ok?: unknown; pdfs?: unknown };
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pdfs)) {
      return null;
    }
    if ('ok' in parsed && parsed.ok !== true) {
      return null;
    }
    return parsed.pdfs.filter(isValidServerPdfItem).map((item) => ({
      url: item.url.trim(),
      name: item.name.trim(),
      folder: item.folder,
      folderLabel:
        typeof item.folderLabel === 'string' && item.folderLabel.trim()
          ? item.folderLabel.trim()
          : PDF_FOLDER_PREFIX_MAP[item.folder].label,
      sizeBytes:
        typeof item.sizeBytes === 'number' && Number.isFinite(item.sizeBytes) ? item.sizeBytes : 0,
      updatedAtIso: typeof item.updatedAtIso === 'string' ? item.updatedAtIso : '',
    }));
  } catch {
    return null;
  }
}

/**
 * Safely extracts `.pdf` entries from an Nginx/Apache directory index HTML response.
 */
export function parsePdfDirectoryIndexHtml(
  html: string,
  folder: ServerPdfFolder,
): ServerPdfOption[] {
  if (!html || typeof html !== 'string') return [];
  if (/id=["']root["']/i.test(html) || /<script[^>]+type=["']module["']/i.test(html)) {
    return [];
  }

  const { prefix, label } = PDF_FOLDER_PREFIX_MAP[folder];
  const results: ServerPdfOption[] = [];
  const seen = new Set<string>();
  const hrefRegex = /<a\s+[^>]*href=["']([^"'#?]+)["'][^>]*>/gi;

  let match: RegExpExecArray | null = null;
  while ((match = hrefRegex.exec(html)) !== null) {
    const rawHref = match[1].trim();
    if (
      !rawHref ||
      rawHref.startsWith('http://') ||
      rawHref.startsWith('https://') ||
      rawHref.startsWith('//')
    ) {
      continue;
    }

    let decoded = rawHref;
    try {
      decoded = decodeURIComponent(rawHref);
    } catch {
      continue;
    }

    if (decoded.endsWith('/') || decoded.includes('..') || decoded.includes('\\')) {
      continue;
    }

    const cleanedRelative = decoded
      .replace(/^\/+/, '')
      .replace(new RegExp(`^${folder}/`, 'i'), '');

    if (!cleanedRelative || !PDF_EXTENSION_REGEX.test(cleanedRelative)) {
      continue;
    }

    const candidateUrl = `${prefix}${cleanedRelative}`;
    const safeUrl = sanitizeBlogPdfUrl(candidateUrl);
    if (!safeUrl || safeUrl !== candidateUrl || seen.has(safeUrl)) {
      continue;
    }

    seen.add(safeUrl);
    const segments = cleanedRelative.split('/');
    results.push({
      url: safeUrl,
      name: segments[segments.length - 1] || cleanedRelative,
      folder,
      folderLabel: label,
      sizeBytes: 0,
      updatedAtIso: '',
    });
  }

  return results;
}

/**
 * Normalizes a manually typed server PDF filename/path into a validated ServerPdfOption.
 */
export function buildManualServerPdfOption(
  folder: ServerPdfFolder,
  rawInput: string,
): { ok: true; pdf: ServerPdfOption } | { ok: false; error: string } {
  const trimmed = rawInput.trim().replace(/\\/g, '/');
  if (!trimmed) {
    return { ok: false, error: 'Enter a PDF filename (for example: ninebot-g30-manual.pdf).' };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      error:
        'Enter just the filename inside your server folder (or paste full https:// links into the PDF URL box below).',
    };
  }
  if (trimmed.includes('..') || trimmed.includes('/.') || trimmed.startsWith('.')) {
    return { ok: false, error: 'Invalid filename path. Remove any ".." or hidden dot segments.' };
  }

  let resolvedFolder: ServerPdfFolder = folder;
  let relativePath = trimmed;

  const prefixMappings: Array<[string, ServerPdfFolder]> = [
    ['/public/assets/', 'assets'],
    ['public/assets/', 'assets'],
    ['/dist/assets/', 'assets'],
    ['dist/assets/', 'assets'],
    ['/assets/', 'assets'],
    ['assets/', 'assets'],
    ['/public/pdfs/', 'pdfs'],
    ['public/pdfs/', 'pdfs'],
    ['/dist/pdfs/', 'pdfs'],
    ['dist/pdfs/', 'pdfs'],
    ['/pdfs/', 'pdfs'],
    ['pdfs/', 'pdfs'],
    ['/public/docs/', 'docs'],
    ['public/docs/', 'docs'],
    ['/dist/docs/', 'docs'],
    ['dist/docs/', 'docs'],
    ['/docs/', 'docs'],
    ['docs/', 'docs'],
    ['/uploads/', 'uploads'],
    ['uploads/', 'uploads'],
  ];

  let matchedPrefix = false;
  for (const [pref, targetFolder] of prefixMappings) {
    if (trimmed.startsWith(pref)) {
      resolvedFolder = targetFolder;
      relativePath = trimmed.slice(pref.length);
      matchedPrefix = true;
      break;
    }
  }
  if (!matchedPrefix) {
    relativePath = trimmed.replace(/^\/+/, '');
  }

  if (!PDF_EXTENSION_REGEX.test(relativePath)) {
    return {
      ok: false,
      error: 'Filename must end in .pdf (for example: wiring-diagram.pdf).',
    };
  }

  const { prefix, label } = PDF_FOLDER_PREFIX_MAP[resolvedFolder];
  const candidateUrl = `${prefix}${relativePath}`;
  const safeUrl = sanitizeBlogPdfUrl(candidateUrl);
  if (!safeUrl || safeUrl !== candidateUrl) {
    return {
      ok: false,
      error:
        'Use letters, numbers, dashes, underscores, or dots in PDF filenames (no spaces or special characters).',
    };
  }

  const segments = relativePath.split('/');
  return {
    ok: true,
    pdf: {
      url: safeUrl,
      name: segments[segments.length - 1] || relativePath,
      folder: resolvedFolder,
      folderLabel: label,
      sizeBytes: 0,
      updatedAtIso: new Date().toISOString(),
      savedManually: true,
    },
  };
}

export function mergeServerPdfs(...lists: ServerPdfOption[][]): ServerPdfOption[] {
  const byUrl = new Map<string, ServerPdfOption>();
  for (const list of lists) {
    for (const item of list) {
      if (!isValidServerPdfItem(item)) continue;
      const cleanUrl = item.url.trim();
      const existing = byUrl.get(cleanUrl);
      if (!existing) {
        byUrl.set(cleanUrl, { ...item, url: cleanUrl });
      } else if (!existing.sizeBytes && item.sizeBytes) {
        byUrl.set(cleanUrl, {
          ...item,
          url: cleanUrl,
          savedManually: existing.savedManually || item.savedManually,
        });
      }
    }
  }

  return Array.from(byUrl.values()).sort((a, b) => {
    const orderDiff = FOLDER_SORT_ORDER[a.folder] - FOLDER_SORT_ORDER[b.folder];
    if (orderDiff !== 0) return orderDiff;
    if (a.updatedAtIso !== b.updatedAtIso) {
      return b.updatedAtIso.localeCompare(a.updatedAtIso);
    }
    return a.name.localeCompare(b.name);
  });
}

export function loadSavedServerPdfs(): ServerPdfOption[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidServerPdfItem)
      .slice(0, MAX_SAVED_PDFS)
      .map((item) => ({ ...item, savedManually: true }));
  } catch {
    return [];
  }
}

export function saveCustomServerPdf(pdf: ServerPdfOption): ServerPdfOption[] {
  const existing = loadSavedServerPdfs().filter((item) => item.url !== pdf.url);
  const next = [{ ...pdf, savedManually: true }, ...existing].slice(0, MAX_SAVED_PDFS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function removeCustomServerPdf(url: string): ServerPdfOption[] {
  const next = loadSavedServerPdfs().filter((item) => item.url !== url);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}
