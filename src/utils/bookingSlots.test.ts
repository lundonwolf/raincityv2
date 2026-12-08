import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord } from '../data/scooterData';
import {
  BookingSlotConflictError,
  bookingRequiresSlotLock,
  buildBookingSlotId,
  buildEffectiveOccupiedSlotMap,
  buildOccupiedSlotMap,
  findDuplicateBookingConflicts,
  findFirstAvailableWindowForDate,
  getAvailableWindowsForDate,
  getDesiredSlotLocksFromBookings,
  isBookingSlotConflictError,
  isDateFullyBooked,
  isSlotOccupied,
  isValidBookingSlotId,
  normalizeSlotWindowSlug,
} from './bookingSlots';

function makeBooking(overrides: Partial<BookingRecord> = {}): BookingRecord {
  return {
    id: overrides.id ?? 'RCS-261212-AAAA',
    referenceId: overrides.referenceId ?? 'RCS-261212-AAAA',
    riderName: overrides.riderName ?? 'Alex Rider',
    contactEmail: overrides.contactEmail ?? 'alex@example.com',
    contactPhone: overrides.contactPhone ?? '(206) 555-0100',
    scooterModel: overrides.scooterModel ?? 'Segway Max G2',
    address: overrides.address ?? '123 Pine St, Seattle, WA',
    preferredDay: overrides.preferredDay ?? 'Saturday',
    bookingDate: overrides.bookingDate ?? '2026-12-12',
    preferredWindow: overrides.preferredWindow ?? '10:00 AM – 12:00 PM',
    serviceIds: overrides.serviceIds ?? ['flat-tire-repair'],
    serviceTitles: overrides.serviceTitles ?? ['Flat Tire Repair'],
    estimatedLaborLabel: overrides.estimatedLaborLabel ?? '$65',
    estimatedMinutes: overrides.estimatedMinutes ?? 45,
    notes: overrides.notes ?? '',
    adminNotes: overrides.adminNotes ?? '',
    status: overrides.status ?? 'pending',
    createdAtIso: overrides.createdAtIso ?? '2026-12-08T10:00:00.000Z',
    updatedAtIso: overrides.updatedAtIso ?? '2026-12-08T10:00:00.000Z',
  };
}

test('buildBookingSlotId normalizes dashes, spacing, and case identically to Firestore rules', () => {
  assert.equal(normalizeSlotWindowSlug('10:00 AM – 12:00 PM'), '10-00-am-12-00-pm');
  assert.equal(
    buildBookingSlotId('2026-12-12', '10:00 AM – 12:00 PM'),
    '2026-12-12__10-00-am-12-00-pm',
  );
  // Hyphen vs en-dash and case differences collapse to the exact same slot ID (cannot bypass lock)
  assert.equal(
    buildBookingSlotId('2026-12-12', '10:00 am - 12:00 pm'),
    buildBookingSlotId('2026-12-12', '10:00 AM – 12:00 PM'),
  );
  assert.equal(
    buildBookingSlotId('2026-12-12', '  10:00   AM  –  12:00 PM  '),
    '2026-12-12__10-00-am-12-00-pm',
  );
  assert.equal(isValidBookingSlotId('2026-12-12__10-00-am-12-00-pm'), true);
  assert.equal(isValidBookingSlotId('2026-12-12__---'), false);
  assert.equal(isValidBookingSlotId('invalid-slot'), false);
});

test('bookingRequiresSlotLock only requires locks for active dated bookings', () => {
  assert.equal(bookingRequiresSlotLock('pending', '2026-12-12', '10:00 AM – 12:00 PM'), true);
  assert.equal(bookingRequiresSlotLock('confirmed', '2026-12-12', '10:00 AM – 12:00 PM'), true);
  assert.equal(bookingRequiresSlotLock('ongoing', '2026-12-12', '10:00 AM – 12:00 PM'), true);
  assert.equal(bookingRequiresSlotLock('completed', '2026-12-12', '10:00 AM – 12:00 PM'), false);
  assert.equal(bookingRequiresSlotLock('cancelled', '2026-12-12', '10:00 AM – 12:00 PM'), false);
  assert.equal(bookingRequiresSlotLock('pending', undefined, '10:00 AM – 12:00 PM'), false);
  assert.equal(bookingRequiresSlotLock('pending', 'bad-date', '10:00 AM – 12:00 PM'), false);
});

