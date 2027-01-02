import type { MouseEvent } from 'react';
import type { SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { formatPhoneHref } from '../utils/phoneLinks';

interface FooterProps {
  settings: SiteSettings;
  closedMode?: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({
  settings,
  closedMode = false,
  onNavigate,
}: FooterProps) {
  const phoneHref = formatPhoneHref(settings.phoneDisplay);
  const isFlatLayout =
    settings.layoutArchitecture !== 'cockpit' &&
    settings.layoutArchitecture !== 'skeuomorph-leather';

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <footer
      className={`border-t border-line py-12 text-ink ${
        isFlatLayout ? 'bg-canvas' : 'bg-surface-chrome/90 backdrop-blur-md'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <div className="space-y-3">
          <a
            href="/"
            onClick={(e) => go(e, '/')}
            className="inline-block font-brand text-lg font-semibold tracking-tight text-ink hover:text-accent-soft transition-colors"
          >
            {settings.businessName}
          </a>
          <p className="text-xs text-ink-secondary leading-relaxed max-w-xs">
            {settings.footerNote.trim()
              ? settings.footerNote
              : `${settings.tagline} ${settings.hoursShort}.`}
          </p>
        </div>

        <div className={`grid ${closedMode ? 'grid-cols-1' : 'grid-cols-2'} gap-6 text-xs`}>
          {!closedMode && (
            <nav aria-label="Footer site navigation" className="space-y-3">
              <div className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted">
                Services &amp; Account
              </div>
              <div className="flex flex-col gap-2 text-ink-secondary">
                <a href="/" onClick={(e) => go(e, '/')} className="hover:text-ink transition-colors">
                  Home
                </a>
                <a href="/pricing" onClick={(e) => go(e, '/pricing')} className="hover:text-ink transition-colors">
                  Pricing &amp; Services
                </a>
                <a href="/book" onClick={(e) => go(e, '/book')} className="hover:text-ink transition-colors">
                  Book Repair
                </a>
                <a href="/reviews" onClick={(e) => go(e, '/reviews')} className="hover:text-ink transition-colors">
                  Reviews
                </a>
                <a href="/account" onClick={(e) => go(e, '/account')} className="hover:text-ink transition-colors">
                  My Account
                </a>
              </div>
            </nav>
          )}

          <nav aria-label="Guides and policy links" className="space-y-3">
            <div className="font-mono text-[11px] font-medium tracking-[0.08em] text-ink-muted">
              Guides &amp; Policies
            </div>
            <div className="flex flex-col gap-2 text-ink-secondary">
              <a href="/blog" onClick={(e) => go(e, '/blog')} className="hover:text-ink transition-colors">
                Blog &amp; Manuals
              </a>
              <a href="/blog/error-codes" onClick={(e) => go(e, '/blog/error-codes')} className="hover:text-ink transition-colors">
                Error Code Lookup
              </a>
              <a href="/blog/p-settings" onClick={(e) => go(e, '/blog/p-settings')} className="hover:text-ink transition-colors">
                P-Settings Guide
              </a>
              <a href="/blog/disassembly-guides" onClick={(e) => go(e, '/blog/disassembly-guides')} className="hover:text-ink transition-colors">
                Disassembly Guides
              </a>
              <a href="/warranty" onClick={(e) => go(e, '/warranty')} className="hover:text-ink transition-colors">
                Warranty &amp; Returns
              </a>
              <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-ink transition-colors">
                Terms of Service
              </a>
              <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-ink transition-colors">
                Privacy Policy
              </a>
            </div>
          </nav>
        </div>

        <div className="flex flex-col md:items-end gap-2 text-xs text-ink-secondary">
          <a href={phoneHref} className="font-mono font-medium text-ink hover:text-accent-soft transition-colors">
            {settings.phoneDisplay}
          </a>
          <a href={`mailto:${settings.email}`} className="font-mono hover:text-ink transition-colors">
            {settings.email}
          </a>
          <span className="text-[11px] text-ink-muted">{settings.dispatchPolicyNote}</span>

          <span className="text-[11px] text-ink-muted pt-1">
            © {new Date().getFullYear()} {settings.businessName}
          </span>
        </div>
      </div>
    </footer>
  );
}

