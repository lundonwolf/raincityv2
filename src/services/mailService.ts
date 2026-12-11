import type { BookingRecord, SiteSettings } from '../data/scooterData';
import {
  buildBookingConfirmationBundle,
  buildOwnerBookingConfirmationBundle,
  buildOwnerRescheduleCopyBundle,
  buildRescheduleReminderBundle,
} from '../utils/bookingConfirmation';
import {
  buildGmailRawMessage,
  GMAIL_SEND_ENDPOINT,
  isValidGmailAddress,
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
  ownerCopyTo?: string;
  ownerCopyMessageId?: string;
  ownerCopyWarning?: string;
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

async function dispatchRawGmailMessage(
  raw: string,
  token: string,
): Promise<{ id?: string; threadId?: string }> {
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

  try {
    return JSON.parse(rawText) as { id?: string; threadId?: string };
  } catch {
    return {};
  }
}

/**
 * Sends a real plain-text UTF-8 booking confirmation email directly through the authenticated
 * user's Gmail account using the least-privilege `gmail.send` OAuth scope.
 * When `ownerCopyEmail` is provided, also sends a dedicated shop dispatch copy directly to
 * the admin's inbox (so Gmail does not suppress self-CC in Inbox) with Reply-To set to the rider.
 */
export async function sendBookingConfirmationViaGmail(params: {
  booking: BookingRecord;
  settings: SiteSettings;
  customNote?: string;
  ownerCopyEmail?: string;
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

  const cleanOwnerEmail = (params.ownerCopyEmail ?? '').trim();
  const hasValidOwnerCopy = Boolean(cleanOwnerEmail && isValidGmailAddress(cleanOwnerEmail));

  const customerBundle = buildBookingConfirmationBundle(
    params.booking,
    params.settings,
    params.customNote ?? '',
  );

  const customerRaw = buildGmailRawMessage({
    to: params.booking.contactEmail,
    replyTo: hasValidOwnerCopy ? cleanOwnerEmail : params.settings.email,
    subject: customerBundle.subject,
    body: customerBundle.emailBody,
  });

  const customerData = await dispatchRawGmailMessage(customerRaw, token);
  const acceptedAt = new Date().toISOString();

  let ownerCopyTo: string | undefined;
  let ownerCopyMessageId: string | undefined;
  let ownerCopyWarning: string | undefined;

  if (hasValidOwnerCopy) {
    try {
      const ownerBundle = buildOwnerBookingConfirmationBundle(
        params.booking,
        params.settings,
        params.customNote ?? '',
      );
      const ownerRaw = buildGmailRawMessage({
        to: cleanOwnerEmail,
        replyTo: params.booking.contactEmail,
        subject: ownerBundle.subject,
        body: ownerBundle.emailBody,
      });
      const ownerData = await dispatchRawGmailMessage(ownerRaw, token);
      ownerCopyTo = cleanOwnerEmail;
      ownerCopyMessageId = ownerData.id || `gmail-copy-${Date.now()}`;
    } catch (err) {
      ownerCopyWarning =
        err instanceof Error
          ? `Customer email sent, but your copy to ${cleanOwnerEmail} failed: ${err.message}`
          : `Customer email sent, but your copy to ${cleanOwnerEmail} could not be delivered.`;
    }
  }

  return {
    ok: true,
    provider: 'Gmail',
    status: 'sent',
    messageId: customerData.id || `gmail-${Date.now()}`,
    acceptedAt,
    to: params.booking.contactEmail.trim(),
    subject: customerBundle.subject,
    ownerCopyTo,
    ownerCopyMessageId,
    ownerCopyWarning,
  };
}

/**
 * Sends a missed-appointment apology and reschedule/cancel reminder email to the customer
 * via Gmail API (and optionally a copy to the shop/admin email).
 */
export async function sendRescheduleReminderViaGmail(params: {
  booking: BookingRecord;
  settings: SiteSettings;
  customNote?: string;
  ownerCopyEmail?: string;
  gmailAccessToken: string;
}): Promise<ConfirmationEmailApiResponse> {
  const token = params.gmailAccessToken.trim();
  if (!token) {
    throw new GmailApiError(
      'Sign in with Google first to connect Gmail and send the reschedule reminder.',
      401,
      true,
    );
  }

  const cleanOwnerEmail = (params.ownerCopyEmail ?? '').trim();
  const hasValidOwnerCopy = Boolean(cleanOwnerEmail && isValidGmailAddress(cleanOwnerEmail));

  const reminderBundle = buildRescheduleReminderBundle(
    params.booking,
    params.settings,
    params.customNote ?? '',
  );

  const customerRaw = buildGmailRawMessage({
    to: params.booking.contactEmail,
    replyTo: hasValidOwnerCopy ? cleanOwnerEmail : params.settings.email,
    subject: reminderBundle.subject,
    body: reminderBundle.emailBody,
  });

  const customerData = await dispatchRawGmailMessage(customerRaw, token);
  const acceptedAt = new Date().toISOString();

  let ownerCopyTo: string | undefined;
  let ownerCopyMessageId: string | undefined;
  let ownerCopyWarning: string | undefined;

  if (hasValidOwnerCopy) {
    try {
      const ownerBundle = buildOwnerRescheduleCopyBundle(
        params.booking,
        params.settings,
        params.customNote ?? '',
      );
      const ownerRaw = buildGmailRawMessage({
        to: cleanOwnerEmail,
        replyTo: params.booking.contactEmail,
        subject: ownerBundle.subject,
        body: ownerBundle.emailBody,
      });
      const ownerData = await dispatchRawGmailMessage(ownerRaw, token);
      ownerCopyTo = cleanOwnerEmail;
      ownerCopyMessageId = ownerData.id || `gmail-reschedule-copy-${Date.now()}`;
    } catch (err) {
      ownerCopyWarning =
        err instanceof Error
          ? `Reminder sent to customer, but your copy to ${cleanOwnerEmail} failed: ${err.message}`
          : `Reminder sent to customer, but your copy to ${cleanOwnerEmail} could not be delivered.`;
    }
  }

  return {
    ok: true,
    provider: 'Gmail',
    status: 'sent',
    messageId: customerData.id || `gmail-reschedule-${Date.now()}`,
    acceptedAt,
    to: params.booking.contactEmail.trim(),
    subject: reminderBundle.subject,
    ownerCopyTo,
    ownerCopyMessageId,
    ownerCopyWarning,
  };
}
