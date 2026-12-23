import { useEffect, useMemo, useState, type MouseEvent, type ReactNode } from 'react';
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

interface NothingCadHomeProps {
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

const CAD_SUBSYSTEMS: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Modules' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'mobility', label: 'Mobility' },
];

function formatGlyphClock(): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '12:00';
  }
}

function CadRegistrationFrame({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative border border-line bg-surface-card ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 9 9"
        className="pointer-events-none absolute -top-[5px] -left-[5px] w-[9px] h-[9px] text-ink-muted/60"
      >
        <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 9 9"
        className="pointer-events-none absolute -top-[5px] -right-[5px] w-[9px] h-[9px] text-ink-muted/60"
      >
        <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 9 9"
        className="pointer-events-none absolute -bottom-[5px] -left-[5px] w-[9px] h-[9px] text-ink-muted/60"
      >
        <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 9 9"
        className="pointer-events-none absolute -bottom-[5px] -right-[5px] w-[9px] h-[9px] text-ink-muted/60"
      >
        <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="1" />
      </svg>
      {children}
    </div>
  );
}

export function NothingCadHome({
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
}: NothingCadHomeProps) {
  const [glyphTime, setGlyphTime] = useState(() => formatGlyphClock());
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setGlyphTime(formatGlyphClock());
    }, 15_000);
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
      data-testid="nothing-cad-home"
      className="pt-6 pb-20 sm:pt-10 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">
        {/* Transparent CAD Blueprint Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <CadRegistrationFrame className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line font-mono text-xs text-ink-muted tabular-nums">
                <span>CAD · 47.6062° N, 122.3321° W</span>
                <span className="font-time text-base text-ink tracking-wider">SEA {glyphTime}</span>
              </div>

              <p className="font-mono text-xs text-accent-soft">{settings.heroEyebrow}</p>

              <h1 className="text-[clamp(2rem,3.7vw,3.25rem)] font-bold leading-[1.1] text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>

              <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[50ch]">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[44px] px-6 py-2.5 rounded-[3px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-[3px] text-sm font-medium text-ink inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.heroSecondaryCta}
                </a>
              </div>

              <div className="pt-4 border-t border-line font-mono text-xs text-ink-muted flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
                <span className="text-ink">Mobile Service</span>
                <span aria-hidden="true">·</span>
                <span>${settings.hourlyRate}/hr Labor</span>
                <span aria-hidden="true">·</span>
                <span>{settings.warrantyDays}d Warranty</span>
                <span aria-hidden="true">·</span>
                <span>{settings.phoneDisplay}</span>
              </div>
            </div>
          </CadRegistrationFrame>

          <CadRegistrationFrame className="lg:col-span-6 flex flex-col justify-between overflow-hidden">
            <div className="relative aspect-[16/10] lg:aspect-auto lg:flex-1 min-h-[270px] w-full overflow-hidden bg-surface-well">
              <SafeImage
                src={resolveHeroImageSrc(settings.heroImageUrl)}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                fallbackTitle="Rain City Scooter · Transparent Hardware Assembly"
                loading="eager"
                fetchPriority="high"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent"
                aria-hidden="true"
              />
            </div>

            <div className="border-t border-line px-5 py-4 bg-surface-inset flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-[11px] text-accent-soft">
                  {settings.studioKicker}
                </div>
                <div className="text-sm font-semibold text-ink truncate">
                  {settings.studioHeadline}
                </div>
              </div>
              <span className="font-mono text-xs text-ink-muted whitespace-nowrap shrink-0">
                {settings.hoursShort}
              </span>
            </div>
          </CadRegistrationFrame>
        </div>

        {/* Transparent Subsystem Service Matrix */}
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-xs text-accent-soft">01. Hardware Subsystem Modules</p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                Service Packages &amp; Component Diagnostics
              </h2>
            </div>

            <div
              role="group"
              aria-label="Filter hardware subsystem modules"
              className="flex flex-wrap items-center gap-1.5"
            >
              {CAD_SUBSYSTEMS.map((sub) => {
                const isActive = activeCategory === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectCategory(sub.id)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-[3px] font-mono text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'os-cta-glow font-semibold'
                        : 'border border-line bg-surface-card text-ink-secondary hover:text-ink hover:border-line-strong'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleServices.map((service, idx) => {
              const isSelected = selectedServiceIds.includes(service.id);
              const moduleCode = `MOD-${String(idx + 1).padStart(2, '0')}`;
              return (
                <div
                  key={service.id}
                  className={`border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isSelected
                      ? 'border-accent bg-surface-raised'
                      : 'border-line bg-surface-card hover:border-line-strong'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                      <span className={isSelected ? 'text-accent-soft font-semibold' : 'text-ink-muted'}>
                        {moduleCode} · {formatDuration(service.durationMinutes)}
                      </span>
                      <span className="font-semibold text-ink text-sm">
                        {formatServicePrice(service)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                      }
                      className="text-left text-base sm:text-lg font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                    >
                      {service.title}
                    </button>

                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                      {service.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
                    <span className="font-mono text-[11px] text-ink-muted truncate">
                      {service.includes.slice(0, 2).join(' · ')}
                    </span>

                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleService(service.id)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-[3px] font-mono text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

          {/* Active Dispatch Telemetry Bar */}
          <CadRegistrationFrame className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-inset">
            <div className="font-mono text-xs text-ink-secondary tabular-nums">
              Active Modules:{' '}
              <strong className="text-ink">{estimate.selectedServices.length}</strong> · Est.
              Subtotal: <strong className="text-ink">{estimate.estimatedLaborLabel}</strong> · Deposit:{' '}
              <strong className="text-ink">$0</strong>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="/pricing"
                onClick={(e) => go(e, '/pricing')}
                className="font-mono text-xs text-ink-secondary hover:text-ink whitespace-nowrap"
              >
                Full Spec Table →
              </a>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[38px] px-4 py-1.5 rounded-[3px] font-mono text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Book Mobile Unit
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </CadRegistrationFrame>
        </div>

        {/* Firmware & Diagnostic Blueprints + Workshop Technical Bulletins */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <CadRegistrationFrame className="p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                <span className="text-accent-soft">02.A · Fault Matrix</span>
                <span>
                  {errorStats.total} Codes · {errorStats.brands} Brands
                </span>
              </div>
              <h3 className="text-xl font-semibold text-ink">
                Dashboard Error Code Blueprints
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Pinpoint hall-sensor, brake-switch, throttle-voltage, and BMS communication errors
                with verified OEM &amp; bench-tested repair procedures.
              </p>
            </div>
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="font-mono text-xs font-semibold text-ink hover:text-accent-soft inline-flex items-center gap-1.5"
            >
              Open Error Code Database
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </CadRegistrationFrame>

          <CadRegistrationFrame className="p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                <span className="text-accent-soft">02.B · Controller Firmware</span>
                <span>
                  {P_SETTINGS_CATALOG.length} Displays · {totalPSettingCodes} Registers
                </span>
              </div>
              <h3 className="text-xl font-semibold text-ink">
                P-Settings &amp; Display Calibration
              </h3>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Step-by-step P-Mode unlock combinations, PINs, wheel-diameter scaling, and voltage
                cutoffs for QS-S4, EY3/EY4, VSETT, Kaabo, and NAMI displays.
              </p>
            </div>
            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="font-mono text-xs font-semibold text-ink hover:text-accent-soft inline-flex items-center gap-1.5"
            >
              Open P-Settings Reference
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </CadRegistrationFrame>
        </div>

        {latestPosts.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono text-xs text-accent-soft">03. Field Bulletins</p>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Seattle Workshop Dispatches &amp; Rider Proof
                </h2>
              </div>
              <div className="flex items-center gap-4 font-mono text-xs">
                <a
                  href="/reviews"
                  onClick={(e) => go(e, '/reviews')}
                  className="text-ink-muted hover:text-ink whitespace-nowrap"
                >
                  Reviews →
                </a>
                <a
                  href="/blog"
                  onClick={(e) => go(e, '/blog')}
                  className="text-accent-soft hover:text-ink whitespace-nowrap"
                >
                  All Bulletins →
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestPosts.map((post, idx) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => go(e, `/blog/${post.slug}`)}
                  className="group border border-line bg-surface-card hover:border-line-strong p-5 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                      DOC-{String(idx + 1).padStart(2, '0')} · {BLOG_CATEGORY_META[post.category].label}{' '}
                      · {formatBlogDate(post.publishedAt)}
                    </div>
                    <h3 className="text-base font-semibold text-ink group-hover:text-accent-soft leading-snug transition-colors">
                      {post.title}
                    </h3>
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-3">
                      {post.summary}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-accent-soft inline-flex items-center gap-1">
                    Read Bulletin
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {homeSnippets.length > 0 && (
          <CadRegistrationFrame className="p-6 space-y-5">
            {homeSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface={snippetSurface}
              />
            ))}
          </CadRegistrationFrame>
        )}

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </section>
  );
}
