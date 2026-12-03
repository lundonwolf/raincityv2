/**
 * Builds a valid RFC 3966 `tel:` URI from an admin-entered display phone number
 * without duplicating the `+1` country code when the display string already starts with `1` or `+`.
 */
export function formatPhoneHref(phoneDisplay: string): string {
  const trimmed = phoneDisplay.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) {
    return 'tel:';
  }
  if (trimmed.startsWith('+')) {
    return `tel:+${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('1')) {
    return `tel:+${digits}`;
  }
  if (digits.length === 10) {
    return `tel:+1${digits}`;
  }
  return `tel:+${digits}`;
}
