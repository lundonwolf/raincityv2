import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord } from '../data/scooterData';
import {
  DEFAULT_BOOKING_LEAD_DAYS,
  buildMonthCalendarGrid,
  expandDateRange,
  extractDateKeyFromRaw,
  formatBookingDate,
  formatOperatingDaysSummary,
  getBookingDateBadgeParts,
  getBookingsMissingDate,
  getEarliestBookableDateKey,
  getOngoingBookings,
  getOperatingDayFromDateKey,
  getUpcomingDatedBookings,
  getUpcomingOperatingDates,
  isDateBookable,
  isValidDateKey,
  normalizeBlackoutDates,
  normalizeBookingLeadDays,
} from './bookingDates';

function makeBooking(overrides: Partial<BookingRecord>): BookingRecord {
  return {
    id: 'b-1',
    referenceId: 'RCS-1127-1001',
    riderName: 'Alex Rivera',
    contactEmail: 'alex@example.com',
    contactPhone: '206-555-0148',
    scooterModel: 'Segway Max G2',
    address: '1420 E Pine St, Seattle, WA',
    preferredDay: 'Saturday',
    bookingDate: '2026-11-28',
    preferredWindow: '10:00 AM – 12:00 PM',
    serviceIds: ['silver-tune-up'],
    serviceTitles: ['Silver Essential Tune-Up'],
    estimatedLaborLabel: '$65',
    estimatedMinutes: 45,
    notes: '',
    adminNotes: '',
    status: 'confirmed',
    createdAtIso: '2026-11-26T18:00:00.000Z',
    updatedAtIso: '2026-11-26T18:00:00.000Z',
    ...overrides,
  };
}

test('isValidDateKey validates real calendar dates and rejects invalid ones', () => {
  assert.equal(isValidDateKey('2026-11-28'), true);
  assert.equal(isValidDateKey('2026-02-29'), false); // 2026 is not a leap year
  assert.equal(isValidDateKey('2028-02-29'), true); // 2028 is a leap year
  assert.equal(isValidDateKey('2026-13-01'), false);
  assert.equal(isValidDateKey('11/28/2026'), false);
  assert.equal(isValidDateKey(''), false);
});

test('getOperatingDayFromDateKey recognizes Mon/Fri/Sat/Sun and rejects Tue/Wed/Thu', () => {
  assert.equal(getOperatingDayFromDateKey('2026-11-27'), 'Friday');
  assert.equal(getOperatingDayFromDateKey('2026-11-28'), 'Saturday');
  assert.equal(getOperatingDayFromDateKey('2026-11-29'), 'Sunday');
  assert.equal(getOperatingDayFromDateKey('2026-11-30'), 'Monday');
  assert.equal(getOperatingDayFromDateKey('2026-11-26'), null); // Thursday
  assert.equal(getOperatingDayFromDateKey('2026-11-25'), null); // Wednesday
  assert.equal(getOperatingDayFromDateKey('2026-11-24'), null); // Tuesday
});

test('getUpcomingOperatingDates generates consecutive Mon/Fri/Sat/Sun dates cleanly', () => {
  const list = getUpcomingOperatingDates(4, new Date('2026-11-26T20:00:00Z')); // Thu Nov 26 PT
  assert.equal(list.length, 4);
  assert.deepEqual(
    list.map((d) => [d.dateKey, d.dayName]),
    [
      ['2026-11-27', 'Friday'],
      ['2026-11-28', 'Saturday'],
      ['2026-11-29', 'Sunday'],
      ['2026-11-30', 'Monday'],
    ],
  );
});

test('formatBookingDate displays actual date or falls back to preferredDay', () => {
  assert.equal(formatBookingDate('2026-11-28', 'Saturday'), 'Sat, Nov 28, 2026');
  assert.equal(formatBookingDate(undefined, 'Monday'), 'Monday');
});

test('extractDateKeyFromRaw parses ISO and US slash dates', () => {
  assert.equal(extractDateKeyFromRaw('2026-11-28T10:00:00Z'), '2026-11-28');
  assert.equal(extractDateKeyFromRaw('2026-11-28'), '2026-11-28');
  assert.equal(extractDateKeyFromRaw('11/28/2026'), '2026-11-28');
  assert.equal(extractDateKeyFromRaw('Saturday'), undefined);
});

