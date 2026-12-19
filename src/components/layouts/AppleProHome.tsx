import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, BatteryCharging, Check, Cpu, Disc, Gauge, Plus } from 'lucide-react';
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
import type { ErrorCodeRecord, ErrorCodeSubsystem } from '../../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../../utils/heroImageAssets';
import { P_SETTINGS_CATALOG, getTotalPSettingCodeCount } from '../../utils/pSettingsDb';
import {
  calculateRepairEstimate,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface AppleProHomeProps {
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

interface SubsystemSpec {
  id: 'tires' | 'brakes' | 'bms' | 'drivetrain';
  label: string;
  headline: string;
  specDetail: string;
  serviceKeywords: readonly string[];
  faultSubsystems: readonly ErrorCodeSubsystem[];
}

const SUBSYSTEM_SPECS: readonly SubsystemSpec[] = [
  {
    id: 'tires',
    label: 'Tires & Chassis',
    headline: '10" & 11" Tubeless Bead Sealing, Split-Rim Torque & Stem Bearings',
    specDetail:
      'Precision bead seating, heavy-duty inner tubes, puncture sealant, and headset play elimination for wet Seattle streets.',
    serviceKeywords: ['tire', 'tube', 'tune', 'stem', 'wheel'],
    faultSubsystems: ['other'],
  },
  {
    id: 'brakes',
    label: 'Hydraulic & Disc Brakes',
    headline: 'Mineral-Oil Hydraulic Bleeding, 140mm/160mm Rotor Truing & Hall Cutoffs',
    specDetail:
      'Restores crisp lever bite on steep Seattle descents and clears stuck E15 brake-sensor fault locks.',
    serviceKeywords: ['brake', 'tune', 'hydraulic', 'pad'],
    faultSubsystems: ['brake'],
  },
  {
    id: 'bms',
    label: 'Lithium BMS & Power',
    headline: '36V–72V Pack Load Testing, Charge Ports & Controller Diagnostics',
    specDetail:
      'Bench-grade cell-group voltage verification, MOSFET & phase continuity checks, and waterproof harness repair.',
    serviceKeywords: ['diagnostic', 'electrical', 'battery', 'controller', 'mobility'],
    faultSubsystems: ['battery-bms', 'charging', 'controller', 'thermal'],
  },
  {
    id: 'drivetrain',
    label: 'Hub Motor & Display',
    headline: 'Brushless Hall-Sensor Telemetry, Throttle Calibration & P-Settings',
    specDetail:
      'Pinpoints E14 throttle hall drift, motor phase stutter, and dashboard UART communication dropouts.',
    serviceKeywords: ['diagnostic', 'electrical', 'tune', 'motor'],
    faultSubsystems: ['throttle', 'motor-hall', 'dashboard-comm'],
  },
];

export function AppleProHome({
  services,
  settings,
  codeSnippets = [],
  blogPosts = [],
  errorCodes = [],
  selectedServiceIds,
  onInspectService,
  onToggleService,
  onNavigate,
}: AppleProHomeProps) {
  const [activeSubsystemId, setActiveSubsystemId] = useState<SubsystemSpec['id']>('tires');
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const activeSpec =
    SUBSYSTEM_SPECS.find((s) => s.id === activeSubsystemId) ?? SUBSYSTEM_SPECS[0];

  const publishedErrors = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );

  const matchingServices = useMemo(() => {
    const activeList = services.filter((s) => s.active !== false);
    const matched = activeList.filter((s) => {
      const hay = `${s.title} ${s.summary} ${s.category}`.toLowerCase();
      return activeSpec.serviceKeywords.some((kw) => hay.includes(kw));
    });
    return (matched.length > 0 ? matched : activeList).slice(0, 4);
  }, [services, activeSpec]);

  const matchingFaults = useMemo(
    () =>
      publishedErrors
        .filter((f) => activeSpec.faultSubsystems.includes(f.subsystem))
        .slice(0, 4),
    [publishedErrors, activeSpec],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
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
      data-testid="apple-pro-home"
      className="pt-8 pb-20 sm:pt-14 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">
        {/* Spatial Titanium Pro Showcase Header */}
        <div className="text-center max-w-3xl mx-auto space-y-5">
          <p className="font-mono text-xs font-medium text-accent-soft">
            {settings.heroEyebrow} · {settings.hoursShort}
          </p>
          <h1 className="text-[clamp(2.35rem,4.3vw,3.9rem)] font-semibold leading-[1.05] tracking-[-0.032em] text-ink [text-wrap:balance]">
            {settings.heroHeadline}
          </h1>
          <p className="text-[15px] sm:text-lg text-ink-secondary leading-relaxed max-w-[58ch] mx-auto">
            {settings.heroSubcopy}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[44px] px-6 py-2.5 rounded-full text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {settings.heroPrimaryCta}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="/pricing"
              onClick={(e) => go(e, '/pricing')}
              className="os-glass-control min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium text-ink inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {settings.heroSecondaryCta}
            </a>
          </div>
        </div>

        {/* Pro Titanium Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 rounded-[26px] bg-surface-card border border-line overflow-hidden relative min-h-[320px] flex flex-col justify-end">
            <SafeImage
              src={resolveHeroImageSrc(settings.heroImageUrl)}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
              fallbackTitle="Rain City Scooter Pro Mobile Workshop"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
              aria-hidden="true"
            />
            <div className="relative p-6 sm:p-8 space-y-1.5 text-white">
              <div className="text-xs font-medium text-white/75">{settings.studioKicker}</div>
              <h2 className="text-2xl font-semibold tracking-tight">{settings.studioHeadline}</h2>
              <p className="text-xs sm:text-sm text-white/80">{settings.dispatchPolicyNote}</p>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-5">
            <div className="rounded-[24px] bg-surface-card border border-line p-6 flex flex-col justify-between">
              <Disc className="w-5 h-5 text-accent-soft" aria-hidden="true" />
              <div className="space-y-1 tabular-nums">
                <div className="text-3xl font-semibold text-ink">$0</div>
                <div className="text-xs text-ink-muted">Seattle Doorstep Travel</div>
              </div>
            </div>
            <div className="rounded-[24px] bg-surface-card border border-line p-6 flex flex-col justify-between">
              <Gauge className="w-5 h-5 text-accent-soft" aria-hidden="true" />
              <div className="space-y-1 tabular-nums">
                <div className="text-3xl font-semibold text-ink">${settings.hourlyRate}/hr</div>
                <div className="text-xs text-ink-muted">Bench &amp; Van Labor</div>
              </div>
            </div>
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="rounded-[24px] bg-surface-card border border-line p-6 flex flex-col justify-between hover:border-line-strong transition-colors"
            >
              <Cpu className="w-5 h-5 text-accent-soft" aria-hidden="true" />
              <div className="space-y-1 tabular-nums">
                <div className="text-2xl font-semibold text-ink">{publishedErrors.length}</div>
                <div className="text-xs text-ink-muted">Fault Codes Indexed →</div>
              </div>
            </a>
            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="rounded-[24px] bg-surface-card border border-line p-6 flex flex-col justify-between hover:border-line-strong transition-colors"
            >
              <BatteryCharging className="w-5 h-5 text-eco" aria-hidden="true" />
              <div className="space-y-1 tabular-nums">
                <div className="text-2xl font-semibold text-ink">{totalPSettingCodes}</div>
                <div className="text-xs text-ink-muted">P-Settings Registers →</div>
              </div>
            </a>
          </div>
        </div>

        {/* Interactive Scooter Subsystem X-Ray Inspector */}
        <div className="rounded-[26px] bg-surface-card border border-line p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-accent-soft">Hardware Subsystem X-Ray</div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink mt-0.5">
                {activeSpec.headline}
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary mt-1 max-w-2xl">
                {activeSpec.specDetail}
              </p>
            </div>

            <div
              role="group"
              aria-label="Inspect scooter hardware subsystem"
              className="p-1 rounded-full bg-surface-inset border border-line inline-flex flex-wrap items-center gap-1 self-start"
            >
              {SUBSYSTEM_SPECS.map((spec) => {
                const active = spec.id === activeSpec.id;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveSubsystemId(spec.id)}
                    className={`min-h-[36px] px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      active
                        ? 'os-cta-glow font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {spec.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {matchingServices.map((svc) => {
                const selected = selectedServiceIds.includes(svc.id);
                return (
                  <div
                    key={svc.id}
                    className="rounded-[20px] bg-surface-raised border border-line p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {svc.categoryLabel} · {formatDuration(svc.durationMinutes)}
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
                      <p className="text-xs text-ink-secondary line-clamp-2">{svc.summary}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-line">
                      <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                        {formatServicePrice(svc)}
                      </span>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onToggleService(svc.id)}
                        className={`min-h-[34px] px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          selected
                            ? 'os-cta-glow'
                            : 'bg-surface-inset border border-line text-ink-secondary hover:text-ink'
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
                            Select
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="lg:col-span-4 rounded-[20px] bg-surface-inset border border-line p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="text-xs font-semibold text-ink">
                  Related Subsystem Fault Codes
                </div>
                {matchingFaults.length > 0 ? (
                  <div className="space-y-2">
                    {matchingFaults.map((fault) => (
                      <a
                        key={fault.id}
                        href="/blog/error-codes"
                        onClick={(e) => go(e, '/blog/error-codes')}
                        className="block p-3 rounded-[14px] bg-surface-card border border-line hover:border-line-strong transition-colors"
                      >
                        <div className="font-mono text-xs font-semibold text-accent-soft tabular-nums">
                          {fault.brand} {fault.code}
                        </div>
                        <div className="text-xs text-ink mt-0.5 truncate">{fault.title}</div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Mechanical tire, rim, and headset wear has no electronic fault code—inspect
                    tread depth and stem play every 300 miles.
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="text-ink-secondary">
                  Queue: <strong className="text-ink">{estimate.selectedServices.length}</strong> ·{' '}
                  <strong className="text-ink">{estimate.estimatedLaborLabel}</strong>
                </span>
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="font-semibold text-accent-soft hover:underline whitespace-nowrap"
                >
                  Book Now →
                </a>
              </div>
            </div>
          </div>
        </div>

        {latestPosts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestPosts.map((post) => (
              <a
                key={post.id}
                href={`/blog/${post.slug}`}
                onClick={(e) => go(e, `/blog/${post.slug}`)}
                className="rounded-[22px] bg-surface-card border border-line p-5 hover:border-line-strong transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {formatBlogDate(post.publishedAt)} · {post.readTimeMinutes} min read
                  </div>
                  <h3 className="text-base font-semibold text-ink line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-ink-secondary line-clamp-2">{post.summary}</p>
                </div>
                <span className="text-xs font-semibold text-accent-soft">Read Technical Note →</span>
              </a>
            ))}
          </div>
        )}

        {homeSnippets.length > 0 && (
          <div className="rounded-[24px] bg-surface-card border border-line p-6 space-y-5">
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
