import { useMemo, type MouseEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  DEFAULT_SITE_SETTINGS,
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../utils/heroImageAssets';
import { filterServicesByCategory, formatServicePrice } from '../utils/repairCalculator';
import { CategoryRotaryDial, type CategoryDialOption } from './CategoryRotaryDial';
import { ClockWidget } from './ClockWidget';
import { CockpitDeck } from './CockpitDeck';
import { CodeSnippetMount } from './CodeSnippetMount';
import { FAQ } from './FAQ';
import { SafeImage } from './SafeImage';

interface HomePageProps {
  services: ScooterService[];
  settings: SiteSettings;
  codeSnippets?: CodeSnippetRecord[];
  selectedServiceIds: string[];
  activeCategory: ServiceCategory;
  onSelectCategory: (category: ServiceCategory) => void;
  onInspectService?: (serviceId: string) => void;
  onToggleService: (serviceId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const HOME_DIAL_CATEGORIES: { id: ServiceCategory; label: string; shortLabel: string }[] = [
  { id: 'all', label: 'All Services', shortLabel: 'All' },
  { id: 'packages', label: 'Service Packages', shortLabel: 'Packages' },
  { id: 'standup', label: 'Stand-Up Labor', shortLabel: 'Stand-Up' },
  { id: 'electrical', label: 'Electrical & Power', shortLabel: 'Electrical' },
  { id: 'mobility', label: 'Mobility Scooters', shortLabel: 'Mobility' },
];

const PAGE_DIRECTORY: {
  index: string;
  route: AppRoute;
  title: string;
  description: string;
  cta: string;
  tone: 'light' | 'dark';
}[] = [
  {
    index: '01',
    route: '/pricing',
    title: 'Pricing & Labor Menu',
    description:
      '$30 basic inspection, $65 Silver tune-up, $110 Gold service, $45 electrical diagnosis, and $45/hour general labor with $0 travel fees.',
    cta: 'Open Pricing',
    tone: 'light',
  },
  {
    index: '02',
    route: '/book',
    title: 'Schedule Mobile Repair',
    description:
      'Pick your service package or hourly labor, choose an operating day and arrival window, and confirm online with no upfront payment.',
    cta: 'Book Repair',
    tone: 'dark',
  },
  {
    index: '03',
    route: '/reviews',
    title: 'Google Reviews & Brands',
    description:
      'Verified customer reviews streamed live from Google Maps, plus supported electric and mobility scooter makes.',
    cta: 'Read Reviews',
    tone: 'dark',
  },
  {
    index: '04',
    route: '/warranty',
    title: 'Warranty, Terms & Privacy',
    description:
      '30-day workmanship warranty details, customer-supplied parts guidelines, transparent service terms, and data privacy policy.',
    cta: 'Read Policies',
    tone: 'light',
  },
];

export function HomePage({
  services,
  settings,
  codeSnippets = [],
  selectedServiceIds,
  activeCategory,
  onSelectCategory,
  onInspectService,
  onToggleService,
  onNavigate,
}: HomePageProps) {
  const shouldReduceMotion = useReducedMotion();
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');

  const dialOptions: CategoryDialOption[] = useMemo(
    () =>
      HOME_DIAL_CATEGORIES.map((cat) => ({
        ...cat,
        count: filterServicesByCategory(services, cat.id).length,
      })),
    [services],
  );

  const activeCategoryServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
  );

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  const bentoSpans = ['md:col-span-7', 'md:col-span-5', 'md:col-span-5', 'md:col-span-7'] as const;

  return (
    <section className="os-stage pt-6 pb-20 sm:pt-10 sm:pb-24 overflow-x-clip">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 space-y-8 sm:space-y-10">
        {/* Hero 2-Column Floating Spatial OS Split */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_1.18fr] gap-6 lg:gap-7 items-stretch">
          <div className="flex flex-col justify-between gap-6">
            {/* Floating Frosted-Glass Hero Statement Module */}
            <div className="os-glass rounded-[28px] p-6 sm:p-8 flex-1 flex flex-col justify-between gap-7 relative overflow-hidden">
              <div className="space-y-5">
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-accent-soft">
                  {settings.heroEyebrow}
                </p>

                <h1 className="os-thin-display text-[clamp(2.25rem,4vw,3.65rem)] leading-[1.06] text-[#F4F8FF] [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>

                <p className="text-[15px] sm:text-base font-light text-[#CBD5E1] leading-relaxed max-w-[52ch]">
                  {settings.heroSubcopy}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href="/book"
                    onClick={(e) => handleLinkClick(e, '/book')}
                    className="os-cta-glow min-h-[46px] px-6 py-2.5 rounded-[14px] text-white text-sm font-medium inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroPrimaryCta}
                  </a>
                  <a
                    href="/pricing"
                    onClick={(e) => handleLinkClick(e, '/pricing')}
                    className="os-glass-control min-h-[46px] px-5 py-2.5 rounded-[14px] text-sm font-medium text-[#F4F8FF] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroSecondaryCta}
                    <ArrowRight className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Clean Unboxed Hairline Telemetry Summary */}
              <div className="pt-5 border-t border-white/[0.08] font-mono text-[11px] text-[#94A3B8] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="text-[#4ADE80]">$0 Travel Fee</span>
                <span aria-hidden="true" className="text-white/20">
                  ·
                </span>
                <span>{settings.warrantyDays}-Day Warranty</span>
                <span aria-hidden="true" className="text-white/20">
                  ·
                </span>
                <span>{settings.bookingLeadDays}-Day Advance Notice</span>
              </div>
            </div>

            <ClockWidget settings={settings} />
          </div>

          <CockpitDeck
            services={services}
            settings={settings}
            selectedServiceIds={selectedServiceIds}
            activeCategory={activeCategory}
            onToggleService={onToggleService}
            onJumpToBooking={() => onNavigate('/book')}
          />
        </div>

        {/* Floating Frosted-Glass Control Rack: Rotary Dial + Quick Jump Viewport */}
        <div
          data-testid="home-instrument-rack"
          className="os-glass rounded-[28px] p-5 sm:p-6 text-[#F4F8FF] flex flex-col lg:flex-row items-stretch gap-6"
        >
          <div className="flex-1 min-w-0 flex items-center">
            <CategoryRotaryDial
              options={dialOptions}
              activeCategory={activeCategory}
              onSelectCategory={onSelectCategory}
              onOpenMenu={() => onNavigate('/pricing')}
            />
          </div>

          <div className="hidden lg:block w-px bg-white/[0.08] self-stretch" aria-hidden="true" />

          <div className="w-full lg:w-[390px] xl:w-[420px] shrink-0 flex flex-col justify-center">
            <div className="os-glass-inset rounded-[20px] p-4 text-[#F4F8FF] overflow-hidden">
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-white/[0.08]">
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  Quick Jump · {activeCategoryServices.length}{' '}
                  {activeCategoryServices.length === 1 ? 'service' : 'services'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="font-mono text-[11px] text-accent-soft hover:text-white transition-colors cursor-pointer"
                >
                  View all →
                </button>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.ul
                  key={activeCategory}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="divide-y divide-white/[0.06]"
                >
                  {activeCategoryServices.slice(0, 3).map((service) => (
                    <li key={service.id}>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                        }
                        className="w-full py-2.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.04] text-left flex items-center justify-between gap-3 group transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-light text-[#E2E8F0] group-hover:text-white truncate transition-colors">
                          {service.title}
                        </span>
                        <span className="font-mono text-xs text-[#94A3B8] group-hover:text-accent-soft shrink-0 tabular-nums transition-colors">
                          {formatServicePrice(service)}
                        </span>
                      </button>
                    </li>
                  ))}
                </motion.ul>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Full-Width 16:9 Architectural Studio Showcase with Floating Glass HUD */}
        <div className="relative rounded-[28px] overflow-hidden border border-white/[0.14] shadow-[0_28px_72px_rgba(0,0,0,0.55)] bg-[#080C16] aspect-[16/9] max-h-[500px] w-full">
          <SafeImage
            src={resolveHeroImageSrc(settings.heroImageUrl)}
            fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
            alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
            fallbackTitle="Rain City Scooter · Seattle Studio"
            loading="eager"
            fetchPriority="high"
            className="w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#050811]/88 via-[#050811]/20 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute bottom-3 inset-x-3 sm:bottom-6 sm:inset-x-6 os-glass rounded-[20px] px-4 py-3.5 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="font-mono text-[11px] tracking-[0.12em] text-accent-soft">
                {settings.studioKicker.toUpperCase()} · {settings.dispatchPolicyNote.toUpperCase()}
              </div>
              <p className="text-base sm:text-xl font-light tracking-tight text-[#F4F8FF]">
                {settings.studioHeadline}
              </p>
            </div>
            <div className="font-mono text-xs text-[#E2E8F0] whitespace-nowrap shrink-0">
              {settings.hoursShort} · {settings.phoneDisplay}
            </div>
          </div>
        </div>

        {/* Custom Home Page Code Snippets (if any enabled) */}
        {homeSnippets.length > 0 && (
          <div className="os-glass rounded-[24px] p-5 sm:p-7 space-y-5">
            {homeSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface="dark"
              />
            ))}
          </div>
        )}

        {/* Asymmetric Modular Floating OS Bento Launchpad */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1">
          {PAGE_DIRECTORY.map((card, idx) => {
            const title = settings.homeCardTitles?.[idx] || card.title;
            const description = settings.homeCardDescriptions?.[idx] || card.description;
            const cta = settings.homeCardCtas?.[idx] || card.cta;
            const spanClass = bentoSpans[idx] ?? 'md:col-span-6';
            return (
              <a
                key={card.route}
                href={card.route}
                onClick={(e) => handleLinkClick(e, card.route)}
                className={`${spanClass} group os-glass os-glass-card-hover rounded-[24px] p-6 sm:p-7 text-left flex flex-col justify-between gap-6 relative overflow-hidden cursor-pointer`}
              >
                <div className="space-y-3">
                  <span className="font-mono text-[11px] tracking-[0.14em] text-accent-soft tabular-nums block">
                    {card.index}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-light tracking-tight text-[#F4F8FF] leading-snug">
                    {title}
                  </h2>
                  <p className="text-[13px] font-light text-[#94A3B8] leading-relaxed max-w-[48ch]">
                    {description}
                  </p>
                </div>

                <span className="text-xs font-medium inline-flex items-center gap-1.5 text-[#F4F8FF] group-hover:text-accent-soft transition-colors">
                  {cta}
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </a>
            );
          })}
        </div>

        {/* Customer Education FAQ (Repair Times, Pricing & Warranty) */}
        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </section>
  );
}
