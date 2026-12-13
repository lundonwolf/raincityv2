import crypto from 'node:crypto';
import type { IncomingHttpHeaders } from 'node:http';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export type FirebaseTokenFailureCode =
  | 'missing_token'
  | 'misconfigured_server'
  | 'invalid_token'
  | 'expired_token'
  | 'unverified_email'
  | 'not_admin';

export type AdminVerificationResult =
  | { ok: true; user: VerifiedFirebaseUser }
  | { ok: false; status: 401 | 403 | 500; code: FirebaseTokenFailureCode; error: string };

interface JwtHeader {
  alg?: unknown;
  kid?: unknown;
}

interface JwtPayload {
  aud?: unknown;
  iss?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  email?: unknown;
  email_verified?: unknown;
}

const GOOGLE_SECURE_TOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const CLOCK_SKEW_SECONDS = 300;
const MIN_TOKEN_LENGTH = 20;
const MAX_TOKEN_LENGTH = 8192;

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAtMs = 0;

function readHeaderValue(raw: string | string[] | undefined): string {
  if (typeof raw === 'string') return raw.trim();
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0].trim();
  return '';
}

function stripBearerPrefix(value: string): string {
  if (/^Bearer\s+/i.test(value)) {
    return value.replace(/^Bearer\s+/i, '').trim();
  }
  return value.trim();
}

/**
 * Extracts a Firebase ID token from request body or headers.
 * Prioritizes an explicit JSON body token (which reverse proxies never strip or overwrite),
 * then `X-Firebase-Id-Token`, and finally `Authorization: Bearer <token>`.
 */
export function extractFirebaseIdToken(
  headers: IncomingHttpHeaders,
  bodyToken?: unknown,
): string | null {
  if (typeof bodyToken === 'string') {
    const token = stripBearerPrefix(bodyToken);
    if (token.length >= MIN_TOKEN_LENGTH && token.length <= MAX_TOKEN_LENGTH) {
      return token;
    }
  }

  const customHeader = readHeaderValue(headers['x-firebase-id-token']);
  if (customHeader) {
    const token = stripBearerPrefix(customHeader);
    if (token.length >= MIN_TOKEN_LENGTH && token.length <= MAX_TOKEN_LENGTH) {
      return token;
    }
  }

  const authHeader = readHeaderValue(headers.authorization);
  if (authHeader && /^Bearer\s+/i.test(authHeader)) {
    const token = stripBearerPrefix(authHeader);
    if (token.length >= MIN_TOKEN_LENGTH && token.length <= MAX_TOKEN_LENGTH) {
      return token;
    }
  }

  return null;
}

