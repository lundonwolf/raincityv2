import type { BlogPostRecord } from './blogUtils';

export type PageViewKind = 'blog_post' | 'code_page' | 'blog_index';

export interface PageViewRecord {
  pageKey: string;
  kind: PageViewKind;
  targetKey: string;
  label: string;
  views: number;
  uniqueVisitors: number;
  lastViewedAtIso: string;
  createdAtIso: string;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const CODE_PAGE_TARGETS = {
  errorCodes: {
    pageKey: 'page-error-codes',
    kind: 'code_page' as const,
    targetKey: 'error-codes',
    label: 'Error Code Database',
    route: '/blog/error-codes' as const,
  },
  pSettings: {
    pageKey: 'page-p-settings',
    kind: 'code_page' as const,
    targetKey: 'p-settings',
    label: 'P-Settings Guide',
    route: '/blog/p-settings' as const,
  },
  disassemblyGuides: {
    pageKey: 'page-disassembly-guides',
    kind: 'code_page' as const,
    targetKey: 'disassembly-guides',
    label: 'Disassembly Guides',
    route: '/blog/disassembly-guides' as const,
  },
  blogIndex: {
    pageKey: 'page-blog-index',
    kind: 'blog_index' as const,
    targetKey: 'blog',
    label: 'Blog & Manuals Index',
    route: '/blog' as const,
  },
} as const;

const SESSION_PREFIX = 'rcs_pv_sess_v1:';
const VISITOR_PREFIX = 'rcs_pv_uniq_v1:';

export function sanitizePageViewTargetKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function buildPageViewKey(kind: PageViewKind, targetKey: string): string {
  const safeTarget = sanitizePageViewTargetKey(targetKey) || 'home';
  if (kind === 'blog_post') {
    return `post-${safeTarget}`.slice(0, 128);
  }
  if (kind === 'blog_index') {
    return CODE_PAGE_TARGETS.blogIndex.pageKey;
  }
  return `page-${safeTarget}`.slice(0, 128);
}

export function sanitizePageViewLabel(raw: string, fallback: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (cleaned.length >= 1) return cleaned.slice(0, 140);
  return fallback.slice(0, 140);
}

export interface PageViewAuthIdentity {
  uid?: string | null;
  email?: string | null;
  providerData?: ReadonlyArray<{ email?: string | null }> | null;
}

/**
 * Returns true when the currently signed-in account belongs to a site admin/owner
 * (either via the bootstrapped admin allowlist or a Firestore `role: 'admin'` record)
 * so owner browsing is never counted in public visitor or page view stats.
 */
export function isExcludedAdminVisitor(
  user: PageViewAuthIdentity | null | undefined,
  adminEmails: readonly string[],
  userRole?: string | null,
): boolean {
  if (!user) return false;
  if (typeof userRole === 'string' && userRole.trim().toLowerCase() === 'admin') {
    return true;
  }

  const allowlist = new Set(
    adminEmails.map((item) => item.trim().toLowerCase()).filter(Boolean),
  );
  if (allowlist.size === 0) return false;

  const candidateEmails: string[] = [];
  if (typeof user.email === 'string' && user.email.trim()) {
    candidateEmails.push(user.email.trim().toLowerCase());
  }
  if (Array.isArray(user.providerData)) {
    for (const provider of user.providerData) {
      if (typeof provider?.email === 'string' && provider.email.trim()) {
        candidateEmails.push(provider.email.trim().toLowerCase());
      }
    }
  }

  return candidateEmails.some((email) => allowlist.has(email));
}

/**
 * Deduplicates repeat views of the same page within a single browser session.
 * Returns true if this pageKey has not yet been counted in the current session.
 */
export function claimSessionPageView(
  pageKey: string,
  storage?: StorageLike | null,
): boolean {
  const store = storage ?? getBrowserStorage('sessionStorage');
  if (!store) return true;
  const key = `${SESSION_PREFIX}${pageKey}`;
  try {
    if (store.getItem(key) === '1') {
      return false;
    }
    store.setItem(key, '1');
    return true;
  } catch {
    return true;
  }
}

/**
 * Tracks whether this browser has visited a given pageKey before (PII-free).
 * Returns true only on the first-ever visit from this browser.
 */
export function claimUniqueVisitorPageView(
  pageKey: string,
  storage?: StorageLike | null,
): boolean {
  const store = storage ?? getBrowserStorage('localStorage');
  if (!store) return true;
  const key = `${VISITOR_PREFIX}${pageKey}`;
  try {
    if (store.getItem(key) === '1') {
      return false;
    }
    store.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}

function getBrowserStorage(type: 'localStorage' | 'sessionStorage'): StorageLike | null {
  try {
    if (typeof window === 'undefined') return null;
    return window[type] ?? null;
  } catch {
    return null;
  }
}

export function formatCompactCount(value: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (safe >= 10_000) {
    return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return safe.toLocaleString('en-US');
}

export function formatViewCountLabel(views: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(views) ? views : 0));
  return `${formatCompactCount(safe)} ${safe === 1 ? 'view' : 'views'}`;
}

export function formatVisitorCountLabel(visitors: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(visitors) ? visitors : 0));
  return `${formatCompactCount(safe)} ${safe === 1 ? 'visitor' : 'visitors'}`;
}

