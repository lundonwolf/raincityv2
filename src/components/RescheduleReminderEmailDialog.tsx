import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
  X,
} from 'lucide-react';
import type { BookingRecord, SiteSettings } from '../data/scooterData';
import {
  connectGoogleGmail,
  subscribeGoogleGmailToken,
} from '../lib/googleTasksAuth';
import {
  buildRescheduleReminderBundle,
  resolveAdminCopyEmail,
} from '../utils/bookingConfirmation';
import { formatBookingDate } from '../utils/bookingDates';
import { mapFirebaseAuthError } from '../utils/customerAuth';
import { isValidGmailAddress } from '../utils/gmailHelpers';
import { GoogleSignInButton } from './GoogleSignInButton';

interface RescheduleReminderEmailDialogProps {
  booking: BookingRecord;
  settings: SiteSettings;
  adminEmail: string;
  initialCustomNote?: string;
  busy: boolean;
  onCancel: () => void;
  onSendRescheduleReminder: (options: {
    ownerCopyEmail?: string;
    customNote: string;
  }) => Promise<void>;
  onMarkNeedsRescheduleWithoutEmail: (options: { customNote: string }) => Promise<void>;
}

export function RescheduleReminderEmailDialog({
  booking,
  settings,
  adminEmail,
  initialCustomNote = '',
  busy,
  onCancel,
  onSendRescheduleReminder,
  onMarkNeedsRescheduleWithoutEmail,
}: RescheduleReminderEmailDialogProps) {
  const defaultOwnerEmail = useMemo(
    () => resolveAdminCopyEmail(adminEmail, settings.email),
    [adminEmail, settings.email],
  );
  const [sendOwnerCopy, setSendOwnerCopy] = useState(Boolean(defaultOwnerEmail));
  const [ownerCopyEmail, setOwnerCopyEmail] = useState(defaultOwnerEmail);
  const [customNote, setCustomNote] = useState(initialCustomNote);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [submitting, setSubmitting] = useState<'send' | 'skip' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    return subscribeGoogleGmailToken((token) => {
      setGmailToken(token);
    });
  }, []);

  useEffect(() => {
    setOwnerCopyEmail(defaultOwnerEmail);
  }, [defaultOwnerEmail]);

  const reminderBundle = useMemo(
    () => buildRescheduleReminderBundle(booking, settings, customNote),
    [booking, settings, customNote],
  );

  const isGmailConnected = Boolean(gmailToken);
  const cleanOwnerEmail = ownerCopyEmail.trim();
  const isOwnerEmailValid =
    !sendOwnerCopy || (Boolean(cleanOwnerEmail) && isValidGmailAddress(cleanOwnerEmail));
  const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
  const isWorking = busy || connectingGmail || submitting !== null;

  const handleConnectGmail = async () => {
    setConnectingGmail(true);
    setError('');
    try {
      const result = await connectGoogleGmail(adminEmail || undefined);
      if (!result.accessToken) {
        setError(
          'Google did not grant Gmail send permission. Please approve the Gmail permission prompt and try again.',
        );
      }
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleSendReminder = async () => {
    if (sendOwnerCopy && (!cleanOwnerEmail || !isValidGmailAddress(cleanOwnerEmail))) {
      setError('Enter a valid shop/admin email address for your copy, or uncheck the copy option.');
      return;
    }
    setSubmitting('send');
    setError('');
    try {
      await onSendRescheduleReminder({
        ownerCopyEmail: sendOwnerCopy ? cleanOwnerEmail : undefined,
        customNote,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to send missed-appointment reschedule reminder via Gmail.',
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleSkipEmail = async () => {
    setSubmitting('skip');
    setError('');
    try {
      await onMarkNeedsRescheduleWithoutEmail({ customNote });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update booking status.',
      );
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reschedule-reminder-title"
        data-testid="reschedule-reminder-email-dialog"
        className="w-full max-w-2xl rounded-[22px] bg-[#F4F4F0] text-[#121214] border-2 border-[#E11D48] p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3.5">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-[#BE123C] uppercase tracking-wider inline-flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
              Needs Reschedule · Apology &amp; Reminder Email · {booking.referenceId}
            </div>
            <h2 id="reschedule-reminder-title" className="text-lg sm:text-xl font-semibold">
              Send Missed-Appointment Reminder to {booking.riderName}?
            </h2>
            <p className="text-xs text-[#52525B]">
              Missed window: {scheduleLabel} · {booking.preferredWindow} · {booking.scooterModel}
            </p>
          </div>
          <button
            type="button"
            disabled={isWorking}
            onClick={onCancel}
            aria-label="Cancel status change"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[10px] border border-black/15 text-[#52525B] hover:text-[#121214] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Recipient & Email Preview */}
        <div className="rounded-[14px] bg-white border border-black/12 p-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-[#121214]">
              <Mail className="w-4 h-4 text-[#BE123C] shrink-0" aria-hidden="true" />
              <span>
                Customer Reminder To: <span className="font-mono">{booking.contactEmail}</span>
              </span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
              Releases old slot lock
            </span>
          </div>

          <div className="text-[11px] font-mono text-[#52525B] border-y border-black/8 py-2">
            <strong className="text-[#121214]">Subject:</strong> {reminderBundle.subject}
          </div>

          <pre className="text-xs text-[#27272A] whitespace-pre-wrap font-sans leading-relaxed max-h-48 overflow-y-auto bg-[#FAFAF8] rounded-[10px] p-3 border border-black/8">
            {reminderBundle.emailBody}
          </pre>

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-2.5 border-t border-black/8">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#121214] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={sendOwnerCopy}
                disabled={isWorking}
                onChange={(e) => {
                  setSendOwnerCopy(e.target.checked);
                  setError('');
                }}
                className="w-4 h-4 accent-[#BE123C] cursor-pointer"
              />
              Also email a shop copy to:
            </label>
            <input
              type="email"
              aria-label="Shop copy email address"
              value={ownerCopyEmail}
              disabled={isWorking || !sendOwnerCopy}
              onChange={(e) => {
                setOwnerCopyEmail(e.target.value);
                setError('');
              }}
              placeholder="iglenn@raincityscooter.com"
              className={`flex-1 min-h-[34px] px-2.5 rounded-[8px] bg-white border text-xs font-semibold text-[#121214] disabled:opacity-50 ${
                isOwnerEmailValid ? 'border-black/15' : 'border-[#E11D48]'
              }`}
            />
          </div>
        </div>

        {/* Optional Personal Apology / Reason Note */}
        <div className="space-y-1.5">
          <label
            htmlFor="reschedule-custom-note"
            className="text-xs font-semibold text-[#121214]"
          >
            Optional Personal Apology / Scheduling Note (included in the email &amp; customer timeline)
          </label>
          <input
            id="reschedule-custom-note"
            type="text"
            value={customNote}
            disabled={isWorking}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g. Sorry we ran into an earlier delay — I have openings this weekend if you'd like priority!"
            className="w-full min-h-[40px] px-3.5 rounded-[10px] bg-white border border-black/15 text-sm"
          />
        </div>

        {/* Connect Gmail Banner if session token needs refresh */}
        {!isGmailConnected && (
          <div className="rounded-[14px] bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertTriangle
                className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <div className="font-semibold text-amber-950">
                  Connect Gmail to send this reminder
                </div>
                <p className="text-amber-900">
                  Sign in with Google once per browser session so the app can send this apology and
                  reschedule/cancel email directly from your Gmail account.
                </p>
              </div>
            </div>
            <GoogleSignInButton
              onClick={handleConnectGmail}
              loading={connectingGmail}
              disabled={isWorking}
              label="Sign in with Google"
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-[12px] bg-[#E11D48]/12 border border-[#E11D48]/35 p-3 text-xs text-[#9F1239]"
          >
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-black/10">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isWorking}
              onClick={onCancel}
              className="min-h-[40px] px-4 py-2 rounded-[10px] border border-black/15 bg-white hover:bg-black/5 text-xs font-semibold text-[#121214] disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isWorking}
              onClick={handleSkipEmail}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-semibold text-[#52525B] hover:text-[#121214] hover:bg-black/5 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {submitting === 'skip' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {submitting === 'skip' ? 'Updating...' : 'Update Status Without Email'}
            </button>
          </div>

          <button
            type="button"
            disabled={isWorking || !isGmailConnected || !isOwnerEmailValid}
            onClick={handleSendReminder}
            className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#BE123C] hover:bg-[#9F1239] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting === 'send' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {submitting === 'send'
              ? 'Sending Reminder...'
              : 'Mark Needs Reschedule & Send Reminder'}
          </button>
        </div>
      </div>
    </div>
  );
}
