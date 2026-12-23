import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADS_TXT_PRESETS,
  DEFAULT_ROBOTS_TXT,
  HEAD_VERIFICATION_PRESETS,
  ROBOTS_TXT_PRESETS,
  injectHeadHtmlIntoTemplate,
  isAdminRequestPath,
  normalizeHtmlTagSpacing,
  sanitizeAdsTxt,
  sanitizeHeadHtmlForSsr,
  sanitizeRobotsTxt,
  validateAdsTxt,
  validateHeadVerificationInput,
  validateRobotsTxt,
} from './seoVerification';

test('DEFAULT_ROBOTS_TXT allows public crawling and Mediapartners-Google while disallowing private routes', () => {
  assert.match(DEFAULT_ROBOTS_TXT, /User-agent:\s*\*/);
  assert.match(DEFAULT_ROBOTS_TXT, /Allow:\s*\//);
  assert.match(DEFAULT_ROBOTS_TXT, /Disallow:\s*\/admin/);
  assert.match(DEFAULT_ROBOTS_TXT, /Disallow:\s*\/account/);
  assert.match(DEFAULT_ROBOTS_TXT, /Disallow:\s*\/api\//);
  assert.match(DEFAULT_ROBOTS_TXT, /User-agent:\s*Mediapartners-Google/);
});

test('sanitizeRobotsTxt normalizes newlines, removes control chars, and enforces max length', () => {
  const dirty = 'User-agent: *\r\nAllow: /\u0000\u0007\r\nDisallow: /admin  ';
  assert.equal(sanitizeRobotsTxt(dirty), 'User-agent: *\nAllow: /\nDisallow: /admin');

  const huge = 'a'.repeat(5000);
  assert.equal(sanitizeRobotsTxt(huge).length, 4000);
});

test('validateRobotsTxt flags oversized input and warns when blocking AdSense crawlers', () => {
  assert.equal(validateRobotsTxt(DEFAULT_ROBOTS_TXT).valid, true);
  assert.equal(validateRobotsTxt(DEFAULT_ROBOTS_TXT).warnings.length, 0);

  const blocked = validateRobotsTxt('User-agent: *\nDisallow: /');
  assert.equal(blocked.valid, true);
  assert.ok(blocked.warnings.some((w) => /Mediapartners-Google/i.test(w)));

  const missingUa = validateRobotsTxt('Allow: /');
  assert.equal(missingUa.valid, true);
  assert.ok(missingUa.warnings.some((w) => /User-agent/i.test(w)));

  const oversized = validateRobotsTxt('x'.repeat(4001));
  assert.equal(oversized.valid, false);
  assert.ok(oversized.error);
});

test('validateHeadVerificationInput accepts meta and script tags and blocks unsafe URLs or document breakouts', () => {
  assert.equal(
    validateHeadVerificationInput(
      '<meta name="google-site-verification" content="abc123" />\n<meta name="google-adsense-account" content="ca-pub-1234567890123456" />',
    ).valid,
    true,
  );
  assert.equal(
    validateHeadVerificationInput(
      '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456" crossorigin="anonymous"></script>',
    ).valid,
    true,
  );
  assert.equal(validateHeadVerificationInput('').valid, true);

  const unsafeJs = validateHeadVerificationInput('<script src="javascript:alert(1)"></script>');
  assert.equal(unsafeJs.valid, false);
  assert.match(unsafeJs.error ?? '', /unsafe/i);

  const breakout = validateHeadVerificationInput('</head><body><p>hi</p>');
  assert.equal(breakout.valid, false);
  assert.match(breakout.error ?? '', /wrapper tags/i);

  const tooLong = validateHeadVerificationInput('a'.repeat(5001));
  assert.equal(tooLong.valid, false);
});

test('sanitizeHeadHtmlForSsr strips breakout tags and blocks javascript: URLs', () => {
  assert.equal(
    sanitizeHeadHtmlForSsr('<meta name="google-site-verification" content="xyz" />'),
    '<meta name="google-site-verification" content="xyz" />',
  );
  assert.equal(
    sanitizeHeadHtmlForSsr('</head><meta name="test" content="1" /><body>'),
    '<meta name="test" content="1" />',
  );
  assert.equal(sanitizeHeadHtmlForSsr('<a href="javascript:alert(1)">x</a>'), '');
});

test('normalizeHtmlTagSpacing repairs missing space between quoted attributes without corrupting valid tags', () => {
  const malformedAdSense =
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9078895917597314"crossorigin="anonymous"></script>';
  const expectedAdSense =
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9078895917597314" crossorigin="anonymous"></script>';
  assert.equal(normalizeHtmlTagSpacing(malformedAdSense), expectedAdSense);
  assert.equal(sanitizeHeadHtmlForSsr(malformedAdSense), expectedAdSense);

  const validMeta = '<meta name="google-adsense-account" content="ca-pub-9078895917597314" />';
  assert.equal(normalizeHtmlTagSpacing(validMeta), validMeta);

  const chainedAttrs = '<link rel="preconnect"href=\'https://example.com\'crossorigin="anonymous" />';
  assert.equal(
    normalizeHtmlTagSpacing(chainedAttrs),
    '<link rel="preconnect" href=\'https://example.com\' crossorigin="anonymous" />',
  );
});

test('injectHeadHtmlIntoTemplate injects tags before </head> idempotently and deduplicates identical fragments', () => {
  const base = '<!doctype html><html><head><title>Test</title></head><body></body></html>';
  const injected = injectHeadHtmlIntoTemplate(base, [
    '<meta name="google-site-verification" content="token-1" />',
    '<meta name="google-site-verification"   content="token-1" />',
    '<meta name="google-adsense-account" content="ca-pub-1234" />',
  ]);
  assert.ok(injected.includes('<!-- rcs-ssr-head-start -->'));
  assert.ok(injected.includes('name="google-site-verification" content="token-1"'));
  assert.equal((injected.match(/token-1/g) ?? []).length, 1);
  assert.ok(injected.includes('name="google-adsense-account" content="ca-pub-1234"'));
  assert.ok(injected.indexOf('token-1') < injected.indexOf('</head>'));

  // Re-injecting replaces the previous block rather than duplicating it
  const updated = injectHeadHtmlIntoTemplate(injected, [
    '<meta name="google-site-verification" content="token-2" />',
  ]);
  assert.equal(updated.includes('token-1'), false);
  assert.equal(updated.includes('token-2'), true);

  // Empty fragments leave clean HTML without marker comments
  const cleared = injectHeadHtmlIntoTemplate(updated, []);
  assert.equal(cleared.includes('rcs-ssr-head-start'), false);

  // Duplicate adsbygoogle.js loader scripts across fragments are deduplicated
  const dedupedAds = injectHeadHtmlIntoTemplate(base, [
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9078895917597314" crossorigin="anonymous"></script>',
    '<meta name="google-adsense-account" content="ca-pub-9078895917597314" />',
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9078895917597314"     crossorigin="anonymous"></script>',
  ]);
  assert.equal((dedupedAds.match(/adsbygoogle\.js/g) ?? []).length, 1);
  assert.equal((dedupedAds.match(/google-adsense-account/g) ?? []).length, 1);
});

test('isAdminRequestPath identifies /admin routes so SSR head injection is paused', () => {
  assert.equal(isAdminRequestPath('/admin'), true);
  assert.equal(isAdminRequestPath('/admin/'), true);
  assert.equal(isAdminRequestPath('/admin/settings?tab=seo'), true);
  assert.equal(isAdminRequestPath('/'), false);
  assert.equal(isAdminRequestPath('/pricing'), false);
  assert.equal(isAdminRequestPath('/administrator'), false);
});

test('sanitizeAdsTxt and validateAdsTxt handle valid AdSense lines and helpful warnings', () => {
  const clean = sanitizeAdsTxt('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\r\n\u0000');
  assert.equal(clean, 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
  assert.equal(sanitizeAdsTxt('x'.repeat(5000)).length, 4000);

  const valid = validateAdsTxt(clean);
  assert.equal(valid.valid, true);
  assert.equal(valid.warnings.length, 0);

  const empty = validateAdsTxt('');
  assert.equal(empty.valid, true);
  assert.equal(empty.warnings.length, 0);

  const withCaPrefix = validateAdsTxt(
    'google.com, ca-pub-1234567890123456, DIRECT, f08c47fec0942fa0',
  );
  assert.equal(withCaPrefix.valid, true);
  assert.ok(withCaPrefix.warnings.some((w) => /without the "ca-" prefix/i.test(w)));

  const withPlaceholder = validateAdsTxt(ADS_TXT_PRESETS[0].content);
  assert.equal(withPlaceholder.valid, true);
  assert.ok(withPlaceholder.warnings.some((w) => /placeholder/i.test(w)));

  const malformed = validateAdsTxt('not-a-valid-line');
  assert.equal(malformed.valid, true);
  assert.ok(malformed.warnings.some((w) => /standard ads\.txt format/i.test(w)));

  const oversized = validateAdsTxt('a'.repeat(4001));
  assert.equal(oversized.valid, false);
  assert.ok(oversized.error);
});

test('starter presets are valid', () => {
  for (const preset of HEAD_VERIFICATION_PRESETS) {
    assert.equal(validateHeadVerificationInput(preset.snippet).valid, true);
  }
  for (const preset of ROBOTS_TXT_PRESETS) {
    assert.equal(validateRobotsTxt(preset.content).valid, true);
  }
  for (const preset of ADS_TXT_PRESETS) {
    assert.equal(validateAdsTxt(preset.content).valid, true);
  }
});
