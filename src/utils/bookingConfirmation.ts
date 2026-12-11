import type { BookingRecord, SiteSettings } from '../data/scooterData';
import { formatBookingDate } from './bookingDates';

export interface ConfirmationMessageBundle {
  subject: string;
  emailBody: string;
  smsBody: string;
  mailtoHref: string;
  smsHref: string;
}

export function normalizeSmsDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

export function buildBookingConfirmationBundle(
  booking: BookingRecord,
  settings: SiteSettings,
  customNote = '',
): ConfirmationMessageBundle {
  const cleanNote = customNote.trim();
  const servicesList =
    booking.serviceTitles.length > 0 ? booking.serviceTitles.join(', ') : 'Mobile Scooter Service';
  const dateDisplay = formatBookingDate(booking.bookingDate, booking.preferredDay);

  const subject = `Booking Confirmed · ${booking.referenceId} · ${settings.businessName}`;

  const emailLines = [
    `Hi ${booking.riderName},`,
    '',
    `Your mobile scooter repair appointment with ${settings.businessName} is confirmed!`,
    '',
    `Booking Reference: ${booking.referenceId}`,
    `Scheduled Date & Window: ${dateDisplay} · ${booking.preferredWindow}`,
    `Service Address: ${booking.address}`,
    `Scooter: ${booking.scooterModel}`,
    `Requested Work: ${servicesList}`,
    `Estimated Labor: ${booking.estimatedLaborLabel} (${settings.dispatchPolicyNote})`,
  ];

  if (cleanNote) {
    emailLines.push('', `Mechanic Note: ${cleanNote}`);
  }

  emailLines.push(
    '',
    `No upfront payment is required. Any replacement parts or scope changes will be confirmed with you before work begins, and completed labor is covered by our ${settings.warrantyDays}-day workmanship warranty.`,
    '',
    `Need to adjust your window or share gate/parking instructions? Reply to this email or call/text ${settings.phoneDisplay}.`,
    '',
    `Thanks,`,
    settings.businessName,
    `${settings.phoneDisplay} · ${settings.email}`,
  );

  const emailBody = emailLines.join('\n');

  const smsParts = [
    `${settings.businessName}: Hi ${booking.riderName}, your mobile repair (${booking.referenceId}) for your ${booking.scooterModel} is CONFIRMED for ${dateDisplay}, ${booking.preferredWindow} at ${booking.address}.`,
    `Est. labor: ${booking.estimatedLaborLabel} ($0 travel fee).`,
  ];
  if (cleanNote) {
    smsParts.push(cleanNote);
  }
  smsParts.push(`Reply here or call ${settings.phoneDisplay} if anything changes.`);
  const smsBody = smsParts.join(' ');

  const mailtoHref = `mailto:${encodeURIComponent(booking.contactEmail.trim())}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(emailBody)}`;

  const smsTarget = normalizeSmsDigits(booking.contactPhone);
  const smsHref = `sms:${smsTarget}?&body=${encodeURIComponent(smsBody)}`;

  return {
    subject,
    emailBody,
    smsBody,
    mailtoHref,
    smsHref,
  };
}

export function formatConfirmationTimestamp(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanSingleEmail(value?: string | null): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed || /[\r\n]/.test(trimmed)) return '';
  return SIMPLE_EMAIL_REGEX.test(trimmed) ? trimmed : '';
}

/**
 * Resolves the shop/admin email address that should receive a copy of every
 * booking confirmation email. Prioritizes the signed-in admin Google email
 * (e.g. iglenn@raincityscooter.com) and falls back to site settings email.
 */
export function resolveAdminCopyEmail(
  signedInAdminEmail?: string | null,
  settingsEmail?: string | null,
): string {
  return cleanSingleEmail(signedInAdminEmail) || cleanSingleEmail(settingsEmail);
}

/**
 * Returns true when a booking status change transitions INTO `confirmed`
 * from a different status, triggering the confirmation email flow.
 */
export function shouldPromptAutoConfirmationEmail(
  previousStatus: string | undefined,
  nextStatus: string,
): boolean {
  return nextStatus === 'confirmed' && previousStatus !== 'confirmed';
}

export interface OwnerConfirmationEmailBundle {
  subject: string;
  emailBody: string;
}

/**
 * Builds the shop/admin copy confirmation email sent directly to the business
 * owner's inbox with full rider contact details, address, and mechanic notes.
 */
export function buildOwnerBookingConfirmationBundle(
  booking: BookingRecord,
  settings: SiteSettings,
  customNote = '',
): OwnerConfirmationEmailBundle {
  const cleanNote = customNote.trim();
  const servicesList =
    booking.serviceTitles.length > 0 ? booking.serviceTitles.join(', ') : 'Mobile Scooter Service';
  const dateDisplay = formatBookingDate(booking.bookingDate, booking.preferredDay);

  const subject = `Admin Copy · Booking Confirmed · ${booking.referenceId} (${booking.riderName})`;

  const lines = [
    `Booking Confirmed — Shop Dispatch Copy (${settings.businessName})`,
    '',
    `Booking Reference: ${booking.referenceId}`,
    `Scheduled Date & Window: ${dateDisplay} · ${booking.preferredWindow}`,
    `Customer: ${booking.riderName}`,
    `Customer Email: ${booking.contactEmail}`,
    `Customer Phone: ${booking.contactPhone}`,
    `Service Address: ${booking.address}`,
    `Scooter Model: ${booking.scooterModel}`,
    `Requested Services: ${servicesList}`,
    `Estimated Labor: ${booking.estimatedLaborLabel} (${booking.estimatedMinutes} min)`,
  ];

  if (booking.notes.trim()) {
    lines.push('', `Rider Notes: ${booking.notes.trim()}`);
  }

  if (cleanNote) {
    lines.push('', `Mechanic Note Sent to Rider: ${cleanNote}`);
  }

  if (booking.adminNotes.trim()) {
    lines.push('', `Internal Admin Notes:\n${booking.adminNotes.trim()}`);
  }

  lines.push(
    '',
    `A separate confirmation email was also sent to ${booking.contactEmail}. Reply directly to this email to message the rider.`,
  );

  return {
    subject,
    emailBody: lines.join('\n'),
  };
}

