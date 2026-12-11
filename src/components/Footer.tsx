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
    <footer className="border-t border-white/[0.08] bg-[#060913]/75 backdrop-blur-xl py-12">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        <div className="space-y-3">
          <a
            href="/"
            onClick={(e) => go(e, '/')}
            className="inline-block font-brand text-lg font-medium tracking-tight os-text-glow hover:text-white transition-colors"
          >
            {settings.businessName}
          </a>
          <p className="text-xs font-light text-[#94A3B8] leading-relaxed max-w-xs">
            {settings.footerNote.trim()
              ? settings.footerNote
              : `${settings.tagline} ${settings.hoursShort}.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 text-xs">
          <nav aria-label="Footer site navigation" className="space-y-3">
            <div className="font-mono text-[11px] tracking-[0.14em] text-[#64748B]">NAVIGATION</div>
            <div className="flex flex-col gap-2 text-[#94A3B8] font-light">
              <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[#F4F8FF] transition-colors">
                Home & Cockpit
              </a>
              <a href="/pricing" onClick={(e) => go(e, '/pricing')} className="hover:text-[#F4F8FF] transition-colors">
                Pricing & Services
              </a>
              <a href="/blog" onClick={(e) => go(e, '/blog')} className="hover:text-[#F4F8FF] transition-colors">
                Blog & Manuals
              </a>
              <a href="/blog/error-codes" onClick={(e) => go(e, '/blog/error-codes')} className="hover:text-[#F4F8FF] transition-colors">
                Error Code Database
              </a>
              <a href="/blog/p-settings" onClick={(e) => go(e, '/blog/p-settings')} className="hover:text-[#F4F8FF] transition-colors">
                P-Settings Guide
              </a>
              <a href="/reviews" onClick={(e) => go(e, '/reviews')} className="hover:text-[#F4F8FF] transition-colors">
                Reviews
              </a>
              <a href="/book" onClick={(e) => go(e, '/book')} className="hover:text-[#F4F8FF] transition-colors">
                Book Repair
              </a>
              <a href="/account" onClick={(e) => go(e, '/account')} className="hover:text-[#F4F8FF] transition-colors">
                My Account
              </a>
            </div>
          </nav>

          <nav aria-label="Policy links" className="space-y-3">
            <div className="font-mono text-[11px] tracking-[0.14em] text-[#64748B]">POLICIES</div>
            <div className="flex flex-col gap-2 text-[#94A3B8] font-light">
              <a href="/warranty" onClick={(e) => go(e, '/warranty')} className="hover:text-[#F4F8FF] transition-colors">
                Warranty & Returns
              </a>
              <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-[#F4F8FF] transition-colors">
                Terms of Service
              </a>
              <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-[#F4F8FF] transition-colors">
                Privacy Policy
              </a>
            </div>
          </nav>
        </div>

        <div className="flex flex-col md:items-end gap-1.5 text-xs font-mono text-[#94A3B8]">
          <a href={phoneHref} className="text-[#F4F8FF] hover:text-accent-soft transition-colors">
            {settings.phoneDisplay}
          </a>
          <a href={`mailto:${settings.email}`} className="hover:text-[#F4F8FF] transition-colors">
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
