import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectImageMagicType,
  sanitizeHeroImageUrl,
  validateClientImageFile,
  validateHeroImageUrlInput,
} from './heroImage';

test('sanitizeHeroImageUrl accepts presets, safe /uploads/ paths, and http(s) URLs while rejecting unsafe schemes', () => {
  assert.equal(sanitizeHeroImageUrl(''), '');
  assert.equal(sanitizeHeroImageUrl('preset:studio'), 'preset:studio');
  assert.equal(sanitizeHeroImageUrl('preset:van'), 'preset:van');
  assert.equal(sanitizeHeroImageUrl('preset:brake'), 'preset:brake');
  assert.equal(
    sanitizeHeroImageUrl('/uploads/hero-1730000000-ab12cd.jpg'),
    '/uploads/hero-1730000000-ab12cd.jpg',
  );
  assert.equal(
    sanitizeHeroImageUrl('/assets/my-shop-photo.jpg'),
    '/assets/my-shop-photo.jpg',
  );
  assert.equal(
    sanitizeHeroImageUrl('/assets/aistudio/image_e09b9646.png'),
    '/assets/aistudio/image_e09b9646.png',
  );
  assert.equal(
    sanitizeHeroImageUrl('/src/assets/images/hero_scooter_cockpit_1795691529007.jpg'),
    '/src/assets/images/hero_scooter_cockpit_1795691529007.jpg',
  );
  assert.equal(
    sanitizeHeroImageUrl('https://images.example.com/scooter.webp?w=1600'),
    'https://images.example.com/scooter.webp?w=1600',
  );

  // Blocked schemes and traversal attempts
  assert.equal(sanitizeHeroImageUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHeroImageUrl('data:image/svg+xml,<svg onload=alert(1)>'), '');
  assert.equal(sanitizeHeroImageUrl('/uploads/../secret.jpg'), '');
  assert.equal(sanitizeHeroImageUrl('/assets/../secret.jpg'), '');
  assert.equal(sanitizeHeroImageUrl('/assets/.hidden.png'), '');
  assert.equal(sanitizeHeroImageUrl('/uploads/hero-evil.svg'), '');
  assert.equal(sanitizeHeroImageUrl('/assets/evil.svg'), '');
  assert.equal(sanitizeHeroImageUrl('file:///etc/passwd'), '');
});

test('validateHeroImageUrlInput provides clear errors for invalid URLs and oversized strings', () => {
  assert.equal(validateHeroImageUrlInput('').valid, true);
  assert.equal(validateHeroImageUrlInput('https://raincityscooter.com/photo.jpg').valid, true);
  assert.equal(validateHeroImageUrlInput('javascript:alert(1)').valid, false);
  assert.equal(validateHeroImageUrlInput(`https://example.com/${'a'.repeat(500)}`).valid, false);
});

test('detectImageMagicType accurately verifies JPEG, PNG, and WebP headers and blocks SVG/HTML', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(detectImageMagicType(jpeg), { mime: 'image/jpeg', ext: 'jpg' });

  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.deepEqual(detectImageMagicType(png), { mime: 'image/png', ext: 'png' });

  // RIFF....WEBP
  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
  ]);
  assert.deepEqual(detectImageMagicType(webp), { mime: 'image/webp', ext: 'webp' });

  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  assert.equal(detectImageMagicType(svg), null);

  const html = new TextEncoder().encode('<html><script>alert(1)</script></html>');
  assert.equal(detectImageMagicType(html), null);
});

test('validateClientImageFile enforces MIME type and 5MB size limit', () => {
  assert.equal(validateClientImageFile({ type: 'image/jpeg', size: 1024 }).valid, true);
  assert.equal(validateClientImageFile({ type: 'image/png', size: 2048 }).valid, true);
  assert.equal(validateClientImageFile({ type: 'image/webp', size: 4096 }).valid, true);
  assert.equal(validateClientImageFile({ type: 'image/svg+xml', size: 512 }).valid, false);
  assert.equal(validateClientImageFile({ type: 'image/jpeg', size: 6 * 1024 * 1024 }).valid, false);
  assert.equal(validateClientImageFile({ type: 'image/jpeg', size: 0 }).valid, false);
});
