import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, MapPin, Plus, ShieldCheck, Wrench } from 'lucide-react';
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

interface AirbnbConciergeHomeProps {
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

const EXPERIENCE_CATEGORIES: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Doorstep Repairs' },
  { id: 'packages', label: 'Full Tune-Ups' },
  { id: 'standup', label: 'Flat Tires & Brakes' },
  { id: 'electrical', label: 'Battery & Electrical' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function AirbnbConciergeHome({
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
}: AirbnbConciergeHomeProps) {
  const dayOptions =
    settings.operatingDays.length > 0
      ? settings.operatingDays
      : (['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const);
  const slotOptions =
    settings.bookingTimeSlots.length > 0
      ? settings.bookingTimeSlots
      : ['10:00 AM – 1:00 PM', '1:00 PM – 4:00 PM', '4:00 PM – 7:00 PM'];

  const [preferredDay, setPreferredDay] = useState<string>(() => dayOptions[0] ?? 'Tuesday');
  const [preferredSlot, setPreferredSlot] = useState<string>(
    () => slotOptions[0] ?? '10:00 AM – 1:00 PM',
  );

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
    <div data-testid="airbnb-concierge-home" className="pb-16 pt-5 sm:pt-8">
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 space-y-9">
        {/* Listing Header & Showcase Photo */}
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-medium text-ink-secondary">
                {settings.heroEyebrow} · Greater Seattle · $0 Mobile Travel Fee
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-ink leading-[1.1] [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/pricing')}
              className="text-sm font-semibold text-ink underline hover:text-accent whitespace-nowrap shrink-0 cursor-pointer self-start md:self-end"
            >
              {settings.heroSecondaryCta}
            </button>
          </div>

          <div className="relative h-[260px] sm:h-[360px] rounded-2xl overflow-hidden border border-line">
            <SafeImage
              src={heroImageSrc}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 sm:p-7 text-white flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs text-white/85">{settings.studioKicker}</div>
                <div className="text-base sm:text-lg font-semibold mt-0.5">
                  {settings.studioHeadline}
                </div>
              </div>
              <div className="text-xs text-white/90 tabular-nums">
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

        {/* Underlined Category Filter Strip */}
        <div
          role="tablist"
          aria-label="Filter doorstep repair categories"
          className="flex items-center gap-6 overflow-x-auto border-b border-line"
        >
          {EXPERIENCE_CATEGORIES.map((cat) => {
            const selected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelectCategory(cat.id)}
                className={`pb-3.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  selected
                    ? 'border-ink text-ink'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* 12-Column Listing Split: Service Catalog + Sticky Doorstep Reservation Card */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left 7 Columns: Host Highlights & Selectable Repair Menu */}
          <div className="lg:col-span-7 space-y-8">
            <div className="space-y-4 pb-6 border-b border-line">
              <p className="text-base text-ink-secondary leading-relaxed">
                {settings.heroSubcopy}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-semibold text-ink">$0 Travel Fee</div>
                    <div className="text-xs text-ink-secondary">
                      We come to your home, office, or trailhead in Seattle.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Wrench className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-semibold text-ink">
                      ${settings.hourlyRate}/hr Transparent Labor
                    </div>
                    <div className="text-xs text-ink-secondary">
                      Upfront flat packages and honest quarter-hour bench billing.
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="text-sm font-semibold text-ink">
                      {settings.warrantyDays}-Day Guarantee
                    </div>
                    <div className="text-xs text-ink-secondary">
                      Pay only after your scooter test-rides clean.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Selectable Repair Menu */}
            <div className="space-y-4">
              <h2 className="text-2xl font-bold text-ink">Choose Your Repairs</h2>

              <div className="space-y-3.5">
                {visibleServices.map((service) => {
                  const isSelected = selectedServiceIds.includes(service.id);
                  return (
                    <article
                      key={service.id}
                      className={`rounded-2xl bg-surface p-5 border transition-colors ${
                        isSelected ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-ink/40'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="text-xs text-ink-muted">
                            {service.categoryLabel} · Est.{' '}
                            <span className="tabular-nums">
                              {formatDuration(service.durationMinutes)}
                            </span>
                          </div>
                          <h3 className="text-lg font-semibold text-ink">{service.title}</h3>
                          <p className="text-sm text-ink-secondary leading-relaxed">
                            {service.summary}
                          </p>
                          {service.includes.length > 0 && (
                            <div className="text-xs text-ink-muted pt-1">
                              Includes: {service.includes.slice(0, 3).join(' · ')}
                            </div>
                          )}
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                          <span className="text-base font-bold text-ink tabular-nums">
                            {formatServicePrice(service)}
                          </span>

                          <div className="flex items-center gap-2">
                            {onInspectService && (
                              <button
                                type="button"
                                onClick={() => onInspectService(service.id)}
                                className="text-xs font-semibold text-ink-secondary underline hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Details
                              </button>
                            )}
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onToggleService(service.id)}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-ink text-canvas'
                                  : 'border border-ink/30 text-ink hover:border-ink'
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
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Sticky Doorstep Reservation Card */}
          <aside
            aria-label="Doorstep repair reservation estimator"
            className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl bg-surface border border-line p-6 shadow-lg space-y-5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <span className="text-2xl font-bold text-ink tabular-nums">
                  {estimate.estimatedLaborLabel}
                </span>
                <span className="text-xs text-ink-muted ml-1.5">estimated labor</span>
              </div>
              <span className="text-xs font-medium text-ink-secondary tabular-nums">
                Est. {formatDuration(estimate.estimatedMinutes)}
              </span>
            </div>

            {/* Day & Arrival Window Selector Box */}
            <div className="rounded-xl border border-ink/25 overflow-hidden divide-y divide-ink/20">
              <div className="p-3">
                <label
                  htmlFor="airbnb-preferred-day"
                  className="block text-[11px] font-bold text-ink"
                >
                  Preferred Service Day
                </label>
                <select
                  id="airbnb-preferred-day"
                  value={preferredDay}
                  onChange={(e) => setPreferredDay(e.target.value)}
                  className="mt-1 w-full bg-transparent text-sm text-ink focus:outline-none cursor-pointer"
                >
                  {dayOptions.map((day) => (
                    <option key={day} value={day} className="bg-surface text-ink">
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3">
                <label
                  htmlFor="airbnb-preferred-window"
                  className="block text-[11px] font-bold text-ink"
                >
                  Arrival Window
                </label>
                <select
                  id="airbnb-preferred-window"
                  value={preferredSlot}
                  onChange={(e) => setPreferredSlot(e.target.value)}
                  className="mt-1 w-full bg-transparent text-sm text-ink focus:outline-none cursor-pointer"
                >
                  {slotOptions.map((slot) => (
                    <option key={slot} value={slot} className="bg-surface text-ink">
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="os-cta-glow w-full py-3.5 px-6 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Reserve Mobile Visit</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <p className="text-xs text-center text-ink-muted">
              {settings.bookingNoUpfrontNote || 'You won’t be charged upfront — pay after repair.'}
            </p>

            {/* Itemized Fee Breakdown */}
            <div className="border-t border-line pt-4 space-y-2.5 text-sm">
              {estimate.selectedServices.map((item) => (
                <div key={item.id} className="flex items-baseline justify-between gap-3">
                  <span className="text-ink-secondary">{item.title}</span>
                  <span className="text-ink font-medium tabular-nums whitespace-nowrap">
                    {formatServicePrice(item)}
                  </span>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-ink-secondary">Seattle doorstep travel fee</span>
                <span className="text-ink font-semibold tabular-nums">$0</span>
              </div>
              <div className="border-t border-line pt-3 flex items-baseline justify-between gap-3 font-bold text-base text-ink">
                <span>Estimated Total ({preferredDay})</span>
                <span className="tabular-nums">{estimate.estimatedLaborLabel}</span>
              </div>
            </div>
          </aside>
        </section>

        {/* Fault Concierge & Rider Guides */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-line">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold text-ink">
                Common Fault Codes ({errorCodes.length} Indexed)
              </h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs font-semibold text-ink underline hover:text-accent whitespace-nowrap shrink-0"
              >
                Search All Codes →
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {featuredFaults.map((fault) => (
                <div
                  key={fault.id}
                  className="rounded-xl bg-surface p-4 border border-line space-y-1"
                >
                  <div className="text-xs font-mono font-bold text-accent tabular-nums">
                    {fault.code} · {fault.brand}
                  </div>
                  <div className="text-sm font-semibold text-ink">{fault.title}</div>
                  <div className="text-xs text-ink-secondary line-clamp-2">
                    {fault.fixGuide}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-xl font-bold text-ink">Seattle Rider Guides</h2>
            <div className="divide-y divide-line">
              {recentPosts.map((post) => (
                <article key={post.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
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
