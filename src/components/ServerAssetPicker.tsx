import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Check, FolderOpen, Loader2, Plus, RefreshCw, Search, X } from 'lucide-react';
import {
  buildManualServerAssetOption,
  loadSavedServerAssets,
  mergeServerAssets,
  parseDirectoryIndexHtml,
  parseServerAssetJsonResponse,
  removeCustomServerAsset,
  saveCustomServerAsset,
  type ServerAssetFolder,
  type ServerAssetOption,
} from '../utils/serverAssetCatalog';

export type { ServerAssetOption };

interface ServerAssetPickerProps {
  selectedUrl?: string;
  onSelect: (asset: ServerAssetOption) => void;
  theme?: 'light' | 'dark';
  compact?: boolean;
  actionHint?: string;
}

declare const __BUNDLED_WORKSHOP_IMAGES__: string[] | undefined;

// Built-in fallback list injected at build time from src/assets/images (avoids dynamic image chunks)
const FALLBACK_WORKSHOP_ASSETS: ServerAssetOption[] = (
  typeof __BUNDLED_WORKSHOP_IMAGES__ !== 'undefined' && Array.isArray(__BUNDLED_WORKSHOP_IMAGES__)
    ? __BUNDLED_WORKSHOP_IMAGES__
    : []
)
  .flatMap((filename): ServerAssetOption[] => {
    if (!filename) return [];
    return [
      {
        url: `/src/assets/images/${filename}`,
        name: filename,
        folder: 'workshop',
        folderLabel: 'Built-in',
        sizeBytes: 0,
        updatedAtIso: '',
      },
    ];
  })
  .sort((a, b) => a.name.localeCompare(b.name));

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function verifyImageLoadsInBrowser(url: string): Promise<{ ok: true; width: number; height: number } | { ok: false }> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ ok: false });
    }, 8000);

    img.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve({ ok: true, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve({ ok: false });
    };
    // Cache-bust probe so newly uploaded files on static servers are fetched fresh
    const sep = url.includes('?') ? '&' : '?';
    img.src = `${url}${sep}v=${Date.now()}`;
  });
}

async function fetchJsonAssetCatalog(endpoint: string): Promise<ServerAssetOption[] | null> {
  try {
    const response = await fetch(endpoint, { cache: 'no-store' });
    if (!response.ok) return null;
    const bodyText = await response.text();
    return parseServerAssetJsonResponse(response.headers.get('content-type'), bodyText);
  } catch {
    return null;
  }
}

async function probeDirectoryIndex(folder: 'assets' | 'uploads'): Promise<ServerAssetOption[]> {
  try {
    const response = await fetch(`/${folder}/`, { cache: 'no-store' });
    if (!response.ok) return [];
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html')) return [];
    const html = await response.text();
    return parseDirectoryIndexHtml(html, folder);
  } catch {
    return [];
  }
}

