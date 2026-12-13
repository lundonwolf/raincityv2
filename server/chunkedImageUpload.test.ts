import test from 'node:test';
import assert from 'node:assert/strict';
import { ChunkedUploadStore } from './chunkedImageUpload';
import { MAX_HERO_UPLOAD_BYTES } from '../src/utils/heroImage';

test('ChunkedUploadStore reassembles multi-chunk uploads cleanly in order', () => {
  const store = new ChunkedUploadStore();
  const original = Buffer.from('hello-scooter-photo-binary-payload-0123456789');
  const part0 = original.subarray(0, 15);
  const part1 = original.subarray(15, 30);
  const part2 = original.subarray(30);

  const r0 = store.addChunk({
    ownerUid: 'uid-admin-1',
    uploadId: 'upload_12345678',
    chunkIndex: 0,
    totalChunks: 3,
    chunkBuffer: part0,
  });
  assert.deepEqual(r0, { ok: true, complete: false, receivedCount: 1, totalChunks: 3 });

  const r1 = store.addChunk({
    ownerUid: 'uid-admin-1',
    uploadId: 'upload_12345678',
    chunkIndex: 1,
    totalChunks: 3,
    chunkBuffer: part1,
  });
  assert.deepEqual(r1, { ok: true, complete: false, receivedCount: 2, totalChunks: 3 });

  const r2 = store.addChunk({
    ownerUid: 'uid-admin-1',
    uploadId: 'upload_12345678',
    chunkIndex: 2,
    totalChunks: 3,
    chunkBuffer: part2,
  });
  assert.equal(r2.ok, true);
  if (r2.ok && r2.complete) {
    assert.deepEqual(r2.buffer, original);
  } else {
    assert.fail('Expected final chunk to complete the upload');
  }
});

test('ChunkedUploadStore isolates upload sessions by ownerUid and enforces 5 MB cumulative cap', () => {
  const store = new ChunkedUploadStore();

  // Owner isolation
  const a = store.addChunk({
    ownerUid: 'uid-a',
    uploadId: 'shared_id_12345',
    chunkIndex: 0,
    totalChunks: 2,
    chunkBuffer: Buffer.from('aaaa'),
  });
  assert.equal(a.ok, true);
  const b = store.addChunk({
    ownerUid: 'uid-b',
    uploadId: 'shared_id_12345',
    chunkIndex: 1,
    totalChunks: 2,
    chunkBuffer: Buffer.from('bbbb'),
  });
  assert.deepEqual(b, { ok: true, complete: false, receivedCount: 1, totalChunks: 2 });

  // Cumulative 5 MB cap
  const bigHalf = Buffer.alloc(Math.ceil(MAX_HERO_UPLOAD_BYTES / 2) + 1024, 0x01);
  const first = store.addChunk({
    ownerUid: 'uid-a',
    uploadId: 'oversize_123456',
    chunkIndex: 0,
    totalChunks: 2,
    chunkBuffer: bigHalf,
  });
  assert.equal(first.ok, true);

  const second = store.addChunk({
    ownerUid: 'uid-a',
    uploadId: 'oversize_123456',
    chunkIndex: 1,
    totalChunks: 2,
    chunkBuffer: bigHalf,
  });
  assert.equal(second.ok, false);
  if (!second.ok) {
    assert.equal(second.status, 413);
    assert.equal(second.code, 'too_large');
  }
});
