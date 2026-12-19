import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { ArrowRight, ArrowUpRight, Check, Compass, LayoutGrid, Move, Plus } from 'lucide-react';
import type {
  CodeSnippetRecord,
  ScooterService,
  SiteSettings,
} from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { BLOG_COVER_PRESET_SRC, resolveBlogCoverImage } from '../utils/blogCoverAssets';
import { filterBlogPosts, formatBlogDate, type BlogPostRecord } from '../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import {
  formatDesignPresetShortLabel,
  type DesignPresetRecord,
} from '../utils/designPresets';
import {
  getErrorCodeBrandStats,
  getErrorCodeVerificationStatus,
  type ErrorCodeRecord,
} from '../utils/errorCodeDb';
import { HERO_PRESET_ASSET_MAP, resolveHeroImageSrc } from '../utils/heroImageAssets';
import { P_SETTINGS_CATALOG, getTotalPSettingCodeCount } from '../utils/pSettingsDb';
import { formatServicePrice } from '../utils/repairCalculator';
import { isLightThemePaletteId } from '../utils/themePalettes';
import { CodeSnippetMount } from './CodeSnippetMount';
import { SafeImage } from './SafeImage';

interface ReframeSpatialHomeProps {
  services: ScooterService[];
  settings: SiteSettings;
  codeSnippets?: CodeSnippetRecord[];
  blogPosts?: BlogPostRecord[];
  errorCodes?: ErrorCodeRecord[];
  selectedServiceIds: string[];
  availablePresets: readonly DesignPresetRecord[];
  activePresetId: string;
  onSelectPresetPreview?: (preset: DesignPresetRecord) => void;
  onInspectService?: (serviceId: string) => void;
  onToggleService: (serviceId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

interface SpatialWaypoint {
  id: string;
  label: string;
  x: number;
  y: number;
}

const SPATIAL_WAYPOINTS: readonly SpatialWaypoint[] = [
  { id: 'origin', label: 'Origin', x: 0, y: 0 },
  { id: 'about', label: 'About', x: -490, y: 80 },
  { id: 'packages', label: 'Packages 01/04', x: 520, y: 40 },
  { id: 'diagnostics', label: 'Diagnostics', x: 95, y: -330 },
  { id: 'journal', label: 'Journal', x: -390, y: -370 },
] as const;

const PAN_LIMIT_X = 920;
const PAN_LIMIT_Y = 640;

function clampPan(val: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, val));
}

function formatCoord(val: number): string {
  const rounded = Math.round(-val);
  const sign = rounded >= 0 ? '+' : '-';
  return `${sign}${String(Math.abs(rounded)).padStart(4, '0')}`;
}

function formatSeattleClock(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Los_Angeles',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 8);
  }
}

