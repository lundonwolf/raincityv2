import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImageUploadPayload,
  bytesToBase64,
  isSupportedImageFile,
  parseUploadApiError,
} from './adminImageUpload';

test('isSupportedImageFile accepts common image types and extensions while blocking SVG and non-images', () => {
  assert.equal(isSupportedImageFile({ type: 'image/jpeg', name: 'scooter.jpg' }), true);
  assert.equal(isSupportedImageFile({ type: 'image/png', name: 'dash.png' }), true);
  assert.equal(isSupportedImageFile({ type: 'image/webp', name: 'tire.webp' }), true);
  assert.equal(isSupportedImageFile({ type: '', name: 'IMG_2048.JPG' }), true);
  assert.equal(isSupportedImageFile({ type: 'image/heic', name: 'IMG_001.heic' }), true);
  assert.equal(isSupportedImageFile({ type: 'image/svg+xml', name: 'vector.svg' }), false);
  assert.equal(isSupportedImageFile({ type: 'text/html', name: 'page.html' }), false);
});

test('bytesToBase64 and buildImageUploadPayload round-trip binary bytes cleanly', () => {
  const sample = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0xff]);
  const b64 = bytesToBase64(sample);
  assert.deepEqual(new Uint8Array(Buffer.from(b64, 'base64')), sample);

  const payload = buildImageUploadPayload({
    idToken: 'test-token-value-1234567890',
    bytes: sample,
    mimeType: 'image/png',
  });
  assert.equal(payload.idToken, 'test-token-value-1234567890');
  assert.equal(payload.imageBase64, b64);
  assert.equal(payload.mimeType, 'image/png');
});

test('parseUploadApiError extracts JSON error messages and provides clear HTTP fallbacks', () => {
  assert.equal(
    parseUploadApiError(403, JSON.stringify({ ok: false, error: 'Not authorized.' })),
    'Not authorized.',
  );
  assert.match(parseUploadApiError(413, '<html>Too Large</html>'), /too large/i);
  assert.match(parseUploadApiError(401, ''), /401/);
  assert.match(parseUploadApiError(404, ''), /not found/i);
});
