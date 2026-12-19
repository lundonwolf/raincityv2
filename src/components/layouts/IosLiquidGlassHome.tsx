import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Plus, Search, Wrench } from 'lucide-react';
import {
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../../data/scooterData';
import type { AppRoute } from '../../types/routes';
import {
  filterBlogPosts,
  formatBlogDate,
  type BlogPostRecord,
} from '../../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../../utils/codeSnippets';
import type { ErrorCodeRecord } from '../../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../../utils/heroImageAssets';
import { getTotalPSettingCodeCount } from '../../utils/pSettingsDb';
import {
  calculateRepairEstimate,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface IosLiquidGlassHomeProps {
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

type PrismBackdropId = 'daylight' | 'puget' | 'alpine';

const PRISM_BACKDROPS: ReadonlyArray<{
  id: PrismBackdropId;
  label: string;
  lightGradient: string;
  darkGradient: string;
}> = [
  {
    id: 'daylight',
    label: 'Daylight Prism',
    lightGradient:
      'bg-[radial-gradient(circle_at_14%_16%,rgba(110,196,255,0.42),transparent_46%),radial-gradient(circle_at_84%_12%,rgba(167,184,255,0.38),transparent_44%),radial-gradient(circle_at_54%_82%,rgba(120,232,222,0.28),transparent_52%)]',
    darkGradient:
      'bg-[radial-gradient(circle_at_14%_16%,rgba(0,119,255,0.28),transparent_46%),radial-gradient(circle_at_84%_12%,rgba(99,102,241,0.24),transparent_44%),radial-gradient(circle_at_54%_82%,rgba(20,184,166,0.18),transparent_52%)]',
  },
  {
    id: 'puget',
    label: 'Puget Mist',
    lightGradient:
      'bg-[radial-gradient(circle_at_18%_22%,rgba(125,211,252,0.38),transparent_50%),radial-gradient(circle_at_82%_26%,rgba(134,239,172,0.24),transparent_46%),radial-gradient(circle_at_48%_85%,rgba(147,197,253,0.34),transparent_52%)]',
    darkGradient:
      'bg-[radial-gradient(circle_at_18%_22%,rgba(14,165,233,0.26),transparent_50%),radial-gradient(circle_at_82%_26%,rgba(16,185,129,0.18),transparent_46%),radial-gradient(circle_at_48%_85%,rgba(37,99,235,0.22),transparent_52%)]',
  },
  {
    id: 'alpine',
    label: 'Alpine Ice',
    lightGradient:
      'bg-[radial-gradient(circle_at_22%_14%,rgba(186,230,253,0.48),transparent_48%),radial-gradient(circle_at_78%_18%,rgba(224,231,255,0.46),transparent_48%),radial-gradient(circle_at_60%_80%,rgba(165,243,252,0.32),transparent_52%)]',
    darkGradient:
      'bg-[radial-gradient(circle_at_22%_14%,rgba(56,189,248,0.24),transparent_48%),radial-gradient(circle_at_78%_18%,rgba(129,140,248,0.22),transparent_48%),radial-gradient(circle_at_60%_80%,rgba(34,211,238,0.18),transparent_52%)]',
  },
];

const CATEGORY_TABS: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Repairs' },
  { id: 'packages', label: 'Tune-Up Packages' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & BMS' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function IosLiquidGlassHome({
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
}: IosLiquidGlassHomeProps) {
  const [backdropId, setBackdropId] = useState<PrismBackdropId>('daylight');
  const [faultQuery, setFaultQuery] = useState('');

  const isLight = isLightThemePaletteId(settings.colorPalette);
  const activeBackdrop =
    PRISM_BACKDROPS.find((item) => item.id === backdropId) ?? PRISM_BACKDROPS[0];

  const activeServices = useMemo(
    () =>
      services
        .filter((s) => s.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [services],
  );

  const visibleServices = useMemo(
    () =>
      activeCategory === 'all'
        ? activeServices
        : activeServices.filter((s) => s.category === activeCategory),
    [activeCategory, activeServices],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const filteredFaults = useMemo(() => {
    const published = errorCodes.filter((item) => item.status === 'published');
    const q = faultQuery.trim().toLowerCase();
    if (!q) return published.slice(0, 6);
    return published
      .filter(
        (item) =>
          item.code.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.symptoms.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [errorCodes, faultQuery]);

  const recentPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const heroSnippets = useMemo(
    () => getEnabledSnippetsForPlacement(codeSnippets, 'home_section'),
    [codeSnippets],
  );

  const totalPSettingsCount = useMemo(() => getTotalPSettingCodeCount(), []);
  const heroImageSrc = resolveHeroImageSrc(settings.heroImageUrl);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  const glassSurfaceClass = isLight
    ? 'bg-white/64 backdrop-blur-2xl border border-white/85 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.96),0_18px_44px_-18px_rgba(12,48,116,0.14)]'
    : 'bg-slate-900/62 backdrop-blur-2xl border border-white/18 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22),0_20px_48px_-18px_rgba(0,0,0,0.55)]';

  const glassControlBarClass = isLight
    ? 'bg-white/52 backdrop-blur-xl border border-white/80 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)]'
    : 'bg-slate-950/52 backdrop-blur-xl border border-white/15 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.16)]';

  return (
    <div
      data-testid="ios-liquid-glass-home"
      className="relative overflow-hidden pb-16"
    >
      {/* Optical Refractive Atmosphere Layer */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          isLight ? activeBackdrop.lightGradient : activeBackdrop.darkGradient
        }`}
      />

      <div className="relative max-w-[1240px] mx-auto px-5 sm:px-8 pt-7 sm:pt-10 space-y-10">
        {/* Atmospheric Prism Environment & Live Activity Estimate Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <span className="font-semibold text-ink">Greater Seattle Mobile Repair</span>
            <span aria-hidden="true">·</span>
            <span>$0 Doorstep Travel Fee</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{settings.warrantyDays}-Day Warranty</span>
          </div>

          <div
            role="group"
            aria-label="Optical glass atmosphere"
            className={`inline-flex items-center gap-1 p-1 rounded-full ${glassControlBarClass}`}
          >
            {PRISM_BACKDROPS.map((item) => {
              const active = item.id === backdropId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBackdropId(item.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? isLight
                        ? 'bg-white/95 text-slate-950 shadow-sm font-semibold'
                        : 'bg-white/20 text-white shadow-sm font-semibold'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hero Glass Stage */}
        <section className={`rounded-[30px] p-6 sm:p-9 lg:p-11 ${glassSurfaceClass}`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-medium text-ink-secondary">
                  {settings.heroEyebrow} · {settings.hoursShort}
                </p>
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-ink leading-[1.08] [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-[60ch]">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="os-cta-glow px-6 py-3 rounded-full text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-transform active:scale-[0.99]"
                  >
                    <span>{settings.heroPrimaryCta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/pricing')}
                    className={`px-5 py-3 rounded-full text-sm font-semibold text-ink whitespace-nowrap shrink-0 cursor-pointer transition-colors ${glassControlBarClass} hover:border-accent/40`}
                  >
                    {settings.heroSecondaryCta}
                  </button>
                </div>

                {/* Refractive Live Activity Repair Capsule */}
                <div
                  className={`rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 ${glassControlBarClass}`}
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-medium text-ink-muted">
                      Active Repair Estimate ·{' '}
                      <span className="tabular-nums font-semibold text-ink">
                        {estimate.selectedServices.length}{' '}
                        {estimate.selectedServices.length === 1 ? 'service' : 'services'}
                      </span>{' '}
                      selected
                    </div>
                    <div className="text-sm font-semibold text-ink tabular-nums">
                      {estimate.estimatedLaborLabel}
                      <span className="text-ink-muted font-normal">
                        {' '}
                        · Est. {formatDuration(estimate.estimatedMinutes)} · $0 travel
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-accent text-white whitespace-nowrap shrink-0 cursor-pointer hover:opacity-95 transition-opacity"
                  >
                    Schedule Visit
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="relative flex-1 min-h-[270px] rounded-[22px] overflow-hidden border border-white/60 shadow-inner">
                <SafeImage
                  src={heroImageSrc}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-5 text-white">
                  <div className="text-xs text-white/80">
                    {settings.studioKicker} · ${settings.hourlyRate}/hr bench rate
                  </div>
                  <div className="text-sm sm:text-base font-semibold mt-0.5 leading-snug">
                    {settings.studioHeadline}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {heroSnippets.length > 0 && (
          <div className="space-y-4">
            {heroSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface={isLight ? 'light' : 'dark'}
              />
            ))}
          </div>
        )}

        {/* Optical Glass Service Lenses */}
        <section aria-labelledby="liquid-glass-services-heading" className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2
                id="liquid-glass-services-heading"
                className="text-2xl sm:text-3xl font-bold tracking-tight text-ink [text-wrap:balance]"
              >
                Doorstep Repair Catalog
              </h2>
              <p className="text-sm text-ink-secondary">
                Select one or more services to update your live doorstep repair estimate.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter repair services by category"
              className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl ${glassControlBarClass}`}
            >
              {CATEGORY_TABS.map((tab) => {
                const selected = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectCategory(tab.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      selected
                        ? isLight
                          ? 'bg-white/95 text-slate-950 shadow-sm font-semibold'
                          : 'bg-white/20 text-white shadow-sm font-semibold'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleServices.map((service) => {
              const isSelected = selectedServiceIds.includes(service.id);
              return (
                <article
                  key={service.id}
                  className={`rounded-[24px] p-6 flex flex-col justify-between gap-5 transition-transform duration-150 ${glassSurfaceClass} ${
                    isSelected ? 'ring-2 ring-accent/70' : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-xs text-ink-muted">
                        {service.index}. {service.categoryLabel} ·{' '}
                        {service.mode === 'mobile' ? 'Doorstep Van' : 'Workshop Pickup'}
                      </span>
                      <span className="text-base font-bold text-ink tabular-nums whitespace-nowrap shrink-0">
                        {formatServicePrice(service)}
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-ink leading-snug">
                      {service.title}
                    </h3>

                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {service.summary}
                    </p>

                    {service.includes.length > 0 && (
                      <ul className="pt-1 space-y-1.5 text-xs text-ink-secondary border-t border-line/60">
                        {service.includes.slice(0, 3).map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span className="text-accent font-semibold" aria-hidden="true">
                              ·
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-ink-muted tabular-nums">
                      Est. {formatDuration(service.durationMinutes)}
                    </span>

                    <div className="flex items-center gap-2">
                      {onInspectService && (
                        <button
                          type="button"
                          onClick={() => onInspectService(service.id)}
                          className="px-3 py-1.5 rounded-full text-xs font-medium text-ink-secondary hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Details
                        </button>
                      )}
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToggleService(service.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-accent text-white'
                            : `${glassControlBarClass} text-ink hover:border-accent/50`
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Selected</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add Repair</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Refractive Diagnostics & Field Dispatches */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className={`lg:col-span-7 rounded-[26px] p-6 sm:p-8 space-y-5 ${glassSurfaceClass}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
                  Fault Code &amp; P-Settings Lens
                </h2>
                <p className="text-xs text-ink-secondary mt-0.5">
                  <span className="tabular-nums">{errorCodes.length}</span> fault codes ·{' '}
                  <span className="tabular-nums">{totalPSettingsCount}</span> P-settings indexed
                </p>
              </div>

              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
              >
                Open Full Reference →
              </a>
            </div>

            <div className="relative">
              <label htmlFor="ios-glass-fault-search" className="sr-only">
                Search scooter fault codes
              </label>
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="ios-glass-fault-search"
                type="search"
                value={faultQuery}
                onChange={(e) => setFaultQuery(e.target.value)}
                placeholder="Filter by code or brand (e.g. E10, Segway, Brake, BMS)..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-2xl text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/50 ${glassControlBarClass}`}
              />
            </div>

            <div className="divide-y divide-line/60">
              {filteredFaults.length === 0 ? (
                <p className="py-6 text-sm text-ink-muted text-center">
                  No matching fault codes for &ldquo;{faultQuery}&rdquo;.
                </p>
              ) : (
                filteredFaults.map((fault) => (
                  <div
                    key={fault.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-ink">
                        <span className="font-mono tabular-nums text-accent">{fault.code}</span> ·{' '}
                        {fault.title}
                      </div>
                      <div className="text-xs text-ink-secondary">
                        {fault.brand} · {fault.estimatedRepair}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('/book')}
                      className="text-xs font-semibold text-ink hover:text-accent whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
                    >
                      Book Fix →
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`lg:col-span-5 rounded-[26px] p-6 sm:p-8 flex flex-col justify-between gap-6 ${glassSurfaceClass}`}>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold tracking-tight text-ink">
                  Seattle Bench Dispatches
                </h2>
                <Wrench className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              </div>

              <div className="divide-y divide-line/60">
                {recentPosts.map((post) => (
                  <article key={post.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs text-ink-muted">
                      {post.category} · {formatBlogDate(post.publishedAt)} · {post.readTimeMinutes} min read
                    </div>
                    <h3 className="text-sm font-semibold text-ink leading-snug">
                      <a
                        href={`/blog/${post.slug}`}
                        onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                        className="hover:text-accent transition-colors"
                      >
                        {post.title}
                      </a>
                    </h3>
                  </article>
                ))}
              </div>
            </div>

            <div className={`rounded-2xl p-4 space-y-2 ${glassControlBarClass}`}>
              <div className="text-xs font-semibold text-ink">
                Supported Brands Across Seattle
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                {settings.supportedBrands.slice(0, 8).join(' · ')}
              </p>
            </div>
          </div>
        </section>

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