test('buildMonthCalendarGrid places bookings on exact dates and sorts by arrival window', () => {
  const afternoon = makeBooking({
    id: 'b-pm',
    riderName: 'Zoe',
    bookingDate: '2026-11-28',
    preferredWindow: '2:30 PM – 5:00 PM',
  });
  const morning = makeBooking({
    id: 'b-am',
    riderName: 'Alex',
    bookingDate: '2026-11-28',
    preferredWindow: '10:00 AM – 12:00 PM',
  });
  const grid = buildMonthCalendarGrid(2026, 10, '2026-11-26', [afternoon, morning]);
  assert.equal(grid.length, 35);

  const nov28 = grid.find((c) => c.dateKey === '2026-11-28');
  assert.ok(nov28);
  assert.equal(nov28.inCurrentMonth, true);
  assert.equal(nov28.isOperatingDay, true);
  assert.deepEqual(
    nov28.bookings.map((b) => b.id),
    ['b-am', 'b-pm'],
  );

  const nov26 = grid.find((c) => c.dateKey === '2026-11-26');
  assert.ok(nov26);
  assert.equal(nov26.isToday, true);
  assert.equal(nov26.isOperatingDay, false);
});

test('getUpcomingDatedBookings, getOngoingBookings, and getBookingsMissingDate filter accurately', () => {
  const b1 = makeBooking({ id: 'b1', bookingDate: '2026-11-28', status: 'confirmed' });
  const b2 = makeBooking({ id: 'b2', bookingDate: '2026-11-25', status: 'ongoing' });
  const b3 = makeBooking({ id: 'b3', bookingDate: undefined, status: 'pending' });
  const b4 = makeBooking({ id: 'b4', bookingDate: '2026-11-30', status: 'completed' });

  const upcoming = getUpcomingDatedBookings([b1, b2, b3, b4], '2026-11-26');
  assert.deepEqual(upcoming.map((b) => b.id), ['b1']);

  const ongoing = getOngoingBookings([b1, b2, b3, b4]);
  assert.deepEqual(ongoing.map((b) => b.id), ['b2']);

  const missingDate = getBookingsMissingDate([b1, b2, b3, b4]);
  assert.deepEqual(missingDate.map((b) => b.id), ['b3']);
});

test('custom operatingDays and blackoutDates skip blocked dates and flag calendar cells', () => {
  // Thu Nov 26, 2026 PT -> normally Fri Nov 27, Sat Nov 28, Sun Nov 29, Mon Nov 30
  const customDays = ['Tuesday', 'Friday', 'Saturday'];
  const blackouts = ['2026-11-28']; // Saturday is blacked out

  assert.equal(isDateBookable('2026-11-28', customDays, blackouts).reason, 'blackout');
  assert.equal(isDateBookable('2026-11-29', customDays, blackouts).reason, 'closed_day');
  assert.deepEqual(isDateBookable('2026-12-01', customDays, blackouts), {
    ok: true,
    dayName: 'Tuesday',
  });

  const upcoming = getUpcomingOperatingDates(
    3,
    new Date('2026-11-26T20:00:00Z'),
    customDays,
    blackouts,
  );
  assert.deepEqual(
    upcoming.map((u) => [u.dateKey, u.dayName]),
    [
      ['2026-11-27', 'Friday'],
      ['2026-12-01', 'Tuesday'],
      ['2026-12-04', 'Friday'],
    ],
  );

  const grid = buildMonthCalendarGrid(2026, 10, '2026-11-26', [], customDays, blackouts);
  const nov28 = grid.find((c) => c.dateKey === '2026-11-28');
  assert.ok(nov28);
  assert.equal(nov28.isBlackout, true);
  assert.equal(nov28.isOperatingDay, true);
});

test('expandDateRange, normalizeBlackoutDates, and formatOperatingDaysSummary handle edge cases', () => {
  assert.deepEqual(expandDateRange('2026-12-24', '2026-12-26'), [
    '2026-12-24',
    '2026-12-25',
    '2026-12-26',
  ]);
  assert.deepEqual(expandDateRange('2026-12-26', '2026-12-24'), []);
  assert.deepEqual(
    normalizeBlackoutDates(['2026-12-25', 'invalid', '2026-12-24', '2026-12-25']),
    ['2026-12-24', '2026-12-25'],
  );
  assert.equal(formatOperatingDaysSummary(['Monday', 'Tuesday', 'Friday']), 'Mon, Tue, Fri');
  assert.equal(
    formatOperatingDaysSummary([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]),
    'Daily (Mon–Sun)',
  );
});

