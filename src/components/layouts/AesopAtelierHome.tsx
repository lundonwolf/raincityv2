import { useMemo, type MouseEvent } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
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
import type { ErrorCodeRecord } from '../../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../../utils/heroImageAssets';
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

interface AesopAtelierHomeProps {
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

const CHAPTER_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'Complete Ledger' },
  { id: 'packages', label: 'Seasonal Care' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Cells & Wiring' },
  { id: 'mobility', label: 'Mobility Craft' },
];

export function AesopAtelierHome({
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
}: AesopAtelierHomeProps) {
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

  const publishedFaultCount = useMemo(
    () => errorCodes.filter((c) => c.status === 'published').length,
    [errorCodes],
  );

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="aesop-atelier-home"
      className="pt-8 pb-24 sm:pt-14 sm:pb-32 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1160px] mx-auto px-5 sm:px-10 space-y-14 sm:space-y-20">
        {/* Operational Utility Ribbon */}
        <div className="pb-4 border-b border-line flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted tabular-nums">
          <div>
            Greater Seattle · Hours: {settings.hoursShort} · Complimentary Doorstep Arrival
          </div>
          <div>
            Bench Tariff: ${settings.hourlyRate}/hr · {settings.warrantyDays}-Day Workmanship
            Assurance
          </div>
        </div>

        {/* Literary Two-Column Frontispiece */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-6">
              <p className="text-xs tracking-wide text-accent-soft">{settings.heroEyebrow}</p>
              <h1 className="font-display text-[clamp(2.5rem,4.5vw,4rem)] font-medium leading-[1.06] tracking-[-0.02em] text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-base sm:text-[17px] text-ink-secondary leading-[1.8] max-w-[62ch] first-letter:text-4xl first-letter:font-display first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:leading-none">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="pt-6 border-t border-line flex flex-wrap items-center gap-4">
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[44px] px-6 py-3 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {settings.heroPrimaryCta}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="/pricing"
                onClick={(e) => go(e, '/pricing')}
                className="min-h-[44px] px-5 py-3 border border-line bg-surface-card text-xs font-medium text-ink hover:border-line-strong inline-flex items-center whitespace-nowrap shrink-0"
              >
                Consult Full Repair Tariff
              </a>
            </div>
          </div>

          <figure className="lg:col-span-5 flex flex-col justify-between border border-line bg-surface-card p-4">
            <div className="aspect-[4/3] lg:h-full w-full overflow-hidden bg-surface-inset">
              <SafeImage
                src={resolveHeroImageSrc(settings.heroImageUrl)}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                fallbackTitle="Seattle Mobile Scooter Workshop"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="pt-3 text-xs italic text-ink-muted leading-relaxed">
              Fig. 01 — Outfitted Seattle field workshop van carrying tubeless tire presses,
              hydraulic bleed syringes, and lithium cell diagnostics directly to rider addresses.
            </figcaption>
          </figure>
        </div>

        {/* Asymmetric Reading & Numbered Catalogue Grid (70% Catalogue / 30% Margin Notes) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4 border-t border-line">
          {/* Main Catalogue Column */}
          <div className="lg:col-span-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-accent-soft">Chapter I · Workshop Catalogue</p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                  Numbered Schedule of Restorations &amp; Care
                </h2>
              </div>

              <div
                role="group"
                aria-label="Filter workshop catalogue"
                className="flex flex-wrap items-center gap-1.5"
              >
                {CHAPTER_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectCategory(cat.id)}
                      className={`min-h-[34px] px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'os-cta-glow font-semibold'
                          : 'border border-line bg-surface-card text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-line border-t border-b border-line">
              {visibleServices.map((svc, index) => {
                const selected = selectedServiceIds.includes(svc.id);
                const indexLabel = String(index + 1).padStart(2, '0');
                return (
                  <article
                    key={svc.id}
                    className="py-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5"
                  >
                    <div className="flex items-start gap-4 max-w-xl">
                      <span className="font-mono text-xs text-ink-muted pt-1 tabular-nums">
                        {indexLabel}.
                      </span>
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onInspectService ? onInspectService(svc.id) : onToggleService(svc.id)
                            }
                            className="text-left font-display text-xl font-medium text-ink hover:text-accent-soft transition-colors cursor-pointer"
                          >
                            {svc.title}
                          </button>
                          <span className="text-xs text-ink-muted tabular-nums">
                            · {formatDuration(svc.durationMinutes)} ·{' '}
                            {svc.mode === 'mobile' ? 'Doorstep Van' : 'Bench Pickup'}
                          </span>
                        </div>
                        <p className="text-sm text-ink-secondary leading-[1.7]">{svc.summary}</p>
                        <p className="text-xs text-ink-muted">
                          Includes: {svc.includes.slice(0, 3).join(' · ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pl-8 sm:pl-0">
                      <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                        {formatServicePrice(svc)}
                      </span>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onToggleService(svc.id)}
                        className={`min-h-[36px] px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          selected
                            ? 'os-cta-glow font-semibold'
                            : 'border border-line bg-surface-card text-ink hover:border-line-strong'
                        }`}
                      >
                        {selected ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Reserved
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            Add to Ledger
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Right Curatorial Margin Notes & Active Ledger */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="border border-line bg-surface-card p-6 space-y-4">
              <div className="text-xs text-accent-soft">Active Appointment Ledger</div>
              <div className="space-y-1">
                <div className="font-display text-2xl font-medium text-ink tabular-nums">
                  {estimate.estimatedLaborLabel}
                </div>
                <p className="text-xs text-ink-muted tabular-nums">
                  {estimate.selectedServices.length} restoration{' '}
                  {estimate.selectedServices.length === 1 ? 'entry' : 'entries'} selected ·{' '}
                  {settings.warrantyDays}-day warranty
                </p>
              </div>
              <p className="text-xs text-ink-secondary leading-relaxed">
                Every appointment is attended by one dedicated {settings.businessName} technician in
                person, with calibrated torque wrenches, silicone waterproofing compounds, and
                OEM-grade seals.
              </p>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow w-full min-h-[42px] px-4 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Arrange Doorstep Visit
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="border border-line bg-surface-card p-6 space-y-3">
              <div className="text-xs text-accent-soft">Margin Note · Pacific Northwest Rain</div>
              <blockquote className="font-display text-lg italic text-ink leading-relaxed">
                &ldquo;Moisture rarely enters through the deck lid first; it wicks along unsealed
                phase-wire grommets and stem cable boots during November commutes.&rdquo;
              </blockquote>
              <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                <span>Lead Mobile Technician · {settings.businessName}</span>
                <a
                  href="/blog/error-codes"
                  onClick={(e) => go(e, '/blog/error-codes')}
                  className="text-accent-soft hover:underline whitespace-nowrap tabular-nums"
                >
                  {publishedFaultCount} Fault Entries →
                </a>
              </div>
            </div>
          </aside>
        </div>

        {/* Monograph Journal Excerpts */}
        {latestPosts.length > 0 && (
          <div className="pt-6 border-t border-line space-y-6">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-accent-soft">Chapter II · Workshop Monograph</p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-ink">
                  Essays on Electric Mobility &amp; Rain-Proofing
                </h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="text-xs font-medium text-accent-soft hover:underline whitespace-nowrap"
              >
                Read Archive →
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {latestPosts.map((post, idx) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => go(e, `/blog/${post.slug}`)}
                  className="group border-t border-line pt-4 space-y-2.5 block"
                >
                  <div className="text-xs text-ink-muted tabular-nums">
                    No. 0{idx + 1} · {BLOG_CATEGORY_META[post.category].label} ·{' '}
                    {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="font-display text-xl font-medium text-ink group-hover:text-accent-soft leading-snug transition-colors">
                    {post.title}
                  </h3>
                  <p className="text-sm text-ink-secondary leading-relaxed line-clamp-3">
                    {post.summary}
                  </p>
                </a>
              ))}
            </div>
          </div>
        )}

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
