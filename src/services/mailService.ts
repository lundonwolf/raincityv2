import type { BookingRecord, SiteSettings } from '../data/scooterData';
import { buildBookingConfirmationBundle } from '../utils/bookingConfirmation';
import {
  buildGmailRawMessage,
  GMAIL_SEND_ENDPOINT,
  parseGmailApiError,
} from '../utils/gmailHelpers';

export interface ConfirmationEmailApiResponse {
  ok: boolean;
  provider: string;
  status: string;
  messageId: string;
  acceptedAt: string;
  to: string;
  subject: string;
  error?: string;
}

export class GmailApiError extends Error {
  readonly status: number;
  readonly requiresReauth: boolean;

  constructor(message: string, status: number, requiresReauth: boolean) {
    super(message);
    this.name = 'GmailApiError';
    this.status = status;
    this.requiresReauth = requiresReauth;
  }
}

/**
 * Sends a real plain-text UTF-8 booking confirmation email directly through the authenticated
 * user's Gmail account using the least-privilege `gmail.send` OAuth scope.
 */
export async function sendBookingConfirmationViaGmail(params: {
  booking: BookingRecord;
  settings: SiteSettings;
  customNote?: string;
  gmailAccessToken: string;
}): Promise<ConfirmationEmailApiResponse> {
  const token = params.gmailAccessToken.trim();
  if (!token) {
    throw new GmailApiError(
      'Sign in with Google first to connect Gmail and send confirmation emails.',
      401,
      true,
    );
  }

  const bundle = buildBookingConfirmationBundle(
    params.booking,
    params.settings,
    params.customNote ?? '',
  );

  const raw = buildGmailRawMessage({
    to: params.booking.contactEmail,
    replyTo: params.settings.email,
    subject: bundle.subject,
    body: bundle.emailBody,
  });

  const response = await fetch(GMAIL_SEND_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  const rawText = await response.text();
  if (!response.ok) {
    const parsed = parseGmailApiError(response.status, rawText);
    throw new GmailApiError(parsed.message, response.status, parsed.requiresReauth);
  }

  let data: { id?: string; threadId?: string } = {};
  try {
    data = JSON.parse(rawText) as { id?: string; threadId?: string };
  } catch {
    data = {};
  }

  return {
    ok: true,
    provider: 'Gmail',
    status: 'sent',
    messageId: data.id || `gmail-${Date.now()}`,
    acceptedAt: new Date().toISOString(),
    to: params.booking.contactEmail.trim(),
    subject: bundle.subject,
  };
}
