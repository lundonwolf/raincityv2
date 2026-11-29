import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord } from '../data/scooterData';
import {
  GOOGLE_CALENDAR_SCOPES,
  addDaysToDateKey,
  buildCalendarEventDraftFromBooking,
  buildDraftFromGoogleCalendarEvent,
  buildLocalCalendarDateTime,
  extractEventDateKey,
  filterAndSortGoogleCalendarEvents,
  formatCalendarEventTimeRange,
  isCalendarAuthErrorStatus,
  parseTimeWindowTo24HourRange,
  type GoogleCalendarEvent,
} from './googleCalendarHelpers';

const sampleBooking: BookingRecord = {
  id: 'bk-cal-1',
  referenceId: 'RCS-8120',
  createdAtIso: '2026-11-29T18:00:00.000Z',
  riderName: 'Jordan Lee',
  contactPhone: '(206) 555-0192',
  contactEmail: 'jordan@example.com',
  address: '1520 Pine St, Seattle, WA',
  scooterModel: 'Segway Ninebot Max G2',
  bookingDate: '2026-12-04',
  preferredDay: 'Friday',
  preferredWindow: '2:30 PM – 5:00 PM',
  serviceIds: ['gold-commuter'],
  serviceTitles: ['Gold Commuter Service'],
  estimatedLaborLabel: '$110',
  estimatedMinutes: 75,
  notes: 'Rear brake rubbing slightly',
  adminNotes: 'Bring spare 140mm rotor',
  status: 'confirmed',
  updatedAtIso: '2026-11-29T18:00:00.000Z',
};

test('GOOGLE_CALENDAR_SCOPES includes all 17 configured Calendar scopes', () => {
  assert.equal(GOOGLE_CALENDAR_SCOPES.length, 17);
  assert.ok(GOOGLE_CALENDAR_SCOPES.includes('https://www.googleapis.com/auth/calendar'));
  assert.ok(GOOGLE_CALENDAR_SCOPES.includes('https://www.googleapis.com/auth/calendar.events'));
  assert.ok(
    GOOGLE_CALENDAR_SCOPES.includes('https://www.googleapis.com/auth/calendar.calendarlist'),
  );
  assert.ok(
    GOOGLE_CALENDAR_SCOPES.includes('https://www.googleapis.com/auth/calendar.settings.readonly'),
  );
});

test('parseTimeWindowTo24HourRange parses 12-hour and 24-hour dispatch windows cleanly', () => {
  assert.deepEqual(parseTimeWindowTo24HourRange('10:00 AM – 12:00 PM'), {
    startTime: '10:00',
    endTime: '12:00',
  });
  assert.deepEqual(parseTimeWindowTo24HourRange('12:00 PM – 2:30 PM'), {
    startTime: '12:00',
    endTime: '14:30',
  });
  assert.deepEqual(parseTimeWindowTo24HourRange('2:30 PM - 5:00 PM'), {
    startTime: '14:30',
    endTime: '17:00',
  });
  assert.deepEqual(parseTimeWindowTo24HourRange('invalid'), {
    startTime: '10:00',
    endTime: '12:00',
  });
});

test('buildCalendarEventDraftFromBooking formats summary, location, Pacific times, and notes', () => {
  const draft = buildCalendarEventDraftFromBooking(sampleBooking);
  assert.equal(draft.summary, '[RCS-8120] Jordan Lee — Segway Ninebot Max G2');
  assert.equal(draft.location, '1520 Pine St, Seattle, WA');
  assert.equal(draft.dateKey, '2026-12-04');
  assert.equal(draft.startTime, '14:30');
  assert.equal(draft.endTime, '17:00');
  assert.equal(draft.allDay, false);
  assert.equal(draft.attendeeEmail, 'jordan@example.com');
  assert.equal(draft.includeAttendee, false);
  assert.match(draft.description, /Gold Commuter Service/);
  assert.match(draft.description, /Bring spare 140mm rotor/);
});

test('addDaysToDateKey and buildLocalCalendarDateTime format dates accurately across month boundaries', () => {
  assert.equal(addDaysToDateKey('2026-11-30', 1), '2026-12-01');
  assert.equal(buildLocalCalendarDateTime('2026-12-04', '14:30'), '2026-12-04T14:30:00');
});

test('extractEventDateKey, formatCalendarEventTimeRange, and buildDraftFromGoogleCalendarEvent handle timed and all-day events', () => {
  const allDayEvent: GoogleCalendarEvent = {
    id: 'ev-1',
    summary: 'Shop Maintenance Day',
    start: { date: '2026-12-07' },
    end: { date: '2026-12-08' },
  };
  assert.equal(extractEventDateKey(allDayEvent), '2026-12-07');
  assert.equal(formatCalendarEventTimeRange(allDayEvent), 'All day');
  const allDayDraft = buildDraftFromGoogleCalendarEvent(allDayEvent);
  assert.equal(allDayDraft.allDay, true);
  assert.equal(allDayDraft.dateKey, '2026-12-07');

  const timedEvent: GoogleCalendarEvent = {
    id: 'ev-2',
    summary: '[RCS-8120] Jordan Lee — Segway Ninebot Max G2',
    location: '1520 Pine St, Seattle, WA',
    start: { dateTime: '2026-12-04T14:30:00-08:00' },
    end: { dateTime: '2026-12-04T17:00:00-08:00' },
    attendees: [{ email: 'jordan@example.com' }],
  };
  assert.equal(extractEventDateKey(timedEvent), '2026-12-04');
  assert.match(formatCalendarEventTimeRange(timedEvent), /2:30 PM/);
  const timedDraft = buildDraftFromGoogleCalendarEvent(timedEvent);
  assert.equal(timedDraft.allDay, false);
  assert.equal(timedDraft.startTime, '14:30');
  assert.equal(timedDraft.endTime, '17:00');
  assert.equal(timedDraft.attendeeEmail, 'jordan@example.com');
  assert.equal(timedDraft.includeAttendee, true);
});

test('filterAndSortGoogleCalendarEvents excludes cancelled events, searches fields, and sorts chronologically', () => {
  const events: GoogleCalendarEvent[] = [
    {
      id: 'b',
      summary: 'Afternoon Tire Swap',
      location: 'Ballard, Seattle',
      status: 'confirmed',
      start: { dateTime: '2026-12-05T14:30:00-08:00' },
    },
    {
      id: 'c',
      summary: 'Cancelled Visit',
      status: 'cancelled',
      start: { dateTime: '2026-12-04T10:00:00-08:00' },
    },
    {
      id: 'a',
      summary: 'Morning Inspection',
      location: 'Capitol Hill, Seattle',
      status: 'confirmed',
      start: { dateTime: '2026-12-04T10:00:00-08:00' },
    },
  ];

  const allActive = filterAndSortGoogleCalendarEvents(events, '');
  assert.deepEqual(
    allActive.map((e) => e.id),
    ['a', 'b'],
  );

  const ballardOnly = filterAndSortGoogleCalendarEvents(events, 'ballard');
  assert.deepEqual(
    ballardOnly.map((e) => e.id),
    ['b'],
  );
});

test('isCalendarAuthErrorStatus identifies 401 and 403 responses', () => {
  assert.equal(isCalendarAuthErrorStatus(401), true);
  assert.equal(isCalendarAuthErrorStatus(403), true);
  assert.equal(isCalendarAuthErrorStatus(404), false);
  assert.equal(isCalendarAuthErrorStatus(500), false);
});
