import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, Check, Plus, Receipt, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from '../../data/scooterData';
import type { AppRoute } from '../../types/routes';
import {
  BLOG_CATEGORY_META,
  filterBlogPosts,
  formatBlogDate,
  type BlogPostRecord,
} from '../../utils/blogUtils';
import { getEnabledSnippetsForPlacement } from '../../utils/codeSnippets';
import type { ErrorCodeRecord } from '../../utils/errorCodeDb';
import { DEFAULT_HERO_IMAGE_SRC, resolveHeroImageSrc } from '../../utils/heroImageAssets';
import { P_SETTINGS_CATALOG, getTotalPSettingCodeCount } from '../../utils/pSettingsDb';
import {
  calculateRepairEstimate,
  filterServicesByCategory,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface StripeLedgerHomeProps {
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

const LEDGER_CATEGORIES: readonly { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Line Items' },
  { id: 'packages', label: 'Fixed Packages' },
  { id: 'standup', label: 'Stand-Up Labor' },
  { id: 'electrical', label: 'Electrical & BMS' },
  { id: 'mobility', label: 'Mobility Scooters' },
];

export function StripeLedgerHome({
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
}: StripeLedgerHomeProps) {
  const [applyDiagCreditPreview, setApplyDiagCreditPreview] = useState(true);
  const homeSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'home_section');
  const snippetSurface = isLightThemePaletteId(settings.colorPalette) ? 'light' : 'dark';

  const visibleServices = useMemo(
    () => filterServicesByCategory(services, activeCategory),
    [services, activeCategory],
  );

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const publishedErrorCount = useMemo(
    () => errorCodes.filter((c) => c.status === 'published').length,
    [errorCodes],
  );
  const totalPSettingCodes = useMemo(() => getTotalPSettingCodeCount(P_SETTINGS_CATALOG), []);

  const latestPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  // Typical brick-and-mortar e-mobility shop bench comparison ($110/hr + $45 drop-off/haul logistics)
  const typicalShopEquivalent = useMemo(() => {
    const baseTotal = Math.max(estimate.estimatedLaborTotal, settings.hourlyRate);
    return Math.round(baseTotal * 1.55 + 45);
  }, [estimate.estimatedLaborTotal, settings.hourlyRate]);

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      data-testid="stripe-ledger-home"
      className="pt-6 pb-20 sm:pt-12 sm:pb-28 bg-canvas text-ink overflow-x-clip"
    >
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-10 sm:space-y-14">
        {/* Editorial Fintech Hero + Live Itemized Invoice Simulator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-7 py-1">
            <div className="space-y-4">
              <div className="font-mono text-xs font-semibold text-accent-soft">
                {settings.heroEyebrow} · Transparent Rate Card
              </div>
              <h1 className="text-[clamp(2.25rem,4vw,3.6rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink [text-wrap:balance]">
                {settings.heroHeadline}
              </h1>
              <p className="text-[15px] sm:text-base text-ink-secondary leading-relaxed max-w-[54ch]">
                {settings.heroSubcopy}
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="os-cta-glow min-h-[46px] px-6 py-2.5 rounded-[10px] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroPrimaryCta}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="/pricing"
                  onClick={(e) => go(e, '/pricing')}
                  className="os-glass-control min-h-[46px] px-5 py-2.5 rounded-[10px] text-sm font-semibold text-ink inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  {settings.heroSecondaryCta}
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-5 border-t border-line tabular-nums">
                <div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-ink">$0</div>
                  <div className="text-xs text-ink-muted mt-0.5">Seattle Travel &amp; Deposit</div>
                </div>
                <div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-ink">
                    ${settings.hourlyRate}/hr
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">Published Flat Labor</div>
                </div>
                <div>
                  <div className="font-mono text-xl sm:text-2xl font-bold text-ink">
                    {settings.warrantyDays} Days
                  </div>
                  <div className="text-xs text-ink-muted mt-0.5">Written Workmanship Warranty</div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Live Estimate & Diagnostic Credit Ledger Card */}
          <div className="lg:col-span-6 rounded-[16px] bg-surface-card border border-line shadow-sm overflow-hidden flex flex-col justify-between">
            <div className="p-5 sm:p-6 border-b border-line flex items-center justify-between gap-3 bg-surface-inset/50">
              <div className="flex items-center gap-2.5">
                <Receipt className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                <span className="text-sm font-semibold text-ink">
                  Live Repair Estimate Statement
                </span>
              </div>
              <span className="font-mono text-xs text-eco font-semibold tabular-nums">
                $0 Due Upfront
              </span>
            </div>

            <div className="p-5 sm:p-6 space-y-4 flex-1">
              <div className="space-y-2.5">
                {estimate.selectedServices.length > 0 ? (
                  estimate.selectedServices.map((svc) => (
                    <div
                      key={svc.id}
                      className="flex items-center justify-between gap-3 text-sm py-1.5 border-b border-line/70"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-ink truncate">{svc.title}</div>
                        <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {svc.categoryLabel} · {formatDuration(svc.durationMinutes)}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-semibold text-ink tabular-nums shrink-0">
                        {formatServicePrice(svc)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-ink-muted py-3">
                    Select one or more line items below to preview your itemized doorstep statement.
                  </p>
                )}
              </div>

              <div className="rounded-[12px] bg-surface-inset border border-line p-4 space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-ink-secondary">Seattle Mobile Van Dispatch</span>
                  <span className="font-mono font-semibold text-eco">$0.00</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-pressed={applyDiagCreditPreview}
                    onClick={() => setApplyDiagCreditPreview((prev) => !prev)}
                    className="text-left text-ink-secondary hover:text-ink inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center ${
                        applyDiagCreditPreview
                          ? 'bg-accent border-accent text-white'
                          : 'border-line-strong bg-surface-card'
                      }`}
                    >
                      {applyDiagCreditPreview && <Check className="w-3 h-3" aria-hidden="true" />}
                    </span>
                    <span>Apply $45 Diagnostic Credit Policy</span>
                  </button>
                  <span className="font-mono font-semibold text-ink">
                    {applyDiagCreditPreview ? 'Credited to Repair' : 'Standalone $45'}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-line flex items-baseline justify-between">
                  <span className="font-semibold text-ink text-sm">Estimated Repair Labor</span>
                  <span className="font-mono text-lg font-bold text-ink">
                    {estimate.estimatedLaborLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span>Typical Brick-and-Mortar Shop + Haul Equivalent</span>
                  <span className="font-mono line-through">${typicalShopEquivalent}+</span>
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-line bg-surface-inset/40 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                <ShieldCheck className="w-4 h-4 text-eco" aria-hidden="true" />
                Scope confirmed before turning a wrench
              </span>
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="os-cta-glow min-h-[38px] px-4 py-2 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                Lock In Window
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Full-Width Razor-Bordered Flat-Rate Tariff Table */}
        <div className="rounded-[16px] bg-surface-card border border-line shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-ink tracking-tight">
                Published Flat-Rate &amp; Hourly Service Ledger
              </h2>
              <p className="text-xs text-ink-muted mt-0.5">
                Click any line item to inspect full scope or toggle it directly onto your booking
                statement.
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter rate ledger category"
              className="flex flex-wrap items-center gap-1 p-1 rounded-[10px] bg-surface-inset border border-line"
            >
              {LEDGER_CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectCategory(cat.id)}
                    className={`min-h-[32px] px-3 py-1 rounded-[7px] text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-surface-card text-ink font-semibold shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divide-y divide-line">
            {visibleServices.map((svc) => {
              const selected = selectedServiceIds.includes(svc.id);
              return (
                <div
                  key={svc.id}
                  className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-inset/45 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-xs text-ink-muted tabular-nums">
                        {svc.index}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onInspectService ? onInspectService(svc.id) : onNavigate('/pricing')
                        }
                        className="text-left text-sm sm:text-[15px] font-semibold text-ink hover:text-accent-soft transition-colors cursor-pointer"
                      >
                        {svc.title}
                      </button>
                      <span className="text-xs text-ink-muted">
                        · {svc.categoryLabel} · {formatDuration(svc.durationMinutes)}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary line-clamp-1">{svc.summary}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <span className="font-mono text-sm font-bold text-ink tabular-nums">
                      {formatServicePrice(svc)}
                    </span>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleService(svc.id)}
                      className={`min-h-[34px] px-3.5 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selected
                          ? 'os-cta-glow'
                          : 'bg-surface-inset border border-line text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {selected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          On Statement
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Add Item
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Studio Proof + Technical Reference Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 rounded-[16px] overflow-hidden border border-line relative min-h-[250px] flex flex-col justify-end">
            <SafeImage
              src={resolveHeroImageSrc(settings.heroImageUrl)}
              fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
              alt={settings.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
              fallbackTitle="Rain City Scooter Mobile Service"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
              aria-hidden="true"
            />
            <div className="relative p-6 text-white space-y-1">
              <div className="font-mono text-xs text-white/80">{settings.hoursShort}</div>
              <h3 className="text-xl font-semibold">{settings.studioHeadline}</h3>
              <p className="text-xs text-white/85">{settings.phoneDisplay}</p>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <a
              href="/blog/error-codes"
              onClick={(e) => go(e, '/blog/error-codes')}
              className="rounded-[16px] bg-surface-card border border-line p-6 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors"
            >
              <div className="space-y-2">
                <div className="font-mono text-xs font-semibold text-accent-soft tabular-nums">
                  {publishedErrorCount} Published Faults
                </div>
                <h3 className="text-lg font-bold text-ink">Error Code Reference</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Look up dashboard fault numbers and estimated repair remedies before booking.
                </p>
              </div>
              <span className="text-xs font-semibold text-accent-soft">Browse Faults →</span>
            </a>

            <a
              href="/blog/p-settings"
              onClick={(e) => go(e, '/blog/p-settings')}
              className="rounded-[16px] bg-surface-card border border-line p-6 flex flex-col justify-between gap-4 hover:border-line-strong transition-colors"
            >
              <div className="space-y-2">
                <div className="font-mono text-xs font-semibold text-accent-soft tabular-nums">
                  {totalPSettingCodes} Firmware Registers
                </div>
                <h3 className="text-lg font-bold text-ink">Display P-Settings</h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Verified wheel-size, voltage-cutoff, and unlock tables across{' '}
                  {P_SETTINGS_CATALOG.length} display families.
                </p>
              </div>
              <span className="text-xs font-semibold text-accent-soft">Open Registers →</span>
            </a>
          </div>
        </div>

        {latestPosts.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestPosts.map((post) => (
              <a
                key={post.id}
                href={`/blog/${post.slug}`}
                onClick={(e) => go(e, `/blog/${post.slug}`)}
                className="rounded-[14px] bg-surface-card border border-line p-5 hover:border-line-strong transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {BLOG_CATEGORY_META[post.category].label} · {formatBlogDate(post.publishedAt)}
                  </div>
                  <h3 className="text-sm font-bold text-ink line-clamp-2">{post.title}</h3>
                  <p className="text-xs text-ink-secondary line-clamp-2">{post.summary}</p>
                </div>
                <span className="text-xs font-semibold text-accent-soft">Read Guide →</span>
              </a>
            ))}
          </div>
        )}

        {homeSnippets.length > 0 && (
          <div className="rounded-[16px] bg-surface-card border border-line p-6 space-y-5">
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

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </section>
  );
}
