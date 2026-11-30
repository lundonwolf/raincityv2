import { useMemo, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Plus } from 'lucide-react';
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
import {
  areAllVisibleServicesExpanded,
  reconcileExpandedServiceIds,
  toggleExpandAllVisibleServices,
  toggleServiceAccordionRow,
} from '../utils/serviceAccordion';
import {
  CORE_SERVICE_SPECIALTIES,
  getServiceIconAlt,
  resolveServiceIconKey,
} from '../utils/serviceIcons';
import { SERVICE_ICON_SRC } from '../utils/serviceIconAssets';
import {
  getServicePhotoMeta,
  resolveServicePhotoKey,
} from '../utils/serviceImages';
import { SERVICE_PHOTO_SRC } from '../utils/serviceImageAssets';
import { SafeImage } from './SafeImage';

interface ServiceMatrixProps {
  services: ScooterService[];
  settings: SiteSettings;
  selectedServiceIds: string[];
  estimate: RepairEstimate;
  onToggleService: (serviceId: string) => void;
  onProceedToBook: () => void;
}

const CATEGORY_TABS: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'packages', label: 'Packages' },
  { id: 'standup', label: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical' },
  { id: 'mobility', label: 'Mobility' },
];

type ReferenceAccordionId = 'standup-labor' | 'mobility-labor' | 'estimate-rules';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ServiceMatrix({
  services,
  settings,
  selectedServiceIds,
  estimate,
  onToggleService,
  onProceedToBook,
}: ServiceMatrixProps) {
  const [activeCategory, setActiveCategory] = useState<ServiceCategory>('all');
  const shouldReduceMotion = useReducedMotion();

  const visibleServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
  );
  const visibleIds = useMemo(
    () => visibleServices.map((service) => service.id),
    [visibleServices],
  );

  const [expandedIds, setExpandedIds] = useState<string[]>(() => {
    const initial = filterServicesByCategory(services, 'all');
    return initial[0] ? [initial[0].id] : [];
  });
  const [openReferenceId, setOpenReferenceId] = useState<ReferenceAccordionId | null>(null);

  const categoryCounts = useMemo(() => {
    const counts: Record<ServiceCategory, number> = {
      all: 0,
      packages: 0,
      standup: 0,
      electrical: 0,
      mobility: 0,
    };
    for (const tab of CATEGORY_TABS) {
      counts[tab.id] = filterServicesByCategory(services, tab.id).length;
    }
    return counts;
  }, [services]);

  const basicInspectionPrice =
    services.find((s) => s.id === 'basic-inspection')?.price ?? 30;
  const electricalDiagnosisPrice =
    services.find((s) => s.id === 'electrical-diagnosis')?.price ?? 45;

  const allExpanded = areAllVisibleServicesExpanded(expandedIds, visibleIds);

  const handleSelectCategory = (category: ServiceCategory) => {
    setActiveCategory(category);
    const nextIds = filterServicesByCategory(services, category).map((s) => s.id);
    setExpandedIds((prev) => reconcileExpandedServiceIds(prev, nextIds));
  };

  const handleToggleRow = (serviceId: string) => {
    setExpandedIds((prev) => toggleServiceAccordionRow(prev, serviceId));
  };

  const handleToggleExpandAll = () => {
    setExpandedIds((prev) => toggleExpandAllVisibleServices(prev, visibleIds));
  };

  const handleJumpToSpecialty = (targetServiceId: string, fallbackCategory: ServiceCategory) => {
    const targetService = services.find((s) => s.id === targetServiceId && s.active);
    if (targetService) {
      if (!visibleIds.includes(targetService.id)) {
        setActiveCategory('all');
      }
      setExpandedIds([targetService.id]);
      requestAnimationFrame(() => {
        const el = document.getElementById(`service-row-${targetService.id}`);
        el?.scrollIntoView({
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      });
    } else {
      handleSelectCategory(fallbackCategory);
    }
  };

  const toggleReferenceSection = (id: ReferenceAccordionId) => {
    setOpenReferenceId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="py-12 sm:py-16"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-8">
        {/* Header + Single-Row Category Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <p className="font-mono text-xs tracking-wider text-[#A1A1AA]">
              {settings.pricingEyebrow}
            </p>
            <h1
              id="services-heading"
              className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#F4F4F0] [text-wrap:balance]"
            >
              {settings.pricingHeadline}
            </h1>
            <p className="text-base text-[#A1A1AA] leading-relaxed">
              {settings.pricingIntro}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter repair services by category"
            className="flex items-center gap-1 p-1.5 rounded-[14px] bg-[#141418] border border-white/10 self-start lg:self-end shrink-0 overflow-x-auto max-w-full"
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
                  className={`relative min-h-[38px] px-3 sm:px-3.5 py-1.5 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8452C] ${
                    isActive
                      ? 'text-[#121214]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="service-category-active-bg"
                      aria-hidden="true"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 460, damping: 34 }
                      }
                      className="absolute inset-0 rounded-[10px] bg-[#F4F4F0]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isActive ? 'text-[#52525B]' : 'text-[#71717A]'
                      }`}
                    >
                      {categoryCounts[tab.id]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Unified Key Rates Bar (Single Hairline Strip, Zero Grid Cards) */}
        <dl
          aria-label="Baseline service rates"
          className="rounded-[18px] bg-[#131316] border border-white/10 divide-y md:divide-y-0 md:divide-x divide-white/10 flex flex-col md:flex-row"
        >
          <div className="flex-1 px-5 py-4 flex items-baseline justify-between md:flex-col md:gap-1">
            <dt className="text-xs text-[#A1A1AA]">Basic Inspection</dt>
            <dd className="flex items-baseline gap-2">
              <span className="font-dot text-2xl font-extrabold text-[#F4F4F0] tabular-nums">
                ${basicInspectionPrice}
              </span>
              <span className="text-xs text-[#A1A1AA] hidden sm:inline">
                Safety &amp; scope check
              </span>
            </dd>
          </div>
          <div className="flex-1 px-5 py-4 flex items-baseline justify-between md:flex-col md:gap-1">
            <dt className="text-xs text-[#A1A1AA]">Electrical Diagnosis</dt>
            <dd className="flex items-baseline gap-2">
              <span className="font-dot text-2xl font-extrabold text-[#F4F4F0] tabular-nums">
                ${electricalDiagnosisPrice}
              </span>
              <span className="text-xs text-[#A1A1AA] hidden sm:inline">
                Credited to repair
              </span>
            </dd>
          </div>
          <div className="flex-1 px-5 py-4 flex items-baseline justify-between md:flex-col md:gap-1">
            <dt className="text-xs text-[#A1A1AA]">General Labor</dt>
            <dd className="flex items-baseline gap-2">
              <span className="font-dot text-2xl font-extrabold text-[#F4F4F0] tabular-nums">
                ${settings.hourlyRate}/hr
              </span>
              <span className="text-xs text-[#A1A1AA] hidden sm:inline">
                Stand-up &amp; mobility
              </span>
            </dd>
          </div>
          <div className="flex-1 px-5 py-4 flex items-baseline justify-between md:flex-col md:gap-1">
            <dt className="text-xs text-[#A1A1AA]">Dispatch &amp; Travel</dt>
            <dd className="flex items-baseline gap-2">
              <span className="font-dot text-2xl font-extrabold text-[#E8452C] tabular-nums">
                $0
              </span>
              <span className="text-xs text-[#A1A1AA] hidden sm:inline">
                Mobile across Seattle
              </span>
            </dd>
          </div>
        </dl>

        {/* Core Specialties Quick-Jump Strip (Single Hairline Row) */}
        <div
          aria-label="Core repair specialties"
          className="rounded-[18px] bg-[#131316] border border-white/10 divide-y lg:divide-y-0 lg:divide-x divide-white/10 flex flex-col lg:flex-row overflow-hidden"
        >
          {CORE_SERVICE_SPECIALTIES.map((specialty) => {
            const targetService = services.find(
              (s) => s.id === specialty.targetServiceId && s.active,
            );
            const isSelected = targetService
              ? selectedServiceIds.includes(targetService.id)
              : false;
            const rateLabel = targetService
              ? formatServicePrice(targetService)
              : `$${settings.hourlyRate}/hr`;

            return (
              <button
                key={specialty.key}
                type="button"
                onClick={() =>
                  handleJumpToSpecialty(specialty.targetServiceId, specialty.targetCategory)
                }
                className="flex-1 px-4 py-3.5 text-left flex items-center gap-3 hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E8452C]"
              >
                <div className="w-10 h-10 rounded-[10px] overflow-hidden border border-white/12 bg-[#0F0F12] shrink-0">
                  <SafeImage
                    src={SERVICE_ICON_SRC[specialty.key]}
                    alt={specialty.alt}
                    fallbackTitle={specialty.title}
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F4F4F0] truncate">
                      {specialty.title}
                    </span>
                    {isSelected && (
                      <span className="font-mono text-[11px] font-semibold text-[#E8452C] shrink-0">
                        Selected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#A1A1AA] truncate">
                    <span className="font-mono text-[#D4D4D8] tabular-nums">{rateLabel}</span>
                    <span className="mx-1.5 text-white/25" aria-hidden="true">
                      ·
                    </span>
                    <span>Inspect details</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Services Accordion List (No Grid) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="text-xs font-mono text-[#A1A1AA] tabular-nums">
              {visibleServices.length}{' '}
              {visibleServices.length === 1 ? 'service' : 'services'} available
              <span className="mx-2 text-white/25" aria-hidden="true">
                ·
              </span>
              Select any row to view photos &amp; included work
            </div>

            {visibleServices.length > 0 && (
              <button
                type="button"
                onClick={handleToggleExpandAll}
                className="min-h-[36px] px-3 py-1.5 rounded-[10px] border border-white/12 hover:bg-white/[0.05] text-xs font-semibold text-[#D4D4D8] hover:text-[#F4F4F0] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8452C]"
              >
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>

          <div
            data-testid="services-accordion-list"
            className="rounded-[22px] bg-[#131316] border border-white/10 divide-y divide-white/10 overflow-hidden"
          >
            {visibleServices.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-2">
                <p className="text-sm font-medium text-[#F4F4F0]">
                  No services found in this category.
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('all')}
                  className="text-xs font-semibold text-[#E8452C] hover:underline cursor-pointer"
                >
                  Show all services
                </button>
              </div>
            ) : (
              visibleServices.map((service, index) => {
                const isSelected = selectedServiceIds.includes(service.id);
                const isOpen = expandedIds.includes(service.id);
                const iconKey = resolveServiceIconKey(service);
                const photoKey = resolveServicePhotoKey(service);
                const photoMeta = getServicePhotoMeta(photoKey);
                const triggerId = `service-trigger-${service.id}`;
                const panelId = `service-panel-${service.id}`;

                return (
                  <article
                    key={service.id}
                    id={`service-row-${service.id}`}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#17171D]' : 'bg-transparent'
                    }`}
                  >
                    {/* Accordion Row Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 px-4 sm:px-6 py-4">
                      <h2 className="flex-1 min-w-0">
                        <button
                          id={triggerId}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() => handleToggleRow(service.id)}
                          className="w-full min-h-[48px] text-left flex items-center justify-between gap-3 sm:gap-5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8452C] rounded-[10px]"
                        >
                          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-[11px] overflow-hidden border border-white/12 bg-[#0F0F12] shrink-0">
                              <SafeImage
                                src={SERVICE_ICON_SRC[iconKey]}
                                alt={getServiceIconAlt(iconKey)}
                                fallbackTitle={service.shortLabel}
                                loading={index < 4 ? 'eager' : 'lazy'}
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-mono text-[#A1A1AA] tabular-nums">
                                <span>{service.index}</span>
                                <span aria-hidden="true">·</span>
                                <span>{service.categoryLabel}</span>
                                <span className="hidden md:inline" aria-hidden="true">
                                  ·
                                </span>
                                <span className="hidden md:inline">
                                  {service.mode === 'mobile'
                                    ? 'On-Site Mobile'
                                    : 'Mobile / Pickup'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>Est. {formatDuration(service.durationMinutes)}</span>
                                {isSelected && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-[#E8452C] font-semibold">
                                      In Estimate
                                    </span>
                                  </>
                                )}
                              </div>

                              <span className="block text-base sm:text-lg font-semibold tracking-tight text-[#F4F4F0] group-hover:text-white leading-snug">
                                {service.title}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                            <span className="hidden sm:inline font-dot text-xl sm:text-2xl font-bold text-[#F4F4F0] tabular-nums whitespace-nowrap">
                              {formatServicePrice(service)}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-[#A1A1AA] transition-transform duration-200 shrink-0 ${
                                isOpen ? 'rotate-180 text-[#E8452C]' : 'group-hover:text-[#F4F4F0]'
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </h2>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-[58px] sm:pl-0 shrink-0">
                        <span className="sm:hidden font-dot text-xl font-bold text-[#F4F4F0] tabular-nums whitespace-nowrap">
                          {formatServicePrice(service)}
                        </span>
                        <motion.button
                          type="button"
                          onClick={() => onToggleService(service.id)}
                          aria-pressed={isSelected}
                          aria-label={
                            isSelected
                              ? `Remove ${service.title} from estimate`
                              : `Add ${service.title} to estimate`
                          }
                          whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                          transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
                          className={`min-h-[40px] px-3.5 sm:px-4 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8452C] ${
                            isSelected
                              ? 'bg-[#E8452C] text-white hover:bg-[#D53A22]'
                              : 'bg-[#F4F4F0] text-[#121214] hover:bg-white'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Selected</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Add</span>
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>

                    {/* Accordion Expanded Body */}
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          aria-labelledby={triggerId}
                          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                          className="px-4 sm:px-6 pb-6 pt-4 border-t border-white/8 bg-[#0E0E11]/60"
                        >
                          <div className="flex flex-col md:flex-row gap-6 items-start">
                            {/* Dedicated Service Photograph */}
                            <div className="w-full md:w-[290px] lg:w-[340px] shrink-0 rounded-[14px] overflow-hidden border border-white/10 bg-[#09090B] aspect-[4/3]">
                              <SafeImage
                                src={SERVICE_PHOTO_SRC[photoKey]}
                                alt={photoMeta.alt}
                                fallbackTitle={photoMeta.fallbackTitle}
                                loading="eager"
                                className="w-full h-full object-cover object-center"
                              />
                            </div>

                            {/* Description, Checklist & Terms */}
                            <div className="flex-1 min-w-0 space-y-4">
                              <p className="text-sm sm:text-[15px] text-[#D4D4D8] leading-relaxed max-w-[65ch]">
                                {service.summary}
                              </p>

                              <div className="space-y-2">
                                <h3 className="font-mono text-xs text-[#A1A1AA]">
                                  What&apos;s included
                                </h3>
                                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#E4E4E7] marker:text-[#E8452C] leading-relaxed">
                                  {service.includes.map((point) => (
                                    <li key={point}>{point}</li>
                                  ))}
                                </ul>
                              </div>

                              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#A1A1AA] tabular-nums">
                                <span>
                                  Labor only · Est. {formatDuration(service.durationMinutes)} · $0
                                  travel fee · {settings.warrantyDays}-day workmanship warranty
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onToggleService(service.id)}
                                  className="text-xs font-sans font-semibold text-[#F4F4F0] hover:text-[#E8452C] transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  {isSelected ? 'Remove from estimate' : 'Add to repair estimate'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Hourly Labor Menus & Estimate Rules — Single-Column Accordion List */}
        <div className="space-y-3 pt-2">
          <div className="px-1">
            <p className="font-mono text-xs text-[#A1A1AA]">
              HOURLY LABOR BREAKDOWN &amp; ESTIMATE POLICY
            </p>
          </div>

          <div className="rounded-[22px] bg-[#131316] border border-white/10 divide-y divide-white/10 overflow-hidden">
            {/* Stand-Up E-Scooter Hourly Jobs */}
            <div>
              <h2>
                <button
                  id="ref-trigger-standup"
                  type="button"
                  aria-expanded={openReferenceId === 'standup-labor'}
                  aria-controls="ref-panel-standup"
                  onClick={() => toggleReferenceSection('standup-labor')}
                  className="w-full min-h-[60px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E8452C]"
                >
                  <span className="space-y-0.5 min-w-0">
                    <span className="block font-mono text-xs text-[#A1A1AA] tabular-nums">
                      Stand-Up E-Scooters · {settings.standupHourlyItems.length} common jobs
                    </span>
                    <span className="block text-base font-semibold text-[#F4F4F0]">
                      Individual E-Scooter Hourly Labor Menu
                    </span>
                  </span>
                  <span className="flex items-center gap-3 shrink-0">
                    <span className="font-dot text-xl font-bold text-[#F4F4F0] tabular-nums">
                      ${settings.hourlyRate}/hr
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#A1A1AA] transition-transform duration-200 ${
                        openReferenceId === 'standup-labor' ? 'rotate-180 text-[#E8452C]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </h2>

              {openReferenceId === 'standup-labor' && (
                <div
                  id="ref-panel-standup"
                  role="region"
                  aria-labelledby="ref-trigger-standup"
                  className="px-5 sm:px-6 pb-5 pt-2 border-t border-white/8 bg-[#0E0E11]/60"
                >
                  <ul className="divide-y divide-white/8 text-sm">
                    {settings.standupHourlyItems.map((item) => (
                      <li key={item} className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#E4E4E7]">{item}</span>
                        <span className="font-mono text-xs text-[#A1A1AA] whitespace-nowrap shrink-0 tabular-nums">
                          ${settings.hourlyRate}/hour
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Mobility Scooter Hourly Jobs */}
            <div>
              <h2>
                <button
                  id="ref-trigger-mobility"
                  type="button"
                  aria-expanded={openReferenceId === 'mobility-labor'}
                  aria-controls="ref-panel-mobility"
                  onClick={() => toggleReferenceSection('mobility-labor')}
                  className="w-full min-h-[60px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E8452C]"
                >
                  <span className="space-y-0.5 min-w-0">
                    <span className="block font-mono text-xs text-[#A1A1AA] tabular-nums">
                      Mobility Scooters · {settings.mobilityHourlyItems.length} common jobs
                    </span>
                    <span className="block text-base font-semibold text-[#F4F4F0]">
                      Mobility Scooter Hourly Labor Menu
                    </span>
                  </span>
                  <span className="flex items-center gap-3 shrink-0">
                    <span className="font-dot text-xl font-bold text-[#F4F4F0] tabular-nums">
                      ${settings.hourlyRate}/hr
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#A1A1AA] transition-transform duration-200 ${
                        openReferenceId === 'mobility-labor' ? 'rotate-180 text-[#E8452C]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>
              </h2>

              {openReferenceId === 'mobility-labor' && (
                <div
                  id="ref-panel-mobility"
                  role="region"
                  aria-labelledby="ref-trigger-mobility"
                  className="px-5 sm:px-6 pb-5 pt-2 border-t border-white/8 bg-[#0E0E11]/60 space-y-3"
                >
                  <ul className="divide-y divide-white/8 text-sm">
                    {settings.mobilityHourlyItems.map((item) => (
                      <li key={item} className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#E4E4E7]">{item}</span>
                        <span className="font-mono text-xs text-[#A1A1AA] whitespace-nowrap shrink-0 tabular-nums">
                          ${settings.hourlyRate}/hour
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    Battery voltage/load checks and timed capacity testing are billed at $
                    {settings.hourlyRate}/hour. Complete battery-pack replacement is offered;
                    internal battery rebuilding is outside this menu.
                  </p>
                </div>
              )}
            </div>

            {/* Estimate Rules */}
            <div>
              <h2>
                <button
                  id="ref-trigger-rules"
                  type="button"
                  aria-expanded={openReferenceId === 'estimate-rules'}
                  aria-controls="ref-panel-rules"
                  onClick={() => toggleReferenceSection('estimate-rules')}
                  className="w-full min-h-[60px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E8452C]"
                >
                  <span className="space-y-0.5 min-w-0">
                    <span className="block font-mono text-xs text-[#E8452C] tabular-nums">
                      Before Approval · {settings.estimateRules.length} policies
                    </span>
                    <span className="block text-base font-semibold text-[#F4F4F0]">
                      How Repair Estimates &amp; Approval Work
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#A1A1AA] transition-transform duration-200 shrink-0 ${
                      openReferenceId === 'estimate-rules' ? 'rotate-180 text-[#E8452C]' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </h2>

              {openReferenceId === 'estimate-rules' && (
                <div
                  id="ref-panel-rules"
                  role="region"
                  aria-labelledby="ref-trigger-rules"
                  className="px-5 sm:px-6 pb-5 pt-3 border-t border-white/8 bg-[#0E0E11]/60"
                >
                  <ul className="list-disc pl-5 space-y-2 text-sm text-[#D4D4D8] marker:text-[#E8452C] leading-relaxed">
                    {settings.estimateRules.map((rule) => (
                      <li key={rule}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Live Repair Manifest Bar */}
        <motion.div
          layout={shouldReduceMotion ? false : 'position'}
          data-testid="repair-manifest-bar"
          className="rounded-[20px] bg-[#141418] border border-white/12 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
        >
          <div className="space-y-1.5">
            <div className="font-mono text-xs text-[#A1A1AA] tabular-nums">
              ACTIVE REPAIR ESTIMATE · {estimate.selectedServices.length}{' '}
              {estimate.selectedServices.length === 1 ? 'SERVICE' : 'SERVICES'} SELECTED
            </div>
            {estimate.selectedServices.length === 0 ? (
              <p className="text-sm text-[#D4D4D8]">
                Select any service package or labor category above to build your estimate.
              </p>
            ) : (
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <motion.span
                  key={estimate.estimatedLaborLabel}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="font-dot text-2xl sm:text-3xl font-bold text-[#F4F4F0] tabular-nums"
                >
                  {estimate.estimatedLaborLabel}
                </motion.span>
                <span className="text-xs font-mono text-[#A1A1AA] tabular-nums">
                  $0 travel fee · {formatDuration(estimate.estimatedMinutes)} est. labor
                  {estimate.diagnosticCredit > 0
                    ? ` · -${formatCurrency(estimate.diagnosticCredit)} electrical diagnosis credit applied`
                    : ''}
                </span>
              </div>
            )}
          </div>

          <motion.button
            type="button"
            onClick={onProceedToBook}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            transition={{ duration: 0.14, ease: EASE_OUT_EXPO }}
            className="min-h-[44px] px-5 py-2.5 rounded-[12px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            Continue to Booking
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </motion.button>
        </motion.div>
      </div>
    </section>
  );
}
