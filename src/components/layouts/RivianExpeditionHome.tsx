import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Compass, CloudRain, Mountain, Plus } from 'lucide-react';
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
import type { ErrorCodeRecord } from '../../utils/errorCodeDb';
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

interface RivianExpeditionHomeProps {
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

interface SeattleRouteProfile {
  id: string;
  name: string;
  elevationGrade: string;
  surfaceCondition: string;
  fieldAdvice: string;
  recommendedCategory: ServiceCategory;
}

const SEATTLE_TERRAIN_PROFILES: readonly SeattleRouteProfile[] = [
  {
    id: 'capitol-hill',
    name: 'Capitol Hill & Queen Anne Grades',
    elevationGrade: '14%–18% Sustained Climb',
    surfaceCondition: 'High caliper heat & peak phase-amp load',
    fieldAdvice:
      'Steep descents glaze organic pads fast and stress motor phase connectors. Pair hydraulic/cable brake tuning with a full fastener torque check.',
    recommendedCategory: 'standup',
  },
  {
    id: 'burke-gilman',
    name: 'Burke-Gilman Wet Commute',
    elevationGrade: '2%–4% Multi-Use Trail',
    surfaceCondition: 'Standing rain puddles & pine-needle grit',
    fieldAdvice:
      'Standing water enters deck seals, wheel bearings, and throttle halls. Prioritize seasonal tune-up packages and tubeless puncture protection.',
    recommendedCategory: 'packages',
  },
  {
    id: 'waterfront',
    name: 'Elliott Bay & SoDo Industrial',
    elevationGrade: '1%–5% Expansion Joints',
    surfaceCondition: 'Rail crossings, road debris & metal shards',
    fieldAdvice:
      'Industrial corridors account for most Seattle pinch flats and slow bead leaks. Heavy-duty inner tubes or sealant-lined tubeless tires prevent strandings.',
    recommendedCategory: 'standup',
  },
  {
    id: 'west-seattle',
    name: 'West Seattle Bridge & Long Range',
    elevationGrade: '6%–9% Exposed Wind Span',
    surfaceCondition: 'Sustained voltage draw & BMS cell balance',
    fieldAdvice:
      'Long cross-bridge commutes expose weak cell groups and controller thermal cutoffs. Run an electrical load & error-code diagnostic before winter.',
    recommendedCategory: 'electrical',
  },
];

export function RivianExpeditionHome({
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
}: RivianExpeditionHomeProps) {
  const [selectedTerrainId, setSelectedTerrainId] = useState<string>('burke-gilman');
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const activeTerrain =
    SEATTLE_TERRAIN_PROFILES.find((t) => t.id === selectedTerrainId) ??
    SEATTLE_TERRAIN_PROFILES[0];

  const filteredServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const publishedErrorCount = useMemo(
    () => errorCodes.filter((c) => c.status === 'published').length,
    [errorCodes],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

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
      data-testid="rivian-expedition-home"
      className="pt-6 pb-20 sm:pt-12 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">
        {/* PNW Expedition Split Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-[18px] bg-surface-card border border-line p-6 sm:p-9 flex flex-col justify-between gap-7">
            <div className="space-y-4">
              <div className="font-mono text-xs text-eco flex items-center gap-2">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>{settings.heroEyebrow} · Puget Sound Field Dispatch</span>
              </div>
              <h1 className="text-[clamp(2.2rem,3.9vw,3.55rem)] font-semibold leading-[1.07] tracking-[-0.025em] text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[54ch]">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[46px] px-6 py-3 rounded-[12px] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="os-glass-control min-h-[46px] px-5 py-3 rounded-[12px] text-sm font-medium text-ink inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroSecondaryCta}
                </a>
              </div>

              <div className="pt-4 border-t border-line grid grid-cols-3 gap-4 font-mono text-xs tabular-nums">
                <div>
                  <div className="text-ink-muted">Booking Deposit</div>
                  <div className="text-sm font-semibold text-ink mt-0.5">$0 Online</div>
                </div>
                <div>
                  <div className="text-ink-muted">Bench Rate</div>
                  <div className="text-sm font-semibold text-ink mt-0.5">
                    ${settings.hourlyRate}/hr
                  </div>
                </div>
                <div>
                  <div className="text-ink-muted">Coverage</div>
                  <div className="text-sm font-semibold text-ink mt-0.5">
                    {settings.warrantyDays}-Day Warranty
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-[18px] overflow-hidden border border-line relative min-h-[320px] flex flex-col justify-end">
            <SafeImage
              src={resolveHeroImageSrc(settings.heroImageUrl)}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
              fallbackTitle="Rain City Scooter · PNW Mobile Field Van"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
              aria-hidden="true"
            />
            <div className="relative p-6 sm:p-8 text-white space-y-1.5">
              <div className="font-mono text-xs text-white/80">
                {settings.studioKicker} · {settings.hoursShort}
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                {settings.studioHeadline}
              </h2>
              <p className="text-xs sm:text-sm text-white/85">
                {settings.dispatchPolicyNote}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Seattle Terrain & Weather Route Readiness Atlas */}
        <div className="rounded-[18px] bg-surface-card border border-line p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-xs text-eco flex items-center gap-1.5">
                <CloudRain className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Seattle Commuter Terrain &amp; Rain Readiness</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                Match Your Daily Route to the Right Mechanical Prep
              </h2>
            </div>

            <div
              role="group"
              aria-label="Select Seattle riding corridor"
              className="flex flex-wrap items-center gap-1.5"
            >
              {SEATTLE_TERRAIN_PROFILES.map((profile) => {
                const active = profile.id === activeTerrain.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedTerrainId(profile.id);
                      onSelectCategory(profile.recommendedCategory);
                    }}
                    className={`min-h-[38px] px-3.5 py-2 rounded-[10px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'os-cta-glow font-semibold'
                        : 'bg-surface-inset border border-line text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {profile.name.split('&')[0].trim()}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-[14px] bg-surface-inset border border-line p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-8 space-y-2">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-muted tabular-nums">
                <span className="inline-flex items-center gap-1 text-ink font-semibold">
                  <Mountain className="w-3.5 h-3.5 text-eco" aria-hidden="true" />
                  {activeTerrain.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeTerrain.elevationGrade}</span>
                <span aria-hidden="true">·</span>
                <span>{activeTerrain.surfaceCondition}</span>
              </div>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {activeTerrain.fieldAdvice}
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="min-h-[38px] px-4 py-2 rounded-[10px] bg-surface-card border border-line text-xs font-semibold text-ink hover:border-line-strong whitespace-nowrap shrink-0 cursor-pointer"
              >
                Show All {services.length} Services
              </button>
            </div>
          </div>

          {/* Filtered Field Service Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredServices.slice(0, 6).map((svc) => {
              const selected = selectedServiceIds.includes(svc.id);
              return (
                <div
                  key={svc.id}
                  className="rounded-[14px] bg-surface-raised border border-line p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-xs text-ink-muted tabular-nums">
                      <span>
                        {svc.index}. {svc.categoryLabel}
                      </span>
                      <span>{formatDuration(svc.durationMinutes)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectService ? onInspectService(svc.id) : onNavigate('/pricing')
                      }
                      className="text-left text-base font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                    >
                      {svc.title}
                    </button>
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                      {svc.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
                    <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {formatServicePrice(svc)}
                    </span>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleService(svc.id)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selected
                          ? 'os-cta-glow font-semibold'
                          : 'bg-surface-inset border border-line text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Selected
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Queue Repair
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="font-mono text-ink-secondary tabular-nums">
              Dispatch Queue: <strong className="text-ink">{estimate.selectedServices.length}</strong>{' '}
              · Estimated Labor <strong className="text-ink">{estimate.estimatedLaborLabel}</strong>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="/blog/error-codes"
                onClick={(e) => go(e, '/blog/error-codes')}
                className="font-mono text-ink-secondary hover:text-ink whitespace-nowrap"
              >
                {publishedErrorCount} Error Codes →
              </a>
              <a
                href="/blog/p-settings"
                onClick={(e) => go(e, '/blog/p-settings')}
                className="font-mono text-ink-secondary hover:text-ink whitespace-nowrap"
              >
                {totalPSettingCodes} P-Settings →
              </a>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[38px] px-4 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Book Field Van
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Field Journal Guides */}
        {latestPosts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-eco">Field Maintenance Log</p>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Pacific Northwest Wet-Weather &amp; Repair Guides
                </h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="font-mono text-xs text-accent-soft hover:underline whitespace-nowrap"
              >
                All Field Notes →
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                    className="group rounded-[16px] bg-surface-card border border-line overflow-hidden hover:border-line-strong transition-colors flex flex-col"
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden bg-surface-inset">
                      <SafeImage
                        src={cover.src}
                        alt={cover.alt}
                        fallbackTitle={post.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {BLOG_CATEGORY_META[post.category].label} ·{' '}
                          {formatBlogDate(post.publishedAt)}
                        </div>
                        <h3 className="text-base font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2">
                          {post.title}
                        </h3>
                      </div>
                      <span className="font-mono text-xs text-accent-soft inline-flex items-center gap-1">
                        Read Field Guide
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {homeSnippets.length > 0 && (
          <div className="rounded-[16px] bg-surface-card border border-line p-6 space-y-5">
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
