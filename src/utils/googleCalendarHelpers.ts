import type { BookingRecord } from '../data/scooterData';
import { formatBookingDate, getTodayPacificDateKey, isValidDateKey } from './bookingDates';

export const SEATTLE_TIMEZONE = 'America/Los_Angeles';

export const GOOGLE_CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.acls',
  'https://www.googleapis.com/auth/calendar.acls.readonly',
  'https://www.googleapis.com/auth/calendar.app.created',
  'https://www.googleapis.com/auth/calendar.calendarlist',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.calendars',
  'https://www.googleapis.com/auth/calendar.calendars.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.events.freebusy',
  'https://www.googleapis.com/auth/calendar.events.owned',
  'https://www.googleapis.com/auth/calendar.events.owned.readonly',
  'https://www.googleapis.com/auth/calendar.events.public.readonly',
  'https://www.googleapis.com/auth/calendar.events.readonly',
  'https://www.googleapis.com/auth/calendar.freebusy',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.settings.readonly',
] as const;

export interface GoogleCalendarListEntry {
  id: string;
  summary: string;
  description?: string;
  timeZone?: string;
  primary?: boolean;
  accessRole?: string;
  backgroundColor?: string;
}

export interface GoogleCalendarEventDateTime {
  date?: string;
  dateTime?: string;
  timeZone?: string;
}

export interface GoogleCalendarEventAttendee {
  email: string;
  displayName?: string;
  responseStatus?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  status?: 'confirmed' | 'tentative' | 'cancelled';
  htmlLink?: string;
  start?: GoogleCalendarEventDateTime;
  end?: GoogleCalendarEventDateTime;
  attendees?: GoogleCalendarEventAttendee[];
  updated?: string;
}

