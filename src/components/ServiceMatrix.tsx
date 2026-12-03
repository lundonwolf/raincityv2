import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type {
  ScooterService,
  ServiceCategory,
  SiteSettings,
} from '../data/scooterData';
import {
  filterServicesByCategory,
  formatCurrency,
  formatDuration,
  formatServicePrice,
  type RepairEstimate,
} from '../utils/repairCalculator';
import { getServiceIconAlt, resolveServiceIconKey } from '../utils/serviceIcons';
import { SERVICE_ICON_SRC } from '../utils/serviceIconAssets';
import {
  getServicePhotoMeta,
  resolveServicePhotoKey,
} from '../utils/serviceImages';
import { SERVICE_PHOTO_SRC } from '../utils/serviceImageAssets';
import {
  filterServicesByQuery,
  getAdjacentServiceId,
  getStepDirection,
} from '../utils/serviceNavigation';
import { SafeImage } from './SafeImage';

interface ServiceMatrixProps {
  services: ScooterService[];
  settings: SiteSettings;
  selectedServiceIds: string[];
  activeCategory?: ServiceCategory;
  initialFocusedServiceId?: string;
  onSelectCategory?: (category: ServiceCategory) => void;
  estimate: RepairEstimate;
  onToggleService: (serviceId: string) => void;
  onProceedToBook: () => void;
}

type OsWindowTab = 'services' | 'labor-rates' | 'estimate-policy';

const CATEGORY_TABS: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'mobility', label: 'Mobility' },
];

const WINDOW_TABS: { id: OsWindowTab; label: string }[] = [
  { id: 'services', label: 'Services' },
  { id: 'labor-rates', label: 'Labor Rates' },
  { id: 'estimate-policy', label: 'Policy' },
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 34, mass: 0.7 };

