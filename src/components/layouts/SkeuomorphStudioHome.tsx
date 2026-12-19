import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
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
import {
  calculateRepairEstimate,
  formatDuration,
  formatServicePrice,
} from '../../utils/repairCalculator';
import { isLightThemePaletteId } from '../../utils/themePalettes';
import { CodeSnippetMount } from '../CodeSnippetMount';
import { FAQ } from '../FAQ';
import { SafeImage } from '../SafeImage';

interface SkeuomorphStudioHomeProps {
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

const FOLIO_TABS: ReadonlyArray<{ id: ServiceCategory; label: string }> = [
  { id: 'all', label: 'All Bench Jobs' },
  { id: 'packages', label: 'Tune-Ups' },
  { id: 'standup', label: 'Tires & Brakes' },
  { id: 'electrical', label: 'Battery & BMS' },
  { id: 'mobility', label: 'Mobility' },
];

export function SkeuomorphStudioHome({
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
}: SkeuomorphStudioHomeProps) {
  const [faultIndex, setFaultIndex] = useState(0);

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

  const publishedFaults = useMemo(
    () => errorCodes.filter((item) => item.status === 'published').slice(0, 16),
    [errorCodes],
  );

  const activeFault =
    publishedFaults.length > 0
      ? publishedFaults[faultIndex % publishedFaults.length]
      : undefined;

  const recentPosts = useMemo(
    () => filterBlogPosts(blogPosts, { status: 'published' }).slice(0, 3),
    [blogPosts],
  );

  const heroSnippets = useMemo(
    () => getEnabledSnippetsForPlacement(codeSnippets, 'home_section'),
    [codeSnippets],
  );

  const heroImageSrc = resolveHeroImageSrc(settings.heroImageUrl);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  const stepFault = (delta: number) => {
    if (publishedFaults.length === 0) return;
    setFaultIndex((prev) => (prev + delta + publishedFaults.length) % publishedFaults.length);
  };

  return (
    <div data-testid="skeuomorph-studio-home" className="pb-16 pt-6 sm:pt-10">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 space-y-10">
        {/* Stitched Saddle-Leather Mechanic Folio Binder */}
        <section className="relative rounded-[22px] bg-gradient-to-b from-[#6B462B] via-[#56361F] to-[#432916] p-3 sm:p-4 shadow-[0_24px_48px_-16px_rgba(32,18,8,0.52),inset_0_1px_1px_rgba(255,228,196,0.35)] border border-[#321D0E]">
          {/* Stitched Thread Inner Frame */}
          <div className="relative rounded-[16px] border-2 border-dashed border-[#D8B384]/55 p-4 sm:p-7 lg:p-8 bg-gradient-to-b from-[#F4EDE1] to-[#E8DEC9] text-[#231A12] shadow-[inset_0_2px_6px_rgba(35,22,10,0.22)]">
            {/* Four Brushed-Brass Corner Rivets */}
            <span
              aria-hidden="true"
              className="hidden sm:block absolute top-3 left-3 w-3 h-3 rounded-full bg-gradient-to-br from-[#F4D99B] to-[#966C28] border border-[#5E4114] shadow-sm"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute top-3 right-3 w-3 h-3 rounded-full bg-gradient-to-br from-[#F4D99B] to-[#966C28] border border-[#5E4114] shadow-sm"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute bottom-3 left-3 w-3 h-3 rounded-full bg-gradient-to-br from-[#F4D99B] to-[#966C28] border border-[#5E4114] shadow-sm"
            />
            <span
              aria-hidden="true"
              className="hidden sm:block absolute bottom-3 right-3 w-3 h-3 rounded-full bg-gradient-to-br from-[#F4D99B] to-[#966C28] border border-[#5E4114] shadow-sm"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#6E4A26]">
                    {settings.heroEyebrow} · Greater Seattle · $0 Travel Fee
                  </div>
                  <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#231A12] leading-[1.1] [text-wrap:balance]">
                    {settings.heroHeadline}
                  </h1>
                  <p className="text-base text-[#463729] leading-relaxed max-w-[60ch]">
                    {settings.heroSubcopy}
                  </p>
                </div>

                {/* Engraved Brushed-Brass Specification Plate */}
                <div className="rounded-xl bg-gradient-to-b from-[#EFE0BA] via-[#DEC68E] to-[#C8AA6B] border border-[#8E6D31] p-4 shadow-[inset_0_1px_0_rgba(255,250,235,0.85),0_3px_8px_rgba(44,28,12,0.16)] grid grid-cols-3 gap-4">
                  <div>
                    <div className="text-[11px] font-medium text-[#5A4219]">Doorstep Travel</div>
                    <div className="text-lg font-bold text-[#231908] tabular-nums">$0 Fee</div>
                  </div>
                  <div className="border-x border-[#9E7D3F]/45 px-3">
                    <div className="text-[11px] font-medium text-[#5A4219]">Bench Rate</div>
                    <div className="text-lg font-bold text-[#231908] tabular-nums">
                      ${settings.hourlyRate}/hr
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-[#5A4219]">Workmanship</div>
                    <div className="text-lg font-bold text-[#231908] tabular-nums">
                      {settings.warrantyDays} Days
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/book')}
                    className="px-6 py-3 rounded-xl text-sm font-semibold text-[#FFFDF9] bg-gradient-to-b from-[#B9561D] to-[#8C3B0E] border border-[#5D2506] shadow-[inset_0_1px_0_rgba(255,214,184,0.5),0_4px_10px_rgba(58,24,6,0.3)] active:translate-y-[1px] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{settings.heroPrimaryCta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/pricing')}
                    className="px-5 py-3 rounded-xl text-sm font-semibold text-[#2A1E13] bg-gradient-to-b from-[#FBF7EE] to-[#DFD3BC] border border-[#A69478] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_5px_rgba(35,24,12,0.14)] active:translate-y-[1px] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {settings.heroSecondaryCta}
                  </button>
                </div>
              </div>

              {/* Framed Leather-Matte Workshop Photograph */}
              <div className="lg:col-span-5 flex flex-col">
                <div className="flex-1 rounded-xl p-2.5 bg-[#D8CBB3] border border-[#A59376] shadow-[inset_0_2px_6px_rgba(45,31,16,0.28)] flex flex-col">
                  <div className="relative flex-1 min-h-[250px] rounded-lg overflow-hidden border border-[#7D6B51]">
                    <SafeImage
                      src={heroImageSrc}
                      fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                      alt={settings.heroImageAlt}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 text-[#FAF5EB]">
                      <div className="text-xs text-[#E8D9BE]">
                        {settings.studioKicker} · {settings.hoursShort}
                      </div>
                      <div className="text-sm font-semibold mt-0.5 leading-snug">
                        {settings.studioHeadline}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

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

        {/* Main Worktable: Tactile Rocker Switchboard + Yellow Ruled Legal-Pad Work Order */}
        <section
          aria-labelledby="skeuomorph-switchboard-heading"
          className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start"
        >
          {/* Left 7 Cols: Brushed-Aluminum & Bakelite Service Toggle Board */}
          <div className="lg:col-span-7 rounded-[18px] bg-gradient-to-b from-[#EDE4D3] to-[#DED2BC] border border-[#AD9C80] p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_12px_28px_-12px_rgba(40,26,12,0.24)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#BFB097] pb-4">
              <div>
                <h2
                  id="skeuomorph-switchboard-heading"
                  className="text-2xl font-bold text-[#231A12]"
                >
                  Service Toggle Switchboard
                </h2>
                <p className="text-xs text-[#5B4836] mt-0.5">
                  Flip any physical toggle switch to add or remove a job on your work order pad.
                </p>
              </div>
            </div>

            {/* Physical Beveled Folder Tabs */}
            <div
              role="tablist"
              aria-label="Filter workshop jobs"
              className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#CBC0AA] border border-[#A5967C] shadow-[inset_0_2px_4px_rgba(35,24,12,0.22)]"
            >
              {FOLIO_TABS.map((tab) => {
                const selected = activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => onSelectCategory(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                      selected
                        ? 'bg-gradient-to-b from-[#FFFDF8] to-[#EAE0CE] text-[#231A12] border border-[#968468] shadow-[0_2px_4px_rgba(35,24,12,0.18),inset_0_1px_0_#FFFFFF]'
                        : 'text-[#4F3F2F] hover:text-[#231A12]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tactile Service Rows with Physical Rocker Switches */}
            <div className="space-y-3">
              {visibleServices.map((service) => {
                const isSelected = selectedServiceIds.includes(service.id);
                return (
                  <div
                    key={service.id}
                    className={`rounded-xl p-4 border transition-colors ${
                      isSelected
                        ? 'bg-gradient-to-b from-[#FBF6EB] to-[#EFE5D1] border-[#9F4E1C] shadow-[inset_0_1px_0_#FFFFFF,0_3px_8px_rgba(52,32,12,0.12)]'
                        : 'bg-gradient-to-b from-[#F7F1E5] to-[#E9DFCC] border-[#B6A58A] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs text-[#65503B]">
                          {service.index}. {service.categoryLabel} · Est.{' '}
                          <span className="tabular-nums">
                            {formatDuration(service.durationMinutes)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#231A12] leading-snug">
                          {service.title}
                        </h3>
                        <p className="text-xs text-[#4A3A2C] leading-relaxed">
                          {service.summary}
                        </p>
                        {onInspectService && (
                          <button
                            type="button"
                            onClick={() => onInspectService(service.id)}
                            className="text-xs font-semibold text-[#8E3F10] hover:underline pt-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Inspect Checklist →
                          </button>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span className="text-sm font-bold text-[#231A12] font-mono tabular-nums">
                          {formatServicePrice(service)}
                        </span>

                        {/* Physical Brushed-Metal Rocker Toggle Switch */}
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={`${isSelected ? 'Remove' : 'Add'} ${service.title}`}
                          onClick={() => onToggleService(service.id)}
                          className={`relative w-20 h-9 rounded-full px-2 border flex items-center justify-between cursor-pointer transition-colors shadow-[inset_0_2px_4px_rgba(25,16,8,0.35)] ${
                            isSelected
                              ? 'bg-[#9E4311] border-[#662907]'
                              : 'bg-[#BFB29B] border-[#8F816A]'
                          }`}
                        >
                          <span
                            className={`text-[10px] font-mono font-bold whitespace-nowrap transition-opacity ${
                              isSelected ? 'text-[#FFEAD8] opacity-100' : 'opacity-0 select-none'
                            }`}
                          >
                            ON
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold whitespace-nowrap transition-opacity ${
                              isSelected ? 'opacity-0 select-none' : 'text-[#3F3326] opacity-100'
                            }`}
                          >
                            OFF
                          </span>
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute top-0.5 left-1 w-7 h-7 rounded-full bg-gradient-to-b from-[#FFFFFF] via-[#E8E2D6] to-[#C7BFAE] border border-[#7A6E5B] shadow-[0_2px_4px_rgba(0,0,0,0.35),inset_0_1px_0_#FFFFFF] transition-transform duration-150 ${
                              isSelected ? 'translate-x-11' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 Cols: Yellow Ruled Legal-Pad Work Order Sheet */}
          <aside
            aria-label="Live work order estimate pad"
            className="lg:col-span-5 rounded-[14px] overflow-hidden border border-[#C6B173] shadow-[0_16px_34px_-14px_rgba(42,28,10,0.32)] bg-[#FFF8D6] text-[#241C11]"
          >
            {/* Dark Leather Clipboard / Perforated Binding Strip */}
            <div className="bg-gradient-to-b from-[#5A3921] to-[#3E2614] px-5 py-3.5 text-[#F6EBDC] border-b-2 border-dashed border-[#C9A679]/60 flex items-center justify-between gap-3">
              <span className="text-xs font-mono font-semibold tracking-wide whitespace-nowrap">
                WORK ORDER PAD · SEA-MOBILE
              </span>
              <span className="text-xs font-mono text-[#E3C8A4] tabular-nums whitespace-nowrap">
                {estimate.selectedServices.length} ITEMS
              </span>
            </div>

            {/* Ruled Legal Paper Body */}
            <div className="p-6 space-y-5 bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_27px,rgba(98,154,209,0.26)_28px)]">
              <div className="flex items-baseline justify-between gap-3 border-b border-[#D8C58E] pb-3">
                <div>
                  <h3 className="text-xl font-bold text-[#231A12]">
                    Doorstep Repair Ticket
                  </h3>
                  <p className="text-xs text-[#615035]">
                    Greater Seattle · Pay only after completion
                  </p>
                </div>
                <span className="text-xs font-mono text-[#6E5938] tabular-nums">
                  Est. {formatDuration(estimate.estimatedMinutes)}
                </span>
              </div>

              {estimate.selectedServices.length === 0 ? (
                <p className="text-sm text-[#615035] py-4">
                  No switches engaged yet. Flip any toggle on the switchboard to itemize your
                  repair ticket.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {estimate.selectedServices.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-baseline justify-between gap-3 text-sm"
                    >
                      <span className="font-medium text-[#231A12]">{item.title}</span>
                      <span className="font-mono font-semibold text-[#231A12] tabular-nums whitespace-nowrap shrink-0">
                        {formatServicePrice(item)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="border-t border-[#C9B57C] pt-3 space-y-1.5 text-xs text-[#57472E]">
                <div className="flex items-center justify-between">
                  <span>Seattle Mobile Van Travel</span>
                  <span className="font-mono font-semibold text-[#231A12] tabular-nums">
                    $0.00
                  </span>
                </div>
                <div className="flex items-center justify-between text-base font-bold text-[#231A12] pt-1">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums">{estimate.estimatedLaborLabel}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="w-full py-3 px-5 rounded-xl text-sm font-semibold text-[#FFFDF9] bg-gradient-to-b from-[#B9561D] to-[#8C3B0E] border border-[#5D2506] shadow-[inset_0_1px_0_rgba(255,214,184,0.5),0_4px_10px_rgba(58,24,6,0.28)] active:translate-y-[1px] cursor-pointer whitespace-nowrap"
              >
                Schedule Doorstep Mechanic →
              </button>
            </div>
          </aside>
        </section>

        {/* Recessed Amber-Backlit Bench Multimeter & Field Notes */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
          <div className="lg:col-span-7 rounded-[18px] bg-gradient-to-b from-[#3A352F] to-[#26221E] text-[#F5EFE4] p-6 border border-[#171411] shadow-[0_16px_32px_-14px_rgba(22,16,10,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#FAF4E8]">
                  Bench Fault Multimeter
                </h2>
                <p className="text-xs text-[#BFB5A5]">
                  Step through {errorCodes.length} indexed scooter fault codes
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous fault code"
                  onClick={() => stepFault(-1)}
                  className="p-2 rounded-lg bg-gradient-to-b from-[#524B43] to-[#38332D] border border-[#1E1B17] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-110 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 text-[#F5EFE4]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next fault code"
                  onClick={() => stepFault(1)}
                  className="p-2 rounded-lg bg-gradient-to-b from-[#524B43] to-[#38332D] border border-[#1E1B17] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-110 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 text-[#F5EFE4]" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Recessed Backlit Amber LCD Readout Cavity */}
            {activeFault && (
              <div className="rounded-xl bg-gradient-to-b from-[#D79B30] to-[#BF821B] text-[#1D1304] p-5 border-2 border-[#181512] shadow-[inset_0_3px_10px_rgba(28,16,2,0.45)] space-y-2">
                <div className="flex items-baseline justify-between gap-3 font-mono">
                  <span className="text-2xl font-bold tabular-nums">
                    CODE {activeFault.code}
                  </span>
                  <span className="text-xs font-semibold">
                    {activeFault.brand} · {activeFault.subsystem}
                  </span>
                </div>
                <div className="text-base font-bold">{activeFault.title}</div>
                <p className="text-xs leading-relaxed text-[#2C1D06]">
                  {activeFault.fixGuide}
                </p>
                <div className="pt-1 flex items-center justify-between text-xs font-mono font-semibold border-t border-[#8D5D0B]/40">
                  <span>Est. Repair: {activeFault.estimatedRepair}</span>
                  <a
                    href="/blog"
                    onClick={(e) => handleLinkClick(e, '/blog')}
                    className="underline"
                  >
                    Full Manual →
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-[18px] bg-gradient-to-b from-[#F4EDE1] to-[#E7DCC7] border border-[#B3A184] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] flex flex-col justify-between gap-5 text-[#231A12]">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[#231A12]">Shop Logbook Notes</h2>
              <div className="divide-y divide-[#C8B99E]">
                {recentPosts.map((post) => (
                  <article key={post.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="text-xs text-[#65503B]">
                      {post.category} · {formatBlogDate(post.publishedAt)}
                    </div>
                    <h3 className="text-sm font-bold leading-snug">
                      <a
                        href={`/blog/${post.slug}`}
                        onClick={(e) => handleLinkClick(e, `/blog/${post.slug}`)}
                        className="hover:text-[#9F430E]"
                      >
                        {post.title}
                      </a>
                    </h3>
                  </article>
                ))}
              </div>
            </div>

            <div className="text-xs text-[#594633] border-t border-[#C8B99E] pt-3">
              Servicing {settings.supportedBrands.slice(0, 7).join(' · ')}
            </div>
          </div>
        </section>

        <FAQ settings={settings} services={services} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
