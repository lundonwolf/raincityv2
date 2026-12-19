import type { BookingStatus, BookingWorkflowStatus } from '../data/scooterData';

export const WORKFLOW_STATUS_STEPS: readonly BookingWorkflowStatus[] = [
  'pending',
  'contacted',
  'confirmed',
  'ongoing',
  'completed',
] as const;

export const ALL_BOOKING_STATUSES: readonly BookingStatus[] = [
  'pending',
  'contacted',
  'confirmed',
  'ongoing',
  'needs_reschedule',
  'completed',
  'cancelled',
] as const;

export const CLOSED_BOOKING_STATUSES: readonly BookingStatus[] = [
  'completed',
  'cancelled',
] as const;

export interface BookingStatusMeta {
  value: BookingStatus;
  label: string;
  shortLabel: string;
  headline: string;
  description: string;
  analyticsColor: string;
  dotColorClass: string;
  textColorClass: string;
  calendarChipClass: string;
}

export const BOOKING_STATUS_META: Record<BookingStatus, BookingStatusMeta> = {
  pending: {
    value: 'pending',
    label: 'Pending',
    shortLabel: 'Pending',
    headline: 'Booking Request Pending',
    description: 'Request received — awaiting mechanic confirmation of parts and arrival window.',
    analyticsColor: '#E8452C',
    dotColorClass: 'bg-[#D93829] dark:bg-[#E8452C]',
    textColorClass: 'text-[#B92B1D] dark:text-[#FF7A68]',
    calendarChipClass:
      'bg-[#E8452C]/15 text-[#991B1B] dark:text-[#FCA5A5] border-[#E8452C]/40',
  },
  contacted: {
    value: 'contacted',
    label: 'Contacted',
    shortLabel: 'Contacted',
    headline: 'Rider Contacted',
    description:
      'Mechanic has reached out to confirm scooter details, parts availability, or arrival timing.',
    analyticsColor: '#38BDF8',
    dotColorClass: 'bg-sky-600 dark:bg-sky-400',
    textColorClass: 'text-sky-800 dark:text-sky-400',
    calendarChipClass:
      'bg-sky-500/15 text-sky-900 dark:text-sky-300 border-sky-500/35',
  },
  confirmed: {
    value: 'confirmed',
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    headline: 'Booking Confirmed',
    description: 'Appointment confirmed and scheduled on the mobile dispatch calendar.',
    analyticsColor: '#4A82E8',
    dotColorClass: 'bg-emerald-600 dark:bg-emerald-400',
    textColorClass: 'text-emerald-800 dark:text-emerald-400',
    calendarChipClass:
      'bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-emerald-500/35',
  },
  ongoing: {
    value: 'ongoing',
    label: 'Ongoing',
    shortLabel: 'Ongoing',
    headline: 'Repair Ongoing',
    description: 'Active repair in progress, awaiting parts, or scheduled for multi-visit follow-up.',
    analyticsColor: '#F59E0B',
    dotColorClass: 'bg-amber-600 dark:bg-amber-400',
    textColorClass: 'text-amber-800 dark:text-amber-400',
    calendarChipClass:
      'bg-amber-500/18 text-amber-900 dark:text-amber-200 border-amber-500/40',
  },
  needs_reschedule: {
    value: 'needs_reschedule',
    label: 'Needs Reschedule',
    shortLabel: 'Reschedule',
    headline: 'Appointment Needs Reschedule',
    description:
      'Missed appointment — apology sent asking if you would like to pick a new time or cancel.',
    analyticsColor: '#F43F5E',
    dotColorClass: 'bg-rose-600 dark:bg-rose-400',
    textColorClass: 'text-rose-800 dark:text-rose-400',
    calendarChipClass:
      'bg-rose-500/15 text-rose-900 dark:text-rose-300 border-rose-500/40',
  },
  completed: {
    value: 'completed',
    label: 'Completed',
    shortLabel: 'Completed',
    headline: 'Repair Completed',
    description: 'Work finished, safety-checked, and closed under workmanship warranty.',
    analyticsColor: '#22C55E',
    dotColorClass: 'bg-emerald-600 dark:bg-emerald-500',
    textColorClass: 'text-ink-secondary',
    calendarChipClass: 'bg-surface-inset text-ink-secondary border-line',
  },
  cancelled: {
    value: 'cancelled',
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    headline: 'Booking Cancelled',
    description: 'This booking request was cancelled.',
    analyticsColor: '#71717A',
    dotColorClass: 'bg-slate-500 dark:bg-[#52525B]',
    textColorClass: 'text-ink-muted',
    calendarChipClass: 'bg-surface-inset/70 text-ink-muted border-line line-through',
  },
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: BOOKING_STATUS_META.pending.label,
  contacted: BOOKING_STATUS_META.contacted.label,
  confirmed: BOOKING_STATUS_META.confirmed.label,
  ongoing: BOOKING_STATUS_META.ongoing.label,
  needs_reschedule: BOOKING_STATUS_META.needs_reschedule.label,
  completed: BOOKING_STATUS_META.completed.label,
  cancelled: BOOKING_STATUS_META.cancelled.label,
};

