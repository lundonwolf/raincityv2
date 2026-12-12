import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CODE_PAGE_TARGETS,
  applyOptimisticPageView,
  buildPageViewKey,
  claimSessionPageView,
  claimUniqueVisitorPageView,
  formatCompactCount,
  formatViewCountLabel,
  formatVisitorCountLabel,
  mergePageViewMaps,
  sanitizePageViewTargetKey,
  summarizeContentTraffic,
  type PageViewRecord,
  type StorageLike,
} from './pageViews';
import { STARTER_BLOG_POSTS } from './blogUtils';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

test('buildPageViewKey generates strict Firestore-safe IDs for blog posts and code pages', () => {
  assert.equal(buildPageViewKey('code_page', 'error-codes'), 'page-error-codes');
  assert.equal(buildPageViewKey('code_page', 'p-settings'), 'page-p-settings');
  assert.equal(buildPageViewKey('blog_index', 'blog'), 'page-blog-index');
  assert.equal(
    buildPageViewKey('blog_post', 'Segway Ninebot Max Error 14!'),
    'post-segway-ninebot-max-error-14',
  );
  assert.match(buildPageViewKey('blog_post', 'a/b?c=1&d=2'), /^[a-zA-Z0-9_-]+$/);
  assert.equal(sanitizePageViewTargetKey('   ///   '), '');
});

test('claimSessionPageView and claimUniqueVisitorPageView deduplicate repeat visits per storage scope', () => {
  const sessionStore = createMemoryStorage();
  const localStore = createMemoryStorage();

  assert.equal(claimSessionPageView('page-error-codes', sessionStore), true);
  assert.equal(claimSessionPageView('page-error-codes', sessionStore), false);
  assert.equal(claimSessionPageView('page-p-settings', sessionStore), true);

  assert.equal(claimUniqueVisitorPageView('page-error-codes', localStore), true);
  assert.equal(claimUniqueVisitorPageView('page-error-codes', localStore), false);
  assert.equal(claimUniqueVisitorPageView('post-brake-tune', localStore), true);
});

test('applyOptimisticPageView creates and increments records cleanly', () => {
  const first = applyOptimisticPageView(
    {},
    {
      pageKey: 'page-error-codes',
      kind: 'code_page',
      targetKey: 'error-codes',
      label: 'Error Code Database',
      incrementUnique: true,
      nowIso: '2026-12-12T10:00:00Z',
    },
  );
  assert.equal(first['page-error-codes'].views, 1);
  assert.equal(first['page-error-codes'].uniqueVisitors, 1);

  const second = applyOptimisticPageView(first, {
    pageKey: 'page-error-codes',
    kind: 'code_page',
    targetKey: 'error-codes',
    label: 'Error Code Database',
    incrementUnique: false,
    nowIso: '2026-12-12T11:00:00Z',
  });
  assert.equal(second['page-error-codes'].views, 2);
  assert.equal(second['page-error-codes'].uniqueVisitors, 1);
  assert.equal(second['page-error-codes'].lastViewedAtIso, '2026-12-12T11:00:00Z');
});