function decodeBase64UrlJson<T>(segment: string): T | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const decoded = Buffer.from(padded, 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as T;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function decodeBase64UrlBuffer(segment: string): Buffer | null {
  try {
    const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    return Buffer.from(padded, 'base64');
  } catch {
    return null;
  }
}

export type JwtVerificationResult =
  | { ok: true; user: VerifiedFirebaseUser }
  | { ok: false; reason: 'malformed' | 'unknown_kid' | 'bad_signature' | 'expired' | 'invalid_claims' | 'unverified_email' };

/**
 * Cryptographically verifies a Firebase Auth ID token (RS256) against a map of
 * trusted public keys / X.509 certificates keyed by JWT `kid`.
 */
export function verifyFirebaseIdTokenJwt(
  idToken: string,
  options: {
    projectId: string;
    publicKeysByKid: Record<string, string>;
    nowSec?: number;
  },
): JwtVerificationResult {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    return { ok: false, reason: 'malformed' };
  }

  const [headerB64, payloadB64, signatureB64] = parts;
  if (!headerB64 || !payloadB64 || !signatureB64) {
    return { ok: false, reason: 'malformed' };
  }

  const header = decodeBase64UrlJson<JwtHeader>(headerB64);
  const payload = decodeBase64UrlJson<JwtPayload>(payloadB64);
  if (!header || !payload) {
    return { ok: false, reason: 'malformed' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid.trim()) {
    return { ok: false, reason: 'invalid_claims' };
  }

  const publicKeyPem = options.publicKeysByKid[header.kid];
  if (!publicKeyPem) {
    return { ok: false, reason: 'unknown_kid' };
  }

  const signature = decodeBase64UrlBuffer(signatureB64);
  if (!signature || signature.length === 0) {
    return { ok: false, reason: 'bad_signature' };
  }

  let signatureValid = false;
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    signatureValid = verifier.verify(publicKeyPem, signature);
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return { ok: false, reason: 'bad_signature' };
  }

  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${options.projectId}`;

  if (payload.aud !== options.projectId || payload.iss !== expectedIssuer) {
    return { ok: false, reason: 'invalid_claims' };
  }

  if (typeof payload.sub !== 'string' || payload.sub.trim().length === 0 || payload.sub.length > 128) {
    return { ok: false, reason: 'invalid_claims' };
  }

  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    return { ok: false, reason: 'invalid_claims' };
  }
  if (payload.exp <= nowSec - 30) {
    return { ok: false, reason: 'expired' };
  }

  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat > nowSec + CLOCK_SKEW_SECONDS) {
    return { ok: false, reason: 'invalid_claims' };
  }

  if (
    payload.auth_time !== undefined &&
    (typeof payload.auth_time !== 'number' || !Number.isFinite(payload.auth_time) || payload.auth_time > nowSec + CLOCK_SKEW_SECONDS)
  ) {
    return { ok: false, reason: 'invalid_claims' };
  }

  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  if (!email || payload.email_verified !== true) {
    return { ok: false, reason: 'unverified_email' };
  }

  return {
    ok: true,
    user: {
      uid: payload.sub.trim(),
      email,
      emailVerified: true,
    },
  };
}

function parseMaxAgeSeconds(cacheControl: string | null): number {
  if (!cacheControl) return 3600;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return 3600;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 60 ? parsed : 3600;
}

export async function fetchGoogleSecureTokenCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && now < cachedCertsExpiresAtMs) {
    return cachedCerts;
  }

  const response = await fetch(GOOGLE_SECURE_TOKEN_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Google securetoken cert fetch failed with HTTP ${response.status}`);
  }
  const certs = (await response.json()) as Record<string, string>;
  if (!certs || typeof certs !== 'object' || Object.keys(certs).length === 0) {
    throw new Error('Google securetoken cert payload was empty');
  }

  const maxAgeSec = parseMaxAgeSeconds(response.headers.get('cache-control'));
  cachedCerts = certs;
  cachedCertsExpiresAtMs = now + maxAgeSec * 1000;
  return certs;
}

async function verifyViaAccountsLookupFallback(
  idToken: string,
  apiKey: string,
): Promise<JwtVerificationResult> {
  if (!apiKey) {
    return { ok: false, reason: 'invalid_claims' };
  }
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  );
  if (!response.ok) {
    return { ok: false, reason: 'bad_signature' };
  }
  const payload = (await response.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
    }>;
  };
  const user = payload.users?.[0];
  if (!user?.localId || !user.email) {
    return { ok: false, reason: 'invalid_claims' };
  }
  if (user.emailVerified !== true) {
    return { ok: false, reason: 'unverified_email' };
  }
  return {
    ok: true,
    user: {
      uid: user.localId,
      email: user.email.trim(),
      emailVerified: true,
    },
  };
}