/**
 * Normalizes any persisted or legacy booking status string into a canonical BookingStatus.
 * Legacy `'new'` records map cleanly to `'pending'`, and legacy `'in_progress'` records map to `'ongoing'`.
 */
export function normalizeBookingStatusValue(raw: unknown): BookingStatus {
  if (typeof raw !== 'string') return 'pending';
  const norm = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');

  if (norm === 'pending' || norm === 'new' || norm === 'requested' || norm === 'open') {
    return 'pending';
  }
  if (
    norm === 'contacted' ||
    norm === 'reached_out' ||
    norm === 'messaged' ||
    norm === 'awaiting_reply' ||
    norm === 'awaiting_customer'
  ) {
    return 'contacted';
  }
  if (
    norm === 'confirmed' ||
    norm === 'scheduled' ||
    norm === 'booked' ||
    norm === 'approved' ||
    norm === 'accepted'
  ) {
    return 'confirmed';
  }
  if (
    norm === 'ongoing' ||
    norm === 'on_going' ||
    norm === 'in_progress' ||
    norm === 'inprogress' ||
    norm === 'working' ||
    norm === 'active' ||
    norm === 'started' ||
    norm === 'repairing' ||
    norm === 'awaiting_parts' ||
    norm === 'waiting_parts' ||
    norm === 'parts_ordered' ||
    norm === 'multi_day' ||
    norm === 'follow_up'
  ) {
    return 'ongoing';
  }
  if (
    norm === 'needs_reschedule' ||
    norm === 'need_reschedule' ||
    norm === 'reschedule' ||
    norm === 'reschedule_needed' ||
    norm === 'missed' ||
    norm === 'missed_appointment'
  ) {
    return 'needs_reschedule';
  }
  if (
    norm === 'completed' ||
    norm === 'complete' ||
    norm === 'done' ||
    norm === 'finished' ||
    norm === 'paid' ||
    norm === 'closed'
  ) {
    return 'completed';
  }
  if (
    norm === 'cancelled' ||
    norm === 'canceled' ||
    norm === 'void' ||
    norm === 'declined' ||
    norm === 'no_show'
  ) {
    return 'cancelled';
  }
  return 'pending';
}

export function isValidBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === 'string' && (ALL_BOOKING_STATUSES as readonly string[]).includes(value);
}

/**
 * Active statuses hold an exclusive single-booking-per-timeslot lock.
 * `needs_reschedule`, `completed`, and `cancelled` release the old timeslot lock.
 */
export function isActiveBookingStatus(status: BookingStatus): boolean {
  return (
    status === 'pending' ||
    status === 'contacted' ||
    status === 'confirmed' ||
    status === 'ongoing'
  );
}

/**
 * Closed statuses (`completed` and `cancelled`) are tucked into the collapsible
 * archive section in the Admin Bookings list so they never crowd active dispatch items.
 */
export function isClosedBookingStatus(status: BookingStatus): boolean {
  return status === 'completed' || status === 'cancelled';
}

export interface PartitionedAdminBookings<T extends { status: BookingStatus }> {
  activeBookings: T[];
  closedBookings: T[];
  completedCount: number;
  cancelledCount: number;
  /** True when the user explicitly filtered to completed or cancelled (or searched only closed matches). */
  shouldAutoExpandArchive: boolean;
}

export function partitionBookingsForAdminList<T extends { status: BookingStatus }>(
  bookings: readonly T[],
  statusFilter: BookingStatus | 'all',
  searchQuery = '',
): PartitionedAdminBookings<T> {
  const activeBookings: T[] = [];
  const closedBookings: T[] = [];
  let completedCount = 0;
  let cancelledCount = 0;

  for (const booking of bookings) {
    if (isClosedBookingStatus(booking.status)) {
      closedBookings.push(booking);
      if (booking.status === 'completed') {
        completedCount += 1;
      } else {
        cancelledCount += 1;
      }
    } else {
      activeBookings.push(booking);
    }
  }

  const hasSearch = searchQuery.trim().length > 0;
  const shouldAutoExpandArchive =
    statusFilter === 'completed' ||
    statusFilter === 'cancelled' ||
    (hasSearch && activeBookings.length === 0 && closedBookings.length > 0);

  return {
    activeBookings,
    closedBookings,
    completedCount,
    cancelledCount,
    shouldAutoExpandArchive,
  };
}

