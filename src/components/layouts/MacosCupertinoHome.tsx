import { useMemo, useState, type MouseEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  Cpu,
  Folder,
  LayoutGrid,
  Monitor,
  Plus,
  Search,
  Sliders,
  Smartphone,
  Star,
  Wrench,
  X,
} from 'lucide-react';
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

interface MacosCupertinoHomeProps {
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

const FINDER_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'packages', label: 'Tune-Up Packages' },
  { id: 'standup', label: 'Stand-Up Scooters' },
  { id: 'electrical', label: 'Battery & Electrical' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function MacosCupertinoHome({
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
}: MacosCupertinoHomeProps) {
  const [osMode, setOsMode] = useState<'macos' | 'ios'>('macos');
  const [spotlightQuery, setSpotlightQuery] = useState('');
  const [showInspector, setShowInspector] = useState(true);
  const [activeInspectId, setActiveInspectId] = useState<string>(
    () => selectedServiceIds[0] ?? services[0]?.id ?? '',
  );

  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const publishedErrorCodes = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );
  const errorBrandCount = useMemo(
    () => getErrorCodeBrandStats(publishedErrorCodes).length,
    [publishedErrorCodes],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const normalizedQuery = spotlightQuery.trim().toLowerCase();

  const visibleServices = useMemo(() => {
    const base = normalizedQuery
      ? services.filter((s) => s.active !== false)
      : filterServicesByCategory(services, activeCategory);
    if (!normalizedQuery) return base;
    return base.filter(
      (s) =>
        s.title.toLowerCase().includes(normalizedQuery) ||
        s.summary.toLowerCase().includes(normalizedQuery) ||
        s.includes.some((inc) => inc.toLowerCase().includes(normalizedQuery)),
    );
  }, [services, activeCategory, normalizedQuery]);

  const inspectedService = useMemo(
    () =>
      visibleServices.find((s) => s.id === activeInspectId) ??
      services.find((s) => s.id === activeInspectId) ??
      visibleServices[0] ??
      services[0],
    [visibleServices, services, activeInspectId],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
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
      data-testid="macos-cupertino-home"
      className="pt-6 pb-20 sm:pt-10 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-8 sm:space-y-12">
        {/* Cupertino Hero & macOS / iOS Workspace Mode Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium text-accent-soft tracking-tight">
              {settings.heroEyebrow} · {settings.hoursShort}
            </p>
            <h1 className="text-[clamp(2.25rem,4vw,3.65rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-ink [text-wrap:balance]">
              {settings.heroHeadline}
            </h1>
            <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[60ch]">
              {settings.heroSubcopy}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center lg:items-end xl:items-center gap-3 shrink-0">
            {/* Cupertino Segmented Control: macOS Window vs iOS Widgets */}
            <div
              role="group"
              aria-label="Switch Cupertino interface mode"
              className="p-1 rounded-full bg-surface-inset border border-line inline-flex items-center gap-1"
            >
              <button
                type="button"
                aria-pressed={osMode === 'macos'}
                onClick={() => setOsMode('macos')}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  osMode === 'macos'
                    ? 'bg-surface-card text-ink shadow-sm font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                macOS Desktop
              </button>
              <button
                type="button"
                aria-pressed={osMode === 'ios'}
                onClick={() => setOsMode('ios')}
                className={`min-h-[38px] px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  osMode === 'ios'
                    ? 'bg-surface-card text-ink shadow-sm font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                iOS Control Center
              </button>
            </div>

            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[42px] px-5 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {settings.heroPrimaryCta}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Mode A: macOS Sequoia Finder / System Settings Desktop Window */}
        {osMode === 'macos' ? (
          <div className="rounded-[22px] bg-surface-card/95 backdrop-blur-xl border border-line shadow-lg overflow-hidden">
            {/* macOS Window Titlebar & Spotlight Toolbar */}
            <div className="px-4 sm:px-5 py-3 border-b border-line bg-surface-inset/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2" aria-label="Window layout controls">
                  <button
                    type="button"
                    aria-label="Reset service filters"
                    onClick={() => {
                      setSpotlightQuery('');
                      onSelectCategory('all');
                    }}
                    className="w-3.5 h-3.5 rounded-full bg-[#FF5F57] border border-black/10 hover:opacity-85 cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label="Switch to iOS Control Center widgets"
                    onClick={() => setOsMode('ios')}
                    className="w-3.5 h-3.5 rounded-full bg-[#FEBC2E] border border-black/10 hover:opacity-85 cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label={showInspector ? 'Collapse inspector pane' : 'Expand inspector pane'}
                    onClick={() => setShowInspector((prev) => !prev)}
                    className="w-3.5 h-3.5 rounded-full bg-[#28C840] border border-black/10 hover:opacity-85 cursor-pointer"
                  />
                </div>
                <span className="text-xs font-semibold text-ink tracking-tight">
                  {settings.businessName} — Dispatch &amp; Repair Finder
                </span>
              </div>

              <div className="flex items-center gap-2.5 flex-1 sm:flex-initial sm:min-w-[290px]">
                <div className="relative flex-1 flex items-center rounded-full bg-surface-card border border-line px-3 py-1.5">
                  <Search className="w-3.5 h-3.5 text-ink-muted shrink-0 mr-2" aria-hidden="true" />
                  <label htmlFor="macos-spotlight-input" className="sr-only">
                    Spotlight search services
                  </label>
                  <input
                    id="macos-spotlight-input"
                    type="text"
                    value={spotlightQuery}
                    onChange={(e) => setSpotlightQuery(e.target.value)}
                    placeholder="Spotlight filter repairs..."
                    className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                  />
                  {spotlightQuery && (
                    <button
                      type="button"
                      aria-label="Clear Spotlight search"
                      onClick={() => setSpotlightQuery('')}
                      className="text-ink-muted hover:text-ink ml-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  aria-pressed={showInspector}
                  onClick={() => setShowInspector((prev) => !prev)}
                  className="hidden lg:inline-flex min-h-[32px] px-3 py-1 rounded-full border border-line bg-surface-card text-xs font-medium text-ink-secondary hover:text-ink whitespace-nowrap shrink-0 cursor-pointer items-center gap-1.5"
                >
                  <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                  {showInspector ? 'Hide Inspector' : 'Show Inspector'}
                </button>
              </div>
            </div>

            {/* 3-Pane macOS Finder Body: Vibrancy Sidebar + Services List + Quick Look Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[430px]">
              {/* Left Vibrancy Sidebar */}
              <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-line bg-surface-inset/55 p-3.5 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="px-2.5 text-[11px] font-semibold text-ink-muted">
                      Service Categories
                    </div>
                    <div className="flex lg:flex-col flex-wrap gap-1">
                      {FINDER_CATEGORIES.map((cat) => {
                        const active = !normalizedQuery && activeCategory === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setSpotlightQuery('');
                              onSelectCategory(cat.id);
                            }}
                            className={`min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                              active
                                ? 'os-cta-glow font-semibold'
                                : 'text-ink-secondary hover:bg-surface-card hover:text-ink'
                            }`}
                          >
                            <Folder className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1 hidden lg:block">
                    <div className="px-2.5 text-[11px] font-semibold text-ink-muted">
                      System Utilities
                    </div>
                    <a
                      href="/blog/error-codes"
                      onClick={(e) => go(e, '/blog/error-codes')}
                      className="min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-medium text-ink-secondary hover:bg-surface-card hover:text-ink flex items-center justify-between"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Cpu className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                        Error Code DB
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {publishedErrorCodes.length}
                      </span>
                    </a>
                    <a
                      href="/blog/p-settings"
                      onClick={(e) => go(e, '/blog/p-settings')}
                      className="min-h-[36px] px-3 py-1.5 rounded-[10px] text-xs font-medium text-ink-secondary hover:bg-surface-card hover:text-ink flex items-center justify-between"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Sliders className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                        P-Settings Utility
                      </span>
                      <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {totalPSettingCodes}
                      </span>
                    </a>
                  </div>
                </div>

                <div className="rounded-[14px] bg-surface-card border border-line p-3 space-y-1 text-xs">
                  <div className="font-semibold text-ink">Seattle Doorstep Van</div>
                  <div className="text-ink-muted tabular-nums">
                    $0 Travel Fee · ${settings.hourlyRate}/hr · {settings.warrantyDays}-Day Warranty
                  </div>
                </div>
              </aside>

              {/* Center Finder Service List */}
              <div
                className={`${
                  showInspector ? 'lg:col-span-5' : 'lg:col-span-9'
                } border-b lg:border-b-0 ${
                  showInspector ? 'lg:border-r' : ''
                } border-line divide-y divide-line max-h-[460px] overflow-y-auto`}
              >
                {visibleServices.map((svc) => {
                  const isSelected = selectedServiceIds.includes(svc.id);
                  const isInspected = inspectedService?.id === svc.id;
                  return (
                    <div
                      key={svc.id}
                      className={`px-4 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                        isInspected ? 'bg-surface-inset/75' : 'hover:bg-surface-inset/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveInspectId(svc.id)}
                        className="text-left min-w-0 flex-1 space-y-0.5 cursor-pointer"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="text-sm font-semibold text-ink truncate">
                            {svc.title}
                          </span>
                          <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
                            {formatDuration(svc.durationMinutes)}
                          </span>
                        </div>
                        <p className="text-xs text-ink-secondary line-clamp-1">{svc.summary}</p>
                      </button>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                          {formatServicePrice(svc)}
                        </span>
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setActiveInspectId(svc.id);
                            onToggleService(svc.id);
                          }}
                          className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                            isSelected
                              ? 'os-cta-glow font-semibold'
                              : 'bg-surface-inset border border-line text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Queued
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              Select
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {visibleServices.length === 0 && (
                  <div className="p-8 text-center space-y-2">
                    <p className="text-sm text-ink-secondary">
                      No repair services match &ldquo;{spotlightQuery}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSpotlightQuery('')}
                      className="px-3.5 py-1.5 rounded-full border border-line bg-surface-inset text-xs font-medium cursor-pointer"
                    >
                      Clear Filter
                    </button>
                  </div>
                )}
              </div>

              {/* Right Quick Look Inspector Pane */}
              {showInspector && inspectedService && (
                <div className="lg:col-span-4 p-5 bg-surface-card flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-accent-soft">
                        Quick Look · {inspectedService.categoryLabel} ·{' '}
                        {inspectedService.mode === 'mobile' ? 'Doorstep Van' : 'Workshop Pickup'}
                      </div>
                      <h2 className="text-lg font-semibold text-ink tracking-tight">
                        {inspectedService.title}
                      </h2>
                      <div className="font-mono text-sm font-semibold text-ink tabular-nums">
                        {formatServicePrice(inspectedService)} ·{' '}
                        {formatDuration(inspectedService.durationMinutes)}
                      </div>
                    </div>

                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {inspectedService.summary}
                    </p>

                    <div className="space-y-2 pt-2 border-t border-line">
                      <div className="text-xs font-semibold text-ink">Included Checklist</div>
                      <ul className="space-y-1.5 text-xs text-ink-secondary">
                        {inspectedService.includes.map((point) => (
                          <li key={point} className="flex items-start gap-2">
                            <Check
                              className="w-3.5 h-3.5 text-eco shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
                    <button
                      type="button"
                      onClick={() => onToggleService(inspectedService.id)}
                      className="flex-1 min-h-[38px] px-3.5 py-2 rounded-full border border-line bg-surface-inset text-xs font-semibold text-ink hover:border-line-strong whitespace-nowrap cursor-pointer"
                    >
                      {selectedServiceIds.includes(inspectedService.id)
                        ? 'Remove from Queue'
                        : 'Add to Repair Queue'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectService
                          ? onInspectService(inspectedService.id)
                          : onNavigate('/pricing')
                      }
                      className="min-h-[38px] px-3.5 py-2 rounded-full text-xs font-medium text-accent-soft hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Full Specs →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* macOS Finder Bottom Status Bar */}
            <div className="px-5 py-3 border-t border-line bg-surface-inset/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-ink-secondary tabular-nums">
                <strong className="text-ink">{estimate.selectedServices.length}</strong> selected ·
                Estimated labor <strong className="text-ink">{estimate.estimatedLaborLabel}</strong>{' '}
                · $0 Seattle travel fee
              </div>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[34px] px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Continue to Booking
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        ) : (
          /* Mode B: iOS 18 Control Center & Squircle Widget Grid */
          <div
            data-testid="ios-control-center-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch"
          >
            {/* Widget 1: Mobile Van Dispatch Live Card (5 cols) */}
            <div className="lg:col-span-5 rounded-[26px] bg-surface-card border border-line overflow-hidden relative min-h-[300px] flex flex-col justify-end shadow-sm">
              <SafeImage
                src={resolveHeroImageSrc(settings.heroImageUrl)}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                fallbackTitle="Seattle Mobile Repair Van"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
                aria-hidden="true"
              />
              <div className="relative p-6 space-y-2 text-white">
                <div className="text-xs font-medium text-white/80">
                  {settings.studioKicker} · {settings.hoursShort}
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
                  {settings.studioHeadline}
                </h2>
                <p className="text-xs text-white/85 tabular-nums">
                  $0 Travel Fee · ${settings.hourlyRate}/hr Labor · {settings.warrantyDays}-Day
                  Warranty
                </p>
              </div>
            </div>

            {/* Widget 2: iOS Control Center Service Switches (7 cols) */}
            <div className="lg:col-span-7 rounded-[26px] bg-surface-card border border-line p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-accent-soft">iOS Quick Toggles</div>
                  <h3 className="text-lg font-semibold text-ink tracking-tight">
                    Tap to Queue Doorstep Repairs
                  </h3>
                </div>
                <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                  Est. {estimate.estimatedLaborLabel}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {services
                  .filter((s) => s.active !== false)
                  .slice(0, 6)
                  .map((svc) => {
                    const active = selectedServiceIds.includes(svc.id);
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onToggleService(svc.id)}
                        className={`p-3.5 rounded-[18px] border text-left flex items-center justify-between gap-3 transition-all cursor-pointer ${
                          active
                            ? 'border-accent bg-surface-inset shadow-sm'
                            : 'border-line bg-surface-card hover:bg-surface-inset/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-ink truncate">{svc.title}</div>
                          <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                            {formatServicePrice(svc)} · {formatDuration(svc.durationMinutes)}
                          </div>
                        </div>
                        <span
                          aria-hidden="true"
                          className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                            active ? 'bg-accent justify-end' : 'bg-line-strong justify-start'
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
                        </span>
                      </button>
                    );
                  })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="text-xs font-medium text-accent-soft hover:underline whitespace-nowrap"
                >
                  Browse All {services.length} Services →
                </a>
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[38px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  Schedule Selected ({estimate.selectedServices.length})
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Widget 3 & 4: Diagnostics Squircle Tiles */}
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="lg:col-span-6 rounded-[24px] bg-surface-card border border-line p-5 sm:p-6 hover:border-line-strong transition-colors flex items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1">
                <div className="text-xs font-medium text-accent-soft tabular-nums">
                  {publishedErrorCodes.length} Codes · {errorBrandCount} Brands
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-ink">
                  Scooter Error Code Diagnostics
                </h3>
                <p className="text-xs text-ink-secondary">
                  Instant fault lookup for Segway-Ninebot, Xiaomi, Apollo, Kaabo, VSETT, and Dualtron.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-accent-soft shrink-0" aria-hidden="true" />
            </a>

            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="lg:col-span-6 rounded-[24px] bg-surface-card border border-line p-5 sm:p-6 hover:border-line-strong transition-colors flex items-center justify-between gap-4 shadow-sm"
            >
              <div className="space-y-1">
                <div className="text-xs font-medium text-accent-soft tabular-nums">
                  {P_SETTINGS_CATALOG.length} Display Families · {totalPSettingCodes} Registers
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-ink">
                  Display P-Settings &amp; Unlock Codes
                </h3>
                <p className="text-xs text-ink-secondary">
                  Wheel diameter, voltage cutoff, cruise, and factory PIN tables for QS-S4 &amp; EY3/EY4.
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-accent-soft shrink-0" aria-hidden="true" />
            </a>
          </div>
        )}

        {/* Floating Translucent macOS / iOS App Dock */}
        <div className="flex justify-center">
          <nav
            aria-label="Cupertino quick launch dock"
            className="px-3 py-2.5 rounded-[24px] bg-surface-card/90 backdrop-blur-xl border border-line shadow-md inline-flex flex-wrap items-center justify-center gap-2 sm:gap-3"
          >
            {[
              { label: 'Services', route: '/pricing' as AppRoute, icon: Wrench },
              { label: 'Book Van', route: '/book' as AppRoute, icon: CalendarCheck },
              { label: 'Fault Codes', route: '/blog/error-codes' as AppRoute, icon: Cpu },
              { label: 'P-Settings', route: '/blog/p-settings' as AppRoute, icon: Sliders },
              { label: 'Manuals', route: '/blog' as AppRoute, icon: BookOpen },
              { label: 'Reviews', route: '/reviews' as AppRoute, icon: Star },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.route}
                  href={item.route}
                  onClick={(e) => go(e, item.route)}
                  className="group px-3 py-2 rounded-[16px] hover:bg-surface-inset transition-all flex flex-col items-center gap-1 min-w-[68px]"
                >
                  <span className="w-10 h-10 rounded-[13px] bg-surface-inset border border-line group-hover:border-accent flex items-center justify-center text-accent-soft transition-transform group-hover:-translate-y-0.5">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium text-ink-secondary group-hover:text-ink whitespace-nowrap">
                    {item.label}
                  </span>
                </a>
              );
            })}
          </nav>
        </div>

        {/* Cupertino Newsroom / Workshop Notes Cards */}
        {latestPosts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-accent-soft">Workshop Notes</p>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Recent Seattle Repair Guides
                </h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="text-xs font-semibold text-accent-soft hover:underline whitespace-nowrap"
              >
                All Articles →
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
                    className="group rounded-[22px] bg-surface-card border border-line overflow-hidden shadow-sm hover:border-line-strong transition-all flex flex-col"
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
                        <div className="text-[11px] text-ink-muted tabular-nums">
                          {BLOG_CATEGORY_META[post.category].label} ·{' '}
                          {formatBlogDate(post.publishedAt)}
                        </div>
                        <h3 className="text-base font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2 transition-colors">
                          {post.title}
                        </h3>
                        <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {post.summary}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-accent-soft inline-flex items-center gap-1">
                        Read Note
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
          <div className="rounded-[22px] bg-surface-card border border-line p-5 sm:p-7 space-y-5">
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
