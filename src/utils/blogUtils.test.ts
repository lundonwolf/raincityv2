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
  parseSafeVideoEmbedUrl,
  sanitizeBlogCoverImageUrl,
  sanitizeBlogLinkHref,
  sanitizeExternalManualUrl,
  slugifyBlogTitle,
  validateBlogPostDraft,
} from './blogUtils';
import {
  buildGalleryMarkdown,
  buildMarkdownTable,
  buildPdfEmbedMarkdown,
  insertBlockSnippet,
  wrapSelectionWithMarkers,
} from './blogEditorHelpers';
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
  assert.equal(
    sanitizeExternalManualUrl('/assets/ninebot-g30-manual.pdf'),
    '/assets/ninebot-g30-manual.pdf',
  );
  assert.equal(
    sanitizeExternalManualUrl('/pdfs/wiring-diagram.pdf'),
    '/pdfs/wiring-diagram.pdf',
  );
  assert.equal(sanitizeExternalManualUrl('/assets/../secret.pdf'), '');
  assert.equal(sanitizeExternalManualUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalManualUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalManualUrl('ftp://files.example.com/manual.pdf'), '');

  assert.equal(sanitizeBlogCoverImageUrl('preset:electrical'), 'preset:electrical');
  assert.equal(sanitizeBlogCoverImageUrl('/uploads/hero-12345-abcd.webp'), '/uploads/hero-12345-abcd.webp');
  assert.equal(sanitizeBlogCoverImageUrl('https://cdn.example.com/photo.jpg'), 'https://cdn.example.com/photo.jpg');
  assert.equal(sanitizeBlogCoverImageUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeBlogCoverImageUrl('/uploads/../secret.png'), '');

  assert.deepEqual(sanitizeBlogLinkHref('/book'), { href: '/book', external: false });
  assert.deepEqual(sanitizeBlogLinkHref('https://segway.com/manual.pdf'), {
    href: 'https://segway.com/manual.pdf',
    external: true,
  });
  assert.equal(sanitizeBlogLinkHref('javascript:alert(1)'), null);
  assert.equal(sanitizeBlogLinkHref('//evil.example.com/phish'), null);

  assert.deepEqual(parseSafeVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ'), {
    embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    provider: 'youtube',
  });
  assert.deepEqual(parseSafeVideoEmbedUrl('https://vimeo.com/123456789'), {
    embedUrl: 'https://player.vimeo.com/video/123456789',
    provider: 'vimeo',
  });
  assert.equal(parseSafeVideoEmbedUrl('https://evil.example.com/embed/123'), null);
});

test('parseBlogBlocks parses tables, collapsibles, galleries, checklists, callouts, columns, specs, videos, and buttons safely', () => {
  const md = `[toc]

## Fault Codes
Check **throttle** with \`E14\` first.

| Code | Part | Time |
| :--- | :---: | ---: |
| \`E14\` | Throttle | 35 min |
| \`E15\` | Brake | 30 min |

### Checklist
- [x] Disconnect XT60
- [ ] Check 5V rail

:::details[open] Bench Troubleshooting
- Unplug stem cable
- Verify \`+5V\` feed
:::

:::gallery[3]
![Bench photo](preset:electrical "Bench setup")
![Bad photo](javascript:alert(1) "Blocked")
![Brake photo](preset:brake "Rotor check")
:::

:::columns
### Before
- Melted plugs
|||
### After
- MR60 plug
:::

:::specs
Tire Size :: 10x2.75"
Pressure :: 48 PSI
:::

:::warning Rain Notice
Dry deck before charging.
:::

\`\`\`wiring
Red -> +5V
Black -> GND
\`\`\`

:::video https://www.youtube.com/watch?v=dQw4w9WgXcQ | Repair walkthrough :::

:::button [Book Now](/book) :::

---`;

  const blocks = parseBlogBlocks(md);
  assert.equal(blocks[0].type, 'toc');
  assert.equal(blocks[1].type, 'h2');
  assert.equal(blocks[2].type, 'paragraph');

  const tableBlock = blocks[3];
  assert.equal(tableBlock.type, 'table');
  if (tableBlock.type === 'table') {
    assert.deepEqual(tableBlock.headers, ['Code', 'Part', 'Time']);
    assert.deepEqual(tableBlock.alignments, ['left', 'center', 'right']);
    assert.equal(tableBlock.rows.length, 2);
  }

  assert.equal(blocks[4].type, 'h3');
  const checklistBlock = blocks[5];
  assert.equal(checklistBlock.type, 'checklist');
  if (checklistBlock.type === 'checklist') {
    assert.equal(checklistBlock.items[0].checked, true);
    assert.equal(checklistBlock.items[1].checked, false);
  }

  const detailsBlock = blocks[6];
  assert.equal(detailsBlock.type, 'details');
  if (detailsBlock.type === 'details') {
    assert.equal(detailsBlock.defaultOpen, true);
    assert.equal(detailsBlock.summary, 'Bench Troubleshooting');
    assert.equal(detailsBlock.blocks[0].type, 'ul');
  }

  const galleryBlock = blocks[7];
  assert.equal(galleryBlock.type, 'gallery');
  if (galleryBlock.type === 'gallery') {
    assert.equal(galleryBlock.columns, 3);
    assert.equal(galleryBlock.items.length, 2); // unsafe javascript: item filtered out
    assert.equal(galleryBlock.items[0].caption, 'Bench setup');
  }

  const colsBlock = blocks[8];
  assert.equal(colsBlock.type, 'columns');
  if (colsBlock.type === 'columns') {
    assert.equal(colsBlock.left[0].type, 'h3');
    assert.equal(colsBlock.right[0].type, 'h3');
  }

  const specsBlock = blocks[9];
  assert.equal(specsBlock.type, 'specs');
  if (specsBlock.type === 'specs') {
    assert.equal(specsBlock.items.length, 2);
    assert.equal(specsBlock.items[1].value, '48 PSI');
  }

  const calloutBlock = blocks[10];
  assert.equal(calloutBlock.type, 'callout');
  if (calloutBlock.type === 'callout') {
    assert.equal(calloutBlock.variant, 'warning');
    assert.equal(calloutBlock.title, 'Rain Notice');
  }

  const codeBlock = blocks[11];
  assert.equal(codeBlock.type, 'codeblock');
  if (codeBlock.type === 'codeblock') {
    assert.equal(codeBlock.language, 'wiring');
  }

  const videoBlock = blocks[12];
  assert.equal(videoBlock.type, 'video');
  if (videoBlock.type === 'video') {
    assert.equal(videoBlock.provider, 'youtube');
    assert.equal(videoBlock.caption, 'Repair walkthrough');
  }

  const buttonBlock = blocks[13];
  assert.equal(buttonBlock.type, 'button');
  if (buttonBlock.type === 'button') {
    assert.equal(buttonBlock.href, '/book');
    assert.equal(buttonBlock.external, false);
  }

  assert.equal(blocks[14].type, 'hr');
});