test('slot occupancy and availability helpers block taken slots and detect full days', () => {
  const timeSlots = ['10:00 AM – 12:00 PM', '12:30 PM – 2:30 PM', '3:00 PM – 5:00 PM'];
  const locks = buildOccupiedSlotMap([
    {
      slotId: buildBookingSlotId('2026-12-12', '10:00 AM – 12:00 PM'),
      bookingDate: '2026-12-12',
      preferredWindow: '10:00 AM – 12:00 PM',
      bookingId: 'RCS-1',
    },
  ]);

  assert.equal(isSlotOccupied('2026-12-12', '10:00 AM – 12:00 PM', locks), true);
  assert.equal(isSlotOccupied('2026-12-12', '10:00 AM – 12:00 PM', locks, 'RCS-1'), false);
  assert.equal(isSlotOccupied('2026-12-12', '10:00 AM – 12:00 PM', locks, 'RCS-2'), true);
  assert.equal(isSlotOccupied('2026-12-12', '12:30 PM – 2:30 PM', locks), false);

  assert.deepEqual(getAvailableWindowsForDate('2026-12-12', timeSlots, locks), [
    '12:30 PM – 2:30 PM',
    '3:00 PM – 5:00 PM',
  ]);
  assert.equal(findFirstAvailableWindowForDate('2026-12-12', timeSlots, locks), '12:30 PM – 2:30 PM');
  assert.equal(isDateFullyBooked('2026-12-12', timeSlots, locks), false);

  const fullLocks = buildOccupiedSlotMap(
    timeSlots.map((w, idx) => ({
      slotId: buildBookingSlotId('2026-12-12', w),
      bookingDate: '2026-12-12',
      preferredWindow: w,
      bookingId: `RCS-${idx + 1}`,
    })),
  );
  assert.equal(isDateFullyBooked('2026-12-12', timeSlots, fullLocks), true);
  assert.equal(findFirstAvailableWindowForDate('2026-12-12', timeSlots, fullLocks), '');
});

test('findDuplicateBookingConflicts flags active bookings sharing a slot and ignores cancelled/completed', () => {
  const b1 = makeBooking({
    id: 'RCS-A',
    referenceId: 'RCS-A',
    bookingDate: '2026-12-12',
    preferredWindow: '10:00 AM – 12:00 PM',
    status: 'confirmed',
    createdAtIso: '2026-12-08T09:00:00.000Z',
  });
  const b2 = makeBooking({
    id: 'RCS-B',
    referenceId: 'RCS-B',
    bookingDate: '2026-12-12',
    preferredWindow: '10:00 AM - 12:00 PM', // different dash style, same slot!
    status: 'pending',
    createdAtIso: '2026-12-08T11:00:00.000Z',
  });
  const bCancelled = makeBooking({
    id: 'RCS-C',
    referenceId: 'RCS-C',
    bookingDate: '2026-12-12',
    preferredWindow: '10:00 AM – 12:00 PM',
    status: 'cancelled',
  });
  const bOtherSlot = makeBooking({
    id: 'RCS-D',
    referenceId: 'RCS-D',
    bookingDate: '2026-12-12',
    preferredWindow: '12:30 PM – 2:30 PM',
    status: 'pending',
  });

  const conflicts = findDuplicateBookingConflicts([b2, bCancelled, b1, bOtherSlot]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].slotId, '2026-12-12__10-00-am-12-00-pm');
  assert.deepEqual(
    conflicts[0].bookings.map((b) => b.id),
    ['RCS-A', 'RCS-B'],
  );

  const desiredLocks = getDesiredSlotLocksFromBookings([b2, bCancelled, b1, bOtherSlot]);
  assert.equal(desiredLocks.length, 2);
  const firstSlotLock = desiredLocks.find((l) => l.slotId === '2026-12-12__10-00-am-12-00-pm');
  assert.equal(firstSlotLock?.bookingId, 'RCS-A');
});

test('buildEffectiveOccupiedSlotMap merges locks and active bookings', () => {
  const b1 = makeBooking({
    id: 'RCS-LEGACY',
    bookingDate: '2026-12-19',
    preferredWindow: '3:00 PM – 5:00 PM',
    status: 'confirmed',
  });
  const map = buildEffectiveOccupiedSlotMap([], [b1]);
  assert.equal(isSlotOccupied('2026-12-19', '3:00 PM – 5:00 PM', map), true);
  assert.equal(isSlotOccupied('2026-12-19', '3:00 PM – 5:00 PM', map, 'RCS-LEGACY'), false);
});

test('BookingSlotConflictError carries slot details and type guard matches', () => {
  const err = new BookingSlotConflictError('2026-12-12', '10:00 AM – 12:00 PM');
  assert.equal(isBookingSlotConflictError(err), true);
  assert.equal(err.slotId, '2026-12-12__10-00-am-12-00-pm');
  assert.match(err.message, /already booked/i);
  assert.equal(isBookingSlotConflictError(new Error('other')), false);
});