export function getWorkflowStepIndex(status: BookingStatus): number {
  return WORKFLOW_STATUS_STEPS.indexOf(status as BookingWorkflowStatus);
}

export function getNextWorkflowStatus(status: BookingStatus): BookingWorkflowStatus | null {
  if (status === 'pending') return 'contacted';
  if (status === 'contacted') return 'confirmed';
  if (status === 'confirmed') return 'ongoing';
  if (status === 'ongoing') return 'completed';
  return null;
}

/**
 * Admins can transition existing bookings freely between all canonical states,
 * preventing no-op transitions to the current state.
 */
export function canTransitionBookingStatus(
  fromStatus: BookingStatus,
  toStatus: BookingStatus,
): boolean {
  return isValidBookingStatus(fromStatus) && isValidBookingStatus(toStatus) && fromStatus !== toStatus;
}

export function getBookingTransitionTargets(
  currentStatus: BookingStatus,
): readonly BookingWorkflowStatus[] {
  return WORKFLOW_STATUS_STEPS.filter((status) => status !== currentStatus);
}

export function toggleExpandedBookingId(
  expandedIds: readonly string[],
  bookingId: string,
): string[] {
  return expandedIds.includes(bookingId)
    ? expandedIds.filter((id) => id !== bookingId)
    : [...expandedIds, bookingId];
}

export function isBookingCardExpanded(
  bookingId: string,
  expandedIds: readonly string[],
  forceExpandedIds: readonly (string | null | undefined)[] = [],
): boolean {
  return expandedIds.includes(bookingId) || forceExpandedIds.includes(bookingId);
}

export function toggleExpandAllBookings(
  expandedIds: readonly string[],
  visibleIds: readonly string[],
): string[] {
  if (visibleIds.length === 0) return [...expandedIds];
  const allExpanded = visibleIds.every((id) => expandedIds.includes(id));
  if (allExpanded) {
    const visibleSet = new Set(visibleIds);
    return expandedIds.filter((id) => !visibleSet.has(id));
  }
  return Array.from(new Set([...expandedIds, ...visibleIds]));
}

export type BookingsSubTab = 'active' | 'archive';

export type ActiveBookingBlockKey = 'upcoming' | 'ongoing' | 'needs_reschedule';
export type ArchiveBookingBlockKey = 'completed' | 'cancelled';
export type BookingBlockKey = ActiveBookingBlockKey | ArchiveBookingBlockKey;

export const ACTIVE_BOOKING_BLOCK_KEYS: readonly ActiveBookingBlockKey[] = [
  'upcoming',
  'ongoing',
  'needs_reschedule',
] as const;

export const ARCHIVE_BOOKING_BLOCK_KEYS: readonly ArchiveBookingBlockKey[] = [
  'completed',
  'cancelled',
] as const;

export const ACTIVE_TAB_STATUS_FILTERS: readonly BookingStatus[] = [
  'pending',
  'contacted',
  'confirmed',
  'ongoing',
  'needs_reschedule',
] as const;

export const ARCHIVE_TAB_STATUS_FILTERS: readonly BookingStatus[] = [
  'completed',
  'cancelled',
] as const;

export function getBookingSubTabForStatus(status: BookingStatus): BookingsSubTab {
  return isClosedBookingStatus(status) ? 'archive' : 'active';
}

export function getBookingBlockKeyForStatus(status: BookingStatus): BookingBlockKey {
  if (status === 'ongoing') return 'ongoing';
  if (status === 'needs_reschedule') return 'needs_reschedule';
  if (status === 'completed') return 'completed';
  if (status === 'cancelled') return 'cancelled';
  return 'upcoming';
}

export function getStatusFiltersForSubTab(subTab: BookingsSubTab): readonly BookingStatus[] {
  return subTab === 'archive' ? ARCHIVE_TAB_STATUS_FILTERS : ACTIVE_TAB_STATUS_FILTERS;
}

