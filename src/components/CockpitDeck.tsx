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
      className="scooter-bezel scooter-bezel-crimson rounded-[26px] p-4 sm:p-5 text-[#EEF4FF] flex flex-col justify-between gap-4"
    >
      {/* Wide Smoked VA-LCD Instrument Cluster */}
      <div
        className="lcd-screen flex-1 rounded-[16px] p-4 sm:p-5 text-[#EEF4FF] flex flex-col justify-between gap-4"
        data-testid="cockpit-oled-screen"
      >
        {/* Top VA-LCD Status Strip: READY + Mode Index + Segmented Battery Gauge */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E2EEFF]/12 pb-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-mono text-[11px] font-semibold tracking-[0.14em] lcd-glow">
              READY
            </span>
            <span className="font-mono text-[11px] tracking-wider text-[#94A3B8] truncate">
              {active.index} · {active.categoryLabel}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleCycleKnob}
              aria-label="Cycle featured service"
              title="Next featured service"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#94A3B8] hover:text-[#EEF4FF] transition-colors cursor-pointer"
            >
              <RotateCw className="w-3 h-3" aria-hidden="true" />
              <span className="tabular-nums">
                0{safeIdx + 1}/0{deckServices.length}
              </span>
            </button>

            {/* High-End Scooter Segmented Battery Indicator */}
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
                rx="3"
                stroke="#E2EEFF"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <rect x="39.5" y="6.5" width="3" height="7" rx="1" fill="#E2EEFF" fillOpacity="0.65" />
              {[0, 1, 2, 3, 4].map((bar) => {
                const isLit = bar < batteryBars;
                const fill = !isLit
                  ? 'rgba(203, 213, 225, 0.14)'
                  : bar === 0
                    ? 'var(--cockpit-accent)'
                    : bar === 1
                      ? '#F59E0B'
                      : '#EEF4FF';
                return (
                  <rect
                    key={bar}
                    x={4.5 + bar * 6.3}
                    y="5"
                    width="4.6"
                    height="10"
                    rx="0.8"
                    fill={fill}
                  />
                );
              })}
            </svg>
          </div>
        </div>

        {/* Center VA-LCD Readout: Ghosted/Lit Drive Modes + Curved Power Arc + Main Price/Service */}
        <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 items-start py-1">
          {/* Left Column: Mode Stack (TURBO / STD / ECO) + Curved Power Bar Arc */}
          <div className="flex sm:flex-col items-center sm:items-start justify-between gap-3 sm:gap-2.5 pr-1">
            <div className="flex sm:flex-col gap-3 sm:gap-1 font-mono text-[11px] font-semibold tracking-[0.12em]">
              {(['TURBO', 'STD', 'ECO'] as const).map((mode) => {
                const isActive = dashMode === mode;
                const activeClass =
                  mode === 'ECO'
                    ? 'lcd-glow-green'
                    : mode === 'TURBO'
                      ? 'lcd-glow-red'
                      : 'lcd-glow';
                return (
                  <span
                    key={mode}
                    className={isActive ? activeClass : 'lcd-ghost'}
                    aria-hidden={!isActive}
                  >
                    {mode}
                  </span>
                );
              })}
            </div>

            {/* Curved Segmented Throttle/Power Gauge (inspired by wide scooter VA-LCD dash) */}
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
                stroke="#E2EEFF"
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {ARC_SEGMENTS.map((seg, i) => {
                const isLit = i < litArcCount;
                const fill = !isLit
                  ? 'rgba(203, 213, 225, 0.14)'
                  : i >= 7
                    ? 'var(--cockpit-accent)'
                    : i <= 2
                      ? 'var(--cockpit-eco)'
                      : '#EEF4FF';
                return (
                  <rect
                    key={i}
                    x={seg.x}
                    y={seg.y}
                    width={seg.w}
                    height={seg.h}
                    rx="1.5"
                    fill={fill}
                  />
                );
              })}
            </svg>
          </div>

          {/* Right Column: Glowing Primary Numeric Rate + Title + Included Scope */}
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-semibold text-white leading-snug">
                {active.title}
              </h2>
              <span className="font-dot text-2xl sm:text-3xl font-extrabold lcd-glow tabular-nums leading-none">
                {formatServicePrice(active)}
              </span>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-[#CBD5E1]">
              {active.summary}
            </p>

            {active.includes.length > 0 && (
              <ul className="space-y-1.5 pt-0.5 text-xs text-[#E2E8F0]">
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

        {/* Bottom Chamfered-Style Luminous VA-LCD Sub-Readout Boxes */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="lcd-frame rounded-[10px] px-2.5 py-2 space-y-0.5">
            <span className="font-mono text-[10px] tracking-wider text-[#94A3B8] block">
              EST TIME
            </span>
            <span className="font-dot text-sm sm:text-base font-bold lcd-glow tabular-nums block truncate">
              {formatDuration(active.durationMinutes).toUpperCase()}
            </span>
          </div>
          <div className="lcd-frame rounded-[10px] px-2.5 py-2 space-y-0.5">
            <span className="font-mono text-[10px] tracking-wider text-[#94A3B8] block">
              TRAVEL FEE
            </span>
            <span className="font-dot text-sm sm:text-base font-bold lcd-glow-green tabular-nums block">
              $0
            </span>
          </div>
          <div className="lcd-frame rounded-[10px] px-2.5 py-2 space-y-0.5">
            <span className="font-mono text-[10px] tracking-wider text-[#94A3B8] block">
              WARRANTY
            </span>
            <span className="font-dot text-sm sm:text-base font-bold lcd-glow tabular-nums block truncate">
              {settings.warrantyDays} DAYS
            </span>
          </div>
        </div>
      </div>

      {/* Tactile Matte-Black Handlebar Switch Keys (1-4) + Action Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-[#94A3B8] px-0.5">
          <span className="font-medium text-[#CBD5E1]">Select Service Package</span>
          <span className="font-mono text-[11px] tabular-nums">
            {active.mode === 'pickup' ? 'Pickup Bench' : 'Mobile On-Site'}
          </span>
        </div>

        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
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
                className={`hw-key min-h-[70px] rounded-[12px] p-2.5 flex flex-col items-start justify-between gap-2 text-left cursor-pointer ${
                  isActive ? 'hw-key-active' : ''
                }`}
              >
                <div className="w-full flex items-center justify-between">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-semibold ${
                      isActive
                        ? 'bg-accent text-white'
                        : 'bg-white/8 text-[#CBD5E1]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  {inManifest && (
                    <span
                      className="text-[10px] font-mono font-semibold text-[#4ADE80]"
                      aria-label={`${svc.shortLabel} selected`}
                    >
                      ADDED
                    </span>
                  )}
                </div>
                <span
                  className={`text-[11px] font-semibold leading-tight line-clamp-2 w-full ${
                    isActive ? 'text-white' : 'text-[#CBD5E1]'
                  }`}
                >
                  {svc.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <button
            type="button"
            onClick={() => onToggleService(active.id)}
            className={`min-h-[44px] flex-1 px-4 py-2.5 rounded-[12px] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
              isSelected
                ? 'bg-[#17231C] border border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#1D2D24]'
                : 'bg-accent text-white hover:bg-accent-hover shadow-[0_0_18px_rgba(var(--cockpit-accent-rgb),0.3)]'
            }`}
          >
            {isSelected ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                In Repair Request ({active.shortLabel})
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add {active.shortLabel} to Request
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onJumpToBooking}
            className="hw-key min-h-[44px] px-4 py-2.5 rounded-[12px] text-sm font-semibold text-[#EEF4FF] whitespace-nowrap cursor-pointer"
          >
            Open Booking
          </button>
        </div>
      </div>
    </div>
  );
}
