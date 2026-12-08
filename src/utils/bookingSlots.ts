import type { BookingRecord, BookingStatus, TimeWindow } from '../data/scooterData';
import { isValidDateKey } from './bookingDates';
import { isActiveBookingStatus, normalizeBookingStatusValue } from './bookingStatus';

/**
 * Public, PII-free slot reservation record stored in Firestore `/bookingSlots/{slotId}`.
 * Guarantees strictly at most ONE active booking per `(bookingDate, preferredWindow)`.
 */
export interface BookingSlotLock {
  slotId: string;
  bookingDate: string;
  preferredWindow: string;
  bookingId: string;
  createdAtIso?: string;
}

export interface DuplicateSlotConflict {
  slotId: string;
  bookingDate: string;
  preferredWindow: string;
  bookings: BookingRecord[];
}

export class BookingSlotConflictError extends Error {
  readonly code = 'booking-slot-conflict';
  readonly slotId: string;
  readonly bookingDate: string;
  readonly preferredWindow: string;

  constructor(bookingDate: string, preferredWindow: string, message?: string) {
    const slotId = buildBookingSlotId(bookingDate, preferredWindow);
    super(
      message ??
        `The ${preferredWindow} time slot on ${bookingDate} is already booked. Only one booking is allowed per time slot — please select another open time.`,
    );
    this.name = 'BookingSlotConflictError';
    this.slotId = slotId;
    this.bookingDate = bookingDate;
    this.preferredWindow = preferredWindow;
  }
}

export function isBookingSlotConflictError(err: unknown): err is BookingSlotConflictError {
  return (
    err instanceof BookingSlotConflictError ||
    (typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: unknown }).code === 'booking-slot-conflict')
  );
}

/**
 * Normalizes a time window string into a deterministic URL/Firestore-safe slug.
 * MUST stay character-for-character identical to `buildBookingSlotId` in `firestore.rules`:
 * `windowStr.trim().lower().replace('[^a-z0-9]+', '-')`
 */
