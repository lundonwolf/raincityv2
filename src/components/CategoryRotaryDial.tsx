import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { ServiceCategory } from '../data/scooterData';
import {
  angleToCategoryIndex,
  computeDraggedDialAngle,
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

  const [dragAngle, setDragAngle] = useState<number | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startAngle: number;
    moved: boolean;
  } | null>(null);

  const snappedAngle = indexToDetentAngle(activeIndex, options.length);
  const displayAngle = dragAngle ?? snappedAngle;
  const isDragging = dragAngle !== null;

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
    };
    setDragAngle(startAngle);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - session.startX;
    const deltaY = event.clientY - session.startY;
    if (Math.hypot(deltaX, deltaY) > 4) {
      session.moved = true;
    }

    const nextAngle = computeDraggedDialAngle(session.startAngle, deltaX, deltaY);
    setDragAngle(nextAngle);

    const nextIdx = angleToCategoryIndex(nextAngle, options.length);
    const nextOption = options[nextIdx];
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
        onSelectCategory(nextOption.id);
      }
    }

    dragSessionRef.current = null;
    setDragAngle(null);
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
      if (target) onSelectCategory(target.id);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
      {/* Machined Rotary Dial */}
      <div className="relative w-[156px] h-[148px] shrink-0 flex items-center justify-center select-none">
        {options.map((option, idx) => {
          const deg = indexToDetentAngle(idx, options.length);
          const isCurrent = idx === activeIndex;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onSelectCategory(option.id)}
              aria-label={`Select ${option.label} category`}
              style={{
                transform: `rotate(${deg}deg) translateY(-60px)`,
              }}
              className="absolute top-1/2 left-1/2 -ml-2 -mt-2 w-4 h-4 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E8452C] rounded-full"
            >
              <span
                className={`block rounded-full transition-colors ${
                  isCurrent
                    ? 'w-2.5 h-2.5 bg-[#E8452C] ring-2 ring-[#E8452C]/25'
                    : 'w-1.5 h-1.5 bg-[#71717A] hover:bg-[#121214]'
                }`}
              />
            </button>
          );
        })}

        <div className="hw-dial-socket w-[98px] h-[98px] rounded-full flex items-center justify-center p-2">
          <div
            role="slider"
            tabIndex={0}
            data-testid="home-category-dial"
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
              transform: `rotate(${displayAngle}deg)`,
            }}
            className={`w-full h-full rounded-full bg-[#1C1E24] border-[3px] border-[#F4F4F0] shadow-[0_6px_14px_rgba(0,0,0,0.3),inset_0_2px_4px_rgba(255,255,255,0.16)] flex flex-col items-center justify-start pt-2 touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8452C] ${
              isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab transition-transform duration-150 ease-out'
            }`}
          >
            <span className="w-1.5 h-3.5 rounded-full bg-[#E8452C] shadow-[0_0_6px_rgba(232,69,44,0.6)]" />
          </div>
        </div>

        <span className="absolute bottom-0 font-mono text-[10px] text-[#52525B]">
          Drag to rotate
        </span>
      </div>

      {/* Minimal Category Readout + Quiet Text Stops */}
      <div className="flex-1 min-w-0 w-full space-y-2.5 text-center sm:text-left">
        <div className="flex flex-wrap items-baseline justify-center sm:justify-between gap-2">
          <h2 className="text-lg font-semibold text-[#121214] leading-snug">
            {activeOption?.label ?? 'All Services'}
          </h2>
          <span className="font-mono text-xs text-[#52525B] tabular-nums">
            {activeOption?.count ?? 0}{' '}
            {(activeOption?.count ?? 0) === 1 ? 'service' : 'services'}
          </span>
        </div>

        <div
          role="group"
          aria-label="Service category dial stops"
          className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3.5 gap-y-1.5"
        >
          {options.map((option, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => onSelectCategory(option.id)}
                className={`py-1 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8452C] ${
                  isCurrent
                    ? 'text-[#121214] font-semibold border-[#E8452C]'
                    : 'text-[#52525B] border-transparent hover:text-[#121214]'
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
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#121214] hover:text-[#E8452C] transition-colors cursor-pointer whitespace-nowrap"
            >
              Open {activeOption?.label ?? 'Service'} Window
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
