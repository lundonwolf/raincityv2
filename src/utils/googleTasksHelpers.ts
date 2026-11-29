import type { BookingRecord } from '../data/scooterData';
import { formatBookingDate, isValidDateKey } from './bookingDates';

export const GOOGLE_TASKS_SCOPES = [
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/tasks.readonly',
] as const;

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface GoogleTaskItem {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
  position?: string;
  deleted?: boolean;
  hidden?: boolean;
}

export type GoogleTaskFilter = 'open' | 'completed' | 'all';

export interface GoogleTaskDraft {
  title: string;
  notes: string;
  dueDateKey: string;
}

/**
 * Converts a YYYY-MM-DD local date key to RFC 3339 midnight UTC as required by Google Tasks API `due`.
 */
export function formatDateKeyToTasksDue(dateKey?: string): string | undefined {
  const clean = (dateKey ?? '').trim();
  if (!isValidDateKey(clean)) return undefined;
  return `${clean}T00:00:00.000Z`;
}

/**
 * Extracts YYYY-MM-DD from a Google Tasks RFC 3339 `due` timestamp for `<input type="date">` and labels.
 */
export function parseTasksDueToDateKey(due?: string): string {
  if (!due || typeof due !== 'string') return '';
  const match = due.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return match && isValidDateKey(match[1]) ? match[1] : '';
}

export function formatTasksDueDisplay(due?: string): string {
  const key = parseTasksDueToDateKey(due);
  if (!key) return '';
  const [yearStr, monthStr, dayStr] = key.split('-');
  const dt = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr), 12, 0, 0));
  if (Number.isNaN(dt.getTime())) return key;
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function buildTaskDraftFromBooking(booking: BookingRecord): GoogleTaskDraft {
  const servicesSummary =
    booking.serviceTitles.length > 0 ? booking.serviceTitles.join(', ') : 'Mobile Scooter Repair';
  const title = `[${booking.referenceId}] ${booking.riderName} — ${booking.scooterModel}`;
  const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);

  const noteLines = [
    `Services: ${servicesSummary}`,
    `Estimate: ${booking.estimatedLaborLabel}`,
    `Schedule: ${scheduleLabel} · ${booking.preferredWindow}`,
    `Address: ${booking.address}`,
    `Phone: ${booking.contactPhone}`,
    `Email: ${booking.contactEmail}`,
    `Status: ${booking.status.toUpperCase()}`,
  ];

  if (booking.notes.trim()) {
    noteLines.push(`Rider Notes: ${booking.notes.trim()}`);
  }
  if (booking.adminNotes.trim()) {
    noteLines.push(`Mechanic Notes: ${booking.adminNotes.trim()}`);
  }

  return {
    title: title.slice(0, 200),
    notes: noteLines.join('\n').slice(0, 4000),
    dueDateKey: isValidDateKey(booking.bookingDate ?? '') ? (booking.bookingDate ?? '') : '',
  };
}

export function filterAndSortGoogleTasks(
  tasks: GoogleTaskItem[],
  filter: GoogleTaskFilter,
  searchQuery: string,
): GoogleTaskItem[] {
  const q = searchQuery.trim().toLowerCase();

  return tasks
    .filter((task) => {
      if (task.deleted) return false;
      if (filter === 'open' && task.status !== 'needsAction') return false;
      if (filter === 'completed' && task.status !== 'completed') return false;
      if (!q) return true;
      const hay = `${task.title} ${task.notes ?? ''} ${parseTasksDueToDateKey(task.due)}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'needsAction' ? -1 : 1;
      }
      if (a.status === 'needsAction') {
        const aDue = parseTasksDueToDateKey(a.due);
        const bDue = parseTasksDueToDateKey(b.due);
        if (aDue && bDue && aDue !== bDue) return aDue.localeCompare(bDue);
        if (aDue && !bDue) return -1;
        if (!aDue && bDue) return 1;
        return (a.position ?? '').localeCompare(b.position ?? '');
      }
      const aDone = a.completed ? new Date(a.completed).getTime() : 0;
      const bDone = b.completed ? new Date(b.completed).getTime() : 0;
      return bDone - aDone;
    });
}

export function isTasksAuthErrorStatus(status: number): boolean {
  return status === 401 || status === 403;
}
