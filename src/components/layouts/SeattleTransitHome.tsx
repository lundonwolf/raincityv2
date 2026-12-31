import { useMemo, type MouseEvent } from 'react';
import { ArrowRight, Check, Clock, MapPin, Plus, ShieldCheck } from 'lucide-react';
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

interface SeattleTransitHomeProps {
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

const TRANSIT_TABS: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Lines' },
  { id: 'packages', label: 'Tune-Up Packages' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & Electrical' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

const SEATTLE_CORRIDORS = [
  'Downtown & SLU',
  'Capitol Hill',
  'Ballard & Fremont',
  'Queen Anne',
  'West Seattle',
  'Bellevue & Kirkland',
] as const;

export function SeattleTransitHome({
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
}: SeattleTransitHomeProps) {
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
    <div data-testid="seattle-civic-home" className="pb-16 pt-5 sm:pt-8">
      <div className="max-w-[1260px] mx-auto px-5 sm:px-8 space-y-10">
        {/* Civic Mobility Header Band */}
        <section className="bg-surface border border-line rounded-xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{settings.heroEyebrow}</span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-ink leading-[1.08] [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-base text-ink-secondary leading-relaxed max-w-xl">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="os-cta-glow px-6 py-3 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>{settings.heroPrimaryCta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/pricing')}
                    className="px-5 py-3 rounded-lg border border-line-strong text-sm font-semibold text-ink hover:border-ink transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {settings.heroSecondaryCta}
                  </button>
                </div>

                <div className="border-t border-line pt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>{settings.hoursShort}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                    <span>{settings.warrantyDays}-Day Guarantee</span>
                  </span>
                  <span className="tabular-nums">${settings.hourlyRate}/hr Labor</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-full border-t lg:border-t-0 lg:border-l border-line">
              <SafeImage
                src={heroImageSrc}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={settings.heroImageAlt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Neighborhood Route Coverage Strip */}
          <div className="border-t border-line bg-canvas/60 px-6 py-3 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-ink-secondary">
            <span className="font-mono font-semibold uppercase tracking-wider text-ink">
              Service Corridors:
            </span>
            {SEATTLE_CORRIDORS.map((area) => (
              <span key={area}>{area}</span>
            ))}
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

        {/* Timetable Repair Schedule + Sticky Itinerary */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="space-y-3">
              <div>
                <h2 className="text-2xl font-bold text-ink tracking-tight">
                  Mobile Repair Fare &amp; Service Schedule
                </h2>
                <p className="text-sm text-ink-secondary mt-0.5">
                  Toggle repairs to calculate your estimated visit cost and duration.
                </p>
              </div>
              <div
                role="tablist"
                aria-label="Filter repair schedule"
                className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-line"
              >
                {TRANSIT_TABS.map((tab) => {
                  const active = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onSelectCategory(tab.id)}
                      className={`pb-2.5 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                        active
                          ? 'border-accent text-accent'
                          : 'border-transparent text-ink-muted hover:text-ink'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-surface border border-line rounded-xl overflow-hidden divide-y divide-line">
              {visibleServices.map((service) => {
                const isSelected = selectedServiceIds.includes(service.id);
                return (
                  <div
                    key={service.id}
                    className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isSelected ? 'bg-accent/[0.05]' : 'hover:bg-canvas/40'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-mono text-ink-muted">
                        <span className="text-accent font-semibold">{service.categoryLabel}</span>
                        <span>·</span>
                        <span className="tabular-nums">
                          Est. {formatDuration(service.durationMinutes)}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-ink">{service.title}</h3>
                      <p className="text-sm text-ink-secondary">{service.summary}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="font-mono text-base font-bold text-ink tabular-nums">
                          {formatServicePrice(service)}
                        </div>
                        {onInspectService && (
                          <button
                            type="button"
                            onClick={() => onInspectService(service.id)}
                            className="text-[11px] text-ink-muted hover:text-ink underline cursor-pointer"
                          >
                            Details
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToggleService(service.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          isSelected
                            ? 'os-cta-glow'
                            : 'border border-line-strong text-ink hover:border-accent hover:text-accent'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sticky Dispatch Itinerary Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-surface border border-line rounded-xl p-6 space-y-5">
            <div className="border-b border-line pb-4 space-y-1">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                Dispatch Itinerary
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {estimate.estimatedLaborLabel}
                </span>
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  Est. {formatDuration(estimate.estimatedMinutes)}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              {estimate.selectedServices.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Select one or more repairs from the schedule to build your estimate.
                </p>
              ) : (
                estimate.selectedServices.map((item) => (
                  <div key={item.id} className="flex items-baseline justify-between gap-3">
                    <span className="text-ink-secondary">{item.title}</span>
                    <span className="font-mono text-xs font-semibold text-ink tabular-nums shrink-0">
                      {formatServicePrice(item)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="os-cta-glow w-full py-3 px-5 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Book Mobile Dispatch</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <p className="text-xs text-ink-muted">
              {settings.bookingNoUpfrontNote || 'No upfront payment required — pay after repair.'}
            </p>
          </aside>
        </section>

        {/* Fault Codes & Guides */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6 border-t border-line">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">
                Scooter Fault Code Directory ({errorCodes.length})
              </h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs font-semibold text-accent hover:underline"
              >
                Lookup all →
              </a>
            </div>
            <div className="bg-surface border border-line rounded-xl divide-y divide-line">
              {featuredFaults.map((fault) => (
                <div key={fault.id} className="px-4 py-3 flex items-baseline justify-between gap-3">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-bold text-accent mr-2">
                      {fault.code}
                    </span>
                    <span className="text-sm font-medium text-ink">{fault.title}</span>
                  </div>
                  <span className="text-xs text-ink-muted shrink-0">{fault.brand}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">Seattle Rider &amp; Repair Guides</h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs font-semibold text-accent hover:underline"
              >
                All guides →
              </a>
            </div>
            <div className="bg-surface border border-line rounded-xl divide-y divide-line">
              {recentPosts.map((post) => (
                <article key={post.id} className="px-4 py-3 space-y-0.5">
                  <div className="text-xs text-ink-muted">
                    {post.category} · {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="text-sm font-semibold text-ink">
                    <a
                      href={`/blog/${post.slug}`}
                      onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                      className="hover:underline"
                    >
                      {post.title}
                    </a>
                  </h3>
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
