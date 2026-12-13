import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_UPLOAD_CHUNK_BYTES,
  FALLBACK_UPLOAD_CHUNK_BYTES,
  bytesToBase64,
  createUploadSessionId,
  isSupportedImageFile,
  parseUploadApiError,
  splitBytesIntoChunks,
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

test('splitBytesIntoChunks splits 1 MB image into small proxy-safe chunks that reassemble byte-for-byte', () => {
  const source = new Uint8Array(1_048_576);
  for (let i = 0; i < source.length; i += 1) {
    source[i] = i % 251;
  }

  const chunks = splitBytesIntoChunks(source, DEFAULT_UPLOAD_CHUNK_BYTES);
  assert.equal(chunks.length, Math.ceil(source.length / DEFAULT_UPLOAD_CHUNK_BYTES));
  assert.ok(chunks.every((c) => c.length <= DEFAULT_UPLOAD_CHUNK_BYTES));
  assert.ok(FALLBACK_UPLOAD_CHUNK_BYTES < DEFAULT_UPLOAD_CHUNK_BYTES);

  const reassembled = Buffer.concat(chunks.map((c) => Buffer.from(bytesToBase64(c), 'base64')));
  assert.equal(reassembled.length, source.length);
  assert.deepEqual(new Uint8Array(reassembled), source);
});

test('createUploadSessionId produces safe server-accepted upload IDs', () => {
  const id = createUploadSessionId();
  assert.match(id, /^[a-zA-Z0-9_-]{8,64}$/);
});

test('parseUploadApiError extracts JSON error messages and gives accurate HTTP 413 chunk details', () => {
  assert.equal(
    parseUploadApiError(403, JSON.stringify({ ok: false, error: 'Not authorized.' })),
    'Not authorized.',
  );
  const err413 = parseUploadApiError(413, '<html>413 Request Entity Too Large</html>', 120 * 1024);
  assert.match(err413, /120 KB/);
  assert.doesNotMatch(err413, /max 5 MB/i);
  assert.match(parseUploadApiError(401, ''), /401/);
  assert.match(parseUploadApiError(404, ''), /not found/i);
});
