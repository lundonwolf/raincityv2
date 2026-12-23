import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CODE_SNIPPETS, type CodeSnippetRecord } from '../data/scooterData';
import {
  SNIPPET_STARTER_TEMPLATES,
  generateSnippetId,
  getEnabledSnippetsForPlacement,
  getSnippetCodePreview,
  hasAdSenseSlotWidth,
  isAdSensePushScript,
  isBlockedSnippetAttr,
  isSafeSnippetUrl,
  isValidSnippetPlacement,
  validateCodeSnippetInput,
} from './codeSnippets';

test('generateSnippetId creates Firestore-safe alphanumeric hyphenated IDs', () => {
  const id = generateSnippetId('Google Reviews (Trustindex)!', 173000012345);
  assert.match(id, /^[a-zA-Z0-9_-]{2,64}$/);
  assert.ok(id.startsWith('google-reviews-trustindex-'));

  const fallback = generateSnippetId('!!!', 173000099999);
  assert.match(fallback, /^snippet-\d{5}$/);
});

test('isSafeSnippetUrl permits https/http/relative URLs and blocks javascript/data/vbscript', () => {
  assert.equal(isSafeSnippetUrl('https://cdn.trustindex.io/loader.js?abc'), true);
  assert.equal(
    isSafeSnippetUrl(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456',
    ),
    true,
  );
  assert.equal(isSafeSnippetUrl('//cdn.example.com/widget.js'), true);
  assert.equal(isSafeSnippetUrl('/assets/embed.js'), true);
  assert.equal(isSafeSnippetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeSnippetUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeSnippetUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeSnippetUrl(''), false);
});

