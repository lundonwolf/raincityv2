import type { MouseEvent } from 'react';
import { Mail, Phone, X } from 'lucide-react';
import type { SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { resolveMaintenanceCopy } from '../utils/maintenanceMode';
import { formatPhoneHref } from '../utils/phoneLinks';

interface MaintenanceScreenProps {
  settings: SiteSettings;
  previewMode?: boolean;
  onExitPreview?: () => void;
  onNavigate?: (route: AppRoute) => void;
}

const EXEMPT_RESOURCE_LINKS: { route: AppRoute; label: string }[] = [
  { route: '/blog', label: 'Blog & Guides' },
  { route: '/warranty', label: 'Warranty' },
  { route: '/terms', label: 'Terms' },
  { route: '/privacy', label: 'Privacy' },
];

export function MaintenanceScreen({
  settings,
  previewMode = false,
  onExitPreview,
  onNavigate,
}: MaintenanceScreenProps) {
  const copy = resolveMaintenanceCopy(settings);
  const telHref = copy.phoneDisplay ? formatPhoneHref(copy.phoneDisplay) : '';
  const hasContactLinks = copy.showContact && (Boolean(telHref) || Boolean(copy.email));

  const handleResourceClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    if (previewMode) {
      event.preventDefault();
      return;
    }
    if (onNavigate) {
      event.preventDefault();
      onNavigate(route);
    }
  };

  return (
    <div
      data-testid={previewMode ? 'maintenance-screen-preview' : 'maintenance-screen'}
      className={`${
        previewMode ? 'fixed inset-0 z-[100] overflow-y-auto' : 'min-h-screen'
      } w-full bg-canvas text-ink flex flex-col`}
    >
      {previewMode && onExitPreview && (
        <div className="sticky top-0 z-10 w-full border-b border-line bg-surface px-4 py-2.5 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-ink-secondary">
            Preview — visitors see this page everywhere except the Blog, Policies, and /admin.
          </span>
          <button
            type="button"
            onClick={onExitPreview}
            className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] os-glass-control text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit Preview</span>
          </button>
        </div>
      )}

      <main className="flex-1 flex items-center justify-center px-6 py-16 sm:py-24">
        <article className="w-full max-w-[600px] bg-surface border border-line rounded-[16px] p-8 sm:p-12 space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-5">
            <span className="font-brand text-lg sm:text-xl font-semibold tracking-tight text-ink whitespace-nowrap">
              {copy.businessName}
            </span>
            <span className="font-mono text-xs text-ink-muted whitespace-nowrap">
              Temporarily closed
            </span>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink leading-[1.12] [text-wrap:balance]">
              {copy.headline}
            </h1>
            <p className="text-base text-ink-secondary leading-relaxed whitespace-pre-line max-w-[54ch]">
              {copy.message}
            </p>
          </div>

          {copy.returnNote && (
            <div className="border-t border-line pt-5 space-y-1">
              <div className="text-xs font-medium text-ink-muted">Expected return</div>
              <div className="text-sm sm:text-base font-medium text-ink">{copy.returnNote}</div>
            </div>
          )}

          {hasContactLinks && (
            <div className="border-t border-line pt-6 space-y-3">
              <div className="text-xs font-medium text-ink-muted">
                Questions about an existing repair?
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent transition-colors underline underline-offset-4 decoration-line hover:decoration-accent"
                  >
                    <Phone className="w-4 h-4 shrink-0 text-ink-muted" aria-hidden="true" />
                    <span className="tabular-nums">{copy.phoneDisplay}</span>
                  </a>
                )}
                {copy.email && (
                  <a
                    href={`mailto:${copy.email}`}
                    className="inline-flex items-center gap-2 text-sm font-medium text-ink hover:text-accent transition-colors underline underline-offset-4 decoration-line hover:decoration-accent"
                  >
                    <Mail className="w-4 h-4 shrink-0 text-ink-muted" aria-hidden="true" />
                    <span>{copy.email}</span>
                  </a>
                )}
              </div>
            </div>
          )}

          <nav
            aria-label="Available resources"
            className="border-t border-line pt-5 space-y-2.5"
          >
            <div className="text-xs font-medium text-ink-muted">Still available</div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              {EXEMPT_RESOURCE_LINKS.map((link) => (
                <a
                  key={link.route}
                  href={link.route}
                  onClick={(e) => handleResourceClick(e, link.route)}
                  className="text-sm font-medium text-ink-secondary hover:text-ink underline underline-offset-4 decoration-line hover:decoration-accent transition-colors whitespace-nowrap"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </nav>
        </article>
      </main>
    </div>
  );
}
