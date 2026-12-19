import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Cpu, Plus, Search, Sliders, X } from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../../data/scooterData';
import type { AppRoute } from '../../types/routes';
import { resolveBlogCoverImage } from '../../utils/blogCoverAssets';
import {
  BLOG_CATEGORY_META,
  filterBlogPosts,
  formatBlogDate,
  type BlogPostRecord,
} from '../../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../../utils/codeSnippets';
import {
  getErrorCodeBrandStats,
  type ErrorCodeRecord,
} from '../../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../../utils/heroImageAssets';
import { P_SETTINGS_CATALOG, getTotalPSettingCodeCount } from '../../utils/pSettingsDb';
import {
  calculateRepairEstimate,
  filterServicesByCategory,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface LinearOsHomeProps {
  services: ScooterService[];
  settings: SiteSettings;
  codeSnippets?: CodeSnippetRecord[];
  blogPosts?: BlogPostRecord[];
  errorCodes?: ErrorCodeRecord[];
  selectedServiceIds: string[];
  activeCategory: ServiceCategory;
  onSelectCategory: (category: ServiceCategory) => void;
  onInspectService?: (serviceId: string) => void;
  onToggleService: (serviceId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const COMMAND_CATEGORIES: readonly { id: ServiceCategory; label: string; keyHint: string }[] = [
  { id: 'all', label: 'All', keyHint: '1' },
  { id: 'packages', label: 'Packages', keyHint: '2' },
  { id: 'standup', label: 'Stand-Up', keyHint: '3' },
  { id: 'electrical', label: 'Electrical', keyHint: '4' },
  { id: 'mobility', label: 'Mobility', keyHint: '5' },
];

export function LinearOsHome({
  services,
  settings,
  codeSnippets = [],
  blogPosts = [],
  errorCodes = [],
  selectedServiceIds,
  activeCategory,
  onSelectCategory,
  onInspectService,
  onToggleService,
  onNavigate,
}: LinearOsHomeProps) {
  const [commandQuery, setCommandQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  // Keyboard shortcuts: '/' focuses quick filter; '1'-'5' switch category when not typing in an input
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;

      if (event.key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      const matched = COMMAND_CATEGORIES.find((c) => c.keyHint === event.key);
      if (matched) {
        onSelectCategory(matched.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onSelectCategory]);

  const publishedErrorCodes = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );

  const normalizedQuery = commandQuery.trim().toLowerCase();

  const matchingServices = useMemo(() => {
    const base = normalizedQuery
      ? services.filter((s) => s.active !== false)
      : filterServicesByCategory(services, activeCategory);
    if (!normalizedQuery) return base.slice(0, 6);
    return base
      .filter(
        (s) =>
          s.title.toLowerCase().includes(normalizedQuery) ||
          s.summary.toLowerCase().includes(normalizedQuery) ||
          s.includes.some((item) => item.toLowerCase().includes(normalizedQuery)),
      )
      .slice(0, 5);
  }, [services, activeCategory, normalizedQuery]);

  const matchingFaultCodes = useMemo(() => {
    if (!normalizedQuery) return [];
    return publishedErrorCodes
      .filter(
        (code) =>
          code.code.toLowerCase().includes(normalizedQuery) ||
          code.brand.toLowerCase().includes(normalizedQuery) ||
          code.title.toLowerCase().includes(normalizedQuery) ||
          code.subsystem.toLowerCase().includes(normalizedQuery),
      )
      .slice(0, 4);
  }, [publishedErrorCodes, normalizedQuery]);

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const errorBrandCount = useMemo(
    () => getErrorCodeBrandStats(publishedErrorCodes).length,
    [publishedErrorCodes],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="linear-os-home"
      className="pt-6 pb-20 sm:pt-12 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-8 sm:space-y-12">
        {/* Linear / Raycast Workspace Hero + Interactive Quick-Filter Command Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between gap-7 py-1">
            <div className="space-y-4">
              <p className="font-mono text-xs text-accent-soft">
                {settings.heroEyebrow}
              </p>
              <h1 className="text-[clamp(2.15rem,3.9vw,3.5rem)] font-semibold leading-[1.07] tracking-[-0.025em] text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[48ch]">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[44px] px-5 py-2.5 rounded-[9px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="os-glass-control min-h-[44px] px-4 py-2.5 rounded-[9px] text-sm font-medium text-ink inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.heroSecondaryCta}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-ink-muted tabular-nums">
                <span className="text-eco">$0 Travel Fee</span>
                <span aria-hidden="true">·</span>
                <span>${settings.hourlyRate}/hr Labor</span>
                <span aria-hidden="true">·</span>
                <span>{settings.warrantyDays}-Day Warranty</span>
                <span aria-hidden="true">·</span>
                <span>$0 Upfront</span>
              </div>
            </div>
          </div>

          {/* Interactive Command & Quick-Dispatch Workspace Panel */}
          <div className="lg:col-span-7 os-glass rounded-[14px] overflow-hidden flex flex-col justify-between">
            <div>
              {/* Command Search Input Bar */}
              <div className="px-4 py-3.5 border-b border-line flex items-center gap-3 bg-surface-inset">
                <Search className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
                <label htmlFor="linear-os-command-search" className="sr-only">
                  Search repair services or scooter error codes
                </label>
                <input
                  id="linear-os-command-search"
                  ref={searchInputRef}
                  type="text"
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  placeholder="Filter services or fault codes (e.g. tire, brake, E14, Ninebot)..."
                  className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none min-w-0"
                />
                {commandQuery ? (
                  <button
                    type="button"
                    aria-label="Clear search query"
                    onClick={() => setCommandQuery('')}
                    className="p-1 rounded-[6px] text-ink-muted hover:text-ink cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd className="hidden sm:inline-block px-2 py-0.5 rounded-[5px] border border-line bg-surface-raised font-mono text-[11px] text-ink-muted">
                    /
                  </kbd>
                )}
              </div>

              {/* Category Segmented Bar with Keycap Hints */}
              <div
                role="group"
                aria-label="Filter repair categories"
                className="px-4 py-2.5 border-b border-line flex flex-wrap items-center gap-1.5 bg-surface-card"
              >
                {COMMAND_CATEGORIES.map((cat) => {
                  const isActive = !normalizedQuery && activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setCommandQuery('');
                        onSelectCategory(cat.id);
                      }}
                      className={`min-h-[30px] px-2.5 py-1 rounded-[7px] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-surface-raised text-ink border border-accent/50 font-semibold'
                          : 'text-ink-muted hover:text-ink border border-transparent'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className="font-mono text-[10px] text-ink-muted/80">{cat.keyHint}</span>
                    </button>
                  );
                })}
              </div>

              {/* Live Command Results List */}
              <div className="divide-y divide-line max-h-[340px] overflow-y-auto">
                {matchingServices.map((service) => {
                  const isSelected = selectedServiceIds.includes(service.id);
                  return (
                    <div
                      key={service.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectService
                                ? onInspectService(service.id)
                                : onNavigate('/pricing')
                            }
                            className="text-left text-sm font-medium text-ink hover:text-accent-soft truncate transition-colors cursor-pointer"
                          >
                            {service.title}
                          </button>
                          <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
                            {formatDuration(service.durationMinutes)}
                          </span>
                        </div>
                        <p className="text-xs text-ink-muted truncate">{service.summary}</p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                          {formatServicePrice(service)}
                        </span>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onToggleService(service.id)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-[7px] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            isSelected
                              ? 'os-cta-glow font-semibold'
                              : 'os-glass-control text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Added
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              Add
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {matchingFaultCodes.map((fault) => (
                  <a
                    key={fault.id}
                    href="/blog/error-codes"
                    onClick={(e) => go(e, '/blog/error-codes')}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-surface-raised/60 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-accent-soft tabular-nums">
                          {fault.brand} {fault.code}
                        </span>
                        <span aria-hidden="true" className="text-ink-muted">
                          ·
                        </span>
                        <span className="font-medium text-ink truncate">{fault.title}</span>
                      </div>
                      <p className="text-xs text-ink-muted truncate">{fault.summary || fault.symptoms}</p>
                    </div>
                    <span className="font-mono text-[11px] text-accent-soft whitespace-nowrap shrink-0">
                      Fault DB →
                    </span>
                  </a>
                ))}

                {matchingServices.length === 0 && matchingFaultCodes.length === 0 && (
                  <div className="px-4 py-8 text-center space-y-2">
                    <p className="text-sm text-ink-secondary">
                      No matching service or fault code for &ldquo;{commandQuery}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setCommandQuery('')}
                      className="os-glass-control px-3 py-1.5 rounded-[7px] text-xs font-medium cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Command Deck Footer Dispatch Tray */}
            <div className="px-4 py-3 border-t border-line bg-surface-inset flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-xs text-ink-secondary tabular-nums">
                Queue: <strong className="text-ink">{estimate.selectedServices.length}</strong> ·{' '}
                Est. <strong className="text-ink">{estimate.estimatedLaborLabel}</strong>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="text-xs font-mono text-ink-muted hover:text-ink px-2 py-1 whitespace-nowrap"
                >
                  All Pricing
                </a>
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[34px] px-3.5 py-1.5 rounded-[7px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  Book Selected
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Subpixel Asymmetric Bento Grid: Studio Stage + Diagnostic Consoles */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 os-glass rounded-[14px] overflow-hidden relative min-h-[290px] flex flex-col justify-end">
            <SafeImage
              src={resolveHeroImageSrc(settings.heroImageUrl)}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
              fallbackTitle="Rain City Scooter · Mobile Dispatch Van"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
              aria-hidden="true"
            />
            <div className="relative p-5 sm:p-7 space-y-1.5">
              <div className="font-mono text-xs text-white/75">
                {settings.studioKicker} · {settings.hoursShort}
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
                {settings.studioHeadline}
              </h2>
              <p className="text-xs sm:text-sm text-white/80">
                {settings.dispatchPolicyNote} · {settings.phoneDisplay}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="group os-glass os-glass-card-hover rounded-[14px] p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-accent-soft">
                    <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                    Fault Telemetry DB
                  </span>
                  <span>
                    {publishedErrorCodes.length} Codes · {errorBrandCount} Brands
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-ink group-hover:text-accent-soft transition-colors">
                  Instant Dashboard Error Lookup
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  Search verified manual codes and field-tested controller, hall-sensor, brake-lever,
                  and battery faults across 16 scooter brands.
                </p>
              </div>
              <span className="text-xs font-mono font-medium text-accent-soft inline-flex items-center gap-1">
                Open Error Database
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>

            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="group os-glass os-glass-card-hover rounded-[14px] p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-accent-soft">
                    <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                    Display Firmware Registers
                  </span>
                  <span>
                    {P_SETTINGS_CATALOG.length} Displays · {totalPSettingCodes} Settings
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-semibold text-ink group-hover:text-accent-soft transition-colors">
                  P-Settings &amp; Unlock Sequences
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  Model-specific button combinations, factory PINs, wheel calibration, and low-voltage
                  cutoff tables for QS-S4, EY3/EY4, VSETT, Kaabo, and NAMI.
                </p>
              </div>
              <span className="text-xs font-mono font-medium text-accent-soft inline-flex items-center gap-1">
                Open P-Settings Guide
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>

        {/* Workshop Guides & Rider Proof Strip */}
        {latestPosts.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-accent-soft">Workshop Changelog &amp; Guides</p>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Seattle Repair Notes &amp; Maintenance Manuals
                </h2>
              </div>
              <div className="flex items-center gap-4 font-mono text-xs">
                <a
                  href="/reviews"
                  onClick={(e) => go(e, '/reviews')}
                  className="text-ink-muted hover:text-ink whitespace-nowrap"
                >
                  Rider Reviews →
                </a>
                <a
                  href="/blog"
                  onClick={(e) => go(e, '/blog')}
                  className="text-accent-soft hover:text-ink whitespace-nowrap"
                >
                  All Guides →
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestPosts.map((post) => {
                const cover = resolveBlogCoverImage(
                  post.coverImageUrl,
                  post.coverImageAlt,
                  post.title,
                );
                return (
                  <a
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    onClick={(e) => go(e, `/blog/${post.slug}`)}
                    className="group os-glass os-glass-card-hover rounded-[12px] overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden bg-surface-well">
                      <SafeImage
                        src={cover.src}
                        alt={cover.alt}
                        fallbackTitle={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                        </div>
                        <h3 className="text-sm sm:text-[15px] font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2 transition-colors">
                          {post.title}
                        </h3>
                        <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {post.summary}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-accent-soft inline-flex items-center gap-1">
                        Read Guide
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {homeSnippets.length > 0 && (
          <div className="os-glass rounded-[14px] p-5 sm:p-7 space-y-5">
            {homeSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface={snippetSurface}
              />
            ))}
          </div>
        )}

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </section>
  );
}