test('validateCodeSnippetInput validates name, placement, length, and unsafe URLs', () => {
  const bad = validateCodeSnippetInput({
    name: 'A',
    placement: 'invalid_slot',
    code: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.placement);
  assert.ok(bad.errors.code);

  const unsafe = validateCodeSnippetInput({
    name: 'Bad Link',
    placement: 'home_section',
    code: '<a href="javascript:alert(1)">Click</a>',
  });
  assert.equal(unsafe.valid, false);
  assert.match(unsafe.errors.code ?? '', /unsafe/i);

  const good = validateCodeSnippetInput({
    name: 'Trustindex Reviews',
    placement: 'reviews_section',
    code: "<script defer async src='https://cdn.trustindex.io/loader.js?630546f86466713ee556f97ca06'></script>",
  });
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('top_banner and bottom_banner support Google AdSense display ad snippets', () => {
  assert.equal(isValidSnippetPlacement('top_banner'), true);
  assert.equal(isValidSnippetPlacement('bottom_banner'), true);
  assert.equal(isValidSnippetPlacement('sidebar_ad'), false);

  const adsenseCode = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456" crossorigin="anonymous"></script>
<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-1234567890123456" data-ad-slot="1234567890" data-ad-format="horizontal" data-full-width-responsive="true"></ins>
<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>`;

  assert.equal(
    validateCodeSnippetInput({
      name: 'AdSense Top Banner',
      placement: 'top_banner',
      code: adsenseCode,
    }).valid,
    true,
  );

  assert.equal(
    validateCodeSnippetInput({
      name: 'AdSense Bottom Banner',
      placement: 'bottom_banner',
      code: adsenseCode,
    }).valid,
    true,
  );

  const topTpl = SNIPPET_STARTER_TEMPLATES.find((t) => t.id === 'adsense-top');
  const bottomTpl = SNIPPET_STARTER_TEMPLATES.find((t) => t.id === 'adsense-bottom');
  assert.equal(topTpl?.placement, 'top_banner');
  assert.equal(bottomTpl?.placement, 'bottom_banner');
});

test('getEnabledSnippetsForPlacement filters enabled snippets and sorts by sortOrder', () => {
  const list: CodeSnippetRecord[] = [
    ...DEFAULT_CODE_SNIPPETS,
    {
      id: 'disabled-widget',
      name: 'Disabled Widget',
      placement: 'reviews_section',
      code: '<div>off</div>',
      enabled: false,
      sortOrder: 0,
      updatedAtIso: '',
    },
    {
      id: 'ga4-head',
      name: 'GA4',
      placement: 'head',
      code: '<script src="https://www.googletagmanager.com/gtag/js?id=G-123"></script>',
      enabled: true,
      sortOrder: 2,
      updatedAtIso: '',
    },
    {
      id: 'adsense-top-1',
      name: 'AdSense Top',
      placement: 'top_banner',
      code: '<ins class="adsbygoogle"></ins>',
      enabled: true,
      sortOrder: 1,
      updatedAtIso: '',
    },
    {
      id: 'adsense-bottom-1',
      name: 'AdSense Bottom',
      placement: 'bottom_banner',
      code: '<ins class="adsbygoogle"></ins>',
      enabled: true,
      sortOrder: 1,
      updatedAtIso: '',
    },
  ];

  const reviews = getEnabledSnippetsForPlacement(list, 'reviews_section');
  assert.equal(reviews.length, 1);
  assert.equal(reviews[0].id, 'google-reviews-trustindex');

  const head = getEnabledSnippetsForPlacement(list, 'head');
  assert.equal(head.length, 1);
  assert.equal(head[0].id, 'ga4-head');

  const top = getEnabledSnippetsForPlacement(list, 'top_banner');
  assert.equal(top.length, 1);
  assert.equal(top[0].id, 'adsense-top-1');

  const bottom = getEnabledSnippetsForPlacement(list, 'bottom_banner');
  assert.equal(bottom.length, 1);
  assert.equal(bottom[0].id, 'adsense-bottom-1');

  assert.equal(getSnippetCodePreview('<div>  hello \n world </div>', 20), '<div> hello world <…');
});

test('isBlockedSnippetAttr blocks inline event handlers, srcdoc, and unsafe URL schemes', () => {
  assert.equal(isBlockedSnippetAttr('onerror', 'alert(1)'), true);
  assert.equal(isBlockedSnippetAttr('ONCLICK', 'steal()'), true);
  assert.equal(isBlockedSnippetAttr('onload', 'run()'), true);
  assert.equal(isBlockedSnippetAttr('srcdoc', '<script>alert(1)</script>'), true);
  assert.equal(isBlockedSnippetAttr('xlink:href', 'javascript:alert(1)'), true);
  assert.equal(isBlockedSnippetAttr('href', 'javascript:void(0)'), true);
  assert.equal(isBlockedSnippetAttr('action', 'vbscript:run'), true);

  // Legitimate embed/AdSense attributes remain allowed
  assert.equal(isBlockedSnippetAttr('class', 'adsbygoogle'), false);
  assert.equal(isBlockedSnippetAttr('data-ad-slot', '1234567890'), false);
  assert.equal(isBlockedSnippetAttr('href', 'https://raincityscooter.com/pricing'), false);
  assert.equal(isBlockedSnippetAttr('src', 'https://cdn.trustindex.io/loader.js'), false);
});

test('isAdSensePushScript and hasAdSenseSlotWidth guard against availableWidth=0 TagErrors', () => {
  assert.equal(
    isAdSensePushScript('(adsbygoogle = window.adsbygoogle || []).push({});'),
    true,
  );
  assert.equal(isAdSensePushScript('window.adsbygoogle.push({});'), true);
  assert.equal(isAdSensePushScript('console.log("hello");'), false);

  assert.equal(
    hasAdSenseSlotWidth({
      slotWidth: 0,
      containerWidth: 0,
      display: 'block',
      isConnected: true,
      hasStatus: false,
    }),
    false,
  );
  assert.equal(
    hasAdSenseSlotWidth({
      slotWidth: 1136,
      containerWidth: 1136,
      display: 'none',
      isConnected: true,
      hasStatus: false,
    }),
    false,
  );
  assert.equal(
    hasAdSenseSlotWidth({
      slotWidth: 1136,
      containerWidth: 1136,
      display: 'block',
      isConnected: false,
      hasStatus: false,
    }),
    false,
  );
  assert.equal(
    hasAdSenseSlotWidth({
      slotWidth: 1136,
      containerWidth: 1136,
      display: 'block',
      isConnected: true,
      hasStatus: true,
    }),
    false,
  );
  assert.equal(
    hasAdSenseSlotWidth({
      slotWidth: 1136,
      containerWidth: 1136,
      display: 'block',
      isConnected: true,
      hasStatus: false,
    }),
    true,
  );
});


