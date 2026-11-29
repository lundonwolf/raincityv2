import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ROBOTS_TXT,
  HEAD_VERIFICATION_PRESETS,
  ROBOTS_TXT_PRESETS,
  injectHeadHtmlIntoTemplate,
  isAdminRequestPath,
  sanitizeHeadHtmlForSsr,
  sanitizeRobotsTxt,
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

test('injectHeadHtmlIntoTemplate injects tags before </head> idempotently', () => {
  const base = '<!doctype html><html><head><title>Test</title></head><body></body></html>';
  const injected = injectHeadHtmlIntoTemplate(base, [
    '<meta name="google-site-verification" content="token-1" />',
    '<meta name="google-adsense-account" content="ca-pub-1234" />',
  ]);
  assert.ok(injected.includes('<!-- rcs-ssr-head-start -->'));
  assert.ok(injected.includes('name="google-site-verification" content="token-1"'));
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
});

test('isAdminRequestPath identifies /admin routes so SSR head injection is paused', () => {
  assert.equal(isAdminRequestPath('/admin'), true);
  assert.equal(isAdminRequestPath('/admin/'), true);
  assert.equal(isAdminRequestPath('/admin/settings?tab=seo'), true);
  assert.equal(isAdminRequestPath('/'), false);
  assert.equal(isAdminRequestPath('/pricing'), false);
  assert.equal(isAdminRequestPath('/administrator'), false);
});

test('starter presets are valid', () => {
  for (const preset of HEAD_VERIFICATION_PRESETS) {
    assert.equal(validateHeadVerificationInput(preset.snippet).valid, true);
  }
  for (const preset of ROBOTS_TXT_PRESETS) {
    assert.equal(validateRobotsTxt(preset.content).valid, true);
  }
});