export function indexPageViewsByKey(
  records: readonly PageViewRecord[],
): Record<string, PageViewRecord> {
  const map: Record<string, PageViewRecord> = {};
  for (const rec of records) {
    map[rec.pageKey] = rec;
  }
  return map;
}

export function mergePageViewMaps(
  current: Record<string, PageViewRecord>,
  fetchedRecords: readonly PageViewRecord[],
): Record<string, PageViewRecord> {
  const next: Record<string, PageViewRecord> = { ...current };
  for (const incoming of fetchedRecords) {
    const existing = next[incoming.pageKey];
    if (!existing) {
      next[incoming.pageKey] = incoming;
      continue;
    }
    next[incoming.pageKey] = {
      ...incoming,
      views: Math.max(existing.views, incoming.views),
      uniqueVisitors: Math.max(existing.uniqueVisitors, incoming.uniqueVisitors),
      lastViewedAtIso:
        existing.lastViewedAtIso && existing.lastViewedAtIso > incoming.lastViewedAtIso
          ? existing.lastViewedAtIso
          : incoming.lastViewedAtIso,
      createdAtIso: incoming.createdAtIso || existing.createdAtIso,
    };
  }
  return next;
}

export function applyOptimisticPageView(
  prev: Record<string, PageViewRecord>,
  input: {
    pageKey: string;
    kind: PageViewKind;
    targetKey: string;
    label: string;
    incrementUnique: boolean;
    nowIso?: string;
  },
): Record<string, PageViewRecord> {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const existing = prev[input.pageKey];
  const nextRecord: PageViewRecord = existing
    ? {
        ...existing,
        label: sanitizePageViewLabel(input.label, existing.label),
        views: existing.views + 1,
        uniqueVisitors: existing.uniqueVisitors + (input.incrementUnique ? 1 : 0),
        lastViewedAtIso: nowIso,
      }
    : {
        pageKey: input.pageKey,
        kind: input.kind,
        targetKey: input.targetKey,
        label: sanitizePageViewLabel(input.label, input.targetKey),
        views: 1,
        uniqueVisitors: input.incrementUnique ? 1 : 0,
        lastViewedAtIso: nowIso,
        createdAtIso: nowIso,
      };
  return {
    ...prev,
    [input.pageKey]: nextRecord,
  };
}

export interface BlogPostTrafficRow {
  slug: string;
  title: string;
  category: BlogPostRecord['category'] | 'archived';
  views: number;
  uniqueVisitors: number;
  lastViewedAtIso: string;
}

export interface CodePageTrafficRow {
  pageKey: string;
  targetKey: string;
  label: string;
  views: number;
  uniqueVisitors: number;
  lastViewedAtIso: string;
}

export interface ContentTrafficSummary {
  totalViews: number;
  totalUniqueVisitors: number;
  blogPostViews: number;
  blogPostUniqueVisitors: number;
  codePageViews: number;
  codePageUniqueVisitors: number;
  blogIndexViews: number;
  blogIndexUniqueVisitors: number;
  codePages: CodePageTrafficRow[];
  blogPosts: BlogPostTrafficRow[];
  topPost: BlogPostTrafficRow | null;
}

