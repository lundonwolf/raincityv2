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
import {
  getErrorCodeBrandStats,
  type ErrorCodeRecord,
  type ErrorCodeSubsystem,
} from '../../utils/errorCodeDb';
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

interface NasaTelemetryHomeProps {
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

type TelemetryPackKey = '48v' | '52v' | '60v';

interface BatteryPackTelemetry {
  id: TelemetryPackKey;
  label: string;
  nominalVolts: string;
  fullChargeVolts: string;
  bmsCutoffVolts: string;
  internalResistanceMilliohm: string;
  theoreticalPath: string;
  sagUnderLoadPath: string;
  sagY: readonly [number, number, number, number, number];
  points: readonly { loadAmp: number; idealV: number; loadV: number }[];
}

const BATTERY_PACK_MODELS: readonly BatteryPackTelemetry[] = [
  {
    id: '48v',
    label: '48V 13S Pack',
    nominalVolts: '48.1',
    fullChargeVolts: '54.6',
    bmsCutoffVolts: '39.0',
    internalResistanceMilliohm: '78',
    theoreticalPath: 'M 40 34 L 150 48 L 260 66 L 370 86 L 480 110',
    sagUnderLoadPath: 'M 40 38 L 150 64 L 260 96 L 370 132 L 480 168',
    sagY: [38, 64, 96, 132, 168],
    points: [
      { loadAmp: 0, idealV: 54.6, loadV: 54.4 },
      { loadAmp: 10, idealV: 52.8, loadV: 51.4 },
      { loadAmp: 20, idealV: 50.6, loadV: 47.9 },
      { loadAmp: 30, idealV: 48.2, loadV: 44.1 },
      { loadAmp: 40, idealV: 45.4, loadV: 40.6 },
    ],
  },
  {
    id: '52v',
    label: '52V 14S Pack',
    nominalVolts: '51.8',
    fullChargeVolts: '58.8',
    bmsCutoffVolts: '42.0',
    internalResistanceMilliohm: '64',
    theoreticalPath: 'M 40 28 L 150 42 L 260 58 L 370 76 L 480 96',
    sagUnderLoadPath: 'M 40 32 L 150 54 L 260 82 L 370 114 L 480 148',
    sagY: [32, 54, 82, 114, 148],
    points: [
      { loadAmp: 0, idealV: 58.8, loadV: 58.6 },
      { loadAmp: 10, idealV: 56.9, loadV: 55.7 },
      { loadAmp: 20, idealV: 54.8, loadV: 52.4 },
      { loadAmp: 30, idealV: 52.2, loadV: 48.9 },
      { loadAmp: 40, idealV: 49.6, loadV: 45.2 },
    ],
  },
  {
    id: '60v',
    label: '60V 16S Pack',
    nominalVolts: '59.2',
    fullChargeVolts: '67.2',
    bmsCutoffVolts: '48.0',
    internalResistanceMilliohm: '52',
    theoreticalPath: 'M 40 22 L 150 34 L 260 48 L 370 64 L 480 82',
    sagUnderLoadPath: 'M 40 25 L 150 44 L 260 68 L 370 96 L 480 126',
    sagY: [25, 44, 68, 96, 126],
    points: [
      { loadAmp: 0, idealV: 67.2, loadV: 67.0 },
      { loadAmp: 10, idealV: 65.4, loadV: 64.1 },
      { loadAmp: 20, idealV: 63.1, loadV: 60.8 },
      { loadAmp: 30, idealV: 60.5, loadV: 57.2 },
      { loadAmp: 40, idealV: 57.8, loadV: 53.6 },
    ],
  },
];

const SUBSYSTEM_FILTERS: readonly { id: 'all' | ErrorCodeSubsystem; label: string }[] = [
  { id: 'all', label: 'All Subsystems' },
  { id: 'battery-bms', label: 'Battery & BMS' },
  { id: 'controller', label: 'ESC Controller' },
  { id: 'motor-hall', label: 'Hub Motor & Hall' },
  { id: 'throttle', label: 'Throttle Sensor' },
  { id: 'brake', label: 'Brake Cutoff' },
  { id: 'dashboard-comm', label: 'UART Display' },
  { id: 'charging', label: 'Charge Port' },
  { id: 'thermal', label: 'Thermal Probe' },
];

const CATEGORY_TABS: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Procedures' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Chassis & Tires' },
  { id: 'electrical', label: 'Electrical & BMS' },
  { id: 'mobility', label: 'Mobility Fleet' },
];