async function checkFirestoreAdminDocument(options: {
  projectId: string;
  databaseId: string;
  uid: string;
  idToken: string;
}): Promise<boolean> {
  try {
    const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(options.projectId)}/databases/${encodeURIComponent(options.databaseId)}/documents/admins/${encodeURIComponent(options.uid)}`;
    const adminCheckRes = await fetch(adminDocUrl, {
      headers: { Authorization: `Bearer ${options.idToken}` },
    });
    return adminCheckRes.ok;
  } catch {
    return false;
  }
}

export async function verifyFirebaseAdminRequest(
  headers: IncomingHttpHeaders,
  options: {
    projectId: string;
    apiKey?: string;
    databaseId?: string;
    adminAllowlist: ReadonlySet<string>;
    bodyToken?: unknown;
  },
): Promise<AdminVerificationResult> {
  const idToken = extractFirebaseIdToken(headers, options.bodyToken);
  if (!idToken) {
    console.warn('[AdminAuth] Missing Firebase ID token (body / X-Firebase-Id-Token / Authorization).');
    return {
      ok: false,
      status: 401,
      code: 'missing_token',
      error: 'Admin session token was not received. Please refresh the page and sign in again.',
    };
  }

  const projectId = options.projectId.trim();
  if (!projectId) {
    console.warn('[AdminAuth] Missing Firebase projectId in firebase-applet-config.json.');
    return {
      ok: false,
      status: 500,
      code: 'misconfigured_server',
      error: 'Firebase authentication is not configured on the server.',
    };
  }

  let verified: JwtVerificationResult;
  try {
    const certs = await fetchGoogleSecureTokenCerts(false);
    verified = verifyFirebaseIdTokenJwt(idToken, { projectId, publicKeysByKid: certs });
    if (!verified.ok && verified.reason === 'unknown_kid') {
      const freshCerts = await fetchGoogleSecureTokenCerts(true);
      verified = verifyFirebaseIdTokenJwt(idToken, { projectId, publicKeysByKid: freshCerts });
    }
  } catch (err) {
    console.warn(
      '[AdminAuth] Google cert fetch failed; falling back to accounts:lookup:',
      err instanceof Error ? err.message : String(err),
    );
    verified = { ok: false, reason: 'unknown_kid' };
  }

  // Secondary official Firebase Auth verification fallback (e.g. if cert cache or clock skew interfered)
  if (!verified.ok && verified.reason !== 'malformed' && options.apiKey?.trim()) {
    try {
      const fallback = await verifyViaAccountsLookupFallback(idToken, options.apiKey.trim());
      if (fallback.ok || fallback.reason === 'unverified_email') {
        verified = fallback;
      }
    } catch {
      // Keep original verification failure reason
    }
  }

  if (!verified.ok) {
    if (verified.reason === 'unverified_email') {
      console.warn('[AdminAuth] Rejected token: email is not verified.');
      return {
        ok: false,
        status: 403,
        code: 'unverified_email',
        error: 'Your Google account email must be verified to upload photos.',
      };
    }
    if (verified.reason === 'expired') {
      console.warn('[AdminAuth] Rejected token: expired.');
      return {
        ok: false,
        status: 401,
        code: 'expired_token',
        error: 'Your admin session expired. Please sign out and sign in again.',
      };
    }
    console.warn(`[AdminAuth] Rejected token (${verified.reason}).`);
    return {
      ok: false,
      status: 401,
      code: 'invalid_token',
      error: 'Verified admin authentication is required to upload photos. Please sign out and sign in again.',
    };
  }

  const emailLower = verified.user.email.toLowerCase();
  const isAllowlisted = options.adminAllowlist.has(emailLower);

  if (!isAllowlisted) {
    const hasAdminDoc = await checkFirestoreAdminDocument({
      projectId,
      databaseId: options.databaseId?.trim() || '(default)',
      uid: verified.user.uid,
      idToken,
    });
    if (!hasAdminDoc) {
      console.warn(`[AdminAuth] Verified user ${verified.user.email} is not in ADMIN_ALLOWLIST or /admins/{uid}.`);
      return {
        ok: false,
        status: 403,
        code: 'not_admin',
        error: `Signed-in account (${verified.user.email}) is not authorized as a site admin.`,
      };
    }
  }

  return {
    ok: true,
    user: verified.user,
  };
}