test('summarizeContentTraffic aggregates code pages and blog posts and ranks top articles', () => {
  const firstPost = STARTER_BLOG_POSTS[0];
  const secondPost = STARTER_BLOG_POSTS[1];

  const records: PageViewRecord[] = [
    {
      pageKey: CODE_PAGE_TARGETS.errorCodes.pageKey,
      kind: 'code_page',
      targetKey: 'error-codes',
      label: 'Error Code Database',
      views: 120,
      uniqueVisitors: 84,
      lastViewedAtIso: '2026-12-12T10:00:00Z',
      createdAtIso: '2026-12-01T00:00:00Z',
    },
    {
      pageKey: CODE_PAGE_TARGETS.pSettings.pageKey,
      kind: 'code_page',
      targetKey: 'p-settings',
      label: 'P-Settings Guide',
      views: 45,
      uniqueVisitors: 30,
      lastViewedAtIso: '2026-12-12T09:00:00Z',
      createdAtIso: '2026-12-01T00:00:00Z',
    },
    {
      pageKey: CODE_PAGE_TARGETS.blogIndex.pageKey,
      kind: 'blog_index',
      targetKey: 'blog',
      label: 'Blog & Manuals Index',
      views: 60,
      uniqueVisitors: 40,
      lastViewedAtIso: '2026-12-12T08:00:00Z',
      createdAtIso: '2026-12-01T00:00:00Z',
    },
    {
      pageKey: buildPageViewKey('blog_post', secondPost.slug),
      kind: 'blog_post',
      targetKey: secondPost.slug,
      label: secondPost.title,
      views: 55,
      uniqueVisitors: 41,
      lastViewedAtIso: '2026-12-12T07:00:00Z',
      createdAtIso: '2026-12-01T00:00:00Z',
    },
    {
      pageKey: buildPageViewKey('blog_post', firstPost.slug),
      kind: 'blog_post',
      targetKey: firstPost.slug,
      label: firstPost.title,
      views: 18,
      uniqueVisitors: 12,
      lastViewedAtIso: '2026-12-12T06:00:00Z',
      createdAtIso: '2026-12-01T00:00:00Z',
    },
  ];

  const summary = summarizeContentTraffic(records, [firstPost, secondPost]);
  assert.equal(summary.codePageViews, 165);
  assert.equal(summary.codePageUniqueVisitors, 114);
  assert.equal(summary.blogPostViews, 73);
  assert.equal(summary.blogPostUniqueVisitors, 53);
  assert.equal(summary.blogIndexViews, 60);
  assert.equal(summary.totalViews, 298);
  assert.equal(summary.totalUniqueVisitors, 207);
  assert.equal(summary.topPost?.slug, secondPost.slug);
  assert.equal(summary.blogPosts[0].slug, secondPost.slug);
  assert.equal(summary.blogPosts[1].slug, firstPost.slug);
});

test('view and visitor label formatters handle singular, plural, and large numbers', () => {
  assert.equal(formatViewCountLabel(0), '0 views');
  assert.equal(formatViewCountLabel(1), '1 view');
  assert.equal(formatViewCountLabel(42), '42 views');
  assert.equal(formatVisitorCountLabel(1), '1 visitor');
  assert.equal(formatVisitorCountLabel(12), '12 visitors');
  assert.equal(formatCompactCount(12400), '12.4k');
  assert.equal(formatCompactCount(1500000), '1.5M');
});

test('mergePageViewMaps preserves optimistic increments against stale server snapshots', () => {
  const optimistic = applyOptimisticPageView(
    {},
    {
      pageKey: CODE_PAGE_TARGETS.errorCodes.pageKey,
      kind: 'code_page',
      targetKey: CODE_PAGE_TARGETS.errorCodes.targetKey,
      label: CODE_PAGE_TARGETS.errorCodes.label,
      incrementUnique: true,
      nowIso: '2026-12-12T12:00:00.000Z',
    },
  );
  const mergedEmpty = mergePageViewMaps(optimistic, []);
  assert.equal(mergedEmpty[CODE_PAGE_TARGETS.errorCodes.pageKey]?.views, 1);
  assert.equal(mergedEmpty[CODE_PAGE_TARGETS.errorCodes.pageKey]?.uniqueVisitors, 1);

  const mergedHigher = mergePageViewMaps(optimistic, [
    {
      pageKey: CODE_PAGE_TARGETS.errorCodes.pageKey,
      kind: 'code_page',
      targetKey: CODE_PAGE_TARGETS.errorCodes.targetKey,
      label: CODE_PAGE_TARGETS.errorCodes.label,
      views: 15,
      uniqueVisitors: 11,
      createdAtIso: '2026-12-01T00:00:00.000Z',
      lastViewedAtIso: '2026-12-12T12:05:00.000Z',
    },
  ]);
  assert.equal(mergedHigher[CODE_PAGE_TARGETS.errorCodes.pageKey]?.views, 15);
  assert.equal(mergedHigher[CODE_PAGE_TARGETS.errorCodes.pageKey]?.uniqueVisitors, 11);
});
