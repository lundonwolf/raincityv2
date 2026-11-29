import type { BookingStatus, BookingWorkflowStatus } from '../data/scooterData';

export const WORKFLOW_STATUS_STEPS: readonly BookingWorkflowStatus[] = [
  'pending',
  'confirmed',
  'ongoing',
  'completed',
] as const;

export const ALL_BOOKING_STATUSES: readonly BookingStatus[] = [
  'pending',
  'confirmed',
  'ongoing',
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
    dotColorClass: 'bg-[#E8452C]',
    textColorClass: 'text-[#E8452C]',
    calendarChipClass: 'bg-[#E8452C]/20 text-[#FCA5A5] border-[#E8452C]/40',
  },
  confirmed: {
    value: 'confirmed',
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    headline: 'Booking Confirmed',
    description: 'Appointment confirmed and scheduled on the mobile dispatch calendar.',
    analyticsColor: '#4A82E8',
    dotColorClass: 'bg-emerald-400',
    textColorClass: 'text-emerald-400',
    calendarChipClass: 'bg-emerald-500/18 text-emerald-300 border-emerald-500/35',
  },
  ongoing: {
    value: 'ongoing',
    label: 'Ongoing',
    shortLabel: 'Ongoing',
    headline: 'Repair Ongoing',
    description: 'Active repair in progress, awaiting parts, or scheduled for multi-visit follow-up.',
    analyticsColor: '#F59E0B',
    dotColorClass: 'bg-amber-400',
    textColorClass: 'text-amber-400',
    calendarChipClass: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
  },
  completed: {
    value: 'completed',
    label: 'Completed',
    shortLabel: 'Completed',
    headline: 'Repair Completed',
    description: 'Work finished, safety-checked, and closed under workmanship warranty.',
    analyticsColor: '#22C55E',
    dotColorClass: 'bg-emerald-500',
    textColorClass: 'text-[#A1A1AA]',
    calendarChipClass: 'bg-white/8 text-[#A1A1AA] border-white/10',
  },
  cancelled: {
    value: 'cancelled',
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    headline: 'Booking Cancelled',
    description: 'This booking request was cancelled.',
    analyticsColor: '#71717A',
    dotColorClass: 'bg-[#52525B]',
    textColorClass: 'text-[#71717A]',
    calendarChipClass: 'bg-white/5 text-[#71717A] border-white/10 line-through',
  },
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: BOOKING_STATUS_META.pending.label,
  confirmed: BOOKING_STATUS_META.confirmed.label,
  ongoing: BOOKING_STATUS_META.ongoing.label,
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

export function isActiveBookingStatus(status: BookingStatus): boolean {
  return status === 'pending' || status === 'confirmed' || status === 'ongoing';
}

export function getWorkflowStepIndex(status: BookingStatus): number {
  return WORKFLOW_STATUS_STEPS.indexOf(status as BookingWorkflowStatus);
}

export function getNextWorkflowStatus(status: BookingStatus): BookingWorkflowStatus | null {
  if (status === 'pending') return 'confirmed';
  if (status === 'confirmed') return 'ongoing';
  if (status === 'ongoing') return 'completed';
  return null;
}

/**
 * Admins can transition existing bookings freely between pending, confirmed, ongoing,
 * completed, and cancelled states, preventing no-op transitions to the current state.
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
