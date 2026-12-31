import { useMemo, type MouseEvent } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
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
import {
  calculateRepairEstimate,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface MujiCalmHomeProps {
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

const CATALOG_TABS: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Services' },
  { id: 'packages', label: 'Tune-Ups' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & Wiring' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function MujiCalmHome({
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
}: MujiCalmHomeProps) {
  const activeServices = useMemo(
    () => services.filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder),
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

  const featuredFaults = useMemo(
    () => errorCodes.filter((item) => item.status === 'published').slice(0, 4),
    [errorCodes],
  );

  const recentPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const heroSnippets = useMemo(
    () => getEnabledSnippetsForPlacement(codeSnippets, 'home_section'),
    [codeSnippets],
  );

  const heroImageSrc = resolveHeroImageSrc(settings.heroImageUrl);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <div data-testid="muji-calm-home" className="pb-16 pt-8 sm:pt-12">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8 space-y-14">
        {/* Quiet Editorial Opener */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-mono tracking-[0.14em] uppercase text-ink-muted">
              {settings.heroEyebrow}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-ink leading-[1.12] [text-wrap:balance]">
              {settings.heroHeadline}
            </h1>
            <p className="text-base text-ink-secondary leading-relaxed max-w-xl">
              {settings.heroSubcopy}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="os-cta-glow px-6 py-3 rounded-[4px] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <span>{settings.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className="text-sm font-medium text-ink underline underline-offset-4 hover:text-accent transition-colors cursor-pointer"
              >
                {settings.heroSecondaryCta}
              </button>
            </div>

            <ol className="pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-ink-secondary">
              <li className="space-y-1">
                <div className="font-mono text-ink-muted">01</div>
                <div className="font-medium text-ink">Select repairs</div>
                <div>Clear flat-rate packages or ${settings.hourlyRate}/hr labor.</div>
              </li>
              <li className="space-y-1">
                <div className="font-mono text-ink-muted">02</div>
                <div className="font-medium text-ink">Pick a time window</div>
                <div>Mobile service across Greater Seattle.</div>
              </li>
              <li className="space-y-1">
                <div className="font-mono text-ink-muted">03</div>
                <div className="font-medium text-ink">Pay after testing</div>
                <div>Backed by our {settings.warrantyDays}-day guarantee.</div>
              </li>
            </ol>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="h-[280px] sm:h-[380px] rounded-[4px] overflow-hidden border border-line">
              <SafeImage
                src={heroImageSrc}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={settings.heroImageAlt}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted font-mono">
              <span>{settings.studioHeadline}</span>
              <span>
                {settings.hoursShort} · {settings.phoneDisplay}
              </span>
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
                surface={isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark'}
              />
            ))}
          </div>
        )}

        {/* Calm Craft Repair Directory */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 className="text-2xl font-semibold text-ink tracking-tight">Repair Directory</h2>
              <p className="text-sm text-ink-secondary mt-1">
                Choose the items you need to build an instant mobile labor estimate.
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Filter service directory"
              className="flex items-center gap-4 overflow-x-auto"
            >
              {CATALOG_TABS.map((tab) => {
                const active = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onSelectCategory(tab.id)}
                    className={`pb-1 text-xs font-medium whitespace-nowrap shrink-0 border-b transition-colors cursor-pointer ${
                      active
                        ? 'border-ink text-ink font-semibold'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
            {visibleServices.map((service) => {
              const isSelected = selectedServiceIds.includes(service.id);
              return (
                <article
                  key={service.id}
                  className="pb-6 border-b border-line flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-base font-semibold text-ink">{service.title}</h3>
                      <span className="font-mono text-sm font-semibold text-ink tabular-nums shrink-0">
                        {formatServicePrice(service)}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-ink-muted">
                      {service.categoryLabel} · Est. {formatDuration(service.durationMinutes)}
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed">{service.summary}</p>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    {onInspectService ? (
                      <button
                        type="button"
                        onClick={() => onInspectService(service.id)}
                        className="text-xs text-ink-muted hover:text-ink underline underline-offset-4 cursor-pointer"
                      >
                        See checklist
                      </button>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onToggleService(service.id)}
                      className={`px-3.5 py-1.5 rounded-[4px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isSelected
                          ? 'os-cta-glow'
                          : 'border border-line-strong text-ink hover:border-ink'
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
                          <span>Select</span>
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Inline Quiet Estimate Summary Strip */}
          <div className="bg-surface border border-line rounded-[4px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-xs font-mono text-ink-muted">
                Current Estimate ({estimate.selectedServices.length}{' '}
                {estimate.selectedServices.length === 1 ? 'item' : 'items'} · Est.{' '}
                {formatDuration(estimate.estimatedMinutes)})
              </div>
              <div className="text-xl font-semibold text-ink tabular-nums">
                {estimate.estimatedLaborLabel}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="os-cta-glow px-6 py-3 rounded-[4px] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Continue to Booking</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Quiet Two-Column Reference Section */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-4 border-t border-line">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">
                Error Code Reference ({errorCodes.length})
              </h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs text-ink-secondary hover:text-ink underline underline-offset-4"
              >
                Browse all codes
              </a>
            </div>
            <div className="divide-y divide-line">
              {featuredFaults.map((fault) => (
                <div key={fault.id} className="py-3 flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-semibold text-accent mr-2">
                      {fault.code}
                    </span>
                    <span className="text-sm text-ink">{fault.title}</span>
                  </div>
                  <span className="text-xs text-ink-muted shrink-0">{fault.brand}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">Care &amp; Repair Notes</h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs text-ink-secondary hover:text-ink underline underline-offset-4"
              >
                Read guides
              </a>
            </div>
            <div className="divide-y divide-line">
              {recentPosts.map((post) => (
                <article key={post.id} className="py-3 flex items-baseline justify-between gap-4">
                  <h3 className="text-sm font-medium text-ink">
                    <a
                      href={`/blog/${post.slug}`}
                      onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                      className="hover:underline"
                    >
                      {post.title}
                    </a>
                  </h3>
                  <span className="font-mono text-[11px] text-ink-muted shrink-0">
                    {formatBlogDate(post.publishedAt)}
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
