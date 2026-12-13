import { sanitizeHeroImageUrl } from './heroImage';

export type ServerAssetFolder = 'assets' | 'uploads' | 'workshop';

export interface ServerAssetOption {
  url: string;
  name: string;
  folder: ServerAssetFolder;
  folderLabel: string;
  sizeBytes: number;
  updatedAtIso: string;
  savedManually?: boolean;
}

const IMAGE_EXTENSION_REGEX = /\.(?:jpg|jpeg|png|webp|gif|avif)$/i;
const VITE_HASHED_ASSET_REGEX = /-[A-Za-z0-9_-]{8}\.(?:jpe?g|png|webp|gif|avif)$/i;
const STORAGE_KEY = 'rcs_saved_server_assets_v1';
const MAX_SAVED_ASSETS = 60;

export const FOLDER_PREFIX_MAP: Record<ServerAssetFolder, { prefix: string; label: string }> = {
  assets: { prefix: '/assets/', label: '/assets' },
  uploads: { prefix: '/uploads/', label: '/uploads' },
  workshop: { prefix: '/src/assets/images/', label: 'Built-in' },
};

function isValidServerAssetItem(item: unknown): item is ServerAssetOption {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  if (typeof candidate.url !== 'string' || typeof candidate.name !== 'string') return false;
  if (sanitizeHeroImageUrl(candidate.url) !== candidate.url.trim()) return false;
  return (
    candidate.folder === 'assets' ||
    candidate.folder === 'uploads' ||
    candidate.folder === 'workshop'
  );
}

/**
 * Parses a response from `/api/server-assets` or `/assets-manifest.json`.
 * Returns `null` when the server responded with HTML (such as an Nginx SPA fallback
 * returning `index.html` with HTTP 200) or non-matching JSON, instead of throwing.
 */
export function parseServerAssetJsonResponse(
  contentType: string | null | undefined,
  bodyText: string,
): ServerAssetOption[] | null {
  const trimmed = bodyText.trim();
  if (!trimmed) return null;

  const lowerCt = (contentType || '').toLowerCase();
  if (lowerCt.includes('text/html') || trimmed.startsWith('<!') || trimmed.startsWith('<html')) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as { ok?: unknown; assets?: unknown };
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.assets)) {
      return null;
    }
    if ('ok' in parsed && parsed.ok !== true) {
      return null;
    }
    return parsed.assets.filter(isValidServerAssetItem).map((item) => ({
      url: item.url.trim(),
      name: item.name.trim(),
      folder: item.folder,
      folderLabel:
        typeof item.folderLabel === 'string' && item.folderLabel.trim()
          ? item.folderLabel.trim()
          : FOLDER_PREFIX_MAP[item.folder].label,
      sizeBytes: typeof item.sizeBytes === 'number' && Number.isFinite(item.sizeBytes) ? item.sizeBytes : 0,
      updatedAtIso: typeof item.updatedAtIso === 'string' ? item.updatedAtIso : '',
    }));
  } catch {
    return null;
  }
}

/**
 * Safely extracts image file entries from an Nginx/Apache `autoindex` HTML listing.
 * Returns `[]` if the HTML is the React SPA (`index.html`) or contains no safe image links.
 */
