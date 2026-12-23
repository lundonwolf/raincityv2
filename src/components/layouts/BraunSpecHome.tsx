import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, Check, Plus } from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../../data/scooterData';
import type { AppRoute } from '../../types/routes';
import {
  BLOG_CATEGORY_META,
  filterBlogPosts,
  formatBlogDate,
  type BlogPostRecord,
} from '../../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../../utils/codeSnippets';
import {
  getErrorCodeBrandStats,
  getErrorCodeVerificationStatus,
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

interface BraunSpecHomeProps {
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

const SPEC_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Operations' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'mobility', label: 'Mobility' },
];

function formatSeattleSpecClock(): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '12:00:00';
  }
}

export function BraunSpecHome({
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
}: BraunSpecHomeProps) {
  const [seattleClock, setSeattleClock] = useState(() => formatSeattleSpecClock());
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeattleClock(formatSeattleSpecClock());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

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
    const verified = published.filter((c) => getErrorCodeVerificationStatus(c) === 'verified').length;
    const brands = getErrorCodeBrandStats(published).length;
    return { total: published.length, verified, brands };
  }, [errorCodes]);

  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="braun-spec-home"
      className="pt-4 pb-16 sm:pt-8 sm:pb-24 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-3.5 sm:px-8 space-y-8 sm:space-y-10">
        {/* Exposed 1px Technical Specification Sheet Frame */}
        <div className="border border-line-strong bg-surface-card rounded-[4px] overflow-hidden">
          {/* Specification Masthead Row */}
          <div className="border-b border-line px-4 sm:px-6 py-3 bg-surface-inset flex flex-wrap items-center justify-between gap-3 font-mono text-xs text-ink-secondary tabular-nums">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold text-ink">Spec Sheet RCS-SEA</span>
              <span aria-hidden="true">·</span>
              <span>{settings.heroEyebrow}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span>SEA {seattleClock}</span>
              <span aria-hidden="true">·</span>
              <span>{settings.hoursShort}</span>
            </div>
          </div>

          {/* 2-Column Schematic Hero Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-line items-stretch">
            <div className="lg:col-span-6 p-5 sm:p-8 flex flex-col justify-between gap-7">
              <div className="space-y-4">
                <p className="font-mono text-xs font-medium text-accent-soft">
                  01. Mobile Field Service Specification
                </p>
                <h1 className="text-[clamp(2.1rem,3.8vw,3.45rem)] font-semibold leading-[1.06] tracking-tight text-ink [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[54ch]">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                  <a
                    href="/book"
                    onClick={(e) => go(e, '/book')}
                    className="os-cta-glow min-h-[44px] px-5 py-2.5 rounded-[4px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroPrimaryCta}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <a
                    href="/pricing"
                    onClick={(e) => go(e, '/pricing')}
                    className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-[4px] text-sm font-medium text-ink inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroSecondaryCta}
                  </a>
                </div>

                {/* Schematic Key Metrics Row */}
                <div className="grid grid-cols-3 border border-line rounded-[4px] divide-x divide-line bg-surface-raised font-mono tabular-nums">
                  <div className="p-3">
                    <div className="text-[11px] text-ink-muted">Booking Deposit</div>
                    <div className="text-sm sm:text-base font-semibold text-eco mt-0.5">$0.00</div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-ink-muted">Bench &amp; Van Rate</div>
                    <div className="text-sm sm:text-base font-semibold text-ink mt-0.5">
                      ${settings.hourlyRate}/hr
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-ink-muted">Warranty</div>
                    <div className="text-sm sm:text-base font-semibold text-ink mt-0.5">
                      {settings.warrantyDays} Days
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Schematic Media Plate */}
            <div className="lg:col-span-6 flex flex-col justify-between bg-surface-raised">
              <div className="relative aspect-[16/10] lg:aspect-auto lg:flex-1 min-h-[260px] w-full overflow-hidden bg-surface-well">
                <SafeImage
                  src={resolveHeroImageSrc(settings.heroImageUrl)}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                  fallbackTitle="Rain City Scooter · Field Unit"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <div className="border-t border-line px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-card">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-ink-muted">
                    Fig. 01 · {settings.studioKicker}
                  </div>
                  <div className="text-sm font-semibold text-ink truncate">
                    {settings.studioHeadline}
                  </div>
                </div>
                <span className="font-mono text-xs text-ink-secondary whitespace-nowrap shrink-0 tabular-nums">
                  {settings.phoneDisplay}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Section 02: Tabular Hardware & Labor Specification Ledger */}
        <div className="border border-line-strong bg-surface-card rounded-[4px] overflow-hidden">
          <div className="border-b border-line px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-inset">
            <div>
              <p className="font-mono text-xs font-medium text-accent-soft">
                02. Repair Operations Schedule
              </p>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                Standardized Packages &amp; Flat-Rate Labor
              </h2>
            </div>

            <div
              role="group"
              aria-label="Filter repair operations by category"
              className="flex flex-wrap items-center gap-1"
            >
              {SPEC_CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                const count = filterServicesByCategory(services, cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-[3px] font-mono text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'os-cta-glow font-semibold'
                        : 'bg-surface-raised text-ink-secondary border border-line hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {cat.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-line">
            {visibleServices.map((service, idx) => {
              const isSelected = selectedServiceIds.includes(service.id);
              const specCode = `OP-${String(idx + 1).padStart(2, '0')}`;
              return (
                <div
                  key={service.id}
                  className={`px-4 sm:px-6 py-4 grid grid-cols-1 md:grid-cols-[84px_1fr_auto] gap-3 md:gap-5 items-center transition-colors ${
                    isSelected ? 'bg-surface-raised' : 'hover:bg-surface-raised/60'
                  }`}
                >
                  <div className="font-mono text-xs text-ink-muted tabular-nums flex items-center justify-between md:block">
                    <span>{specCode}</span>
                    <span className="md:hidden font-semibold text-ink">
                      {formatServicePrice(service)}
                    </span>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                        }
                        className="text-left text-sm sm:text-base font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                      >
                        {service.title}
                      </button>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                        · {formatDuration(service.durationMinutes)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed max-w-[68ch]">
                      {service.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <span className="hidden md:inline-block font-mono text-sm font-semibold text-ink tabular-nums min-w-[84px] text-right">
                      {formatServicePrice(service)}
                    </span>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleService(service.id)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-[3px] font-mono text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'os-cta-glow font-semibold'
                          : 'os-glass-control text-ink'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Selected
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Select
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Work Order Summary Strip */}
          <div className="border-t border-line px-4 sm:px-6 py-4 bg-surface-inset flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="font-mono text-xs text-ink-secondary tabular-nums">
              Selected Operations:{' '}
              <strong className="text-ink">{estimate.selectedServices.length}</strong> · Estimated
              Total: <strong className="text-ink">{estimate.estimatedLaborLabel}</strong> · Deposit:{' '}
              <strong className="text-eco">$0</strong>
            </div>
            <div className="flex items-center gap-2.5">
              <a
                href="/pricing"
                onClick={(e) => go(e, '/pricing')}
                className="os-glass-control min-h-[38px] px-3.5 py-1.5 rounded-[3px] font-mono text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Full Rate Sheet
              </a>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[38px] px-4 py-1.5 rounded-[3px] font-mono text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Schedule Dispatch
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Section 03: Technical Reference Manuals & Workshop Bulletins */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 border border-line-strong bg-surface-card rounded-[4px] flex flex-col justify-between divide-y divide-line">
            <div className="p-5 sm:p-6 space-y-1.5 bg-surface-inset">
              <p className="font-mono text-xs font-medium text-accent-soft">
                03. Diagnostic Reference Index
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-ink">
                Controller Faults &amp; P-Settings
              </h2>
            </div>

            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="group p-5 sm:p-6 flex flex-col justify-between gap-3 hover:bg-surface-raised transition-colors flex-1"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                  <span>Manual 03.A · Fault Lookup</span>
                  <span>
                    {errorStats.total} Codes · {errorStats.brands} Brands
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-ink group-hover:text-accent-soft transition-colors">
                  Electric Scooter Error Code Database
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  Cross-referenced OEM manual fault numbers ({errorStats.verified} verified) and
                  field-diagnosed controller, throttle, brake-sensor, and BMS error states.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-ink group-hover:text-accent-soft inline-flex items-center gap-1">
                Open Fault Index
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>

            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="group p-5 sm:p-6 flex flex-col justify-between gap-3 hover:bg-surface-raised transition-colors flex-1"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                  <span>Manual 03.B · Display Programming</span>
                  <span>
                    {P_SETTINGS_CATALOG.length} Platforms · {totalPSettingCodes} Registers
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-ink group-hover:text-accent-soft transition-colors">
                  Model-Specific P-Settings Manual
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  Exact P-Mode key sequences, factory PINs, wheel-diameter calibration, voltage
                  cutoffs, and start-mode parameters for QS-S4, EY3/EY4, VSETT, Kaabo, and NAMI.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-ink group-hover:text-accent-soft inline-flex items-center gap-1">
                Open P-Settings Table
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>

          <div className="lg:col-span-7 border border-line-strong bg-surface-card rounded-[4px] flex flex-col justify-between overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-line bg-surface-inset flex items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-medium text-accent-soft">
                  04. Workshop Technical Notes
                </p>
                <h2 className="text-xl font-semibold tracking-tight text-ink">
                  Seattle Field Guides &amp; Reviews
                </h2>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs">
                <a
                  href="/reviews"
                  onClick={(e) => go(e, '/reviews')}
                  className="text-ink-secondary hover:text-ink whitespace-nowrap"
                >
                  Reviews →
                </a>
                <a
                  href="/blog"
                  onClick={(e) => go(e, '/blog')}
                  className="font-semibold text-accent-soft hover:text-ink whitespace-nowrap"
                >
                  All Notes →
                </a>
              </div>
            </div>

            <div className="divide-y divide-line flex-1 flex flex-col justify-between">
              {latestPosts.map((post, idx) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => go(e, `/blog/${post.slug}`)}
                  className="group p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-raised transition-colors flex-1"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                      Note 04.{idx + 1} · {BLOG_CATEGORY_META[post.category].label} ·{' '}
                      {formatBlogDate(post.publishedAt)}
                    </div>
                    <h3 className="text-base font-semibold text-ink group-hover:text-accent-soft transition-colors">
                      {post.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-secondary line-clamp-2">
                      {post.summary}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-medium text-ink-secondary group-hover:text-accent-soft whitespace-nowrap shrink-0 inline-flex items-center gap-1">
                    Read
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {homeSnippets.length > 0 && (
          <div className="border border-line-strong bg-surface-card rounded-[4px] p-5 sm:p-7 space-y-5">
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
