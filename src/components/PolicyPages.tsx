import { SCOOTER_SERVICES, type ScooterService, type SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { formatPhoneHref } from '../utils/phoneLinks';
import { formatServicePrice } from '../utils/repairCalculator';

interface PolicyPagesProps {
  activePolicy: '/warranty' | '/terms' | '/privacy';
  settings: SiteSettings;
  services?: ScooterService[];
  onNavigate: (route: AppRoute) => void;
}

const POLICY_TABS: { route: '/warranty' | '/terms' | '/privacy'; label: string }[] = [
  { route: '/warranty', label: 'Warranty & Returns' },
  { route: '/terms', label: 'Terms of Service' },
  { route: '/privacy', label: 'Privacy & Data' },
];

export function PolicyPages({
  activePolicy,
  settings,
  services = SCOOTER_SERVICES,
  onNavigate,
}: PolicyPagesProps) {
  const phoneHref = formatPhoneHref(settings.phoneDisplay);
  const priceOf = (id: string, fallback: string): string => {
    const match = services.find((svc) => svc.id === id);
    return match ? formatServicePrice(match) : fallback;
  };

  return (
    <section className="py-14 sm:py-20">
      <div className="max-w-[1040px] mx-auto px-5 sm:px-8 space-y-10">
        {/* Header + Policy Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-line pb-8">
          <div className="space-y-3">
            <p className="font-mono text-xs tracking-wider text-ink-muted">
              Legal &amp; Service Documentation · Effective {settings.policyEffectiveDate}
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink [text-wrap:balance]">
              {activePolicy === '/warranty' && 'Warranty & Returns Policy'}
              {activePolicy === '/terms' && 'Terms of Service'}
              {activePolicy === '/privacy' && 'Privacy & Data Collection Policy'}
            </h1>
          </div>

          <div
            role="tablist"
            aria-label="Policy documents"
            className="flex items-center gap-1 p-1.5 rounded-[14px] surface-inset self-start overflow-x-auto max-w-full"
          >
            {POLICY_TABS.map((tab) => {
              const isActive = activePolicy === tab.route;
              return (
                <button
                  key={tab.route}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onNavigate(tab.route)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-surface-card text-ink border border-line shadow-2xs'
                      : 'text-ink-muted hover:text-ink border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* WARRANTY & RETURNS */}
        {activePolicy === '/warranty' && (
          <div className="space-y-6">
            {/* Single-Elevation Warranty Coverage Callout */}
            <div className="cockpit-panel rounded-[16px] p-6 sm:p-7 grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-center">
              <div className="md:pr-6 md:border-r border-line shrink-0">
                <div className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Workmanship Coverage
                </div>
                <div className="font-dot text-4xl sm:text-5xl font-bold lcd-glow tabular-nums mt-1">
                  {settings.warrantyDays} Days
                </div>
              </div>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                {settings.warrantyHighlightNote}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <article className="cockpit-panel rounded-[20px] p-6 space-y-3">
                <h2 className="text-lg font-semibold text-ink">
                  1. Covered Workmanship Issues
                </h2>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Covers defects directly resulting from work performed by {settings.businessName}:
                </p>
                <ul className="space-y-2 text-sm text-ink-secondary">
                  {settings.warrantyCoveredItems.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </article>

              <article className="cockpit-panel rounded-[20px] p-6 space-y-3">
                <h2 className="text-lg font-semibold text-ink">
                  2. What Is Not Covered
                </h2>
                <ul className="space-y-2 text-sm text-ink-secondary">
                  {settings.warrantyExcludedItems.map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </article>

              <article className="cockpit-panel rounded-[20px] p-6 space-y-3">
                <h2 className="text-lg font-semibold text-ink">
                  3. Parts &amp; Customer-Supplied Parts
                </h2>
                <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                  {settings.warrantyPartsNote}
                </p>
                <p className="text-sm text-ink-muted leading-relaxed">
                  Additional labor to diagnose, remove, or swap defective or incompatible
                  customer-supplied parts is billed at ${settings.hourlyRate}/hour.
                </p>
              </article>

              <article className="cockpit-panel rounded-[20px] p-6 space-y-3">
                <h2 className="text-lg font-semibold text-ink">
                  4. Batteries &amp; Special-Order Returns
                </h2>
                <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-line">
                  {settings.warrantyBatteriesNote}
                </p>
              </article>
            </div>
          </div>
        )}

        {/* TERMS OF SERVICE */}
        {activePolicy === '/terms' && (
          <div className="space-y-5">
            <article className="cockpit-panel rounded-[16px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                1. Mobile Service Scope &amp; Safety
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {settings.termsScopeNote}
              </p>
            </article>

            <article className="cockpit-panel rounded-[20px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                2. Transparent Pricing
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                General repair labor is billed at <strong className="text-ink">${settings.hourlyRate}/hour</strong>{' '}
                whenever a fixed-price service package is not selected. Fixed packages include Basic
                Inspection ({priceOf('basic-inspection', '$30')}), Silver Essential Tune-Up (
                {priceOf('silver-tune-up', '$65')}), Gold Commuter Service (
                {priceOf('gold-commuter', '$110')}), Comprehensive Service (
                {priceOf('comprehensive-service', 'from $175')}), and Electrical Diagnosis (
                {priceOf('electrical-diagnosis', '$45')} for up to 40 minutes, credited when an
                approved repair quote includes the same troubleshooting work).
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">
                {settings.dispatchPolicyNote} Prices cover labor only; replacement parts, materials,
                shipping, and applicable Washington State sales tax are billed separately.
              </p>
            </article>

            <article className="cockpit-panel rounded-[20px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                3. Estimates, Scope Approvals &amp; Payment
              </h2>
              <ul className="space-y-2 text-sm text-ink-secondary leading-relaxed">
                <li>
                  · Component compatibility and repair scope are confirmed with you before work
                  begins beyond the initial inspection or diagnosis.
                </li>
                <li>
                  · Seized fasteners, corroded axles, or unusual aftermarket assemblies may require
                  revised time estimates, which are always discussed prior to proceeding.
                </li>
                <li>
                  · Special-order parts may require an approved deposit before ordering. Final
                  payment is due upon completion of service unless otherwise agreed in writing.
                </li>
              </ul>
            </article>

            <article className="cockpit-panel rounded-[20px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                4. Appointments, Cancellations &amp; Rider Responsibility
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Please provide accurate scooter model details, known error codes, and safe street or
                driveway parking access for mobile visits. If you need to reschedule or cancel,
                notify us as early as possible by phone or email so we can reopen the slot for other
                local riders. Riders are responsible for safe operation, helmet use, and compliance
                with local traffic laws following service.
              </p>
            </article>

            <article className="cockpit-panel rounded-[20px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                5. Third-Party Google Maps Reviews
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Verified customer ratings and reviews displayed on our Reviews page are streamed
                live from Google Maps Platform. Use of Google Maps features and links is subject to
                the{' '}
                <a
                  href="https://maps.google.com/help/terms_maps/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink font-medium underline decoration-accent"
                >
                  Google Maps/Google Earth Additional Terms of Service
                </a>{' '}
                and the{' '}
                <a
                  href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink font-medium underline decoration-accent"
                >
                  Google Maps Platform Terms of Service
                </a>
                .
              </p>
            </article>
          </div>
        )}

        {/* PRIVACY & DATA COLLECTION */}
        {activePolicy === '/privacy' && (
          <div className="space-y-5">
            <article className="cockpit-panel rounded-[16px] p-6 sm:p-7 space-y-4">
              <h2 className="text-lg font-semibold text-ink">1. Information We Collect</h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                {settings.privacyIntroNote}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-xs text-ink-secondary">
                <div className="surface-inset rounded-[12px] p-4 space-y-1.5">
                  <div className="font-mono font-semibold text-ink">Contact &amp; Appointment</div>
                  <p>
                    Name, phone number, email address, street service address, requested day/time
                    window, and booking or cancellation history.
                  </p>
                </div>
                <div className="surface-inset rounded-[12px] p-4 space-y-1.5">
                  <div className="font-mono font-semibold text-ink">Equipment &amp; Diagnostics</div>
                  <p>
                    Scooter manufacturer, model, serial number, battery/charger specs, error codes,
                    odometer readings, condition photos, and repair records.
                  </p>
                </div>
              </div>
            </article>

            <article className="cockpit-panel rounded-[20px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                2. How Your Data Is Used &amp; Protected
              </h2>
              <ul className="space-y-2 text-sm text-ink-secondary leading-relaxed">
                <li>
                  · To confirm parts compatibility, dispatch your mobile visit, and send arrival or
                  estimate updates.
                </li>
                <li>
                  · To track your {settings.warrantyDays}-day workmanship warranty and previous
                  service history.
                </li>
                <li>
                  · Booking and customer records are stored in an access-controlled database
                  restricted exclusively to the shop administrator—never sold or rented to third
                  parties.
                </li>
                <li>
                  · We do not store full payment card numbers directly; card transactions are
                  handled through third-party payment processors.
                </li>
              </ul>
            </article>

            <article className="cockpit-panel rounded-[20px] p-6 sm:p-7 space-y-3">
              <h2 className="text-lg font-semibold text-ink">
                3. Condition Photos, Cookies &amp; Your Privacy Rights
              </h2>
              <p className="text-sm text-ink-secondary leading-relaxed">
                We may capture photos of scooter components for diagnostic reference, parts
                matching, or warranty documentation. Customer-identifying details are never shared
                publicly without permission. Essential browser storage is used to keep your active
                service selections and booking confirmation available across page reloads. Live
                customer reviews on our Reviews page are requested directly from Google Maps
                Platform (not cached in our database) and are subject to the{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink font-medium underline decoration-accent"
                >
                  Google Privacy Policy
                </a>
                .
              </p>
              <p className="text-sm text-ink-muted leading-relaxed">
                To request a copy, correction, or deletion of your customer record, email{' '}
                <a
                  href={`mailto:${settings.email}`}
                  className="text-ink font-medium underline decoration-accent"
                >
                  {settings.email}
                </a>{' '}
                or call{' '}
                <a href={phoneHref} className="text-ink font-medium underline decoration-accent">
                  {settings.phoneDisplay}
                </a>
                .
              </p>
            </article>
          </div>
        )}

        {/* Bottom CTA Strip */}
        <div className="cockpit-panel rounded-[20px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ink-secondary">
            {settings.maintenanceMode
              ? 'Online booking is temporarily paused. Our guides and policies remain available.'
              : 'Questions about warranty coverage, estimates, or your scooter model?'}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {settings.maintenanceMode ? (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/blog')}
                  className="os-glass-control min-h-[42px] px-4 py-2 rounded-[10px] text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
                >
                  Browse Blog &amp; Guides
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="os-cta-glow min-h-[42px] px-4 py-2 rounded-[10px] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                >
                  Closure Notice
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/pricing')}
                  className="os-glass-control min-h-[42px] px-4 py-2 rounded-[10px] text-xs font-semibold text-ink cursor-pointer whitespace-nowrap"
                >
                  View Pricing
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/book')}
                  className="os-cta-glow min-h-[42px] px-4 py-2 rounded-[10px] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                >
                  Book Repair
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
