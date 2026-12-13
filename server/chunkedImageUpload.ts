import { MAX_HERO_UPLOAD_BYTES } from '../src/utils/heroImage';

const UPLOAD_ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_CHUNKS = 200;
const MAX_CONCURRENT_SESSIONS = 32;
const SESSION_TTL_MS = 2 * 60_000;

interface UploadSession {
  totalChunks: number;
  chunks: Array<Buffer | null>;
  receivedCount: number;
  totalBytes: number;
  updatedAtMs: number;
}

export type AddChunkResult =
  | { ok: true; complete: false; receivedCount: number; totalChunks: number }
  | { ok: true; complete: true; buffer: Buffer }
  | { ok: false; status: 400 | 413; code: string; error: string };

export class ChunkedUploadStore {
  private readonly sessions = new Map<string, UploadSession>();

  private pruneExpired(nowMs: number): void {
    for (const [key, session] of this.sessions.entries()) {
      if (nowMs - session.updatedAtMs > SESSION_TTL_MS) {
        this.sessions.delete(key);
      }
    }
    while (this.sessions.size > MAX_CONCURRENT_SESSIONS) {
      const oldestKey = this.sessions.keys().next().value;
      if (!oldestKey) break;
      this.sessions.delete(oldestKey);
    }
  }

  public addChunk(input: {
    ownerUid: string;
    uploadId: string;
    chunkIndex: number;
    totalChunks: number;
    chunkBuffer: Buffer;
    nowMs?: number;
  }): AddChunkResult {
    const nowMs = input.nowMs ?? Date.now();
    this.pruneExpired(nowMs);

    if (!input.ownerUid || !UPLOAD_ID_REGEX.test(input.uploadId)) {
      return {
        ok: false,
        status: 400,
        code: 'invalid_upload_id',
        error: 'Invalid photo upload session ID.',
      };
    }

    if (
      !Number.isInteger(input.totalChunks) ||
      input.totalChunks < 1 ||
      input.totalChunks > MAX_CHUNKS
    ) {
      return {
        ok: false,
        status: 400,
        code: 'invalid_chunk_count',
        error: 'Invalid photo chunk count.',
      };
    }

    if (
      !Number.isInteger(input.chunkIndex) ||
      input.chunkIndex < 0 ||
      input.chunkIndex >= input.totalChunks
    ) {
      return {
        ok: false,
        status: 400,
        code: 'invalid_chunk_index',
        error: 'Invalid photo chunk index.',
      };
    }

    if (!Buffer.isBuffer(input.chunkBuffer) || input.chunkBuffer.length === 0) {
      return {
        ok: false,
        status: 400,
        code: 'empty_chunk',
        error: 'Uploaded photo chunk was empty.',
      };
    }

    const sessionKey = `${input.ownerUid}:${input.uploadId}`;
    let session = this.sessions.get(sessionKey);

    if (!session) {
      if (input.chunkBuffer.length > MAX_HERO_UPLOAD_BYTES) {
        return {
          ok: false,
          status: 413,
          code: 'too_large',
          error: 'Image file must be 5 MB or smaller.',
        };
      }
      session = {
        totalChunks: input.totalChunks,
        chunks: new Array<Buffer | null>(input.totalChunks).fill(null),
        receivedCount: 0,
        totalBytes: 0,
        updatedAtMs: nowMs,
      };
      this.sessions.set(sessionKey, session);
    } else if (session.totalChunks !== input.totalChunks) {
      this.sessions.delete(sessionKey);
      return {
        ok: false,
        status: 400,
        code: 'chunk_mismatch',
        error: 'Upload session chunk count mismatch. Please retry.',
      };
    }

    const previousChunk = session.chunks[input.chunkIndex];
    const previousSize = previousChunk ? previousChunk.length : 0;
    const nextTotalBytes = session.totalBytes - previousSize + input.chunkBuffer.length;

    if (nextTotalBytes > MAX_HERO_UPLOAD_BYTES) {
      this.sessions.delete(sessionKey);
      return {
        ok: false,
        status: 413,
        code: 'too_large',
        error: 'Image file must be 5 MB or smaller.',
      };
    }

    if (!previousChunk) {
      session.receivedCount += 1;
    }
    session.chunks[input.chunkIndex] = input.chunkBuffer;
    session.totalBytes = nextTotalBytes;
    session.updatedAtMs = nowMs;

    if (session.receivedCount === session.totalChunks) {
      this.sessions.delete(sessionKey);
      const buffers = session.chunks.filter((c): c is Buffer => c !== null);
      return {
        ok: true,
        complete: true,
        buffer: Buffer.concat(buffers, session.totalBytes),
      };
    }

    return {
      ok: true,
      complete: false,
      receivedCount: session.receivedCount,
      totalChunks: session.totalChunks,
    };
  }
}
