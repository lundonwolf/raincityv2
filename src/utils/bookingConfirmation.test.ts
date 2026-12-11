import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_SETTINGS, type BookingRecord } from '../data/scooterData';
import {
  buildBookingConfirmationBundle,
  buildOwnerBookingConfirmationBundle,
  buildOwnerRescheduleCopyBundle,
  buildRescheduleReminderBundle,
  formatConfirmationTimestamp,
  normalizeSmsDigits,
  resolveAdminCopyEmail,
  shouldPromptAutoConfirmationEmail,
  shouldPromptRescheduleReminderEmail,
} from './bookingConfirmation';

const SAMPLE_BOOKING: BookingRecord = {
  id: 'RCS-1042',
  referenceId: 'RCS-1042',
  riderName: 'Jordan Lee',
  contactEmail: 'jordan@example.com',
  contactPhone: '(206) 555-0199',
  scooterModel: 'Segway Ninebot Max G2',
  address: '1420 E Pine St, Seattle, WA 98122',
  preferredDay: 'Saturday',
  preferredWindow: '10:00 AM – 12:00 PM',
  serviceIds: ['silver-tune-up'],
  serviceTitles: ['Silver Essential Tune-Up'],
  estimatedLaborLabel: '$65',
  estimatedMinutes: 45,
  notes: 'Rear brake squeaks',
  adminNotes: 'Bring 140mm brake rotor just in case.',
  status: 'pending',
  createdAtIso: '2026-11-20T18:00:00.000Z',
  updatedAtIso: '2026-11-20T18:00:00.000Z',
};

test('normalizeSmsDigits formats US phone numbers cleanly', () => {
  assert.equal(normalizeSmsDigits('(206) 555-0199'), '+12065550199');
  assert.equal(normalizeSmsDigits('1-425-476-6177'), '+14254766177');
});

test('buildBookingConfirmationBundle populates email, SMS, and custom mechanic note', () => {
  const bundle = buildBookingConfirmationBundle(
    SAMPLE_BOOKING,
    DEFAULT_SITE_SETTINGS,
    'Arriving in a white sprinter van around 10:15 AM.',
  );

  assert.equal(bundle.subject, 'Booking Confirmed · RCS-1042 · Rain City Scooter');
  assert.ok(bundle.emailBody.includes('Hi Jordan Lee'));
  assert.ok(bundle.emailBody.includes('Saturday · 10:00 AM – 12:00 PM'));
  assert.ok(bundle.emailBody.includes('Arriving in a white sprinter van around 10:15 AM.'));
  assert.ok(bundle.smsBody.includes('CONFIRMED for Saturday, 10:00 AM – 12:00 PM'));
  assert.ok(bundle.mailtoHref.startsWith('mailto:jordan%40example.com?subject='));
  assert.ok(bundle.smsHref.startsWith('sms:+12065550199?&body='));
});

test('formatConfirmationTimestamp returns empty string for missing or invalid dates', () => {
  assert.equal(formatConfirmationTimestamp(undefined), '');
  assert.equal(formatConfirmationTimestamp('not-a-date'), '');
  assert.ok(formatConfirmationTimestamp('2026-11-26T20:15:00.000Z').length > 0);
});

test('resolveAdminCopyEmail prefers signed-in admin email and falls back safely to shop email', () => {
  assert.equal(
    resolveAdminCopyEmail('iglenn@raincityscooter.com', 'info@raincityscooter.com'),
    'iglenn@raincityscooter.com',
  );
  assert.equal(
    resolveAdminCopyEmail('', 'info@raincityscooter.com'),
    'info@raincityscooter.com',
  );
  assert.equal(
    resolveAdminCopyEmail('bad\r\nBcc:evil@test.com', 'iglenn@raincityscooter.com'),
    'iglenn@raincityscooter.com',
  );
  assert.equal(resolveAdminCopyEmail('not-valid', 'also-bad'), '');
});

