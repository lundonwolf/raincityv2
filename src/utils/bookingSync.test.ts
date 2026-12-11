import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canCustomerCancelBooking,
  canCustomerDeleteBooking,
  getCustomerEmailQueryVariants,
  isConfirmedBookingDifferentAccount,
  normalizeBookingEmail,
  reconcileSelectedBookingId,
  shouldClearConfirmedBookingFromLiveList,
  shouldClearConfirmedBookingOnDelete,
} from './bookingSync';

test('normalizeBookingEmail trims and lowercases email addresses', () => {
  assert.equal(normalizeBookingEmail('  Lundonwolf@Gmail.COM '), 'lundonwolf@gmail.com');
  assert.equal(normalizeBookingEmail(''), '');
});

test('getCustomerEmailQueryVariants returns lowercase and original variants for mixed-case emails', () => {
  assert.deepEqual(getCustomerEmailQueryVariants('Lundonwolf@gmail.com'), [
    'lundonwolf@gmail.com',
    'Lundonwolf@gmail.com',
  ]);
  assert.deepEqual(getCustomerEmailQueryVariants('rider@example.com'), ['rider@example.com']);
  assert.deepEqual(getCustomerEmailQueryVariants('   '), []);
});

test('shouldClearConfirmedBookingOnDelete matches deleted IDs case-insensitively', () => {
  assert.equal(shouldClearConfirmedBookingOnDelete('RCS-1042', ['RCS-1042']), true);
  assert.equal(shouldClearConfirmedBookingOnDelete('rcs-1042', ['RCS-1042']), true);
  assert.equal(shouldClearConfirmedBookingOnDelete('RCS-1042', ['RCS-9999']), false);
  assert.equal(shouldClearConfirmedBookingOnDelete(null, ['RCS-1042']), false);
  assert.equal(shouldClearConfirmedBookingOnDelete('RCS-1042', []), false);
});

test('shouldClearConfirmedBookingFromLiveList clears stale confirmed booking once live snapshot loads', () => {
  const confirmed = { referenceId: 'RCS-2026', contactEmail: 'Lundonwolf@gmail.com' };

  // Never clear before initial Firestore snapshot arrives
  assert.equal(
    shouldClearConfirmedBookingFromLiveList(confirmed, 'lundonwolf@gmail.com', [], false),
    false,
  );

  // Clear once live snapshot loaded and booking is missing
  assert.equal(
    shouldClearConfirmedBookingFromLiveList(confirmed, 'lundonwolf@gmail.com', [], true),
    true,
  );

  // Keep when booking still exists in Firestore
  assert.equal(
    shouldClearConfirmedBookingFromLiveList(
      confirmed,
      'Lundonwolf@gmail.com',
      [{ id: 'RCS-2026', referenceId: 'RCS-2026' }],
      true,
    ),
    false,
  );

  // Do not clear a different user's cached confirmation ticket
  assert.equal(
    shouldClearConfirmedBookingFromLiveList(confirmed, 'other@example.com', [], true),
    false,
  );
});

test('reconcileSelectedBookingId falls back cleanly when the selected booking is deleted', () => {
  assert.equal(reconcileSelectedBookingId('b-1', []), null);
  assert.equal(reconcileSelectedBookingId('b-2', [{ id: 'b-1' }, { id: 'b-2' }]), 'b-2');
  assert.equal(reconcileSelectedBookingId('b-deleted', [{ id: 'b-1' }, { id: 'b-3' }]), 'b-1');
  assert.equal(reconcileSelectedBookingId(null, [{ id: 'b-1' }]), 'b-1');
});

test('customer booking action permissions match workflow stages safely', () => {
  assert.equal(canCustomerCancelBooking('pending'), true);
  assert.equal(canCustomerCancelBooking('new'), true);
  assert.equal(canCustomerCancelBooking('contacted'), true);
  assert.equal(canCustomerCancelBooking('confirmed'), true);
  assert.equal(canCustomerCancelBooking('needs_reschedule'), true);
  assert.equal(canCustomerCancelBooking('ongoing'), false);
  assert.equal(canCustomerCancelBooking('completed'), false);
  assert.equal(canCustomerCancelBooking('cancelled'), false);

  assert.equal(canCustomerDeleteBooking('pending'), true);
  assert.equal(canCustomerDeleteBooking('new'), true);
  assert.equal(canCustomerDeleteBooking('cancelled'), true);
  assert.equal(canCustomerDeleteBooking('confirmed'), false);
  assert.equal(canCustomerDeleteBooking('ongoing'), false);
  assert.equal(canCustomerDeleteBooking('completed'), false);
});

test('isConfirmedBookingDifferentAccount detects when cached ticket belongs to another email', () => {
  assert.equal(
    isConfirmedBookingDifferentAccount(
      { contactEmail: 'iglenn343@outlook.com' },
      { uid: 'u1', email: 'Lundonwolf@gmail.com' },
    ),
    true,
  );
  assert.equal(
    isConfirmedBookingDifferentAccount(
      { contactEmail: 'iglenn343@outlook.com', customerUid: 'u1' },
      { uid: 'u1', email: 'Lundonwolf@gmail.com' },
    ),
    false,
  );
  assert.equal(
    isConfirmedBookingDifferentAccount(
      { contactEmail: 'lundonwolf@gmail.com' },
      { uid: 'u1', email: 'Lundonwolf@gmail.com' },
    ),
    false,
  );
  assert.equal(isConfirmedBookingDifferentAccount(null, { uid: 'u1', email: 'a@b.com' }), false);
});
