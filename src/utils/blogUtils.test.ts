import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOG_FIELD_LIMITS,
  STARTER_BLOG_POSTS,
  estimateBlogReadTime,
  filterBlogPosts,
  formatBlogDate,
  parseBlogBlocks,
  parseCommaList,
  parseInlineTokens,
  sanitizeBlogCoverImageUrl,
  sanitizeExternalManualUrl,
  slugifyBlogTitle,
  validateBlogPostDraft,
} from './blogUtils';
import { isBlogRoute, normalizeRoute, parseBlogSlugFromPath } from '../types/routes';

test('slugifyBlogTitle generates clean lowercase URL slugs within blueprint bounds', () => {
  assert.equal(
    slugifyBlogTitle('Segway Ninebot Max G30 — Error 14 & Throttle Fix!'),
    'segway-ninebot-max-g30-error-14-throttle-fix',
  );
  assert.equal(slugifyBlogTitle('   ***   '), '');
  assert.ok(slugifyBlogTitle('a'.repeat(140)).length <= BLOG_FIELD_LIMITS.slugMax);
});

test('route helpers recognize /blog and valid /blog/:slug paths while rejecting malformed slugs', () => {
  assert.equal(normalizeRoute('/blog'), '/blog');
  assert.equal(normalizeRoute('/blog/'), '/blog');
  assert.equal(normalizeRoute('/blog/ninebot-e14-fix'), '/blog/ninebot-e14-fix');
  assert.equal(normalizeRoute('/blog/Ninebot-E14-Fix/'), '/blog/ninebot-e14-fix');
  assert.equal(parseBlogSlugFromPath('/blog/apollo-tire-swap'), 'apollo-tire-swap');
  assert.equal(parseBlogSlugFromPath('/blog/bad slug!'), null);
  assert.equal(parseBlogSlugFromPath('/blog/a'), null);
  assert.equal(normalizeRoute('/blog/../../etc/passwd'), '/');
  assert.equal(isBlogRoute('/blog'), true);
  assert.equal(isBlogRoute('/blog/ninebot-e14-fix'), true);
  assert.equal(isBlogRoute('/pricing'), false);
});

test('sanitizeExternalManualUrl and sanitizeBlogCoverImageUrl block unsafe schemes', () => {
  assert.equal(
    sanitizeExternalManualUrl('https://service.segway.com/manuals/max-g30.pdf'),
    'https://service.segway.com/manuals/max-g30.pdf',
  );
  assert.equal(sanitizeExternalManualUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalManualUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalManualUrl('ftp://files.example.com/manual.pdf'), '');

  assert.equal(sanitizeBlogCoverImageUrl('preset:electrical'), 'preset:electrical');
  assert.equal(sanitizeBlogCoverImageUrl('/uploads/hero-12345-abcd.webp'), '/uploads/hero-12345-abcd.webp');
  assert.equal(sanitizeBlogCoverImageUrl('https://cdn.example.com/photo.jpg'), 'https://cdn.example.com/photo.jpg');
  assert.equal(sanitizeBlogCoverImageUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeBlogCoverImageUrl('/uploads/../secret.png'), '');
});

test('parseBlogBlocks and parseInlineTokens structure markdown safely without HTML execution', () => {
  const md = `## Fault Codes
Check **throttle** with \`E14\` first.

### Next Steps
- Unplug stem cable
- Check pins for corrosion

1. Reconnect harness
2. Power test

\`\`\`
Red -> +5V
Black -> GND
\`\`\`

> Always unplug the battery first.`;

  const blocks = parseBlogBlocks(md);
  assert.equal(blocks[0].type, 'h2');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'h3');
  assert.equal(blocks[3].type, 'ul');
  assert.equal(blocks[4].type, 'ol');
  assert.equal(blocks[5].type, 'codeblock');
  assert.equal(blocks[6].type, 'callout');

  const inline = parseInlineTokens('Check **throttle** with `E14` first.');
  assert.deepEqual(inline, [
    { type: 'text', value: 'Check ' },
    { type: 'bold', value: 'throttle' },
    { type: 'text', value: ' with ' },
    { type: 'code', value: 'E14' },
    { type: 'text', value: ' first.' },
  ]);
});

test('filterBlogPosts matches error codes, scooter models, categories, and draft/published status', () => {
  const byCode = filterBlogPosts(STARTER_BLOG_POSTS, { query: 'E14', status: 'published' });
  assert.equal(byCode.length, 1);
  assert.equal(byCode[0].slug, 'segway-ninebot-max-error-codes-e10-e14-e15-e18');

  const manuals = filterBlogPosts(STARTER_BLOG_POSTS, { category: 'manual', status: 'published' });
  assert.equal(manuals.length, 1);
  assert.equal(manuals[0].category, 'manual');

  const byModel = filterBlogPosts(STARTER_BLOG_POSTS, { query: 'Apollo City', status: 'published' });
  assert.equal(byModel.length, 1);
  assert.equal(byModel[0].category, 'repair-job');
});

test('validateBlogPostDraft enforces blueprint boundaries and normalizes valid drafts', () => {
  const bad = validateBlogPostDraft({
    slug: '',
    title: 'Hi',
    category: 'error-codes',
    summary: 'Short',
    content: 'Too short',
    scooterModels: [],
    errorCodes: [],
    tags: [],
    coverImageUrl: 'javascript:alert(1)',
    coverImageAlt: '',
    manualUrl: 'javascript:alert(2)',
    manualLabel: '',
    status: 'published',
    featured: false,
    authorName: 'Rain City Scooter',
    publishedAt: 'bad-date',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.summary);
  assert.ok(bad.errors.content);
  assert.ok(bad.errors.coverImageUrl);
  assert.ok(bad.errors.manualUrl);
  assert.ok(bad.errors.publishedAt);

  const good = validateBlogPostDraft({
    slug: '',
    title: 'Hiboy S2 Pro Error E2 Throttle Guide',
    category: 'error-codes',
    summary: 'How to diagnose and replace a faulty throttle hall sensor on Hiboy S2 Pro scooters.',
    content: '## Diagnosis\nCheck the 3-pin throttle connector for loose pins or moisture before replacing the unit.',
    scooterModels: ['Hiboy S2 Pro'],
    errorCodes: ['E2', 'E02'],
    tags: ['Hiboy', 'Throttle'],
    coverImageUrl: 'preset:electrical',
    coverImageAlt: 'Diagnostic bench',
    manualUrl: 'https://example.com/hiboy-s2-manual.pdf',
    manualLabel: 'Hiboy S2 Service Manual',
    status: 'draft',
    featured: false,
    authorName: 'Rain City Scooter',
    publishedAt: '2026-12-04',
  });
  assert.equal(good.valid, true);
  assert.equal(good.normalized?.slug, 'hiboy-s2-pro-error-e2-throttle-guide');
  assert.equal(good.normalized?.status, 'draft');
  assert.ok((good.normalized?.readTimeMinutes ?? 0) >= 1);
});

test('parseCommaList, estimateBlogReadTime, and formatBlogDate handle edge inputs cleanly', () => {
  assert.deepEqual(parseCommaList('E14, e14, E15, , E18', 10, 20), ['E14', 'E15', 'E18']);
  assert.equal(estimateBlogReadTime('one two three'), 1);
  assert.equal(formatBlogDate('2026-12-04'), 'Dec 4, 2026');
});
