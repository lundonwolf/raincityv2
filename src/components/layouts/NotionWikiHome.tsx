import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, CheckSquare, FileText, Columns3, Search, Square, Table2 } from 'lucide-react';
import {
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../../data/scooterData';
import type { AppRoute } from '../../types/routes';
import {
  filterBlogPosts,
  formatBlogDate,
  type BlogPostRecord,
} from '../../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../../utils/codeSnippets';
import type { ErrorCodeRecord } from '../../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../../utils/heroImageAssets';
import { getTotalPSettingCodeCount } from '../../utils/pSettingsDb';
import {
  calculateRepairEstimate,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface NotionWikiHomeProps {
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

type DatabaseViewMode = 'table' | 'board' | 'faults';

const BOARD_COLUMNS: ReadonlyArray<{
  id: Exclude<ServiceCategory, 'all'>;
  title: string;
}> = [
  { id: 'packages', title: 'Tune-Up Packages' },
  { id: 'standup', title: 'Tires & Brakes' },
  { id: 'electrical', title: 'Battery & BMS' },
  { id: 'mobility', title: 'Mobility Scooters' },
];

export function NotionWikiHome({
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
}: NotionWikiHomeProps) {
  const [viewMode, setViewMode] = useState<DatabaseViewMode>('table');
  const [faultQuery, setFaultQuery] = useState('');

  const activeServices = useMemo(
    () =>
      services
        .filter((s) => s.active)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [services],
  );

  const visibleServices = useMemo(
    () =>
      activeCategory === 'all'
        ? activeServices
        : activeServices.filter((s) => s.category === activeCategory),
    [activeCategory, activeServices],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const filteredFaults = useMemo(() => {
    const published = errorCodes.filter((item) => item.status === 'published');
    const q = faultQuery.trim().toLowerCase();
    if (!q) return published.slice(0, 10);
    return published
      .filter(
        (item) =>
          item.code.toLowerCase().includes(q) ||
          item.brand.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          item.subsystem.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [errorCodes, faultQuery]);

  const recentPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const heroSnippets = useMemo(
    () => getEnabledSnippetsForPlacement(codeSnippets, 'home_section'),
    [codeSnippets],
  );

  const totalPSettingsCount = useMemo(() => getTotalPSettingCodeCount(), []);
  const heroImageSrc = resolveHeroImageSrc(settings.heroImageUrl);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <div data-testid="notion-wiki-home" className="pb-16 pt-4 sm:pt-7">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 space-y-8">
        {/* Connected Workspace Document Sheet */}
        <article className="rounded-xl bg-surface border border-line overflow-hidden shadow-xs">
          {/* Breadcrumb Chrome Bar */}
          <div className="px-5 sm:px-8 py-3 border-b border-line bg-canvas/70 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary">
            <div className="flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
              <span className="font-medium text-ink">{settings.businessName}</span>
              <span aria-hidden="true">/</span>
              <span>Seattle Mobile Service Wiki</span>
            </div>
            <div className="tabular-nums text-ink-muted">
              {errorCodes.length} Fault Codes · {totalPSettingsCount} P-Settings
            </div>
          </div>

          {/* Document Cover Banner */}
          <div className="relative h-48 sm:h-60 w-full overflow-hidden border-b border-line">
            <SafeImage
              src={heroImageSrc}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent" />
            <div className="absolute bottom-4 left-5 sm:left-10 right-5 text-white text-xs">
              {settings.studioKicker} · {settings.studioHeadline}
            </div>
          </div>

          {/* Document Title, Intro & Structured Page Properties */}
          <div className="px-5 sm:px-10 py-7 sm:py-9 space-y-7">
            <div className="space-y-3">
              <p className="text-xs font-medium text-ink-muted">
                {settings.heroEyebrow} · Greater Seattle
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-ink leading-[1.12] [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-base text-ink-secondary leading-relaxed max-w-[68ch]">
                {settings.heroSubcopy}
              </p>
            </div>

            {/* Notion Page Properties Table */}
            <div
              aria-label="Workshop service properties"
              className="border-y border-line py-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm"
            >
              <div className="flex items-baseline justify-between sm:justify-start gap-4">
                <span className="w-36 text-xs text-ink-muted shrink-0">Service Area</span>
                <span className="text-ink font-medium">Greater Seattle Doorstep Van</span>
              </div>
              <div className="flex items-baseline justify-between sm:justify-start gap-4">
                <span className="w-36 text-xs text-ink-muted shrink-0">Booking Deposit</span>
                <span className="text-ink font-medium tabular-nums">$0 Due Online</span>
              </div>
              <div className="flex items-baseline justify-between sm:justify-start gap-4">
                <span className="w-36 text-xs text-ink-muted shrink-0">Hourly Rate</span>
                <span className="text-ink font-medium tabular-nums">
                  ${settings.hourlyRate}/hr · {settings.warrantyDays}-day warranty
                </span>
              </div>
              <div className="flex items-baseline justify-between sm:justify-start gap-4">
                <span className="w-36 text-xs text-ink-muted shrink-0">Operating Hours</span>
                <span className="text-ink font-medium">{settings.hoursShort}</span>
              </div>
              <div className="flex items-baseline justify-between sm:justify-start gap-4">
                <span className="w-36 text-xs text-ink-muted shrink-0">Selected Estimate</span>
                <span className="text-accent font-semibold font-mono tabular-nums">
                  {estimate.estimatedLaborLabel} ({estimate.selectedServices.length}{' '}
                  {estimate.selectedServices.length === 1 ? 'item' : 'items'})
                </span>
              </div>
              <div className="flex items-baseline justify-between sm:justify-start gap-4">
                <span className="w-36 text-xs text-ink-muted shrink-0">Direct Dispatch</span>
                <span className="text-ink font-medium tabular-nums">{settings.phoneDisplay}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="os-cta-glow px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{settings.heroPrimaryCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/pricing')}
                className="px-4 py-2.5 rounded-lg text-sm font-medium border border-line text-ink hover:bg-canvas whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {settings.heroSecondaryCta}
              </button>
            </div>
          </div>
        </article>

        {heroSnippets.length > 0 && (
          <div className="space-y-4">
            {heroSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface={isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark'}
              />
            ))}
          </div>
        )}

        {/* Notion Multi-View Service & Fault Database */}
        <section
          aria-labelledby="notion-database-heading"
          className="rounded-xl bg-surface border border-line p-5 sm:p-8 space-y-5"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-line pb-3">
            <div className="space-y-0.5">
              <h2 id="notion-database-heading" className="text-xl font-bold text-ink">
                Service &amp; Diagnostics Database
              </h2>
              <p className="text-xs text-ink-muted">
                Check any row to build your repair estimate or switch views to browse Kanban &amp; fault codes.
              </p>
            </div>

            {/* Database View Tabs */}
            <div
              role="tablist"
              aria-label="Database view switcher"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-canvas border border-line"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'table'}
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-surface text-ink font-semibold shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Table View</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'board'}
                onClick={() => setViewMode('board')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'board'
                    ? 'bg-surface text-ink font-semibold shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Board View</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'faults'}
                onClick={() => setViewMode('faults')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'faults'
                    ? 'bg-surface text-ink font-semibold shadow-2xs border border-line'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fault Code Wiki</span>
              </button>
            </div>
          </div>

          {viewMode === 'table' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    ['packages', 'Packages'],
                    ['standup', 'Tires & Brakes'],
                    ['electrical', 'Electrical'],
                    ['mobility', 'Mobility'],
                  ] as const
                ).map(([catId, label]) => (
                  <button
                    key={catId}
                    type="button"
                    aria-pressed={activeCategory === catId}
                    onClick={() => onSelectCategory(catId)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === catId
                        ? 'bg-accent text-white font-semibold'
                        : 'text-ink-secondary hover:bg-canvas'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line text-xs text-ink-muted">
                      <th className="py-2.5 pr-3 font-medium w-10">Pick</th>
                      <th className="py-2.5 px-3 font-medium">Repair Service</th>
                      <th className="py-2.5 px-3 font-medium hidden sm:table-cell">Category</th>
                      <th className="py-2.5 px-3 font-medium text-right">Time</th>
                      <th className="py-2.5 pl-3 font-medium text-right">Labor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {visibleServices.map((service) => {
                      const isSelected = selectedServiceIds.includes(service.id);
                      return (
                        <tr key={service.id} className="hover:bg-canvas/60 transition-colors">
                          <td className="py-3 pr-3 align-top">
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              aria-label={`${isSelected ? 'Deselect' : 'Select'} ${service.title}`}
                              onClick={() => onToggleService(service.id)}
                              className="text-ink hover:text-accent cursor-pointer pt-0.5"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-accent" aria-hidden="true" />
                              ) : (
                                <Square className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                              )}
                            </button>
                          </td>
                          <td className="py-3 px-3 align-top">
                            <div className="font-semibold text-ink">{service.title}</div>
                            <div className="text-xs text-ink-secondary mt-0.5">
                              {service.summary}
                            </div>
                            {onInspectService && (
                              <button
                                type="button"
                                onClick={() => onInspectService(service.id)}
                                className="text-xs font-medium text-accent hover:underline mt-1 cursor-pointer"
                              >
                                Open Page →
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-3 align-top text-xs text-ink-secondary hidden sm:table-cell whitespace-nowrap">
                            {service.categoryLabel}
                          </td>
                          <td className="py-3 px-3 align-top text-right text-xs font-mono tabular-nums text-ink-muted whitespace-nowrap">
                            {formatDuration(service.durationMinutes)}
                          </td>
                          <td className="py-3 pl-3 align-top text-right font-mono font-semibold tabular-nums text-ink whitespace-nowrap">
                            {formatServicePrice(service)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-line text-xs font-semibold text-ink">
                      <td colSpan={3} className="py-3 pr-3">
                        Selected ({estimate.selectedServices.length}) · {settings.warrantyDays}-day warranty
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        {formatDuration(estimate.estimatedMinutes)}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono text-sm text-accent tabular-nums">
                        {estimate.estimatedLaborLabel}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {viewMode === 'board' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {BOARD_COLUMNS.map((col) => {
                const colServices = activeServices.filter((s) => s.category === col.id);
                return (
                  <div key={col.id} className="rounded-lg bg-canvas p-3 border border-line space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-ink px-1">
                      <span>{col.title}</span>
                      <span className="text-ink-muted tabular-nums">{colServices.length}</span>
                    </div>
                    <div className="space-y-2">
                      {colServices.map((service) => {
                        const isSelected = selectedServiceIds.includes(service.id);
                        return (
                          <div
                            key={service.id}
                            className={`rounded-md bg-surface p-3 border transition-colors space-y-2 ${
                              isSelected ? 'border-accent' : 'border-line'
                            }`}
                          >
                            <div className="text-sm font-semibold text-ink leading-snug">
                              {service.title}
                            </div>
                            <div className="text-xs text-ink-muted font-mono tabular-nums">
                              {formatServicePrice(service)} · {formatDuration(service.durationMinutes)}
                            </div>
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => onToggleService(service.id)}
                              className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                            >
                              {isSelected ? 'Selected ✓' : '+ Add to Estimate'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'faults' && (
            <div className="space-y-4">
              <div className="relative">
                <label htmlFor="notion-fault-search" className="sr-only">
                  Filter scooter fault codes
                </label>
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="notion-fault-search"
                  type="search"
                  value={faultQuery}
                  onChange={(e) => setFaultQuery(e.target.value)}
                  placeholder="Search 172 fault codes by code, brand, or subsystem..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg bg-canvas border border-line text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
                />
              </div>

              <div className="divide-y divide-line">
                {filteredFaults.map((fault) => (
                  <div
                    key={fault.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="text-sm font-semibold text-ink">
                        <span className="font-mono text-accent tabular-nums">{fault.code}</span> ·{' '}
                        {fault.title}
                      </div>
                      <div className="text-xs text-ink-secondary">{fault.fixGuide}</div>
                    </div>
                    <div className="text-xs text-ink-muted whitespace-nowrap shrink-0">
                      {fault.brand} · {fault.estimatedRepair}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Sub-Pages: Field Notes */}
        <section className="rounded-xl bg-surface border border-line p-5 sm:p-8 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Workshop Field Guides</h2>
            <a
              href="/blog"
              onClick={(e) => handleLinkClick(e, '/blog')}
              className="text-xs font-semibold text-accent hover:underline whitespace-nowrap shrink-0"
            >
              All Guides →
            </a>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentPosts.map((post) => (
              <a
                key={post.id}
                href={`/blog/${post.slug}`}
                onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                className="rounded-lg p-4 border border-line hover:border-accent transition-colors space-y-1.5 block"
              >
                <div className="text-xs text-ink-muted">
                  {post.category} · {formatBlogDate(post.publishedAt)}
                </div>
                <div className="text-sm font-semibold text-ink leading-snug">{post.title}</div>
              </a>
            ))}
          </div>
        </section>

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
