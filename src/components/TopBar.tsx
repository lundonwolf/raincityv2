import { useState, type MouseEvent } from 'react';
import { Menu, X } from 'lucide-react';
import type { SiteSettings } from '../data/scooterData';
import { isBlogRoute, type AppRoute } from '../types/routes';

interface TopBarProps {
  currentRoute: AppRoute;
  selectedCount: number;
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

const NAV_LINKS: { route: AppRoute; label: string; matchRoutes?: AppRoute[] }[] = [
  { route: '/pricing', label: 'Pricing' },
  { route: '/blog', label: 'Blog' },
  { route: '/reviews', label: 'Reviews' },
  { route: '/account', label: 'My Account' },
  { route: '/warranty', label: 'Policies', matchRoutes: ['/warranty', '/terms', '/privacy'] },
];

const CLOSED_NAV_LINKS: { route: AppRoute; label: string; matchRoutes?: AppRoute[] }[] = [
  { route: '/', label: 'Closure Notice' },
  { route: '/blog', label: 'Blog' },
  { route: '/warranty', label: 'Policies', matchRoutes: ['/warranty', '/terms', '/privacy'] },
];

export function TopBar({ currentRoute, selectedCount, settings, onNavigate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isReframeSpatial = settings.layoutArchitecture === 'reframe-spatial';
  const isClosedMode = Boolean(settings.maintenanceMode) && currentRoute !== '/admin';
  const visibleNavLinks = isClosedMode ? CLOSED_NAV_LINKS : NAV_LINKS;

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    setMobileOpen(false);
    if (route === '/' && currentRoute === '/' && isReframeSpatial) {
      window.dispatchEvent(new CustomEvent('rcs-reframe-fly-origin'));
      return;
    }
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 pt-2.5 sm:pt-3.5 px-3 sm:px-6 pointer-events-none">
      <div
        className={`pointer-events-auto mx-auto h-13.5 px-4 sm:px-6 flex items-center justify-between gap-3 md:gap-8 ${
          isReframeSpatial
            ? 'max-w-[1380px] rounded-[10px] os-glass-bar'
            : 'max-w-[1280px] h-14 rounded-[12px] os-glass-bar'
        }`}
      >
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="font-brand text-base sm:text-lg font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 hover:text-accent-soft transition-colors"
        >
          {settings.businessName}
        </a>

        {/* Zone 2: Single-line page links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium"
        >
          {visibleNavLinks.map((link) => {
            const isActive = link.matchRoutes
              ? link.matchRoutes.includes(currentRoute)
              : link.route === '/blog'
                ? isBlogRoute(currentRoute)
                : currentRoute === link.route;
            return (
              <a
                key={link.route}
                href={link.route}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleLinkClick(e, link.route)}
                className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                  isActive
                    ? 'text-ink after:content-[""] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-accent'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {!isClosedMode && (
            <a
              href="/book"
              onClick={(e) => handleLinkClick(e, '/book')}
              className="os-cta-glow min-h-[38px] px-3.5 sm:px-4 py-2 rounded-[8px] text-xs sm:text-sm font-medium inline-flex items-center justify-center whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="sm:hidden">
                {selectedCount > 0 ? `Book (${selectedCount})` : 'Book'}
              </span>
              <span className="hidden sm:inline">
                {selectedCount > 0 ? `Book Repair (${selectedCount})` : 'Book Repair'}
              </span>
            </a>
          )}

          {isClosedMode && (
            <span className="hidden md:inline-flex font-mono text-xs text-ink-muted whitespace-nowrap">
              Temporarily closed
            </span>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden os-glass-control min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[8px] text-ink cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Floating Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden pointer-events-auto max-w-[1280px] mx-auto mt-2 rounded-[12px] os-glass-bar px-5 py-2 flex flex-col divide-y divide-line"
        >
          {!isClosedMode && (
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className={`min-h-[44px] flex items-center text-sm font-medium ${
                currentRoute === '/' ? 'text-accent-soft' : 'text-ink'
              }`}
            >
              Home & Cockpit
            </a>
          )}
          {visibleNavLinks.map((link) => {
            const isActive = link.matchRoutes
              ? link.matchRoutes.includes(currentRoute)
              : link.route === '/blog'
                ? currentRoute === '/blog'
                : currentRoute === link.route;
            return (
              <a
                key={link.route}
                href={link.route}
                onClick={(e) => handleLinkClick(e, link.route)}
                className={`min-h-[44px] flex items-center text-sm font-medium ${
                  isActive ? 'text-accent-soft' : 'text-ink'
                }`}
              >
                {link.label}
              </a>
            );
          })}
          <a
            href="/blog/error-codes"
            onClick={(e) => handleLinkClick(e, '/blog/error-codes')}
            className={`min-h-[44px] flex items-center text-sm font-medium ${
              currentRoute === '/blog/error-codes' ? 'text-accent-soft' : 'text-ink-secondary'
            }`}
          >
            Error Code Database
          </a>
          <a
            href="/blog/p-settings"
            onClick={(e) => handleLinkClick(e, '/blog/p-settings')}
            className={`min-h-[44px] flex items-center text-sm font-medium ${
              currentRoute === '/blog/p-settings' ? 'text-accent-soft' : 'text-ink-secondary'
            }`}
          >
            P-Settings Guide
          </a>
          <a
            href="/blog/disassembly-guides"
            onClick={(e) => handleLinkClick(e, '/blog/disassembly-guides')}
            className={`min-h-[44px] flex items-center text-sm font-medium ${
              currentRoute === '/blog/disassembly-guides' ? 'text-accent-soft' : 'text-ink-secondary'
            }`}
          >
            Disassembly Guides
          </a>
        </nav>
      )}
    </header>
  );
}
