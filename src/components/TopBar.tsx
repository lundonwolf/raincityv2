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

export function TopBar({ currentRoute, selectedCount, settings, onNavigate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header
      className="sticky top-0 z-40 h-16 backdrop-blur-md border-b border-[#E2EEFF]/10"
      style={{ backgroundColor: 'var(--cockpit-nav-bg)' }}
    >
      <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-3 md:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="font-dot text-base sm:text-xl font-bold tracking-tight text-[#EEF4FF] whitespace-nowrap shrink-0 hover:text-white transition-colors"
        >
          {settings.businessName}
        </a>

        {/* Zone 2: Single-line page links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#94A3B8]"
        >
          {NAV_LINKS.map((link) => {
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
                className={`whitespace-nowrap shrink-0 py-1 transition-colors underline-offset-4 ${
                  isActive
                    ? 'text-[#EEF4FF] underline decoration-accent decoration-2'
                    : 'hover:text-[#EEF4FF] hover:underline decoration-accent'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a
            href="/book"
            onClick={(e) => handleLinkClick(e, '/book')}
            className="min-h-[40px] px-3 sm:px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center whitespace-nowrap shrink-0 shadow-[0_0_16px_rgba(var(--cockpit-accent-rgb),0.3)] transition-colors cursor-pointer"
          >
            <span className="sm:hidden">
              {selectedCount > 0 ? `Book (${selectedCount})` : 'Book'}
            </span>
            <span className="hidden sm:inline">
              {selectedCount > 0 ? `Book Repair (${selectedCount})` : 'Book Repair'}
            </span>
          </a>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border border-[#E2EEFF]/15 text-[#EEF4FF] hover:bg-white/10 transition-colors cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden bg-canvas-elevated border-b border-[#E2EEFF]/10 px-5 py-4 flex flex-col gap-1"
        >
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className={`min-h-[44px] flex items-center text-base font-medium border-b border-white/5 ${
              currentRoute === '/' ? 'text-accent-soft' : 'text-[#E2E8F0]'
            }`}
          >
            Home & Cockpit
          </a>
          {NAV_LINKS.map((link) => {
            const isActive = link.matchRoutes
              ? link.matchRoutes.includes(currentRoute)
              : link.route === '/blog'
                ? isBlogRoute(currentRoute)
                : currentRoute === link.route;
            return (
              <a
                key={link.route}
                href={link.route}
                onClick={(e) => handleLinkClick(e, link.route)}
                className={`min-h-[44px] flex items-center text-base font-medium border-b border-white/5 last:border-b-0 ${
                  isActive ? 'text-accent-soft' : 'text-[#E2E8F0]'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
