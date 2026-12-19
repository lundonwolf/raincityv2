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

interface MonocleBroadsheetHomeProps {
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

const TARIFF_FILTERS: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'mobility', label: 'Mobility' },
];

export function MonocleBroadsheetHome({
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
}: MonocleBroadsheetHomeProps) {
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

  const publishedFaults = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );
  const brandCount = useMemo(
    () => getErrorCodeBrandStats(publishedFaults).length,
    [publishedFaults],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 4),
    [blogPosts],
  );

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="monocle-broadsheet-home"
      className="pt-6 pb-24 sm:pt-10 sm:pb-32 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-10">
        {/* Broadsheet Masthead & Dateline Ribbon */}
        <div className="border-t-2 border-b border-ink py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
          <div>
            Seattle Mobility Chronicle · Greater Seattle · {settings.hoursShort}
          </div>
          <div>
            Doorstep Travel: $0 · Labor Tariff: ${settings.hourlyRate}/hr · Warranty:{' '}
            {settings.warrantyDays} Days
          </div>
        </div>

        {/* Three-Column Broadsheet Front Page */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Column 1 (5 cols): Lead Dispatch Story & Feature Photo */}
          <div className="lg:col-span-5 space-y-5 lg:pr-6 lg:border-r border-line">
            <p className="text-xs font-mono text-accent-soft">{settings.heroEyebrow}</p>
            <h1 className="font-display text-[clamp(2.15rem,3.6vw,3.35rem)] font-semibold leading-[1.08] tracking-tight text-ink [text-wrap:balance]">
              {settings.heroHeadline}
            </h1>

            <figure className="border border-line bg-surface-card p-3 space-y-2">
              <div className="aspect-[16/10] w-full overflow-hidden bg-surface-inset">
                <SafeImage
                  src={resolveHeroImageSrc(settings.heroImageUrl)}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                  fallbackTitle="Rain City Mobile Repair Van in Seattle"
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="text-xs italic text-ink-muted">
                Mobile workshop unit equipped for tubeless tire service, hydraulic brake bleeds, and
                high-voltage battery diagnostics across Greater Seattle.
              </figcaption>
            </figure>

            <p className="text-[15px] text-ink-secondary leading-[1.75]">{settings.heroSubcopy}</p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[42px] px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {settings.heroPrimaryCta}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="/reviews"
                onClick={(e) => go(e, '/reviews')}
                className="min-h-[42px] px-4 py-2.5 border border-line bg-surface-card text-xs font-medium text-ink hover:border-line-strong inline-flex items-center whitespace-nowrap shrink-0"
              >
                Reader &amp; Rider Dispatches
              </a>
            </div>
          </div>

          {/* Column 2 (3 cols): Workshop Manuals & Diagnostic Desk */}
          <div className="lg:col-span-3 space-y-6 lg:pr-6 lg:border-r border-line">
            <div className="space-y-3">
              <div className="pb-2 border-b border-line flex items-baseline justify-between">
                <h2 className="font-display text-lg font-semibold text-ink">Field Dispatches</h2>
                <a
                  href="/blog"
                  onClick={(e) => go(e, '/blog')}
                  className="text-xs font-mono text-accent-soft hover:underline"
                >
                  All →
                </a>
              </div>

              <div className="divide-y divide-line">
                {latestPosts.map((post) => (
                  <a
                    key={post.id}
                    href={`/blog/${post.slug}`}
                    onClick={(e) => go(e, `/blog/${post.slug}`)}
                    className="py-3.5 block group space-y-1"
                  >
                    <div className="text-[11px] font-mono text-ink-muted tabular-nums">
                      {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                    </div>
                    <h3 className="font-display text-base font-semibold text-ink group-hover:text-accent-soft leading-snug transition-colors">
                      {post.title}
                    </h3>
                    <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {post.summary}
                    </p>
                  </a>
                ))}
              </div>
            </div>

            <div className="border border-line bg-surface-card p-4 space-y-3">
              <div className="text-xs font-mono text-accent-soft">Reference Desk</div>
              <a
                href="/blog/error-codes"
                onClick={(e) => go(e, '/blog/error-codes')}
                className="block pb-3 border-b border-line hover:text-accent-soft"
              >
                <div className="font-display text-base font-semibold text-ink">
                  Fault Code Directory
                </div>
                <div className="text-xs font-mono text-ink-muted tabular-nums">
                  {publishedFaults.length} verified codes · {brandCount} manufacturers →
                </div>
              </a>
              <a
                href="/blog/p-settings"
                onClick={(e) => go(e, '/blog/p-settings')}
                className="block hover:text-accent-soft"
              >
                <div className="font-display text-base font-semibold text-ink">
                  Display P-Setting Registers
                </div>
                <div className="text-xs font-mono text-ink-muted tabular-nums">
                  {P_SETTINGS_CATALOG.length} cockpit families · {totalPSettingCodes} codes →
                </div>
              </a>
            </div>
          </div>

          {/* Column 3 (4 cols): Classified Flat-Rate Repair Tariff */}
          <div className="lg:col-span-4 border border-line bg-surface-card p-5 space-y-4">
            <div className="pb-3 border-b border-line space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-ink">
                  Flat-Rate Repair Tariff
                </h2>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="text-xs font-mono text-accent-soft hover:underline whitespace-nowrap"
                >
                  Full Sheet →
                </a>
              </div>

              <div
                role="group"
                aria-label="Filter repair tariff categories"
                className="flex flex-wrap items-center gap-1"
              >
                {TARIFF_FILTERS.map((f) => {
                  const active = activeCategory === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectCategory(f.id)}
                      className={`min-h-[30px] px-2.5 py-1 text-[11px] font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? 'os-cta-glow font-semibold'
                          : 'border border-line bg-canvas text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-line max-h-[460px] overflow-y-auto pr-1">
              {visibleServices.map((svc) => {
                const selected = selectedServiceIds.includes(svc.id);
                return (
                  <div
                    key={svc.id}
                    className="py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(svc.id) : onToggleService(svc.id)
                        }
                        className="text-left font-display text-base font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                      >
                        {svc.title}
                      </button>
                      <div className="text-[11px] font-mono text-ink-muted tabular-nums">
                        {formatServicePrice(svc)} · {formatDuration(svc.durationMinutes)}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleService(svc.id)}
                      className={`min-h-[32px] px-2.5 py-1 text-xs font-mono inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'os-cta-glow font-semibold'
                          : 'border border-line bg-canvas text-ink hover:border-line-strong'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Added
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Add
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-line space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-ink-secondary">
                  Selected ({estimate.selectedServices.length})
                </span>
                <strong className="text-ink">{estimate.estimatedLaborLabel}</strong>
              </div>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow w-full min-h-[40px] px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                Book Doorstep Appointment
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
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
