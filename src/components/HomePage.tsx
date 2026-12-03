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

  return (
    <section className="pt-10 pb-20 sm:pt-14 sm:pb-24">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
        {/* Hero 2-Column Split + High-End Scooter VA-LCD Instrument Cluster */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_1.18fr] gap-8 items-stretch">
          <div className="flex flex-col justify-between gap-7">
            <div className="space-y-5">
              <p className="font-mono text-xs tracking-wider text-[#94A3B8]">
                {settings.heroEyebrow}
              </p>

              <h1 className="text-[clamp(2.25rem,4vw,3.6rem)] font-semibold tracking-tight leading-[1.06] text-[#EEF4FF] [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-[#CBD5E1] leading-relaxed max-w-[54ch]">
                {settings.heroSubcopy}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="/book"
                  onClick={(e) => handleLinkClick(e, '/book')}
                  className="min-h-[46px] px-6 py-2.5 rounded-[12px] bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(var(--cockpit-accent-rgb),0.32)] transition-colors cursor-pointer"
                >
                  {settings.heroPrimaryCta}
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => handleLinkClick(e, '/pricing')}
                  className="min-h-[46px] px-5 py-2.5 rounded-[12px] border border-[#E2EEFF]/18 bg-[#0E131D]/70 hover:bg-[#161D2B] text-sm font-semibold text-[#EEF4FF] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {settings.heroSecondaryCta}
                  <ArrowRight className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
                </a>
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

        {/* Handlebar Throttle Dial + Smoked VA-LCD Quick Jump Preview */}
        <div
          data-testid="home-instrument-rack"
          className="scooter-bezel rounded-[24px] p-4 sm:p-5 text-[#EEF4FF] flex flex-col lg:flex-row items-stretch gap-5"
        >
          <div className="flex-1 min-w-0 flex items-center">
            <CategoryRotaryDial
              options={dialOptions}
              activeCategory={activeCategory}
              onSelectCategory={onSelectCategory}
              onOpenMenu={() => onNavigate('/pricing')}
            />
          </div>

          <div className="hidden lg:block w-px bg-[#E2EEFF]/12 self-stretch" aria-hidden="true" />

          <div className="w-full lg:w-[390px] xl:w-[420px] shrink-0 flex flex-col justify-center">
            <div className="lcd-screen rounded-[14px] p-3.5 text-[#EEF4FF] overflow-hidden">
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E2EEFF]/12">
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
                  className="divide-y divide-[#E2EEFF]/10"
                >
                  {activeCategoryServices.slice(0, 3).map((service) => (
                    <li key={service.id}>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                        }
                        className="w-full py-2 text-left flex items-center justify-between gap-3 group cursor-pointer"
                      >
                        <span className="text-xs font-medium text-[#E2E8F0] group-hover:text-white truncate transition-colors">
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

        {/* Full-Width 16:9 Architectural Hero Studio Backdrop */}
        <div className="relative rounded-[24px] overflow-hidden border border-[#E2EEFF]/12 bg-[#0B0F17] aspect-[16/9] max-h-[480px] w-full">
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
            className="absolute inset-0 bg-gradient-to-t from-[#06080E]/90 via-[#06080E]/25 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="font-mono text-xs text-[#CBD5E1]">
                {settings.studioKicker.toUpperCase()} · {settings.dispatchPolicyNote.toUpperCase()}
              </div>
              <p className="text-lg sm:text-xl font-semibold text-white">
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
          <div className="cockpit-panel rounded-[22px] p-5 sm:p-7 space-y-5">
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

        {/* Dedicated Page Launchpad Modules (Unified Matte-Black Scooter Cockpit Modules) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
          {PAGE_DIRECTORY.map((card, idx) => {
            const title = settings.homeCardTitles?.[idx] || card.title;
            const description = settings.homeCardDescriptions?.[idx] || card.description;
            const cta = settings.homeCardCtas?.[idx] || card.cta;
            return (
              <a
                key={card.route}
                href={card.route}
                onClick={(e) => handleLinkClick(e, card.route)}
                className="group cockpit-panel rounded-[20px] p-5 text-left flex flex-col justify-between gap-5 hover:border-accent/65 transition-colors cursor-pointer"
              >
                <div className="space-y-2.5">
                  <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                    {card.index}.
                  </span>
                  <h2 className="text-lg font-semibold text-[#EEF4FF] leading-snug">{title}</h2>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">{description}</p>
                </div>

                <span className="text-xs font-semibold inline-flex items-center gap-1.5 text-[#EEF4FF] group-hover:text-accent-soft transition-colors">
                  {cta}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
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
