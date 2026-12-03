import type { MouseEvent } from 'react';
import type { SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { formatPhoneHref } from '../utils/phoneLinks';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const phoneHref = formatPhoneHref(settings.phoneDisplay);

  const go = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="border-t border-[#E2EEFF]/10 bg-canvas py-12">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <div className="space-y-2.5">
          <a
            href="/"
            onClick={(e) => go(e, '/')}
            className="inline-block font-dot text-lg font-bold tracking-tight text-[#EEF4FF] hover:text-white transition-colors"
          >
            {settings.businessName}
          </a>
          <p className="text-xs text-[#94A3B8] leading-relaxed max-w-xs">
            {settings.footerNote.trim()
              ? settings.footerNote
              : `${settings.tagline} ${settings.hoursShort}.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 text-xs">
          <nav aria-label="Footer site navigation" className="space-y-2.5">
            <div className="font-mono text-[11px] text-[#64748B]">NAVIGATION</div>
            <div className="flex flex-col gap-2 text-[#94A3B8]">
              <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[#EEF4FF]">
                Home & Cockpit
              </a>
              <a href="/pricing" onClick={(e) => go(e, '/pricing')} className="hover:text-[#EEF4FF]">
                Pricing & Services
              </a>
              <a href="/reviews" onClick={(e) => go(e, '/reviews')} className="hover:text-[#EEF4FF]">
                Reviews
              </a>
              <a href="/book" onClick={(e) => go(e, '/book')} className="hover:text-[#EEF4FF]">
                Book Repair
              </a>
              <a href="/account" onClick={(e) => go(e, '/account')} className="hover:text-[#EEF4FF]">
                My Account
              </a>
            </div>
          </nav>

          <nav aria-label="Policy and admin links" className="space-y-2.5">
            <div className="font-mono text-[11px] text-[#64748B]">POLICIES & ADMIN</div>
            <div className="flex flex-col gap-2 text-[#94A3B8]">
              <a href="/warranty" onClick={(e) => go(e, '/warranty')} className="hover:text-[#EEF4FF]">
                Warranty & Returns
              </a>
              <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-[#EEF4FF]">
                Terms of Service
              </a>
              <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-[#EEF4FF]">
                Privacy Policy
              </a>
              <a href="/admin" onClick={(e) => go(e, '/admin')} className="hover:text-accent-soft">
                Admin Console
              </a>
            </div>
          </nav>
        </div>

        <div className="flex flex-col md:items-end gap-1.5 text-xs font-mono text-[#94A3B8]">
          <a href={phoneHref} className="text-[#EEF4FF] hover:text-accent-soft transition-colors">
            {settings.phoneDisplay}
          </a>
          <a href={`mailto:${settings.email}`} className="hover:text-[#EEF4FF] transition-colors">
            {settings.email}
          </a>
          <span className="text-[11px] text-[#94A3B8]">{settings.dispatchPolicyNote}</span>
          <span className="text-[11px] text-[#64748B] pt-1">
            © {new Date().getFullYear()} {settings.businessName}
          </span>
        </div>
      </div>
    </footer>
  );
}