/**
 * Returns true when a booking status change transitions INTO `needs_reschedule`
 * from a different status, triggering the missed-appointment reminder & apology email flow.
 */
export function shouldPromptRescheduleReminderEmail(
  previousStatus: string | undefined,
  nextStatus: string,
): boolean {
  return nextStatus === 'needs_reschedule' && previousStatus !== 'needs_reschedule';
}

export interface RescheduleReminderEmailBundle {
  subject: string;
  emailBody: string;
  smsBody: string;
  mailtoHref: string;
}

/**
 * Builds the missed-appointment apology email asking the customer whether they
 * would like to reschedule for a new window or cancel their appointment.
 */
export function buildRescheduleReminderBundle(
  booking: BookingRecord,
  settings: SiteSettings,
  customNote = '',
): RescheduleReminderEmailBundle {
  const cleanNote = customNote.trim();
  const servicesList =
    booking.serviceTitles.length > 0 ? booking.serviceTitles.join(', ') : 'Mobile Scooter Service';
  const dateDisplay = formatBookingDate(booking.bookingDate, booking.preferredDay);

  const subject = `Missed Appointment — Reschedule or Cancel? · ${booking.referenceId} · ${settings.businessName}`;

  const emailLines = [
    `Hi ${booking.riderName},`,
    '',
    `We sincerely apologize that your scheduled mobile scooter repair appointment with ${settings.businessName} on ${dateDisplay} (${booking.preferredWindow}) was missed. We truly value your time and are very sorry for the inconvenience.`,
  ];

  if (cleanNote) {
    emailLines.push('', `Note from your mechanic: ${cleanNote}`);
  }

  emailLines.push(
    '',
    'Would you like to reschedule your appointment for a new date and arrival window, or would you prefer to cancel?',
    '',
    '• To Reschedule: Reply directly to this email with 1–2 days and time windows that work best for you (or call/text ' +
      `${settings.phoneDisplay}), and we will get you back on the schedule right away.`,
    '• To Cancel: Simply reply "Cancel" to this email, or cancel anytime inside your My Account portal on our website. There is never any cancellation fee or upfront charge.',
    '',
    `Original Booking Reference: ${booking.referenceId}`,
    `Original Scheduled Window: ${dateDisplay} · ${booking.preferredWindow}`,
    `Scooter: ${booking.scooterModel}`,
    `Requested Work: ${servicesList}`,
    `Service Address: ${booking.address}`,
    '',
    'Again, our sincere apologies for missing your appointment. Just let us know how you would like to proceed!',
    '',
    'Best regards,',
    settings.businessName,
    `${settings.phoneDisplay} · ${settings.email}`,
  );

  const emailBody = emailLines.join('\n');

  const smsParts = [
    `${settings.businessName}: Hi ${booking.riderName}, we sincerely apologize for missing your scooter repair appointment (${booking.referenceId}) on ${dateDisplay} (${booking.preferredWindow}).`,
  ];
  if (cleanNote) {
    smsParts.push(cleanNote);
  }
  smsParts.push(
    `Would you like to reschedule for a new window or cancel? Reply here or call/text ${settings.phoneDisplay}.`,
  );
  const smsBody = smsParts.join(' ');

  const mailtoHref = `mailto:${encodeURIComponent(booking.contactEmail.trim())}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(emailBody)}`;

  return {
    subject,
    emailBody,
    smsBody,
    mailtoHref,
  };
}

/**
 * Builds the optional shop/admin copy of a missed-appointment reschedule reminder.
 */
export function buildOwnerRescheduleCopyBundle(
  booking: BookingRecord,
  settings: SiteSettings,
  customNote = '',
): OwnerConfirmationEmailBundle {
  const cleanNote = customNote.trim();
  const dateDisplay = formatBookingDate(booking.bookingDate, booking.preferredDay);
  const subject = `Admin Copy · Reschedule Reminder Sent · ${booking.referenceId} (${booking.riderName})`;

  const lines = [
    `Needs Reschedule Reminder Copy (${settings.businessName})`,
    '',
    `An apology and reschedule/cancel reminder email was sent to ${booking.riderName} (${booking.contactEmail}).`,
    '',
    `Booking Reference: ${booking.referenceId}`,
    `Missed Window: ${dateDisplay} · ${booking.preferredWindow}`,
    `Customer Phone: ${booking.contactPhone}`,
    `Scooter Model: ${booking.scooterModel}`,
    `Service Address: ${booking.address}`,
  ];

  if (cleanNote) {
    lines.push('', `Personal Apology / Mechanic Note Included: ${cleanNote}`);
  }

  lines.push(
    '',
    'The old missed timeslot lock has been released. Reply directly to this email to follow up with the rider.',
  );

  return {
    subject,
    emailBody: lines.join('\n'),
  };
}