export function parseDirectoryIndexHtml(
  html: string,
  folder: 'assets' | 'uploads',
): ServerAssetOption[] {
  if (!html || typeof html !== 'string') return [];
  // Ignore React SPA fallback pages (index.html)
  if (/id=["']root["']/i.test(html) || /<script[^>]+type=["']module["']/i.test(html)) {
    return [];
  }

  const { prefix, label } = FOLDER_PREFIX_MAP[folder];
  const results: ServerAssetOption[] = [];
  const seen = new Set<string>();
  const hrefRegex = /<a\s+[^>]*href=["']([^"'#?]+)["'][^>]*>/gi;

  let match: RegExpExecArray | null = null;
  while ((match = hrefRegex.exec(html)) !== null) {
    const rawHref = match[1].trim();
    if (!rawHref || rawHref.startsWith('http://') || rawHref.startsWith('https://') || rawHref.startsWith('//')) {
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

    if (!cleanedRelative || !IMAGE_EXTENSION_REGEX.test(cleanedRelative)) {
      continue;
    }
    if (folder === 'assets' && VITE_HASHED_ASSET_REGEX.test(cleanedRelative)) {
      continue;
    }

    const candidateUrl = `${prefix}${cleanedRelative}`;
    const safeUrl = sanitizeHeroImageUrl(candidateUrl);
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
 * Normalizes a user-entered filename or path (e.g. `scooter.jpg`, `aistudio/scooter.png`,
 * or `/assets/scooter.jpg`) into a validated server asset entry.
 */
export function buildManualServerAssetOption(
  folder: ServerAssetFolder,
  rawInput: string,
): { ok: true; asset: ServerAssetOption } | { ok: false; error: string } {
  const trimmed = rawInput.trim().replace(/\\/g, '/');
  if (!trimmed) {
    return { ok: false, error: 'Enter an image filename (for example: hero-photo.jpg).' };
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      error: 'Enter just the filename inside your server folder (or paste full https:// links into the URL field below).',
    };
  }
  if (trimmed.includes('..') || trimmed.includes('/.') || trimmed.startsWith('.')) {
    return { ok: false, error: 'Invalid filename path. Remove any ".." or hidden dot segments.' };
  }

  let resolvedFolder: ServerAssetFolder = folder;
  let relativePath = trimmed;

  if (trimmed.startsWith('/assets/')) {
    resolvedFolder = 'assets';
    relativePath = trimmed.slice('/assets/'.length);
  } else if (trimmed.startsWith('assets/')) {
    resolvedFolder = 'assets';
    relativePath = trimmed.slice('assets/'.length);
  } else if (trimmed.startsWith('/public/assets/')) {
    resolvedFolder = 'assets';
    relativePath = trimmed.slice('/public/assets/'.length);
  } else if (trimmed.startsWith('public/assets/')) {
    resolvedFolder = 'assets';
    relativePath = trimmed.slice('public/assets/'.length);
  } else if (trimmed.startsWith('/dist/assets/')) {
    resolvedFolder = 'assets';
    relativePath = trimmed.slice('/dist/assets/'.length);
  } else if (trimmed.startsWith('dist/assets/')) {
    resolvedFolder = 'assets';
    relativePath = trimmed.slice('dist/assets/'.length);
  } else if (trimmed.startsWith('/uploads/')) {
    resolvedFolder = 'uploads';
    relativePath = trimmed.slice('/uploads/'.length);
  } else if (trimmed.startsWith('uploads/')) {
    resolvedFolder = 'uploads';
    relativePath = trimmed.slice('uploads/'.length);
  } else if (trimmed.startsWith('/src/assets/images/')) {
    resolvedFolder = 'workshop';
    relativePath = trimmed.slice('/src/assets/images/'.length);
  } else if (trimmed.startsWith('src/assets/images/')) {
    resolvedFolder = 'workshop';
    relativePath = trimmed.slice('src/assets/images/'.length);
  } else {
    relativePath = trimmed.replace(/^\/+/, '');
  }

  if (!IMAGE_EXTENSION_REGEX.test(relativePath)) {
    return {
      ok: false,
      error: 'Filename must end in .jpg, .jpeg, .png, .webp, .gif, or .avif.',
    };
  }

  const { prefix, label } = FOLDER_PREFIX_MAP[resolvedFolder];
  const candidateUrl = `${prefix}${relativePath}`;
  const safeUrl = sanitizeHeroImageUrl(candidateUrl);
  if (!safeUrl || safeUrl !== candidateUrl) {
    return {
      ok: false,
      error:
        'Use letters, numbers, dashes, underscores, or dots in filenames (no spaces or special characters).',
    };
  }

  const segments = relativePath.split('/');
  return {
    ok: true,
    asset: {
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

const FOLDER_SORT_ORDER: Record<ServerAssetFolder, number> = {
  assets: 0,
  uploads: 1,
  workshop: 2,
};

/**
 * Merges multiple asset lists, deduplicating by `url` while keeping custom `/assets`
 * and `/uploads` photos ahead of built-in workshop photos.
 */
export function mergeServerAssets(...lists: ServerAssetOption[][]): ServerAssetOption[] {
  const byUrl = new Map<string, ServerAssetOption>();
  for (const list of lists) {
    for (const item of list) {
      const cleanUrl = sanitizeHeroImageUrl(item.url);
      if (!cleanUrl || cleanUrl !== item.url) continue;
      const existing = byUrl.get(cleanUrl);
      if (!existing) {
        byUrl.set(cleanUrl, item);
      } else if (!existing.sizeBytes && item.sizeBytes) {
        byUrl.set(cleanUrl, {
          ...item,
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

export function loadSavedServerAssets(): ServerAssetOption[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidServerAssetItem)
      .slice(0, MAX_SAVED_ASSETS)
      .map((item) => ({ ...item, savedManually: true }));
  } catch {
    return [];
  }
}

export function saveCustomServerAsset(asset: ServerAssetOption): ServerAssetOption[] {
  const existing = loadSavedServerAssets().filter((item) => item.url !== asset.url);
  const next = [{ ...asset, savedManually: true }, ...existing].slice(0, MAX_SAVED_ASSETS);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function removeCustomServerAsset(url: string): ServerAssetOption[] {
  const next = loadSavedServerAssets().filter((item) => item.url !== url);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}
