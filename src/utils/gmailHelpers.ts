/**
 * Pure helpers for sending real booking confirmation emails via Gmail API (users.messages.send).
 * Uses least-privilege scope: gmail.send only.
 */

export const GOOGLE_GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
] as const;

export const GMAIL_SEND_ENDPOINT =
  'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Strips CR/LF and ASCII control characters from header fields to prevent RFC 2822 header injection.
 */
export function sanitizeEmailHeaderValue(value: string, maxLength = 240): string {
  return value
    .replace(/[\r\n\u0000-\u001F\u007F]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates that a recipient or reply-to email is a single clean address without header injection.
 */
export function isValidGmailAddress(email: string): boolean {
  const cleaned = sanitizeEmailHeaderValue(email, 120);
  if (!cleaned || cleaned !== email.trim()) return false;
  return EMAIL_REGEX.test(cleaned);
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Encodes a UTF-8 string into URL-safe Base64 (RFC 4648 §5) required by Gmail's `raw` field.
 */
export function toBase64Url(utf8Text: string): string {
  const bytes = new TextEncoder().encode(utf8Text);
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/**
 * RFC 2047 Base64-encodes email subjects containing non-ASCII characters (e.g. middle dots or em-dashes).
 */
export function encodeMimeSubject(subject: string): string {
  const clean = sanitizeEmailHeaderValue(subject, 200);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  const bytes = new TextEncoder().encode(clean);
  return `=?UTF-8?B?${bytesToBase64(bytes)}?=`;
}

export interface BuildGmailMessageInput {
  to: string;
  cc?: string;
  subject: string;
  body: string;
  replyTo?: string;
}

/**
 * Builds a base64url-encoded RFC 2822 plain-text UTF-8 email ready for Gmail `users.messages.send`.
 */
export function buildGmailRawMessage(input: BuildGmailMessageInput): string {
  const to = sanitizeEmailHeaderValue(input.to, 120);
  if (!isValidGmailAddress(to)) {
    throw new Error('Recipient email address is invalid.');
  }

  const subject = encodeMimeSubject(input.subject);
  if (!subject) {
    throw new Error('Email subject is required.');
  }

  const normalizedBody = input.body.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalizedBody) {
    throw new Error('Email body cannot be empty.');
  }

  const headers: string[] = [`To: ${to}`];

  if (input.cc) {
    const cleanCc = sanitizeEmailHeaderValue(input.cc, 120);
    if (isValidGmailAddress(cleanCc) && cleanCc.toLowerCase() !== to.toLowerCase()) {
      headers.push(`Cc: ${cleanCc}`);
    }
  }

  if (input.replyTo && isValidGmailAddress(input.replyTo)) {
    headers.push(`Reply-To: ${sanitizeEmailHeaderValue(input.replyTo, 120)}`);
  }

  headers.push(
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
  );

  const mimeMessage = `${headers.join('\r\n')}\r\n\r\n${normalizedBody.replace(/\n/g, '\r\n')}`;
  return toBase64Url(mimeMessage);
}

export interface ParsedGmailError {
  message: string;
  requiresReauth: boolean;
}

export function parseGmailApiError(status: number, rawBody: string): ParsedGmailError {
  let apiMessage = '';
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { message?: string; status?: string };
    };
    apiMessage = parsed.error?.message?.trim() ?? '';
  } catch {
    apiMessage = rawBody.trim().slice(0, 200);
  }

  const lower = apiMessage.toLowerCase();
  if (
    status === 401 ||
    (status === 403 &&
      (lower.includes('insufficient') ||
        lower.includes('scope') ||
        lower.includes('permission') ||
        lower.includes('auth')))
  ) {
    return {
      requiresReauth: true,
      message:
        'Gmail permission expired or was not granted yet. Click "Sign in with Google" to reconnect Gmail and try again.',
    };
  }

  if (status === 403 && lower.includes('gmail api has not been used')) {
    return {
      requiresReauth: false,
      message: 'Gmail API is not enabled on the connected Google Cloud project yet.',
    };
  }

  if (status === 429) {
    return {
      requiresReauth: false,
      message: 'Gmail rate limit reached. Please wait a minute and try again.',
    };
  }

  return {
    requiresReauth: false,
    message: apiMessage || `Gmail returned HTTP ${status}. Please try again.`,
  };
}
