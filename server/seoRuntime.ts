import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_SITE_SETTINGS,
  SCOOTER_SERVICES,
  type ScooterService,
  type SiteSettings,
} from '../src/data/scooterData.ts';
import {
  DEFAULT_ROBOTS_TXT,
  sanitizeAdsTxt,
  sanitizeHeadHtmlForSsr,
  sanitizeRobotsTxt,
} from '../src/utils/seoVerification.ts';
import { mergeSiteSettingsDocs } from '../src/utils/siteSettingsStorage.ts';
import {
  normalizeCustomDesignPresetRecord,
  type DesignPresetRecord,
} from '../src/utils/designPresets.ts';
import { STARTER_BLOG_POSTS } from '../src/utils/blogUtils.ts';
import type { SitemapBlogEntry } from '../src/utils/seoMetadata.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseConfigSubset {
  projectId?: string;
  firestoreDatabaseId?: string;
}

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  arrayValue?: {
    values?: FirestoreRestValue[];
  };
  mapValue?: {
    fields?: Record<string, FirestoreRestValue>;
  };
}

interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}

interface FirestoreRestRunQueryItem {
  document?: FirestoreRestDocument;
}

export interface LiveSeoRuntimeData {
  robotsTxt: string;
  adsTxt: string;
  headFragments: string[];
  siteSettings: SiteSettings;
  services: ScooterService[];
  customDesignPresets: DesignPresetRecord[];
  publishedBlogPosts: SitemapBlogEntry[];
  fromFirestore: boolean;
  fetchedAtMs: number;
}

const CACHE_TTL_MS = 30_000;
const FETCH_TIMEOUT_MS = 2_500;

let cachedRuntime: LiveSeoRuntimeData | null = null;
let inflightFetch: Promise<LiveSeoRuntimeData> | null = null;

function readFirestoreProjectConfig(): { projectId: string; databaseId: string } | null {
  try {
    const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseConfigSubset;
    const projectId = typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
    const databaseId =
      typeof parsed.firestoreDatabaseId === 'string' && parsed.firestoreDatabaseId.trim()
        ? parsed.firestoreDatabaseId.trim()
        : '(default)';
    if (!projectId) return null;
    return { projectId, databaseId };
  } catch {
    return null;
  }
}

function decodeFirestoreValue(val: FirestoreRestValue | undefined): unknown {
  if (!val) return undefined;
  if (typeof val.stringValue === 'string') return val.stringValue;
  if (typeof val.booleanValue === 'boolean') return val.booleanValue;
  if (typeof val.doubleValue === 'number' && Number.isFinite(val.doubleValue)) {
    return val.doubleValue;
  }
  if (typeof val.integerValue === 'string') {
    const parsed = Number(val.integerValue);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (val.arrayValue) {
    return (val.arrayValue.values ?? [])
      .map((item) => decodeFirestoreValue(item))
      .filter((item) => item !== undefined);
  }
  if (val.mapValue) {
    return decodeFirestoreFields(val.mapValue.fields) ?? {};
  }
  return undefined;
}

function decodeFirestoreFields(
  fields: Record<string, FirestoreRestValue> | undefined,
): Record<string, unknown> | null {
  if (!fields) return null;
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(fields)) {
    const decoded = decodeFirestoreValue(val);
    if (decoded !== undefined) {
      out[key] = decoded;
    }
  }
  return out;
}

function readStringField(fields: Record<string, FirestoreRestValue> | undefined, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val : '';
}

function readBoolField(
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback: boolean,
): boolean {
  const val = fields?.[key]?.booleanValue;
  return typeof val === 'boolean' ? val : fallback;
}

