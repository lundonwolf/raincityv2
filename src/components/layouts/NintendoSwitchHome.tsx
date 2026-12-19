import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  DollarSign,
  Plus,
  ShieldCheck,
  Star,
  User,
} from 'lucide-react';
import {
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../../data/scooterData';
import type { AppRoute } from '../../types/routes';
import { type BlogPostRecord } from '../../utils/blogUtils';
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

interface NintendoSwitchHomeProps {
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

const CARTRIDGE_FILTERS: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Cartridges' },
  { id: 'packages', label: 'Tune-Ups' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & BMS' },
  { id: 'mobility', label: 'Mobility' },
];

export function NintendoSwitchHome({
  services,
  settings,
  codeSnippets = [],
  errorCodes = [],
  selectedServiceIds,
  activeCategory,
  onSelectCategory,
  onInspectService,
  onToggleService,
  onNavigate,
}: NintendoSwitchHomeProps) {
  const activeServices = useMemo(
    () =>
      services
        .filter((s) => s.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [services],
  );

  const [focusedId, setFocusedId] = useState<string>(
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

  const focusedService = useMemo(
    () =>
      visibleServices.find((s) => s.id === focusedId) ??
      visibleServices[0] ??
      activeServices[0],
    [activeServices, focusedId, visibleServices],
  );

  const heroSnippets = useMemo(
    () => getEnabledSnippetsForPlacement(codeSnippets, 'home_section'),
    [codeSnippets],
  );

  const totalPSettingsCount = useMemo(() => getTotalPSettingCodeCount(), []);
  const heroImageSrc = resolveHeroImageSrc(settings.heroImageUrl);

  const systemApplets: ReadonlyArray<{
    label: string;
    route: AppRoute;
    icon: typeof DollarSign;
  }> = [
    { label: 'Pricing', route: '/pricing', icon: DollarSign },
    { label: `${errorCodes.length} Codes`, route: '/blog', icon: BookOpen },
    { label: 'Reviews', route: '/reviews', icon: Star },
    { label: 'Warranty', route: '/warranty', icon: ShieldCheck },
    { label: 'Account', route: '/account', icon: User },
    { label: 'Book Van', route: '/book', icon: Calendar },
  ];

  return (
    <div data-testid="nintendo-switch-home" className="pb-16 pt-5 sm:pt-8">
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-8">
        {/* Horizon Console Top Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-line text-xs text-ink-secondary">
          <div className="flex items-center gap-2">
            <span className="font-bold text-ink">{settings.heroEyebrow}</span>
            <span aria-hidden="true">·</span>
            <span>Greater Seattle</span>
            <span aria-hidden="true">·</span>
            <span>$0 Mobile Travel</span>
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span>
              Queued: <strong className="text-ink">{estimate.selectedServices.length}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-accent">{estimate.estimatedLaborLabel}</span>
          </div>
        </div>

        {/* Featured Repair Spotlight Stage */}
        <section className="rounded-2xl bg-surface border-2 border-line p-5 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#007FA3]">
                  Active Dispatch Cartridge · ${settings.hourlyRate}/hr ·{' '}
                  {settings.warrantyDays}-Day Warranty
                </div>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-[1.08] [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>
                <p className="text-base text-ink-secondary leading-relaxed max-w-[60ch]">
                  {settings.heroSubcopy}
                </p>
              </div>

              {focusedService && (
                <div className="rounded-xl bg-canvas border-2 border-[#007FA3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[#007FA3]">
                      Highlighted Tile · {focusedService.categoryLabel}
                    </div>
                    <div className="text-base font-bold text-ink">
                      {focusedService.title} ·{' '}
                      <span className="font-mono tabular-nums text-accent">
                        {formatServicePrice(focusedService)}
                      </span>
                    </div>
                    <div className="text-xs text-ink-secondary">
                      {focusedService.includes.slice(0, 2).join(' · ')}
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={selectedServiceIds.includes(focusedService.id)}
                    onClick={() => onToggleService(focusedService.id)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#007FA3] text-white hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {selectedServiceIds.includes(focusedService.id)
                      ? 'Queued ✓'
                      : '+ Queue Tile'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="os-cta-glow px-6 py-3 rounded-xl text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{settings.heroPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="px-5 py-3 rounded-xl text-sm font-bold bg-canvas border border-line text-ink hover:border-[#007FA3] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {settings.heroSecondaryCta}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div className="relative flex-1 min-h-[240px] rounded-2xl overflow-hidden border-2 border-line">
                <SafeImage
                  src={heroImageSrc}
                  fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                  alt={settings.heroImageAlt}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 text-white">
                  <div className="text-xs text-white/80">
                    {settings.studioKicker} · {totalPSettingsCount} P-Settings
                  </div>
                  <div className="text-sm font-bold mt-0.5">{settings.studioHeadline}</div>
                </div>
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

        {/* Horizon Square Game-Cartridge Repair Tiles */}
        <section aria-labelledby="switch-cartridges-heading" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 id="switch-cartridges-heading" className="text-2xl font-extrabold text-ink">
              Repair Cartridge Deck
            </h2>

            <div
              role="tablist"
              aria-label="Filter repair cartridges"
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              {CARTRIDGE_FILTERS.map((tab) => {
                const selected = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectCategory(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#007FA3] text-white'
                        : 'bg-surface border border-line text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {visibleServices.map((service) => {
              const isSelected = selectedServiceIds.includes(service.id);
              const isFocused = focusedService?.id === service.id;
              return (
                <article
                  key={service.id}
                  className={`rounded-2xl bg-surface p-5 flex flex-col justify-between gap-5 transition-all ${
                    isSelected
                      ? 'border-[3px] border-accent shadow-md'
                      : isFocused
                        ? 'border-[3px] border-[#007FA3] shadow-sm'
                        : 'border-2 border-line hover:border-[#007FA3]/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFocusedId(service.id)}
                    className="text-left space-y-2.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="font-bold text-[#007FA3]">{service.index}</span>
                      <span className="font-bold text-ink tabular-nums">
                        {formatServicePrice(service)}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-ink leading-snug">
                      {service.title}
                    </h3>
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-3">
                      {service.summary}
                    </p>
                  </button>

                  <div className="space-y-2.5 pt-2 border-t border-line">
                    <div className="text-xs text-ink-muted tabular-nums">
                      {service.categoryLabel} · {formatDuration(service.durationMinutes)}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      {onInspectService && (
                        <button
                          type="button"
                          onClick={() => onInspectService(service.id)}
                          className="text-xs font-bold text-ink-secondary hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Info
                        </button>
                      )}
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setFocusedId(service.id);
                          onToggleService(service.id);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-accent text-white'
                            : 'bg-canvas border border-line text-ink hover:border-[#007FA3]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Queued</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Select</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Circular System Applet Row & Controller Prompt Bar */}
        <section
          aria-label="System quick navigation applets"
          className="rounded-2xl bg-surface border-2 border-line p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-8">
            {systemApplets.map((applet) => {
              const Icon = applet.icon;
              return (
                <button
                  key={applet.label}
                  type="button"
                  onClick={() => onNavigate(applet.route)}
                  className="group flex flex-col items-center gap-2 cursor-pointer"
                >
                  <span className="w-14 h-14 rounded-full bg-canvas border-2 border-line group-hover:border-[#007FA3] flex items-center justify-center shadow-2xs transition-colors">
                    <Icon
                      className="w-5 h-5 text-ink group-hover:text-[#007FA3]"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-xs font-bold text-ink-secondary group-hover:text-ink whitespace-nowrap">
                    {applet.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom Console Action Bar */}
          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="text-ink-secondary">
              Total Estimate:{' '}
              <strong className="font-mono text-ink tabular-nums">
                {estimate.estimatedLaborLabel}
              </strong>{' '}
              · Est. {formatDuration(estimate.estimatedMinutes)} · $0 Seattle travel
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {focusedService && onInspectService && (
                <button
                  type="button"
                  onClick={() => onInspectService(focusedService.id)}
                  className="px-3.5 py-1.5 rounded-full bg-canvas border border-line font-bold text-ink hover:border-[#007FA3] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  X · Inspect Tile
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="px-4 py-1.5 rounded-full bg-accent text-white font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                A · Launch Booking
              </button>
            </div>
          </div>
        </section>

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
