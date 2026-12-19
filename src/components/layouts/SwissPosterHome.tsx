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

interface SwissPosterHomeProps {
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

const SWISS_CATEGORIES: readonly { id: ServiceCategory; index: string; label: string }[] = [
  { id: 'all', index: '00', label: 'Complete Index' },
  { id: 'packages', index: '01', label: 'Packages' },
  { id: 'standup', index: '02', label: 'Stand-Up' },
  { id: 'electrical', index: '03', label: 'Electrical' },
  { id: 'mobility', index: '04', label: 'Mobility' },
];

export function SwissPosterHome({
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
}: SwissPosterHomeProps) {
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

  const publishedErrors = useMemo(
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
      data-testid="swiss-poster-home"
      className="pt-4 pb-20 sm:pt-8 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-10">
        {/* Josef Müller-Brockmann Asymmetric Modular Poster Grid */}
        <div className="border-t-2 border-b border-line-strong">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-line-strong">
            <div className="lg:col-span-3 py-6 lg:pr-6 flex flex-col justify-between gap-6">
              <div className="space-y-1 font-mono text-xs tabular-nums">
                <div className="font-semibold text-accent-soft">ZÜRICH / SEATTLE GRID</div>
                <div className="text-ink-secondary">{settings.hoursShort}</div>
                <div className="text-ink-muted">{settings.phoneDisplay}</div>
              </div>
              <div className="space-y-3 font-mono text-xs tabular-nums">
                <div className="border-t border-line pt-2 flex justify-between">
                  <span className="text-ink-muted">01 Dispatch</span>
                  <span className="font-semibold text-ink">$0.00</span>
                </div>
                <div className="border-t border-line pt-2 flex justify-between">
                  <span className="text-ink-muted">02 Rate</span>
                  <span className="font-semibold text-ink">${settings.hourlyRate}/hr</span>
                </div>
                <div className="border-t border-line pt-2 flex justify-between">
                  <span className="text-ink-muted">03 Warranty</span>
                  <span className="font-semibold text-ink">{settings.warrantyDays} Days</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 py-6 lg:px-8 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="font-mono text-xs text-ink-muted">{settings.heroEyebrow}</p>
                <h1 className="text-[clamp(2.3rem,4.1vw,3.75rem)] font-bold leading-[1.03] tracking-[-0.035em] text-ink [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-[15px] text-ink-secondary leading-relaxed max-w-[52ch]">
                  {settings.heroSubcopy}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[44px] px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="min-h-[44px] px-5 py-2.5 border border-line-strong bg-surface-card text-sm font-semibold text-ink hover:bg-surface-inset inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroSecondaryCta}
                </a>
              </div>
            </div>

            <div className="lg:col-span-3 py-6 lg:pl-6 flex flex-col justify-between gap-4">
              <div className="aspect-[4/3] w-full overflow-hidden border border-line bg-surface-inset">
                <SafeImage
                  src={resolveHeroImageSrc(settings.heroImageUrl)}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                  fallbackTitle="Rain City Scooter Dispatch"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[11px] text-ink-muted">{settings.studioKicker}</div>
                <div className="text-sm font-bold text-ink leading-snug">
                  {settings.studioHeadline}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modular Numbered Tariff Matrix */}
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-3 border-b-2 border-line-strong">
            <div className="flex items-baseline gap-4">
              <span className="font-mono text-3xl sm:text-4xl font-bold text-accent-soft tabular-nums">
                01
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-ink">
                  Modular Service Tariff &amp; Time Schedule
                </h2>
                <p className="text-xs text-ink-muted">
                  Queue items directly for Seattle mobile van arrival ({estimate.selectedServices.length}{' '}
                  active · {estimate.estimatedLaborLabel}).
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Swiss category index"
              className="flex flex-wrap items-center gap-1.5"
            >
              {SWISS_CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`min-h-[34px] px-3 py-1 border text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'os-cta-glow border-transparent font-semibold'
                        : 'border-line-strong bg-surface-card text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {cat.index} {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-line-strong">
            {visibleServices.map((svc) => {
              const selected = selectedServiceIds.includes(svc.id);
              return (
                <div
                  key={svc.id}
                  className="p-5 bg-surface-card border-r border-b border-line-strong flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-mono text-2xl font-bold text-ink-muted tabular-nums">
                      {svc.index}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(svc.id) : onNavigate('/pricing')
                        }
                        className="text-left text-base font-bold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                      >
                        {svc.title}
                      </button>
                      <p className="text-xs text-ink-secondary leading-relaxed">{svc.summary}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-3 font-mono text-xs tabular-nums">
                    <span>
                      <strong className="text-sm text-ink">{formatServicePrice(svc)}</strong> ·{' '}
                      {formatDuration(svc.durationMinutes)}
                    </span>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleService(svc.id)}
                      className={`min-h-[34px] px-3 py-1 border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                        selected
                          ? 'os-cta-glow border-transparent'
                          : 'border-line-strong bg-surface-raised text-ink hover:bg-surface-inset'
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
                          Add
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 02 Technical Archives & 03 Workshop Dispatches */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t-2 border-line-strong">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-2xl font-bold text-accent-soft tabular-nums">02</span>
              <h2 className="text-lg font-bold text-ink">Diagnostic &amp; Firmware Indexes</h2>
            </div>
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="block p-4 border border-line-strong bg-surface-card hover:bg-surface-inset transition-colors"
            >
              <div className="font-mono text-xs text-accent-soft tabular-nums">
                INDEX A · {publishedErrors} FAULT RECORDS
              </div>
              <div className="text-base font-bold text-ink mt-1">
                Electric Scooter Error Code Database →
              </div>
            </a>
            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="block p-4 border border-line-strong bg-surface-card hover:bg-surface-inset transition-colors"
            >
              <div className="font-mono text-xs text-accent-soft tabular-nums">
                INDEX B · {totalPSettingCodes} DISPLAY REGISTERS
              </div>
              <div className="text-base font-bold text-ink mt-1">
                P-Settings &amp; Unlock Reference →
              </div>
            </a>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-2xl font-bold text-accent-soft tabular-nums">
                  03
                </span>
                <h2 className="text-lg font-bold text-ink">Workshop Publications</h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="font-mono text-xs text-accent-soft hover:underline whitespace-nowrap"
              >
                Complete Archive →
              </a>
            </div>
            <div className="divide-y divide-line-strong border border-line-strong bg-surface-card">
              {latestPosts.map((post) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => go(e, `/blog/${post.slug}`)}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-surface-inset transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {formatBlogDate(post.publishedAt)} · {post.readTimeMinutes} min
                    </div>
                    <div className="text-sm font-bold text-ink truncate">{post.title}</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-accent-soft shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {homeSnippets.length > 0 && (
          <div className="border border-line-strong bg-surface-card p-6 space-y-5">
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
