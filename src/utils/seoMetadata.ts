import {
  DEFAULT_SITE_SETTINGS,
  SCOOTER_SERVICES,
  type ScooterService,
  type SiteSettings,
} from '../data/scooterData';
import { normalizeRoute, parseBlogSlugFromPath, type AppRoute } from '../types/routes';
import { sanitizeHeroImageUrl } from './heroImage';
import { isMaintenanceExemptRoute } from './maintenanceMode';

export interface SitemapBlogEntry {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
}

export interface RouteSeoMetadata {
  route: AppRoute;
  title: string;
  description: string;
  canonicalPath: string;
  robots: 'index, follow' | 'noindex, nofollow';
  ogType: 'website' | 'article';
  ogImagePath: string;
}

const DEFAULT_OG_IMAGE_PATH = '/og-rain-city-scooter.jpg';

function resolveSeoImageUrl(heroImageUrl: string | undefined, cleanOrigin: string): string {
  const clean = sanitizeHeroImageUrl(heroImageUrl ?? '');
  if (clean.startsWith('https://') || clean.startsWith('http://')) {
    return clean;
  }
  if (
    clean.startsWith('/uploads/') ||
    clean.startsWith('/assets/') ||
    clean.startsWith('/src/assets/images/')
  ) {
    return `${cleanOrigin}${clean}`;
  }
  return `${cleanOrigin}${DEFAULT_OG_IMAGE_PATH}`;
}

