import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canDeleteBookingMessage,
  getBookingMessageDeleteAriaLabel,
  getBookingMessageKindLabel,
  isValidFirestoreDocId,
} from './bookingMessageHelpers';

test('isValidFirestoreDocId matches Firestore security rule ID pattern', () => {
  assert.equal(isValidFirestoreDocId('msg-1732880000000-ab12cd'), true);
  assert.equal(isValidFirestoreDocId('booking_01'), true);
  assert.equal(isValidFirestoreDocId(''), false);
  assert.equal(isValidFirestoreDocId('../secret'), false);
  assert.equal(isValidFirestoreDocId('bad/id'), false);
  assert.equal(isValidFirestoreDocId('has space'), false);
  assert.equal(isValidFirestoreDocId('a'.repeat(129)), false);
});

test('canDeleteBookingMessage restricts deletion to admins with valid IDs', () => {
  assert.equal(canDeleteBookingMessage('admin', 'booking-1', 'msg-1'), true);
  assert.equal(canDeleteBookingMessage('customer', 'booking-1', 'msg-1'), false);
  assert.equal(canDeleteBookingMessage('admin', '', 'msg-1'), false);
  assert.equal(canDeleteBookingMessage('admin', 'booking-1', '../bad'), false);
});

test('getBookingMessageKindLabel and getBookingMessageDeleteAriaLabel create descriptive unique labels', () => {
  assert.equal(getBookingMessageKindLabel('status_update'), 'repair update');
  assert.equal(getBookingMessageKindLabel('confirmation_email'), 'confirmation log');
  assert.equal(getBookingMessageKindLabel('chat'), 'message');

  const shortLabel = getBookingMessageDeleteAriaLabel(
    { messageType: 'status_update', body: 'Replaced rear tube and tested brakes.' },
    'Nov 29, 12:05 PM',
  );
  assert.equal(
    shortLabel,
    'Delete repair update "Replaced rear tube and tested brakes." (Nov 29, 12:05 PM)',
  );

  const longLabel = getBookingMessageDeleteAriaLabel(
    {
      messageType: 'status_update',
      body: 'Completed full diagnostic, replaced rear brake caliper, balanced PSI, and ran test ride.',
    },
    'Nov 29, 12:10 PM',
  );
  assert.ok(longLabel.startsWith('Delete repair update "'));
  assert.ok(longLabel.includes('..." (Nov 29, 12:10 PM)'));
});
