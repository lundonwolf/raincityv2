import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  extractFirebaseIdToken,
  verifyFirebaseIdTokenJwt,
} from './firebaseTokenAuth';

const TEST_PROJECT_ID = 'gen-lang-client-0572857896';
const TEST_KID = 'test-key-1';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function signTestJwt(
  payload: Record<string, unknown>,
  headerOverride: Record<string, unknown> = {},
): string {
  const header = { alg: 'RS256', typ: 'JWT', kid: TEST_KID, ...headerOverride };
  const headerB64 = toBase64Url(JSON.stringify(header));
  const payloadB64 = toBase64Url(JSON.stringify(payload));
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(`${headerB64}.${payloadB64}`);
  signer.end();
  const signature = signer.sign(privateKey);
  return `${headerB64}.${payloadB64}.${toBase64Url(signature)}`;
}

test('extractFirebaseIdToken prefers bodyToken and X-Firebase-Id-Token even when Authorization is overwritten by a proxy', () => {
  const firebaseToken = 'eyJhbGciOiJSUzI1NiIsImtpZCI6InRlc3QifQ.eyJzdWIiOiJ1MSJ9.c2lnbmF0dXJlMTIzNDU2';
  const proxyToken = 'eyJhbGciOiJSUzI1NiJ9.eyJhdWQiOiJodHRwczovL2Fpcy1kZXYucnVuLmFwcCJ9.cHJveHktdG9rZW4';

  const fromBody = extractFirebaseIdToken(
    { authorization: `Bearer ${proxyToken}` },
    firebaseToken,
  );
  assert.equal(fromBody, firebaseToken);

  const extracted = extractFirebaseIdToken({
    authorization: `Bearer ${proxyToken}`,
    'x-firebase-id-token': firebaseToken,
  });

  assert.equal(extracted, firebaseToken);
});

test('extractFirebaseIdToken strips optional Bearer prefix and falls back to Authorization header', () => {
  const token = 'eyJhbGciOiJSUzI1NiIsImtpZCI6InRlc3QifQ.eyJzdWIiOiJ1MiJ9.c2lnbmF0dXJlOTg3NjU0';

  assert.equal(
    extractFirebaseIdToken({ 'x-firebase-id-token': `Bearer ${token}` }),
    token,
  );
  assert.equal(
    extractFirebaseIdToken({ authorization: `Bearer ${token}` }),
    token,
  );
  assert.equal(extractFirebaseIdToken({}), null);
});

test('verifyFirebaseIdTokenJwt accepts a valid RS256 Firebase ID token for verified admin emails', () => {
  const nowSec = 1_750_000_000;
  const token = signTestJwt({
    aud: TEST_PROJECT_ID,
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
    sub: 'uid-iglenn-123',
    iat: nowSec - 60,
    auth_time: nowSec - 60,
    exp: nowSec + 3600,
    email: 'iglenn@raincityscooter.com',
    email_verified: true,
  });

  const result = verifyFirebaseIdTokenJwt(token, {
    projectId: TEST_PROJECT_ID,
    publicKeysByKid: { [TEST_KID]: publicKey },
    nowSec,
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.user.uid, 'uid-iglenn-123');
    assert.equal(result.user.email, 'iglenn@raincityscooter.com');
    assert.equal(result.user.emailVerified, true);
  }
});

test('verifyFirebaseIdTokenJwt rejects tampered payloads, wrong audience, expired tokens, and unverified emails', () => {
  const nowSec = 1_750_000_000;

  // 1. Expired token
  const expiredToken = signTestJwt({
    aud: TEST_PROJECT_ID,
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
    sub: 'uid-1',
    iat: nowSec - 7200,
    exp: nowSec - 3600,
    email: 'iglenn@raincityscooter.com',
    email_verified: true,
  });
  const expiredRes = verifyFirebaseIdTokenJwt(expiredToken, {
    projectId: TEST_PROJECT_ID,
    publicKeysByKid: { [TEST_KID]: publicKey },
    nowSec,
  });
  assert.deepEqual(expiredRes, { ok: false, reason: 'expired' });

  // 2. Wrong audience (e.g. Cloud Run proxy identity token)
  const wrongAudToken = signTestJwt({
    aud: 'https://ais-dev-example.us-east1.run.app',
    iss: 'https://accounts.google.com',
    sub: 'uid-1',
    iat: nowSec - 60,
    exp: nowSec + 3600,
    email: 'iglenn@raincityscooter.com',
    email_verified: true,
  });
  const wrongAudRes = verifyFirebaseIdTokenJwt(wrongAudToken, {
    projectId: TEST_PROJECT_ID,
    publicKeysByKid: { [TEST_KID]: publicKey },
    nowSec,
  });
  assert.deepEqual(wrongAudRes, { ok: false, reason: 'invalid_claims' });

  // 3. Unverified email
  const unverifiedToken = signTestJwt({
    aud: TEST_PROJECT_ID,
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
    sub: 'uid-1',
    iat: nowSec - 60,
    exp: nowSec + 3600,
    email: 'iglenn@raincityscooter.com',
    email_verified: false,
  });
  const unverifiedRes = verifyFirebaseIdTokenJwt(unverifiedToken, {
    projectId: TEST_PROJECT_ID,
    publicKeysByKid: { [TEST_KID]: publicKey },
    nowSec,
  });
  assert.deepEqual(unverifiedRes, { ok: false, reason: 'unverified_email' });

  // 4. Tampered payload
  const validToken = signTestJwt({
    aud: TEST_PROJECT_ID,
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
    sub: 'uid-1',
    iat: nowSec - 60,
    exp: nowSec + 3600,
    email: 'user@example.com',
    email_verified: true,
  });
  const [h, , s] = validToken.split('.');
  const spoofedPayload = toBase64Url(
    JSON.stringify({
      aud: TEST_PROJECT_ID,
      iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
      sub: 'uid-1',
      iat: nowSec - 60,
      exp: nowSec + 3600,
      email: 'iglenn@raincityscooter.com',
      email_verified: true,
    }),
  );
  const tamperedRes = verifyFirebaseIdTokenJwt(`${h}.${spoofedPayload}.${s}`, {
    projectId: TEST_PROJECT_ID,
    publicKeysByKid: { [TEST_KID]: publicKey },
    nowSec,
  });
  assert.deepEqual(tamperedRes, { ok: false, reason: 'bad_signature' });

  // 5. alg: none rejected
  const noneAlgToken = signTestJwt(
    {
      aud: TEST_PROJECT_ID,
      iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`,
      sub: 'uid-1',
      iat: nowSec - 60,
      exp: nowSec + 3600,
      email: 'iglenn@raincityscooter.com',
      email_verified: true,
    },
    { alg: 'none' },
  );
  const noneAlgRes = verifyFirebaseIdTokenJwt(noneAlgToken, {
    projectId: TEST_PROJECT_ID,
    publicKeysByKid: { [TEST_KID]: publicKey },
    nowSec,
  });
  assert.deepEqual(noneAlgRes, { ok: false, reason: 'invalid_claims' });
});
