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
      className="scroll-mt-24 pt-12 border-t border-line"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[0.82fr_1.48fr] gap-8 lg:gap-12 items-start">
        {/* Left Editorial Summary Column */}
        <div className="space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-medium text-accent-soft">
              Frequently Asked Questions
            </p>
            <h2
              id="faq-section-heading"
              className="os-thin-display text-2xl sm:text-[32px] leading-tight text-ink [text-wrap:balance]"
            >
              Repair times, pricing, and warranty — answered plainly.
            </h2>
            <p className="text-sm text-ink-secondary leading-relaxed max-w-[46ch]">
              Everything you need to know before booking a mobile visit across Seattle—from
              on-site turnaround times to transparent labor rates and workmanship protection.
            </p>
          </div>

          {/* Key At-a-Glance Reference Metrics inside a Shadowed-Inset Well */}
          <dl className="surface-inset rounded-[10px] divide-y divide-line">
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <dt className="text-xs text-ink-secondary">Dispatch &amp; travel fee</dt>
              <dd className="font-mono text-xs font-semibold text-eco tabular-nums">
                $0
              </dd>
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <dt className="text-xs text-ink-secondary">General labor rate</dt>
              <dd className="font-mono text-xs font-semibold text-ink tabular-nums">
                ${settings.hourlyRate}/hour
              </dd>
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <dt className="text-xs text-ink-secondary">Workmanship warranty</dt>
              <dd className="font-mono text-xs font-semibold text-ink tabular-nums">
                {settings.warrantyDays} days
              </dd>
            </div>
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <dt className="text-xs text-ink-secondary">Mobile service hours</dt>
              <dd className="font-mono text-xs font-semibold text-ink text-right tabular-nums">
                {settings.hoursShort}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/book"
              onClick={(e) => handleRouteLink(e, '/book')}
              className="os-cta-glow min-h-[42px] px-5 py-2 rounded-[8px] text-white text-xs font-medium inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer"
            >
              Schedule Mobile Repair
            </a>
            <a
              href="/warranty"
              onClick={(e) => handleRouteLink(e, '/warranty')}
              className="os-glass-control min-h-[42px] px-4 py-2 rounded-[8px] text-xs font-medium text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Full Warranty Policy
              <ArrowRight className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right Interactive Filter + Elevated Accordion Column */}
        <div className="space-y-4">
          {/* Interactive Topic Filter Segmented Control inside a Shadowed Inset */}
          <div
            role="group"
            aria-label="Filter FAQ by topic"
            className="flex items-center gap-1 p-1.5 rounded-[9px] surface-inset w-full sm:w-fit overflow-x-auto"
          >
            {FAQ_CATEGORIES.map((category) => {
              const isActive = activeCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleSelectCategory(category.id)}
                  className={`min-h-[36px] px-2.5 sm:px-3.5 py-1.5 rounded-[6px] text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? 'bg-surface-raised text-ink border border-line shadow-2xs'
                      : 'text-ink-muted hover:text-ink border border-transparent'
                  }`}
                >
                  {category.label}{' '}
                  <span
                    className={`font-mono text-[11px] tabular-nums ml-0.5 sm:ml-1 ${
                      isActive ? 'text-accent-soft' : 'text-ink-muted/80'
                    }`}
                  >
                    {counts[category.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Hairline-Divided Elevated Accordion List */}
          <div className="os-glass rounded-[14px] divide-y divide-line overflow-hidden">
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
                      className="w-full min-h-[60px] px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-surface-inset/50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                    >
                      <span className="space-y-1 min-w-0">
                        <span className="block font-mono text-[11px] text-ink-muted tabular-nums">
                          {item.index} · {item.topicLabel}
                        </span>
                        <span className="block text-sm sm:text-[15px] font-medium text-ink leading-snug">
                          {item.question}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-ink-muted transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-accent-soft' : ''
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
                      <p className="text-sm text-ink-secondary leading-relaxed max-w-[66ch]">
                        {item.answer}
                      </p>
                      {item.actionRoute && item.actionLabel && (
                        <div>
                          <a
                            href={item.actionRoute}
                            onClick={(e) => handleRouteLink(e, item.actionRoute!)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-soft hover:text-ink transition-colors whitespace-nowrap"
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