function readNumberField(
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback: number,
): number {
  const field = fields?.[key];
  if (!field) return fallback;
  if (typeof field.doubleValue === 'number' && Number.isFinite(field.doubleValue)) {
    return field.doubleValue;
  }
  if (typeof field.integerValue === 'string') {
    const parsed = Number(field.integerValue);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function parseServiceDoc(doc: FirestoreRestDocument): ScooterService | null {
  const f = doc.fields;
  if (!f) return null;
  const docId = doc.name ? doc.name.split('/').pop() ?? '' : '';
  const id = readStringField(f, 'id') || docId;
  const title = readStringField(f, 'title');
  if (!id || !title) return null;

  const rawCategory = readStringField(f, 'category');
  const category: ScooterService['category'] =
    rawCategory === 'packages' ||
    rawCategory === 'standup' ||
    rawCategory === 'electrical' ||
    rawCategory === 'mobility'
      ? rawCategory
      : 'packages';

  const rawPricingType = readStringField(f, 'pricingType');
  const pricingType: ScooterService['pricingType'] =
    rawPricingType === 'fixed' || rawPricingType === 'from' || rawPricingType === 'hourly'
      ? rawPricingType
      : 'fixed';

  const rawMode = readStringField(f, 'mode');
  const mode: ScooterService['mode'] =
    rawMode === 'mobile' || rawMode === 'pickup' ? rawMode : 'mobile';

  const rawTone = readStringField(f, 'featuredTone');
  const featuredTone: ScooterService['featuredTone'] = rawTone === 'light' ? 'light' : 'dark';

  const rawIncludes = decodeFirestoreValue(f.includes);
  const includes = Array.isArray(rawIncludes)
    ? rawIncludes.map((x) => String(x)).filter(Boolean)
    : [];

  return {
    id,
    index: readStringField(f, 'index') || '01',
    title,
    shortLabel: readStringField(f, 'shortLabel') || title,
    category,
    categoryLabel: readStringField(f, 'categoryLabel') || 'Service Package',
    pricingType,
    price: readNumberField(f, 'price', 0),
    durationMinutes: readNumberField(f, 'durationMinutes', 45),
    mode,
    summary: readStringField(f, 'summary'),
    includes,
    featuredTone,
    active: readBoolField(f, 'active', true),
    sortOrder: readNumberField(f, 'sortOrder', 1),
  };
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function queryCollectionWithTimeout(
  baseUrl: string,
  collectionId: string,
  limit: number,
  whereFilter?: Record<string, unknown>,
): Promise<FirestoreRestDocument[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const structuredQuery: Record<string, unknown> = {
      from: [{ collectionId }],
      limit,
    };
    if (whereFilter) {
      structuredQuery.where = whereFilter;
    }
    const response = await fetch(`${baseUrl}:runQuery`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ structuredQuery }),
      signal: controller.signal,
    });
    if (!response.ok) return [];
    const rows = (await response.json()) as FirestoreRestRunQueryItem[];
    if (!Array.isArray(rows)) return [];
    return rows
      .map((row) => row?.document)
      .filter((doc): doc is FirestoreRestDocument => Boolean(doc && doc.fields));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function extractAdSenseAccountId(fragments: string[], adsTxt: string): string | null {
  for (const frag of fragments) {
    const caMatch = /ca-pub-\d{10,20}/i.exec(frag);
    if (caMatch) return caMatch[0].toLowerCase();
  }
  const pubMatch = /\bpub-(\d{10,20})\b/i.exec(adsTxt);
  if (pubMatch) {
    return `ca-pub-${pubMatch[1]}`;
  }
  return null;
}

const STARTER_BLOG_SITEMAP_ENTRIES: SitemapBlogEntry[] = STARTER_BLOG_POSTS.filter(
  (p) => p.status === 'published',
).map((p) => ({
  slug: p.slug,
  title: p.title,
  summary: p.summary,
  publishedAt: p.publishedAt,
}));

async function loadFreshSeoRuntime(): Promise<LiveSeoRuntimeData> {
  const fallback: LiveSeoRuntimeData = {
    robotsTxt: DEFAULT_ROBOTS_TXT,
    adsTxt: '',
    headFragments: [],
    siteSettings: DEFAULT_SITE_SETTINGS,
    services: SCOOTER_SERVICES,
    customDesignPresets: [],
    publishedBlogPosts: STARTER_BLOG_SITEMAP_ENTRIES,
    fromFirestore: false,
    fetchedAtMs: Date.now(),
  };

  const config = readFirestoreProjectConfig();
  if (!config) return fallback;

  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    config.projectId,
  )}/databases/${encodeURIComponent(config.databaseId)}/documents`;

  const [
    seoDoc,
    mainDoc,
    availDoc,
    homePricingDoc,
    reviewsDoc,
    typographyDoc,
    snippetDocs,
    serviceDocs,
    presetDocs,
    blogDocs,
  ] = await Promise.all([
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/seo`),
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/main`),
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/availability`),
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/homePricing`),
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/reviewsPolicies`),
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/typography`),
    queryCollectionWithTimeout(baseUrl, 'codeSnippets', 100),
    queryCollectionWithTimeout(baseUrl, 'services', 50),
    queryCollectionWithTimeout(baseUrl, 'designPresets', 30),
    queryCollectionWithTimeout(baseUrl, 'blogPosts', 100, {
      fieldFilter: {
        field: { fieldPath: 'status' },
        op: 'EQUAL',
        value: { stringValue: 'published' },
      },
    }),
  ]);

  const rawRobots = readStringField(seoDoc?.fields, 'robotsTxt');
  const cleanRobots = sanitizeRobotsTxt(rawRobots);
  const robotsTxt = cleanRobots.length > 0 ? cleanRobots : DEFAULT_ROBOTS_TXT;
  const adsTxt = sanitizeAdsTxt(readStringField(seoDoc?.fields, 'adsTxt'));

  const headFragments: string[] = [];

  const dedicatedHeadTags = sanitizeHeadHtmlForSsr(
    readStringField(seoDoc?.fields, 'headVerificationTags'),
    5000,
  );
  if (dedicatedHeadTags) {
    headFragments.push(dedicatedHeadTags);
  }

  const headSnippetItems = snippetDocs
    .map((doc) => {
      const f = doc.fields;
      return {
        placement: readStringField(f, 'placement'),
        enabled: readBoolField(f, 'enabled', true),
        code: readStringField(f, 'code'),
        sortOrder: readNumberField(f, 'sortOrder', 1),
        name: readStringField(f, 'name'),
      };
    })
    .filter((item) => item.enabled && item.placement === 'head' && item.code.trim().length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  for (const item of headSnippetItems) {
    const safe = sanitizeHeadHtmlForSsr(item.code, 10000);
    if (safe) {
      headFragments.push(safe);
    }
  }

  // Ensure the Google AdSense meta verification tag is present whenever an AdSense client/publisher ID is configured
  const combinedHead = headFragments.join('\n');
  const adSenseAccountId = extractAdSenseAccountId(headFragments, adsTxt);
  if (adSenseAccountId && !/name\s*=\s*['"]google-adsense-account['"]/i.test(combinedHead)) {
    headFragments.unshift(
      `<meta name="google-adsense-account" content="${adSenseAccountId}" />`,
    );
  }

  const siteSettings = mergeSiteSettingsDocs({
    main: decodeFirestoreFields(mainDoc?.fields),
    availability: decodeFirestoreFields(availDoc?.fields),
    homePricing: decodeFirestoreFields(homePricingDoc?.fields),
    reviewsPolicies: decodeFirestoreFields(reviewsDoc?.fields),
    typography: decodeFirestoreFields(typographyDoc?.fields),
  });

  const parsedServices = serviceDocs
    .map((doc) => parseServiceDoc(doc))
    .filter((svc): svc is ScooterService => svc !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));

  const parsedBlogEntries: SitemapBlogEntry[] = blogDocs
    .map((doc): SitemapBlogEntry | null => {
      const f = doc.fields;
      if (!f) return null;
      const slug = readStringField(f, 'slug');
      const title = readStringField(f, 'title');
      if (!slug || !title) return null;
      return {
        slug,
        title,
        summary: readStringField(f, 'summary'),
        publishedAt: readStringField(f, 'publishedAt') || new Date().toISOString().slice(0, 10),
      };
    })
    .filter((entry): entry is SitemapBlogEntry => entry !== null);

  const customDesignPresets = presetDocs
    .map((doc) => {
      const docId = doc.name ? doc.name.split('/').pop() ?? '' : '';
      return normalizeCustomDesignPresetRecord(decodeFirestoreFields(doc.fields), docId);
    })
    .filter((preset): preset is DesignPresetRecord => preset !== null)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  const fromFirestore = Boolean(
    mainDoc ||
      availDoc ||
      homePricingDoc ||
      reviewsDoc ||
      typographyDoc ||
      parsedServices.length > 0 ||
      customDesignPresets.length > 0,
  );

  return {
    robotsTxt,
    adsTxt,
    headFragments,
    siteSettings,
    services: parsedServices.length > 0 ? parsedServices : SCOOTER_SERVICES,
    customDesignPresets,
    publishedBlogPosts:
      parsedBlogEntries.length > 0 ? parsedBlogEntries : STARTER_BLOG_SITEMAP_ENTRIES,
    fromFirestore,
    fetchedAtMs: Date.now(),
  };
}

export async function getLiveSeoRuntime(): Promise<LiveSeoRuntimeData> {
  const now = Date.now();
  if (cachedRuntime && now - cachedRuntime.fetchedAtMs < CACHE_TTL_MS) {
    return cachedRuntime;
  }

  if (!inflightFetch) {
    inflightFetch = loadFreshSeoRuntime()
      .then((data) => {
        cachedRuntime = data;
        return data;
      })
      .finally(() => {
        inflightFetch = null;
      });
  }

  return inflightFetch;
}

export function invalidateSeoRuntimeCache(): void {
  cachedRuntime = null;
}
