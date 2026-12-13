import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { APIProvider } from '@vis.gl/react-google-maps';
import { TopBar } from './components/TopBar';
import { HomePage } from './components/HomePage';
import { ServiceMatrix } from './components/ServiceMatrix';
import { RiderProof } from './components/RiderProof';
import { BookingConsole, type ConfirmedBooking } from './components/BookingConsole';
import { BlogSection } from './components/BlogSection';
import { PolicyPages } from './components/PolicyPages';
import { AdminConsole } from './components/AdminConsole';
import { AssistantWidget } from './components/AssistantWidget';
import { CustomerAccountPortal } from './components/CustomerAccountPortal';
import { Footer } from './components/Footer';
import { GlobalSnippetsHost } from './components/GlobalSnippetsHost';
import { SiteBannerSlots } from './components/SiteBannerSlots';
import {
  DEFAULT_CODE_SNIPPETS,
  type CodeSnippetRecord,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
} from './data/scooterData';
import { auth } from './lib/firebase';
import {
  subscribeBookingById,
  subscribeCodeSnippets,
  subscribePublishedBlogPosts,
  subscribePublishedErrorCodes,
  subscribePublishedPSettings,
  subscribeSeoVerificationSettings,
  subscribeServices,
  subscribeSiteSettings,
} from './services/firestoreService';
import {
  isBlogRoute,
  normalizeRoute,
  parseBlogSlugFromPath,
  type AppRoute,
} from './types/routes';
import { STARTER_BLOG_POSTS, type BlogPostRecord } from './utils/blogUtils';
import { STARTER_ERROR_CODES, type ErrorCodeRecord } from './utils/errorCodeDb';
import { STARTER_P_SETTINGS, type PSettingRecord } from './utils/pSettingsDb';
import {
  calculateRepairEstimate,
  reconcileSelectedServiceIds,
} from './utils/repairCalculator';
import { getRouteSeoMetadata } from './utils/seoMetadata';
import {
  DEFAULT_SEO_VERIFICATION_SETTINGS,
  type SeoVerificationSettings,
} from './utils/seoVerification';
import { applyThemePaletteToDocument } from './utils/themePalettes';
import { applyTypographyToDocument } from './utils/typographySettings';
import {
  readInitialBootstrapData,
  writeClientSiteCache,
} from './utils/bootstrapState';
import { shouldClearConfirmedBookingOnDelete } from './utils/bookingSync';