export function ServerAssetPicker({
  selectedUrl = '',
  onSelect,
  theme = 'dark',
  compact = false,
  actionHint = 'Click any photo to select it',
}: ServerAssetPickerProps) {
  const [assets, setAssets] = useState<ServerAssetOption[]>([]);
  const [sourceMode, setSourceMode] = useState<'live-api' | 'static-host'>('live-api');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<'all' | ServerAssetFolder>('all');

  // Direct filename loader (works on both static Nginx and Node servers)
  const [manualFolder, setManualFolder] = useState<ServerAssetFolder>('assets');
  const [manualFilename, setManualFilename] = useState('');
  const [checkingManual, setCheckingManual] = useState(false);
  const [manualFeedback, setManualFeedback] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);

  const loadAssets = useCallback(async () => {
    setLoading(true);
    const saved = loadSavedServerAssets();

    // 1. Try live Node API first
    const liveAssets = await fetchJsonAssetCatalog('/api/server-assets');
    if (liveAssets) {
      setSourceMode('live-api');
      setAssets(mergeServerAssets(liveAssets, saved, FALLBACK_WORKSHOP_ASSETS));
      setLoading(false);
      return;
    }

    // 2. Static host fallback (Nginx / CDN serving dist/ without Node /api/*):
    //    Check build-time /assets-manifest.json + optional Nginx directory listings + saved files
    setSourceMode('static-host');
    const [manifestAssets, assetsIndex, uploadsIndex] = await Promise.all([
      fetchJsonAssetCatalog('/assets-manifest.json'),
      probeDirectoryIndex('assets'),
      probeDirectoryIndex('uploads'),
    ]);

    setAssets(
      mergeServerAssets(
        assetsIndex,
        uploadsIndex,
        manifestAssets ?? [],
        saved,
        FALLBACK_WORKSHOP_ASSETS,
      ),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleLoadManualAsset = async () => {
    setManualFeedback(null);
    const built = buildManualServerAssetOption(manualFolder, manualFilename);
    if (!built.ok) {
      setManualFeedback({ tone: 'error', message: built.error });
      return;
    }

    setCheckingManual(true);
    const check = await verifyImageLoadsInBrowser(built.asset.url);
    setCheckingManual(false);

    if (!check.ok) {
      setManualFeedback({
        tone: 'error',
        message: `Could not load "${built.asset.url}" from the server. Make sure the file is uploaded into your server's assets folder and check exact spelling/capitalization.`,
      });
      return;
    }

    const saved = saveCustomServerAsset(built.asset);
    setAssets((prev) => mergeServerAssets([built.asset], saved, prev));
    onSelect(built.asset);
    setManualFilename('');
    setManualFeedback({
      tone: 'ok',
      message: `Loaded "${built.asset.url}" (${check.width}×${check.height}) and selected it.`,
    });
  };

  const handleManualKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleLoadManualAsset();
    }
  };

  const handleRemoveSavedAsset = (url: string) => {
    removeCustomServerAsset(url);
    setAssets((prev) => prev.filter((item) => !(item.url === url && item.savedManually)));
  };

  const counts = useMemo(() => {
    let assetsCount = 0;
    let uploadsCount = 0;
    let workshopCount = 0;
    for (const item of assets) {
      if (item.folder === 'assets') assetsCount += 1;
      else if (item.folder === 'uploads') uploadsCount += 1;
      else workshopCount += 1;
    }
    return {
      all: assets.length,
      assets: assetsCount,
      uploads: uploadsCount,
      workshop: workshopCount,
    };
  }, [assets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((item) => {
      if (folderFilter !== 'all' && item.folder !== folderFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.folderLabel.toLowerCase().includes(q)
      );
    });
  }, [assets, folderFilter, search]);

  const isLight = theme === 'light';

  return (
    <div
      data-testid="server-asset-picker"
      className={`rounded-xl border p-3.5 space-y-3 ${
        isLight
          ? 'bg-[#FAFAF8] border-black/10 text-[#121214]'
          : 'bg-[#0A0C10] border-white/12 text-[#F4F4F0]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div
            className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
              isLight ? 'text-[#121214]' : 'text-[#F8FAFC]'
            }`}
          >
            <FolderOpen
              className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-[#E8452C]' : 'text-accent'}`}
              aria-hidden="true"
            />
            Server Assets Folder ({assets.length})
          </div>
          <p className={`text-[11px] mt-0.5 ${isLight ? 'text-[#52525B]' : 'text-[#94A3B8]'}`}>
            {sourceMode === 'live-api' ? (
              <>
                Upload photos to <code className="font-mono">public/assets/</code> (or{' '}
                <code className="font-mono">dist/assets/</code> /{' '}
                <code className="font-mono">uploads/</code>) on your server, then click Refresh.{' '}
                {actionHint}.
              </>
            ) : (
              <>
                Upload photos into your server&apos;s <code className="font-mono">assets/</code>{' '}
                folder, then enter the filename below to load &amp; pin it here—or pick any listed
                photo. {actionHint}.
              </>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAssets()}
          disabled={loading}
          className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
            isLight
              ? 'border-black/15 bg-white hover:bg-black/5 text-[#121214]'
              : 'border-white/15 bg-white/5 hover:bg-white/10 text-[#F4F4F0]'
          }`}
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          Refresh
        </button>
      </div>

      {/* Direct server filename loader (always works on static Nginx & Node backends) */}
      <div
        className={`rounded-lg border p-2.5 space-y-2 ${
          isLight ? 'bg-white border-black/10' : 'bg-[#13161E] border-white/10'
        }`}
      >
        <div
          className={`text-[11px] font-medium ${isLight ? 'text-[#3F3F46]' : 'text-[#CBD5E1]'}`}
        >
          Load a photo you uploaded to the server:
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Server asset folder"
            value={manualFolder}
            onChange={(e) => setManualFolder(e.target.value as ServerAssetFolder)}
            className={`min-h-[34px] px-2.5 rounded-md border font-mono text-xs focus:outline-none ${
              isLight
                ? 'bg-[#F8F8F5] border-black/15 text-[#121214]'
                : 'bg-[#0A0C10] border-white/15 text-white'
            }`}
          >
            <option value="assets">/assets/</option>
            <option value="uploads">/uploads/</option>
            <option value="workshop">/src/assets/images/</option>
          </select>
          <input
            type="text"
            value={manualFilename}
            onChange={(e) => {
              setManualFilename(e.target.value);
              if (manualFeedback) setManualFeedback(null);
            }}
            onKeyDown={handleManualKeyDown}
            placeholder="my-scooter-photo.jpg (or subfolder/photo.png)"
            aria-label="Server image filename"
            className={`flex-1 min-w-[180px] min-h-[34px] px-3 py-1 rounded-md border font-mono text-xs focus:outline-none ${
              isLight
                ? 'bg-[#F8F8F5] border-black/15 text-[#121214] focus:border-[#E8452C]'
                : 'bg-[#0A0C10] border-white/15 text-white focus:border-accent'
            }`}
          />
          <button
            type="button"
            disabled={checkingManual || !manualFilename.trim()}
            onClick={() => void handleLoadManualAsset()}
            className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
              isLight
                ? 'bg-[#121214] hover:bg-[#27272A] text-[#F4F4F0]'
                : 'bg-accent hover:bg-accent-hover text-white'
            }`}
          >
            {checkingManual ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Load &amp; Select
          </button>
        </div>

        {manualFeedback && (
          <p
            role={manualFeedback.tone === 'error' ? 'alert' : 'status'}
            className={`text-[11px] rounded-md px-2.5 py-1.5 border ${
              manualFeedback.tone === 'error'
                ? isLight
                  ? 'bg-[#E8452C]/10 border-[#E8452C]/30 text-[#991B1B]'
                  : 'bg-rose-500/10 border-rose-500/30 text-[#FCA5A5]'
                : isLight
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
            }`}
          >
            {manualFeedback.message}
          </p>
        )}
      </div>

      {/* Folder filter tabs + search */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'all', label: `All (${counts.all})` },
              { id: 'assets', label: `/assets (${counts.assets})` },
              { id: 'uploads', label: `/uploads (${counts.uploads})` },
              { id: 'workshop', label: `Built-in (${counts.workshop})` },
            ] as const
          ).map((tab) => {
            const active = folderFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFolderFilter(tab.id)}
                className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors cursor-pointer ${
                  active
                    ? isLight
                      ? 'bg-[#121214] text-[#F4F4F0]'
                      : 'bg-accent text-white font-semibold'
                    : isLight
                      ? 'bg-white border border-black/10 text-[#52525B] hover:text-[#121214]'
                      : 'bg-white/5 border border-white/10 text-[#94A3B8] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-[160px]">
          <Search
            className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 ${
              isLight ? 'text-[#71717A]' : 'text-[#64748B]'
            }`}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by filename..."
            aria-label="Filter server assets by filename"
            className={`w-full min-h-[30px] pl-8 pr-2.5 py-1 rounded-md border text-xs focus:outline-none ${
              isLight
                ? 'bg-white border-black/15 text-[#121214] focus:border-[#E8452C]'
                : 'bg-[#13161E] border-white/15 text-white focus:border-accent'
            }`}
          />
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div
          className={`rounded-lg border border-dashed px-4 py-6 text-center text-xs ${
            isLight
              ? 'border-black/15 text-[#52525B]'
              : 'border-white/15 text-[#94A3B8]'
          }`}
        >
          {assets.length === 0
            ? 'No image files found in this folder yet. Upload a photo into your server assets folder and type its filename above.'
            : 'No images match that filter.'}
        </div>
      ) : (
        <div
          className={`grid gap-2.5 max-h-72 overflow-y-auto pr-1 ${
            compact
              ? 'grid-cols-2 sm:grid-cols-4'
              : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
          }`}
        >
          {filtered.map((item) => {
            const isSelected = selectedUrl.trim() === item.url;
            return (
              <div key={item.url} className="relative group">
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  title={`${item.url}${item.sizeBytes ? ` (${formatFileSize(item.sizeBytes)})` : ''}`}
                  className={`w-full rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
                    isSelected
                      ? isLight
                        ? 'border-[#E8452C] ring-2 ring-[#E8452C]/25 bg-white'
                        : 'border-accent ring-2 ring-accent/35 bg-[#13161E]'
                      : isLight
                        ? 'border-black/10 hover:border-black/30 bg-white'
                        : 'border-white/10 hover:border-white/30 bg-[#13161E]'
                  }`}
                >
                  <div className="relative h-24 w-full bg-[#0D1117] overflow-hidden">
                    <img
                      src={item.url}
                      alt={item.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                    {isSelected && (
                      <span
                        className={`absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          isLight ? 'bg-[#E8452C] text-white' : 'bg-accent text-white'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5" aria-hidden="true" />
                        Selected
                      </span>
                    )}
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono text-white/90">
                      {item.folderLabel}
                    </span>
                  </div>
                  <div className="px-2 py-1.5">
                    <div
                      className={`text-[11px] font-medium truncate ${
                        isLight ? 'text-[#121214]' : 'text-[#F8FAFC]'
                      }`}
                    >
                      {item.name}
                    </div>
                    <div
                      className={`text-[10px] font-mono truncate ${
                        isLight ? 'text-[#71717A]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {item.sizeBytes ? formatFileSize(item.sizeBytes) : item.url}
                    </div>
                  </div>
                </button>
                {item.savedManually && (
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from pinned server assets`}
                    onClick={() => handleRemoveSavedAsset(item.url)}
                    className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