test('parseInlineTokens parses B/I/U/S/highlight/code/kbd/sup/sub/links and blocks javascript: URLs', () => {
  const inline = parseInlineTokens(
    '**bold** *italic* ++under++ ~~old~~ ==key== `E14` [[Power]] mm^2^ H~2~O [Book](/book) [Bad](javascript:alert(1))',
  );
  const types = inline.filter((t) => t.type !== 'text').map((t) => t.type);
  assert.deepEqual(types, [
    'bold',
    'italic',
    'underline',
    'strike',
    'highlight',
    'code',
    'kbd',
    'sup',
    'sub',
    'link',
  ]);
  // Unsafe link falls back to plain text 'Bad' rather than a link token
  assert.equal(inline.some((t) => t.type === 'text' && t.value === 'Bad'), true);
});

test('blogEditorHelpers wraps/toggles selections and builds tables and galleries cleanly', () => {
  const wrapped = wrapSelectionWithMarkers('hello world', 6, 11, '**', '**', 'bold');
  assert.equal(wrapped.nextValue, 'hello **world**');

  const toggled = wrapSelectionWithMarkers(
    wrapped.nextValue,
    wrapped.selectionStart,
    wrapped.selectionEnd,
    '**',
    '**',
    'bold',
  );
  assert.equal(toggled.nextValue, 'hello world');

  const inserted = insertBlockSnippet('Intro', 5, 5, '---');
  assert.equal(inserted.nextValue, 'Intro\n\n---\n');

  const tableMd = buildMarkdownTable(3, 2, 'blank');
  const parsedTable = parseBlogBlocks(tableMd);
  assert.equal(parsedTable[0].type, 'table');
  if (parsedTable[0].type === 'table') {
    assert.equal(parsedTable[0].headers.length, 3);
    assert.equal(parsedTable[0].rows.length, 2);
  }

  const galleryMd = buildGalleryMarkdown(
    [
      { url: 'preset:tire', alt: 'Tire', caption: 'Mounted bead' },
      { url: 'preset:brake', alt: 'Brake', caption: 'Aligned rotor' },
    ],
    2,
  );
  const parsedGallery = parseBlogBlocks(galleryMd);
  assert.equal(parsedGallery[0].type, 'gallery');
  if (parsedGallery[0].type === 'gallery') {
    assert.equal(parsedGallery[0].columns, 2);
    assert.equal(parsedGallery[0].items.length, 2);
  }

  const pdfMd = [
    buildPdfEmbedMarkdown('/assets/ninebot-g30-manual.pdf', 'Ninebot Max G30 Manual', 860),
    buildPdfEmbedMarkdown(
      'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/view?usp=sharing',
      'Wiring Diagram',
    ),
    ':::pdf javascript:alert(1) | Blocked :::',
  ].join('\n\n');

  const parsedPdfs = parseBlogBlocks(pdfMd);
  assert.equal(parsedPdfs.length, 2);
  assert.equal(parsedPdfs[0].type, 'pdf');
  if (parsedPdfs[0].type === 'pdf') {
    assert.equal(parsedPdfs[0].url, '/assets/ninebot-g30-manual.pdf');
    assert.equal(parsedPdfs[0].title, 'Ninebot Max G30 Manual');
    assert.equal(parsedPdfs[0].height, 860);
    assert.equal(parsedPdfs[0].provider, 'direct');
  }
  assert.equal(parsedPdfs[1].type, 'pdf');
  if (parsedPdfs[1].type === 'pdf') {
    assert.equal(parsedPdfs[1].provider, 'google-drive');
    assert.equal(
      parsedPdfs[1].embedUrl,
      'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz/preview',
    );
    assert.equal(parsedPdfs[1].height, 640);
  }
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
