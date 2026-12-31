import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Phone, Plus, ShieldCheck, Wrench } from 'lucide-react';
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

interface LeicaAtelierHomeProps {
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

const ATELIER_CATEGORIES: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Repairs' },
  { id: 'packages', label: 'Tune-Up Packages' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & Electrical' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function LeicaAtelierHome({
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
}: LeicaAtelierHomeProps) {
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

  const [inspectedId, setInspectedId] = useState<string>(
    () => activeServices[0]?.id ?? '',
  );

  const inspectedService = useMemo(
    () =>
      visibleServices.find((s) => s.id === inspectedId) ??
      visibleServices[0] ??
      activeServices[0] ??
      null,
    [visibleServices, activeServices, inspectedId],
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
    <div data-testid="leica-studio-home" className="pb-16 pt-6 sm:pt-10">
      <div className="max-w-[1260px] mx-auto px-5 sm:px-8 space-y-12">
        {/* Optical Atelier Hero Stage */}
        <section className="border-b border-line pb-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.16em] text-ink-muted">
                <span className="w-2 h-2 rounded-full bg-accent inline-block shrink-0" aria-hidden="true" />
                <span>{settings.heroEyebrow}</span>
              </div>
              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-semibold tracking-tight text-ink leading-[1.06] [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-ink-secondary max-w-2xl leading-relaxed">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col items-start lg:items-end gap-4">
              <div className="flex flex-wrap items-center gap-3 w-full lg:justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="os-cta-glow px-6 py-3.5 rounded-[6px] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>{settings.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="px-5 py-3.5 rounded-[6px] border border-line-strong text-sm font-medium text-ink hover:border-ink transition-colors whitespace-nowrap cursor-pointer"
                >
                  {settings.heroSecondaryCta}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-ink-muted lg:justify-end">
                <a
                  href={`tel:${settings.phoneDisplay.replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center gap-1.5 hover:text-ink transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>{settings.phoneDisplay}</span>
                </a>
                <span>{settings.hoursShort}</span>
              </div>
            </div>
          </div>

          <div className="relative h-[260px] sm:h-[380px] rounded-[6px] overflow-hidden border border-line">
            <SafeImage
              src={heroImageSrc}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-6 py-5 flex flex-wrap items-end justify-between gap-4 text-white">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/75">
                  {settings.studioKicker}
                </div>
                <div className="text-base sm:text-lg font-medium mt-0.5">
                  {settings.studioHeadline}
                </div>
              </div>
              <div className="font-mono text-xs text-white/85 tabular-nums">
                ${settings.hourlyRate}/hr Labor · {settings.warrantyDays}-Day Guarantee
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
                surface={isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark'}
              />
            ))}
          </div>
        )}

        {/* Two-Pane Interactive Repair Bench Inspector */}
        <section className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-xs uppercase tracking-[0.14em] text-ink-muted">
                Repair Bench Specification
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
                Inspect &amp; Select Services
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Filter repair categories"
              className="flex items-center gap-5 overflow-x-auto border-b border-line"
            >
              {ATELIER_CATEGORIES.map((cat) => {
                const selected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`pb-2.5 text-xs font-mono uppercase tracking-[0.1em] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-accent text-ink font-semibold'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left 7 Cols: Indexed Hairline Service List */}
            <div className="lg:col-span-7 border-t border-b border-line divide-y divide-line">
              {visibleServices.map((service, index) => {
                const isSelected = selectedServiceIds.includes(service.id);
                const isInspected = inspectedService?.id === service.id;
                return (
                  <div
                    key={service.id}
                    className={`py-4 px-3 sm:px-4 flex items-center justify-between gap-4 transition-colors ${
                      isInspected ? 'bg-surface' : 'hover:bg-surface/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setInspectedId(service.id)}
                      className="flex items-baseline gap-4 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          {isInspected && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-accent shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <h3 className="text-base font-medium text-ink truncate">
                            {service.title}
                          </h3>
                        </div>
                        <p className="text-xs text-ink-muted line-clamp-1">{service.summary}</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                        {formatServicePrice(service)}
                      </span>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onToggleService(service.id)}
                        className={`px-3 py-1.5 rounded-[5px] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          isSelected
                            ? 'os-cta-glow'
                            : 'border border-line-strong text-ink hover:border-ink'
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

            {/* Right 5 Cols: Sticky Bench Inspector + Live Estimate */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-surface border border-line rounded-[6px] p-6 space-y-6">
              {inspectedService && (
                <div className="space-y-4 border-b border-line pb-5">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted">
                    <span className="uppercase tracking-[0.12em]">
                      {inspectedService.categoryLabel}
                    </span>
                    <span className="tabular-nums">
                      Est. {formatDuration(inspectedService.durationMinutes)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-xl font-semibold text-ink">{inspectedService.title}</h3>
                    <span className="font-mono text-lg font-semibold text-ink tabular-nums shrink-0">
                      {formatServicePrice(inspectedService)}
                    </span>
                  </div>
                  <p className="text-sm text-ink-secondary leading-relaxed">
                    {inspectedService.summary}
                  </p>
                  {inspectedService.includes.length > 0 && (
                    <ul className="space-y-2 pt-1">
                      {inspectedService.includes.map((item) => (
                        <li
                          key={item}
                          className="text-xs text-ink-secondary flex items-start gap-2"
                        >
                          <Check
                            className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleService(inspectedService.id)}
                      className="px-4 py-2 rounded-[5px] border border-line-strong text-xs font-semibold text-ink hover:border-ink transition-colors cursor-pointer"
                    >
                      {selectedServiceIds.includes(inspectedService.id)
                        ? 'Remove from Estimate'
                        : 'Add to Estimate'}
                    </button>
                    {onInspectService && (
                      <button
                        type="button"
                        onClick={() => onInspectService(inspectedService.id)}
                        className="text-xs font-medium text-ink-secondary hover:text-ink underline cursor-pointer"
                      >
                        Full pricing view
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Estimate Summary */}
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                      Selected Visit Estimate
                    </div>
                    <div className="text-2xl font-semibold text-ink tabular-nums mt-0.5">
                      {estimate.estimatedLaborLabel}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs text-ink-muted tabular-nums">
                    <div>{estimate.selectedServices.length} selected</div>
                    <div>Est. {formatDuration(estimate.estimatedMinutes)}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="os-cta-glow w-full py-3.5 px-5 rounded-[6px] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Schedule Mobile Repair</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <p className="text-xs text-ink-muted">
                  {settings.bookingNoUpfrontNote || 'No upfront charge — pay after your repair test-rides clean.'}
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* Diagnostics, Guides & Guarantees */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-line">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">
                Fault Code Index ({errorCodes.length})
              </h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="font-mono text-xs text-ink-secondary hover:text-ink underline"
              >
                Open lookup →
              </a>
            </div>
            <div className="divide-y divide-line border-t border-b border-line">
              {featuredFaults.map((fault) => (
                <div key={fault.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="font-semibold text-accent">{fault.code}</span>
                    <span className="text-ink-muted">{fault.brand}</span>
                  </div>
                  <div className="text-sm font-medium text-ink">{fault.title}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink">Workshop Guides</h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="font-mono text-xs text-ink-secondary hover:text-ink underline"
              >
                All guides →
              </a>
            </div>
            <div className="divide-y divide-line border-t border-b border-line">
              {recentPosts.map((post) => (
                <article key={post.id} className="py-3 space-y-1">
                  <div className="font-mono text-[11px] text-ink-muted">
                    {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="text-sm font-medium text-ink">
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

          <div className="lg:col-span-3 space-y-4">
            <h2 className="text-lg font-semibold text-ink">Service Standards</h2>
            <div className="space-y-4 border-t border-line pt-4 text-sm text-ink-secondary">
              <div className="flex items-start gap-2.5">
                <Wrench className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-ink">${settings.hourlyRate}/hr Clear Labor</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Transparent flat packages and quarter-hour bench billing.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-medium text-ink">{settings.warrantyDays}-Day Warranty</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Every mobile repair is road-tested before handoff.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
