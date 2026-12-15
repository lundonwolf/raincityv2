import { Fragment, useEffect, useMemo, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Lightbulb,
  ListTree,
  ShieldAlert,
  X,
  ZoomIn,
} from 'lucide-react';
import type { AppRoute } from '../types/routes';
import { normalizeRoute } from '../types/routes';
import { resolveBlogCoverImage } from '../utils/blogCoverAssets';
import {
  parseBlogBlocks,
  parseInlineTokens,
  type BlogCalloutVariant,
  type BlogChecklistItem,
  type BlogContentBlock,
  type BlogImageItem,
  type InlineTextToken,
  type TableColumnAlignment,
} from '../utils/blogUtils';
import { BlogPdfEmbed } from './BlogPdfEmbed';

interface BlogArticleBodyProps {
  content: string;
  onNavigate?: (route: AppRoute) => void;
}

interface LightboxState {
  items: BlogImageItem[];
  index: number;
}

function renderInlineTokens(
  tokens: InlineTextToken[],
  onNavigate?: (route: AppRoute) => void,
) {
  return tokens.map((token, idx) => {
    switch (token.type) {
      case 'bold':
        return (
          <strong key={idx} className="font-semibold text-[#F8FAFC]">
            {renderInlineTokens(token.children, onNavigate)}
          </strong>
        );

      case 'italic':
        return (
          <em key={idx} className="italic text-[#E2E8F0]">
            {renderInlineTokens(token.children, onNavigate)}
          </em>
        );

      case 'underline':
        return (
          <u key={idx} className="underline decoration-accent-soft/80 underline-offset-4 text-[#F8FAFC]">
            {renderInlineTokens(token.children, onNavigate)}
          </u>
        );

      case 'strike':
        return (
          <del key={idx} className="line-through text-[#94A3B8]">
            {renderInlineTokens(token.children, onNavigate)}
          </del>
        );

      case 'highlight':
        return (
          <mark
            key={idx}
            className="rounded px-1.5 py-0.5 bg-accent/22 text-[#F8FAFC] font-medium"
          >
            {renderInlineTokens(token.children, onNavigate)}
          </mark>
        );

      case 'code':
        return (
          <code
            key={idx}
            className="font-mono text-[0.875em] tabular-nums text-accent-soft bg-white/[0.06] border border-[#E2EEFF]/12 rounded px-1.5 py-0.5"
          >
            {token.value}
          </code>
        );

      case 'kbd':
        return (
          <kbd
            key={idx}
            className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded-md bg-[#111827] border border-[#E2EEFF]/25 border-b-2 font-mono text-[0.8em] font-semibold text-[#F8FAFC] shadow-xs align-baseline"
          >
            {token.value}
          </kbd>
        );

      case 'sup':
        return (
          <sup key={idx} className="text-[0.75em] font-mono text-[#E2E8F0]">
            {token.value}
          </sup>
        );

      case 'sub':
        return (
          <sub key={idx} className="text-[0.75em] font-mono text-[#E2E8F0]">
            {token.value}
          </sub>
        );

      case 'link': {
        const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
          if (!token.external && token.href.startsWith('/') && onNavigate) {
            event.preventDefault();
            onNavigate(normalizeRoute(token.href));
          }
        };
        return (
          <a
            key={idx}
            href={token.href}
            onClick={handleClick}
            target={token.external ? '_blank' : undefined}
            rel={token.external ? 'noopener noreferrer' : undefined}
            className="text-accent-soft hover:text-[#F8FAFC] underline decoration-accent-soft/50 underline-offset-4 transition-colors inline-flex items-baseline gap-1"
          >
            <span>{renderInlineTokens(token.children, onNavigate)}</span>
            {token.external && (
              <ExternalLink className="w-3 h-3 inline shrink-0 self-center" aria-hidden="true" />
            )}
          </a>
        );
      }

      case 'text':
      default:
        return <Fragment key={idx}>{token.value}</Fragment>;
    }
  });
}

function renderInline(text: string, onNavigate?: (route: AppRoute) => void) {
  return renderInlineTokens(parseInlineTokens(text), onNavigate);
}

