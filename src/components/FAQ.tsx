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
      className="scroll-mt-24 pt-10 border-t border-white/10"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.48fr] gap-8 lg:gap-12 items-start">
        {/* Left Editorial Summary Column */}
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-xs tracking-wider text-[#A1A1AA]">
              Frequently Asked Questions
            </p>
            <h2
              id="faq-section-heading"
              className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-[#F4F4F0] [text-wrap:balance]"
            >
              Repair times, pricing, and warranty — answered plainly.
            </h2>
            <p className="text-sm text-[#B4B4BC] leading-relaxed max-w-[46ch]">
              Everything you need to know before booking a mobile visit across Seattle—from
              on-site turnaround times to transparent labor rates and workmanship protection.
            </p>
          </div>

          {/* Key At-a-Glance Reference Metrics (Hairline Table, Zero Pills) */}
          <dl className="rounded-[18px] bg-[#131316] border border-white/10 divide-y divide-white/10">
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#A1A1AA]">Dispatch &amp; travel fee</dt>
              <dd className="font-mono text-xs font-semibold text-[#F4F4F0] tabular-nums">
                $0
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#A1A1AA]">General labor rate</dt>
              <dd className="font-mono text-xs font-semibold text-[#F4F4F0] tabular-nums">
                ${settings.hourlyRate}/hour
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#A1A1AA]">Workmanship warranty</dt>
              <dd className="font-mono text-xs font-semibold text-[#F4F4F0] tabular-nums">
                {settings.warrantyDays} days
              </dd>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="text-xs text-[#A1A1AA]">Mobile service hours</dt>
              <dd className="font-mono text-xs font-semibold text-[#F4F4F0] text-right tabular-nums">
                {settings.hoursShort}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/book"
              onClick={(e) => handleRouteLink(e, '/book')}
              className="min-h-[42px] px-5 py-2 rounded-[12px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Schedule Mobile Repair
            </a>
            <a
              href="/warranty"
              onClick={(e) => handleRouteLink(e, '/warranty')}
              className="min-h-[42px] px-4 py-2 rounded-[12px] border border-white/15 hover:bg-white/8 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Full Warranty Policy
              <ArrowRight className="w-3.5 h-3.5 text-[#A1A1AA]" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right Interactive Filter + Accordion Column */}
        <div className="space-y-4">
          {/* Interactive Topic Filter Tabs */}
          <div
            role="group"
            aria-label="Filter FAQ by topic"
            className="flex items-center gap-1 p-1 rounded-[12px] bg-[#131316] border border-white/10 w-full sm:w-fit overflow-x-auto"
          >
            {FAQ_CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectCategory(category.id)}
                  className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8452C] ${
                    isActive
                      ? 'bg-[#F4F4F0] text-[#121214]'
                      : 'text-[#B4B4BC] hover:text-[#F4F4F0]'
                  }`}
                >
                  {category.label}{' '}
                  <span
                    className={`font-mono text-[11px] tabular-nums ml-0.5 sm:ml-1 ${
                      isActive ? 'text-[#52525B]' : 'text-[#71717A]'
                    }`}
                  >
                    {counts[category.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Hairline-Divided Accordion List */}
          <div className="rounded-[20px] bg-[#131316] border border-white/10 divide-y divide-white/10 overflow-hidden">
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
                      className="w-full min-h-[60px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#E8452C]"
                    >
                      <span className="space-y-1 min-w-0">
                        <span className="block font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                          {item.index} · {item.topicLabel}
                        </span>
                        <span className="block text-sm sm:text-[15px] font-semibold text-[#F4F4F0] leading-snug">
                          {item.question}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-[#A1A1AA] transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#E8452C]' : ''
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
                      <p className="text-sm text-[#C4C4CC] leading-relaxed max-w-[66ch]">
                        {item.answer}
                      </p>
                      {item.actionRoute && item.actionLabel && (
                        <div>
                          <a
                            href={item.actionRoute}
                            onClick={(e) => handleRouteLink(e, item.actionRoute!)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F4F4F0] hover:text-[#E8452C] transition-colors whitespace-nowrap"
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
