import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGmailRawMessage,
  encodeMimeSubject,
  GOOGLE_GMAIL_SCOPES,
  isValidGmailAddress,
  parseGmailApiError,
  sanitizeEmailHeaderValue,
  toBase64Url,
} from './gmailHelpers';

function decodeBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

test('GOOGLE_GMAIL_SCOPES uses least-privilege gmail.send scope only', () => {
  assert.deepEqual([...GOOGLE_GMAIL_SCOPES], ['https://www.googleapis.com/auth/gmail.send']);
});

test('sanitizeEmailHeaderValue strips CR/LF and control characters to block header injection', () => {
  const dirty = 'Hello\r\nBcc: attacker@evil.com\nSubject: Hijacked\t\u0007';
  const clean = sanitizeEmailHeaderValue(dirty);
  assert.equal(clean.includes('\r'), false);
  assert.equal(clean.includes('\n'), false);
  assert.equal(clean, 'Hello Bcc: attacker@evil.com Subject: Hijacked');
});

test('isValidGmailAddress validates clean addresses and rejects injected headers', () => {
  assert.equal(isValidGmailAddress('rider@example.com'), true);
  assert.equal(isValidGmailAddress('rider@example.com\r\nBcc: bad@evil.com'), false);
  assert.equal(isValidGmailAddress('not-an-email'), false);
});

test('encodeMimeSubject preserves ASCII and RFC-2047 encodes UTF-8 characters', () => {
  assert.equal(encodeMimeSubject('Booking Confirmed RCS-1001'), 'Booking Confirmed RCS-1001');
  const encoded = encodeMimeSubject('Rain City Scooter · Booking Confirmed — RCS-1001');
  assert.ok(encoded.startsWith('=?UTF-8?B?'));
  assert.ok(encoded.endsWith('?='));
});

test('buildGmailRawMessage generates valid base64url RFC 2822 message with UTF-8 body', () => {
  const raw = buildGmailRawMessage({
    to: 'customer@example.com',
    replyTo: 'info@raincityscooter.com',
    subject: 'Rain City Scooter · Confirmed',
    body: 'Hi Alex,\nYour appointment is confirmed — see you soon!',
  });

  assert.equal(raw.includes('+'), false);
  assert.equal(raw.includes('/'), false);
  assert.equal(raw.includes('='), false);

  const decoded = decodeBase64Url(raw);
  assert.ok(decoded.includes('To: customer@example.com\r\n'));
  assert.ok(decoded.includes('Reply-To: info@raincityscooter.com\r\n'));
  assert.ok(decoded.includes('Content-Type: text/plain; charset="UTF-8"\r\n'));
  assert.ok(decoded.includes('\r\n\r\nHi Alex,\r\nYour appointment is confirmed — see you soon!'));
});

test('buildGmailRawMessage includes valid distinct Cc header and ignores duplicate or invalid Cc', () => {
  const withCc = decodeBase64Url(
    buildGmailRawMessage({
      to: 'customer@example.com',
      cc: 'iglenn@raincityscooter.com',
      subject: 'Confirmed',
      body: 'Booked!',
    }),
  );
  assert.ok(withCc.includes('To: customer@example.com\r\n'));
  assert.ok(withCc.includes('Cc: iglenn@raincityscooter.com\r\n'));

  const sameCc = decodeBase64Url(
    buildGmailRawMessage({
      to: 'iglenn@raincityscooter.com',
      cc: 'IGLENN@raincityscooter.com',
      subject: 'Confirmed',
      body: 'Booked!',
    }),
  );
  assert.equal(sameCc.includes('Cc:'), false);
});

test('buildGmailRawMessage throws on invalid email or empty body', () => {
  assert.throws(() =>
    buildGmailRawMessage({
      to: 'bad@email\r\nBcc: evil@test.com',
      subject: 'Hello',
      body: 'World',
    }),
  );
  assert.throws(() =>
    buildGmailRawMessage({
      to: 'good@example.com',
      subject: 'Hello',
      body: '   ',
    }),
  );
});

test('toBase64Url encodes Unicode cleanly without padding', () => {
  const encoded = toBase64Url('Seattle · Rain City Scooter');
  assert.equal(decodeBase64Url(encoded), 'Seattle · Rain City Scooter');
});

test('parseGmailApiError flags 401 and insufficient scope 403 for re-authentication', () => {
  const expired = parseGmailApiError(401, JSON.stringify({ error: { message: 'Invalid Credentials' } }));
  assert.equal(expired.requiresReauth, true);

  const missingScope = parseGmailApiError(
    403,
    JSON.stringify({ error: { message: 'Request had insufficient authentication scopes.' } }),
  );
  assert.equal(missingScope.requiresReauth, true);

  const rateLimited = parseGmailApiError(429, JSON.stringify({ error: { message: 'Quota exceeded' } }));
  assert.equal(rateLimited.requiresReauth, false);
});