test('3-day booking lead window blocks today and next 2 days and advances upcoming open dates', () => {
  assert.equal(DEFAULT_BOOKING_LEAD_DAYS, 3);
  assert.equal(normalizeBookingLeadDays(undefined), 3);
  assert.equal(normalizeBookingLeadDays(0), 0);
  assert.equal(normalizeBookingLeadDays(-4), 0);
  assert.equal(normalizeBookingLeadDays(99), 14);
  assert.equal(normalizeBookingLeadDays('5'), 5);

  // Today: Sat Dec 5, 2026 PT -> 3-day no-booking window blocks Dec 5, Dec 6, Dec 7; earliest calendar date is Tue Dec 8
  const satDec5 = new Date('2026-12-05T20:00:00Z');
  const earliest = getEarliestBookableDateKey(satDec5, 3);
  assert.equal(earliest, '2026-12-08');

  // Mon/Fri/Sat/Sun operating days: Dec 5, 6, 7 are too_soon; Dec 8-10 are closed_day; Fri Dec 11 is bookable
  assert.equal(
    isDateBookable('2026-12-05', undefined, [], { minDateKey: earliest }).reason,
    'too_soon',
  );
  assert.equal(
    isDateBookable('2026-12-06', undefined, [], { minDateKey: earliest }).reason,
    'too_soon',
  );
  assert.equal(
    isDateBookable('2026-12-07', undefined, [], { minDateKey: earliest }).reason,
    'too_soon',
  );
  assert.equal(
    isDateBookable('2026-12-08', undefined, [], { minDateKey: earliest }).reason,
    'closed_day',
  );
  assert.deepEqual(
    isDateBookable('2026-12-11', undefined, [], { minDateKey: earliest }),
    { ok: true, dayName: 'Friday' },
  );

  const upcomingDefaultDays = getUpcomingOperatingDates(3, satDec5, undefined, [], 3);
  assert.deepEqual(
    upcomingDefaultDays.map((u) => [u.dateKey, u.dayName]),
    [
      ['2026-12-11', 'Friday'],
      ['2026-12-12', 'Saturday'],
      ['2026-12-13', 'Sunday'],
    ],
  );

  // If Tuesday is open, Tue Dec 8 is immediately the first bookable date
  const upcomingWithTuesday = getUpcomingOperatingDates(
    2,
    satDec5,
    ['Tuesday', 'Friday'],
    [],
    3,
  );
  assert.deepEqual(
    upcomingWithTuesday.map((u) => [u.dateKey, u.dayName]),
    [
      ['2026-12-08', 'Tuesday'],
      ['2026-12-11', 'Friday'],
    ],
  );
});

test('getBookingDateBadgeParts highlights TODAY, TOMORROW, PAST DUE, upcoming, and unscheduled dates', () => {
  const todayBadge = getBookingDateBadgeParts('2026-12-11', 'Friday', '2026-12-11');
  assert.equal(todayBadge.hasExactDate, true);
  assert.equal(todayBadge.weekdayShort, 'FRI');
  assert.equal(todayBadge.monthShort, 'DEC');
  assert.equal(todayBadge.dayNumber, '11');
  assert.equal(todayBadge.relativeTag, 'TODAY');

  const tomorrowBadge = getBookingDateBadgeParts('2026-12-12', 'Saturday', '2026-12-11');
  assert.equal(tomorrowBadge.relativeTag, 'TOMORROW');

  const pastDueActive = getBookingDateBadgeParts('2026-12-09', 'Wednesday', '2026-12-11', {
    isClosed: false,
  });
  assert.equal(pastDueActive.relativeTag, 'PAST DUE');

  const pastClosed = getBookingDateBadgeParts('2026-12-09', 'Wednesday', '2026-12-11', {
    isClosed: true,
  });
  assert.equal(pastClosed.relativeTag, null);

  const upcoming = getBookingDateBadgeParts('2026-12-18', 'Friday', '2026-12-11');
  assert.equal(upcoming.relativeTag, null);
  assert.equal(upcoming.fullDateLabel, 'Fri, Dec 18, 2026');

  const unscheduled = getBookingDateBadgeParts(undefined, 'Saturday', '2026-12-11');
  assert.equal(unscheduled.hasExactDate, false);
  assert.equal(unscheduled.weekdayShort, 'SAT');
  assert.equal(unscheduled.monthShort, 'NO DATE');
  assert.equal(unscheduled.dayNumber, '—');
});


