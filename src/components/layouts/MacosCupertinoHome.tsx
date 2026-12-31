import { useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  Check,
  Cpu,
  Plus,
  Search,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';
import {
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
import { DISASSEMBLY_GUIDES_CATALOG } from '../../utils/disassemblyGuides';
import { type ErrorCodeRecord } from '../../utils/errorCodeDb';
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

interface MacosCupertinoHomeProps {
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

const SERVICE_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'packages', label: 'Tune-Up Packages' },
  { id: 'standup', label: 'Stand-Up Scooters' },
  { id: 'electrical', label: 'Battery & Electrical' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function MacosCupertinoHome({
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
}: MacosCupertinoHomeProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeInspectId, setActiveInspectId] = useState<string>(
    () => selectedServiceIds[0] ?? services[0]?.id ?? '',
  );

  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const publishedErrorCodes = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleServices = useMemo(() => {
    const base = normalizedQuery
      ? services.filter((s) => s.active !== false)
      : filterServicesByCategory(services, activeCategory);
    if (!normalizedQuery) return base;
    return base.filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.summary.toLowerCase().includes(normalizedQuery) ||
        s.includes.some((inc) => inc.toLowerCase().includes(normalizedQuery)),
    );
  }, [services, activeCategory, normalizedQuery]);

  const inspectedService = useMemo(
    () =>
      visibleServices.find((s) => s.id === activeInspectId) ??
      services.find((s) => s.id === activeInspectId) ??
      visibleServices[0] ??
      services[0],
    [visibleServices, services, activeInspectId],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="macos-cupertino-home"
      className="pt-8 pb-20 sm:pt-12 sm:pb-24 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">
        {/* Clean Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono text-xs font-medium text-accent-soft tracking-tight">
              {settings.heroEyebrow} · {settings.hoursShort}
            </p>
            <h1 className="text-[clamp(2.25rem,4vw,3.65rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink [text-wrap:balance]">
              {settings.heroHeadline}
            </h1>
            <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[60ch]">
              {settings.heroSubcopy}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/pricing"
              onClick={(e) => go(e, '/pricing')}
              className="os-glass-control min-h-[44px] px-4 py-2.5 rounded-full text-sm font-semibold text-ink inline-flex items-center whitespace-nowrap shrink-0"
            >
              View All Pricing
            </a>
            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[44px] px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {settings.heroPrimaryCta}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Interactive Service Browser & Estimate Builder */}
        <div className="rounded-[20px] bg-surface-card border border-line shadow-sm overflow-hidden">
          {/* Header & Search Bar */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-line bg-surface-inset/70 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-semibold text-ink tracking-tight">
                Seattle Mobile Repair Services
              </h2>
              <p className="text-xs text-ink-muted tabular-nums">
                Select one or more services to build a labor estimate · ${settings.hourlyRate}/hr
                general labor · {settings.warrantyDays}-day warranty
              </p>
            </div>

            <div className="relative w-full sm:w-[270px] flex items-center rounded-full bg-surface-card border border-line px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-ink-muted shrink-0 mr-2" aria-hidden="true" />
              <label htmlFor="home-service-search-input" className="sr-only">
                Search repair services
              </label>
              <input
                id="home-service-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search repairs & services..."
                className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="text-ink-muted hover:text-ink ml-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* 3-Column Service Selector: Categories + Service List + Details */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[430px]">
            {/* Left Categories & Guides Sidebar */}
            <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-line bg-surface-inset/45 p-3.5 flex flex-col justify-between gap-5">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <div className="px-2.5 text-[11px] font-semibold text-ink-muted">
                    Categories
                  </div>
                  <div className="flex lg:flex-col flex-wrap gap-1">
                    {SERVICE_CATEGORIES.map((cat) => {
                      const active = !normalizedQuery && activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setSearchQuery('');
                            onSelectCategory(cat.id);
                          }}
                          className={`min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-medium text-left flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'os-cta-glow font-semibold'
                              : 'text-ink-secondary hover:bg-surface-card hover:text-ink'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1 hidden lg:block pt-3 border-t border-line">
                  <div className="px-2.5 text-[11px] font-semibold text-ink-muted mb-1">
                    Repair Resources
                  </div>
                  <a
                    href="/blog/error-codes"
                    onClick={(e) => go(e, '/blog/error-codes')}
                    className="min-h-[34px] px-2.5 py-1.5 rounded-[10px] text-xs font-medium text-ink-secondary hover:bg-surface-card hover:text-ink flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Cpu className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      Error Code Lookup
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {publishedErrorCodes.length}
                    </span>
                  </a>
                  <a
                    href="/blog/p-settings"
                    onClick={(e) => go(e, '/blog/p-settings')}
                    className="min-h-[34px] px-2.5 py-1.5 rounded-[10px] text-xs font-medium text-ink-secondary hover:bg-surface-card hover:text-ink flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sliders className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      P-Settings Guide
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {totalPSettingCodes}
                    </span>
                  </a>
                  <a
                    href="/blog/disassembly-guides"
                    onClick={(e) => go(e, '/blog/disassembly-guides')}
                    className="min-h-[34px] px-2.5 py-1.5 rounded-[10px] text-xs font-medium text-ink-secondary hover:bg-surface-card hover:text-ink flex items-center justify-between"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Wrench className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      Disassembly Guides
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {DISASSEMBLY_GUIDES_CATALOG.length}
                    </span>
                  </a>
                </div>
              </div>
            </aside>

            {/* Center Service List */}
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-line divide-y divide-line max-h-[460px] overflow-y-auto">
              {visibleServices.map((svc) => {
                const isSelected = selectedServiceIds.includes(svc.id);
                const isInspected = inspectedService?.id === svc.id;
                return (
                  <div
                    key={svc.id}
                    className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isInspected ? 'bg-surface-inset/75' : 'hover:bg-surface-inset/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveInspectId(svc.id)}
                      className="text-left min-w-0 flex-1 space-y-0.5 cursor-pointer"
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-semibold text-ink truncate">
                          {svc.title}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
                          {formatDuration(svc.durationMinutes)}
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary line-clamp-1">{svc.summary}</p>
                    </button>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                        {formatServicePrice(svc)}
                      </span>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setActiveInspectId(svc.id);
                          onToggleService(svc.id);
                        }}
                        className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                          isSelected
                            ? 'os-cta-glow font-semibold'
                            : 'bg-surface-inset border border-line text-ink-secondary hover:text-ink'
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

              {visibleServices.length === 0 && (
                <div className="p-8 text-center space-y-2">
                  <p className="text-sm text-ink-secondary">
                    No repair services match &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="px-3.5 py-1.5 rounded-full border border-line bg-surface-inset text-xs font-medium cursor-pointer"
                  >
                    Clear Search
                  </button>
                </div>
              )}
            </div>

            {/* Right Service Details Pane */}
            {inspectedService && (
              <div className="lg:col-span-4 p-5 bg-surface-card flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-accent-soft">
                      {inspectedService.categoryLabel} ·{' '}
                      {inspectedService.mode === 'mobile' ? 'Mobile Service' : 'Mobile / Pickup'}
                    </div>
                    <h3 className="text-lg font-semibold text-ink tracking-tight">
                      {inspectedService.title}
                    </h3>
                    <div className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {formatServicePrice(inspectedService)} ·{' '}
                      {formatDuration(inspectedService.durationMinutes)}
                    </div>
                  </div>

                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {inspectedService.summary}
                  </p>

                  <div className="space-y-2 pt-3 border-t border-line">
                    <div className="text-xs font-semibold text-ink">What&apos;s Included</div>
                    <ul className="space-y-1.5 text-xs text-ink-secondary">
                      {inspectedService.includes.map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <Check
                            className="w-3.5 h-3.5 text-eco shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                  <button
                    type="button"
                    onClick={() => onToggleService(inspectedService.id)}
                    className="flex-1 min-h-[38px] px-3.5 py-2 rounded-full border border-line bg-surface-inset text-xs font-semibold text-ink hover:border-line-strong whitespace-nowrap cursor-pointer"
                  >
                    {selectedServiceIds.includes(inspectedService.id)
                      ? 'Remove from Estimate'
                      : 'Add to Estimate'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onInspectService
                        ? onInspectService(inspectedService.id)
                        : onNavigate('/pricing')
                    }
                    className="min-h-[38px] px-3 py-2 rounded-full text-xs font-medium text-accent-soft hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Full Details →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Estimate Summary Bar */}
          <div className="px-5 py-3.5 border-t border-line bg-surface-inset/70 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-ink-secondary tabular-nums">
              <strong className="text-ink">{estimate.selectedServices.length}</strong> selected ·
              Estimated labor <strong className="text-ink">{estimate.estimatedLaborLabel}</strong> ·{' '}
              {settings.warrantyDays}-day warranty
            </div>
            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[36px] px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Continue to Booking
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Workshop Notes Cards */}
        {latestPosts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-accent-soft">Workshop Notes</p>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Recent Seattle Repair Guides
                </h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="text-xs font-semibold text-accent-soft hover:underline whitespace-nowrap"
              >
                All Articles →
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                    className="group rounded-[22px] bg-surface-card border border-line overflow-hidden shadow-sm hover:border-line-strong transition-all flex flex-col"
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden bg-surface-inset">
                      <SafeImage
                        src={cover.src}
                        alt={cover.alt}
                        fallbackTitle={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="text-[11px] text-ink-muted tabular-nums">
                          {BLOG_CATEGORY_META[post.category].label} ·{' '}
                          {formatBlogDate(post.publishedAt)}
                        </div>
                        <h3 className="text-base font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2 transition-colors">
                          {post.title}
                        </h3>
                        <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {post.summary}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-accent-soft inline-flex items-center gap-1">
                        Read Note
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {homeSnippets.length > 0 && (
          <div className="rounded-[22px] bg-surface-card border border-line p-5 sm:p-7 space-y-5">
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
