import type { BookingMessageRecord, BookingMessageType } from '../data/scooterData';

export const FIRESTORE_DOC_ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidFirestoreDocId(id: string): boolean {
  return typeof id === 'string' && FIRESTORE_DOC_ID_PATTERN.test(id);
}

export function canDeleteBookingMessage(
  viewerRole: 'customer' | 'admin',
  bookingId: string,
  messageId: string,
): boolean {
  return (
    viewerRole === 'admin' &&
    isValidFirestoreDocId(bookingId) &&
    isValidFirestoreDocId(messageId)
  );
}

export function getBookingMessageKindLabel(messageType: BookingMessageType): string {
  switch (messageType) {
    case 'status_update':
      return 'repair update';
    case 'confirmation_email':
      return 'confirmation log';
    case 'chat':
    default:
      return 'message';
  }
}

export function getBookingMessageDeleteAriaLabel(
  msg: Pick<BookingMessageRecord, 'messageType' | 'body'>,
  timeLabel: string,
): string {
  const kind = getBookingMessageKindLabel(msg.messageType);
  const compactBody = msg.body.replace(/\s+/g, ' ').trim();
  const snippet =
    compactBody.length > 48 ? `${compactBody.slice(0, 45).trimEnd()}...` : compactBody;
  const suffix = timeLabel.trim() ? ` (${timeLabel.trim()})` : '';
  return snippet ? `Delete ${kind} "${snippet}"${suffix}` : `Delete ${kind}${suffix}`;
}