const STORAGE_KEY_BOOKING = 'rain_city_scooter_confirmed_booking_v2';
const STORAGE_KEY_SERVICES = 'rain_city_scooter_selected_services_v2';
const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
const MAPS_LIBRARIES = ['places'];

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname),
  );
  const [initialBootstrap] = useState(() => readInitialBootstrapData());
  const [settings, setSettings] = useState<SiteSettings>(initialBootstrap.siteSettings);
  const [seoSettings, setSeoSettings] = useState<SeoVerificationSettings>(
    DEFAULT_SEO_VERIFICATION_SETTINGS,
  );
  const [services, setServices] = useState<ScooterService[]>(initialBootstrap.services);
  const [blogPosts, setBlogPosts] = useState<BlogPostRecord[]>(STARTER_BLOG_POSTS);
  const [errorCodes, setErrorCodes] = useState<ErrorCodeRecord[]>(STARTER_ERROR_CODES);
  const [pSettings, setPSettings] = useState<PSettingRecord[]>([...STARTER_P_SETTINGS]);
  const [hasLiveFirestoreSync, setHasLiveFirestoreSync] = useState(false);
  const [codeSnippets, setCodeSnippets] = useState<CodeSnippetRecord[]>(DEFAULT_CODE_SNIPPETS);
  const [codeSnippetsFromFirestore, setCodeSnippetsFromFirestore] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [activeServiceCategory, setActiveServiceCategory] = useState<ServiceCategory>('all');
  const [focusedServiceId, setFocusedServiceId] = useState<string>('');

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() =>
    readStoredJson<string[]>(STORAGE_KEY_SERVICES, ['silver-tune-up']),
  );
  const [confirmedBooking, setConfirmedBooking] = useState<ConfirmedBooking | null>(() =>
    readStoredJson<ConfirmedBooking | null>(STORAGE_KEY_BOOKING, null),
  );
  const [signedInUser, setSignedInUser] = useState<User | null>(null);
  const [removedBookingNotice, setRemovedBookingNotice] = useState('');

  // Listen for Google Maps Platform Demo Key quota exhaustion events at top-level app state
  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setCurrentRoute(normalizeRoute(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Keep per-route document <title>, canonical URL, robots, OpenGraph, and Twitter meta in sync on SPA navigation
  useEffect(() => {
    const activeBlogSlug = parseBlogSlugFromPath(currentRoute);
    const activeBlogPost = activeBlogSlug
      ? blogPosts.find((p) => p.slug === activeBlogSlug || p.id === activeBlogSlug)
      : undefined;
    const baseMeta = getRouteSeoMetadata(currentRoute, settings);
    const meta = activeBlogPost
      ? {
          ...baseMeta,
          title: `${activeBlogPost.title} — ${settings.businessName.trim() || 'Rain City Scooter'}`,
          description: activeBlogPost.summary,
          canonicalPath: `/blog/${activeBlogPost.slug}`,
        }
      : baseMeta;
    const origin = window.location.origin.replace(/\/+$/, '');
    const canonicalUrl = `${origin}${meta.canonicalPath}`;
    const ogImageUrl = `${origin}${meta.ogImagePath}`;

    document.title = meta.title;

    const upsertMeta = (attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', value);
    };

    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
    upsertMeta('name', 'twitter:image', ogImageUrl);

    let canonicalEl = document.head.querySelector('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);
  }, [currentRoute, settings, blogPosts]);

  // Subscribe to public Firestore SiteSettings, SEO Verification, Services, Blog Posts & Code Snippets so admin edits reflect live
  useEffect(() => {
    const unsubSettings = subscribeSiteSettings((nextSettings) => {
      setSettings(nextSettings);
      setHasLiveFirestoreSync(true);
    });
    const unsubSeo = subscribeSeoVerificationSettings(setSeoSettings);
    const unsubServices = subscribeServices((nextServices) => {
      setServices(nextServices);
      setHasLiveFirestoreSync(true);
    });
    const unsubBlogPosts = subscribePublishedBlogPosts((nextPosts) => {
      setBlogPosts(nextPosts);
    });
    const unsubErrorCodes = subscribePublishedErrorCodes((nextCodes) => {
      setErrorCodes(nextCodes);
    });
    const unsubPSettings = subscribePublishedPSettings((nextProfiles) => {
      setPSettings(nextProfiles);
    });
    const unsubSnippets = subscribeCodeSnippets((nextSnippets, fromFirestore) => {
      setCodeSnippets(nextSnippets);
      setCodeSnippetsFromFirestore(fromFirestore);
    });
    return () => {
      unsubSettings();
      unsubSeo();
      unsubServices();
      unsubBlogPosts();
      unsubErrorCodes();
      unsubPSettings();
      unsubSnippets();
    };
  }, []);

  // Persist live Firestore settings & services locally as an instant offline/timeout fallback
  useEffect(() => {
    if (!hasLiveFirestoreSync) return;
    writeClientSiteCache(settings, services);
  }, [hasLiveFirestoreSync, settings, services]);

  // Apply the active admin-configured cockpit color palette, theme controls & element typography to :root CSS custom properties
  useEffect(() => {
    applyThemePaletteToDocument(settings.colorPalette, settings.themeCustomization);
  }, [settings.colorPalette, settings.themeCustomization]);

  useEffect(() => {
    applyTypographyToDocument(settings.typography);
  }, [settings.typography]);

  // Prune any deleted or deactivated service IDs from cached selection when live catalog updates
  useEffect(() => {
    setSelectedServiceIds((prev) => {
      const reconciled = reconcileSelectedServiceIds(prev, services);
      if (
        reconciled.length === prev.length &&
        reconciled.every((id, idx) => id === prev[idx])
      ) {
        return prev;
      }
      return reconciled;
    });
  }, [services]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SERVICES, JSON.stringify(selectedServiceIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedServiceIds]);

  useEffect(() => {
    try {
      if (confirmedBooking) {
        window.localStorage.setItem(STORAGE_KEY_BOOKING, JSON.stringify(confirmedBooking));
      } else {
        window.localStorage.removeItem(STORAGE_KEY_BOOKING);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [confirmedBooking]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setSignedInUser(nextUser);
    });
    return () => unsub();
  }, []);

  // Reconcile cached confirmedBooking against Firestore whenever a verified user is signed in,
  // regardless of route or email mismatch, so deleted bookings never remain stuck in localStorage.
  useEffect(() => {
    const refId = confirmedBooking?.referenceId;
    if (!refId || !signedInUser?.emailVerified) return;

    const unsub = subscribeBookingById(
      refId,
      (record) => {
        if (!record) {
          setRemovedBookingNotice(
            `Booking ${refId} was removed from dispatch. You can schedule a new repair below.`,
          );
          setConfirmedBooking(null);
          return;
        }
        setRemovedBookingNotice('');
        setConfirmedBooking((prev) => {
          if (!prev || prev.referenceId !== refId) return prev;
          const nextCustomerUid = record.customerUid ?? prev.customerUid;
          if (prev.status === record.status && prev.customerUid === nextCustomerUid) {
            return prev;
          }
          return {
            ...prev,
            status: record.status,
            customerUid: nextCustomerUid,
          };
        });
      },
      () => {
        // Non-blocking: booking exists under a different non-owned account
      },
    );

    return () => unsub();
  }, [confirmedBooking?.referenceId, signedInUser?.uid, signedInUser?.emailVerified]);

  const navigate = (route: AppRoute) => {
    if (window.location.pathname !== route) {
      window.history.pushState({}, '', route);
    }
    setCurrentRoute(route);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const estimate = useMemo(
    () => calculateRepairEstimate(selectedServiceIds, services),
    [selectedServiceIds, services],
  );

  const handleToggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId) ? prev.filter((id) => id !== serviceId) : [...prev, serviceId],
    );
  };

  const handleInspectService = (serviceId: string) => {
    setFocusedServiceId(serviceId);
    navigate('/pricing');
  };

  const handleBookingsDeleted = (deletedIds: string[]) => {
    setConfirmedBooking((prev) =>
      prev && shouldClearConfirmedBookingOnDelete(prev.referenceId, deletedIds) ? null : prev,
    );
  };

  const hasMapsApiKey = GOOGLE_MAPS_API_KEY.length > 0;

  const appShell = (
    <div id="top" className="min-h-screen flex flex-col bg-canvas text-[#EEF4FF] transition-colors duration-200">
      <GlobalSnippetsHost
        snippets={codeSnippets}
        headVerificationTags={seoSettings.headVerificationTags}
        currentRoute={currentRoute}
      />

      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopBar
        currentRoute={currentRoute}
        selectedCount={estimate.selectedServices.length}
        settings={settings}
        onNavigate={navigate}
      />

      {settings.announcement.trim().length > 0 && (
        <div className="bg-canvas-elevated border-b border-[#E2EEFF]/10 py-2 px-4 text-center font-mono text-xs text-[#CBD5E1]">
          {settings.announcement}
        </div>
      )}

      <SiteBannerSlots
        placement="top_banner"
        snippets={codeSnippets}
        currentRoute={currentRoute}
      />

      <main className="flex-1">
        {currentRoute === '/' && (
          <HomePage
            services={services}
            settings={settings}
            codeSnippets={codeSnippets}
            blogPosts={blogPosts}
            errorCodes={errorCodes}
            selectedServiceIds={selectedServiceIds}
            activeCategory={activeServiceCategory}
            onSelectCategory={setActiveServiceCategory}
            onInspectService={handleInspectService}
            onToggleService={handleToggleService}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/pricing' && (
          <ServiceMatrix
            services={services}
            settings={settings}
            selectedServiceIds={selectedServiceIds}
            activeCategory={activeServiceCategory}
            initialFocusedServiceId={focusedServiceId}
            onSelectCategory={setActiveServiceCategory}
            estimate={estimate}
            onToggleService={handleToggleService}
            onProceedToBook={() => navigate('/book')}
          />
        )}

        {isBlogRoute(currentRoute) && (
          <BlogSection
            posts={blogPosts}
            errorCodes={errorCodes}
            pSettings={pSettings}
            activeSlug={parseBlogSlugFromPath(currentRoute)}
            settings={settings}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/reviews' && (
          <RiderProof
            settings={settings}
            codeSnippets={codeSnippets}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/book' && (
          <BookingConsole
            services={services}
            settings={settings}
            codeSnippets={codeSnippets}
            selectedServiceIds={selectedServiceIds}
            estimate={estimate}
            confirmedBooking={confirmedBooking}
            removedBookingNotice={removedBookingNotice}
            onDismissRemovedNotice={() => setRemovedBookingNotice('')}
            onToggleService={handleToggleService}
            onConfirmBooking={(booking) => {
              setRemovedBookingNotice('');
              setConfirmedBooking(booking);
            }}
            onResetBooking={() => setConfirmedBooking(null)}
            onNavigate={navigate}
          />
        )}

        {(currentRoute === '/warranty' ||
          currentRoute === '/terms' ||
          currentRoute === '/privacy') && (
          <PolicyPages
            activePolicy={currentRoute}
            settings={settings}
            services={services}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/account' && (
          <CustomerAccountPortal
            settings={settings}
            confirmedBooking={confirmedBooking}
            onClearConfirmedBooking={() => setConfirmedBooking(null)}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/admin' && (
          <AdminConsole
            services={services}
            settings={settings}
            seoSettings={seoSettings}
            codeSnippets={codeSnippets}
            codeSnippetsFromFirestore={codeSnippetsFromFirestore}
            onBookingsDeleted={handleBookingsDeleted}
            onNavigate={navigate}
          />
        )}
      </main>

      <SiteBannerSlots
        placement="bottom_banner"
        snippets={codeSnippets}
        currentRoute={currentRoute}
      />

      <Footer settings={settings} onNavigate={navigate} />

      <AssistantWidget
        services={services}
        settings={settings}
        currentRoute={currentRoute}
        onNavigate={navigate}
      />
    </div>
  );

  if (!hasMapsApiKey) {
    return appShell;
  }

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      version="weekly"
      language="en"
      region="US"
      libraries={MAPS_LIBRARIES}
      solutionChannel="gmp_mcp_codeassist_v1_aistudio"
    >
      {appShell}
    </APIProvider>
  );
}
