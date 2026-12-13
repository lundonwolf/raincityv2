import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, FolderOpen, Loader2, RefreshCw, Search } from 'lucide-react';

export interface ServerAssetOption {
  url: string;
  name: string;
  folder: 'assets' | 'uploads' | 'workshop';
  folderLabel: string;
  sizeBytes: number;
  updatedAtIso: string;
}

interface ServerAssetPickerProps {
  selectedUrl?: string;
  onSelect: (asset: ServerAssetOption) => void;
  theme?: 'light' | 'dark';
  compact?: boolean;
  actionHint?: string;
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ServerAssetPicker({
  selectedUrl = '',
  onSelect,
  theme = 'dark',
  compact = false,
  actionHint = 'Click any photo to select it',
}: ServerAssetPickerProps) {
  const [assets, setAssets] = useState<ServerAssetOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<'all' | 'assets' | 'uploads' | 'workshop'>('all');

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/server-assets', { cache: 'no-store' });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        assets?: ServerAssetOption[];
        error?: string;
      };
      if (!response.ok || !data.ok || !Array.isArray(data.assets)) {
        throw new Error(data.error || `Could not load server assets (HTTP ${response.status}).`);
      }
      setAssets(data.assets);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load server assets.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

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
            Drop photos into <code className="font-mono">public/assets/</code> (or{' '}
            <code className="font-mono">dist/assets/</code> /{' '}
            <code className="font-mono">uploads/</code>) on your server, then click Refresh.{' '}
            {actionHint}.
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

      {error && (
        <p
          role="alert"
          className={`text-xs rounded-md px-3 py-2 border ${
            isLight
              ? 'bg-[#E8452C]/10 border-[#E8452C]/30 text-[#991B1B]'
              : 'bg-rose-500/10 border-rose-500/30 text-[#FCA5A5]'
          }`}
        >
          {error}
        </p>
      )}

      {!loading && !error && filtered.length === 0 ? (
        <div
          className={`rounded-lg border border-dashed px-4 py-6 text-center text-xs ${
            isLight
              ? 'border-black/15 text-[#52525B]'
              : 'border-white/15 text-[#94A3B8]'
          }`}
        >
          {assets.length === 0
            ? 'No image files found yet. Drop JPG, PNG, or WebP photos into public/assets/ on your server and click Refresh.'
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
              <button
                key={item.url}
                type="button"
                onClick={() => onSelect(item)}
                title={`${item.url} (${formatFileSize(item.sizeBytes)})`}
                className={`group rounded-lg overflow-hidden border text-left transition-all cursor-pointer ${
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
                      className={`absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                        isLight
                          ? 'bg-[#E8452C] text-white'
                          : 'bg-accent text-white'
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
                    {formatFileSize(item.sizeBytes)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
