import fs from 'node:fs';
import path from 'node:path';

export interface ServerAssetItem {
  url: string;
  name: string;
  folder: 'assets' | 'uploads' | 'workshop';
  folderLabel: string;
  sizeBytes: number;
  updatedAtIso: string;
}

const SAFE_ASSET_IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif)$/i;
const SAFE_PATH_SEGMENT_REGEX = /^[a-zA-Z0-9._-]+$/;
const MAX_SCAN_DEPTH = 2;
const MAX_ASSETS_RETURNED = 200;

export function isSafeAssetRelativePath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.length > 300) return false;
  if (normalized.includes('..') || normalized.includes('\0')) return false;
  const segments = normalized.split('/');
  if (segments.length === 0 || segments.length > 4) return false;
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || seg.startsWith('.')) return false;
    if (!SAFE_PATH_SEGMENT_REGEX.test(seg)) return false;
  }
  const filename = segments[segments.length - 1];
  return SAFE_ASSET_IMAGE_EXT_REGEX.test(filename);
}

export function getImageContentTypeFromPath(filePath: string): string | null {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.png':
      return 'image/png';
    case '.webp':
      return 'image/webp';
    case '.gif':
      return 'image/gif';
    case '.avif':
      return 'image/avif';
    default:
      return null;
  }
}

export function resolveSafeFileInDirectory(
  baseDir: string,
  relativeSubpath: string,
): string | null {
  if (!isSafeAssetRelativePath(relativeSubpath)) return null;
  const resolvedBase = path.resolve(baseDir);
  const cleanedSubpath = relativeSubpath.replace(/\\/g, '/').replace(/^\/+/, '');
  const resolvedTarget = path.resolve(resolvedBase, cleanedSubpath);
  if (!resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)) {
    return null;
  }
  try {
    if (!fs.existsSync(resolvedTarget)) return null;
    const stat = fs.statSync(resolvedTarget);
    if (!stat.isFile()) return null;
    // Also verify realpath stays inside baseDir so symlinks cannot escape
    const realBase = fs.realpathSync(resolvedBase);
    const realTarget = fs.realpathSync(resolvedTarget);
    if (!realTarget.startsWith(`${realBase}${path.sep}`)) {
      return null;
    }
    return realTarget;
  } catch {
    return null;
  }
}

interface ScanRootConfig {
  dir: string;
  urlPrefix: string;
  folder: ServerAssetItem['folder'];
  folderLabel: string;
  skipViteHashed?: boolean;
}

// Vite emits hashed duplicates of src/assets/images into dist/assets (e.g. hero_scooter_cockpit_123-CgjBIg1I.jpg)
const VITE_HASHED_COPY_REGEX = /-[A-Za-z0-9_-]{8}\.(jpe?g|png|webp|gif|avif)$/i;

function scanDirectoryImages(
  root: ScanRootConfig,
  currentDir: string,
  relativePrefix: string,
  depth: number,
  seenUrls: Set<string>,
  results: ServerAssetItem[],
): void {
  if (depth > MAX_SCAN_DEPTH || results.length >= MAX_ASSETS_RETURNED) return;
  if (!fs.existsSync(currentDir)) return;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return;
  }

  for (const entry of entries) {
    if (results.length >= MAX_ASSETS_RETURNED) break;
    if (!entry.name || entry.name.startsWith('.')) continue;
    if (!SAFE_PATH_SEGMENT_REGEX.test(entry.name)) continue;

    const fullPath = path.join(currentDir, entry.name);
    const relPath = relativePrefix ? `${relativePrefix}/${entry.name}` : entry.name;

    if (entry.isDirectory()) {
      scanDirectoryImages(root, fullPath, relPath, depth + 1, seenUrls, results);
      continue;
    }

    if (!entry.isFile()) continue;
    if (!SAFE_ASSET_IMAGE_EXT_REGEX.test(entry.name)) continue;
    if (root.skipViteHashed && depth === 0 && VITE_HASHED_COPY_REGEX.test(entry.name)) {
      continue;
    }

    const url = `${root.urlPrefix}/${relPath}`;
    if (seenUrls.has(url)) continue;

    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile() || stat.size <= 0) continue;
      seenUrls.add(url);
      results.push({
        url,
        name: entry.name,
        folder: root.folder,
        folderLabel: relativePrefix ? `${root.folderLabel}/${relativePrefix}` : root.folderLabel,
        sizeBytes: stat.size,
        updatedAtIso: stat.mtime.toISOString(),
      });
    } catch {
      // Skip unreadable entries
    }
  }
}

/**
 * Lists safe public image assets from the server's assets & uploads folders,
 * sorted newest-first so photos dropped onto the server appear at the top.
 */
export function listServerImageAssets(projectRoot: string): ServerAssetItem[] {
  const roots: ScanRootConfig[] = [
    {
      dir: path.resolve(projectRoot, 'public', 'assets'),
      urlPrefix: '/assets',
      folder: 'assets',
      folderLabel: '/assets',
    },
    {
      dir: path.resolve(projectRoot, 'dist', 'assets'),
      urlPrefix: '/assets',
      folder: 'assets',
      folderLabel: '/assets',
      skipViteHashed: true,
    },
    {
      dir: path.resolve(projectRoot, 'uploads'),
      urlPrefix: '/uploads',
      folder: 'uploads',
      folderLabel: '/uploads',
    },
    {
      dir: path.resolve(projectRoot, 'src', 'assets', 'images'),
      urlPrefix: '/src/assets/images',
      folder: 'workshop',
      folderLabel: '/src/assets/images',
    },
  ];

  const seenUrls = new Set<string>();
  const results: ServerAssetItem[] = [];

  for (const root of roots) {
    scanDirectoryImages(root, root.dir, '', 0, seenUrls, results);
  }

  return results.sort((a, b) => {
    // Prioritize custom /assets and /uploads above built-in /src/assets/images, then newest first
    const rank = (f: ServerAssetItem['folder']) => (f === 'assets' ? 0 : f === 'uploads' ? 1 : 2);
    const rankDiff = rank(a.folder) - rank(b.folder);
    if (rankDiff !== 0) return rankDiff;
    if (a.updatedAtIso !== b.updatedAtIso) {
      return a.updatedAtIso < b.updatedAtIso ? 1 : -1;
    }
    return a.name.localeCompare(b.name);
  });
}
