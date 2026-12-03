import { useMemo, useState, type MouseEvent } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import type { ScooterService, SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import {
  buildHomepageFaqItems,
  FAQ_CATEGORIES,
  filterFaqItems,
  getFaqCategoryCounts,
  type FaqCategory,
} from '../utils/faqData';

interface FAQProps {
  settings: SiteSettings;
  services: ScooterService[];
  onNavigate: (route: AppRoute) => void;
}

export function FAQ({ settings, services, onNavigate }: FAQProps) {
  const items = useMemo(
    () => buildHomepageFaqItems(settings, services),
    [settings, services],
  );
  const counts = useMemo(() => getFaqCategoryCounts(items), [items]);

  const [activeCategory, setActiveCategory] = useState<FaqCategory>('all');
  const [openId, setOpenId] = useState<string | null>(() => items[0]?.id ?? null);

  const visibleItems = useMemo(
    () => filterFaqItems(items, activeCategory),
    [items, activeCategory],
  );

  const handleSelectCategory = (category: FaqCategory) => {
    setActiveCategory(category);
    const nextList = filterFaqItems(items, category);
    if (!nextList.some((item) => item.id === openId)) {
      setOpenId(nextList[0]?.id ?? null);
    }
  };

  const handleToggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const handleRouteLink = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-section-heading"
      className="scroll-mt-24 pt-10 border-t border-[#E2EEFF]/10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.48fr] gap-8 lg:gap-12 items-start">
        {/* Left Editorial Summary Column */}
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-xs tracking-wider text-[#94A3B8]">
              Frequently Asked Questions
            </p>
            <h2
              id="faq-section-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-[#EEF4FF] [text-wrap:balance]"
            >
              Repair times, pricing, and warranty — answered plainly.
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-[46ch]">
              Everything you need to know before booking a mobile visit across Seattle—from
              on-site turnaround times to transparent labor rates and workmanship protection.
            </p>
          </div>

          {/* Key At-a-Glance Reference Metrics (Hairline Table, Zero Pills) */}
          <dl className="cockpit-panel rounded-[18px] divide-y divide-[#E2EEFF]/10">
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#94A3B8]">Dispatch &amp; travel fee</dt>
              <dd className="font-mono text-xs font-semibold text-[#4ADE80] tabular-nums">
                $0
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#94A3B8]">General labor rate</dt>
              <dd className="font-mono text-xs font-semibold text-[#EEF4FF] tabular-nums">
                ${settings.hourlyRate}/hour
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#94A3B8]">Workmanship warranty</dt>
              <dd className="font-mono text-xs font-semibold text-[#EEF4FF] tabular-nums">
                {settings.warrantyDays} days
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#94A3B8]">Mobile service hours</dt>
              <dd className="font-mono text-xs font-semibold text-[#EEF4FF] text-right tabular-nums">
                {settings.hoursShort}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/book"
              onClick={(e) => handleRouteLink(e, '/book')}
              className="min-h-[42px] px-5 py-2 rounded-[12px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Schedule Mobile Repair
            </a>
            <a
              href="/warranty"
              onClick={(e) => handleRouteLink(e, '/warranty')}
              className="min-h-[42px] px-4 py-2 rounded-[12px] border border-[#E2EEFF]/18 bg-[#0E131D]/70 hover:bg-[#161D2B] text-xs font-semibold text-[#EEF4FF] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Full Warranty Policy
              <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right Interactive Filter + Accordion Column */}
        <div className="space-y-4">
          {/* Interactive Topic Filter Tabs */}
          <div
            role="group"
            aria-label="Filter FAQ by topic"
            className="flex items-center gap-1 p-1 rounded-[12px] cockpit-panel w-full sm:w-fit overflow-x-auto"
          >
            {FAQ_CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectCategory(category.id)}
                  className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? 'bg-accent text-white'
                      : 'text-[#94A3B8] hover:text-[#EEF4FF]'
                  }`}
                >
                  {category.label}{' '}
                  <span
                    className={`font-mono text-[11px] tabular-nums ml-0.5 sm:ml-1 ${
                      isActive ? 'text-white/80' : 'text-[#64748B]'
                    }`}
                  >
                    {counts[category.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Hairline-Divided Accordion List */}
          <div className="cockpit-panel rounded-[20px] divide-y divide-[#E2EEFF]/10 overflow-hidden">
            {visibleItems.map((item) => {
              const isOpen = openId === item.id;
              const triggerId = `faq-trigger-${item.id}`;
              const panelId = `faq-panel-${item.id}`;

              return (
                <div key={item.id}>
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => handleToggleItem(item.id)}
                      className="w-full min-h-[60px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                    >
                      <span className="space-y-1 min-w-0">
                        <span className="block font-mono text-[11px] text-[#94A3B8] tabular-nums">
                          {item.index} · {item.topicLabel}
                        </span>
                        <span className="block text-sm sm:text-[15px] font-semibold text-[#EEF4FF] leading-snug">
                          {item.question}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#94A3B8] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-accent' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>

                  {isOpen && (
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="px-5 sm:px-6 pb-5 pt-0.5 space-y-3"
                    >
                      <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-[66ch]">
                        {item.answer}
                      </p>
                      {item.actionRoute && item.actionLabel && (
                        <div>
                          <a
                            href={item.actionRoute}
                            onClick={(e) => handleRouteLink(e, item.actionRoute!)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EEF4FF] hover:text-accent-soft transition-colors whitespace-nowrap"
                          >
                            {item.actionLabel}
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
