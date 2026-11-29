import {
  SEATTLE_TIMEZONE,
  addDaysToDateKey,
  buildLocalCalendarDateTime,
  isCalendarAuthErrorStatus,
  type GoogleCalendarEvent,
  type GoogleCalendarEventDraft,
  type GoogleCalendarListEntry,
} from '../utils/googleCalendarHelpers';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

export class GoogleCalendarApiError extends Error {
  status: number;
  isAuthError: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'GoogleCalendarApiError';
    this.status = status;
    this.isAuthError = isCalendarAuthErrorStatus(status);
  }
}

async function calendarRequest<T>(
  accessToken: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${CALENDAR_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const apiMsg =
      parsed &&
      typeof parsed === 'object' &&
      'error' in parsed &&
      parsed.error &&
      typeof (parsed.error as { message?: unknown }).message === 'string'
        ? (parsed.error as { message: string }).message
        : `Google Calendar request failed (HTTP ${response.status}).`;
    throw new GoogleCalendarApiError(apiMsg, response.status);
  }

  return parsed as T;
}

export async function listGoogleCalendars(
  accessToken: string,
): Promise<GoogleCalendarListEntry[]> {
  const data = await calendarRequest<{ items?: GoogleCalendarListEntry[] }>(
    accessToken,
    '/users/me/calendarList?maxResults=50',
  );
  const items = Array.isArray(data?.items) ? data.items : [];
  return [...items].sort((a, b) => {
    if (a.primary && !b.primary) return -1;
    if (!a.primary && b.primary) return 1;
    return (a.summary ?? '').localeCompare(b.summary ?? '');
  });
}

export async function createGoogleCalendar(
  accessToken: string,
  input: { summary: string; description?: string; timeZone?: string },
): Promise<GoogleCalendarListEntry> {
  const cleanSummary = input.summary.trim().slice(0, 120);
  if (!cleanSummary) {
    throw new Error('Calendar name is required.');
  }
  const payload: Record<string, string> = {
    summary: cleanSummary,
    timeZone: input.timeZone ?? SEATTLE_TIMEZONE,
  };
  const cleanDescription = (input.description ?? '').trim().slice(0, 500);
  if (cleanDescription) {
    payload.description = cleanDescription;
  }
  return calendarRequest<GoogleCalendarListEntry>(accessToken, '/calendars', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listGoogleCalendarEvents(
  accessToken: string,
  calendarId: string,
  options: { timeMin: string; timeMax: string; maxResults?: number },
): Promise<GoogleCalendarEvent[]> {
  const encodedId = encodeURIComponent(calendarId);
  const params = new URLSearchParams({
    singleEvents: 'true',
    orderBy: 'startTime',
    timeMin: options.timeMin,
    timeMax: options.timeMax,
    maxResults: String(options.maxResults ?? 100),
  });
  const data = await calendarRequest<{ items?: GoogleCalendarEvent[] }>(
    accessToken,
    `/calendars/${encodedId}/events?${params.toString()}`,
  );
  return Array.isArray(data?.items) ? data.items : [];
}

function buildEventRequestBody(draft: GoogleCalendarEventDraft): Record<string, unknown> {
  const cleanSummary = draft.summary.trim().slice(0, 200);
  if (!cleanSummary) {
    throw new Error('Event title is required.');
  }

  const start = draft.allDay
    ? { date: draft.dateKey }
    : {
        dateTime: buildLocalCalendarDateTime(draft.dateKey, draft.startTime),
        timeZone: SEATTLE_TIMEZONE,
      };

  const end = draft.allDay
    ? { date: addDaysToDateKey(draft.dateKey, 1) }
    : {
        dateTime: buildLocalCalendarDateTime(
          draft.dateKey,
          draft.endTime > draft.startTime ? draft.endTime : draft.startTime,
        ),
        timeZone: SEATTLE_TIMEZONE,
      };

  const body: Record<string, unknown> = {
    summary: cleanSummary,
    description: draft.description.trim().slice(0, 4000),
    location: draft.location.trim().slice(0, 300),
    start,
    end,
  };

  if (draft.includeAttendee && draft.attendeeEmail.trim().includes('@')) {
    body.attendees = [{ email: draft.attendeeEmail.trim() }];
  }

  return body;
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  draft: GoogleCalendarEventDraft,
): Promise<GoogleCalendarEvent> {
  const encodedId = encodeURIComponent(calendarId);
  const body = buildEventRequestBody(draft);
  return calendarRequest<GoogleCalendarEvent>(accessToken, `/calendars/${encodedId}/events`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
  draft: GoogleCalendarEventDraft,
): Promise<GoogleCalendarEvent> {
  const encodedCal = encodeURIComponent(calendarId);
  const encodedEvent = encodeURIComponent(eventId);
  const body = buildEventRequestBody(draft);
  return calendarRequest<GoogleCalendarEvent>(
    accessToken,
    `/calendars/${encodedCal}/events/${encodedEvent}`,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    },
  );
}

export async function deleteGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  eventId: string,
): Promise<void> {
  const encodedCal = encodeURIComponent(calendarId);
  const encodedEvent = encodeURIComponent(eventId);
  await calendarRequest<void>(accessToken, `/calendars/${encodedCal}/events/${encodedEvent}`, {
    method: 'DELETE',
  });
}