export const INDEXABLE_PUBLIC_ROUTES: {
  path: AppRoute;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}[] = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/pricing', changefreq: 'weekly', priority: '0.9' },
  { path: '/book', changefreq: 'weekly', priority: '0.9' },
  { path: '/blog', changefreq: 'weekly', priority: '0.8' },
  { path: '/reviews', changefreq: 'weekly', priority: '0.8' },
  { path: '/warranty', changefreq: 'monthly', priority: '0.6' },
  { path: '/terms', changefreq: 'monthly', priority: '0.5' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.5' },
];

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function safeJsonLdSerialize(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function getRouteSeoMetadata(
  pathname: string,
  settingsInput?: Partial<SiteSettings>,
  blogEntries?: readonly SitemapBlogEntry[],
): RouteSeoMetadata {
  const route = normalizeRoute(pathname);
  const settings: SiteSettings = { ...DEFAULT_SITE_SETTINGS, ...(settingsInput ?? {}) };
  const brand = settings.businessName.trim() || 'Rain City Scooter';
  const rate = settings.hourlyRate;
  const warrantyDays = settings.warrantyDays;

  if (settings.maintenanceMode && !isMaintenanceExemptRoute(route)) {
    const headline = (settings.maintenanceHeadline || '').trim() || 'Temporarily closed';
    const message =
      (settings.maintenanceMessage || '').trim() ||
      `${brand} is temporarily closed. Please check back soon.`;
    return {
      route,
      title: `${headline} — ${brand}`,
      description: message.slice(0, 160),
      canonicalPath: '/',
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImagePath: DEFAULT_OG_IMAGE_PATH,
    };
  }

  const blogSlug = parseBlogSlugFromPath(route);
  if (blogSlug) {
    if (blogSlug === 'error-codes') {
      return {
        route,
        title: `Electric Scooter Error Code Database (Official & Community) — ${brand}`,
        description: `Search official and community-reported electric scooter dashboard error codes across Segway Ninebot, Xiaomi, Dualtron, VSETT, Kaabo, Kukirin, NIU, Apollo, Gotrax, Hiboy, and more from ${brand}.`,
        canonicalPath: '/blog/error-codes',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    }
    if (blogSlug === 'p-settings') {
      return {
        route,
        title: `Electric Scooter P-Settings & Activation Guide — ${brand}`,
        description: `Model-specific electric scooter P-Mode activation procedures and complete P-code settings lists for QS-S4, Dualtron EY3/EY4, VSETT, Kaabo GT, NAMI, Kukirin, EMOVE, Gotrax, Joyor, and Segway/Xiaomi.`,
        canonicalPath: '/blog/p-settings',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    }
    if (blogSlug === 'disassembly-guides') {
      return {
        route,
        title: `Electric Scooter Disassembly Guides — ${brand}`,
        description: `Step-by-step electric scooter teardown guides for Segway Ninebot Max G30/G2, Xiaomi M365/Pro 2, NIU KQi2/KQi3, Apollo Ghost/Phantom, Kaabo Mantis, Dualtron Victor, VSETT 10+, Gotrax GXL V2/G4, and Hiboy S2.`,
        canonicalPath: '/blog/disassembly-guides',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    }
    const matchedPost = blogEntries?.find((entry) => entry.slug === blogSlug);
    return {
      route,
      title: matchedPost ? `${matchedPost.title} — ${brand}` : `Workshop Log — ${brand}`,
      description:
        matchedPost?.summary ||
        `Electric scooter repair write-ups, fault code diagnostics, service manuals, and rider guides from ${brand}.`,
      canonicalPath: `/blog/${blogSlug}`,
      robots: 'index, follow',
      ogType: 'article',
      ogImagePath: DEFAULT_OG_IMAGE_PATH,
    };
  }

  switch (route) {
    case '/blog':
      return {
        route,
        title: `Workshop Blog, Error Codes & Manuals — ${brand}`,
        description: `Browse Seattle electric scooter repair job logs, dashboard error code lookups (Segway Ninebot, Apollo, Hiboy, Xiaomi), torque specs, and service manuals from ${brand}.`,
        canonicalPath: '/blog',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/pricing':
      return {
        route,
        title: `Pricing & Repair Menu — ${brand}`,
        description: `Transparent mobile electric scooter repair pricing: $30 inspection, $65 Silver tune-up, $110 Gold service, $45 electrical diagnosis, and $${rate}/hr labor.`,
        canonicalPath: '/pricing',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/reviews':
      return {
        route,
        title: `Customer Reviews & Supported Brands — ${brand}`,
        description: `Read verified customer reviews for ${brand} and see supported electric and mobility scooter brands backed by our ${warrantyDays}-day workmanship warranty.`,
        canonicalPath: '/reviews',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/book':
      return {
        route,
        title: `Book Mobile Scooter Repair — ${brand}`,
        description: `Schedule on-site mobile electric scooter or mobility scooter repair online with ${brand}. No upfront payment required.`,
        canonicalPath: '/book',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/warranty':
      return {
        route,
        title: `${warrantyDays}-Day Repair Warranty — ${brand}`,
        description: `Review ${brand}'s ${warrantyDays}-day workmanship warranty, customer-supplied parts policy, and battery testing guidelines.`,
        canonicalPath: '/warranty',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/terms':
      return {
        route,
        title: `Terms of Service — ${brand}`,
        description: `Service terms, estimate approvals, payment timing, and scheduling guidelines for mobile electric scooter repairs with ${brand}.`,
        canonicalPath: '/terms',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/privacy':
      return {
        route,
        title: `Privacy Policy — ${brand}`,
        description: `Learn how ${brand} collects, uses, and protects your contact and repair booking information.`,
        canonicalPath: '/privacy',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/account':
      return {
        route,
        title: `My Repair Account — ${brand}`,
        description: `View your scheduled mobile scooter repair requests, status updates, and messages with ${brand}.`,
        canonicalPath: '/account',
        robots: 'noindex, nofollow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/admin':
      return {
        route,
        title: `Admin Console — ${brand}`,
        description: `Authorized staff portal for ${brand}.`,
        canonicalPath: '/admin',
        robots: 'noindex, nofollow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
    case '/':
    default:
      return {
        route: '/',
        title: `${brand} — Seattle Mobile Electric Scooter Repair`,
        description: `Independent mobile electric scooter diagnostics, tire, brake, electrical, and mobility scooter repair in Seattle. $${rate}/hr labor, ${warrantyDays}-day warranty.`,
        canonicalPath: '/',
        robots: 'index, follow',
        ogType: 'website',
        ogImagePath: DEFAULT_OG_IMAGE_PATH,
      };
  }
}

export function buildLocalBusinessJsonLd(
  settingsInput?: Partial<SiteSettings>,
  servicesInput?: ScooterService[],
  origin: string = 'https://raincityscooter.com',
): Record<string, unknown> {
  const settings: SiteSettings = { ...DEFAULT_SITE_SETTINGS, ...(settingsInput ?? {}) };
  const activeServices = (servicesInput && servicesInput.length > 0 ? servicesInput : SCOOTER_SERVICES)
    .filter((s) => s.active)
    .slice(0, 12);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const cleanDigits = settings.phoneDisplay.replace(/\D/g, '');
  const e164Phone =
    cleanDigits.length === 10
      ? `+1-${cleanDigits.slice(0, 3)}-${cleanDigits.slice(3, 6)}-${cleanDigits.slice(6)}`
      : settings.phoneDisplay;

  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${cleanOrigin}/#localbusiness`,
    name: settings.businessName,
    description: settings.tagline,
    url: `${cleanOrigin}/`,
    image: resolveSeoImageUrl(settings.heroImageUrl, cleanOrigin),
    telephone: e164Phone,
    email: settings.email,
    priceRange: '$$',
    areaServed: {
      '@type': 'City',
      name: 'Seattle',
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek:
          settings.operatingDays && settings.operatingDays.length > 0
            ? settings.operatingDays
            : ['Monday', 'Friday', 'Saturday', 'Sunday'],
        opens: '10:00',
        closes: '17:00',
      },
    ],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Mobile Electric Scooter Repair Services',
      itemListElement: activeServices.map((svc) => ({
        '@type': 'Offer',
        priceCurrency: 'USD',
        price: String(svc.price),
        itemOffered: {
          '@type': 'Service',
          name: svc.title,
          description: svc.summary,
        },
      })),
    },
  };
}

const SEO_HEAD_START = '<!-- rcs-seo-meta-start -->';
const SEO_HEAD_END = '<!-- rcs-seo-meta-end -->';

function upsertMetaTag(
  html: string,
  pattern: RegExp,
  replacementTag: string,
  pendingLines: string[],
): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacementTag);
  }
  pendingLines.push(replacementTag);
  return html;
}

export function applyRouteSeoToHtml(
  html: string,
  pathname: string,
  origin: string,
  settingsInput?: Partial<SiteSettings>,
  servicesInput?: ScooterService[],
  blogEntries?: readonly SitemapBlogEntry[],
): string {
  const meta = getRouteSeoMetadata(pathname, settingsInput, blogEntries);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}${meta.canonicalPath}`;
  const ogImageUrl = resolveSeoImageUrl(settingsInput?.heroImageUrl, cleanOrigin);
  const siteName =
    (settingsInput?.businessName ?? DEFAULT_SITE_SETTINGS.businessName).trim() || 'Rain City Scooter';

  let out = html;

  // Strip any previous dynamic SEO block to remain idempotent
  const startIdx = out.indexOf(SEO_HEAD_START);
  const endIdx = out.indexOf(SEO_HEAD_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    out = `${out.slice(0, startIdx)}${out.slice(endIdx + SEO_HEAD_END.length)}`;
  }

  // Update <title>
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(meta.title)}</title>`);

  const extraLines: string[] = [];

  // Update existing meta tags in-place or append them once inside the dynamic SEO block
  out = upsertMetaTag(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${meta.robots}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:site_name" content="${escapeHtmlAttr(siteName)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    extraLines,
  );
  out = upsertMetaTag(
    out,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    extraLines,
  );

  if (meta.robots === 'index, follow') {
    extraLines.push(
      `<script type="application/ld+json">${safeJsonLdSerialize(
        buildLocalBusinessJsonLd(settingsInput, servicesInput, cleanOrigin),
      )}</script>`,
    );
  }

  if (extraLines.length === 0) {
    return out;
  }

  const seoBlock = [SEO_HEAD_START, ...extraLines, SEO_HEAD_END].join('\n    ');

  const headCloseMatch = /<\/head>/i.exec(out);
  if (!headCloseMatch || headCloseMatch.index === undefined) {
    return out;
  }

  return `${out.slice(0, headCloseMatch.index)}\n    ${seoBlock}\n  ${out.slice(headCloseMatch.index)}`;
}

export function buildSitemapXml(
  origin: string,
  lastmodIso: string = new Date().toISOString().slice(0, 10),
  blogEntries: readonly SitemapBlogEntry[] = [],
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(lastmodIso)
    ? lastmodIso
    : new Date().toISOString().slice(0, 10);

  const staticNodes = INDEXABLE_PUBLIC_ROUTES.map(
    (entry) => `  <url>
    <loc>${escapeHtmlText(`${cleanOrigin}${entry.path}`)}</loc>
    <lastmod>${safeDate}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`,
  );

  const seenSlugs = new Set<string>();
  const blogNodes: string[] = [];
  for (const post of blogEntries) {
    const cleanSlug = post.slug.trim().toLowerCase();
    if (!cleanSlug || seenSlugs.has(cleanSlug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      continue;
    }
    seenSlugs.add(cleanSlug);
    const postDate = /^\d{4}-\d{2}-\d{2}$/.test(post.publishedAt) ? post.publishedAt : safeDate;
    blogNodes.push(`  <url>
    <loc>${escapeHtmlText(`${cleanOrigin}/blog/${cleanSlug}`)}</loc>
    <lastmod>${postDate}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...staticNodes, ...blogNodes].join('\n')}
</urlset>
`;
}
