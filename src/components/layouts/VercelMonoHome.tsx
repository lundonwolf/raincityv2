import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Plus } from 'lucide-react';
import {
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

interface VercelMonoHomeProps {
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

interface SymptomPreset {
  id: string;
  label: string;
  diagnosis: string;
  targetCategory: ServiceCategory;
  keywords: readonly string[];
}

const SYMPTOM_TRIAGE_OPTIONS: readonly SymptomPreset[] = [
  {
    id: 'all',
    label: 'All Repair Flows',
    diagnosis: 'Showing complete flat-rate mobile van and bench repair catalog across Seattle.',
    targetCategory: 'all',
    keywords: [],
  },
  {
    id: 'no-power',
    label: "Won't Power On / Fault Code",
    diagnosis:
      'Likely BMS cell imbalance, moisture ingress at dashboard UART harness, or blown ESC MOSFET stage.',
    targetCategory: 'electrical',
    keywords: ['diagnostic', 'battery', 'electrical', 'controller', 'motor'],
  },
  {
    id: 'flat-tire',
    label: 'Flat Tire / Slow Leak',
    diagnosis:
      'Tubeless valve core failure, glass puncture, or inner-tube pinch flat requiring tire press and sealant.',
    targetCategory: 'standup',
    keywords: ['tire', 'tube', 'flat', 'wheel'],
  },
  {
    id: 'soft-brakes',
    label: 'Soft Brakes / Rotor Rub',
    diagnosis:
      'Air in hydraulic line, glazed pads from wet Seattle hills, or warped 140mm/160mm stainless disc rotor.',
    targetCategory: 'standup',
    keywords: ['brake', 'hydraulic', 'tune', 'rotor', 'pad'],
  },
  {
    id: 'stem-wobble',
    label: 'Stem Wobble / Seasonal Tune',
    diagnosis:
      'Loosened headset preload bolt, worn folding latch bushing, or seasonal commuter inspection due.',
    targetCategory: 'packages',
    keywords: ['tune', 'package', 'stem', 'safety', 'rain'],
  },
];

export function VercelMonoHome({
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
}: VercelMonoHomeProps) {
  const [symptomId, setSymptomId] = useState<string>('all');

  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const activeSymptom =
    SYMPTOM_TRIAGE_OPTIONS.find((s) => s.id === symptomId) ?? SYMPTOM_TRIAGE_OPTIONS[0];

  const visibleServices = useMemo(() => {
    if (activeSymptom.id === 'all') {
      return filterServicesByCategory(services, activeCategory);
    }
    const activeOnly = services.filter((s) => s.active !== false);
    const matched = activeOnly.filter((svc) => {
      const hay = `${svc.title} ${svc.summary} ${svc.category}`.toLowerCase();
      return (
        svc.category === activeSymptom.targetCategory ||
        activeSymptom.keywords.some((kw) => hay.includes(kw))
      );
    });
    return matched.length > 0 ? matched : activeOnly;
  }, [services, activeCategory, activeSymptom]);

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
      data-testid="vercel-mono-home"
      className="pt-8 pb-24 sm:pt-12 sm:pb-32 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-12">
        {/* Zero-Chrome Monochrome Structural + Grid Frame */}
        <div className="relative border border-line bg-surface-card">
          <span
            aria-hidden="true"
            className="absolute -top-2.5 -left-1.5 font-mono text-xs text-ink-muted select-none"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="absolute -top-2.5 -right-1.5 font-mono text-xs text-ink-muted select-none"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="absolute -bottom-2.5 -left-1.5 font-mono text-xs text-ink-muted select-none"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="absolute -bottom-2.5 -right-1.5 font-mono text-xs text-ink-muted select-none"
          >
            +
          </span>

          {/* Hero Cell */}
          <div className="p-7 sm:p-12 border-b border-line space-y-6">
            <div className="font-mono text-xs text-ink-muted tabular-nums">
              {settings.heroEyebrow} · {settings.hoursShort} · $0 Travel Fee
            </div>
            <h1 className="text-[clamp(2.35rem,4.5vw,3.9rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-ink max-w-3xl [text-wrap:balance]">
              {settings.heroHeadline}
            </h1>
            <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-2xl">
              {settings.heroSubcopy}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[42px] px-5 py-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                {settings.heroPrimaryCta}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href="/pricing"
                onClick={(e) => go(e, '/pricing')}
                className="min-h-[42px] px-4 py-2.5 rounded-md border border-line bg-canvas text-xs font-medium text-ink hover:border-line-strong inline-flex items-center whitespace-nowrap shrink-0"
              >
                View Flat-Rate Matrix
              </a>
              <a
                href="/blog/error-codes"
                onClick={(e) => go(e, '/blog/error-codes')}
                className="min-h-[42px] px-4 py-2.5 rounded-md border border-line bg-canvas text-xs font-mono text-ink-secondary hover:text-ink inline-flex items-center whitespace-nowrap shrink-0 tabular-nums"
              >
                Error DB ({publishedFaultCount})
              </a>
            </div>
          </div>

          {/* 4-Cell Precision Metric Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-line font-mono tabular-nums">
            <div className="p-5">
              <div className="text-[11px] text-ink-muted">Seattle Travel Fee</div>
              <div className="mt-1 text-2xl font-semibold text-ink">$0</div>
            </div>
            <div className="p-5">
              <div className="text-[11px] text-ink-muted">Shop &amp; Van Rate</div>
              <div className="mt-1 text-2xl font-semibold text-ink">${settings.hourlyRate}/hr</div>
            </div>
            <div className="p-5">
              <div className="text-[11px] text-ink-muted">Repair Warranty</div>
              <div className="mt-1 text-2xl font-semibold text-ink">
                {settings.warrantyDays} Days
              </div>
            </div>
            <div className="p-5">
              <div className="text-[11px] text-ink-muted">P-Setting Registers</div>
              <div className="mt-1 text-2xl font-semibold text-ink">{totalPSettingCodes}</div>
            </div>
          </div>
        </div>

        {/* Interactive Symptom-to-Service Triage Matrix */}
        <div className="border border-line bg-surface-card">
          <div className="p-6 border-b border-line space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-ink tracking-tight">
                01. Symptom-to-Service Triage
              </h2>
              <span className="font-mono text-xs text-ink-muted tabular-nums">
                Est. Selected: {estimate.estimatedLaborLabel} ({estimate.selectedServices.length})
              </span>
            </div>

            <div
              role="group"
              aria-label="Filter repairs by scooter symptom"
              className="flex flex-wrap items-center gap-2"
            >
              {SYMPTOM_TRIAGE_OPTIONS.map((opt) => {
                const active = symptomId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSymptomId(opt.id);
                      onSelectCategory(opt.targetCategory);
                    }}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'os-cta-glow font-semibold'
                        : 'border border-line bg-canvas text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <p className="text-xs font-mono text-ink-secondary">{activeSymptom.diagnosis}</p>
          </div>

          {/* 1px Hairline Service Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-x divide-line">
            {visibleServices.map((svc) => {
              const selected = selectedServiceIds.includes(svc.id);
              return (
                <div key={svc.id} className="p-6 flex flex-col justify-between gap-5 bg-surface-card">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted tabular-nums">
                      <span>{formatDuration(svc.durationMinutes)}</span>
                      <span className="text-ink font-semibold">{formatServicePrice(svc)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onInspectService ? onInspectService(svc.id) : onToggleService(svc.id)
                      }
                      className="text-left text-base font-semibold text-ink hover:underline cursor-pointer"
                    >
                      {svc.title}
                    </button>
                    <p className="text-xs text-ink-secondary leading-relaxed">{svc.summary}</p>
                  </div>

                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onToggleService(svc.id)}
                    className={`w-full min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      selected
                        ? 'os-cta-glow font-semibold'
                        : 'border border-line bg-canvas text-ink hover:border-line-strong'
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
                        Select Repair
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="p-5 border-t border-line bg-canvas flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-xs text-ink-secondary tabular-nums">
              {estimate.selectedServices.length} queued · {estimate.estimatedLaborLabel} estimated
              labor
            </div>
            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[38px] px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Deploy Mobile Van
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Changelog / Field Docs */}
        {latestPosts.length > 0 && (
          <div className="border border-line bg-surface-card divide-y divide-line">
            <div className="p-5 flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold text-ink">02. Technical Documentation</h2>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="font-mono text-xs text-ink-secondary hover:text-ink whitespace-nowrap"
              >
                Index →
              </a>
            </div>
            {latestPosts.map((post) => (
              <a
                key={post.id}
                href={`/blog/${post.slug}`}
                onClick={(e) => go(e, `/blog/${post.slug}`)}
                className="p-5 hover:bg-surface-inset/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-ink">{post.title}</div>
                  <div className="text-xs text-ink-secondary line-clamp-1">{post.summary}</div>
                </div>
                <div className="font-mono text-xs text-ink-muted whitespace-nowrap shrink-0 tabular-nums">
                  {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                </div>
              </a>
            ))}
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