function ResilientPhoto({
  item,
  aspectClass,
  onOpen,
}: {
  item: BlogImageItem;
  aspectClass: string;
  onOpen: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveBlogCoverImage(item.src, item.alt, item.alt);

  return (
    <figure className="space-y-2">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Inspect photo: ${resolved.alt}`}
        className={`group relative block w-full overflow-hidden rounded-xl border border-[#E2EEFF]/12 bg-[#070B12] ${aspectClass} text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
      >
        {failed ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center bg-gradient-to-br from-[#0F172A] via-[#0B1220] to-[#05080F]">
            <ImageIcon className="w-5 h-5 text-accent-soft" aria-hidden="true" />
            <span className="text-xs text-[#94A3B8] line-clamp-2">{resolved.alt}</span>
          </div>
        ) : (
          <img
            src={resolved.src}
            alt={resolved.alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        )}
        <span className="absolute right-2.5 bottom-2.5 w-8 h-8 rounded-lg bg-[#05080F]/80 border border-white/15 text-[#F8FAFC] flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </span>
      </button>
      {item.caption && (
        <figcaption className="text-xs text-[#94A3B8] leading-snug">
          {item.caption}
        </figcaption>
      )}
    </figure>
  );
}

function InteractiveChecklist({
  items,
  onNavigate,
}: {
  items: BlogChecklistItem[];
  onNavigate?: (route: AppRoute) => void;
}) {
  const [checkedMap, setCheckedMap] = useState<boolean[]>(() => items.map((item) => item.checked));

  useEffect(() => {
    setCheckedMap(items.map((item) => item.checked));
  }, [items]);

  const completedCount = checkedMap.filter(Boolean).length;

  return (
    <div className="rounded-xl bg-canvas-elevated border border-[#E2EEFF]/12 p-4 sm:p-5 space-y-3 max-w-[68ch]">
      <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#94A3B8]">
        <span>Interactive Checklist</span>
        <span className="tabular-nums text-accent-soft">
          {completedCount} / {items.length} checked
        </span>
      </div>
      <ul className="space-y-2.5">
        {items.map((item, idx) => {
          const isChecked = checkedMap[idx] ?? item.checked;
          return (
            <li key={idx}>
              <label className="flex items-start gap-3 cursor-pointer select-none group">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() =>
                    setCheckedMap((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                  }
                  className="mt-1 w-4 h-4 rounded accent-[var(--cockpit-accent)] cursor-pointer shrink-0"
                />
                <span
                  className={`text-sm sm:text-[15px] leading-relaxed transition-colors ${
                    isChecked
                      ? 'line-through text-[#64748B]'
                      : 'text-[#E2E8F0] group-hover:text-white'
                  }`}
                >
                  {renderInline(item.text, onNavigate)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CollapsibleBlock({
  summary,
  defaultOpen,
  blocks,
  tocHeadings,
  onNavigate,
  onOpenLightbox,
}: {
  summary: string;
  defaultOpen: boolean;
  blocks: BlogContentBlock[];
  tocHeadings: { id: string; level: 2 | 3; text: string }[];
  onNavigate?: (route: AppRoute) => void;
  onOpenLightbox: (state: LightboxState) => void;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl bg-canvas-elevated border border-[#E2EEFF]/14 overflow-hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[48px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <span className="text-sm sm:text-[15px] font-semibold text-[#F8FAFC]">
          {renderInline(summary, onNavigate)}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-accent-soft shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {isOpen && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[#E2EEFF]/10 space-y-4">
          <BlogBlockList
            blocks={blocks}
            tocHeadings={tocHeadings}
            onNavigate={onNavigate}
            onOpenLightbox={onOpenLightbox}
          />
        </div>
      )}
    </div>
  );
}

function CodeBlockCard({ language, lines }: { language?: string; lines: string[] }) {
  const [copied, setCopied] = useState(false);
  const raw = lines.join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be blocked in restricted contexts
    }
  };

  return (
    <div className="rounded-xl bg-[#070B12] border border-[#E2EEFF]/12 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-[#E2EEFF]/10 bg-white/[0.02]">
        <span className="font-mono text-[11px] text-[#94A3B8]">
          {language ? language.toUpperCase() : 'SPECS / CODE'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[28px] px-2 py-1 rounded-md hover:bg-white/[0.07] text-[11px] font-mono text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-accent-soft" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-4 sm:p-5 overflow-x-auto font-mono text-xs sm:text-[13px] leading-relaxed text-[#E2E8F0] tabular-nums">
        <code>{raw}</code>
      </pre>
    </div>
  );
}

const CALLOUT_STYLES: Record<
  BlogCalloutVariant,
  {
    container: string;
    labelColor: string;
    defaultTitle: string;
    Icon: typeof Info;
  }
> = {
  quote: {
    container: 'bg-white/[0.03] border-[#E2EEFF]/14',
    labelColor: 'text-[#94A3B8]',
    defaultTitle: 'Workshop Note',
    Icon: Info,
  },
  note: {
    container: 'bg-white/[0.04] border-[#E2EEFF]/16',
    labelColor: 'text-[#CBD5E1]',
    defaultTitle: 'Note',
    Icon: Info,
  },
  tip: {
    container: 'bg-accent/[0.09] border-accent/35',
    labelColor: 'text-accent-soft',
    defaultTitle: 'Shop Tip',
    Icon: Lightbulb,
  },
  warning: {
    container: 'bg-amber-500/[0.08] border-amber-400/35',
    labelColor: 'text-amber-300',
    defaultTitle: 'Caution',
    Icon: AlertTriangle,
  },
  danger: {
    container: 'bg-rose-500/[0.09] border-rose-400/35',
    labelColor: 'text-rose-300',
    defaultTitle: 'Safety Warning',
    Icon: ShieldAlert,
  },
};

function alignmentClass(align: TableColumnAlignment): string {
  if (align === 'right') return 'text-right';
  if (align === 'center') return 'text-center';
  return 'text-left';
}

function BlogBlockList({
  blocks,
  tocHeadings,
  onNavigate,
  onOpenLightbox,
}: {
  blocks: BlogContentBlock[];
  tocHeadings: { id: string; level: 2 | 3; text: string }[];
  onNavigate?: (route: AppRoute) => void;
  onOpenLightbox: (state: LightboxState) => void;
}) {
  return (
    <>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'toc': {
            if (tocHeadings.length === 0) return null;
            return (
              <nav
                key={index}
                aria-label="Table of contents"
                className="rounded-xl bg-canvas-elevated border border-[#E2EEFF]/12 p-4 sm:p-5 space-y-2.5 max-w-[68ch]"
              >
                <div className="flex items-center gap-2 font-mono text-xs text-accent-soft">
                  <ListTree className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>On This Page</span>
                </div>
                <ol className="space-y-1.5 text-sm">
                  {tocHeadings.map((heading) => (
                    <li
                      key={heading.id}
                      className={heading.level === 3 ? 'pl-4 text-xs text-[#94A3B8]' : 'text-[#E2E8F0]'}
                    >
                      <a
                        href={`#${heading.id}`}
                        className="hover:text-accent-soft transition-colors underline-offset-4 hover:underline"
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            );
          }

          case 'hr':
            return <hr key={index} className="border-t border-[#E2EEFF]/12 my-6" />;

          case 'h2':
            return (
              <h2
                key={index}
                id={block.id}
                className="scroll-mt-24 text-xl sm:text-2xl font-semibold tracking-tight text-[#F8FAFC] pt-4 first:pt-0 text-balance max-w-[68ch]"
              >
                {renderInline(block.text, onNavigate)}
              </h2>
            );

          case 'h3':
            return (
              <h3
                key={index}
                id={block.id}
                className="scroll-mt-24 text-base sm:text-lg font-semibold tracking-tight text-[#EEF4FF] pt-2 first:pt-0 max-w-[68ch]"
              >
                {renderInline(block.text, onNavigate)}
              </h3>
            );

          case 'h4':
            return (
              <h4
                key={index}
                id={block.id}
                className="scroll-mt-24 text-sm sm:text-[15px] font-semibold text-[#E2E8F0] pt-1 first:pt-0 max-w-[68ch]"
              >
                {renderInline(block.text, onNavigate)}
              </h4>
            );

          case 'paragraph':
            return (
              <p key={index} className="text-[#CBD5E1] max-w-[68ch]">
                {renderInline(block.text, onNavigate)}
              </p>
            );

          case 'ul':
            return (
              <ul
                key={index}
                className="space-y-2.5 pl-5 list-disc marker:text-accent-soft max-w-[68ch]"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {renderInline(item, onNavigate)}
                  </li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol
                key={index}
                className="space-y-2.5 pl-5 list-decimal marker:font-mono marker:text-accent-soft marker:text-sm max-w-[68ch]"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {renderInline(item, onNavigate)}
                  </li>
                ))}
              </ol>
            );

          case 'checklist':
            return (
              <InteractiveChecklist
                key={index}
                items={block.items}
                onNavigate={onNavigate}
              />
            );

          case 'table':
            return (
              <div
                key={index}
                className="rounded-xl border border-[#E2EEFF]/12 bg-[#070B12] overflow-x-auto"
              >
                <table className="w-full min-w-[460px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2EEFF]/12 bg-white/[0.03]">
                      {block.headers.map((header, colIdx) => (
                        <th
                          key={colIdx}
                          scope="col"
                          className={`px-4 py-3 font-mono text-xs font-semibold text-[#EEF4FF] whitespace-nowrap ${alignmentClass(
                            block.alignments[colIdx] ?? 'left',
                          )}`}
                        >
                          {renderInline(header, onNavigate)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2EEFF]/8">
                    {block.rows.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-white/[0.02] transition-colors">
                        {row.map((cell, colIdx) => (
                          <td
                            key={colIdx}
                            className={`px-4 py-3 text-[#CBD5E1] tabular-nums align-top ${alignmentClass(
                              block.alignments[colIdx] ?? 'left',
                            )}`}
                          >
                            {renderInline(cell, onNavigate)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'details':
            return (
              <CollapsibleBlock
                key={index}
                summary={block.summary}
                defaultOpen={block.defaultOpen}
                blocks={block.blocks}
                tocHeadings={tocHeadings}
                onNavigate={onNavigate}
                onOpenLightbox={onOpenLightbox}
              />
            );

          case 'image':
            return (
              <div key={index} className="max-w-[740px]">
                <ResilientPhoto
                  item={{ src: block.src, alt: block.alt, caption: block.caption }}
                  aspectClass="aspect-[16/10]"
                  onOpen={() =>
                    onOpenLightbox({
                      items: [{ src: block.src, alt: block.alt, caption: block.caption }],
                      index: 0,
                    })
                  }
                />
              </div>
            );

          case 'gallery':
            return (
              <div
                key={index}
                className={`grid grid-cols-1 gap-4 ${
                  block.columns === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {block.items.map((item, imgIdx) => (
                  <ResilientPhoto
                    key={`${item.src}-${imgIdx}`}
                    item={item}
                    aspectClass="aspect-[4/3]"
                    onOpen={() => onOpenLightbox({ items: block.items, index: imgIdx })}
                  />
                ))}
              </div>
            );

          case 'columns':
            return (
              <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-canvas-elevated border border-[#E2EEFF]/12 p-5 space-y-3">
                  <BlogBlockList
                    blocks={block.left}
                    tocHeadings={tocHeadings}
                    onNavigate={onNavigate}
                    onOpenLightbox={onOpenLightbox}
                  />
                </div>
                <div className="rounded-xl bg-canvas-elevated border border-[#E2EEFF]/12 p-5 space-y-3">
                  <BlogBlockList
                    blocks={block.right}
                    tocHeadings={tocHeadings}
                    onNavigate={onNavigate}
                    onOpenLightbox={onOpenLightbox}
                  />
                </div>
              </div>
            );

          case 'specs':
            return (
              <dl
                key={index}
                className={`grid grid-cols-1 sm:grid-cols-2 ${
                  block.items.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                } gap-3 rounded-xl bg-canvas-elevated border border-[#E2EEFF]/12 p-4 sm:p-5`}
              >
                {block.items.map((spec, specIdx) => (
                  <div key={specIdx} className="space-y-1">
                    <dt className="font-mono text-[11px] text-[#94A3B8]">{spec.label}</dt>
                    <dd className="text-sm font-semibold text-[#F8FAFC] tabular-nums">
                      {renderInline(spec.value, onNavigate)}
                    </dd>
                  </div>
                ))}
              </dl>
            );

          case 'codeblock':
            return <CodeBlockCard key={index} language={block.language} lines={block.lines} />;

          case 'callout': {
            const style = CALLOUT_STYLES[block.variant];
            const IconComponent = style.Icon;
            const headingText = block.title || (block.variant === 'quote' ? undefined : style.defaultTitle);
            return (
              <aside
                key={index}
                className={`rounded-xl border p-4 sm:p-5 space-y-2.5 text-sm text-[#E2E8F0] leading-relaxed ${style.container}`}
              >
                {headingText && (
                  <div className={`flex items-center gap-2 font-mono text-xs font-semibold ${style.labelColor}`}>
                    <IconComponent className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{headingText}</span>
                  </div>
                )}
                {block.blocks.length > 0 ? (
                  <div className="space-y-2.5">
                    <BlogBlockList
                      blocks={block.blocks}
                      tocHeadings={tocHeadings}
                      onNavigate={onNavigate}
                      onOpenLightbox={onOpenLightbox}
                    />
                  </div>
                ) : (
                  <p>{renderInline(block.text, onNavigate)}</p>
                )}
              </aside>
            );
          }

          case 'video':
            return (
              <figure key={index} className="space-y-2">
                <div className="rounded-xl overflow-hidden border border-[#E2EEFF]/12 bg-[#070B12] aspect-video">
                  <iframe
                    src={block.embedUrl}
                    title={block.caption || 'Embedded workshop video'}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                </div>
                {block.caption && (
                  <figcaption className="text-xs text-[#94A3B8]">{block.caption}</figcaption>
                )}
              </figure>
            );

          case 'button': {
            const handleBtnClick = (event: MouseEvent<HTMLAnchorElement>) => {
              if (!block.external && block.href.startsWith('/') && onNavigate) {
                event.preventDefault();
                onNavigate(normalizeRoute(block.href));
              }
            };
            return (
              <div key={index} className="pt-1">
                <a
                  href={block.href}
                  onClick={handleBtnClick}
                  target={block.external ? '_blank' : undefined}
                  rel={block.external ? 'noopener noreferrer' : undefined}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>{block.label}</span>
                  {block.external ? (
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  )}
                </a>
              </div>
            );
          }

          case 'pdf':
            return (
              <BlogPdfEmbed
                key={index}
                url={block.url}
                embedUrl={block.embedUrl}
                downloadUrl={block.downloadUrl}
                title={block.title}
                height={block.height}
                provider={block.provider}
                sourceLabel={block.sourceLabel}
              />
            );

          default:
            return null;
        }
      })}
    </>
  );
}

export function BlogArticleBody({ content, onNavigate }: BlogArticleBodyProps) {
  const blocks = useMemo(() => parseBlogBlocks(content), [content]);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const tocHeadings = useMemo(() => {
    const headings: { id: string; level: 2 | 3; text: string }[] = [];
    for (const block of blocks) {
      if (block.type === 'h2') {
        headings.push({ id: block.id, level: 2, text: block.text.replace(/[*_`~+=\[\]]/g, '') });
      } else if (block.type === 'h3') {
        headings.push({ id: block.id, level: 3, text: block.text.replace(/[*_`~+=\[\]]/g, '') });
      }
    }
    return headings;
  }, [blocks]);

  // Keyboard support for fullscreen photo lightbox
  useEffect(() => {
    if (!lightbox) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightbox(null);
      } else if (event.key === 'ArrowRight' && lightbox.items.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null,
        );
      } else if (event.key === 'ArrowLeft' && lightbox.items.length > 1) {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.items.length) % prev.items.length }
            : null,
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox]);

  if (blocks.length === 0) {
    return <p className="text-sm text-[#94A3B8] italic">No article content yet.</p>;
  }

  const activeLightboxItem = lightbox ? lightbox.items[lightbox.index] : null;
  const activeLightboxResolved = activeLightboxItem
    ? resolveBlogCoverImage(
        activeLightboxItem.src,
        activeLightboxItem.alt,
        activeLightboxItem.alt,
      )
    : null;

  return (
    <>
      <div className="space-y-5 text-[15px] sm:text-base leading-[1.72] text-[#CBD5E1]">
        <BlogBlockList
          blocks={blocks}
          tocHeadings={tocHeadings}
          onNavigate={onNavigate}
          onOpenLightbox={setLightbox}
        />
      </div>

      {/* Fullscreen Photo Gallery Lightbox */}
      {lightbox && activeLightboxItem && activeLightboxResolved && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo gallery viewer"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl flex flex-col items-center gap-4"
          >
            <div className="w-full flex items-center justify-between gap-4">
              <div className="font-mono text-xs text-[#CBD5E1] tabular-nums">
                {lightbox.items.length > 1
                  ? `Photo ${lightbox.index + 1} of ${lightbox.items.length}`
                  : 'Photo Viewer'}
              </div>
              <button
                type="button"
                aria-label="Close photo viewer"
                onClick={() => setLightbox(null)}
                className="min-w-[40px] min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                Close
              </button>
            </div>

            <div className="relative w-full flex items-center justify-center">
              {lightbox.items.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index - 1 + prev.items.length) % prev.items.length,
                          }
                        : null,
                    )
                  }
                  className="absolute left-2 sm:left-4 z-10 min-w-[44px] min-h-[44px] rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                </button>
              )}

              <img
                src={activeLightboxResolved.src}
                alt={activeLightboxResolved.alt}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] max-w-full rounded-xl border border-white/15 object-contain bg-[#070B12]"
              />

              {lightbox.items.length > 1 && (
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev ? { ...prev, index: (prev.index + 1) % prev.items.length } : null,
                    )
                  }
                  className="absolute right-2 sm:right-4 z-10 min-w-[44px] min-h-[44px] rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {(activeLightboxItem.caption || activeLightboxItem.alt) && (
              <p className="text-sm text-[#E2E8F0] text-center max-w-2xl">
                {activeLightboxItem.caption || activeLightboxItem.alt}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
