import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
  X,
} from 'lucide-react';
import type { BookingRecord, SiteSettings } from '../data/scooterData';
import {
  signInWithGoogleWorkspace,
  subscribeGoogleWorkspaceToken,
} from '../lib/googleTasksAuth';
import {
  buildBookingConfirmationBundle,
  resolveAdminCopyEmail,
} from '../utils/bookingConfirmation';
import { formatBookingDate } from '../utils/bookingDates';
import { isValidGmailAddress } from '../utils/gmailHelpers';
import { GoogleSignInButton } from './GoogleSignInButton';

interface ConfirmBookingEmailDialogProps {
  booking: BookingRecord;
  settings: SiteSettings;
  adminEmail: string;
  initialCustomNote?: string;
  busy: boolean;
  onCancel: () => void;
  onConfirmAndSendEmails: (options: {
    ownerCopyEmail: string;
    customNote: string;
  }) => Promise<void>;
  onConfirmWithoutEmail: (options: { customNote: string }) => Promise<void>;
}

export function ConfirmBookingEmailDialog({
  booking,
  settings,
  adminEmail,
  initialCustomNote = '',
  busy,
  onCancel,
  onConfirmAndSendEmails,
  onConfirmWithoutEmail,
}: ConfirmBookingEmailDialogProps) {
  const defaultOwnerEmail = useMemo(
    () => resolveAdminCopyEmail(adminEmail, settings.email),
    [adminEmail, settings.email],
  );
  const [ownerCopyEmail, setOwnerCopyEmail] = useState(defaultOwnerEmail);
  const [customNote, setCustomNote] = useState(initialCustomNote);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [submitting, setSubmitting] = useState<'send' | 'skip' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    return subscribeGoogleWorkspaceToken((token) => {
      setWorkspaceToken(token);
    });
  }, []);

  useEffect(() => {
    setOwnerCopyEmail(defaultOwnerEmail);
  }, [defaultOwnerEmail]);

  const customerBundle = useMemo(
    () => buildBookingConfirmationBundle(booking, settings, customNote),
    [booking, settings, customNote],
  );

  const isGmailConnected = Boolean(workspaceToken);
  const cleanOwnerEmail = ownerCopyEmail.trim();
  const isOwnerEmailValid = !cleanOwnerEmail || isValidGmailAddress(cleanOwnerEmail);
  const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
  const isWorking = busy || connectingGmail || submitting !== null;

  const handleConnectGmail = async () => {
    setConnectingGmail(true);
    setError('');
    try {
      const result = await signInWithGoogleWorkspace();
      if (!result.accessToken) {
        setError(
          'Could not obtain Gmail permission from Google Sign-In. Please approve Gmail sending and try again.',
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In was cancelled or blocked. Please try again.',
      );
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleSendBoth = async () => {
    if (!cleanOwnerEmail || !isValidGmailAddress(cleanOwnerEmail)) {
      setError('Enter a valid shop/admin email address to receive your copy.');
      return;
    }
    setSubmitting('send');
    setError('');
    try {
      await onConfirmAndSendEmails({
        ownerCopyEmail: cleanOwnerEmail,
        customNote,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to send confirmation emails via Gmail.',
      );
    } finally {
      setSubmitting(null);
    }
  };

  const handleSkipEmail = async () => {
    setSubmitting('skip');
    setError('');
    try {
      await onConfirmWithoutEmail({ customNote });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to confirm booking.',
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
        aria-labelledby="auto-confirm-email-title"
        data-testid="confirm-booking-email-dialog"
        className="w-full max-w-xl rounded-[22px] bg-[#F4F4F0] text-[#121214] border-2 border-[#E8452C] p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3.5">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-[#E8452C] uppercase tracking-wider">
              Confirm Booking &amp; Send Emails · {booking.referenceId}
            </div>
            <h2 id="auto-confirm-email-title" className="text-lg sm:text-xl font-semibold">
              Confirm {booking.riderName} &amp; Email Both Parties?
            </h2>
            <p className="text-xs text-[#52525B]">
              {scheduleLabel} · {booking.preferredWindow} · {booking.scooterModel}
            </p>
          </div>
          <button
            type="button"
            disabled={isWorking}
            onClick={onCancel}
            aria-label="Cancel booking confirmation"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[10px] border border-black/15 text-[#52525B] hover:text-[#121214] disabled:opacity-50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Exact Recipients Summary */}
        <div className="rounded-[14px] bg-white border border-black/12 p-4 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#121214]">
            <Mail className="w-4 h-4 text-[#E8452C] shrink-0" aria-hidden="true" />
            <span>Two Gmail confirmation emails will be sent automatically:</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-[10px] bg-[#F4F4F0] border border-black/10 p-3 space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#52525B]">
                1. Customer Confirmation
              </div>
              <div className="font-semibold text-[#121214] break-all">
                {booking.contactEmail}
              </div>
              <div className="text-[11px] text-[#52525B]">
                Appointment details, window, &amp; warranty info
              </div>
            </div>

            <div className="rounded-[10px] bg-[#F4F4F0] border border-black/10 p-3 space-y-1">
              <label
                htmlFor="confirm-owner-copy-email"
                className="block font-mono text-[10px] uppercase tracking-wider text-[#52525B]"
              >
                2. Your Copy (Shop Inbox)
              </label>
              <input
                id="confirm-owner-copy-email"
                type="email"
                value={ownerCopyEmail}
                disabled={isWorking}
                onChange={(e) => {
                  setOwnerCopyEmail(e.target.value);
                  setError('');
                }}
                placeholder="iglenn@raincityscooter.com"
                className={`w-full min-h-[32px] px-2.5 rounded-[8px] bg-white border text-xs font-semibold text-[#121214] ${
                  isOwnerEmailValid ? 'border-black/15' : 'border-[#E8452C]'
                }`}
              />
              <div className="text-[11px] text-[#52525B]">
                Full rider contact, address &amp; notes
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-[#52525B] pt-1 border-t border-black/8">
            <strong className="text-[#121214]">Subject:</strong> {customerBundle.subject}
          </div>
        </div>

        {/* Optional Mechanic Note */}
        <div className="space-y-1.5">
          <label
            htmlFor="auto-confirm-mechanic-note"
            className="text-xs font-semibold text-[#121214]"
          >
            Optional Note for Rider (included in both emails &amp; customer timeline)
          </label>
          <input
            id="auto-confirm-mechanic-note"
            type="text"
            value={customNote}
            disabled={isWorking}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="e.g. I will text 15 minutes before arrival."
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
                  Reconnect Gmail for this session
                </div>
                <p className="text-amber-900">
                  Sign in with Google once per browser session so the app can send both
                  confirmation emails from your Gmail account.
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
            className="rounded-[12px] bg-[#E8452C]/12 border border-[#E8452C]/35 p-3 text-xs text-[#991B1B]"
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
              {submitting === 'skip' ? 'Updating...' : 'Confirm Without Email'}
            </button>
          </div>

          <button
            type="button"
            disabled={isWorking || !isGmailConnected || !cleanOwnerEmail || !isOwnerEmailValid}
            onClick={handleSendBoth}
            className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {submitting === 'send' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {submitting === 'send'
              ? 'Sending Both Emails...'
              : 'Confirm & Send Both Emails'}
          </button>
        </div>
      </div>
    </div>
  );
}
