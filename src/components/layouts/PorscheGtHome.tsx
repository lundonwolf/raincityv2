import { useMemo, useState, type MouseEvent } from 'react';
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

interface PorscheGtHomeProps {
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

interface MechanicalSpecModule {
  id: string;
  tabLabel: string;
  headline: string;
  primaryMetric: string;
  primaryUnit: string;
  secondaryMetric: string;
  secondaryUnit: string;
  torqueSpec: string;
  notes: string;
  recommendedCategory: ServiceCategory;
}

const MECHANICAL_SPEC_MODULES: readonly MechanicalSpecModule[] = [
  {
    id: 'brakes',
    tabLabel: 'Stopping & Hydraulic Spec',
    headline: 'Mineral-Oil Hydraulic Bleed & Sintered Wet-Compound Rotor Calibration',
    primaryMetric: '4.1',
    primaryUnit: 'm @ 25 km/h wet stop',
    secondaryMetric: '0.15',
    secondaryUnit: 'mm max rotor runout',
    torqueSpec: 'Caliper mount bolts: 6.5–8.0 N·m w/ medium threadlocker',
    notes:
      'Eliminates lever sponge on steep Seattle descents (James St, Queen Anne Counterbalance, Yesler Way) and prevents pad glazing in winter rain.',
    recommendedCategory: 'standup',
  },
  {
    id: 'tires',
    tabLabel: 'Tire Compound & PSI',
    headline: 'PMT / CST Tubeless Bead Seating & Kevlar Puncture Sealant Charge',
    primaryMetric: '45–50',
    primaryUnit: 'PSI cold commuter target',
    secondaryMetric: '10×2.5–11',
    secondaryUnit: 'inch split & solid rims',
    torqueSpec: 'Split-rim M5/M6 ring fasteners: 9.0–11.0 N·m star pattern',
    notes:
      'Proper cold inflation reduces pinch-flat failures by over 70% while lowering rolling resistance and protecting cast aluminum rim flanges.',
    recommendedCategory: 'standup',
  },
  {
    id: 'headset',
    tabLabel: 'Stem Headset & Torque',
    headline: 'Folding Latch Preload, Crown Bearing Overhaul & Fastener Torque Audit',
    primaryMetric: '18.0',
    primaryUnit: 'N·m stem clamp torque',
    secondaryMetric: '0.00',
    secondaryUnit: 'mm fore-aft headset play',
    torqueSpec: 'Axle flange nuts: 38–45 N·m w/ keyed torque washer seated',
    notes:
      'Cures high-speed handlebar oscillation and folding-mechanism creak on Segway Max, Apollo City/Pro, VSETT 9+/10+, and Kaabo Mantis chassis.',
    recommendedCategory: 'packages',
  },
  {
    id: 'drivetrain',
    tabLabel: 'Dual-Motor & ESC Spec',
    headline: 'Sine-Wave Phase Connector Upgrade, Hall Sensor Timing & BMS Balance',
    primaryMetric: '60–72',
    primaryUnit: 'V high-discharge platforms',
    secondaryMetric: '±0.015',
    secondaryUnit: 'V cell-group balance target',
    torqueSpec: 'XT90-S / MT60 phase & main bus insulated w/ marine heat-shrink',
    notes:
      'Prevents melted bullet connectors under sustained hill climb current and restores crisp throttle modulation.',
    recommendedCategory: 'electrical',
  },
];

const PIT_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Pit Operations' },
  { id: 'packages', label: 'Service Intervals' },
  { id: 'standup', label: 'Chassis & Brakes' },
  { id: 'electrical', label: 'Powertrain & BMS' },
  { id: 'mobility', label: 'Mobility Class' },
];

