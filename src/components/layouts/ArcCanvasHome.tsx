import { useMemo, type MouseEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  FileWarning,
  Plus,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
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

interface ArcCanvasHomeProps {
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

const RAIL_CATEGORIES: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Services' },
  { id: 'packages', label: 'Full Tune-Ups' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & Electrical' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function ArcCanvasHome({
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
}: ArcCanvasHomeProps) {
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
    <div data-testid="arc-studio-home" className="pb-16 pt-4 sm:pt-7">
      <div className="max-w-[1340px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          {/* Persistent Left Workspace Rail */}
          <aside className="w-full lg:w-[280px] shrink-0 lg:sticky lg:top-24 space-y-5">
            {/* Live Estimate Dock */}
            <div className="bg-surface border border-line rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="space-y-1">
                <div className="text-xs font-medium text-ink-muted">Mobile Repair Estimate</div>
                <div className="text-2xl font-bold text-ink tabular-nums">
                  {estimate.estimatedLaborLabel}
                </div>
                <div className="text-xs text-ink-secondary tabular-nums">
                  {estimate.selectedServices.length} selected · Est.{' '}
                  {formatDuration(estimate.estimatedMinutes)}
                </div>
              </div>

              {estimate.selectedServices.length > 0 && (
                <ul className="border-t border-line pt-3 space-y-1.5 text-xs text-ink-secondary">
                  {estimate.selectedServices.slice(0, 4).map((item) => (
                    <li key={item.id} className="flex items-baseline justify-between gap-2">
                      <span className="truncate">{item.title}</span>
                      <span className="font-mono text-ink tabular-nums shrink-0">
                        {formatServicePrice(item)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="os-cta-glow w-full py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{settings.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category Navigation */}
            <nav aria-label="Service categories" className="bg-surface border border-line rounded-2xl p-3 space-y-1">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Repair Categories
              </div>
              {RAIL_CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`w-full px-3 py-2 rounded-xl text-left text-sm font-medium transition-colors cursor-pointer flex items-center justify-between ${
                      active
                        ? 'bg-accent/12 text-accent font-semibold'
                        : 'text-ink-secondary hover:text-ink hover:bg-canvas'
                    }`}
                  >
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Rider Tools */}
            <div className="bg-surface border border-line rounded-2xl p-3 space-y-1">
              <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Rider Resources
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/blog')}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-ink-secondary hover:text-ink hover:bg-canvas inline-flex items-center gap-2 cursor-pointer"
              >
                <FileWarning className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>Error Code Lookup ({errorCodes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/blog')}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-ink-secondary hover:text-ink hover:bg-canvas inline-flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>Guides &amp; Disassembly</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/reviews')}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-ink-secondary hover:text-ink hover:bg-canvas inline-flex items-center gap-2 cursor-pointer"
              >
                <Star className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>Customer Reviews</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/warranty')}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-ink-secondary hover:text-ink hover:bg-canvas inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span>{settings.warrantyDays}-Day Warranty</span>
              </button>
            </div>
          </aside>

          {/* Right Framed Canvas Stage */}
          <div className="flex-1 min-w-0 bg-surface border border-line rounded-3xl p-5 sm:p-8 lg:p-10 space-y-10 shadow-sm">
            {/* Hero Header */}
            <section className="space-y-6">
              <div className="space-y-3 max-w-2xl">
                <div className="text-xs font-semibold text-accent">{settings.heroEyebrow}</div>
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-ink leading-[1.1] [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-base text-ink-secondary leading-relaxed">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="relative h-[240px] sm:h-[330px] rounded-2xl overflow-hidden border border-line">
                <SafeImage
                  src={heroImageSrc}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 flex flex-wrap items-end justify-between gap-3 text-white">
                  <div>
                    <div className="text-xs text-white/80">{settings.studioKicker}</div>
                    <div className="text-base font-semibold">{settings.studioHeadline}</div>
                  </div>
                  <div className="text-xs font-mono text-white/90 tabular-nums">
                    {settings.hoursShort} · {settings.phoneDisplay}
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

            {/* Service Grid */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-ink">Available Mobile Services</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  Full rate card →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleServices.map((service) => {
                  const isSelected = selectedServiceIds.includes(service.id);
                  return (
                    <article
                      key={service.id}
                      className={`rounded-2xl p-5 border transition-colors flex flex-col justify-between gap-4 ${
                        isSelected
                          ? 'border-accent bg-accent/[0.04]'
                          : 'border-line bg-canvas/45 hover:border-line-strong'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[11px] font-medium text-ink-muted">
                            {service.categoryLabel} · {formatDuration(service.durationMinutes)}
                          </span>
                          <span className="font-mono text-sm font-bold text-ink tabular-nums">
                            {formatServicePrice(service)}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-ink">{service.title}</h3>
                        <p className="text-xs text-ink-secondary leading-relaxed">
                          {service.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        {onInspectService ? (
                          <button
                            type="button"
                            onClick={() => onInspectService(service.id)}
                            className="text-xs font-medium text-ink-muted hover:text-ink underline cursor-pointer"
                          >
                            Details
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => onToggleService(service.id)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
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
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Fault Codes & Guides */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-line">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-ink flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>Common Fault Codes</span>
                  </h2>
                  <a
                    href="/blog"
                    onClick={(e) => handleLinkClick(e, '/blog')}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    Search all →
                  </a>
                </div>
                <div className="divide-y divide-line">
                  {featuredFaults.map((fault) => (
                    <div key={fault.id} className="py-2.5 flex items-baseline justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-bold text-accent mr-2">
                          {fault.code}
                        </span>
                        <span className="text-xs font-medium text-ink">{fault.title}</span>
                      </div>
                      <span className="text-[11px] text-ink-muted shrink-0">{fault.brand}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-ink">Latest Guides</h2>
                  <a
                    href="/blog"
                    onClick={(e) => handleLinkClick(e, '/blog')}
                    className="text-xs font-semibold text-accent hover:underline"
                  >
                    All articles →
                  </a>
                </div>
                <div className="divide-y divide-line">
                  {recentPosts.map((post) => (
                    <article key={post.id} className="py-2.5 space-y-0.5">
                      <div className="text-[11px] text-ink-muted">
                        {formatBlogDate(post.publishedAt)}
                      </div>
                      <h3 className="text-xs font-semibold text-ink">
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
      </div>
    </div>
  );
}
