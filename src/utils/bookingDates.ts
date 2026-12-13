import {
  ALL_WEEKDAYS,
  OPERATING_DAYS,
  type BookingRecord,
  type OperatingDay,
} from '../data/scooterData.ts';

const PACIFIC_TZ = 'America/Los_Angeles';

export const DEFAULT_BOOKING_LEAD_DAYS = 3;
export const MAX_BOOKING_LEAD_DAYS = 14;

const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export interface UpcomingOperatingDate {
  dateKey: string;
  dayName: OperatingDay;
  shortLabel: string;
  longLabel: string;
}

export interface CalendarDayCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isOperatingDay: boolean;
  isBlackout: boolean;
  weekdayName: string;
  bookings: BookingRecord[];
}

export function getTodayPacificDateKey(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: PACIFIC_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to UTC
  }
  return now.toISOString().slice(0, 10);
}

export function isValidDateKey(value: string | undefined | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function shiftCalendarDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekdayNameFromDateKey(dateKey: string): string | null {
  if (!isValidDateKey(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return WEEKDAY_LONG[dt.getUTCDay()] ?? null;
}

export function normalizeOperatingDays(days?: readonly string[]): OperatingDay[] {
  if (!Array.isArray(days)) {
    return [...OPERATING_DAYS];
  }
  const set = new Set(days.map((d) => d.trim()));
  return ALL_WEEKDAYS.filter((day) => set.has(day));
}

export function normalizeBlackoutDates(dates?: readonly string[]): string[] {
  if (!Array.isArray(dates)) return [];
  const unique = new Set<string>();
  for (const raw of dates) {
    const trimmed = String(raw ?? '').trim();
    if (isValidDateKey(trimmed)) {
      unique.add(trimmed);
    }
  }
  return Array.from(unique).sort().slice(0, 90);
}

export function isBlackoutDate(
  dateKey: string,
  blackoutDates: readonly string[] = [],
): boolean {
  if (!isValidDateKey(dateKey) || blackoutDates.length === 0) return false;
  return blackoutDates.includes(dateKey);
}

export function getOperatingDayFromDateKey(
  dateKey: string,
  operatingDays: readonly string[] = OPERATING_DAYS,
): OperatingDay | null {
  const weekday = getWeekdayNameFromDateKey(dateKey);
  if (!weekday) return null;
  return operatingDays.includes(weekday) ? (weekday as OperatingDay) : null;
}

export function normalizeBookingLeadDays(
  value: unknown,
  fallback: number = DEFAULT_BOOKING_LEAD_DAYS,
): number {
  if (value === undefined || value === null || value === '') {
    return Math.max(0, Math.min(MAX_BOOKING_LEAD_DAYS, Math.round(fallback)));
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    return Math.max(0, Math.min(MAX_BOOKING_LEAD_DAYS, Math.round(fallback)));
  }
  return Math.max(0, Math.min(MAX_BOOKING_LEAD_DAYS, Math.round(parsed)));
}

export function getEarliestBookableDateKey(
  fromDate: Date = new Date(),
  leadDays: number = DEFAULT_BOOKING_LEAD_DAYS,
): string {
  const todayKey = getTodayPacificDateKey(fromDate);
  const safeLead = normalizeBookingLeadDays(leadDays, 0);
  return shiftCalendarDateKey(todayKey, safeLead);
}

export function isDateBookable(
  dateKey: string,
  operatingDays: readonly string[] = OPERATING_DAYS,
  blackoutDates: readonly string[] = [],
  options?: { minDateKey?: string },
): {
  ok: boolean;
  dayName: OperatingDay | null;
  reason?: 'invalid' | 'too_soon' | 'closed_day' | 'blackout';
} {
  if (!isValidDateKey(dateKey)) {
    return { ok: false, dayName: null, reason: 'invalid' };
  }
  if (
    options?.minDateKey &&
    isValidDateKey(options.minDateKey) &&
    dateKey < options.minDateKey
  ) {
    return { ok: false, dayName: null, reason: 'too_soon' };
  }
  if (isBlackoutDate(dateKey, blackoutDates)) {
    return { ok: false, dayName: null, reason: 'blackout' };
  }
  const dayName = getOperatingDayFromDateKey(dateKey, operatingDays);
  if (!dayName) {
    return { ok: false, dayName: null, reason: 'closed_day' };
  }
  return { ok: true, dayName };
}

export function expandDateRange(
  startKey: string,
  endKey: string,
  maxDays = 31,
): string[] {
  if (!isValidDateKey(startKey) || !isValidDateKey(endKey)) return [];
  if (endKey < startKey) return [];
  const results: string[] = [];
  let cursor = startKey;
  while (cursor <= endKey && results.length < maxDays) {
    results.push(cursor);
    cursor = shiftCalendarDateKey(cursor, 1);
  }
  return results;
}

const SHORT_BY_LONG_DAY: Record<OperatingDay, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

export function formatOperatingDaysSummary(
  operatingDays: readonly string[] = OPERATING_DAYS,
): string {
  const normalized = normalizeOperatingDays(operatingDays);
  if (normalized.length === 0) return 'No open days configured';
  if (normalized.length === 7) return 'Daily (Mon–Sun)';
  return normalized.map((d) => SHORT_BY_LONG_DAY[d]).join(', ');
}

export function getUpcomingOperatingDates(
  count = 8,
  fromDate: Date = new Date(),
  operatingDays: readonly string[] = OPERATING_DAYS,
  blackoutDates: readonly string[] = [],
  leadDays = 0,
): UpcomingOperatingDate[] {
  const activeDays = normalizeOperatingDays(operatingDays);
  if (activeDays.length === 0) return [];
  const blackoutSet = new Set(normalizeBlackoutDates(blackoutDates));
  const startKey = getEarliestBookableDateKey(fromDate, leadDays);
  const results: UpcomingOperatingDate[] = [];
  let cursor = startKey;
  let guard = 0;

  while (results.length < count && guard < 180) {
    const dayName = !blackoutSet.has(cursor)
      ? getOperatingDayFromDateKey(cursor, activeDays)
      : null;
    if (dayName) {
      const [y, m, d] = cursor.split('-').map(Number);
      const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      const shortDay = WEEKDAY_SHORT[dt.getUTCDay()];
      const monthName = MONTH_SHORT[m - 1];
      results.push({
        dateKey: cursor,
        dayName,
        shortLabel: `${shortDay}, ${monthName} ${d}`,
        longLabel: `${dayName}, ${MONTH_LONG[m - 1]} ${d}, ${y}`,
      });
    }
    cursor = shiftCalendarDateKey(cursor, 1);
    guard += 1;
  }

  return results;
}

export function formatBookingDate(
  bookingDate?: string,
  preferredDay?: OperatingDay,
): string {
  if (isValidDateKey(bookingDate)) {
    const [y, m, d] = bookingDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const shortDay = WEEKDAY_SHORT[dt.getUTCDay()];
    const monthName = MONTH_SHORT[m - 1];
    return `${shortDay}, ${monthName} ${d}, ${y}`;
  }
  return preferredDay ?? 'Unscheduled';
}

export function formatBookingDateShort(
  bookingDate?: string,
  preferredDay?: OperatingDay,
): string {
  if (isValidDateKey(bookingDate)) {
    const [y, m, d] = bookingDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const shortDay = WEEKDAY_SHORT[dt.getUTCDay()];
    const monthName = MONTH_SHORT[m - 1];
    return `${shortDay}, ${monthName} ${d}`;
  }
  return preferredDay ?? 'No date';
}

export interface BookingDateBadgeParts {
  hasExactDate: boolean;
  weekdayShort: string;
  monthShort: string;
  dayNumber: string;
  year: string;
  fullDateLabel: string;
  relativeTag: 'TODAY' | 'TOMORROW' | 'PAST DUE' | null;
}

export function getBookingDateBadgeParts(
  bookingDate: string | undefined,
  preferredDay: OperatingDay | undefined,
  todayKey: string,
  options?: { isClosed?: boolean },
): BookingDateBadgeParts {
  if (isValidDateKey(bookingDate)) {
    const [y, m, d] = bookingDate.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const weekdayShort = WEEKDAY_SHORT[dt.getUTCDay()].toUpperCase();
    const monthShort = MONTH_SHORT[m - 1].toUpperCase();
    const dayNumber = String(d);
    const year = String(y);
    const fullDateLabel = `${WEEKDAY_SHORT[dt.getUTCDay()]}, ${MONTH_SHORT[m - 1]} ${d}, ${y}`;

    let relativeTag: BookingDateBadgeParts['relativeTag'] = null;
    if (isValidDateKey(todayKey)) {
      const tomorrowKey = shiftCalendarDateKey(todayKey, 1);
      if (bookingDate === todayKey) {
        relativeTag = 'TODAY';
      } else if (bookingDate === tomorrowKey) {
        relativeTag = 'TOMORROW';
      } else if (bookingDate < todayKey && !options?.isClosed) {
        relativeTag = 'PAST DUE';
      }
    }

    return {
      hasExactDate: true,
      weekdayShort,
      monthShort,
      dayNumber,
      year,
      fullDateLabel,
      relativeTag,
    };
  }

  return {
    hasExactDate: false,
    weekdayShort: preferredDay ? preferredDay.slice(0, 3).toUpperCase() : 'TBD',
    monthShort: 'NO DATE',
    dayNumber: '—',
    year: '',
    fullDateLabel: preferredDay ? `${preferredDay} (No exact date)` : 'No exact date set',
    relativeTag: null,
  };
}

export function extractDateKeyFromRaw(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const isoPrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoPrefix && isValidDateKey(isoPrefix[1])) {
    return isoPrefix[1];
  }

  const slashMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const month = slashMatch[1].padStart(2, '0');
    const day = slashMatch[2].padStart(2, '0');
    const year = slashMatch[3];
    const key = `${year}-${month}-${day}`;
    if (isValidDateKey(key)) return key;
  }

  return undefined;
}

export function getMonthTitle(year: number, monthIndex: number): string {
  return `${MONTH_LONG[monthIndex] ?? 'Month'} ${year}`;
}

function getWindowSortRank(windowStr: string): number {
  if (windowStr.startsWith('10:')) return 1;
  if (windowStr.startsWith('12:')) return 2;
  if (windowStr.startsWith('2:')) return 3;
  return 4;
}

export function buildMonthCalendarGrid(
  year: number,
  monthIndex: number,
  todayKey: string,
  bookings: BookingRecord[],
  operatingDays: readonly string[] = OPERATING_DAYS,
  blackoutDates: readonly string[] = [],
): CalendarDayCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  const startWeekday = firstOfMonth.getUTCDay(); // 0 = Sun
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0, 12, 0, 0)).getUTCDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const firstKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
  const gridStartKey = shiftCalendarDateKey(firstKey, -startWeekday);
  const blackoutSet = new Set(normalizeBlackoutDates(blackoutDates));

  const bookingsByDate = new Map<string, BookingRecord[]>();
  for (const b of bookings) {
    if (!isValidDateKey(b.bookingDate)) continue;
    const list = bookingsByDate.get(b.bookingDate) ?? [];
    list.push(b);
    bookingsByDate.set(b.bookingDate, list);
  }
  for (const list of bookingsByDate.values()) {
    list.sort(
      (a, b) =>
        getWindowSortRank(a.preferredWindow) - getWindowSortRank(b.preferredWindow) ||
        a.riderName.localeCompare(b.riderName),
    );
  }

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dateKey = shiftCalendarDateKey(gridStartKey, i);
    const [y, m, d] = dateKey.split('-').map(Number);
    const weekdayName = getWeekdayNameFromDateKey(dateKey) ?? '';
    const isOperatingDay = operatingDays.includes(weekdayName);
    const isBlackout = blackoutSet.has(dateKey);
    cells.push({
      dateKey,
      dayNumber: d,
      inCurrentMonth: y === year && m - 1 === monthIndex,
      isToday: dateKey === todayKey,
      isOperatingDay,
      isBlackout,
      weekdayName,
      bookings: bookingsByDate.get(dateKey) ?? [],
    });
  }

  return cells;
}

export function getUpcomingDatedBookings(
  bookings: BookingRecord[],
  todayKey: string,
): BookingRecord[] {
  return bookings
    .filter(
      (b) =>
        isValidDateKey(b.bookingDate) &&
        b.bookingDate >= todayKey &&
        b.status !== 'completed' &&
        b.status !== 'cancelled',
    )
    .sort(
      (a, b) =>
        (a.bookingDate ?? '').localeCompare(b.bookingDate ?? '') ||
        getWindowSortRank(a.preferredWindow) - getWindowSortRank(b.preferredWindow),
    );
}

export function getOngoingBookings(bookings: BookingRecord[]): BookingRecord[] {
  return bookings
    .filter((b) => b.status === 'ongoing')
    .sort((a, b) =>
      (a.bookingDate ?? a.createdAtIso).localeCompare(b.bookingDate ?? b.createdAtIso),
    );
}

export function getBookingsMissingDate(bookings: BookingRecord[]): BookingRecord[] {
  return bookings.filter(
    (b) =>
      !isValidDateKey(b.bookingDate) &&
      b.status !== 'completed' &&
      b.status !== 'cancelled',
  );
}