export function PorscheGtHome({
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
}: PorscheGtHomeProps) {
  const [activeSpecId, setActiveSpecId] = useState<string>(MECHANICAL_SPEC_MODULES[0].id);

  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const activeSpec =
    MECHANICAL_SPEC_MODULES.find((m) => m.id === activeSpecId) ?? MECHANICAL_SPEC_MODULES[0];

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
      data-testid="porsche-gt-home"
      className="pt-6 pb-20 sm:pt-10 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">
        {/* Motorsport Chalk Pit Wall Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 border border-line bg-surface-card p-6 sm:p-8 flex flex-col justify-between gap-7">
            <div className="space-y-4">
              <div className="text-xs font-mono text-ink-muted tabular-nums">
                {settings.heroEyebrow} · {settings.hoursShort}
              </div>
              <h1 className="font-display text-[clamp(2.35rem,4.4vw,3.85rem)] font-semibold leading-[1.03] tracking-tight text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[60ch]">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="pt-5 border-t border-line flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[44px] px-6 py-2.5 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/blog/p-settings"
                  onClick={(e) => go(e, '/blog/p-settings')}
                  className="min-h-[44px] px-4 py-2.5 border border-line bg-surface-inset text-xs font-semibold text-ink hover:border-line-strong inline-flex items-center whitespace-nowrap shrink-0"
                >
                  P-Settings &amp; Speed Tables
                </a>
              </div>
              <div className="font-mono text-xs text-ink-muted tabular-nums">
                ${settings.hourlyRate}/hr · {settings.warrantyDays}-Day Guarantee
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 border border-line bg-surface-card overflow-hidden relative min-h-[290px] flex flex-col justify-end">
            <SafeImage
              src={resolveHeroImageSrc(settings.heroImageUrl)}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
              fallbackTitle="Mobile Performance Scooter Service Van"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent"
              aria-hidden="true"
            />
            <div className="relative p-6 text-white space-y-1.5">
              <div className="font-mono text-xs text-white/80 tabular-nums">
                {publishedFaultCount} Fault Specs · {totalPSettingCodes} Display Registers
              </div>
              <div className="font-display text-2xl font-semibold tracking-tight">
                Calibrated Torque &amp; Wet-Braking Setup at Your Curb
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Mechanical Specification Wall */}
        <div className="border border-line bg-surface-card">
          <div className="p-4 sm:px-6 border-b border-line bg-surface-inset flex flex-wrap items-center justify-between gap-3">
            <span className="font-display text-lg font-semibold text-ink">
              Workshop Engineering &amp; Torque Specifications
            </span>
            <div
              role="group"
              aria-label="Select mechanical specification module"
              className="flex flex-wrap items-center gap-1.5"
            >
              {MECHANICAL_SPEC_MODULES.map((mod) => {
                const active = activeSpec.id === mod.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveSpecId(mod.id)}
                    className={`min-h-[34px] px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'os-cta-glow font-semibold'
                        : 'border border-line bg-surface-card text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {mod.tabLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
                {activeSpec.headline}
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed max-w-2xl">
                {activeSpec.notes}
              </p>
              <div className="pt-2 font-mono text-xs text-ink tabular-nums">
                Fastener Standard: <span className="text-accent-soft">{activeSpec.torqueSpec}</span>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="border border-line bg-surface-inset p-4">
                <div className="font-display text-3xl font-semibold text-ink tabular-nums">
                  {activeSpec.primaryMetric}
                </div>
                <div className="mt-1 font-mono text-[11px] text-ink-muted">
                  {activeSpec.primaryUnit}
                </div>
              </div>
              <div className="border border-line bg-surface-inset p-4">
                <div className="font-display text-3xl font-semibold text-ink tabular-nums">
                  {activeSpec.secondaryMetric}
                </div>
                <div className="mt-1 font-mono text-[11px] text-ink-muted">
                  {activeSpec.secondaryUnit}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory(activeSpec.recommendedCategory)}
                className="col-span-2 min-h-[38px] px-4 py-2 border border-line bg-surface-card text-xs font-semibold text-ink hover:border-accent cursor-pointer whitespace-nowrap"
              >
                Filter Matching Pit Services Below ↓
              </button>
            </div>
          </div>
        </div>

        {/* Direct Pit Package Builder */}
        <div className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-accent-soft">Service Interval Builder</p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">
                Select Operations for Mobile Pit Dispatch
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PIT_CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`min-h-[34px] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleServices.map((svc, idx) => {
              const selected = selectedServiceIds.includes(svc.id);
              return (
                <div
                  key={svc.id}
                  className={`border p-5 bg-surface-card flex flex-col justify-between gap-4 transition-colors ${
                    selected ? 'border-accent' : 'border-line hover:border-line-strong'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted tabular-nums">
                      <span>
                        Spec {String(idx + 1).padStart(2, '0')} ·{' '}
                        {formatDuration(svc.durationMinutes)}
                      </span>
                      <span className="font-semibold text-ink">{formatServicePrice(svc)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectService ? onInspectService(svc.id) : onToggleService(svc.id)
                      }
                      className="text-left font-display text-xl font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                    >
                      {svc.title}
                    </button>
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                      {svc.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleService(svc.id)}
                    className={`w-full min-h-[38px] px-4 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'os-cta-glow'
                        : 'border border-line bg-surface-inset text-ink hover:border-line-strong'
                    }`}
                  >
                    {selected ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Added to Work Order
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add Operation
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="border border-line bg-surface-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="font-mono text-xs text-ink-secondary tabular-nums">
              Work Order: <strong className="text-ink">{estimate.selectedServices.length}</strong>{' '}
              operations · Est. Labor:{' '}
              <strong className="text-ink">{estimate.estimatedLaborLabel}</strong> · {settings.warrantyDays}-Day Warranty
            </div>
            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[40px] px-5 py-2 text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              Book Mobile Pit Van
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Technical Briefs */}
        {latestPosts.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl font-semibold text-ink">
                Technical Briefings &amp; Tuning Guides
              </h2>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="text-xs font-semibold text-accent-soft hover:underline whitespace-nowrap"
              >
                All Guides →
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestPosts.map((post) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => go(e, `/blog/${post.slug}`)}
                  className="border border-line bg-surface-card p-5 hover:border-line-strong transition-colors space-y-2"
                >
                  <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-ink line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-xs text-ink-secondary line-clamp-2">{post.summary}</p>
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
