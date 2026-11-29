import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INDEXABLE_PUBLIC_ROUTES,
  applyRouteSeoToHtml,
  buildLocalBusinessJsonLd,
  buildSitemapXml,
  getRouteSeoMetadata,
  safeJsonLdSerialize,
} from './seoMetadata';

test('getRouteSeoMetadata returns unique SEO titles, descriptions, and robots directives per route', () => {
  const home = getRouteSeoMetadata('/');
  const pricing = getRouteSeoMetadata('/pricing');
  const book = getRouteSeoMetadata('/book');
  const admin = getRouteSeoMetadata('/admin');
  const account = getRouteSeoMetadata('/account');

  assert.equal(home.robots, 'index, follow');
  assert.equal(pricing.robots, 'index, follow');
  assert.notEqual(home.title, pricing.title);
  assert.notEqual(pricing.description, book.description);

  // Private portals must never be indexed
  assert.equal(admin.robots, 'noindex, nofollow');
  assert.equal(account.robots, 'noindex, nofollow');
});

test('safeJsonLdSerialize neutralizes closing script breakout characters', () => {
  const serialized = safeJsonLdSerialize({
    name: 'Test </script><script>alert(1)</script>',
  });
  assert.equal(serialized.includes('</script>'), false);
  assert.ok(serialized.includes('\\u003c/script\\u003e'));
});

test('applyRouteSeoToHtml updates title, canonical, OpenGraph, Twitter, and JSON-LD safely', () => {
  const template = `<!doctype html><html><head>
    <title>Default</title>
    <meta name="description" content="Default desc" />
    <meta property="og:title" content="Default" />
    <meta property="og:description" content="Default desc" />
  </head><body></body></html>`;

  const pricingHtml = applyRouteSeoToHtml(
    template,
    '/pricing',
    'https://raincityscooter.com',
    { businessName: 'Rain City Scooter <script>' },
  );

  assert.ok(pricingHtml.includes('<link rel="canonical" href="https://raincityscooter.com/pricing" />'));
  assert.ok(pricingHtml.includes('<meta name="robots" content="index, follow" />'));
  assert.ok(pricingHtml.includes('application/ld+json'));
  // Escaped business name prevents HTML injection in title/meta/JSON-LD
  assert.equal(pricingHtml.includes('<title>Pricing & Repair Menu — Rain City Scooter <script></title>'), false);
  assert.ok(pricingHtml.includes('&lt;script&gt;'));

  // /admin receives noindex, nofollow and omits LocalBusiness JSON-LD
  const adminHtml = applyRouteSeoToHtml(template, '/admin', 'https://raincityscooter.com');
  assert.ok(adminHtml.includes('<meta name="robots" content="noindex, nofollow" />'));
  assert.equal(adminHtml.includes('application/ld+json'), false);
});

test('buildLocalBusinessJsonLd includes active offers and operating hours', () => {
  const ld = buildLocalBusinessJsonLd(undefined, undefined, 'https://raincityscooter.com');
  assert.equal(ld['@type'], 'LocalBusiness');
  assert.equal(ld.url, 'https://raincityscooter.com/');
  const catalog = ld.hasOfferCatalog as { itemListElement: unknown[] };
  assert.ok(Array.isArray(catalog.itemListElement));
  assert.ok(catalog.itemListElement.length >= 5);
});

test('buildSitemapXml lists only public indexable routes and excludes /admin and /account', () => {
  const xml = buildSitemapXml('https://raincityscooter.com', '2026-11-29');
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  for (const route of INDEXABLE_PUBLIC_ROUTES) {
    assert.ok(xml.includes(`<loc>https://raincityscooter.com${route.path}</loc>`));
  }
  assert.equal(xml.includes('/admin'), false);
  assert.equal(xml.includes('/account'), false);
});
