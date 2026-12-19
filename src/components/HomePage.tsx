import { useMemo, type MouseEvent } from 'react';
import { ArrowRight, BookOpen, Cpu, Sliders } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  DEFAULT_SITE_SETTINGS,
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { resolveBlogCoverImage } from '../utils/blogCoverAssets';
import {
  BLOG_CATEGORY_META,
  filterBlogPosts,
  formatBlogDate,
  type BlogPostRecord,
} from '../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import {
  getErrorCodeBrandStats,
  getErrorCodeVerificationStatus,
  type ErrorCodeRecord,
} from '../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../utils/heroImageAssets';
import { P_SETTINGS_CATALOG, getTotalPSettingCodeCount } from '../utils/pSettingsDb';
import { filterServicesByCategory, formatServicePrice } from '../utils/repairCalculator';
import { isLightThemePaletteId } from '../utils/themePalettes';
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
  blogPosts?: BlogPostRecord[];
  errorCodes?: ErrorCodeRecord[];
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
}[] = [
  {
    index: '01',
    route: '/pricing',
    title: 'Pricing & Labor Menu',
    description:
      '$30 basic inspection, $65 Silver tune-up, $110 Gold service, $45 electrical diagnosis, and $45/hour general labor with $0 travel fees.',
    cta: 'Open Pricing',
  },
  {
    index: '02',
    route: '/book',
    title: 'Schedule Mobile Repair',
    description:
      'Pick your service package or hourly labor, choose an operating day and arrival window, and confirm online with no upfront payment.',
    cta: 'Book Repair',
  },
  {
    index: '03',
    route: '/reviews',
    title: 'Google Reviews & Brands',
    description:
      'Verified customer reviews streamed live from Google Maps, plus supported electric and mobility scooter makes.',
    cta: 'Read Reviews',
  },
  {
    index: '04',
    route: '/warranty',
    title: 'Warranty, Terms & Privacy',
    description:
      '30-day workmanship warranty details, customer-supplied parts guidelines, transparent service terms, and data privacy policy.',
    cta: 'Read Policies',
  },
];