export function normalizeSlotWindowSlug(preferredWindow: string): string {
  return preferredWindow.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/**
 * Builds the canonical Firestore document ID for a `(bookingDate, preferredWindow)` slot lock.
 * Example: `("2026-12-12", "10:00 AM – 12:00 PM")` -> `"2026-12-12__10-00-am-12-00-pm"`.
 */
export function buildBookingSlotId(bookingDate: string, preferredWindow: string): string {
  return `${bookingDate.trim()}__${normalizeSlotWindowSlug(preferredWindow)}`;
}

/**
 * Checks whether a canonical slot ID satisfies the strict Firestore Rules ID format.
 */
export function isValidBookingSlotId(slotId: string): boolean {
  return (
    slotId.length >= 13 &&
    slotId.length <= 128 &&
    /^\d{4}-\d{2}-\d{2}__[a-z0-9][a-z0-9-]*$/.test(slotId)
  );
}

/**
 * Returns true if the booking status + date combination requires holding a unique slot lock.
 */
export function bookingRequiresSlotLock(
  status: BookingStatus | string | undefined,
  bookingDate: string | undefined,
  preferredWindow: string | undefined,
): boolean {
  if (!isActiveBookingStatus(normalizeBookingStatusValue(status))) return false;
  if (!isValidDateKey(bookingDate)) return false;
  if (!preferredWindow || preferredWindow.trim().length < 4) return false;
  return isValidBookingSlotId(buildBookingSlotId(bookingDate, preferredWindow));
}

/**
 * Builds a lookup map of `slotId -> BookingSlotLock` from live Firestore lock documents.
 */
export function buildOccupiedSlotMap(locks: readonly BookingSlotLock[]): Map<string, BookingSlotLock> {
  const map = new Map<string, BookingSlotLock>();
  for (const lock of locks) {
    if (lock.slotId) {
      map.set(lock.slotId, lock);
    }
  }
  return map;
}

/**
 * Merges Firestore slot locks with any active bookings visible to an admin,
 * ensuring even legacy un-synced bookings are treated as occupied immediately.
 */
export function buildEffectiveOccupiedSlotMap(
  locks: readonly BookingSlotLock[],
  bookings: readonly BookingRecord[] = [],
): Map<string, string> {
  const occupied = new Map<string, string>();
  for (const lock of locks) {
    if (lock.slotId && lock.bookingId) {
      occupied.set(lock.slotId, lock.bookingId);
    }
  }
  for (const booking of bookings) {
    if (!bookingRequiresSlotLock(booking.status, booking.bookingDate, booking.preferredWindow)) {
      continue;
    }
    const slotId = buildBookingSlotId(booking.bookingDate!, booking.preferredWindow);
    if (!occupied.has(slotId)) {
      occupied.set(slotId, booking.id);
    }
  }
  return occupied;
}

/**
 * Returns true if `(bookingDate, preferredWindow)` is occupied by a booking
 * (optionally ignoring `excludeBookingId` when editing an existing booking).
 */
export function isSlotOccupied(
  bookingDate: string | undefined,
  preferredWindow: string | undefined,
  occupiedSlots: ReadonlyMap<string, string | BookingSlotLock>,
  excludeBookingId?: string,
): boolean {
  if (!isValidDateKey(bookingDate) || !preferredWindow || !preferredWindow.trim()) {
    return false;
  }
  const slotId = buildBookingSlotId(bookingDate, preferredWindow);
  const entry = occupiedSlots.get(slotId);
  if (!entry) return false;
  const holderBookingId = typeof entry === 'string' ? entry : entry.bookingId;
  if (excludeBookingId && holderBookingId === excludeBookingId) {
    return false;
  }
  return true;
}

/**
 * Returns the list of available (unbooked) time windows for a given date.
 */
export function getAvailableWindowsForDate(
  bookingDate: string | undefined,
  timeSlots: readonly TimeWindow[],
  occupiedSlots: ReadonlyMap<string, string | BookingSlotLock>,
  excludeBookingId?: string,
): TimeWindow[] {
  if (!isValidDateKey(bookingDate)) return [...timeSlots];
  return timeSlots.filter(
    (windowStr) => !isSlotOccupied(bookingDate, windowStr, occupiedSlots, excludeBookingId),
  );
}

/**
 * Returns true if every configured time window on `bookingDate` is already booked.
 */
export function isDateFullyBooked(
  bookingDate: string | undefined,
  timeSlots: readonly TimeWindow[],
  occupiedSlots: ReadonlyMap<string, string | BookingSlotLock>,
  excludeBookingId?: string,
): boolean {
  if (!isValidDateKey(bookingDate) || timeSlots.length === 0) return false;
  return (
    getAvailableWindowsForDate(bookingDate, timeSlots, occupiedSlots, excludeBookingId).length === 0
  );
}

/**
 * Returns the first available time window on `bookingDate`, or `''` if the date is fully booked.
 */
export function findFirstAvailableWindowForDate(
  bookingDate: string | undefined,
  timeSlots: readonly TimeWindow[],
  occupiedSlots: ReadonlyMap<string, string | BookingSlotLock>,
  excludeBookingId?: string,
): TimeWindow | '' {
  const open = getAvailableWindowsForDate(bookingDate, timeSlots, occupiedSlots, excludeBookingId);
  return open[0] ?? '';
}

/**
 * Detects any duplicate active bookings sharing the same `(bookingDate, preferredWindow)` slot
 * (for example, legacy bookings created before strict slot locks were enforced).
 */
export function findDuplicateBookingConflicts(
  bookings: readonly BookingRecord[],
): DuplicateSlotConflict[] {
  const groups = new Map<string, BookingRecord[]>();
  for (const booking of bookings) {
    if (!bookingRequiresSlotLock(booking.status, booking.bookingDate, booking.preferredWindow)) {
      continue;
    }
    const slotId = buildBookingSlotId(booking.bookingDate!, booking.preferredWindow);
    const list = groups.get(slotId) ?? [];
    list.push(booking);
    groups.set(slotId, list);
  }

  const conflicts: DuplicateSlotConflict[] = [];
  for (const [slotId, list] of groups.entries()) {
    if (list.length > 1) {
      const sorted = [...list].sort(
        (a, b) => new Date(a.createdAtIso).getTime() - new Date(b.createdAtIso).getTime(),
      );
      conflicts.push({
        slotId,
        bookingDate: sorted[0].bookingDate!,
        preferredWindow: sorted[0].preferredWindow,
        bookings: sorted,
      });
    }
  }

  return conflicts.sort((a, b) => a.bookingDate.localeCompare(b.bookingDate));
}

/**
 * Returns the canonical single lock owner per occupied slot from active bookings
 * (oldest booking wins first so legacy duplicates never compete for the same lock).
 */
export function getDesiredSlotLocksFromBookings(
  bookings: readonly BookingRecord[],
): BookingSlotLock[] {
  const bySlot = new Map<string, BookingRecord>();
  const sorted = [...bookings].sort(
    (a, b) => new Date(a.createdAtIso).getTime() - new Date(b.createdAtIso).getTime(),
  );

  for (const booking of sorted) {
    if (!bookingRequiresSlotLock(booking.status, booking.bookingDate, booking.preferredWindow)) {
      continue;
    }
    const slotId = buildBookingSlotId(booking.bookingDate!, booking.preferredWindow);
    if (!bySlot.has(slotId)) {
      bySlot.set(slotId, booking);
    }
  }

  return Array.from(bySlot.entries()).map(([slotId, booking]) => ({
    slotId,
    bookingDate: booking.bookingDate!,
    preferredWindow: booking.preferredWindow,
    bookingId: booking.id,
  }));
}