export function NasaTelemetryHome({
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
}: NasaTelemetryHomeProps) {
  const [packKey, setPackKey] = useState<TelemetryPackKey>('52v');
  const [activePointIdx, setActivePointIdx] = useState<number>(2);
  const [subsystemFilter, setSubsystemFilter] = useState<'all' | ErrorCodeSubsystem>('all');

  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const activePack =
    BATTERY_PACK_MODELS.find((m) => m.id === packKey) ?? BATTERY_PACK_MODELS[1];
  const probedPoint = activePack.points[activePointIdx] ?? activePack.points[2];

  const publishedErrorCodes = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );
  const brandCount = useMemo(
    () => getErrorCodeBrandStats(publishedErrorCodes).length,
    [publishedErrorCodes],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const filteredFaults = useMemo(() => {
    const base =
      subsystemFilter === 'all'
        ? publishedErrorCodes
        : publishedErrorCodes.filter((c) => c.subsystem === subsystemFilter);
    return base.slice(0, 6);
  }, [publishedErrorCodes, subsystemFilter]);

  const visibleServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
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
      data-testid="nasa-telemetry-home"
      className="pt-6 pb-20 sm:pt-8 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-8 sm:space-y-10">
        {/* Top Calibration & Dispatch Telemetry Ribbon */}
        <div className="border border-line bg-surface-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
          <div className="flex flex-wrap items-center gap-3 text-ink-secondary">
            <span className="text-eco font-semibold">● Dispatch Nominal</span>
            <span aria-hidden="true">·</span>
            <span>Region: Greater Seattle</span>
            <span aria-hidden="true">·</span>
            <span>Window: {settings.hoursShort}</span>
          </div>
          <div className="flex items-center gap-4 text-ink-muted">
            <span>Deposit: $0.00</span>
            <span>Rate: ${settings.hourlyRate.toFixed(2)}/hr</span>
            <span>Warranty: {settings.warrantyDays} d</span>
          </div>
        </div>

        {/* Asymmetric Split Console: Left Parameter Column + Main Battery Load Curve Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Control & Parameter Column */}
          <div className="lg:col-span-5 border border-line bg-surface-card p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-mono text-accent-soft tracking-wide">
                {settings.heroEyebrow}
              </p>
              <h1 className="text-[clamp(2rem,3.4vw,3.1rem)] font-semibold leading-[1.08] tracking-tight text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-line">
              <div className="grid grid-cols-3 gap-3">
                <div className="border border-line bg-surface-inset p-3">
                  <div className="text-[11px] font-mono text-ink-muted">Fault Index</div>
                  <div className="mt-1 text-xl font-mono font-bold text-ink tabular-nums">
                    {publishedErrorCodes.length}
                    <span className="text-[11px] font-normal text-ink-muted ml-1">codes</span>
                  </div>
                </div>
                <div className="border border-line bg-surface-inset p-3">
                  <div className="text-[11px] font-mono text-ink-muted">OEM Fleet</div>
                  <div className="mt-1 text-xl font-mono font-bold text-ink tabular-nums">
                    {brandCount}
                    <span className="text-[11px] font-normal text-ink-muted ml-1">brands</span>
                  </div>
                </div>
                <div className="border border-line bg-surface-inset p-3">
                  <div className="text-[11px] font-mono text-ink-muted">Registers</div>
                  <div className="mt-1 text-xl font-mono font-bold text-ink tabular-nums">
                    {totalPSettingCodes}
                    <span className="text-[11px] font-normal text-ink-muted ml-1">P-codes</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[42px] px-5 py-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/blog/error-codes"
                  onClick={(e) => go(e, '/blog/error-codes')}
                  className="min-h-[42px] px-4 py-2.5 rounded-md border border-line bg-surface-inset text-xs font-medium text-ink hover:border-line-strong inline-flex items-center whitespace-nowrap shrink-0"
                >
                  Open Fault Analyzer
                </a>
              </div>
            </div>
          </div>

          {/* Right Main Stage: Lithium Pack Voltage-Sag Calibration Curve */}
          <div className="lg:col-span-7 border border-line bg-surface-card p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-mono text-accent-soft">
                  Bench Load Diagnostic — Lithium-Ion Voltage Sag Profile
                </div>
                <h2 className="text-lg font-semibold text-ink">
                  Cell-Group Internal Resistance &amp; BMS Cutoff Bench Model
                </h2>
              </div>

              <div
                role="group"
                aria-label="Select battery voltage architecture"
                className="inline-flex items-center gap-1 p-1 rounded-md bg-surface-inset border border-line"
              >
                {BATTERY_PACK_MODELS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    aria-pressed={packKey === pack.id}
                    onClick={() => setPackKey(pack.id)}
                    className={`min-h-[32px] px-3 py-1 rounded text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      packKey === pack.id
                        ? 'os-cta-glow font-semibold'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {pack.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dual-Curve SVG Instrument Canvas */}
            <div className="border border-line bg-surface-inset p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
                <div className="flex items-center gap-4">
                  <span className="text-ink">
                    Full: <strong>{activePack.fullChargeVolts} V</strong>
                  </span>
                  <span className="text-ink-secondary">
                    BMS Floor: <strong>{activePack.bmsCutoffVolts} V</strong>
                  </span>
                  <span className="text-ink-secondary">
                    Pack ESR: <strong>{activePack.internalResistanceMilliohm} mΩ</strong>
                  </span>
                </div>
                <div className="text-accent-soft">
                  Probe @ {probedPoint.loadAmp} A → {probedPoint.loadV.toFixed(1)} V (Δ{' '}
                  {(probedPoint.idealV - probedPoint.loadV).toFixed(1)} V)
                </div>
              </div>

              <svg
                viewBox="0 0 520 200"
                role="img"
                aria-label={`${activePack.label} voltage sag under controller load`}
                className="w-full h-[180px] cursor-crosshair"
              >
                {[40, 80, 120, 160].map((y) => (
                  <line
                    key={y}
                    x1="40"
                    y1={y}
                    x2="480"
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity="0.14"
                    strokeWidth="1"
                  />
                ))}
                {[40, 150, 260, 370, 480].map((x, idx) => (
                  <g key={x}>
                    <line
                      x1={x}
                      y1="20"
                      x2={x}
                      y2="174"
                      stroke="currentColor"
                      strokeOpacity={activePointIdx === idx ? '0.5' : '0.14'}
                      strokeDasharray={activePointIdx === idx ? '3 3' : undefined}
                      strokeWidth="1"
                    />
                    <text
                      x={x}
                      y="192"
                      textAnchor="middle"
                      fill="currentColor"
                      fillOpacity="0.65"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {idx * 10}A
                    </text>
                  </g>
                ))}
                <path
                  d={activePack.theoreticalPath}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.45"
                  strokeWidth="1.75"
                  strokeDasharray="5 4"
                />
                <path
                  d={activePack.sagUnderLoadPath}
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth="2.5"
                />
                {[40, 150, 260, 370, 480].map((x, idx) => {
                  const cy = activePack.sagY[idx];
                  return (
                    <circle
                      key={x}
                      cx={x}
                      cy={cy}
                      r={activePointIdx === idx ? 5.5 : 3.5}
                      fill={
                        activePointIdx === idx ? 'var(--color-accent)' : 'var(--color-surface-card)'
                      }
                      stroke="var(--color-accent)"
                      strokeWidth="2"
                    />
                  );
                })}
              </svg>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-4 text-[11px] font-mono text-ink-muted">
                  <span>--- Open-Circuit Curve</span>
                  <span className="text-accent-soft">─── Dynamic Controller Load</span>
                </div>
                <div
                  role="group"
                  aria-label="Select current load probe step"
                  className="inline-flex items-center gap-1"
                >
                  {activePack.points.map((pt, idx) => (
                    <button
                      key={pt.loadAmp}
                      type="button"
                      aria-pressed={activePointIdx === idx}
                      onClick={() => setActivePointIdx(idx)}
                      className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                        activePointIdx === idx
                          ? 'bg-surface-card border border-accent text-ink font-semibold'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {pt.loadAmp}A
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 9-Subsystem Fault-Code Telemetry Filter Matrix */}
        <div className="border border-line bg-surface-card p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-accent-soft">
                Diagnostic Subsystem Matrix
              </div>
              <h2 className="text-xl font-semibold text-ink">
                Filter Verified Scooter Fault Codes by Electrical Subsystem
              </h2>
            </div>
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="text-xs font-mono text-accent-soft hover:underline whitespace-nowrap shrink-0"
            >
              Inspect Full {publishedErrorCodes.length}-Code Database →
            </a>
          </div>

          <div
            role="group"
            aria-label="Filter fault codes by subsystem"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SUBSYSTEM_FILTERS.map((sub) => {
              const active = subsystemFilter === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSubsystemFilter(sub.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'os-cta-glow font-semibold'
                      : 'border border-line bg-surface-inset text-ink-secondary hover:text-ink'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredFaults.map((fault) => (
              <a
                key={fault.id}
                href="/blog/error-codes"
                onClick={(e) => go(e, '/blog/error-codes')}
                className="border border-line bg-surface-inset p-4 hover:border-line-strong transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                    <span className="font-bold text-accent-soft">
                      {fault.brand} · {fault.code}
                    </span>
                    <span
                      className={
                        fault.severity === 'critical' || fault.severity === 'high'
                          ? 'text-amber-400'
                          : 'text-eco'
                      }
                    >
                      {fault.severity === 'critical'
                        ? '✖ Critical'
                        : fault.severity === 'high'
                          ? '▲ High'
                          : '● Standard'}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-ink line-clamp-1">{fault.title}</h3>
                  <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                    {fault.summary}
                  </p>
                </div>
                <div className="text-[11px] font-mono text-ink-muted tabular-nums pt-2 border-t border-line flex items-center justify-between">
                  <span>Est. {fault.estimatedRepair || '$85–$145'}</span>
                  <span className="text-accent-soft">Bench Procedure →</span>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Repair Dispatch Procedure Queue Table */}
        <div className="border border-line bg-surface-card">
          <div className="p-5 sm:p-6 border-b border-line flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-accent-soft">
                Flat-Rate Field &amp; Bench Procedures
              </div>
              <h2 className="text-xl font-semibold text-ink">
                Queue Repair Operations for Seattle Mobile Van Dispatch
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_TABS.map((tab) => {
                const active = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCategory(tab.id)}
                    className={`min-h-[34px] px-3 py-1.5 rounded text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'os-cta-glow font-semibold'
                        : 'border border-line bg-surface-inset text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-inset text-[11px] font-mono text-ink-muted">
                  <th className="py-3 px-4">Procedure</th>
                  <th className="py-3 px-4 hidden md:table-cell">Mode</th>
                  <th className="py-3 px-4">Est. Time</th>
                  <th className="py-3 px-4">Labor Rate</th>
                  <th className="py-3 px-4 text-right">Dispatch Queue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {visibleServices.map((svc) => {
                  const selected = selectedServiceIds.includes(svc.id);
                  return (
                    <tr key={svc.id} className="hover:bg-surface-inset/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            onInspectService ? onInspectService(svc.id) : onToggleService(svc.id)
                          }
                          className="text-left space-y-0.5 cursor-pointer"
                        >
                          <div className="text-sm font-semibold text-ink hover:text-accent-soft">
                            {svc.title}
                          </div>
                          <div className="text-xs text-ink-secondary line-clamp-1 max-w-xl">
                            {svc.summary}
                          </div>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 hidden md:table-cell font-mono text-ink-secondary whitespace-nowrap">
                        {svc.mode === 'mobile' ? 'Mobile Van' : 'Bench Pickup'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-ink-secondary tabular-nums whitespace-nowrap">
                        {formatDuration(svc.durationMinutes)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-ink tabular-nums whitespace-nowrap">
                        {formatServicePrice(svc)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => onToggleService(svc.id)}
                          className={`min-h-[34px] px-3 py-1.5 rounded text-xs font-mono inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            selected
                              ? 'os-cta-glow font-semibold'
                              : 'border border-line bg-surface-inset text-ink hover:border-line-strong'
                          }`}
                        >
                          {selected ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Queued
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              Queue
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 sm:px-6 border-t border-line bg-surface-inset flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums">
            <div className="text-ink-secondary">
              Queued Procedures: <strong className="text-ink">{estimate.selectedServices.length}</strong> ·
              Est. Labor: <strong className="text-ink">{estimate.estimatedLaborLabel}</strong>
            </div>
            <a
              href="/book"
              onClick={(e) => go(e, '/book')}
              className="os-cta-glow min-h-[38px] px-4 py-2 rounded text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Confirm Dispatch Slot
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Technical Bulletins */}
        {latestPosts.length > 0 && (
          <div className="border border-line bg-surface-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-mono text-accent-soft">Engineering Bulletins</div>
                <h2 className="text-lg font-semibold text-ink">
                  Field Notes &amp; Diagnostic Procedures
                </h2>
              </div>
              <a
                href="/blog"
                onClick={(e) => go(e, '/blog')}
                className="text-xs font-mono text-accent-soft hover:underline whitespace-nowrap"
              >
                All Bulletins →
              </a>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {latestPosts.map((post) => (
                <a
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  onClick={(e) => go(e, `/blog/${post.slug}`)}
                  className="border border-line bg-surface-inset p-4 hover:border-line-strong transition-colors space-y-2"
                >
                  <div className="text-[11px] font-mono text-ink-muted tabular-nums">
                    {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="text-sm font-semibold text-ink line-clamp-2">{post.title}</h3>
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