export function HomePage({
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
}: HomePageProps) {
  const shouldReduceMotion = useReducedMotion();
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const publishedErrorCodes = useMemo(
    () => errorCodes.filter((c) => c.status === 'published'),
    [errorCodes],
  );

  const errorCodeStats = useMemo(() => {
    const verified = publishedErrorCodes.filter(
      (c) => getErrorCodeVerificationStatus(c) === 'verified',
    ).length;
    const unverified = publishedErrorCodes.length - verified;
    const brands = getErrorCodeBrandStats(publishedErrorCodes).length;
    return { total: publishedErrorCodes.length, verified, unverified, brands };
  }, [publishedErrorCodes]);

  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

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
    <section className="os-stage pt-5 pb-16 sm:pt-10 sm:pb-24 overflow-x-clip">
      <div className="max-w-[1280px] mx-auto px-3.5 sm:px-8 space-y-7 sm:space-y-10">
        {/* Hero 2-Column Architectural Split */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_1.18fr] gap-5 sm:gap-6 lg:gap-7 items-stretch">
          <div className="flex flex-col justify-between gap-5 sm:gap-6">
            {/* Hero Statement Module */}
            <div className="os-glass rounded-[14px] p-5 sm:p-8 flex-1 flex flex-col justify-between gap-6 sm:gap-7 relative overflow-hidden">
              <div className="space-y-4 sm:space-y-5">
                <p className="font-mono text-xs font-medium tracking-[0.06em] text-accent-soft">
                  {settings.heroEyebrow}
                </p>

                <h1 className="os-thin-display text-[clamp(2rem,4vw,3.55rem)] leading-[1.08] text-ink [text-wrap:balance]">
                  {settings.heroHeadline}
                </h1>

                <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[52ch]">
                  {settings.heroSubcopy}
                </p>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                  <a
                    href="/book"
                    onClick={(e) => handleLinkClick(e, '/book')}
                    className="os-cta-glow min-h-[46px] px-6 py-2.5 rounded-[8px] text-white text-sm font-medium inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroPrimaryCta}
                  </a>
                  <a
                    href="/pricing"
                    onClick={(e) => handleLinkClick(e, '/pricing')}
                    className="os-glass-control min-h-[46px] px-5 py-2.5 rounded-[8px] text-sm font-medium text-ink inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroSecondaryCta}
                    <ArrowRight className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Clean Unboxed Hairline Summary inside a subtle inset footer strip */}
              <div className="surface-inset rounded-[9px] px-4 py-3 font-mono text-xs text-ink-secondary flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-medium text-eco">$0 Travel Fee</span>
                <span aria-hidden="true" className="text-ink-muted/50">
                  ·
                </span>
                <span>{settings.warrantyDays}-Day Warranty</span>
                <span aria-hidden="true" className="text-ink-muted/50">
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

        {/* Tactile Control Rack: Rotary Dial + Shadowed-Inset Quick Jump Viewport */}
        <div
          data-testid="home-instrument-rack"
          className="os-glass rounded-[14px] p-5 sm:p-6 text-ink flex flex-col lg:flex-row items-stretch gap-6"
        >
          <div className="flex-1 min-w-0 flex items-center">
            <CategoryRotaryDial
              options={dialOptions}
              activeCategory={activeCategory}
              onSelectCategory={onSelectCategory}
              onOpenMenu={() => onNavigate('/pricing')}
            />
          </div>

          <div className="hidden lg:block w-px bg-line self-stretch" aria-hidden="true" />

          <div className="w-full lg:w-[390px] xl:w-[420px] shrink-0 flex flex-col justify-center">
            <div className="os-glass-inset rounded-[10px] p-4 text-ink overflow-hidden">
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-line">
                <span className="font-mono text-[11px] text-ink-muted">
                  Quick Jump · {activeCategoryServices.length}{' '}
                  {activeCategoryServices.length === 1 ? 'service' : 'services'}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="font-mono text-[11px] font-medium text-accent-soft hover:text-ink transition-colors cursor-pointer"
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
                  className="divide-y divide-line"
                >
                  {activeCategoryServices.slice(0, 3).map((service) => (
                    <li key={service.id}>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(service.id) : onNavigate('/pricing')
                        }
                        className="w-full py-2.5 px-2.5 -mx-2 rounded-lg hover:bg-surface-card/75 text-left flex items-center justify-between gap-3 group transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-medium text-ink-secondary group-hover:text-ink truncate transition-colors">
                          {service.title}
                        </span>
                        <span className="font-mono text-xs text-ink-muted group-hover:text-accent-soft shrink-0 tabular-nums transition-colors">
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

        {/* Full-Width 16:9 Architectural Studio Showcase */}
        <div className="relative rounded-[14px] overflow-hidden border border-line bg-surface-well shadow-md w-full">
          <div className="relative aspect-[16/9] sm:max-h-[500px] w-full">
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
              className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
              aria-hidden="true"
            />
          </div>
          <div className="sm:absolute sm:bottom-6 sm:inset-x-6 os-glass sm:rounded-[11px] px-4 py-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3 border-t sm:border-t-0 border-line">
            <div className="space-y-1 min-w-0">
              <div className="font-mono text-[11px] font-medium text-accent-soft break-words">
                {settings.studioKicker} · {settings.dispatchPolicyNote}
              </div>
              <p className="text-base sm:text-xl font-semibold tracking-tight text-ink">
                {settings.studioHeadline}
              </p>
            </div>
            <div className="font-mono text-xs text-ink-secondary sm:whitespace-nowrap shrink-0">
              {settings.hoursShort} · {settings.phoneDisplay}
            </div>
          </div>
        </div>

        {/* Workshop Knowledge Hub: Direct Links to Error Code Database, P-Settings & Latest Blogs */}
        <div className="space-y-5" data-testid="home-knowledge-hub">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1">
              <p className="font-mono text-xs font-medium text-accent-soft">
                Workshop Knowledge Hub
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                Error Code Database, P-Settings &amp; Latest Blogs
              </h2>
            </div>
            <a
              href="/blog"
              onClick={(e) => handleLinkClick(e, '/blog')}
              className="text-xs font-mono font-medium text-accent-soft hover:text-ink inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto transition-colors"
            >
              Open Full Workshop Hub
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Diagnostic Reference Launchers: Error Codes & Model-Specific P-Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <a
              href="/blog/error-codes"
              onClick={(e) => handleLinkClick(e, '/blog/error-codes')}
              data-testid="home-error-codes-link"
              className="group os-glass os-glass-card-hover rounded-[14px] p-5 sm:p-7 flex flex-col justify-between gap-5 cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-medium text-accent-soft">
                    <Cpu className="w-4 h-4" aria-hidden="true" />
                    Error Code Database
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {errorCodeStats.total} codes · {errorCodeStats.brands} brands
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Instant Dashboard Fault Lookup
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  Search {errorCodeStats.verified} official manual codes plus{' '}
                  {errorCodeStats.unverified} community-reported undocumented faults across Segway
                  Ninebot, Dualtron, VSETT, Kukirin, Xiaomi, NIU, Apollo, Kaabo, Gotrax, and more.
                </p>
              </div>
              <span className="text-xs font-semibold inline-flex items-center gap-1.5 text-ink group-hover:text-accent-soft transition-colors">
                Browse Error Codes
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </a>

            <a
              href="/blog/p-settings"
              onClick={(e) => handleLinkClick(e, '/blog/p-settings')}
              data-testid="home-p-settings-link"
              className="group os-glass os-glass-card-hover rounded-[14px] p-5 sm:p-7 flex flex-col justify-between gap-5 cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 font-mono text-xs font-medium text-accent-soft">
                    <Sliders className="w-4 h-4" aria-hidden="true" />
                    P-Settings Guide
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {P_SETTINGS_CATALOG.length} platforms · {totalPSettingCodes} settings
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink">
                  Model-Specific P-Mode Activation &amp; Codes
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  Step-by-step button sequences and PINs to unlock P-Mode first, followed by exact
                  P-codes for QS-S4, Dualtron EY3/EY4, VSETT, Kaabo GT, NAMI, Kukirin, EMOVE, and
                  Joyor.
                </p>
              </div>
              <span className="text-xs font-semibold inline-flex items-center gap-1.5 text-ink group-hover:text-accent-soft transition-colors">
                Open P-Settings Reference
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </a>
          </div>

          {/* Latest Workshop Blog Articles inside a shadowed-inset shelf */}
          {latestPosts.length > 0 && (
            <div className="os-glass rounded-[14px] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 font-mono text-xs font-medium text-ink-secondary">
                  <BookOpen className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  Latest from the Workshop Blog
                </div>
                <a
                  href="/blog"
                  onClick={(e) => handleLinkClick(e, '/blog')}
                  className="font-mono text-xs font-medium text-accent-soft hover:text-ink whitespace-nowrap transition-colors"
                >
                  All Articles →
                </a>
              </div>

              <div className="surface-inset rounded-[10px] p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                {latestPosts.map((post) => {
                  const cover = resolveBlogCoverImage(
                    post.coverImageUrl,
                    post.coverImageAlt,
                    post.title,
                  );
                  return (
                    <a
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                      className="group rounded-[9px] bg-surface-raised border border-line hover:border-line-strong shadow-[var(--theme-shadow-control)] hover:-translate-y-0.5 overflow-hidden flex flex-col transition-all cursor-pointer"
                    >
                      <div className="aspect-[16/9] w-full overflow-hidden bg-surface-well">
                        <img
                          src={cover.src}
                          alt={cover.alt}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-ink-muted">
                            <span className="text-accent-soft font-medium">
                              {BLOG_CATEGORY_META[post.category].label}
                            </span>
                            <span className="tabular-nums">{formatBlogDate(post.publishedAt)}</span>
                          </div>
                          <h3 className="text-sm sm:text-[15px] font-semibold text-ink group-hover:text-accent-soft leading-snug line-clamp-2 transition-colors">
                            {post.title}
                          </h3>
                          <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                            {post.summary}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-medium text-accent-soft inline-flex items-center gap-1 pt-1">
                          Read Guide
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Custom Home Page Code Snippets (if any enabled) */}
        {homeSnippets.length > 0 && (
          <div className="os-glass rounded-[14px] p-5 sm:p-7 space-y-5">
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

        {/* Asymmetric Modular Bento Launchpad */}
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
                className={`${spanClass} group os-glass os-glass-card-hover rounded-[14px] p-6 sm:p-7 text-left flex flex-col justify-between gap-6 relative overflow-hidden cursor-pointer`}
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-medium text-accent-soft tabular-nums block">
                    {card.index}.
                  </span>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-snug">
                    {title}
                  </h2>
                  <p className="text-sm text-ink-secondary leading-relaxed max-w-[48ch]">
                    {description}
                  </p>
                </div>

                <span className="text-xs font-semibold inline-flex items-center gap-1.5 text-ink group-hover:text-accent-soft transition-colors">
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
