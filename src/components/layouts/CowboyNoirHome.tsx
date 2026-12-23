import { useMemo, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Plus } from 'lucide-react';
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

interface CowboyNoirHomeProps {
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

const RIDER_PROFILES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Repairs' },
  { id: 'packages', label: 'Tune-Up Packages' },
  { id: 'standup', label: 'Commuter & Tires' },
  { id: 'electrical', label: 'Battery & Motors' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function CowboyNoirHome({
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
}: CowboyNoirHomeProps) {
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
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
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
      data-testid="cowboy-noir-home"
      className="pt-6 pb-20 sm:pt-10 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-12 sm:space-y-16">
        {/* Nocturnal Urban Mobility Showcase Hero + 4-Metric Rider Strip */}
        <div className="space-y-5">
          <div className="rounded-[16px] overflow-hidden border border-line bg-surface-card grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="font-mono text-xs text-accent-soft">
                  {settings.heroEyebrow}
                </p>
                <h1 className="text-[clamp(2.35rem,4.3vw,3.85rem)] font-semibold leading-[1.03] tracking-tight text-ink [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[48ch]">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                  <a
                    href="/book"
                    onClick={(e) => go(e, '/book')}
                    className="os-cta-glow min-h-[48px] px-6 py-3 rounded-[10px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroPrimaryCta}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a
                    href="/pricing"
                    onClick={(e) => go(e, '/pricing')}
                    className="os-glass-control min-h-[48px] px-5 py-3 rounded-[10px] text-sm font-medium text-ink inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroSecondaryCta}
                  </a>
                </div>

                <div className="text-xs text-ink-muted font-mono tabular-nums">
                  {settings.dispatchPolicyNote} · {settings.hoursShort} · {settings.phoneDisplay}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative min-h-[290px] aspect-[16/10] lg:aspect-auto overflow-hidden bg-surface-well">
              <SafeImage
                src={resolveHeroImageSrc(settings.heroImageUrl)}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                fallbackTitle="Rain City Scooter · Nocturnal Seattle Dispatch"
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#0C0E11]/90 via-[#0C0E11]/25 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-5 inset-x-6 space-y-1">
                <div className="font-mono text-xs text-accent-soft">{settings.studioKicker}</div>
                <p className="text-base sm:text-lg font-medium text-white leading-snug">
                  {settings.studioHeadline}
                </p>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Rider Assurance Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-[12px] border border-line bg-surface-card p-4 sm:p-5">
              <div className="font-mono text-[11px] text-ink-muted">Mobile Van Dispatch</div>
              <div className="text-xl sm:text-2xl font-semibold text-accent-soft tabular-nums mt-1">
                Doorstep Service
              </div>
              <div className="text-xs text-ink-secondary mt-0.5">Home, office, or trailhead</div>
            </div>
            <div className="rounded-[12px] border border-line bg-surface-card p-4 sm:p-5">
              <div className="font-mono text-[11px] text-ink-muted">Standard Labor</div>
              <div className="text-xl sm:text-2xl font-semibold text-ink tabular-nums mt-1">
                ${settings.hourlyRate}/hr
              </div>
              <div className="text-xs text-ink-secondary mt-0.5">Flat packages available</div>
            </div>
            <div className="rounded-[12px] border border-line bg-surface-card p-4 sm:p-5">
              <div className="font-mono text-[11px] text-ink-muted">Workmanship</div>
              <div className="text-xl sm:text-2xl font-semibold text-ink tabular-nums mt-1">
                {settings.warrantyDays}-Day Warranty
              </div>
              <div className="text-xs text-ink-secondary mt-0.5">Backed on every repair</div>
            </div>
            <div className="rounded-[12px] border border-line bg-surface-card p-4 sm:p-5">
              <div className="font-mono text-[11px] text-ink-muted">Booking Deposit</div>
              <div className="text-xl sm:text-2xl font-semibold text-eco tabular-nums mt-1">
                $0 Upfront
              </div>
              <div className="text-xs text-ink-secondary mt-0.5">Pay only when complete</div>
            </div>
          </div>
        </div>

        {/* Interactive Rider Repair Configurator + Sticky Visit Summary */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-accent-soft">01. Configure Your Mobile Visit</p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                Select Repairs &amp; Preview Your Estimate
              </h2>
            </div>

            <div
              role="group"
              aria-label="Filter repairs by ride profile"
              className="flex flex-wrap items-center gap-1.5"
            >
              {RIDER_PROFILES.map((profile) => {
                const isActive = activeCategory === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectCategory(profile.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-[8px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'os-cta-glow font-semibold'
                        : 'border border-line bg-surface-card text-ink-secondary hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {profile.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleServices.map((service) => {
                const isSelected = selectedServiceIds.includes(service.id);
                return (
                  <div
                    key={service.id}
                    className={`rounded-[14px] p-5 border flex flex-col justify-between gap-4 transition-colors ${
                      isSelected
                        ? 'border-accent bg-surface-raised'
                        : 'border-line bg-surface-card hover:border-line-strong'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                        <span className="text-ink-muted">{formatDuration(service.durationMinutes)}</span>
                        <span className="text-sm font-semibold text-accent-soft">
                          {formatServicePrice(service)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                        }
                        className="text-left text-base font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                      >
                        {service.title}
                      </button>

                      <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                        {service.summary}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleService(service.id)}
                      className={`w-full min-h-[40px] px-4 py-2 rounded-[9px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'os-cta-glow'
                          : 'os-glass-control text-ink'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Added to Mobile Visit
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Add to Mobile Visit
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Sticky Nocturnal Visit Summary Card */}
            <aside
              aria-label="Mobile repair visit summary"
              className="lg:col-span-4 lg:sticky lg:top-24 rounded-[14px] border border-line-strong bg-surface-card p-6 space-y-5"
            >
              <div className="space-y-1 border-b border-line pb-4">
                <div className="font-mono text-xs text-accent-soft">Mobile Van Build</div>
                <h3 className="text-xl font-semibold text-ink">Your Repair Estimate</h3>
              </div>

              {estimate.selectedServices.length > 0 ? (
                <ul className="space-y-2.5 divide-y divide-line">
                  {estimate.selectedServices.map((item) => (
                    <li
                      key={item.id}
                      className="pt-2.5 first:pt-0 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-ink font-medium truncate">{item.title}</span>
                      <span className="font-mono text-ink-secondary whitespace-nowrap shrink-0 tabular-nums">
                        {formatServicePrice(item)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted leading-relaxed">
                  Select one or more services on the left to build your mobile repair estimate, or
                  continue directly to book an on-site inspection.
                </p>
              )}

              <div className="border-t border-line pt-4 space-y-1.5 font-mono text-xs tabular-nums">
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Upfront Booking Fee</span>
                  <span className="text-eco">$0</span>
                </div>
                <div className="flex items-center justify-between text-sm font-semibold text-ink">
                  <span>Estimated Total</span>
                  <span>{estimate.estimatedLaborLabel}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="w-full os-cta-glow min-h-[44px] px-5 py-2.5 rounded-[9px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  Schedule Mobile Van
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/reviews"
                  onClick={(e) => go(e, '/reviews')}
                  className="w-full os-glass-control min-h-[40px] px-4 py-2 rounded-[9px] text-xs font-medium text-ink inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  Read Verified Seattle Reviews
                </a>
              </div>
            </aside>
          </div>
        </div>

        {/* Road Diagnostics & Nocturnal Workshop Journal */}
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="group rounded-[14px] border border-line bg-surface-card hover:border-line-strong p-6 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                  <span className="text-accent-soft">02.A · Rider Diagnostics</span>
                  <span>
                    {errorStats.total} Codes · {errorStats.brands} Brands
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-ink group-hover:text-accent-soft transition-colors">
                  Dashboard Error Code Lookup
                </h3>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Flashing wrench or beep code on a night commute? Look up verified Segway Ninebot,
                  VSETT, Dualtron, NIU, Apollo, and Kaabo fault codes in seconds.
                </p>
              </div>
              <span className="text-xs font-semibold text-ink group-hover:text-accent-soft inline-flex items-center gap-1.5">
                Search Fault Codes
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>

            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="group rounded-[14px] border border-line bg-surface-card hover:border-line-strong p-6 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                  <span className="text-accent-soft">02.B · Cockpit Tuning</span>
                  <span>
                    {P_SETTINGS_CATALOG.length} Platforms · {totalPSettingCodes} Settings
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold text-ink group-hover:text-accent-soft transition-colors">
                  Cockpit P-Settings Reference
                </h3>
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Dial in kick-start vs zero-start, regenerative braking strength, speedometer wheel
                  size, and battery cutoff thresholds safely.
                </p>
              </div>
              <span className="text-xs font-semibold text-ink group-hover:text-accent-soft inline-flex items-center gap-1.5">
                Open P-Settings Manual
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>

          {latestPosts.length > 0 && (
            <div className="space-y-4 pt-2">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-accent-soft">03. Field Journal</p>
                  <h2 className="text-2xl font-semibold tracking-tight text-ink">
                    Pacific Northwest Wet-Weather &amp; Repair Guides
                  </h2>
                </div>
                <a
                  href="/blog"
                  onClick={(e) => go(e, '/blog')}
                  className="font-mono text-xs text-accent-soft hover:text-ink whitespace-nowrap"
                >
                  All Guides →
                </a>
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
                      className="group rounded-[14px] border border-line bg-surface-card hover:border-line-strong overflow-hidden flex flex-col transition-colors"
                    >
                      <div className="aspect-[16/9] w-full overflow-hidden bg-surface-well">
                        <SafeImage
                          src={cover.src}
                          alt={cover.alt}
                          fallbackTitle={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {BLOG_CATEGORY_META[post.category].label} ·{' '}
                            {formatBlogDate(post.publishedAt)}
                          </div>
                          <h3 className="text-base font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2 transition-colors">
                            {post.title}
                          </h3>
                          <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                            {post.summary}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-accent-soft inline-flex items-center gap-1">
                          Read Story
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {homeSnippets.length > 0 && (
          <div className="rounded-[14px] border border-line bg-surface-card p-6 space-y-5">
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