export function summarizeContentTraffic(
  records: readonly PageViewRecord[],
  posts: readonly BlogPostRecord[],
): ContentTrafficSummary {
  const byKey = indexPageViewsByKey(records);

  const errorCodesRec = byKey[CODE_PAGE_TARGETS.errorCodes.pageKey];
  const pSettingsRec = byKey[CODE_PAGE_TARGETS.pSettings.pageKey];
  const disassemblyGuidesRec = byKey[CODE_PAGE_TARGETS.disassemblyGuides.pageKey];
  const blogIndexRec = byKey[CODE_PAGE_TARGETS.blogIndex.pageKey];

  const codePages: CodePageTrafficRow[] = [
    {
      pageKey: CODE_PAGE_TARGETS.errorCodes.pageKey,
      targetKey: CODE_PAGE_TARGETS.errorCodes.targetKey,
      label: CODE_PAGE_TARGETS.errorCodes.label,
      views: errorCodesRec?.views ?? 0,
      uniqueVisitors: errorCodesRec?.uniqueVisitors ?? 0,
      lastViewedAtIso: errorCodesRec?.lastViewedAtIso ?? '',
    },
    {
      pageKey: CODE_PAGE_TARGETS.pSettings.pageKey,
      targetKey: CODE_PAGE_TARGETS.pSettings.targetKey,
      label: CODE_PAGE_TARGETS.pSettings.label,
      views: pSettingsRec?.views ?? 0,
      uniqueVisitors: pSettingsRec?.uniqueVisitors ?? 0,
      lastViewedAtIso: pSettingsRec?.lastViewedAtIso ?? '',
    },
    {
      pageKey: CODE_PAGE_TARGETS.disassemblyGuides.pageKey,
      targetKey: CODE_PAGE_TARGETS.disassemblyGuides.targetKey,
      label: CODE_PAGE_TARGETS.disassemblyGuides.label,
      views: disassemblyGuidesRec?.views ?? 0,
      uniqueVisitors: disassemblyGuidesRec?.uniqueVisitors ?? 0,
      lastViewedAtIso: disassemblyGuidesRec?.lastViewedAtIso ?? '',
    },
    {
      pageKey: CODE_PAGE_TARGETS.blogIndex.pageKey,
      targetKey: CODE_PAGE_TARGETS.blogIndex.targetKey,
      label: CODE_PAGE_TARGETS.blogIndex.label,
      views: blogIndexRec?.views ?? 0,
      uniqueVisitors: blogIndexRec?.uniqueVisitors ?? 0,
      lastViewedAtIso: blogIndexRec?.lastViewedAtIso ?? '',
    },
  ];

  const seenSlugs = new Set<string>();
  const blogRows: BlogPostTrafficRow[] = [];

  for (const post of posts) {
    const key = buildPageViewKey('blog_post', post.slug);
    const rec = byKey[key];
    seenSlugs.add(post.slug);
    blogRows.push({
      slug: post.slug,
      title: post.title,
      category: post.category,
      views: rec?.views ?? 0,
      uniqueVisitors: rec?.uniqueVisitors ?? 0,
      lastViewedAtIso: rec?.lastViewedAtIso ?? '',
    });
  }

  // Include any tracked blog posts that might have been archived or renamed
  for (const rec of records) {
    if (rec.kind === 'blog_post' && !seenSlugs.has(rec.targetKey)) {
      blogRows.push({
        slug: rec.targetKey,
        title: rec.label || rec.targetKey,
        category: 'archived',
        views: rec.views,
        uniqueVisitors: rec.uniqueVisitors,
        lastViewedAtIso: rec.lastViewedAtIso,
      });
    }
  }

  blogRows.sort((a, b) => {
    if (b.views !== a.views) return b.views - a.views;
    if (b.uniqueVisitors !== a.uniqueVisitors) return b.uniqueVisitors - a.uniqueVisitors;
    return a.title.localeCompare(b.title);
  });

  const blogPostViews = blogRows.reduce((sum, row) => sum + row.views, 0);
  const blogPostUniqueVisitors = blogRows.reduce((sum, row) => sum + row.uniqueVisitors, 0);
  const codePageViews =
    (errorCodesRec?.views ?? 0) +
    (pSettingsRec?.views ?? 0) +
    (disassemblyGuidesRec?.views ?? 0);
  const codePageUniqueVisitors =
    (errorCodesRec?.uniqueVisitors ?? 0) +
    (pSettingsRec?.uniqueVisitors ?? 0) +
    (disassemblyGuidesRec?.uniqueVisitors ?? 0);
  const blogIndexViews = blogIndexRec?.views ?? 0;
  const blogIndexUniqueVisitors = blogIndexRec?.uniqueVisitors ?? 0;

  return {
    totalViews: blogPostViews + codePageViews + blogIndexViews,
    totalUniqueVisitors:
      blogPostUniqueVisitors + codePageUniqueVisitors + blogIndexUniqueVisitors,
    blogPostViews,
    blogPostUniqueVisitors,
    codePageViews,
    codePageUniqueVisitors,
    blogIndexViews,
    blogIndexUniqueVisitors,
    codePages,
    blogPosts: blogRows,
    topPost: blogRows.find((r) => r.views > 0) ?? null,
  };
}
