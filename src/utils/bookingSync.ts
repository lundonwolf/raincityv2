import type { BookingRecord, BookingStatus } from '../data/scooterData';
import { normalizeBookingStatusValue } from './bookingStatus';

export function normalizeBookingEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Returns deduplicated email query values so Firestore equality queries match
 * both normalized lowercase emails and legacy mixed-case contactEmail records.
 */
export function getCustomerEmailQueryVariants(rawEmail: string): string[] {
  const trimmed = rawEmail.trim();
  if (!trimmed) return [];
  const lower = trimmed.toLowerCase();
  if (lower === trimmed) {
    return [lower];
  }
  return [lower, trimmed];
}

export function shouldClearConfirmedBookingOnDelete(
  confirmedRefId: string | null | undefined,
  deletedIds: readonly string[],
): boolean {
  if (!confirmedRefId || deletedIds.length === 0) return false;
  const target = confirmedRefId.trim().toLowerCase();
  if (!target) return false;
  return deletedIds.some((id) => id.trim().toLowerCase() === target);
}

export function shouldClearConfirmedBookingFromLiveList(
  confirmed: { referenceId: string; contactEmail: string } | null | undefined,
  userEmail: string | null | undefined,
  liveBookings: readonly Pick<BookingRecord, 'id' | 'referenceId'>[],
  liveLoaded: boolean,
): boolean {
  if (!liveLoaded || !confirmed || !userEmail) return false;
  if (normalizeBookingEmail(confirmed.contactEmail) !== normalizeBookingEmail(userEmail)) {
    return false;
  }
  const target = confirmed.referenceId.trim().toLowerCase();
  const stillExists = liveBookings.some(
    (b) =>
      b.id.trim().toLowerCase() === target ||
      b.referenceId.trim().toLowerCase() === target,
  );
  return !stillExists;
}

export function reconcileSelectedBookingId(
  currentSelectedId: string | null,
  liveBookings: readonly Pick<BookingRecord, 'id'>[],
): string | null {
  if (liveBookings.length === 0) return null;
  if (currentSelectedId && liveBookings.some((b) => b.id === currentSelectedId)) {
    return currentSelectedId;
  }
  return liveBookings[0]?.id ?? null;
}

export function canCustomerCancelBooking(status: BookingStatus | string): boolean {
  const normalized = normalizeBookingStatusValue(status);
  return (
    normalized === 'pending' ||
    normalized === 'contacted' ||
    normalized === 'confirmed' ||
    normalized === 'needs_reschedule'
  );
}

export function canCustomerDeleteBooking(status: BookingStatus | string): boolean {
  const normalized = normalizeBookingStatusValue(status);
  return normalized === 'pending' || normalized === 'cancelled';
}

export function isConfirmedBookingDifferentAccount(
  confirmed: { contactEmail: string; customerUid?: string } | null | undefined,
  user: { uid: string; email?: string | null } | null | undefined,
): boolean {
  if (!confirmed || !user?.email) return false;
  if (confirmed.customerUid && confirmed.customerUid === user.uid) {
    return false;
  }
  return normalizeBookingEmail(confirmed.contactEmail) !== normalizeBookingEmail(user.email);
}
