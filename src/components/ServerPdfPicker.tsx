import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Check, FileText, FolderOpen, Loader2, Plus, RefreshCw, Search, X } from 'lucide-react';
import {
  buildManualServerPdfOption,
  loadSavedServerPdfs,
  mergeServerPdfs,
  parsePdfDirectoryIndexHtml,
  parseServerPdfJsonResponse,
  removeCustomServerPdf,
  saveCustomServerPdf,
  type ServerPdfFolder,
  type ServerPdfOption,
} from '../utils/serverPdfCatalog';

export type { ServerPdfOption };

interface ServerPdfPickerProps {
  selectedUrl?: string;
  onSelect: (pdf: ServerPdfOption) => void;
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

async function verifyPdfReachableInBrowser(
  url: string,
): Promise<{ ok: true; sizeBytes: number } | { ok: false }> {
  const sep = url.includes('?') ? '&' : '?';
  const probeUrl = `${url}${sep}v=${Date.now()}`;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    let response = await fetch(probeUrl, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (response.status === 405 || response.status === 501) {
      response = await fetch(probeUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
    }
    if (!response.ok) return { ok: false };
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    // Static SPA hosts often return index.html (200 OK) for missing files
    if (contentType.includes('text/html')) {
      return { ok: false };
    }
    const lenHeader = response.headers.get('content-length');
    const sizeBytes = lenHeader ? Number.parseInt(lenHeader, 10) : 0;
    return { ok: true, sizeBytes: Number.isFinite(sizeBytes) && sizeBytes > 0 ? sizeBytes : 0 };
  } catch {
    return { ok: false };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function fetchJsonPdfCatalog(endpoint: string): Promise<ServerPdfOption[] | null> {
  try {
    const response = await fetch(endpoint, { cache: 'no-store' });
    if (!response.ok) return null;
    const bodyText = await response.text();
    return parseServerPdfJsonResponse(response.headers.get('content-type'), bodyText);
  } catch {
    return null;
  }
}

async function probePdfDirectoryIndex(folder: ServerPdfFolder): Promise<ServerPdfOption[]> {
  try {
    const response = await fetch(`/${folder}/`, { cache: 'no-store' });
    if (!response.ok) return [];
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html')) return [];
    const html = await response.text();
    return parsePdfDirectoryIndexHtml(html, folder);
  } catch {
    return [];
  }
}

export function ServerPdfPicker({
  selectedUrl = '',
  onSelect,
  compact = false,
  actionHint = 'Click any PDF to select it',
}: ServerPdfPickerProps) {
  const [pdfs, setPdfs] = useState<ServerPdfOption[]>([]);
  const [sourceMode, setSourceMode] = useState<'live-api' | 'static-host'>('live-api');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<'all' | ServerPdfFolder>('all');

  const [manualFolder, setManualFolder] = useState<ServerPdfFolder>('assets');
  const [manualFilename, setManualFilename] = useState('');
  const [checkingManual, setCheckingManual] = useState(false);
  const [manualFeedback, setManualFeedback] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);

  const loadPdfs = useCallback(async () => {
    setLoading(true);
    const saved = loadSavedServerPdfs();

    const livePdfs = await fetchJsonPdfCatalog('/api/server-pdfs');
    if (livePdfs) {
      setSourceMode('live-api');
      setPdfs(mergeServerPdfs(livePdfs, saved));
      setLoading(false);
      return;
    }

    setSourceMode('static-host');
    const [manifestPdfs, assetsIndex, pdfsIndex, docsIndex, uploadsIndex] = await Promise.all([
      fetchJsonPdfCatalog('/pdfs-manifest.json'),
      probePdfDirectoryIndex('assets'),
      probePdfDirectoryIndex('pdfs'),
      probePdfDirectoryIndex('docs'),
      probePdfDirectoryIndex('uploads'),
    ]);

    setPdfs(
      mergeServerPdfs(
        assetsIndex,
        pdfsIndex,
        docsIndex,
        uploadsIndex,
        manifestPdfs ?? [],
        saved,
      ),
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPdfs();
  }, [loadPdfs]);

  const handleLoadManualPdf = async () => {
    setManualFeedback(null);
    const built = buildManualServerPdfOption(manualFolder, manualFilename);
    if (!built.ok) {
      setManualFeedback({ tone: 'error', message: built.error });
      return;
    }

    setCheckingManual(true);
    const check = await verifyPdfReachableInBrowser(built.pdf.url);
    setCheckingManual(false);

    if (!check.ok) {
      setManualFeedback({
        tone: 'error',
        message: `Could not find ${built.pdf.url} on the server. Confirm the exact filename (case-sensitive) is uploaded inside ${built.pdf.folderLabel}/ on your host.`,
      });
      return;
    }

    const verifiedPdf: ServerPdfOption = {
      ...built.pdf,
      sizeBytes: check.sizeBytes,
    };

    const nextSaved = saveCustomServerPdf(verifiedPdf);
    setPdfs((prev) => mergeServerPdfs([verifiedPdf], prev, nextSaved));
    onSelect(verifiedPdf);
    setManualFilename('');
    setManualFeedback({
      tone: 'ok',
      message: `Loaded ${verifiedPdf.url}${verifiedPdf.sizeBytes > 0 ? ` (${formatFileSize(verifiedPdf.sizeBytes)})` : ''}`,
    });
  };

  const handleManualKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void handleLoadManualPdf();
    }
  };

  const handleRemoveSavedPdf = (url: string) => {
    removeCustomServerPdf(url);
    setPdfs((prev) => prev.filter((item) => !(item.savedManually && item.url === url)));
  };

  const folderCounts = useMemo(() => {
    const counts: Record<'all' | ServerPdfFolder, number> = {
      all: pdfs.length,
      assets: 0,
      pdfs: 0,
      docs: 0,
      uploads: 0,
    };
    for (const item of pdfs) {
      counts[item.folder] += 1;
    }
    return counts;
  }, [pdfs]);

  const filteredPdfs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return pdfs.filter((item) => {
      if (folderFilter !== 'all' && item.folder !== folderFilter) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        item.url.toLowerCase().includes(query) ||
        item.folderLabel.toLowerCase().includes(query)
      );
    });
  }, [pdfs, folderFilter, search]);

  return (
    <div
      data-testid="server-pdf-picker"
      className="rounded-xl border border-white/12 bg-[#0D1017] text-[#F4F4F0] p-3 sm:p-4 space-y-3"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FolderOpen className="w-4 h-4 shrink-0 text-accent-soft" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">Server PDF Library</div>
            <p className="text-[11px] text-[#94A3B8]">
              {sourceMode === 'live-api'
                ? 'Live listing from your server /assets, /pdfs, /docs, and /uploads folders.'
                : 'Showing static manifest & saved server PDFs. Type any uploaded filename below to load it immediately.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadPdfs()}
          disabled={loading}
          className="min-h-[30px] px-2.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Direct server filename loader */}
      <div className="rounded-lg border border-white/10 bg-[#0A0C10] p-2.5 space-y-2">
        <div className="text-[11px] font-medium text-[#CBD5E1]">
          Load a PDF you uploaded to the server directly by filename
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <select
            aria-label="Server PDF folder"
            value={manualFolder}
            onChange={(e) => setManualFolder(e.target.value as ServerPdfFolder)}
            className="min-h-[34px] px-2.5 rounded-lg border border-white/15 bg-[#13161E] font-mono text-xs text-[#F4F4F0] focus:outline-none focus:border-accent"
          >
            <option value="assets">/assets/</option>
            <option value="pdfs">/pdfs/</option>
            <option value="docs">/docs/</option>
            <option value="uploads">/uploads/</option>
          </select>
          <input
            type="text"
            value={manualFilename}
            onChange={(e) => setManualFilename(e.target.value)}
            onKeyDown={handleManualKeyDown}
            placeholder="ninebot-g30-manual.pdf"
            className="flex-1 min-h-[34px] px-3 rounded-lg border border-white/15 bg-[#13161E] font-mono text-xs text-[#F4F4F0] placeholder:text-[#64748B] focus:outline-none focus:border-accent"
          />
          <button
            type="button"
            disabled={checkingManual || !manualFilename.trim()}
            onClick={() => void handleLoadManualPdf()}
            className="min-h-[34px] px-3 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap"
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
            className={`text-[11px] ${
              manualFeedback.tone === 'error' ? 'text-[#FCA5A5]' : 'text-emerald-300'
            }`}
          >
            {manualFeedback.message}
          </p>
        )}
      </div>

      {/* Folder filters + search */}
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'assets', label: '/assets' },
              { id: 'pdfs', label: '/pdfs' },
              { id: 'docs', label: '/docs' },
              { id: 'uploads', label: '/uploads' },
            ] as const
          ).map((tab) => {
            const active = folderFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFolderFilter(tab.id)}
                className={`min-h-[28px] px-2.5 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                  active
                    ? 'bg-accent border-accent text-white font-semibold'
                    : 'border-white/12 text-[#CBD5E1] hover:bg-white/10'
                }`}
              >
                {tab.label} ({folderCounts[tab.id]})
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-52">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter PDFs by name..."
            className="w-full min-h-[30px] pl-8 pr-3 rounded-lg border border-white/15 bg-[#0A0C10] text-xs text-[#F4F4F0] placeholder:text-[#64748B] focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* PDF Catalog List */}
      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#94A3B8]">
          <Loader2 className="w-4 h-4 animate-spin text-accent-soft" aria-hidden="true" />
          Scanning server PDF folders...
        </div>
      ) : filteredPdfs.length === 0 ? (
        <div className="py-5 px-3 text-center rounded-lg border border-dashed border-white/12 text-xs text-[#94A3B8] space-y-1">
          <p className="font-medium text-[#CBD5E1]">No PDF files found in this folder yet.</p>
          <p className="text-[11px]">
            Upload a <span className="font-mono">.pdf</span> into your server&apos;s{' '}
            <span className="font-mono">assets/</span> or <span className="font-mono">pdfs/</span>{' '}
            folder and click Refresh, load it by filename above, or paste any external PDF / Google
            Drive link below.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="text-[11px] text-[#94A3B8]">{actionHint}</div>
          <div
            className={`grid grid-cols-1 ${
              compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
            } gap-2 max-h-56 overflow-y-auto pr-1`}
          >
            {filteredPdfs.map((pdf) => {
              const isSelected = selectedUrl.trim() === pdf.url;
              return (
                <div
                  key={pdf.url}
                  className={`group relative rounded-lg border p-2.5 transition-colors flex items-center gap-2.5 ${
                    isSelected
                      ? 'border-accent bg-accent/15 ring-1 ring-accent'
                      : 'border-white/10 bg-[#13161E] hover:border-white/25 hover:bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(pdf)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-md bg-accent/15 border border-accent/25 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-[#F8FAFC] truncate" title={pdf.name}>
                        {pdf.name}
                      </div>
                      <div className="font-mono text-[10px] text-[#94A3B8] truncate">
                        {pdf.folderLabel}
                        {pdf.sizeBytes > 0 ? ` · ${formatFileSize(pdf.sizeBytes)}` : ''}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-accent-soft shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {pdf.savedManually && (
                    <button
                      type="button"
                      title="Remove pinned PDF from saved list"
                      aria-label={`Remove ${pdf.name} from saved list`}
                      onClick={() => handleRemoveSavedPdf(pdf.url)}
                      className="p-1 rounded text-[#94A3B8] hover:text-[#FCA5A5] hover:bg-white/10 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
