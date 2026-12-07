import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { ArrowRight } from 'lucide-react';
import type { ServiceCategory } from '../data/scooterData';
import {
  angleToCategoryIndex,
  computeThrottleDragState,
  indexToDetentAngle,
  stepDialIndex,
} from '../utils/rotaryDial';

export interface CategoryDialOption {
  id: ServiceCategory;
  label: string;
  shortLabel: string;
  count: number;
}

interface CategoryRotaryDialProps {
  options: CategoryDialOption[];
  activeCategory: ServiceCategory;
  onSelectCategory: (category: ServiceCategory) => void;
  onOpenMenu?: () => void;
}

const TENSION_RING_RADIUS = 52;
const TENSION_RING_CIRCUMFERENCE = 2 * Math.PI * TENSION_RING_RADIUS;
// 240-degree sweep matching the -120..+120 mechanical throttle arc
const TENSION_ARC_SWEEP = (240 / 360) * TENSION_RING_CIRCUMFERENCE;

export function CategoryRotaryDial({
  options,
  activeCategory,
  onSelectCategory,
  onOpenMenu,
}: CategoryRotaryDialProps) {
  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.id === activeCategory),
  );
  const activeOption = options[activeIndex] ?? options[0];

  const [dragState, setDragState] = useState<{
    visualAngle: number;
    tension: number;
    atEndStop: boolean;
  } | null>(null);
  const [detentPulse, setDetentPulse] = useState(false);

  const pulseTimeoutRef = useRef<number | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startAngle: number;
    moved: boolean;
    lastIndex: number;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (pulseTimeoutRef.current !== null) {
        window.clearTimeout(pulseTimeoutRef.current);
      }
    };
  }, []);

  const triggerDetentPulse = () => {
    if (pulseTimeoutRef.current !== null) {
      window.clearTimeout(pulseTimeoutRef.current);
    }
    setDetentPulse(true);
    pulseTimeoutRef.current = window.setTimeout(() => {
      setDetentPulse(false);
      pulseTimeoutRef.current = null;
    }, 185);
  };

  const snappedAngle = indexToDetentAngle(activeIndex, options.length);
  const displayAngle = dragState ? dragState.visualAngle : snappedAngle;
  const isDragging = dragState !== null;
  const tension = dragState?.tension ?? 0;
  const atEndStop = dragState?.atEndStop ?? false;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const startAngle = indexToDetentAngle(activeIndex, options.length);
    dragSessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startAngle,
      moved: false,
      lastIndex: activeIndex,
    };
    setDragState({
      visualAngle: startAngle,
      tension: 0.12,
      atEndStop: false,
    });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - session.startX;
    const deltaY = event.clientY - session.startY;
    if (Math.hypot(deltaX, deltaY) > 4) {
      session.moved = true;
    }

    const next = computeThrottleDragState(
      session.startAngle,
      deltaX,
      deltaY,
      options.length,
    );
    setDragState({
      visualAngle: next.visualAngle,
      tension: Math.max(0.14, next.tension),
      atEndStop: next.atEndStop,
    });

    const nextIdx = angleToCategoryIndex(next.logicalAngle, options.length);
    const nextOption = options[nextIdx];
    if (nextIdx !== session.lastIndex) {
      session.lastIndex = nextIdx;
      triggerDetentPulse();
    }
    if (nextOption && nextOption.id !== activeCategory) {
      onSelectCategory(nextOption.id);
    }
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (!session.moved && options.length > 1) {
      const nextIdx = (activeIndex + 1) % options.length;
      const nextOption = options[nextIdx];
      if (nextOption) {
        triggerDetentPulse();
        onSelectCategory(nextOption.id);
      }
    }

    dragSessionRef.current = null;
    setDragState(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (options.length === 0) return;
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      nextIdx = stepDialIndex(activeIndex, 1, options.length);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      nextIdx = stepDialIndex(activeIndex, -1, options.length);
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = options.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      const target = options[nextIdx];
      if (target) {
        triggerDetentPulse();
        onSelectCategory(target.id);
      }
    }
  };

  // Active sweep fill along the throttle bezel arc combining current travel + drag spring load
  const travelProgress =
    options.length > 1 ? (displayAngle + 120) / 240 : 0.5;
  const clampedProgress = Math.max(0.06, Math.min(1, travelProgress));
  const tensionStrokeDashoffset =
    TENSION_RING_CIRCUMFERENCE - TENSION_ARC_SWEEP * clampedProgress;

  const socketStyle = {
    '--throttle-tension': tension.toFixed(3),
  } as CSSProperties;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6 w-full">
      {/* Circular Scooter Throttle Rotary Dial with Spring Resistance & Tension Ring */}
      <div className="relative w-[166px] h-[160px] shrink-0 flex items-center justify-center select-none">
        {/* Progressive Coil-Spring Tension Arc SVG around the CNC bezel */}
        <svg
          width="124"
          height="124"
          viewBox="0 0 124 124"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          {/* Ghosted 240° throttle travel track */}
          <circle
            cx="62"
            cy="62"
            r={TENSION_RING_RADIUS}
            stroke="rgba(226, 238, 255, 0.14)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={`${TENSION_ARC_SWEEP} ${TENSION_RING_CIRCUMFERENCE}`}
            transform="rotate(150 62 62)"
          />
          {/* Illuminated tension load arc */}
          <circle
            cx="62"
            cy="62"
            r={TENSION_RING_RADIUS}
            stroke="var(--cockpit-accent)"
            strokeWidth={isDragging ? 3.5 : 2.5}
            strokeOpacity={isDragging ? 0.55 + tension * 0.45 : 0.65}
            strokeLinecap="round"
            strokeDasharray={TENSION_RING_CIRCUMFERENCE}
            strokeDashoffset={tensionStrokeDashoffset}
            transform="rotate(150 62 62)"
            style={{
              transition: isDragging
                ? 'stroke-dashoffset 55ms cubic-bezier(0.25, 0.85, 0.4, 1), stroke-opacity 120ms ease'
                : 'stroke-dashoffset 320ms cubic-bezier(0.22, 1.38, 0.36, 1), stroke-opacity 180ms ease',
              filter: isDragging
                ? `drop-shadow(0 0 ${4 + tension * 7}px rgba(var(--cockpit-accent-rgb), 0.7))`
                : 'none',
            }}
          />
        </svg>

        {options.map((option, idx) => {
          const deg = indexToDetentAngle(idx, options.length);
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                triggerDetentPulse();
                onSelectCategory(option.id);
              }}
              aria-label={`Select ${option.label} category`}
              style={{
                transform: `rotate(${deg}deg) translateY(-67px)`,
              }}
              className="absolute top-1/2 left-1/2 -ml-2 -mt-2 w-4 h-4 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-accent rounded-full"
            >
              <span
                className={`block rounded-full transition-all duration-150 ${
                  isCurrent
                    ? 'w-2.5 h-2.5 bg-accent shadow-[0_0_8px_rgba(var(--cockpit-accent-rgb),0.85)]'
                    : 'w-1.5 h-1.5 bg-[#64748B] hover:bg-[#EEF4FF]'
                }`}
              />
            </button>
          );
        })}

        <div
          style={socketStyle}
          data-dragging={isDragging ? 'true' : 'false'}
          data-endstop={atEndStop ? 'true' : 'false'}
          data-tension={tension.toFixed(2)}
          className="hw-dial-socket w-[94px] h-[94px] rounded-full flex items-center justify-center p-2"
        >
          <div
            role="slider"
            tabIndex={0}
            data-testid="home-category-dial"
            data-dragging={isDragging ? 'true' : 'false'}
            data-endstop={atEndStop ? 'true' : 'false'}
            data-detent-pulse={detentPulse ? 'true' : 'false'}
            aria-label="Rotate dial to select service category"
            aria-valuemin={0}
            aria-valuemax={Math.max(0, options.length - 1)}
            aria-valuenow={activeIndex}
            aria-valuetext={`${activeOption?.label ?? 'All'} (${activeOption?.count ?? 0} services)`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onKeyDown={handleKeyDown}
            style={{
              transform: `rotate(${displayAngle}deg) scale(${isDragging ? 0.962 - tension * 0.018 : 1})`,
            }}
            className={`throttle-knob w-full h-full rounded-full border border-[#E2EEFF]/20 shadow-[inset_0_2px_6px_rgba(226,238,255,0.12),0_6px_14px_rgba(0,0,0,0.65)] flex flex-col items-center justify-start pt-2 touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <span className="w-1.5 h-3.5 rounded-full bg-accent shadow-[0_0_8px_rgba(var(--cockpit-accent-rgb),0.9)]" />
            <span className="mt-2 w-6 h-6 rounded-full border border-[#E2EEFF]/15 bg-[#05080F]/90" />
          </div>
        </div>

        <span className="absolute bottom-0 font-mono text-[10px] text-[#94A3B8]">
          {isDragging ? (atEndStop ? 'Max stop' : 'Spring load') : 'Drag to rotate'}
        </span>
      </div>

      {/* Category Readout + Luminous Stop Selector */}
      <div className="flex-1 min-w-0 w-full space-y-3 text-center sm:text-left">
        <div className="flex flex-wrap items-baseline justify-center sm:justify-between gap-2">
          <h2 className="text-xl font-light tracking-tight text-[#F4F8FF] leading-snug">
            {activeOption?.label ?? 'All Services'}
          </h2>
          <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
            {activeOption?.count ?? 0}{' '}
            {(activeOption?.count ?? 0) === 1 ? 'service' : 'services'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Service category dial stops"
          className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5"
        >
          {options.map((option, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => {
                  triggerDetentPulse();
                  onSelectCategory(option.id);
                }}
                className={`relative py-1.5 text-xs whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isCurrent
                    ? 'text-[#F4F8FF] font-medium after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:rounded-full after:bg-accent after:shadow-[0_0_10px_rgba(var(--cockpit-accent-rgb),0.9)]'
                    : 'text-[#94A3B8] font-light hover:text-[#F4F8FF]'
                }`}
              >
                {option.shortLabel}
              </button>
            );
          })}
        </div>

        {onOpenMenu && (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={onOpenMenu}
              className="group inline-flex items-center gap-1.5 text-xs font-medium text-accent-soft hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              Open {activeOption?.label ?? 'Service'} Window
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
