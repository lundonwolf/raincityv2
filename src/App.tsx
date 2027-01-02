import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { APIProvider } from '@vis.gl/react-google-maps';
import { TopBar } from './components/TopBar';
import { HomePage } from './components/HomePage';
import { ReframeSpatialHome } from './components/ReframeSpatialHome';
import { BraunSpecHome } from './components/layouts/BraunSpecHome';
import { PolestarShowroomHome } from './components/layouts/PolestarShowroomHome';
import { LinearOsHome } from './components/layouts/LinearOsHome';
import { NothingCadHome } from './components/layouts/NothingCadHome';
import { CowboyNoirHome } from './components/layouts/CowboyNoirHome';
import { MacosCupertinoHome } from './components/layouts/MacosCupertinoHome';
import { RivianExpeditionHome } from './components/layouts/RivianExpeditionHome';
import { StripeLedgerHome } from './components/layouts/StripeLedgerHome';
import { AppleProHome } from './components/layouts/AppleProHome';
import { SwissPosterHome } from './components/layouts/SwissPosterHome';
import { NasaTelemetryHome } from './components/layouts/NasaTelemetryHome';
import { AesopAtelierHome } from './components/layouts/AesopAtelierHome';
import { PorscheGtHome } from './components/layouts/PorscheGtHome';
import { VercelMonoHome } from './components/layouts/VercelMonoHome';
import { MonocleBroadsheetHome } from './components/layouts/MonocleBroadsheetHome';
import { IosLiquidGlassHome } from './components/layouts/IosLiquidGlassHome';
import { SkeuomorphStudioHome } from './components/layouts/SkeuomorphStudioHome';
import { SpotifyEncoreHome } from './components/layouts/SpotifyEncoreHome';
import { NotionWikiHome } from './components/layouts/NotionWikiHome';
import { NintendoSwitchHome } from './components/layouts/NintendoSwitchHome';
import { AirbnbConciergeHome } from './components/layouts/AirbnbConciergeHome';
import { LeicaAtelierHome } from './components/layouts/LeicaAtelierHome';
import { MujiCalmHome } from './components/layouts/MujiCalmHome';
import { ArcCanvasHome } from './components/layouts/ArcCanvasHome';
import { SeattleTransitHome } from './components/layouts/SeattleTransitHome';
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
import { MaintenanceScreen } from './components/MaintenanceScreen';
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
  subscribeDesignPresets,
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
import {
  applyLayoutArchitectureToDocument,
  type DesignPresetRecord,
} from './utils/designPresets';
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
import { shouldShowMaintenanceScreen } from './utils/maintenanceMode';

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
  const [customDesignPresets, setCustomDesignPresets] = useState<DesignPresetRecord[]>(
    () => initialBootstrap.customDesignPresets,
  );
  const publicSettings = settings;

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
    const unsubPresets = subscribeDesignPresets((nextPresets) => {
      setCustomDesignPresets(nextPresets);
    });
    return () => {
      unsubSettings();
      unsubSeo();
      unsubServices();
      unsubBlogPosts();
      unsubErrorCodes();
      unsubPSettings();
      unsubSnippets();
      unsubPresets();
    };
  }, []);

  // Persist live Firestore settings, services & custom presets locally as an instant offline/timeout fallback
  useEffect(() => {
    if (!hasLiveFirestoreSync) return;
    writeClientSiteCache(settings, services, customDesignPresets);
  }, [hasLiveFirestoreSync, settings, services, customDesignPresets]);

  // Apply the active layout architecture, palette, theme controls & element typography to :root
  useEffect(() => {
    applyLayoutArchitectureToDocument(
      publicSettings.layoutArchitecture,
      publicSettings.colorPalette,
    );
    applyThemePaletteToDocument(publicSettings.colorPalette, publicSettings.themeCustomization);
  }, [
    publicSettings.layoutArchitecture,
    publicSettings.colorPalette,
    publicSettings.themeCustomization,
  ]);

  useEffect(() => {
    applyTypographyToDocument(publicSettings.typography);
  }, [publicSettings.typography]);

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
  const isMaintenanceLocked = shouldShowMaintenanceScreen(publicSettings, currentRoute);
  const isMaintenancePublicSubpage = Boolean(publicSettings.maintenanceMode) && currentRoute !== '/admin';

  if (isMaintenanceLocked) {
    return (
      <>
        <GlobalSnippetsHost
          snippets={[]}
          headVerificationTags={seoSettings.headVerificationTags}
          currentRoute={currentRoute}
        />
        <MaintenanceScreen settings={publicSettings} onNavigate={navigate} />
      </>
    );
  }

  const appShell = (
    <div id="top" className="min-h-screen flex flex-col bg-canvas text-ink transition-colors duration-200">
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
        settings={publicSettings}
        onNavigate={navigate}
      />

      {isMaintenancePublicSubpage ? (
        <div className="border-b border-line bg-surface px-4 py-2 text-center text-xs text-ink-secondary">
          <span>
            Online booking is temporarily paused.{' '}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="font-medium text-ink underline underline-offset-4 decoration-line hover:decoration-accent"
            >
              Read closure notice
            </a>
          </span>
        </div>
      ) : (
        <>
          {publicSettings.announcement.trim().length > 0 && (
            <div className="surface-inset border-b border-line py-2 px-4 text-center font-mono text-xs text-ink-secondary">
              {publicSettings.announcement}
            </div>
          )}

          <SiteBannerSlots
            placement="top_banner"
            snippets={codeSnippets}
            currentRoute={currentRoute}
            colorPalette={publicSettings.colorPalette}
          />
        </>
      )}

      <main className="flex-1">
        {currentRoute === '/' &&
          (publicSettings.layoutArchitecture === 'reframe-spatial' ? (
            <ReframeSpatialHome
              services={services}
              settings={publicSettings}
              codeSnippets={codeSnippets}
              blogPosts={blogPosts}
              errorCodes={errorCodes}
              selectedServiceIds={selectedServiceIds}
              onInspectService={handleInspectService}
              onToggleService={handleToggleService}
              onNavigate={navigate}
            />
          ) : publicSettings.layoutArchitecture === 'braun-spec' ? (
            <BraunSpecHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'polestar-gallery' ? (
            <PolestarShowroomHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'linear-os' ? (
            <LinearOsHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'nothing-cad' ? (
            <NothingCadHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'cowboy-noir' ? (
            <CowboyNoirHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'macos-cupertino' ? (
            <MacosCupertinoHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'rivian-expedition' ? (
            <RivianExpeditionHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'stripe-ledger' ? (
            <StripeLedgerHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'apple-pro' ? (
            <AppleProHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'swiss-poster' ? (
            <SwissPosterHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'nasa-telemetry' ? (
            <NasaTelemetryHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'aesop-atelier' ? (
            <AesopAtelierHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'porsche-gt' ? (
            <PorscheGtHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'vercel-mono' ? (
            <VercelMonoHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'monocle-broadsheet' ? (
            <MonocleBroadsheetHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'ios-glass' ? (
            <IosLiquidGlassHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'skeuomorph-leather' ? (
            <SkeuomorphStudioHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'spotify-encore' ? (
            <SpotifyEncoreHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'notion-wiki' ? (
            <NotionWikiHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'switch-console' ? (
            <NintendoSwitchHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'airbnb-concierge' ? (
            <AirbnbConciergeHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'leica-studio' ? (
            <LeicaAtelierHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'muji-calm' ? (
            <MujiCalmHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'arc-studio' ? (
            <ArcCanvasHome
              services={services}
              settings={publicSettings}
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
          ) : publicSettings.layoutArchitecture === 'seattle-civic' ? (
            <SeattleTransitHome
              services={services}
              settings={publicSettings}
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
          ) : (
            <HomePage
              services={services}
              settings={publicSettings}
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
          ))}

        {currentRoute === '/pricing' && (
          <ServiceMatrix
            services={services}
            settings={publicSettings}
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
            settings={publicSettings}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/reviews' && (
          <RiderProof
            settings={publicSettings}
            codeSnippets={codeSnippets}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/book' && (
          <BookingConsole
            services={services}
            settings={publicSettings}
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
            settings={publicSettings}
            services={services}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/account' && (
          <CustomerAccountPortal
            settings={publicSettings}
            confirmedBooking={confirmedBooking}
            onClearConfirmedBooking={() => setConfirmedBooking(null)}
            onNavigate={navigate}
          />
        )}

        {currentRoute === '/admin' && (
          <AdminConsole
            services={services}
            settings={settings}
            activeThemeSettings={publicSettings}
            seoSettings={seoSettings}
            codeSnippets={codeSnippets}
            codeSnippetsFromFirestore={codeSnippetsFromFirestore}
            customDesignPresets={customDesignPresets}
            onCustomDesignPresetsChange={setCustomDesignPresets}
            onBookingsDeleted={handleBookingsDeleted}
            onNavigate={navigate}
          />
        )}
      </main>

      {!isMaintenancePublicSubpage && (
        <SiteBannerSlots
          placement="bottom_banner"
          snippets={codeSnippets}
          currentRoute={currentRoute}
          colorPalette={publicSettings.colorPalette}
        />
      )}

      <Footer
        settings={publicSettings}
        closedMode={isMaintenancePublicSubpage}
        onNavigate={navigate}
      />

      {!isMaintenancePublicSubpage && (
        <AssistantWidget
          services={services}
          settings={publicSettings}
          currentRoute={currentRoute}
          onNavigate={navigate}
        />
      )}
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