export function reconcileStatusFilterForSubTab(
  currentFilter: BookingStatus | 'all',
  nextSubTab: BookingsSubTab,
): BookingStatus | 'all' {
  if (currentFilter === 'all') return 'all';
  const allowed = getStatusFiltersForSubTab(nextSubTab);
  return allowed.includes(currentFilter) ? currentFilter : 'all';
}

export interface GroupedAdminBookings<T extends { status: BookingStatus }> {
  upcoming: T[];
  ongoing: T[];
  needsReschedule: T[];
  completed: T[];
  cancelled: T[];
  activeTotal: number;
  archiveTotal: number;
  upcomingBreakdown: {
    pending: number;
    contacted: number;
    confirmed: number;
  };
}

export function sortBookingsByScheduleDate<
  T extends { bookingDate?: string; createdAtIso?: string },
>(bookings: readonly T[], direction: 'asc' | 'desc'): T[] {
  return [...bookings].sort((a, b) => {
    const aDate = (a.bookingDate ?? '').trim();
    const bDate = (b.bookingDate ?? '').trim();

    if (aDate && bDate && aDate !== bDate) {
      return direction === 'asc' ? aDate.localeCompare(bDate) : bDate.localeCompare(aDate);
    }
    if (aDate && !bDate) return -1;
    if (!aDate && bDate) return 1;

    const aCreated = a.createdAtIso ?? '';
    const bCreated = b.createdAtIso ?? '';
    return bCreated.localeCompare(aCreated);
  });
}

export function groupBookingsIntoDispatchBlocks<
  T extends { status: BookingStatus; bookingDate?: string; createdAtIso?: string },
>(bookings: readonly T[]): GroupedAdminBookings<T> {
  const upcomingRaw: T[] = [];
  const ongoingRaw: T[] = [];
  const needsRescheduleRaw: T[] = [];
  const completedRaw: T[] = [];
  const cancelledRaw: T[] = [];

  const upcomingBreakdown = {
    pending: 0,
    contacted: 0,
    confirmed: 0,
  };

  for (const booking of bookings) {
    const block = getBookingBlockKeyForStatus(booking.status);
    if (block === 'upcoming') {
      upcomingRaw.push(booking);
      if (booking.status === 'pending') upcomingBreakdown.pending += 1;
      else if (booking.status === 'contacted') upcomingBreakdown.contacted += 1;
      else if (booking.status === 'confirmed') upcomingBreakdown.confirmed += 1;
    } else if (block === 'ongoing') {
      ongoingRaw.push(booking);
    } else if (block === 'needs_reschedule') {
      needsRescheduleRaw.push(booking);
    } else if (block === 'completed') {
      completedRaw.push(booking);
    } else {
      cancelledRaw.push(booking);
    }
  }

  const upcoming = sortBookingsByScheduleDate(upcomingRaw, 'asc');
  const ongoing = sortBookingsByScheduleDate(ongoingRaw, 'asc');
  const needsReschedule = sortBookingsByScheduleDate(needsRescheduleRaw, 'desc');
  const completed = sortBookingsByScheduleDate(completedRaw, 'desc');
  const cancelled = sortBookingsByScheduleDate(cancelledRaw, 'desc');

  return {
    upcoming,
    ongoing,
    needsReschedule,
    completed,
    cancelled,
    activeTotal: upcoming.length + ongoing.length + needsReschedule.length,
    archiveTotal: completed.length + cancelled.length,
    upcomingBreakdown,
  };
}

export function toggleCollapsedBlockKey(
  collapsedKeys: readonly BookingBlockKey[],
  key: BookingBlockKey,
): BookingBlockKey[] {
  return collapsedKeys.includes(key)
    ? collapsedKeys.filter((k) => k !== key)
    : [...collapsedKeys, key];
}

export function isBookingBlockExpanded(
  key: BookingBlockKey,
  collapsedKeys: readonly BookingBlockKey[],
  forceExpandedKeys: readonly (BookingBlockKey | null | undefined)[] = [],
): boolean {
  if (forceExpandedKeys.includes(key)) return true;
  return !collapsedKeys.includes(key);
}

export function toggleCollapseAllBlocks(
  collapsedKeys: readonly BookingBlockKey[],
  visibleKeys: readonly BookingBlockKey[],
): BookingBlockKey[] {
  if (visibleKeys.length === 0) return [...collapsedKeys];
  const allCollapsed = visibleKeys.every((k) => collapsedKeys.includes(k));
  if (allCollapsed) {
    const visibleSet = new Set(visibleKeys);
    return collapsedKeys.filter((k) => !visibleSet.has(k));
  }
  return Array.from(new Set([...collapsedKeys, ...visibleKeys]));
}