export function ServiceMatrix({
  services,
  settings,
  selectedServiceIds,
  activeCategory: controlledCategory,
  initialFocusedServiceId,
  onSelectCategory,
  estimate,
  onToggleService,
  onProceedToBook,
}: ServiceMatrixProps) {
  const [localCategory, setLocalCategory] = useState<ServiceCategory>('all');
  const activeCategory = controlledCategory ?? localCategory;

  const setCategory = (next: ServiceCategory) => {
    if (onSelectCategory) {
      onSelectCategory(next);
    } else {
      setLocalCategory(next);
    }
  };

  const [activeWindowTab, setActiveWindowTab] = useState<OsWindowTab>('services');
  const [searchQuery, setSearchQuery] = useState('');
  const [slideDirection, setSlideDirection] = useState<-1 | 1>(1);
  const shouldReduceMotion = useReducedMotion();

  const categoryServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
  );

  const visibleServices = useMemo(
    () => filterServicesByQuery(categoryServices, searchQuery),
    [categoryServices, searchQuery],
  );

  const [focusedServiceId, setFocusedServiceId] = useState<string>(() => {
    const list = filterServicesByCategory(services, activeCategory);
    if (initialFocusedServiceId && list.some((s) => s.id === initialFocusedServiceId)) {
      return initialFocusedServiceId;
    }
    return list[0]?.id ?? '';
  });

  useEffect(() => {
    if (
      initialFocusedServiceId &&
      visibleServices.some((s) => s.id === initialFocusedServiceId)
    ) {
      setActiveWindowTab('services');
      setFocusedServiceId(initialFocusedServiceId);
    }
  }, [initialFocusedServiceId]);

  useEffect(() => {
    if (visibleServices.length === 0) return;
    if (!visibleServices.some((s) => s.id === focusedServiceId)) {
      setFocusedServiceId(visibleServices[0].id);
    }
  }, [visibleServices, focusedServiceId]);

  const focusedIndex = useMemo(
    () => Math.max(0, visibleServices.findIndex((s) => s.id === focusedServiceId)),
    [visibleServices, focusedServiceId],
  );

  const focusedService = visibleServices[focusedIndex] ?? visibleServices[0] ?? null;

  const basicInspectionPrice =
    services.find((s) => s.id === 'basic-inspection')?.price ?? 30;

  const selectService = (nextId: string, explicitDirection?: -1 | 1) => {
    if (nextId === focusedServiceId) return;
    const dir =
      explicitDirection ?? getStepDirection(visibleServices, focusedServiceId, nextId);
    setSlideDirection(dir);
    setFocusedServiceId(nextId);
  };

  const handleStep = (direction: -1 | 1) => {
    if (!focusedService || visibleServices.length < 2) return;
    const nextId = getAdjacentServiceId(visibleServices, focusedService.id, direction);
    if (nextId) {
      selectService(nextId, direction);
    }
  };

  const handleSelectCategory = (category: ServiceCategory) => {
    setCategory(category);
    setActiveWindowTab('services');
    setSearchQuery('');
    setSlideDirection(1);
    const nextList = filterServicesByCategory(services, category);
    if (nextList.length > 0 && !nextList.some((s) => s.id === focusedServiceId)) {
      setFocusedServiceId(nextList[0].id);
    }
  };

  const handleDirectoryKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (visibleServices.length < 2) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      handleStep(1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      handleStep(-1);
    }
  };

  const focusedPhotoKey = focusedService ? resolveServicePhotoKey(focusedService) : null;
  const focusedPhotoMeta = focusedPhotoKey ? getServicePhotoMeta(focusedPhotoKey) : null;
  const focusedIsSelected = focusedService
    ? selectedServiceIds.includes(focusedService.id)
    : false;

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="py-10 sm:py-14"
    >
      <div className="max-w-[1160px] mx-auto px-4 sm:px-8 space-y-6">
        {/* Clean Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1.5">
            <h1
              id="services-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#EEF4FF] [text-wrap:balance]"
            >
              {settings.pricingHeadline}
            </h1>
            <p className="text-sm text-[#94A3B8] max-w-[60ch]">
              {settings.pricingIntro}
            </p>
          </div>
          <p className="font-mono text-xs text-[#94A3B8] tabular-nums sm:whitespace-nowrap">
            ${basicInspectionPrice} inspection · ${settings.hourlyRate}/hr labor · $0 travel ·{' '}
            {settings.warrantyDays}-day warranty
          </p>
        </div>

        {/* Matte-Black Scooter Cockpit Bezel Framing One Clean Animated VA-LCD OS Window */}
        <div
          data-testid="service-os-chassis"
          className="scooter-bezel scooter-bezel-crimson rounded-[24px] p-2.5 sm:p-3.5"
        >
          <div
            data-testid="services-os-window"
            className="lcd-screen rounded-[16px] overflow-hidden text-[#EEF4FF]"
          >
            {/* Cockpit OS Window Chrome Bar */}
            <div className="px-4 sm:px-5 py-3 bg-[#0A0E17] border-b border-[#E2EEFF]/12 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-accent" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                </div>
                <span className="font-mono text-xs text-[#CBD5E1] truncate">
                  {activeWindowTab === 'services'
                    ? focusedService?.title ?? 'Services'
                    : activeWindowTab === 'labor-rates'
                      ? 'Hourly Labor Rates'
                      : 'Estimate Policy'}
                </span>
              </div>

              {/* Animated Segmented Window View Tabs */}
              <div
                role="tablist"
                aria-label="Service window views"
                className="flex items-center gap-1 overflow-x-auto max-w-full"
              >
                {WINDOW_TABS.map((tab) => {
                  const isActive = activeWindowTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveWindowTab(tab.id)}
                      className={`relative min-h-[32px] px-3 py-1 rounded-[8px] font-mono text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        isActive ? 'text-white' : 'text-[#94A3B8] hover:text-[#EEF4FF]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={shouldReduceMotion ? undefined : 'os-window-view-pill'}
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-[8px] bg-accent"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Animated OS Window Content Area */}
            <AnimatePresence mode="wait" initial={false}>
              {activeWindowTab === 'services' && (
                <motion.div
                  key="window-services"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                >
                  {/* Category Filter Strip with Animated Sliding Underline */}
                  <div className="px-4 sm:px-5 border-b border-[#E2EEFF]/12 bg-[#080B13] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div
                      role="tablist"
                      aria-label="Filter repair services by category"
                      className="flex items-center gap-3.5 sm:gap-5 overflow-x-auto max-w-full"
                    >
                      {CATEGORY_TABS.map((tab) => {
                        const isActive = activeCategory === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => handleSelectCategory(tab.id)}
                            className={`relative py-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                              isActive
                                ? 'text-white'
                                : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                            }`}
                          >
                            {tab.label}
                            {isActive && (
                              <motion.span
                                layoutId={
                                  shouldReduceMotion ? undefined : 'os-category-underline'
                                }
                                transition={SPRING_SNAPPY}
                                className="absolute left-0 right-0 bottom-0 h-[2px] bg-accent"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Quick Search Input */}
                    <div className="relative pb-2.5 sm:pb-0 sm:w-[210px] shrink-0">
                      <Search
                        className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-[11px] sm:top-1/2 sm:-translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search services..."
                        aria-label="Search repair services"
                        data-testid="services-search-input"
                        className="w-full h-[32px] pl-8 pr-7 rounded-[8px] bg-[#0E1320] border border-[#E2EEFF]/15 text-xs text-[#EEF4FF] placeholder:text-[#64748B] focus:outline-none focus:border-accent transition-colors"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear service search"
                          className="absolute right-2 top-[9px] sm:top-1/2 sm:-translate-y-1/2 text-[#94A3B8] hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mobile Horizontal Quick-Jump Strip */}
                  {visibleServices.length > 0 && (
                    <div
                      aria-label="Quick switch services"
                      className="lg:hidden px-3 py-2.5 bg-[#060910] border-b border-[#E2EEFF]/10 flex items-center gap-2 overflow-x-auto"
                    >
                      {visibleServices.map((service) => {
                        const isFocused = focusedService?.id === service.id;
                        const isSelected = selectedServiceIds.includes(service.id);
                        return (
                          <button
                            key={service.id}
                            type="button"
                            onClick={() => selectService(service.id)}
                            aria-pressed={isFocused}
                            className={`px-3 py-1.5 rounded-[8px] text-xs font-medium whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                              isFocused
                                ? 'bg-accent text-white font-semibold'
                                : 'bg-[#121826] text-[#CBD5E1] hover:bg-[#1A2236]'
                            }`}
                          >
                            <span>{service.shortLabel}</span>
                            {isSelected && (
                              <Check
                                className={`w-3 h-3 ${
                                  isFocused ? 'text-white' : 'text-[#4ADE80]'
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Split Pane: Left Service Directory (Desktop) + Animated Right Inspector */}
                  <div className="flex flex-col lg:flex-row min-h-[440px]">
                    {/* Left Directory Sidebar (Desktop) */}
                    <div className="hidden lg:block w-[320px] xl:w-[340px] shrink-0 border-r border-[#E2EEFF]/12 bg-[#060911]">
                      {visibleServices.length === 0 ? (
                        <div className="p-6 text-center space-y-2">
                          <p className="text-sm text-[#CBD5E1]">No matching services found.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              handleSelectCategory('all');
                            }}
                            className="text-xs font-semibold text-accent-soft hover:underline cursor-pointer"
                          >
                            Reset filters
                          </button>
                        </div>
                      ) : (
                        <div
                          role="listbox"
                          tabIndex={0}
                          aria-label="Repair services directory"
                          data-testid="services-window-directory"
                          onKeyDown={handleDirectoryKeyDown}
                          className="divide-y divide-[#E2EEFF]/8 max-h-[520px] overflow-y-auto focus:outline-none"
                        >
                          {visibleServices.map((service, index) => {
                            const isFocused = focusedService?.id === service.id;
                            const isSelected = selectedServiceIds.includes(service.id);
                            const iconKey = resolveServiceIconKey(service);

                            return (
                              <motion.button
                                key={service.id}
                                type="button"
                                role="option"
                                aria-selected={isFocused}
                                data-testid={`window-service-item-${service.id}`}
                                onClick={() => selectService(service.id)}
                                whileHover={shouldReduceMotion ? undefined : { x: 2 }}
                                transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                                className="relative w-full px-4 py-3 text-left flex items-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                              >
                                {isFocused && (
                                  <motion.span
                                    layoutId={
                                      shouldReduceMotion
                                        ? undefined
                                        : 'os-service-active-bg'
                                    }
                                    transition={SPRING_SNAPPY}
                                    className="absolute inset-0 bg-[#121A2B] border-r-2 border-accent"
                                  />
                                )}

                                <div className="relative z-10 w-8 h-8 rounded-[8px] overflow-hidden border border-[#E2EEFF]/15 bg-[#05080F] shrink-0">
                                  <SafeImage
                                    src={SERVICE_ICON_SRC[iconKey]}
                                    alt={getServiceIconAlt(iconKey)}
                                    fallbackTitle={service.shortLabel}
                                    loading={index < 5 ? 'eager' : 'lazy'}
                                    className="w-full h-full object-cover"
                                  />
                                </div>

                                <div className="relative z-10 min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className={`text-sm truncate ${
                                        isFocused
                                          ? 'font-semibold text-white'
                                          : 'font-medium text-[#CBD5E1]'
                                      }`}
                                    >
                                      {service.title}
                                    </span>
                                    {isSelected && (
                                      <Check
                                        className="w-3.5 h-3.5 text-[#4ADE80] shrink-0"
                                        aria-label="Selected"
                                      />
                                    )}
                                  </div>
                                  <div className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                                    {formatServicePrice(service)} ·{' '}
                                    {formatDuration(service.durationMinutes)}
                                  </div>
                                </div>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Right Animated VA-LCD Inspector Pane */}
                    <div
                      data-testid="services-window-inspector"
                      className="flex-1 min-w-0 p-5 sm:p-7 bg-[#05080F]/75 flex flex-col justify-between gap-6 overflow-hidden"
                    >
                      {focusedService && focusedPhotoKey && focusedPhotoMeta ? (
                        <>
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={focusedService.id}
                              initial={
                                shouldReduceMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, x: slideDirection * 22 }
                              }
                              animate={{ opacity: 1, x: 0 }}
                              exit={
                                shouldReduceMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, x: slideDirection * -22 }
                              }
                              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                              className="space-y-6"
                            >
                              {/* Title & Framed VA-LCD Price Readout */}
                              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2EEFF]/12 pb-4">
                                <div className="min-w-0">
                                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                                    {focusedService.title}
                                  </h2>
                                  <p className="font-mono text-[11px] text-[#94A3B8] mt-1 tabular-nums">
                                    {focusedService.categoryLabel} · Est.{' '}
                                    {formatDuration(focusedService.durationMinutes)} ·{' '}
                                    {focusedService.mode === 'mobile'
                                      ? 'On-site mobile'
                                      : 'Mobile / pickup'}
                                  </p>
                                </div>
                                <div className="lcd-frame rounded-[10px] px-3.5 py-2 shrink-0 text-right">
                                  <span className="font-mono text-[10px] tracking-wider text-[#94A3B8] block">
                                    LABOR RATE
                                  </span>
                                  <span className="font-dot text-2xl sm:text-3xl font-extrabold lcd-glow tabular-nums leading-none">
                                    {formatServicePrice(focusedService)}
                                  </span>
                                </div>
                              </div>

                              {/* Photo + Description & Staggered Checklist */}
                              <div className="flex flex-col md:flex-row gap-6 items-start">
                                <motion.div
                                  initial={
                                    shouldReduceMotion
                                      ? { opacity: 1 }
                                      : { opacity: 0.85, scale: 0.97 }
                                  }
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
                                  className="w-full md:w-[270px] xl:w-[300px] shrink-0 rounded-[12px] overflow-hidden border border-[#E2EEFF]/15 bg-[#04060A] aspect-[4/3]"
                                >
                                  <SafeImage
                                    src={SERVICE_PHOTO_SRC[focusedPhotoKey]}
                                    alt={focusedPhotoMeta.alt}
                                    fallbackTitle={focusedPhotoMeta.fallbackTitle}
                                    loading="eager"
                                    className="w-full h-full object-cover object-center"
                                  />
                                </motion.div>

                                <div className="flex-1 min-w-0 space-y-4">
                                  <p className="text-sm sm:text-[15px] text-[#CBD5E1] leading-relaxed">
                                    {focusedService.summary}
                                  </p>

                                  <ul className="list-disc pl-5 space-y-2 text-sm text-[#E2E8F0] marker:text-accent leading-relaxed">
                                    {focusedService.includes.map((point, idx) => (
                                      <motion.li
                                        key={point}
                                        initial={
                                          shouldReduceMotion
                                            ? { opacity: 1 }
                                            : { opacity: 0, y: 5 }
                                        }
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                          duration: 0.18,
                                          delay: shouldReduceMotion ? 0 : idx * 0.045,
                                          ease: EASE_OUT_EXPO,
                                        }}
                                      >
                                        {point}
                                      </motion.li>
                                    ))}
                                  </ul>

                                  <div className="pt-2">
                                    <motion.button
                                      type="button"
                                      onClick={() => onToggleService(focusedService.id)}
                                      aria-pressed={focusedIsSelected}
                                      whileHover={
                                        shouldReduceMotion ? undefined : { scale: 1.015 }
                                      }
                                      whileTap={
                                        shouldReduceMotion ? undefined : { scale: 0.97 }
                                      }
                                      transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                                      className={`min-h-[42px] px-4 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                                        focusedIsSelected
                                          ? 'bg-[#17231C] border border-[#22C55E]/45 text-[#86EFAC] hover:bg-[#1D2D24]'
                                          : 'bg-accent text-white hover:bg-accent-hover shadow-[0_0_16px_rgba(var(--cockpit-accent-rgb),0.28)]'
                                      }`}
                                    >
                                      {focusedIsSelected ? (
                                        <>
                                          <Check
                                            className="w-3.5 h-3.5"
                                            aria-hidden="true"
                                          />
                                          Added to Estimate
                                        </>
                                      ) : (
                                        <>
                                          <Plus
                                            className="w-3.5 h-3.5"
                                            aria-hidden="true"
                                          />
                                          Add to Estimate
                                        </>
                                      )}
                                    </motion.button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          </AnimatePresence>

                          {/* Effortless Prev / Next Service Stepper */}
                          {visibleServices.length > 1 && (
                            <div className="pt-4 border-t border-[#E2EEFF]/12 flex items-center justify-between gap-3">
                              <motion.button
                                type="button"
                                data-testid="service-prev-btn"
                                onClick={() => handleStep(-1)}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                className="hw-key min-h-[36px] px-3 py-1.5 rounded-[8px] text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                                Prev
                              </motion.button>

                              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                                {focusedIndex + 1} / {visibleServices.length}
                              </span>

                              <motion.button
                                type="button"
                                data-testid="service-next-btn"
                                onClick={() => handleStep(1)}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                className="hw-key min-h-[36px] px-3 py-1.5 rounded-[8px] text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                              >
                                Next
                                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </motion.button>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-10">
                          <p className="text-sm text-[#94A3B8]">
                            No services match “{searchQuery}”.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              handleSelectCategory('all');
                            }}
                            className="text-xs font-semibold text-accent-soft hover:underline cursor-pointer"
                          >
                            Show all services
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Combined Hourly Labor Rates Tab */}
              {activeWindowTab === 'labor-rates' && (
                <motion.div
                  key="window-labor-rates"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="p-5 sm:p-6 bg-[#05080F]/75 space-y-6 min-h-[420px]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E2EEFF]/12 pb-3">
                    <h2 className="text-xl font-semibold text-white">
                      Hourly Repair Labor Menu
                    </h2>
                    <span className="font-dot text-2xl font-bold lcd-glow tabular-nums">
                      ${settings.hourlyRate}/hr
                    </span>
                  </div>

                  <div className="flex flex-col md:flex-row gap-8">
                    <div className="flex-1 min-w-0 space-y-2.5">
                      <h3 className="font-mono text-xs text-[#94A3B8]">
                        Stand-Up E-Scooters
                      </h3>
                      <ul className="divide-y divide-[#E2EEFF]/10 text-sm">
                        {settings.standupHourlyItems.map((item) => (
                          <li key={item} className="py-2.5 text-[#E2E8F0]">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <h3 className="font-mono text-xs text-[#94A3B8]">
                        Mobility Scooters
                      </h3>
                      <ul className="divide-y divide-[#E2EEFF]/10 text-sm">
                        {settings.mobilityHourlyItems.map((item) => (
                          <li key={item} className="py-2.5 text-[#E2E8F0]">
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Estimate Policy Tab */}
              {activeWindowTab === 'estimate-policy' && (
                <motion.div
                  key="window-estimate-policy"
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="p-5 sm:p-6 bg-[#05080F]/75 space-y-4 min-h-[420px]"
                >
                  <h2 className="text-xl font-semibold text-white border-b border-[#E2EEFF]/12 pb-3">
                    How Repair Estimates &amp; Approval Work
                  </h2>
                  <ul className="list-disc pl-5 space-y-2.5 text-sm text-[#E2E8F0] marker:text-accent leading-relaxed max-w-[68ch]">
                    {settings.estimateRules.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Integrated OS Window Footer Bar */}
            <div
              data-testid="repair-manifest-bar"
              className="px-4 sm:px-5 py-3.5 bg-[#0A0E17] border-t border-[#E2EEFF]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
                {estimate.selectedServices.length === 0 ? (
                  <span className="text-xs text-[#94A3B8]">
                    No services selected yet · $0 travel fee
                  </span>
                ) : (
                  <>
                    <motion.span
                      key={estimate.estimatedLaborLabel}
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                      className="font-mono text-sm font-semibold lcd-glow tabular-nums"
                    >
                      {estimate.estimatedLaborLabel}
                    </motion.span>
                    <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                      {estimate.selectedServices.length}{' '}
                      {estimate.selectedServices.length === 1 ? 'service' : 'services'} ·{' '}
                      {formatDuration(estimate.estimatedMinutes)} · $0 travel
                      {estimate.diagnosticCredit > 0
                        ? ` · -${formatCurrency(estimate.diagnosticCredit)} diag credit`
                        : ''}
                    </span>
                  </>
                )}
              </div>

              <motion.button
                type="button"
                onClick={onProceedToBook}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                className="min-h-[38px] px-4 py-2 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-[0_0_16px_rgba(var(--cockpit-accent-rgb),0.28)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Continue to Booking
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </motion.button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