export interface GoogleCalendarEventDraft {
  summary: string;
  description: string;
  location: string;
  dateKey: string;
  allDay: boolean;
  startTime: string; // HH:MM (24-hour)
  endTime: string; // HH:MM (24-hour)
  attendeeEmail: string;
  includeAttendee: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseSingleClockToken(token: string): string | null {
  const clean = token.trim().toUpperCase();
  const match12 = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/);
  if (match12) {
    let hour = Number(match12[1]);
    const minute = Number(match12[2] ?? '0');
    const meridiem = match12[3];
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    if (meridiem === 'AM') {
      hour = hour === 12 ? 0 : hour;
    } else {
      hour = hour === 12 ? 12 : hour + 12;
    }
    return `${pad2(hour)}:${pad2(minute)}`;
  }

  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hour = Number(match24[1]);
    const minute = Number(match24[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return `${pad2(hour)}:${pad2(minute)}`;
  }

  return null;
}

/**
 * Parses Rain City Scooter arrival window strings (e.g. "10:00 AM – 12:00 PM", "2:30 PM - 5:00 PM")
 * into 24-hour HH:MM start/end strings suitable for `<input type="time">` and Google Calendar events.
 */
export function parseTimeWindowTo24HourRange(preferredWindow?: string): {
  startTime: string;
  endTime: string;
} {
  const raw = (preferredWindow ?? '').trim();
  const parts = raw.split(/\s*(?:–|—|-|to)\s*/i).filter(Boolean);
  if (parts.length >= 2) {
    const start = parseSingleClockToken(parts[0]);
    const end = parseSingleClockToken(parts[1]);
    if (start && end && end > start) {
      return { startTime: start, endTime: end };
    }
  }
  return { startTime: '10:00', endTime: '12:00' };
}

/**
 * Adds one calendar day to a YYYY-MM-DD key (used for exclusive `end.date` on Google Calendar all-day events).
 */
export function addDaysToDateKey(dateKey: string, days: number): string {
  if (!isValidDateKey(dateKey)) return dateKey;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/**
 * Builds an RFC 3339 local wall-clock timestamp (without offset) paired with `timeZone: America/Los_Angeles`.
 * Google Calendar interprets local timestamps using the explicit IANA timeZone, avoiding DST bugs.
 */
export function buildLocalCalendarDateTime(dateKey: string, timeHHMM: string): string {
  const cleanDate = isValidDateKey(dateKey) ? dateKey : getTodayPacificDateKey();
  const validTime = /^\d{2}:\d{2}$/.test(timeHHMM) ? timeHHMM : '10:00';
  return `${cleanDate}T${validTime}:00`;
}

export function buildCalendarEventDraftFromBooking(
  booking: BookingRecord,
  fallbackDateKey?: string,
): GoogleCalendarEventDraft {
  const servicesSummary =
    booking.serviceTitles.length > 0 ? booking.serviceTitles.join(', ') : 'Mobile Scooter Repair';
  const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
  const { startTime, endTime } = parseTimeWindowTo24HourRange(booking.preferredWindow);

  const descriptionLines = [
    `Reference: ${booking.referenceId}`,
    `Rider: ${booking.riderName}`,
    `Scooter: ${booking.scooterModel}`,
    `Services: ${servicesSummary}`,
    `Estimated Labor: ${booking.estimatedLaborLabel}`,
    `Scheduled Window: ${scheduleLabel} · ${booking.preferredWindow}`,
    `Phone: ${booking.contactPhone}`,
    `Email: ${booking.contactEmail}`,
    `Booking Status: ${booking.status.toUpperCase()}`,
  ];

  if (booking.notes.trim()) {
    descriptionLines.push(`Rider Notes: ${booking.notes.trim()}`);
  }
  if (booking.adminNotes.trim()) {
    descriptionLines.push(`Mechanic Notes: ${booking.adminNotes.trim()}`);
  }

  const resolvedDateKey = isValidDateKey(booking.bookingDate ?? '')
    ? (booking.bookingDate as string)
    : fallbackDateKey && isValidDateKey(fallbackDateKey)
      ? fallbackDateKey
      : getTodayPacificDateKey();

  return {
    summary: `[${booking.referenceId}] ${booking.riderName} — ${booking.scooterModel}`.slice(0, 200),
    description: descriptionLines.join('\n').slice(0, 4000),
    location: booking.address.trim().slice(0, 300),
    dateKey: resolvedDateKey,
    allDay: false,
    startTime,
    endTime,
    attendeeEmail: booking.contactEmail.trim(),
    includeAttendee: false,
  };
}

export function extractEventDateKey(event: GoogleCalendarEvent): string {
  if (event.start?.date && isValidDateKey(event.start.date)) {
    return event.start.date;
  }
  if (event.start?.dateTime) {
    const dt = new Date(event.start.dateTime);
    if (!Number.isNaN(dt.getTime())) {
      const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: SEATTLE_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
      const formatted = formatter.format(dt);
      if (isValidDateKey(formatted)) return formatted;
    }
    const rawMatch = event.start.dateTime.match(/^(\d{4}-\d{2}-\d{2})/);
    if (rawMatch && isValidDateKey(rawMatch[1])) return rawMatch[1];
  }
  return '';
}

export function extractEventTimeHHMM(dtValue?: string): string {
  if (!dtValue) return '';
  const dt = new Date(dtValue);
  if (Number.isNaN(dt.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SEATTLE_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(dt);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '10';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
}

export function buildDraftFromGoogleCalendarEvent(
  event: GoogleCalendarEvent,
): GoogleCalendarEventDraft {
  const isAllDay = Boolean(event.start?.date && !event.start?.dateTime);
  const dateKey = extractEventDateKey(event) || getTodayPacificDateKey();
  const startTime = isAllDay ? '10:00' : extractEventTimeHHMM(event.start?.dateTime) || '10:00';
  const endTime = isAllDay ? '12:00' : extractEventTimeHHMM(event.end?.dateTime) || '12:00';
  const firstAttendee = event.attendees?.find((a) => Boolean(a.email))?.email ?? '';

  return {
    summary: event.summary ?? '',
    description: event.description ?? '',
    location: event.location ?? '',
    dateKey,
    allDay: isAllDay,
    startTime,
    endTime: endTime > startTime ? endTime : startTime,
    attendeeEmail: firstAttendee,
    includeAttendee: Boolean(firstAttendee),
  };
}

export function formatCalendarEventTimeRange(event: GoogleCalendarEvent): string {
  if (event.start?.date && !event.start?.dateTime) {
    return 'All day';
  }
  if (!event.start?.dateTime) return 'Scheduled';

  const startDt = new Date(event.start.dateTime);
  if (Number.isNaN(startDt.getTime())) return 'Scheduled';

  const timeFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: SEATTLE_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
  });
  const startStr = timeFmt.format(startDt);

  if (event.end?.dateTime) {
    const endDt = new Date(event.end.dateTime);
    if (!Number.isNaN(endDt.getTime())) {
      return `${startStr} – ${timeFmt.format(endDt)}`;
    }
  }
  return startStr;
}

export function getCalendarRangeIsoBounds(range: 'upcoming30' | 'upcoming90' | 'past30'): {
  timeMin: string;
  timeMax: string;
} {
  const now = new Date();
  const msPerDay = 24 * 60 * 60 * 1000;
  if (range === 'past30') {
    return {
      timeMin: new Date(now.getTime() - 30 * msPerDay).toISOString(),
      timeMax: new Date(now.getTime() + 1 * msPerDay).toISOString(),
    };
  }
  const daysAhead = range === 'upcoming90' ? 90 : 30;
  return {
    timeMin: new Date(now.getTime() - 1 * msPerDay).toISOString(),
    timeMax: new Date(now.getTime() + daysAhead * msPerDay).toISOString(),
  };
}

export function filterAndSortGoogleCalendarEvents(
  events: GoogleCalendarEvent[],
  searchQuery: string,
): GoogleCalendarEvent[] {
  const q = searchQuery.trim().toLowerCase();
  return events
    .filter((event) => {
      if (event.status === 'cancelled') return false;
      if (!q) return true;
      const dateKey = extractEventDateKey(event);
      const hay =
        `${event.summary ?? ''} ${event.location ?? ''} ${event.description ?? ''} ${dateKey}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      const aTime = a.start?.dateTime
        ? new Date(a.start.dateTime).getTime()
        : a.start?.date
          ? new Date(`${a.start.date}T00:00:00Z`).getTime()
          : 0;
      const bTime = b.start?.dateTime
        ? new Date(b.start.dateTime).getTime()
        : b.start?.date
          ? new Date(`${b.start.date}T00:00:00Z`).getTime()
          : 0;
      return aTime - bTime;
    });
}

export function isCalendarAuthErrorStatus(status: number): boolean {
  return status === 401 || status === 403;
}
