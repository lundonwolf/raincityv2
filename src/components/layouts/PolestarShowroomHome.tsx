import { useMemo, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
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

interface PolestarShowroomHomeProps {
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

const GALLERY_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'mobility', label: 'Mobility' },
];

export function PolestarShowroomHome({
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
}: PolestarShowroomHomeProps) {
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const visibleServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 2),
    [blogPosts],
  );

  const errorStats = useMemo(() => {
    const published = errorCodes.filter((c) => c.status === 'published');
    const brands = getErrorCodeBrandStats(published).length;
    return { total: published.length, brands };
  }, [errorCodes]);

  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="polestar-showroom-home"
      className="pt-8 pb-20 sm:pt-14 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 space-y-16 sm:space-y-24">
        {/* Nordic Mobility Showroom Hero + Full-Width 4-Column Specification Strip */}
        <div className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between gap-8 py-1">
              <div className="space-y-5">
                <p className="text-xs font-medium text-ink-muted">
                  {settings.heroEyebrow}
                </p>
                <h1 className="text-[clamp(2.25rem,4vw,3.65rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-ink [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[46ch]">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[46px] px-6 py-3 rounded-[3px] text-sm font-semibold inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="min-h-[46px] py-3 text-sm font-medium text-ink hover:text-ink-secondary inline-flex items-center gap-2 border-b border-ink pb-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  {settings.heroSecondaryCta}
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between gap-3">
              <div className="relative aspect-[16/10] lg:h-full min-h-[290px] w-full overflow-hidden bg-surface-card border border-line">
                <SafeImage
                  src={resolveHeroImageSrc(settings.heroImageUrl)}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                  fallbackTitle="Rain City Scooter · Nordic Gallery Stage"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                <span>
                  {settings.studioKicker} · {settings.studioHeadline}
                </span>
                <span className="font-mono tabular-nums">{settings.phoneDisplay}</span>
              </div>
            </div>
          </div>

          {/* 4-Column Architectural Specification Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-line py-6 gap-y-6 gap-x-8">
            <div className="space-y-1">
              <div className="font-mono text-[11px] text-ink-muted">01 · Mobile Dispatch</div>
              <div className="text-xl sm:text-2xl font-semibold text-ink tabular-nums">At Your Curb</div>
              <div className="text-xs text-ink-secondary">Greater Seattle curb-side van</div>
            </div>
            <div className="space-y-1">
              <div className="font-mono text-[11px] text-ink-muted">02 · Transparent Rate</div>
              <div className="text-xl sm:text-2xl font-semibold text-ink tabular-nums">
                ${settings.hourlyRate}/hr
              </div>
              <div className="text-xs text-ink-secondary">Flat packages &amp; bench diagnostics</div>
            </div>
            <div className="space-y-1">
              <div className="font-mono text-[11px] text-ink-muted">03 · Coverage</div>
              <div className="text-xl sm:text-2xl font-semibold text-ink tabular-nums">
                {settings.warrantyDays} Days
              </div>
              <div className="text-xs text-ink-secondary">Written workmanship warranty</div>
            </div>
            <div className="space-y-1">
              <div className="font-mono text-[11px] text-ink-muted">04 · Payment Policy</div>
              <div className="text-xl sm:text-2xl font-semibold text-eco tabular-nums">
                $0 Upfront
              </div>
              <div className="text-xs text-ink-secondary">{settings.hoursShort}</div>
            </div>
          </div>
        </div>

        {/* Minimalist Service Programme Ledger */}
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-line pb-5">
            <div className="space-y-1.5">
              <p className="font-mono text-xs text-ink-muted">01. Service Programme</p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                Mobile Maintenance &amp; Diagnostics
              </h2>
            </div>

            <div
              role="group"
              aria-label="Filter service programme"
              className="flex flex-wrap items-center gap-5"
            >
              {GALLERY_CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`pb-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'border-ink text-ink font-semibold'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-line border-b border-line">
            {visibleServices.map((service, idx) => {
              const isSelected = selectedServiceIds.includes(service.id);
              return (
                <div
                  key={service.id}
                  className="py-5 sm:py-6 grid grid-cols-1 md:grid-cols-[52px_1fr_auto] gap-3 md:gap-6 items-start md:items-center"
                >
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                        }
                        className="text-left text-base sm:text-lg font-semibold text-ink hover:text-ink-secondary transition-colors cursor-pointer"
                      >
                        {service.title}
                      </button>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {formatDuration(service.durationMinutes)}
                      </span>
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed max-w-[64ch]">
                      {service.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-5 w-full md:w-auto pt-1 md:pt-0 shrink-0">
                    <span className="font-mono text-sm sm:text-base font-semibold text-ink tabular-nums">
                      {formatServicePrice(service)}
                    </span>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleService(service.id)}
                      className={`min-h-[40px] px-4 py-2 rounded-[3px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'os-cta-glow'
                          : 'border border-line-strong bg-surface-card text-ink hover:bg-surface-raised'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          In Request
                        </>
                      ) : (
                        'Add to Request'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-card border border-line p-5 sm:p-6">
            <div className="text-sm text-ink-secondary tabular-nums">
              Current selection:{' '}
              <strong className="text-ink font-semibold">
                {estimate.selectedServices.length}{' '}
                {estimate.selectedServices.length === 1 ? 'service' : 'services'}
              </strong>{' '}
              · Estimated total{' '}
              <strong className="font-mono text-ink font-semibold">{estimate.estimatedLaborLabel}</strong>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="/reviews"
                onClick={(e) => go(e, '/reviews')}
                className="text-xs font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1 whitespace-nowrap"
              >
                Verified Rider Reviews
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[42px] px-5 py-2.5 rounded-[3px] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                Continue to Booking
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Technical Manuals & Editorial Journal */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-1.5">
              <p className="font-mono text-xs text-ink-muted">02. Technical Documentation</p>
              <h2 className="text-2xl font-semibold tracking-tight text-ink">
                Diagnostics &amp; Calibration
              </h2>
            </div>

            <div className="border-t border-line divide-y divide-line">
              <a
                href="/blog/error-codes"
                onClick={(e) => go(e, '/blog/error-codes')}
                className="group py-6 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs font-mono text-ink-muted tabular-nums">
                  <span>Error Code Archive</span>
                  <span>
                    {errorStats.total} Codes · {errorStats.brands} Makes
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-ink group-hover:text-ink-secondary transition-colors">
                    Dashboard Fault Code Lookup
                  </h3>
                  <ArrowUpRight
                    className="w-4 h-4 text-ink-muted group-hover:text-ink shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Direct OEM fault descriptions and component test steps across Segway Ninebot,
                  Dualtron, VSETT, Apollo, NIU, Kaabo, and Xiaomi.
                </p>
              </a>

              <a
                href="/blog/p-settings"
                onClick={(e) => go(e, '/blog/p-settings')}
                className="group py-6 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs font-mono text-ink-muted tabular-nums">
                  <span>Controller Calibration</span>
                  <span>
                    {P_SETTINGS_CATALOG.length} Displays · {totalPSettingCodes} Codes
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-ink group-hover:text-ink-secondary transition-colors">
                    P-Settings Reference Guide
                  </h3>
                  <ArrowUpRight
                    className="w-4 h-4 text-ink-muted group-hover:text-ink shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Unlock sequences and parameter tables for wheel diameter, battery cutoff voltage,
                  regenerative braking, and soft-start tuning.
                </p>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="font-mono text-xs text-ink-muted">03. Workshop Journal</p>
                <h2 className="text-2xl font-semibold tracking-tight text-ink">
                  Maintenance &amp; Wet-Weather Engineering
                </h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="text-xs font-medium text-ink border-b border-ink pb-0.5 whitespace-nowrap"
              >
                All Articles →
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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
                    className="group flex flex-col gap-3.5"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden bg-surface-card border border-line">
                      <SafeImage
                        src={cover.src}
                        alt={cover.alt}
                        fallbackTitle={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-xs text-ink-muted tabular-nums">
                        {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                      </div>
                      <h3 className="text-base font-semibold text-ink group-hover:text-ink-secondary leading-snug transition-colors">
                        {post.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed line-clamp-2">
                        {post.summary}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {homeSnippets.length > 0 && (
          <div className="border border-line bg-surface-card p-6 space-y-5">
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
