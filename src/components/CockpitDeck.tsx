import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, RotateCw } from 'lucide-react';
import type { ScooterService, ServiceCategory, SiteSettings } from '../data/scooterData';
import {
  filterServicesByCategory,
  formatDuration,
  formatServicePrice,
} from '../utils/repairCalculator';

interface CockpitDeckProps {
  services: ScooterService[];
  settings: SiteSettings;
  selectedServiceIds: string[];
  activeCategory?: ServiceCategory;
  onToggleService: (serviceId: string) => void;
  onJumpToBooking: () => void;
}

type DashMode = 'TURBO' | 'STD' | 'ECO';

function getServiceDashMode(service: ScooterService): DashMode {
  if (service.price >= 100 || service.category === 'electrical') return 'TURBO';
  if (service.price >= 45) return 'STD';
  return 'ECO';
}

function getArcLitSegments(service: ScooterService): number {
  if (service.price >= 150) return 9;
  if (service.price >= 100) return 7;
  if (service.price >= 60) return 5;
  if (service.price >= 40) return 4;
  return 3;
}

const ARC_SEGMENTS: { x: number; y: number; w: number; h: number; rx?: number }[] = [
  { x: 4, y: 74, w: 13, h: 6 },
  { x: 4, y: 64, w: 13, h: 6 },
  { x: 4, y: 54, w: 13, h: 6 },
  { x: 4, y: 44, w: 13, h: 6 },
  { x: 6, y: 33, w: 13, h: 6 },
  { x: 11, y: 22, w: 13, h: 6 },
  { x: 20, y: 12, w: 13, h: 6 },
  { x: 35, y: 7, w: 15, h: 5 },
  { x: 54, y: 7, w: 15, h: 5 },
];

