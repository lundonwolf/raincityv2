import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Clock, Disc, ListMusic, Plus } from 'lucide-react';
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
import { getTotalPSettingCodeCount } from '../../utils/pSettingsDb';
import {
  calculateRepairEstimate,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface SpotifyEncoreHomeProps {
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

const PLAYLIST_FILTERS: ReadonlyArray<{
  id: ServiceCategory;
  title: string;
  subtitle: string;
}> = [
  { id: 'all', title: 'All Doorstep Repairs', subtitle: 'Complete Seattle service rotation' },
  { id: 'packages', title: 'Seasonal Tune-Up Mix', subtitle: 'Full multi-point bench & van care' },
  { id: 'standup', title: 'Flat Tires & Brakes', subtitle: '10" & 11" tubes, tubeless & hydraulics' },
  { id: 'electrical', title: 'Battery, BMS & Motors', subtitle: '36V–72V diagnostics & hall sensors' },
  { id: 'mobility', title: 'Mobility Fleet Care', subtitle: '3- & 4-wheel mobility service' },
];

export function SpotifyEncoreHome({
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
}: SpotifyEncoreHomeProps) {
  const isLight = isLightThemePaletteId(settings.colorPalette);

  const activeServices = useMemo(
    () =>
      services
        .filter((s) => s.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [services],
  );

  const [activeTrackId, setActiveTrackId] = useState<string>(
    () => selectedServiceIds[0] ?? activeServices[0]?.id ?? '',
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

  const inspectedService = useMemo(
    () =>
      activeServices.find((s) => s.id === activeTrackId) ??
      estimate.selectedServices[0] ??
      visibleServices[0] ??
      activeServices[0],
    [activeServices, activeTrackId, estimate.selectedServices, visibleServices],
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

  const totalPSettingsCount = useMemo(() => getTotalPSettingCodeCount(), []);
  const heroImageSrc = resolveHeroImageSrc(settings.heroImageUrl);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  const deckClass = isLight
    ? 'bg-surface border border-line'
    : 'bg-[#121212] border border-white/10';

  return (
    <div data-testid="spotify-encore-home" className="pb-14 pt-4 sm:pt-6">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
        {/* 3-Pane Encore Desktop Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          {/* Left Pane: Your Library Playlists */}
          <aside
            aria-label="Service playlists library"
            className={`lg:col-span-3 rounded-xl p-4 flex flex-col justify-between gap-6 ${deckClass}`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 text-sm font-bold text-ink">
                  <ListMusic className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Repair Library</span>
                </div>
                <span className="text-xs text-ink-muted tabular-nums">
                  {activeServices.length} tracks
                </span>
              </div>

              <div role="tablist" aria-label="Repair service mixes" className="space-y-1">
                {PLAYLIST_FILTERS.map((playlist) => {
                  const selected = activeCategory === playlist.id;
                  return (
                    <button
                      key={playlist.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => onSelectCategory(playlist.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                        selected
                          ? isLight
                            ? 'bg-accent/12 text-ink font-semibold'
                            : 'bg-[#242424] text-white font-semibold'
                          : 'text-ink-secondary hover:bg-white/5 hover:text-ink'
                      }`}
                    >
                      <div className="text-sm leading-snug truncate">{playlist.title}</div>
                      <div className="text-xs text-ink-muted truncate mt-0.5">
                        {playlist.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Diagnostics Reference Shelf */}
            <div className="border-t border-line pt-4 space-y-2.5">
              <div className="text-xs font-semibold text-ink">Technical Liner Notes</div>
              <div className="text-xs text-ink-secondary space-y-1">
                <div>
                  <span className="tabular-nums font-semibold text-ink">
                    {errorCodes.length}
                  </span>{' '}
                  Fault Codes ·{' '}
                  <span className="tabular-nums font-semibold text-ink">
                    {totalPSettingsCount}
                  </span>{' '}
                  P-Settings
                </div>
                <div>Greater Seattle · $0 Doorstep Travel</div>
              </div>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="inline-block text-xs font-semibold text-accent hover:underline"
              >
                Browse Fault Index →
              </a>
            </div>
          </aside>

          {/* Main Stage Pane: Album Header + Interactive Tracklist */}
          <div className={`lg:col-span-9 rounded-xl overflow-hidden ${deckClass}`}>
            {/* Emerald-to-Stage Album Header */}
            <div
              className={`p-6 sm:p-8 ${
                isLight
                  ? 'bg-gradient-to-b from-emerald-500/18 via-emerald-500/6 to-transparent'
                  : 'bg-gradient-to-b from-[#174D2B] via-[#12291B] to-[#121212]'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-end gap-6">
                <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-lg overflow-hidden shadow-xl shrink-0 border border-white/15">
                  <SafeImage
                    src={heroImageSrc}
                    fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                    alt={settings.heroImageAlt}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="space-y-2.5 min-w-0">
                  <div className="text-xs font-semibold text-ink-secondary">
                    {settings.heroEyebrow} · Greater Seattle · $0 Travel Fee
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.05] [text-wrap:balance]">
                    {settings.heroHeadline}
                  </h1>
                  <p className="text-sm text-ink-secondary max-w-[62ch] leading-relaxed">
                    {settings.heroSubcopy}
                  </p>
                  <div className="text-xs text-ink-muted pt-1">
                    <span className="font-semibold text-ink">{settings.businessName}</span> ·{' '}
                    <span className="tabular-nums">${settings.hourlyRate}/hr</span> bench rate ·{' '}
                    <span className="tabular-nums">{settings.warrantyDays}-day</span> warranty ·{' '}
                    {settings.hoursShort}
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="os-cta-glow px-6 py-3 rounded-full text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-transform hover:scale-[1.01]"
                  >
                    <span>{settings.heroPrimaryCta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/pricing')}
                    className="px-5 py-2.5 rounded-full text-xs font-semibold border border-line text-ink hover:border-ink/40 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {settings.heroSecondaryCta}
                  </button>
                </div>

                <div className="text-xs text-ink-secondary tabular-nums">
                  Queued:{' '}
                  <span className="font-bold text-ink">
                    {estimate.selectedServices.length}{' '}
                    {estimate.selectedServices.length === 1 ? 'repair' : 'repairs'}
                  </span>{' '}
                  · <span className="font-bold text-accent">{estimate.estimatedLaborLabel}</span>
                </div>
              </div>
            </div>

            {/* Numbered Service Tracklist */}
            <div className="px-4 sm:px-6 pb-6">
              <div className="grid grid-cols-12 gap-3 px-3 py-2.5 border-b border-line text-xs font-medium text-ink-muted">
                <div className="col-span-1">#</div>
                <div className="col-span-6 sm:col-span-5">Repair Service</div>
                <div className="hidden sm:block sm:col-span-2">Category</div>
                <div className="col-span-2 sm:col-span-1 text-right">
                  <Clock className="w-3.5 h-3.5 inline-block" aria-label="Duration" />
                </div>
                <div className="col-span-3 text-right">Price / Queue</div>
              </div>

              <div className="divide-y divide-line/40">
                {visibleServices.map((service, idx) => {
                  const isQueued = selectedServiceIds.includes(service.id);
                  const isInspected = inspectedService?.id === service.id;
                  return (
                    <div
                      key={service.id}
                      className={`grid grid-cols-12 gap-3 items-center px-3 py-3 rounded-lg transition-colors ${
                        isInspected
                          ? isLight
                            ? 'bg-accent/8'
                            : 'bg-white/[0.06]'
                          : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <div className="col-span-1 text-xs font-mono tabular-nums text-ink-muted">
                        {String(idx + 1).padStart(2, '0')}
                      </div>

                      <div className="col-span-6 sm:col-span-5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setActiveTrackId(service.id)}
                          className="w-full text-left cursor-pointer focus-visible:outline-none"
                        >
                          <div
                            className={`text-sm font-semibold truncate ${
                              isQueued ? 'text-accent' : 'text-ink'
                            }`}
                          >
                            {service.title}
                          </div>
                          <div className="text-xs text-ink-muted truncate">
                            {service.summary}
                          </div>
                        </button>
                      </div>

                      <div className="hidden sm:block sm:col-span-2 text-xs text-ink-secondary truncate">
                        {service.categoryLabel}
                      </div>

                      <div className="col-span-2 sm:col-span-1 text-right text-xs font-mono tabular-nums text-ink-muted">
                        {formatDuration(service.durationMinutes)}
                      </div>

                      <div className="col-span-3 flex items-center justify-end gap-2.5">
                        <span className="text-xs sm:text-sm font-bold text-ink font-mono tabular-nums whitespace-nowrap">
                          {formatServicePrice(service)}
                        </span>
                        <button
                          type="button"
                          aria-pressed={isQueued}
                          aria-label={`${isQueued ? 'Remove' : 'Queue'} ${service.title}`}
                          onClick={() => {
                            setActiveTrackId(service.id);
                            onToggleService(service.id);
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                            isQueued
                              ? 'os-cta-glow'
                              : 'border border-line text-ink hover:border-accent'
                          }`}
                        >
                          {isQueued ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Queued</span>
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
          </div>
        </div>

        {/* Docked Now Playing / Active Repair Queue Bar */}
        <section
          aria-label="Active repair queue bar"
          className={`rounded-xl p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
            isLight
              ? 'bg-surface border border-line shadow-sm'
              : 'bg-[#181818] border border-white/12'
          }`}
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-lg bg-accent/15 border border-accent/30 flex items-center justify-center shrink-0">
              <Disc className="w-5 h-5 text-accent" aria-hidden="true" />
            </div>
            {inspectedService && (
              <div className="min-w-0">
                <div className="text-xs text-ink-muted">
                  Inspecting Track · {inspectedService.categoryLabel}
                </div>
                <div className="text-sm font-bold text-ink truncate">
                  {inspectedService.title} ·{' '}
                  <span className="font-mono tabular-nums text-accent">
                    {formatServicePrice(inspectedService)}
                  </span>
                </div>
                <div className="text-xs text-ink-secondary truncate">
                  {inspectedService.includes.slice(0, 3).join(' · ')}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 shrink-0">
            {onInspectService && inspectedService && (
              <button
                type="button"
                onClick={() => onInspectService(inspectedService.id)}
                className="text-xs font-semibold text-ink-secondary hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
              >
                Full Spec →
              </button>
            )}

            <div className="text-right">
              <div className="text-xs text-ink-muted tabular-nums">
                {estimate.selectedServices.length} queued · Est.{' '}
                {formatDuration(estimate.estimatedMinutes)} · $0 travel
              </div>
              <div className="text-base font-extrabold text-ink font-mono tabular-nums">
                {estimate.estimatedLaborLabel}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="os-cta-glow px-5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Schedule Queue →
            </button>
          </div>
        </section>

        {heroSnippets.length > 0 && (
          <div className="space-y-4">
            {heroSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface={isLight ? 'light' : 'dark'}
              />
            ))}
          </div>
        )}

        {/* Liner Notes: Fault Singles & Seattle Dispatch Releases */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className={`lg:col-span-7 rounded-xl p-6 space-y-4 ${deckClass}`}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Top Scooter Fault Codes</h2>
              <a
                href="/blog"
                onClick={(e) => handleLinkClick(e, '/blog')}
                className="text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
              >
                All {errorCodes.length} Codes →
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {featuredFaults.map((fault) => (
                <div
                  key={fault.id}
                  className="rounded-lg p-3.5 border border-line/70 space-y-1"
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

          <div className={`lg:col-span-5 rounded-xl p-6 space-y-4 ${deckClass}`}>
            <h2 className="text-lg font-bold text-ink">Recent Workshop Notes</h2>
            <div className="divide-y divide-line/60">
              {recentPosts.map((post) => (
                <article key={post.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="text-xs text-ink-muted">
                    {post.category} · {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="text-sm font-semibold text-ink">
                    <a
                      href={`/blog/${post.slug}`}
                      onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                      className="hover:text-accent"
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
