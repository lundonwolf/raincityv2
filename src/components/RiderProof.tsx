import { ArrowRight } from 'lucide-react';
import type { CodeSnippetRecord, SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import { CodeSnippetMount } from './CodeSnippetMount';

interface RiderProofProps {
  settings: SiteSettings;
  codeSnippets: CodeSnippetRecord[];
  onNavigate: (route: AppRoute) => void;
}

export function RiderProof({ settings, codeSnippets, onNavigate }: RiderProofProps) {
  const brandCount = settings.supportedBrands.length;
  const reviewSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'reviews_section');
  const metrics = [
    { value: '$0 upfront', label: 'to reserve' },
    { value: `${settings.warrantyDays}-day`, label: 'workmanship warranty' },
    { value: `$${settings.hourlyRate}/hr`, label: 'general labor' },
    { value: `${brandCount}+ brands`, label: 'serviced' },
  ];

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="py-10 sm:py-14"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <p className="font-mono text-xs font-medium tracking-wider text-accent-soft">
              {settings.reviewsEyebrow}
            </p>
            <h1
              id="reviews-heading"
              className="text-3xl sm:text-5xl font-semibold tracking-tight text-ink [text-wrap:balance]"
            >
              {settings.reviewsHeadline}
            </h1>
          </div>

          <p className="text-sm text-ink-secondary max-w-md leading-relaxed">
            {settings.reviewsIntro}
          </p>
        </div>

        {/* Compact Single-Line Service Terms Strip */}
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2.5 py-4 border-y border-line">
          {metrics.map((metric) => (
            <div key={metric.label} className="inline-flex items-baseline gap-2">
              <span className="font-dot text-lg font-bold text-ink tabular-nums">
                {metric.value}
              </span>
              <span className="text-xs text-ink-muted">{metric.label}</span>
            </div>
          ))}
        </div>

        {/* Dynamic Live Reviews Embed Snippets (managed in Admin → Code Snippets) */}
        {reviewSnippets.length > 0 && (
          <div className="cockpit-panel rounded-[16px] p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
              <div className="space-y-0.5">
                <div className="font-mono text-xs text-ink-muted">
                  {settings.reviewsWidgetKicker}
                </div>
                <h2 className="text-lg sm:text-xl font-semibold text-ink">
                  {settings.reviewsWidgetHeading}
                </h2>
              </div>
            </div>

            <div className="space-y-5">
              {reviewSnippets.map((snippet) => (
                <CodeSnippetMount
                  key={snippet.id}
                  snippet={snippet}
                  dockFloatingWidgets
                  surface="light"
                />
              ))}
            </div>
          </div>
        )}

        {/* Supported Brands & Bottom Action Strip */}
        <div className="cockpit-panel rounded-[14px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <span className="font-mono text-xs font-medium text-ink-muted block">
              Common Makes Serviced
            </span>
            <p className="text-sm text-ink-secondary leading-relaxed">
              {settings.supportedBrands.join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/warranty')}
              className="os-glass-control min-h-[42px] px-4 py-2 rounded-[8px] text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
            >
              Read Warranty Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="os-cta-glow min-h-[42px] px-4 py-2 rounded-[8px] text-xs font-semibold text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              Book Repair
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