test('shouldPromptAutoConfirmationEmail only triggers when transitioning into confirmed', () => {
  assert.equal(shouldPromptAutoConfirmationEmail('pending', 'confirmed'), true);
  assert.equal(shouldPromptAutoConfirmationEmail('cancelled', 'confirmed'), true);
  assert.equal(shouldPromptAutoConfirmationEmail('ongoing', 'confirmed'), true);
  assert.equal(shouldPromptAutoConfirmationEmail('confirmed', 'confirmed'), false);
  assert.equal(shouldPromptAutoConfirmationEmail('confirmed', 'ongoing'), false);
  assert.equal(shouldPromptAutoConfirmationEmail('pending', 'cancelled'), false);
});

test('buildOwnerBookingConfirmationBundle includes customer contact, address, and mechanic notes', () => {
  const ownerBundle = buildOwnerBookingConfirmationBundle(
    SAMPLE_BOOKING,
    DEFAULT_SITE_SETTINGS,
    'See you at 10:15 AM',
  );

  assert.equal(
    ownerBundle.subject,
    'Admin Copy · Booking Confirmed · RCS-1042 (Jordan Lee)',
  );
  assert.ok(ownerBundle.emailBody.includes('Customer: Jordan Lee'));
  assert.ok(ownerBundle.emailBody.includes('Customer Email: jordan@example.com'));
  assert.ok(ownerBundle.emailBody.includes('Customer Phone: (206) 555-0199'));
  assert.ok(ownerBundle.emailBody.includes('Service Address: 1420 E Pine St, Seattle, WA 98122'));
  assert.ok(ownerBundle.emailBody.includes('Rider Notes: Rear brake squeaks'));
  assert.ok(ownerBundle.emailBody.includes('Mechanic Note Sent to Rider: See you at 10:15 AM'));
  assert.ok(ownerBundle.emailBody.includes('Bring 140mm brake rotor just in case.'));
});

test('shouldPromptRescheduleReminderEmail only triggers when transitioning into needs_reschedule', () => {
  assert.equal(shouldPromptRescheduleReminderEmail('confirmed', 'needs_reschedule'), true);
  assert.equal(shouldPromptRescheduleReminderEmail('pending', 'needs_reschedule'), true);
  assert.equal(shouldPromptRescheduleReminderEmail('contacted', 'needs_reschedule'), true);
  assert.equal(shouldPromptRescheduleReminderEmail('needs_reschedule', 'needs_reschedule'), false);
  assert.equal(shouldPromptRescheduleReminderEmail('needs_reschedule', 'confirmed'), false);
  assert.equal(shouldPromptRescheduleReminderEmail('confirmed', 'cancelled'), false);
});

test('buildRescheduleReminderBundle includes sincere apology, reschedule and cancel options, and mechanic note', () => {
  const bundle = buildRescheduleReminderBundle(
    SAMPLE_BOOKING,
    DEFAULT_SITE_SETTINGS,
    'Sorry for the earlier traffic delay — we have open slots this Sunday!',
  );

  assert.equal(
    bundle.subject,
    'Missed Appointment — Reschedule or Cancel? · RCS-1042 · Rain City Scooter',
  );
  assert.ok(bundle.emailBody.includes('Hi Jordan Lee'));
  assert.ok(bundle.emailBody.toLowerCase().includes('apologize'));
  assert.ok(bundle.emailBody.toLowerCase().includes('missed'));
  assert.ok(bundle.emailBody.includes('To Reschedule'));
  assert.ok(bundle.emailBody.includes('To Cancel'));
  assert.ok(
    bundle.emailBody.includes('Sorry for the earlier traffic delay — we have open slots this Sunday!'),
  );
  assert.ok(bundle.emailBody.includes('Original Booking Reference: RCS-1042'));
  assert.ok(bundle.mailtoHref.startsWith('mailto:jordan%40example.com?subject='));

  const ownerCopy = buildOwnerRescheduleCopyBundle(
    SAMPLE_BOOKING,
    DEFAULT_SITE_SETTINGS,
    'Priority Sunday slot offered.',
  );
  assert.equal(
    ownerCopy.subject,
    'Admin Copy · Reschedule Reminder Sent · RCS-1042 (Jordan Lee)',
  );
  assert.ok(ownerCopy.emailBody.includes('Priority Sunday slot offered.'));
});