export function ReframeSpatialHome({
  services,
  settings,
  codeSnippets = [],
  blogPosts = [],
  errorCodes = [],
  selectedServiceIds,
  availablePresets,
  activePresetId,
  onSelectPresetPreview,
  onInspectService,
  onToggleService,
  onNavigate,
}: ReframeSpatialHomeProps) {
  const [viewMode, setViewMode] = useState<'spatial' | 'grid'>(() => {
    if (typeof window === 'undefined') return 'spatial';
    const isNarrow = window.innerWidth < 860;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    return isNarrow || reduced ? 'grid' : 'spatial';
  });

  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeWaypoint, setActiveWaypoint] = useState<string>('origin');
  const [isDragging, setIsDragging] = useState(false);
  const [seattleClock, setSeattleClock] = useState<string>(() => formatSeattleClock(new Date()));

  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const velocityRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const animFrameRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    movedBeyondThreshold: boolean;
  } | null>(null);

  const stopAnimation = useCallback(() => {
    if (animFrameRef.current !== null) {
      window.cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  }, []);

  const commitPan = useCallback((nextX: number, nextY: number) => {
    const clampedX = clampPan(nextX, PAN_LIMIT_X);
    const clampedY = clampPan(nextY, PAN_LIMIT_Y);
    panRef.current = { x: clampedX, y: clampedY };
    setPan({ x: clampedX, y: clampedY });
  }, []);

  const flyTo = useCallback(
    (targetX: number, targetY: number, waypointId = 'custom') => {
      stopAnimation();
      setActiveWaypoint(waypointId);
      const destX = clampPan(targetX, PAN_LIMIT_X);
      const destY = clampPan(targetY, PAN_LIMIT_Y);
      const startX = panRef.current.x;
      const startY = panRef.current.y;
      const startTime = performance.now();
      const durationMs = 420;

      const step = (now: number) => {
        const elapsed = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - elapsed, 3);
        const curX = startX + (destX - startX) * eased;
        const curY = startY + (destY - startY) * eased;
        panRef.current = { x: curX, y: curY };
        setPan({ x: curX, y: curY });
        if (elapsed < 1) {
          animFrameRef.current = window.requestAnimationFrame(step);
        } else {
          animFrameRef.current = null;
        }
      };

      animFrameRef.current = window.requestAnimationFrame(step);
    },
    [stopAnimation],
  );

  // Live Seattle clock tick (1 Hz)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeattleClock(formatSeattleClock(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Listen for TopBar brand-click fly-to-origin event
  useEffect(() => {
    const handleFlyOrigin = () => {
      if (viewMode === 'spatial') {
        flyTo(0, 0, 'origin');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('rcs-reframe-fly-origin', handleFlyOrigin);
    return () => window.removeEventListener('rcs-reframe-fly-origin', handleFlyOrigin);
  }, [flyTo, viewMode]);

  // Keyboard arrow navigation in Spatial Canvas mode
  useEffect(() => {
    if (viewMode !== 'spatial') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const stepPx = 140;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        flyTo(panRef.current.x + stepPx, panRef.current.y, 'custom');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        flyTo(panRef.current.x - stepPx, panRef.current.y, 'custom');
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        flyTo(panRef.current.x, panRef.current.y + stepPx, 'custom');
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        flyTo(panRef.current.x, panRef.current.y - stepPx, 'custom');
      } else if (event.key === 'Home' || event.key === '0') {
        event.preventDefault();
        flyTo(0, 0, 'origin');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flyTo, viewMode]);

  useEffect(() => () => stopAnimation(), [stopAnimation]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'spatial' || event.button !== 0) return;
    stopAnimation();
    suppressClickRef.current = false;
    velocityRef.current = { vx: 0, vy: 0 };
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originPanX: panRef.current.x,
      originPanY: panRef.current.y,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: performance.now(),
      movedBeyondThreshold: false,
    };
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.movedBeyondThreshold && Math.hypot(dx, dy) > 6) {
      drag.movedBeyondThreshold = true;
      suppressClickRef.current = true;
      setIsDragging(true);
      setActiveWaypoint('custom');
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointer events
      }
    }

    if (!drag.movedBeyondThreshold) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    velocityRef.current = {
      vx: ((event.clientX - drag.lastX) / dt) * 16,
      vy: ((event.clientY - drag.lastY) / dt) * 16,
    };
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastTime = now;

    commitPan(drag.originPanX + dx, drag.originPanY + dy);
  };

  const finishPointerGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragStateRef.current = null;
    setIsDragging(false);

    if (!drag.movedBeyondThreshold) {
      return;
    }

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    // Momentum glide that settles cleanly to zero so idle CPU is 0%
    let { vx, vy } = velocityRef.current;
    if (Math.hypot(vx, vy) > 1.2) {
      const glide = () => {
        vx *= 0.91;
        vy *= 0.91;
        if (Math.hypot(vx, vy) < 0.45) {
          animFrameRef.current = null;
          return;
        }
        commitPan(panRef.current.x + vx, panRef.current.y + vy);
        animFrameRef.current = window.requestAnimationFrame(glide);
      };
      animFrameRef.current = window.requestAnimationFrame(glide);
    }

    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 40);
  };

  const handleCaptureClick = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (viewMode !== 'spatial') return;
    event.preventDefault();
    stopAnimation();
    setActiveWaypoint('custom');
    commitPan(panRef.current.x - event.deltaX * 0.85, panRef.current.y - event.deltaY * 0.85);
  };

  const activeServices = useMemo(
    () => services.filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [services],
  );

  const svcInspection = activeServices.find((s) => s.id === 'basic-inspection') ?? activeServices[0];
  const svcSilver = activeServices.find((s) => s.id === 'silver-tune-up') ?? activeServices[1] ?? activeServices[0];
  const svcGold = activeServices.find((s) => s.id === 'gold-commuter') ?? activeServices[2] ?? activeServices[0];
  const svcElectrical =
    activeServices.find((s) => s.id === 'electrical-diagnosis') ?? activeServices[4] ?? activeServices[0];

  const heroSrc = resolveHeroImageSrc(settings.heroImageUrl);
  const latestPost = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' })[0],
    [blogPosts],
  );

  const errorCodeStats = useMemo(() => {
    const published = errorCodes.filter((c) => c.status === 'published');
    const verified = published.filter((c) => getErrorCodeVerificationStatus(c) === 'verified').length;
    const brands = getErrorCodeBrandStats(published).length;
    return { total: published.length, verified, brands };
  }, [errorCodes]);

  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const navigateSafe = (event: MouseEvent<HTMLElement>, route: AppRoute) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    onNavigate(route);
  };

  const renderShowcaseTile = (
    svc: ScooterService | undefined,
    imageSrc: string,
    imageAlt: string,
    displayIndex: string,
    extraClassName = '',
  ) => {
    if (!svc) return null;
    const isSelected = selectedServiceIds.includes(svc.id);
    const priceLabel = formatServicePrice(svc);

    return (
      <article
        className={`group rounded-[12px] bg-[#161615] border border-[rgba(235,232,225,0.09)] hover:border-[rgba(235,232,225,0.22)] overflow-hidden flex flex-col justify-between transition-colors ${extraClassName}`}
      >
        <div className="relative h-44 overflow-hidden bg-[#10100F]">
          <SafeImage
            src={imageSrc}
            alt={imageAlt}
            fallbackTitle={svc.title}
            className="w-full h-full object-cover opacity-88 group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0F0F0E]/85 via-[#0F0F0E]/20 to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-[#EBE8E1]/85 tracking-wide">
              {svc.mode === 'mobile' ? 'Curbside Mobile' : 'Bench Pickup'} · {svc.durationMinutes}m
            </span>
            <button
              type="button"
              onClick={() => onToggleService(svc.id)}
              aria-pressed={isSelected}
              className={`min-h-[32px] px-2.5 py-1 rounded-[7px] text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#FF521B] text-[#0F0F0E] font-semibold'
                  : 'bg-[#0F0F0E]/80 text-[#EBE8E1] border border-[rgba(235,232,225,0.18)] hover:border-[#FF521B]'
              }`}
            >
              {isSelected ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  In Request
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-4 flex flex-col justify-between flex-1 gap-2.5">
          <p className="text-xs text-[#A5A097] leading-relaxed line-clamp-2">{svc.summary}</p>
          <div className="pt-2 border-t border-[rgba(235,232,225,0.08)] flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-2.5 min-w-0">
              <span className="font-mono text-xs font-semibold text-[#FF521B] tabular-nums shrink-0">
                {displayIndex}
              </span>
              <h3 className="text-sm font-semibold text-[#EBE8E1] truncate">{svc.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => (onInspectService ? onInspectService(svc.id) : onNavigate('/pricing'))}
              aria-label={`Inspect ${svc.title} (${priceLabel})`}
              className="font-mono text-xs text-[#EBE8E1] hover:text-[#FF521B] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums"
            >
              {priceLabel}
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  // Warm Bone Hero Tile (Exact ReframeHK centerpiece architecture adapted for Rain City Scooter)
  const heroStatementTile = (
    <section
      aria-label="Rain City Scooter ReframeHK statement card"
      className="rounded-[12px] bg-[#ECE9E2] text-[#111110] p-6 sm:p-8 flex flex-col justify-between border border-black/10 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)] h-full"
    >
      {/* Top Row: Studio Kicker & Seattle Coordinates */}
      <div className="flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] tracking-[0.08em] sm:tracking-[0.1em] text-[#57534C] tabular-nums">
        <span className="truncate">SEATTLE MOBILE WORKSHOP</span>
        <span className="whitespace-nowrap shrink-0">47.6° N · 122.3° W</span>
      </div>

      {/* Center Lockup: Architectural Quarter-Ring Frame Mark + Bold Tight Wordmark */}
      <div className="my-6 sm:my-8 flex items-center justify-center">
        <div className="inline-flex items-center gap-3.5 sm:gap-4 select-none">
          <svg
            width="52"
            height="52"
            viewBox="0 0 52 52"
            fill="none"
            aria-hidden="true"
            className="w-11 h-11 sm:w-13 sm:h-13 shrink-0"
          >
            <path
              d="M8 26C8 16.0589 16.0589 8 26 8H32V18H26C21.5817 18 18 21.5817 18 26V44H8V26Z"
              fill="#FF521B"
            />
            <rect x="24" y="24" width="20" height="10" rx="2" fill="#111110" />
          </svg>
          <div className="flex items-start">
            <h1
              className="text-3xl sm:text-[44px] font-bold tracking-[-0.04em] leading-none text-[#111110]"
              style={{ textWrap: 'balance' }}
            >
              {settings.businessName}
            </h1>
            <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#57534C] ml-1.5 mt-0.5">
              SEA
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Editorial Sans + Italic Serif Tagline & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pt-3 border-t border-[#111110]/10">
        <div className="space-y-3">
          <p className="text-xl sm:text-[23px] leading-[1.22] tracking-[-0.02em] text-[#111110]">
            <span className="block font-medium">Mobile scooter repair,</span>
            <span className="block font-reframe-serif italic font-normal text-[22px] sm:text-[26px]">
              made with real care.
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <a
              href="/book"
              onClick={(e) => navigateSafe(e, '/book')}
              className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#111110] hover:bg-[#262624] text-[#ECE9E2] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {settings.heroPrimaryCta}
              <ArrowRight className="w-4 h-4 text-[#FF521B]" aria-hidden="true" />
            </a>
            <a
              href="/pricing"
              onClick={(e) => navigateSafe(e, '/pricing')}
              className="min-h-[40px] px-3.5 py-2 rounded-[8px] border border-[#111110]/20 hover:border-[#111110]/45 text-[#111110] text-xs sm:text-sm font-medium inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {settings.heroSecondaryCta}
            </a>
          </div>
        </div>

        <div className="font-mono text-[10px] tracking-[0.12em] text-[#6B665E] whitespace-nowrap shrink-0">
          {viewMode === 'spatial' ? 'DRAG · ARROWS · TAP' : `$0 TRAVEL · $${settings.hourlyRate}/HR`}
        </div>
      </div>
    </section>
  );

  // Tile 2: Charcoal Editorial About Tile (#161615 + #FF521B italic serif)
  const editorialAboutTile = (
    <article className="rounded-[12px] bg-[#161615] border border-[rgba(235,232,225,0.09)] p-6 flex flex-col justify-between h-full">
      <div className="font-mono text-[11px] tracking-[0.1em] text-[#8E8A82]">01 · PRACTICE</div>
      <div className="my-4 space-y-2">
        <h2
          className="text-xl sm:text-[22px] font-medium leading-[1.28] tracking-[-0.02em] text-[#EBE8E1]"
          style={{ textWrap: 'balance' }}
        >
          We inspect, tune, diagnose and repair electric scooters.
        </h2>
        <p className="font-reframe-serif italic text-[21px] sm:text-[23px] leading-[1.25] text-[#FF521B]">
          And we come directly to your curb.
        </p>
      </div>
      <div className="pt-3 border-t border-[rgba(235,232,225,0.08)] font-mono text-[10px] tracking-[0.1em] text-[#8E8A82]">
        INSPECT · TUNE · DIAGNOSE · {settings.warrantyDays}D WARRANTY
      </div>
    </article>
  );

  // Tile 3: Signal Vermilion Feature Tile (#FF521B surface + #0F0F0E black ink)
  const vermilionCapabilitiesTile = (
    <article className="rounded-[12px] bg-[#FF521B] text-[#0F0F0E] p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#0F0F0E]/80 tabular-nums">
        <span>SERVICES · {String(activeServices.length).padStart(2, '0')}</span>
        <span>${settings.hourlyRate}/HR</span>
      </div>
      <div className="my-4 space-y-2">
        <h2 className="text-3xl sm:text-[34px] font-bold tracking-[-0.035em] leading-[1.06] text-[#0F0F0E]">
          How we help.
        </h2>
        <p className="text-xs sm:text-sm font-medium text-[#0F0F0E]/85 leading-relaxed">
          $30 inspection, $65 tune-ups, $45 electrical fault isolation, and $0 dispatch or travel fees.
        </p>
      </div>
      <a
        href="/pricing"
        onClick={(e) => navigateSafe(e, '/pricing')}
        className="min-h-[38px] px-3.5 py-2 rounded-[8px] bg-[#0F0F0E] text-[#ECE9E2] hover:bg-[#1E1E1C] text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors cursor-pointer"
      >
        <span>Open Full Labor Menu</span>
        <ArrowUpRight className="w-4 h-4 text-[#FF521B]" aria-hidden="true" />
      </a>
    </article>
  );

  // Tile 4: Large Editorial Italic Serif Principle Tile ("Zero travel fees.")
  const serifPrincipleTile = (
    <article className="rounded-[12px] bg-[#141413] border border-[rgba(235,232,225,0.09)] p-6 flex flex-col justify-between h-full">
      <div className="font-mono text-[11px] tracking-[0.1em] text-[#8E8A82]">SEATTLE DISPATCH</div>
      <div className="my-5">
        <p className="font-reframe-serif italic text-3xl sm:text-[38px] leading-[1.1] text-[#EBE8E1]">
          Zero travel fees.
        </p>
        <p className="text-xs text-[#A5A097] mt-2.5 leading-relaxed">
          {settings.hoursShort}. No upfront payment online—scope and parts compatibility confirmed first.
        </p>
      </div>
      <a
        href="/warranty"
        onClick={(e) => navigateSafe(e, '/warranty')}
        className="font-mono text-[11px] text-[#EBE8E1] hover:text-[#FF521B] inline-flex items-center gap-1.5 transition-colors"
      >
        <span>{settings.warrantyDays}-Day Workmanship Warranty</span>
        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </article>
  );

  // Tile 9: Diagnostics & Error Code Database Tile
  const diagnosticsTile = (
    <article className="rounded-[12px] bg-[#161615] border border-[rgba(235,232,225,0.09)] p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.08em] text-[#8E8A82] tabular-nums">
        <span>DIAGNOSTIC REFERENCE</span>
        <span className="text-[#FF521B]">{errorCodeStats.total} CODES</span>
      </div>
      <div className="my-3 space-y-1.5">
        <h3 className="text-lg font-semibold text-[#EBE8E1] tracking-tight">
          Error Codes &amp; P-Settings Manuals
        </h3>
        <p className="text-xs text-[#A5A097] leading-relaxed">
          Lookup fault symptoms across {errorCodeStats.brands} scooter brands ({errorCodeStats.verified}{' '}
          mechanic-verified) plus {totalPSettingCodes} display P-codes across {P_SETTINGS_CATALOG.length}{' '}
          cockpit platforms.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5 pt-2">
        <a
          href="/blog/error-codes"
          onClick={(e) => navigateSafe(e, '/blog/error-codes')}
          className="min-h-[38px] px-3 py-2 rounded-[8px] bg-[#1E1E1C] hover:bg-[#262623] border border-[rgba(235,232,225,0.1)] text-xs font-medium text-[#EBE8E1] inline-flex items-center justify-between gap-1.5 whitespace-nowrap transition-colors"
        >
          <span>Error Codes</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#FF521B] shrink-0" aria-hidden="true" />
        </a>
        <a
          href="/blog/p-settings"
          onClick={(e) => navigateSafe(e, '/blog/p-settings')}
          className="min-h-[38px] px-3 py-2 rounded-[8px] bg-[#1E1E1C] hover:bg-[#262623] border border-[rgba(235,232,225,0.1)] text-xs font-medium text-[#EBE8E1] inline-flex items-center justify-between gap-1.5 whitespace-nowrap transition-colors"
        >
          <span>P-Settings</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#FF521B] shrink-0" aria-hidden="true" />
        </a>
      </div>
    </article>
  );

  // Tile 10: Workshop Journal & Verified Reviews Tile
  const journalReviewsTile = (
    <article className="rounded-[12px] bg-[#161615] border border-[rgba(235,232,225,0.09)] p-6 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.08em] text-[#8E8A82]">
        <span>WORKSHOP JOURNAL</span>
        {latestPost && <span>{formatBlogDate(latestPost.publishedAt)}</span>}
      </div>
      {latestPost ? (
        <div className="my-3 space-y-1.5">
          <a
            href={`/blog/${latestPost.slug}` as AppRoute}
            onClick={(e) => navigateSafe(e, `/blog/${latestPost.slug}` as AppRoute)}
            className="block group"
          >
            <h3 className="text-base font-semibold text-[#EBE8E1] group-hover:text-[#FF521B] transition-colors line-clamp-2">
              {latestPost.title}
            </h3>
          </a>
          <p className="text-xs text-[#A5A097] leading-relaxed line-clamp-2">
            {latestPost.summary}
          </p>
        </div>
      ) : (
        <p className="my-3 text-xs text-[#A5A097]">
          Field repair notes, controller teardowns, and wet-weather commuter guides.
        </p>
      )}
      <div className="pt-2 border-t border-[rgba(235,232,225,0.08)] flex items-center justify-between gap-3 text-xs">
        <a
          href="/blog"
          onClick={(e) => navigateSafe(e, '/blog')}
          className="font-medium text-[#EBE8E1] hover:text-[#FF521B] inline-flex items-center gap-1 transition-colors"
        >
          <span>All Articles</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
        <a
          href="/reviews"
          onClick={(e) => navigateSafe(e, '/reviews')}
          className="font-medium text-[#A5A097] hover:text-[#EBE8E1] inline-flex items-center gap-1 transition-colors"
        >
          <span>Google Reviews</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </article>
  );

  // Tile 11: Secondary Bone Card — Supported Brands & Mobility Scooters
  const supportedBrandsTile = (
    <article className="rounded-[12px] bg-[#ECE9E2] text-[#111110] p-6 flex flex-col justify-between border border-black/10 h-full">
      <div className="font-mono text-[11px] tracking-[0.1em] text-[#57534C]">
        STAND-UP &amp; MOBILITY MAKES
      </div>
      <div className="my-3 space-y-2">
        <h3 className="text-xl font-semibold tracking-tight text-[#111110]">
          {settings.supportedBrands.slice(0, 6).join(' · ')}
        </h3>
        <p className="text-xs text-[#45423C] leading-relaxed">
          Tires, tubes, hydraulic brakes, controllers, battery-pack swaps, and on-site mobility scooter testing.
        </p>
      </div>
      <a
        href="/book"
        onClick={(e) => navigateSafe(e, '/book')}
        className="font-mono text-xs font-semibold text-[#111110] hover:text-[#FF521B] inline-flex items-center justify-between pt-2 border-t border-[#111110]/12 transition-colors"
      >
        <span>Schedule On-Site Visit</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </article>
  );

  return (
    <div
      data-testid="reframe-spatial-home"
      className="relative bg-canvas text-ink"
    >
      {/* Spatial Camera & View Mode Toolbar (sits cleanly inside workspace below header) */}
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 pt-3 pb-2 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="Fly to spatial studio neighborhood"
          className="flex flex-wrap items-center gap-1.5"
        >
          {viewMode === 'spatial' ? (
            SPATIAL_WAYPOINTS.map((wp) => {
              const isCurrent = activeWaypoint === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => flyTo(wp.x, wp.y, wp.id)}
                  className={`min-h-[34px] px-3 py-1.5 rounded-[8px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#ECE9E2] text-[#111110] font-semibold'
                      : 'bg-[#161615] text-[#A5A097] hover:text-[#EBE8E1] border border-[rgba(235,232,225,0.1)]'
                  }`}
                >
                  {wp.label}
                </button>
              );
            })
          ) : (
            <span className="font-mono text-[11px] text-ink-muted tracking-[0.08em]">
              REFRAME EDITORIAL STUDIO · SEATTLE, WA
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label="Canvas layout mode"
          className="inline-flex items-center p-1 rounded-[9px] bg-[#161615] border border-[rgba(235,232,225,0.1)]"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'spatial'}
            onClick={() => setViewMode('spatial')}
            className={`min-h-[30px] px-2.5 py-1 rounded-[6px] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              viewMode === 'spatial'
                ? 'bg-[#262624] text-[#EBE8E1]'
                : 'text-[#8E8A82] hover:text-[#EBE8E1]'
            }`}
          >
            <Move className="w-3.5 h-3.5" aria-hidden="true" />
            Spatial Canvas
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={`min-h-[30px] px-2.5 py-1 rounded-[6px] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#262624] text-[#EBE8E1]'
                : 'text-[#8E8A82] hover:text-[#EBE8E1]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            Editorial Grid
          </button>
        </div>
      </div>

      {/* MODE A: Interactive 2D Draggable & Fly-To Spatial Tile Stage */}
      {viewMode === 'spatial' ? (
        <div
          data-testid="reframe-spatial-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointerGesture}
          onPointerCancel={finishPointerGesture}
          onClickCapture={handleCaptureClick}
          onWheel={handleWheel}
          className={`relative w-full h-[calc(100vh-178px)] min-h-[580px] max-h-[840px] overflow-hidden select-none touch-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Subtle architectural vignette framing the infinite dark stage */}
          <div
            className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_90px_rgba(15,15,14,0.72)]"
            aria-hidden="true"
          />

          {/* 2D Translated Spatial World Origin (center of viewport) */}
          <div
            className="absolute left-1/2 top-1/2 w-0 h-0 will-change-transform"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
            }}
          >
            {/* Center (0, -8): Warm Bone Hero Statement Tile (620 x 396) */}
            <div
              className="absolute"
              style={{ width: 620, height: 396, left: -310, top: -206 }}
            >
              {heroStatementTile}
            </div>

            {/* East (+330, -270): Editorial About Tile (374 x 252) */}
            <div
              className="absolute"
              style={{ width: 374, height: 252, left: 330, top: -270 }}
            >
              {editorialAboutTile}
            </div>

            {/* Southeast (+330, 0): Signal Vermilion Feature Tile (294 x 262) */}
            <div
              className="absolute"
              style={{ width: 294, height: 262, left: 330, top: 0 }}
            >
              {vermilionCapabilitiesTile}
            </div>

            {/* Far-East (+644, 0): Large Italic Serif Principle Tile (320 x 262) */}
            <div
              className="absolute"
              style={{ width: 320, height: 262, left: 644, top: 0 }}
            >
              {serifPrincipleTile}
            </div>

            {/* West (-704, -270): 02 Silver Tune-Up Showcase Tile (374 x 296) */}
            <div
              className="absolute"
              style={{ width: 374, height: 296, left: -704, top: -270 }}
            >
              {renderShowcaseTile(
                svcSilver,
                heroSrc,
                settings.heroImageAlt,
                svcSilver?.index ?? '02',
                'h-full',
              )}
            </div>

            {/* Southwest (-704, +44): 01 Basic Inspection Showcase Tile (374 x 292) */}
            <div
              className="absolute"
              style={{ width: 374, height: 292, left: -704, top: 44 }}
            >
              {renderShowcaseTile(
                svcInspection,
                HERO_PRESET_ASSET_MAP['preset:brake'],
                'Electric scooter disc brake rotor and caliper inspection',
                svcInspection?.index ?? '01',
                'h-full',
              )}
            </div>

            {/* Northwest (-310, -522): 03 Gold Commuter Service Tile (300 x 296) */}
            <div
              className="absolute"
              style={{ width: 300, height: 296, left: -310, top: -522 }}
            >
              {renderShowcaseTile(
                svcGold,
                BLOG_COVER_PRESET_SRC['preset:overhaul'],
                'Full commuter electric scooter overhaul and torque check',
                svcGold?.index ?? '03',
                'h-full',
              )}
            </div>

            {/* North (+10, -522): 05 Electrical Diagnosis Tile (300 x 296) */}
            <div
              className="absolute"
              style={{ width: 300, height: 296, left: 10, top: -522 }}
            >
              {renderShowcaseTile(
                svcElectrical,
                BLOG_COVER_PRESET_SRC['preset:electrical'],
                'Controller, battery voltage, and error code diagnostics',
                svcElectrical?.index ?? '05',
                'h-full',
              )}
            </div>

            {/* South (-310, +210): Error Codes & P-Settings Diagnostics Tile (410 x 244) */}
            <div
              className="absolute"
              style={{ width: 410, height: 244, left: -310, top: 210 }}
            >
              {diagnosticsTile}
            </div>

            {/* South-Southeast (+120, +278): Workshop Journal & Reviews Tile (400 x 244) */}
            <div
              className="absolute"
              style={{ width: 400, height: 244, left: 120, top: 278 }}
            >
              {journalReviewsTile}
            </div>

            {/* Far-West (-1088, -116): Supported Brands & Mobility Makes Bone Card (364 x 276) */}
            <div
              className="absolute"
              style={{ width: 364, height: 276, left: -1088, top: -116 }}
            >
              {supportedBrandsTile}
            </div>
          </div>
        </div>
      ) : (
        /* MODE B: Structured Asymmetric ReframeHK Editorial Bento Grid (Mobile & 1-Click Desktop Grid) */
        <div
          data-testid="reframe-editorial-grid"
          className="max-w-[1380px] mx-auto px-3 sm:px-6 py-4 space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 min-h-[360px]">{heroStatementTile}</div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
              {editorialAboutTile}
              {vermilionCapabilitiesTile}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {renderShowcaseTile(
              svcInspection,
              HERO_PRESET_ASSET_MAP['preset:brake'],
              'Electric scooter disc brake rotor and caliper inspection',
              svcInspection?.index ?? '01',
            )}
            {renderShowcaseTile(
              svcSilver,
              heroSrc,
              settings.heroImageAlt,
              svcSilver?.index ?? '02',
            )}
            {renderShowcaseTile(
              svcGold,
              BLOG_COVER_PRESET_SRC['preset:overhaul'],
              'Full commuter electric scooter overhaul and torque check',
              svcGold?.index ?? '03',
            )}
            {renderShowcaseTile(
              svcElectrical,
              BLOG_COVER_PRESET_SRC['preset:electrical'],
              'Controller, battery voltage, and error code diagnostics',
              svcElectrical?.index ?? '05',
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            {serifPrincipleTile}
            {diagnosticsTile}
            {latestPost ? (
              <article className="rounded-[12px] bg-[#161615] border border-[rgba(235,232,225,0.09)] overflow-hidden flex flex-col justify-between">
                <div className="h-36 overflow-hidden bg-[#10100F]">
                  <SafeImage
                    src={
                      resolveBlogCoverImage(
                        latestPost.coverImageUrl,
                        latestPost.coverImageAlt,
                        latestPost.title,
                      ).src
                    }
                    alt={latestPost.title}
                    fallbackTitle={latestPost.title}
                    className="w-full h-full object-cover opacity-85"
                  />
                </div>
                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.08em] text-[#8E8A82]">
                      WORKSHOP JOURNAL · {formatBlogDate(latestPost.publishedAt)}
                    </div>
                    <h3 className="text-sm font-semibold text-[#EBE8E1] mt-1 line-clamp-2">
                      {latestPost.title}
                    </h3>
                  </div>
                  <a
                    href={`/blog/${latestPost.slug}` as AppRoute}
                    onClick={(e) => navigateSafe(e, `/blog/${latestPost.slug}` as AppRoute)}
                    className="font-mono text-xs text-[#FF521B] hover:underline inline-flex items-center gap-1 pt-1"
                  >
                    <span>Read Field Note</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ) : (
              journalReviewsTile
            )}
          </div>
        </div>
      )}

      {/* ReframeHK Spatial Studio Bottom Coordinate & Preset Bar */}
      <div className="border-t border-[rgba(235,232,225,0.08)] bg-[#0F0F0E]/95 backdrop-blur-md px-3 sm:px-6 py-2.5">
        <div className="max-w-[1380px] mx-auto sm:pr-56 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[#8E8A82] tabular-nums">
          <div className="flex flex-wrap items-center gap-3">
            {viewMode === 'spatial' ? (
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#FF521B]" aria-hidden="true" />
                <span>Drag · arrows · tap open</span>
                {(Math.abs(pan.x) > 8 || Math.abs(pan.y) > 8) && (
                  <button
                    type="button"
                    onClick={() => flyTo(0, 0, 'origin')}
                    className="ml-1 text-[#EBE8E1] hover:text-[#FF521B] underline cursor-pointer"
                  >
                    Reset (0,0)
                  </button>
                )}
              </span>
            ) : (
              <span>Editorial Grid · Switch to Spatial Canvas above to pan &amp; fly</span>
            )}

            {onSelectPresetPreview && availablePresets.length > 1 && (
              <div
                role="group"
                aria-label="Switch saved theme and layout preset"
                className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-[7px] bg-[#161615] border border-[rgba(235,232,225,0.1)]"
              >
                {availablePresets.slice(0, 36).map((preset, idx) => {
                  const isCurrent = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={isCurrent}
                      onClick={() => onSelectPresetPreview(preset)}
                      className={`px-2 py-1 rounded-[5px] text-[10px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#ECE9E2] text-[#111110] font-semibold'
                          : 'text-[#8E8A82] hover:text-[#EBE8E1]'
                      }`}
                    >
                      {formatDesignPresetShortLabel(preset, idx)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-[#C6C1B7] whitespace-nowrap">
            <span>SEA {seattleClock}</span>
            {viewMode === 'spatial' && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  X {formatCoord(pan.x)} Y {formatCoord(pan.y)}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Optional Admin Home Section Embeds */}
      {homeSnippets.length > 0 && (
        <section
          aria-label="Featured Home Widgets"
          className="max-w-[1380px] mx-auto px-3 sm:px-6 py-6 space-y-4"
        >
          {homeSnippets.map((snippet) => (
            <div
              key={snippet.id}
              className="rounded-[12px] bg-[#161615] border border-[rgba(235,232,225,0.09)] p-5"
            >
              <CodeSnippetMount
                snippet={snippet}
                surface={snippetSurface}
              />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