export function CockpitDeck({
  services,
  settings,
  selectedServiceIds,
  activeCategory = 'all',
  onToggleService,
  onJumpToBooking,
}: CockpitDeckProps) {
  const deckServices = useMemo(() => {
    const filtered = filterServicesByCategory(services, activeCategory);
    const pool = filtered.length > 0 ? filtered : services.filter((s) => s.active !== false);
    return pool.slice(0, 4);
  }, [services, activeCategory]);

  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    setActiveIdx(0);
  }, [activeCategory]);

  const safeIdx = deckServices.length > 0 ? activeIdx % deckServices.length : 0;
  const active = deckServices[safeIdx];

  if (!active) {
    return null;
  }

  const isSelected = selectedServiceIds.includes(active.id);
  const dashMode = getServiceDashMode(active);
  const litArcCount = getArcLitSegments(active);
  const batteryBars = Math.min(5, Math.max(2, selectedServiceIds.length + 2));

  const handleCycleKnob = () => {
    setActiveIdx((prev) => (prev + 1) % deckServices.length);
  };

  return (
    <div
      id="diagnostics"
      className="os-glass-accent rounded-[14px] p-5 sm:p-6 text-ink flex flex-col justify-between gap-5"
    >
      {/* Shadowed-Inset Service Inspector Well */}
      <div
        className="os-glass-inset flex-1 rounded-[10px] p-4 sm:p-5 text-ink flex flex-col justify-between gap-5"
        data-testid="cockpit-oled-screen"
      >
        {/* Top Hairline Status Strip */}
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-[11px] font-semibold tracking-[0.1em] text-accent-soft">
              READY
            </span>
            <span className="font-mono text-[11px] text-ink-muted truncate">
              {active.index} · {active.categoryLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCycleKnob}
              aria-label="Cycle featured service"
              title="Next featured service"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <RotateCw className="w-3 h-3" aria-hidden="true" />
              <span className="tabular-nums">
                0{safeIdx + 1}/0{deckServices.length}
              </span>
            </button>

            {/* Segmented Battery Indicator */}
            <svg
              width="44"
              height="20"
              viewBox="0 0 44 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="1"
                y="2"
                width="37"
                height="16"
                rx="3.5"
                stroke="var(--theme-ink-muted)"
                strokeOpacity="0.55"
                strokeWidth="1.25"
              />
              <rect
                x="39.5"
                y="6.5"
                width="3"
                height="7"
                rx="1"
                fill="var(--theme-ink-muted)"
                fillOpacity="0.55"
              />
              {[0, 1, 2, 3, 4].map((bar) => {
                const isLit = bar < batteryBars;
                const fill = !isLit
                  ? 'var(--theme-border)'
                  : bar === 0
                    ? 'var(--cockpit-accent)'
                    : bar === 1
                      ? '#D97706'
                      : 'var(--theme-ink-primary)';
                return (
                  <rect
                    key={bar}
                    x={4.5 + bar * 6.3}
                    y="5"
                    width="4.6"
                    height="10"
                    rx="1"
                    fill={fill}
                  />
                );
              })}
            </svg>
          </div>
        </div>

        {/* Center Readout: Modes + Segmented Arc + Service Details */}
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 sm:gap-5 items-start py-1">
          <div className="flex sm:flex-col items-center sm:items-start justify-between gap-3 sm:gap-3 pr-1">
            <div className="flex sm:flex-col gap-3 sm:gap-1 font-mono text-[11px] font-semibold tracking-[0.1em]">
              {(['TURBO', 'STD', 'ECO'] as const).map((mode) => {
                const isActive = dashMode === mode;
                const activeClass =
                  mode === 'ECO'
                    ? 'lcd-glow-green'
                    : mode === 'TURBO'
                      ? 'lcd-glow-red'
                      : 'text-ink';
                return (
                  <span
                    key={mode}
                    className={isActive ? activeClass : 'text-ink-muted/40'}
                    aria-hidden={!isActive}
                  >
                    {mode}
                  </span>
                );
              })}
            </div>

            <svg
              width="74"
              height="84"
              viewBox="0 0 74 84"
              fill="none"
              aria-hidden="true"
              className="hidden sm:block shrink-0"
            >
              <path
                d="M1.5 82V42C1.5 21 16 4 38 4H72"
                stroke="var(--theme-border-strong)"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              {ARC_SEGMENTS.map((seg, i) => {
                const isLit = i < litArcCount;
                const fill = !isLit
                  ? 'var(--theme-border)'
                  : i >= 7
                    ? 'var(--cockpit-accent)'
                    : i <= 2
                      ? 'var(--theme-eco-ink)'
                      : 'var(--theme-ink-primary)';
                return (
                  <rect
                    key={i}
                    x={seg.x}
                    y={seg.y}
                    width={seg.w}
                    height={seg.h}
                    rx="1.75"
                    fill={fill}
                  />
                );
              })}
            </svg>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-snug">
                {active.title}
              </h2>
              <span className="font-dot text-3xl sm:text-[34px] font-semibold text-ink tabular-nums leading-none">
                {formatServicePrice(active)}
              </span>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-ink-secondary">
              {active.summary}
            </p>

            {active.includes.length > 0 && (
              <ul className="space-y-1.5 pt-0.5 text-xs text-ink-secondary">
                {active.includes.slice(0, 3).map((item) => (
                  <li key={item} className="flex items-start gap-2 leading-snug">
                    <Check
                      className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent-soft"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Bottom Hairline-Divided Summary Strip */}
        <div className="grid grid-cols-3 border-t border-line pt-3.5 divide-x divide-line">
          <div className="pr-3 space-y-1">
            <span className="font-mono text-[10px] tracking-[0.08em] text-ink-muted block">
              Est. Time
            </span>
            <span className="font-sans font-semibold text-sm sm:text-base text-ink tabular-nums block truncate">
              {formatDuration(active.durationMinutes)}
            </span>
          </div>
          <div className="px-3 space-y-1">
            <span className="font-mono text-[10px] tracking-[0.08em] text-ink-muted block">
              Labor Rate
            </span>
            <span className="font-sans font-semibold text-sm sm:text-base text-eco tabular-nums block">
              ${settings.hourlyRate}/hr
            </span>
          </div>
          <div className="pl-3 space-y-1">
            <span className="font-mono text-[10px] tracking-[0.08em] text-ink-muted block">
              Warranty
            </span>
            <span className="font-sans font-semibold text-sm sm:text-base text-ink tabular-nums block truncate">
              {settings.warrantyDays} Days
            </span>
          </div>
        </div>
      </div>

      {/* Shadowed-Inset Service Selector Dock + Action Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-ink-muted px-0.5">
          <span className="font-medium text-ink-secondary">Select Service Package</span>
          <span className="font-mono text-[11px] tabular-nums text-ink-muted">
            {active.mode === 'pickup' ? 'Pickup Bench' : 'Mobile On-Site'}
          </span>
        </div>

        <div
          className="surface-inset p-1.5 rounded-[10px] grid grid-cols-2 sm:grid-cols-4 gap-1.5"
          role="tablist"
          aria-label="Live service packages"
        >
          {deckServices.map((svc, idx) => {
            const isActive = idx === safeIdx;
            const inManifest = selectedServiceIds.includes(svc.id);
            return (
              <button
                key={svc.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIdx(idx)}
                className={`min-h-[68px] rounded-[7px] p-2.5 flex flex-col items-start justify-between gap-2 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'os-glass-control-active'
                    : 'border border-transparent hover:bg-surface-raised/65 text-ink-secondary'
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <span
                    className={`w-5 h-5 rounded-[5px] flex items-center justify-center font-mono text-[10px] font-semibold ${
                      isActive
                        ? 'bg-accent text-white'
                        : 'bg-surface-raised border border-line text-ink-secondary'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {inManifest && (
                    <span
                      className="text-[10px] font-mono font-semibold text-eco"
                      aria-label={`${svc.shortLabel} selected`}
                    >
                      ADDED
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] font-medium leading-tight line-clamp-2 w-full ${
                    isActive ? 'text-ink' : 'text-ink-secondary'
                  }`}
                >
                  {svc.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => onToggleService(active.id)}
            className={`min-h-[44px] flex-1 px-4 py-2.5 rounded-[8px] text-sm font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
              isSelected
                ? 'bg-emerald-700/12 border border-emerald-700/35 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-700/18'
                : 'os-cta-glow text-white'
            }`}
          >
            {isSelected ? (
              <>
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">In Repair Request ({active.shortLabel})</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Add {active.shortLabel} to Request</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onJumpToBooking}
            className="os-glass-control min-h-[44px] px-4 py-2.5 rounded-[8px] text-sm font-medium text-ink whitespace-nowrap cursor-pointer"
          >
            Open Booking
          </button>
        </div>
      </div>
    </div>
  );
}
