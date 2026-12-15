import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileText, Maximize2, X } from 'lucide-react';

export interface BlogPdfEmbedProps {
  url: string;
  embedUrl: string;
  downloadUrl: string;
  title: string;
  height?: number;
  provider: 'direct' | 'google-drive';
  sourceLabel: string;
}

type ViewerHeightPreset = 'compact' | 'standard' | 'tall';

const HEIGHT_PRESET_CLASS: Record<ViewerHeightPreset, string> = {
  compact: 'h-[460px]',
  standard: 'h-[640px]',
  tall: 'h-[860px]',
};

function resolveInitialPreset(height?: number): ViewerHeightPreset {
  if (typeof height !== 'number' || !Number.isFinite(height)) return 'standard';
  if (height <= 520) return 'compact';
  if (height >= 760) return 'tall';
  return 'standard';
}

export function BlogPdfEmbed({
  url,
  embedUrl,
  downloadUrl,
  title,
  height,
  provider,
  sourceLabel,
}: BlogPdfEmbedProps) {
  const [sizePreset, setSizePreset] = useState<ViewerHeightPreset>(() =>
    resolveInitialPreset(height),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setSizePreset(resolveInitialPreset(height));
  }, [height, embedUrl]);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const isSameOriginDirect = provider === 'direct' && downloadUrl.startsWith('/');
  const safeTitle = title.trim() || 'Embedded PDF Document';

  return (
    <>
      <figure
        data-testid="blog-pdf-embed"
        className="rounded-xl bg-[#070B12] border border-[#E2EEFF]/14 overflow-hidden"
      >
        {/* Top Document Header Bar */}
        <div className="px-4 py-3 border-b border-[#E2EEFF]/10 bg-white/[0.025] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent/15 border border-accent/25 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-accent-soft" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#F8FAFC] truncate">{safeTitle}</div>
              <div className="font-mono text-[11px] text-[#94A3B8] truncate">
                PDF Document · {sourceLabel}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="PDF viewer height"
              className="hidden sm:inline-flex items-center rounded-lg bg-canvas-surface border border-[#E2EEFF]/12 p-0.5"
            >
              {(
                [
                  { id: 'compact', label: 'Compact' },
                  { id: 'standard', label: 'Standard' },
                  { id: 'tall', label: 'Tall' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setSizePreset(preset.id)}
                  aria-pressed={sizePreset === preset.id}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    sizePreset === preset.id
                      ? 'bg-accent text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              title="Open fullscreen PDF viewer"
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-canvas-surface hover:bg-white/[0.08] border border-[#E2EEFF]/14 text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
              <span className="hidden md:inline">Fullscreen</span>
            </button>

            <a
              href={downloadUrl}
              download={isSameOriginDirect ? true : undefined}
              target={isSameOriginDirect ? undefined : '_blank'}
              rel={isSameOriginDirect ? undefined : 'noopener noreferrer'}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-canvas-surface hover:bg-white/[0.08] border border-[#E2EEFF]/14 text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
              <span>Download</span>
            </a>

            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Open</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Embedded PDF Viewer Frame */}
        <div className="bg-[#0E1522] w-full">
          <iframe
            src={embedUrl}
            title={safeTitle}
            loading="lazy"
            referrerPolicy="no-referrer"
            className={`w-full border-0 block ${HEIGHT_PRESET_CLASS[sizePreset]}`}
          />
        </div>

        {/* Fallback Footer Strip for Mobile / Strict Browser PDF Settings */}
        <figcaption className="px-4 py-2.5 border-t border-[#E2EEFF]/10 bg-white/[0.02] flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <span>PDF not displaying inline on your device?</span>
          <div className="inline-flex items-center gap-3">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-soft hover:text-white underline underline-offset-4 transition-colors"
            >
              Open in new tab
            </a>
            <a
              href={downloadUrl}
              download={isSameOriginDirect ? true : undefined}
              target={isSameOriginDirect ? undefined : '_blank'}
              rel={isSameOriginDirect ? undefined : 'noopener noreferrer'}
              className="text-accent-soft hover:text-white underline underline-offset-4 transition-colors"
            >
              Download PDF
            </a>
          </div>
        </figcaption>
      </figure>

      {/* Fullscreen PDF Modal */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={safeTitle}
          onClick={() => setIsFullscreen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-6xl rounded-2xl bg-[#070B12] border border-[#E2EEFF]/16 overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="px-4 sm:px-5 py-3 border-b border-[#E2EEFF]/12 bg-white/[0.03] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-accent-soft shrink-0" aria-hidden="true" />
                <span className="text-sm font-semibold text-[#F8FAFC] truncate">{safeTitle}</span>
                <span className="hidden sm:inline font-mono text-[11px] text-[#94A3B8]">
                  · {sourceLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={downloadUrl}
                  download={isSameOriginDirect ? true : undefined}
                  target={isSameOriginDirect ? undefined : '_blank'}
                  rel={isSameOriginDirect ? undefined : 'noopener noreferrer'}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-canvas-surface hover:bg-white/[0.08] border border-[#E2EEFF]/14 text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  Download
                </a>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  Open
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  aria-label="Close fullscreen PDF viewer"
                  className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[#F8FAFC] inline-flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <iframe
              src={embedUrl}
              title={`${safeTitle} (Fullscreen)`}
              referrerPolicy="no-referrer"
              className="w-full h-[80vh] border-0 bg-[#0E1522] block"
            />
          </div>
        </div>
      )}
    </>
  );
}
