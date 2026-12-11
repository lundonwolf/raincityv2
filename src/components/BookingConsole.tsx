import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Check, CheckCircle2, Loader2, Lock, MessageSquare, RotateCcw, UserCircle2 } from 'lucide-react';
import {
  TIME_WINDOWS,
  type BookingStatus,
  type CodeSnippetRecord,
  type OperatingDay,
  type ScooterService,
  type SiteSettings,
  type TimeWindow,
} from '../data/scooterData';
import { auth } from '../lib/firebase';
import {
  createPublicBooking,
  subscribeBookingSlots,
  subscribeUserAccount,
} from '../services/firestoreService';
import type { AppRoute } from '../types/routes';
import {
  BOOKING_STATUS_META,
  WORKFLOW_STATUS_STEPS,
  getWorkflowStepIndex,
  normalizeBookingStatusValue,
} from '../utils/bookingStatus';
import { isConfirmedBookingDifferentAccount } from '../utils/bookingSync';
import { getEnabledSnippetsForPlacement } from '../utils/codeSnippets';
import { formatPhoneHref } from '../utils/phoneLinks';
import { CodeSnippetMount } from './CodeSnippetMount';
import {
  formatCurrency,
  formatDuration,
  formatServicePrice,
  generateDispatchReference,
  validateBookingForm,
  type BookingFormInput,
  type RepairEstimate,
} from '../utils/repairCalculator';
import {
  DEFAULT_BOOKING_LEAD_DAYS,
  formatBookingDate,
  formatBookingDateShort,
  formatOperatingDaysSummary,
  getEarliestBookableDateKey,
  getTodayPacificDateKey,
  getUpcomingOperatingDates,
  isDateBookable,
  normalizeBookingLeadDays,
} from '../utils/bookingDates';
import {
  buildOccupiedSlotMap,
  findFirstAvailableWindowForDate,
  getAvailableWindowsForDate,
  isBookingSlotConflictError,
  isDateFullyBooked,
  isSlotOccupied,
  type BookingSlotLock,
} from '../utils/bookingSlots';

export interface ConfirmedBooking {
  referenceId: string;
  createdAtIso: string;
  riderName: string;
  contactEmail: string;
  contactPhone: string;
  scooterModel: string;
  address: string;
  bookingDate?: string;
  preferredDay: OperatingDay;
  preferredWindow: TimeWindow;
  serviceTitles: string[];
  estimateLabel: string;
  estimatedDuration: string;
  modeLabel: string;
  notes: string;
  status?: BookingStatus;
  customerUid?: string;
  syncedToCloud: boolean;
}

interface BookingConsoleProps {
  services: ScooterService[];
  settings: SiteSettings;
  codeSnippets?: CodeSnippetRecord[];
  selectedServiceIds: string[];
  estimate: RepairEstimate;
  confirmedBooking: ConfirmedBooking | null;
  removedBookingNotice?: string;
  onDismissRemovedNotice?: () => void;
  onToggleService: (serviceId: string) => void;
  onConfirmBooking: (booking: ConfirmedBooking) => void;
  onResetBooking: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function BookingConsole({
  services,
  settings,
  codeSnippets = [],
  selectedServiceIds,
  estimate,
  confirmedBooking,
  removedBookingNotice = '',
  onDismissRemovedNotice,
  onToggleService,
  onConfirmBooking,
  onResetBooking,
  onNavigate,
}: BookingConsoleProps) {
  const bookingSnippets = getEnabledSnippetsForPlacement(codeSnippets, 'booking_section');
  const activeOperatingDays = settings.operatingDays;
  const activeTimeSlots =
    settings.bookingTimeSlots.length > 0 ? settings.bookingTimeSlots : [...TIME_WINDOWS];
  const activeBlackoutDates = settings.blackoutDates ?? [];
  const operatingDaysSummary = formatOperatingDaysSummary(activeOperatingDays);
  const leadDays = normalizeBookingLeadDays(
    settings.bookingLeadDays,
    DEFAULT_BOOKING_LEAD_DAYS,
  );
  const todayDateKey = getTodayPacificDateKey();
  const earliestBookableDateKey = getEarliestBookableDateKey(new Date(), leadDays);
  const upcomingDates = getUpcomingOperatingDates(
    6,
    new Date(),
    activeOperatingDays,
    activeBlackoutDates,
    leadDays,
  );
  const firstOpenDateKey = upcomingDates[0]?.dateKey ?? earliestBookableDateKey;
  const upcomingBlackouts = activeBlackoutDates
    .filter((d) => d >= earliestBookableDateKey)
    .slice(0, 6);

  const [scooterModel, setScooterModel] = useState('');
  const [riderName, setRiderName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [address, setAddress] = useState('');
  const [bookingDate, setBookingDate] = useState<string>(upcomingDates[0]?.dateKey ?? '');
  const [preferredDay, setPreferredDay] = useState<OperatingDay | ''>(
    upcomingDates[0]?.dayName ?? activeOperatingDays[0] ?? 'Saturday',
  );
  const [preferredWindow, setPreferredWindow] = useState<TimeWindow | ''>(
    activeTimeSlots[0] ?? '10:00 AM – 12:00 PM',
  );
  const [notes, setNotes] = useState('');
  const [signedInUser, setSignedInUser] = useState<User | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof BookingFormInput, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [occupiedSlotLocks, setOccupiedSlotLocks] = useState<BookingSlotLock[]>([]);

  // Subscribe to PII-free real-time slot locks so booked timeslots are immediately unavailable
  useEffect(() => {
    const unsub = subscribeBookingSlots((slots) => setOccupiedSlotLocks(slots));
    return () => unsub();
  }, []);

  const occupiedSlotMap = useMemo(
    () => buildOccupiedSlotMap(occupiedSlotLocks),
    [occupiedSlotLocks],
  );

  const availableWindowsForSelectedDate = useMemo(
    () => getAvailableWindowsForDate(bookingDate, activeTimeSlots, occupiedSlotMap),
    [bookingDate, activeTimeSlots, occupiedSlotMap],
  );

  const selectedDateFullyBooked = useMemo(
    () => isDateFullyBooked(bookingDate, activeTimeSlots, occupiedSlotMap),
    [bookingDate, activeTimeSlots, occupiedSlotMap],
  );

  // Keep selected arrival slot valid & open as date or live slot locks update
  useEffect(() => {
    const firstOpen = findFirstAvailableWindowForDate(bookingDate, activeTimeSlots, occupiedSlotMap);
    const currentIsInvalid =
      !preferredWindow ||
      !activeTimeSlots.includes(preferredWindow) ||
      isSlotOccupied(bookingDate, preferredWindow, occupiedSlotMap);

    if (currentIsInvalid && preferredWindow !== firstOpen) {
      setPreferredWindow(firstOpen);
    }
  }, [bookingDate, activeTimeSlots, occupiedSlotMap, preferredWindow]);

  useEffect(() => {
    if (!bookingDate && upcomingDates[0]) {
      setBookingDate(upcomingDates[0].dateKey);
      setPreferredDay(upcomingDates[0].dayName);
      return;
    }
    if (bookingDate) {
      const check = isDateBookable(bookingDate, activeOperatingDays, activeBlackoutDates, {
        minDateKey: earliestBookableDateKey,
      });
      if (check.ok && check.dayName) {
        if (preferredDay !== check.dayName) {
          setPreferredDay(check.dayName);
        }
      } else if (upcomingDates[0] && !errors.bookingDate) {
        setBookingDate(upcomingDates[0].dateKey);
        setPreferredDay(upcomingDates[0].dayName);
      }
    }
  }, [
    activeOperatingDays.join(','),
    activeBlackoutDates.join(','),
    earliestBookableDateKey,
    upcomingDates[0]?.dateKey,
  ]);

  const handleDateChange = (nextDateKey: string) => {
    setBookingDate(nextDateKey);
    if (!nextDateKey) {
      setPreferredDay('');
      return;
    }
    if (nextDateKey < todayDateKey) {
      setPreferredDay('');
      setErrors((prev) => ({
        ...prev,
        bookingDate: 'Please choose an upcoming appointment date.',
      }));
      return;
    }
    const check = isDateBookable(nextDateKey, activeOperatingDays, activeBlackoutDates, {
      minDateKey: earliestBookableDateKey,
    });
    if (check.ok && check.dayName) {
      setPreferredDay(check.dayName);
      setErrors((prev) => ({ ...prev, bookingDate: undefined, preferredDay: undefined }));
    } else if (check.reason === 'too_soon') {
      setPreferredDay('');
      setErrors((prev) => ({
        ...prev,
        bookingDate: `Bookings require at least ${leadDays} ${leadDays === 1 ? 'day' : 'days'} advance notice so we can confirm and prepare — next open date is ${formatBookingDate(firstOpenDateKey)}.`,
      }));
    } else if (check.reason === 'blackout') {
      setPreferredDay('');
      setErrors((prev) => ({
        ...prev,
        bookingDate:
          settings.blackoutNotice ||
          'This date is unavailable (shop closed / blackout date). Please pick another open date.',
      }));
    } else {
      setPreferredDay('');
      setErrors((prev) => ({
        ...prev,
        bookingDate: `We currently book on ${operatingDaysSummary} — please choose one of those dates.`,
      }));
    }
  };

  useEffect(() => {
    let unsubAccount: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      setSignedInUser(nextUser);
      if (unsubAccount) {
        unsubAccount();
        unsubAccount = null;
      }
      if (!nextUser) return;

      if (nextUser.displayName) {
        setRiderName((prev) => prev || nextUser.displayName || '');
      }
      if (nextUser.email) {
        setContactEmail((prev) => prev || nextUser.email || '');
      }

      if (nextUser.emailVerified) {
        unsubAccount = subscribeUserAccount(nextUser.uid, (account) => {
          if (!account) return;
          if (account.displayName) setRiderName((prev) => prev || account.displayName);
          if (account.email) setContactEmail((prev) => prev || account.email);
          if (account.phone) setContactPhone((prev) => prev || account.phone);
          if (account.defaultAddress) setAddress((prev) => prev || account.defaultAddress);
          if (account.defaultScooterModel) {
            setScooterModel((prev) => prev || account.defaultScooterModel);
          }
        });
      }
    });

    return () => {
      unsubAuth();
      if (unsubAccount) unsubAccount();
    };
  }, []);

  const activeServices = services.filter((s) => s.active !== false);
  const phoneHref = formatPhoneHref(settings.phoneDisplay);

  const goPolicy = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError('');
    onDismissRemovedNotice?.();

    const dateCheck = isDateBookable(bookingDate, activeOperatingDays, activeBlackoutDates, {
      minDateKey: earliestBookableDateKey,
    });
    const derivedDay = dateCheck.ok && dateCheck.dayName ? dateCheck.dayName : preferredDay;

    const payload: BookingFormInput = {
      selectedServiceIds,
      scooterModel,
      riderName,
      contactEmail,
      contactPhone,
      address,
      bookingDate,
      preferredDay: derivedDay,
      preferredWindow,
      notes,
    };

    const validation = validateBookingForm(payload, {
      operatingDays: activeOperatingDays,
      bookingTimeSlots: activeTimeSlots,
      blackoutDates: activeBlackoutDates,
      blackoutNotice: settings.blackoutNotice,
      todayDateKey,
      bookingLeadDays: leadDays,
      earliestBookableDateKey,
      nextOpenDateKey: firstOpenDateKey,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    if (selectedDateFullyBooked) {
      setErrors({
        bookingDate: `All arrival time slots on ${formatBookingDate(bookingDate)} are already booked. Please choose another open date.`,
      });
      return;
    }

    if (isSlotOccupied(bookingDate, preferredWindow, occupiedSlotMap)) {
      setErrors({
        preferredWindow:
          'That arrival time slot is already booked. Only one booking is allowed per time slot — please select an open time.',
      });
      return;
    }

    setErrors({});
    setSubmitting(true);

    const referenceId = generateDispatchReference();
    const serviceTitles = estimate.selectedServices.map((s) => s.title);

    try {
      await createPublicBooking({
        referenceId,
        riderName: riderName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        scooterModel: scooterModel.trim(),
        address: address.trim(),
        bookingDate: bookingDate.trim(),
        preferredDay: derivedDay as OperatingDay,
        preferredWindow: preferredWindow as TimeWindow,
        serviceIds: estimate.selectedServices.map((s) => s.id),
        serviceTitles,
        estimatedLaborLabel: estimate.estimatedLaborLabel,
        estimatedMinutes: estimate.estimatedMinutes,
        notes: notes.trim(),
        customerUid: signedInUser?.emailVerified ? signedInUser.uid : undefined,
      });

      const booking: ConfirmedBooking = {
        referenceId,
        createdAtIso: new Date().toISOString(),
        riderName: riderName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        scooterModel: scooterModel.trim(),
        address: address.trim(),
        bookingDate: bookingDate.trim(),
        preferredDay: derivedDay as OperatingDay,
        preferredWindow: preferredWindow as TimeWindow,
        serviceTitles,
        estimateLabel: estimate.estimatedLaborLabel,
        estimatedDuration: formatDuration(estimate.estimatedMinutes),
        modeLabel:
          estimate.recommendedMode === 'mobile'
            ? 'Curbside Mobile Van Repair'
            : 'On-Site Assessment / Pickup by Arrangement',
        notes: notes.trim(),
        status: 'pending',
        customerUid: signedInUser?.emailVerified ? signedInUser.uid : undefined,
        syncedToCloud: true,
      };

      onConfirmBooking(booking);
    } catch (err) {
      console.error('Booking submission failed:', err);
      if (isBookingSlotConflictError(err)) {
        setErrors((prev) => ({
          ...prev,
          preferredWindow: err.message,
        }));
        setSubmitError(err.message);
      } else {
        setSubmitError(
          `Could not save booking to the dispatch database right now. Please try again or call ${settings.phoneDisplay}.`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="booking" aria-labelledby="booking-heading" className="py-12 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs tracking-wider text-[#94A3B8]">
            Mobile Dispatch Request · {settings.dispatchPolicyNote}
          </p>
          <h1
            id="booking-heading"
            className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#EEF4FF] [text-wrap:balance]"
          >
            {settings.bookingHeadline}
          </h1>
          <p className="text-base text-[#94A3B8] leading-relaxed">
            {settings.bookingIntro}
          </p>
        </div>

        {!confirmedBooking && removedBookingNotice && (
          <div
            role="status"
            data-testid="booking-removed-notice"
            className="rounded-[14px] bg-canvas-elevated border border-[#E2EEFF]/15 px-4 py-3 text-xs text-[#CBD5E1] flex items-center justify-between gap-3"
          >
            <span>{removedBookingNotice}</span>
            <button
              type="button"
              onClick={() => onDismissRemovedNotice?.()}
              className="font-mono text-[11px] text-[#94A3B8] hover:text-white cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {confirmedBooking ? (() => {
          const currentStatus = normalizeBookingStatusValue(
            confirmedBooking.status ?? 'pending',
          );
          const statusMeta = BOOKING_STATUS_META[currentStatus];
          const currentStepIdx = getWorkflowStepIndex(currentStatus);
          const differentAccountSignedIn = isConfirmedBookingDifferentAccount(
            confirmedBooking,
            signedInUser,
          );

          return (
          <div
            data-testid="booking-confirmation-ticket"
            data-booking-status={currentStatus}
            className="scooter-bezel scooter-bezel-crimson rounded-[24px] p-6 sm:p-8 text-[#EEF4FF] space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2EEFF]/12 pb-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-accent shrink-0" aria-hidden="true" />
                <div>
                  <div className="font-mono text-xs text-[#94A3B8] flex flex-wrap items-center gap-2">
                    <span>DISPATCH REQUEST RECORDED</span>
                    <span
                      data-testid="booking-status-badge"
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] font-semibold uppercase ${
                        currentStatus === 'contacted'
                          ? 'bg-sky-500/20 text-sky-300'
                          : currentStatus === 'confirmed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : currentStatus === 'ongoing'
                              ? 'bg-amber-500/20 text-amber-300'
                              : currentStatus === 'needs_reschedule'
                                ? 'bg-rose-500/20 text-rose-300'
                                : currentStatus === 'completed'
                                  ? 'bg-slate-700 text-slate-200'
                                  : currentStatus === 'cancelled'
                                    ? 'bg-slate-800 text-slate-400'
                                    : 'bg-accent/20 text-accent-soft'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotColorClass}`}
                        aria-hidden="true"
                      />
                      {statusMeta.label}
                    </span>
                  </div>
                  <h2 className="text-2xl font-semibold text-white">
                    {statusMeta.headline} · {confirmedBooking.referenceId}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={onResetBooking}
                className="hw-key min-h-[42px] px-4 py-2 rounded-[12px] text-xs font-semibold text-[#EEF4FF] inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Schedule Another Repair
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6">
              <div className="lcd-screen rounded-[16px] p-5 text-[#EEF4FF] space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-[#94A3B8] border-b border-[#E2EEFF]/12 pb-3">
                  <span>DISPATCH MANIFEST</span>
                  <span>{confirmedBooking.modeLabel.toUpperCase()}</span>
                </div>

                {/* 5-Stage Repair Status Stepper: Pending -> Contacted -> Confirmed -> Ongoing -> Completed */}
                <div className="space-y-2 pb-3 border-b border-[#E2EEFF]/12">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#94A3B8]">
                    <span>REPAIR LIFECYCLE STATUS</span>
                    <span className={`font-semibold uppercase ${statusMeta.textColorClass}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                  {currentStatus === 'cancelled' || currentStatus === 'needs_reschedule' ? (
                    <p
                      className={`text-xs leading-relaxed ${
                        currentStatus === 'needs_reschedule' ? 'text-rose-200' : 'text-[#94A3B8]'
                      }`}
                    >
                      {statusMeta.description}
                    </p>
                  ) : (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-5 gap-2"
                      aria-label="Booking status stages"
                    >
                      {WORKFLOW_STATUS_STEPS.map((step, idx) => {
                        const isReached = idx <= currentStepIdx;
                        const isCurrent = step === currentStatus;
                        const stepMeta = BOOKING_STATUS_META[step];
                        return (
                          <div key={step} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full transition-colors ${
                                isReached
                                  ? step === 'contacted'
                                    ? 'bg-sky-400'
                                    : step === 'ongoing'
                                      ? 'bg-amber-400'
                                      : step === 'completed'
                                        ? 'bg-emerald-400'
                                        : 'bg-accent'
                                  : 'bg-white/12'
                              }`}
                            />
                            <div
                              className={`font-mono text-[10px] sm:text-[11px] truncate ${
                                isCurrent
                                  ? 'text-white font-semibold'
                                  : isReached
                                    ? 'text-[#CBD5E1]'
                                    : 'text-[#64748B]'
                              }`}
                            >
                              {stepMeta.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                    {statusMeta.description}
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="font-mono text-[11px] text-[#94A3B8]">RIDER</dt>
                    <dd className="font-medium mt-0.5">{confirmedBooking.riderName}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[11px] text-[#94A3B8]">SCOOTER MODEL</dt>
                    <dd className="font-medium mt-0.5">{confirmedBooking.scooterModel}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[11px] text-[#94A3B8]">REQUESTED DATE &amp; WINDOW</dt>
                    <dd className="font-medium mt-0.5">
                      {formatBookingDate(confirmedBooking.bookingDate, confirmedBooking.preferredDay)}{' '}
                      · {confirmedBooking.preferredWindow}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[11px] text-[#94A3B8]">SERVICE ADDRESS</dt>
                    <dd className="font-medium mt-0.5">{confirmedBooking.address}</dd>
                  </div>
                </dl>

                <div className="pt-3 border-t border-[#E2EEFF]/12 space-y-1.5">
                  <div className="font-mono text-[11px] text-[#94A3B8]">SELECTED SERVICES</div>
                  <ul className="space-y-1 text-sm text-[#E2E8F0]">
                    {confirmedBooking.serviceTitles.map((title) => (
                      <li key={title} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                        {title}
                      </li>
                    ))}
                  </ul>
                </div>

                {confirmedBooking.notes && (
                  <div className="pt-3 border-t border-[#E2EEFF]/12">
                    <div className="font-mono text-[11px] text-[#94A3B8]">RIDER NOTES</div>
                    <p className="text-xs text-[#CBD5E1] mt-1">{confirmedBooking.notes}</p>
                  </div>
                )}
              </div>

              <div className="lcd-screen rounded-[16px] p-5 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="lcd-frame rounded-[12px] p-4 space-y-1">
                    <div className="font-mono text-[11px] text-[#94A3B8]">ESTIMATED LABOR</div>
                    <div className="font-dot text-4xl font-extrabold lcd-glow tabular-nums">
                      {confirmedBooking.estimateLabel}
                    </div>
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-relaxed">
                    $0 dispatch/travel fee · Est. {confirmedBooking.estimatedDuration}. Parts and
                    applicable tax are confirmed and approved before work begins.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#E2EEFF]/12 text-xs text-[#CBD5E1]">
                  <p>
                    Confirmation logged for <strong className="text-white">{confirmedBooking.contactEmail}</strong> and
                    SMS updates to <strong className="text-white">{confirmedBooking.contactPhone}</strong>.
                  </p>
                  {differentAccountSignedIn && signedInUser?.email && (
                    <div
                      role="status"
                      className="rounded-[10px] bg-amber-500/10 border border-amber-400/30 p-3 text-[11px] text-amber-100 leading-relaxed space-y-1.5"
                    >
                      <p>
                        You&apos;re signed in as <strong>{signedInUser.email}</strong>, which differs
                        from <strong>{confirmedBooking.contactEmail}</strong>. Sign in with{' '}
                        <strong>{confirmedBooking.contactEmail}</strong> to manage this booking in
                        My Account, or click <strong>Schedule Another Repair</strong> above.
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('/account')}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    Track Updates &amp; Message Mechanic in My Account
                  </button>
                  <p>
                    Need to update your slot? Call or text{' '}
                    <a
                      href={phoneHref}
                      className="font-mono font-semibold text-accent-soft hover:underline"
                    >
                      {settings.phoneDisplay}
                    </a>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
          );
        })() : (
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-6 items-start">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="scooter-bezel rounded-[24px] text-[#EEF4FF] p-6 sm:p-8 space-y-6"
            >
              <div className="rounded-[14px] bg-[#070B13] border border-[#E2EEFF]/12 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#CBD5E1]">
                  <UserCircle2 className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                  {signedInUser?.email ? (
                    signedInUser.emailVerified ? (
                      <span>
                        Signed in as <strong className="text-white">{signedInUser.email}</strong> — this booking will
                        automatically appear in My Account for live status updates &amp; messaging.
                      </span>
                    ) : (
                      <span>
                        Signed in as <strong className="text-white">{signedInUser.email}</strong> — verify your email in
                        My Account to unlock live repair updates &amp; direct messaging.
                      </span>
                    )
                  ) : (
                    <span>
                      Sign in or create an account with any email to track live repair updates
                      &amp; message your mechanic directly.
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/account')}
                  className="font-semibold text-accent-soft hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  {signedInUser ? 'Open My Account' : 'Sign In / My Account'}
                </button>
              </div>
              <fieldset className="space-y-3">
                <legend className="text-sm font-semibold text-[#EEF4FF]">
                  1. Select Services Needed
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeServices.map((service) => {
                    const checked = selectedServiceIds.includes(service.id);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => onToggleService(service.id)}
                        className={`min-h-[46px] px-3.5 py-2.5 rounded-[12px] border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#172133] text-white border-accent shadow-[0_0_12px_rgba(var(--cockpit-accent-rgb),0.22)]'
                            : 'bg-[#070B13] text-[#CBD5E1] border-[#E2EEFF]/12 hover:border-[#E2EEFF]/30 hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-semibold truncate">{service.shortLabel}</span>
                        <span className="flex items-center gap-1.5 shrink-0 font-mono text-xs tabular-nums">
                          <span>{formatServicePrice(service)}</span>
                          {checked && (
                            <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.selectedServiceIds && (
                  <p role="alert" className="text-xs font-medium text-[#FF8573]">
                    {errors.selectedServiceIds}
                  </p>
                )}
              </fieldset>

              <div className="space-y-1.5">
                <label htmlFor="scooter-model" className="block text-xs font-semibold text-[#CBD5E1]">
                  Scooter Make & Model
                </label>
                <input
                  id="scooter-model"
                  type="text"
                  value={scooterModel}
                  onChange={(e) => setScooterModel(e.target.value)}
                  placeholder="e.g. Segway Ninebot Max G2"
                  aria-invalid={Boolean(errors.scooterModel)}
                  className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF] placeholder:text-[#64748B]"
                />
                {errors.scooterModel && (
                  <p role="alert" className="text-xs font-medium text-[#FF8573]">
                    {errors.scooterModel}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="block text-xs font-semibold text-[#CBD5E1]">
                    Appointment Date ({operatingDaysSummary})
                  </span>
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    {bookingDate &&
                    isDateBookable(bookingDate, activeOperatingDays, activeBlackoutDates, {
                      minDateKey: earliestBookableDateKey,
                    }).ok
                      ? formatBookingDate(bookingDate)
                      : 'Choose an open date'}
                  </span>
                </div>

                {leadDays > 0 && (
                  <p
                    data-testid="booking-lead-notice"
                    className="text-[11px] text-[#CBD5E1] bg-[#070B13] border border-[#E2EEFF]/12 rounded-[10px] px-3 py-2 leading-relaxed"
                  >
                    <span className="font-mono font-semibold text-accent-soft">
                      {leadDays}-DAY ADVANCE NOTICE:
                    </span>{' '}
                    Bookings open starting{' '}
                    <strong className="text-white">
                      {formatBookingDate(upcomingDates[0]?.dateKey ?? earliestBookableDateKey)}
                    </strong>{' '}
                    so we have time to confirm compatibility and get ready.
                  </p>
                )}

                {/* Quick-pick upcoming open dates */}
                {upcomingDates.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {upcomingDates.map((slot) => {
                      const selected = bookingDate === slot.dateKey;
                      const full = isDateFullyBooked(slot.dateKey, activeTimeSlots, occupiedSlotMap);
                      const openCount = getAvailableWindowsForDate(
                        slot.dateKey,
                        activeTimeSlots,
                        occupiedSlotMap,
                      ).length;
                      return (
                        <button
                          key={slot.dateKey}
                          type="button"
                          disabled={full}
                          aria-pressed={selected}
                          onClick={() => handleDateChange(slot.dateKey)}
                          className={`min-h-[42px] px-3 py-2 rounded-[10px] border text-xs font-semibold text-left flex items-center justify-between gap-2 transition-colors ${
                            full
                              ? 'bg-[#05070D] text-[#475569] border-[#E2EEFF]/8 cursor-not-allowed opacity-70'
                              : selected
                                ? 'bg-[#172133] text-white border-accent cursor-pointer'
                                : 'bg-[#070B13] text-[#CBD5E1] border-[#E2EEFF]/12 hover:border-[#E2EEFF]/30 hover:text-white cursor-pointer'
                          }`}
                        >
                          <span className={full ? 'line-through' : ''}>{slot.shortLabel}</span>
                          <span
                            className={`font-mono text-[10px] shrink-0 ${
                              full ? 'text-[#FF8573]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {full ? 'FULL' : `${openCount} open`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-[10px] bg-[#070B13] border border-[#E2EEFF]/12 px-3.5 py-2.5 text-xs text-[#94A3B8]">
                    No upcoming open dates are currently listed. Please call or text{' '}
                    <a href={phoneHref} className="font-semibold text-accent-soft underline">
                      {settings.phoneDisplay}
                    </a>{' '}
                    to arrange an appointment.
                  </p>
                )}

                {upcomingBlackouts.length > 0 && (
                  <p className="text-[11px] text-[#94A3B8] bg-[#070B13] border border-[#E2EEFF]/10 rounded-[10px] px-3 py-2">
                    <span className="font-mono font-semibold text-[#EEF4FF]">UNAVAILABLE DATES:</span>{' '}
                    {upcomingBlackouts.map((d) => formatBookingDateShort(d)).join(' · ')}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="booking-date"
                      className="block text-xs font-semibold text-[#CBD5E1]"
                    >
                      Or Pick Any Calendar Date
                    </label>
                    <input
                      id="booking-date"
                      type="date"
                      min={earliestBookableDateKey}
                      value={bookingDate}
                      onChange={(e) => handleDateChange(e.target.value)}
                      aria-invalid={Boolean(errors.bookingDate || errors.preferredDay)}
                      className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF]"
                    />
                    {(errors.bookingDate || errors.preferredDay) && (
                      <p role="alert" className="text-xs font-medium text-[#FF8573]">
                        {errors.bookingDate || errors.preferredDay}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="preferred-window"
                      className="block text-xs font-semibold text-[#CBD5E1]"
                    >
                      Arrival Time Slot (1 Booking Per Slot)
                    </label>
                    <select
                      id="preferred-window"
                      value={preferredWindow}
                      disabled={selectedDateFullyBooked}
                      onChange={(e) => {
                        setPreferredWindow(e.target.value as TimeWindow | '');
                        setErrors((prev) => ({ ...prev, preferredWindow: undefined }));
                        setSubmitError('');
                      }}
                      aria-invalid={Boolean(errors.preferredWindow)}
                      className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none disabled:opacity-60 text-sm text-[#EEF4FF]"
                    >
                      <option value="">
                        {selectedDateFullyBooked ? 'All slots booked on this date' : 'Select time slot'}
                      </option>
                      {activeTimeSlots.map((slot) => {
                        const taken = isSlotOccupied(bookingDate, slot, occupiedSlotMap);
                        return (
                          <option key={slot} value={slot} disabled={taken}>
                            {taken ? `${slot} — Booked (Unavailable)` : slot}
                          </option>
                        );
                      })}
                    </select>
                    {errors.preferredWindow && (
                      <p role="alert" className="text-xs font-medium text-[#FF8573]">
                        {errors.preferredWindow}
                      </p>
                    )}
                  </div>
                </div>

                {/* Live per-slot availability strip for the selected date */}
                {bookingDate &&
                  isDateBookable(bookingDate, activeOperatingDays, activeBlackoutDates, {
                    minDateKey: earliestBookableDateKey,
                  }).ok && (
                    <div
                      data-testid="booking-slot-availability"
                      className="space-y-2 pt-1"
                    >
                      {selectedDateFullyBooked ? (
                        <p
                          role="alert"
                          className="rounded-[10px] bg-accent/12 border border-accent/35 px-3.5 py-2.5 text-xs text-accent-soft flex items-center gap-2"
                        >
                          <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            All arrival slots on <strong>{formatBookingDate(bookingDate)}</strong>{' '}
                            are already reserved. Please choose another open date.
                          </span>
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {activeTimeSlots.map((slot) => {
                            const taken = isSlotOccupied(bookingDate, slot, occupiedSlotMap);
                            const isPicked = preferredWindow === slot && !taken;
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={taken}
                                aria-pressed={isPicked}
                                onClick={() => {
                                  setPreferredWindow(slot);
                                  setErrors((prev) => ({ ...prev, preferredWindow: undefined }));
                                  setSubmitError('');
                                }}
                                className={`min-h-[34px] px-3 py-1.5 rounded-[9px] border font-mono text-[11px] inline-flex items-center gap-1.5 transition-colors ${
                                  taken
                                    ? 'bg-[#05070D] border-[#E2EEFF]/8 text-[#64748B] line-through cursor-not-allowed'
                                    : isPicked
                                      ? 'bg-[#172133] border-accent text-white cursor-pointer'
                                      : 'bg-[#070B13] border-[#E2EEFF]/14 text-[#CBD5E1] hover:border-[#E2EEFF]/35 hover:text-white cursor-pointer'
                                }`}
                              >
                                {taken ? (
                                  <Lock className="w-3 h-3 text-[#FF8573] shrink-0" aria-hidden="true" />
                                ) : isPicked ? (
                                  <Check className="w-3 h-3 text-[#4ADE80] shrink-0" aria-hidden="true" />
                                ) : null}
                                <span>{slot}</span>
                                {taken && (
                                  <span className="no-underline text-[10px] text-[#FF8573] font-semibold">
                                    BOOKED
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {!selectedDateFullyBooked && availableWindowsForSelectedDate.length < activeTimeSlots.length && (
                        <p className="text-[11px] font-mono text-[#94A3B8]">
                          {availableWindowsForSelectedDate.length} of {activeTimeSlots.length} arrival
                          slots still open on {formatBookingDateShort(bookingDate)} · Strict 1 booking
                          per slot.
                        </p>
                      )}
                    </div>
                  )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="rider-name" className="block text-xs font-semibold text-[#CBD5E1]">
                    Full Name
                  </label>
                  <input
                    id="rider-name"
                    type="text"
                    value={riderName}
                    onChange={(e) => setRiderName(e.target.value)}
                    placeholder="Alex Rivera"
                    aria-invalid={Boolean(errors.riderName)}
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF] placeholder:text-[#64748B]"
                  />
                  {errors.riderName && (
                    <p role="alert" className="text-xs font-medium text-[#FF8573]">
                      {errors.riderName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-[#CBD5E1]">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="alex@example.com"
                    aria-invalid={Boolean(errors.contactEmail)}
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF] placeholder:text-[#64748B]"
                  />
                  {errors.contactEmail && (
                    <p role="alert" className="text-xs font-medium text-[#FF8573]">
                      {errors.contactEmail}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#CBD5E1]">
                    Mobile Phone
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="(206) 555-0148"
                    aria-invalid={Boolean(errors.contactPhone)}
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF] placeholder:text-[#64748B]"
                  />
                  {errors.contactPhone && (
                    <p role="alert" className="text-xs font-medium text-[#FF8573]">
                      {errors.contactPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="dispatch-address"
                    className="block text-xs font-semibold text-[#CBD5E1]"
                  >
                    Service Address or Cross-Streets
                  </label>
                  <input
                    id="dispatch-address"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="1420 E Pine St, Seattle, WA 98122"
                    aria-invalid={Boolean(errors.address)}
                    className="w-full min-h-[44px] px-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF] placeholder:text-[#64748B]"
                  />
                  {errors.address && (
                    <p role="alert" className="text-xs font-medium text-[#FF8573]">
                      {errors.address}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="issue-notes" className="block text-xs font-semibold text-[#CBD5E1]">
                    Symptoms, Error Codes, or Parking Notes (Optional)
                  </label>
                  <textarea
                    id="issue-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Rear tire won't hold air, error code E14 on dash, loading zone available behind building..."
                    className="w-full p-3.5 rounded-[10px] bg-[#060911] border border-[#E2EEFF]/16 focus:border-accent focus:outline-none text-sm text-[#EEF4FF] placeholder:text-[#64748B] resize-y"
                  />
                </div>
              </div>

              {submitError && (
                <p
                  role="alert"
                  className="rounded-[10px] bg-accent/15 border border-accent/45 px-4 py-3 text-xs font-medium text-accent-soft"
                >
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || selectedDateFullyBooked}
                className="w-full min-h-[48px] px-6 py-3 rounded-[12px] bg-accent hover:bg-accent-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(var(--cockpit-accent-rgb),0.3)] transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {submitting
                  ? 'Reserving Time Slot...'
                  : selectedDateFullyBooked
                    ? 'Selected Date Is Fully Booked'
                    : settings.bookingSubmitLabel || 'Confirm Repair Request'}
              </button>

              {settings.bookingNoUpfrontNote && (
                <p className="text-xs font-medium text-[#CBD5E1] bg-[#070B13] border border-[#E2EEFF]/10 rounded-[10px] px-3.5 py-2.5 leading-relaxed">
                  {settings.bookingNoUpfrontNote}
                </p>
              )}

              <p className="text-xs text-[#94A3B8] leading-relaxed">
                By requesting an appointment you agree to our{' '}
                <a
                  href="/terms"
                  onClick={(e) => goPolicy(e, '/terms')}
                  className="underline text-[#EEF4FF] hover:text-accent-soft"
                >
                  Terms of Service
                </a>
                ,{' '}
                <a
                  href="/warranty"
                  onClick={(e) => goPolicy(e, '/warranty')}
                  className="underline text-[#EEF4FF] hover:text-accent-soft"
                >
                  Warranty Policy
                </a>
                , and{' '}
                <a
                  href="/privacy"
                  onClick={(e) => goPolicy(e, '/privacy')}
                  className="underline text-[#EEF4FF] hover:text-accent-soft"
                >
                  Privacy Policy
                </a>
                .
              </p>
            </form>

            {/* Right: Recessed VA-LCD Live Estimate Summary */}
            <aside
              aria-label="Repair estimate summary"
              className="scooter-bezel scooter-bezel-crimson rounded-[24px] p-3"
            >
              <div className="lcd-screen rounded-[16px] p-5 sm:p-6 space-y-6">
                <div className="flex items-center justify-between border-b border-[#E2EEFF]/12 pb-4">
                  <span className="font-mono text-xs text-[#94A3B8]">LIVE LABOR ESTIMATE</span>
                  <span className="font-mono text-xs lcd-glow tabular-nums">
                    {estimate.selectedServices.length} ITEM
                    {estimate.selectedServices.length === 1 ? '' : 'S'}
                  </span>
                </div>

                {estimate.selectedServices.length === 0 ? (
                  <p className="text-sm text-[#94A3B8] py-4">
                    Choose one or more service packages or hourly labor items on the left to inspect
                    estimated labor and duration.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <ul className="divide-y divide-[#E2EEFF]/10">
                      {estimate.selectedServices.map((service) => (
                        <li
                          key={service.id}
                          className="py-3 first:pt-0 flex items-start justify-between gap-4 text-sm"
                        >
                          <div>
                            <div className="font-medium text-[#EEF4FF]">{service.title}</div>
                            <div className="font-mono text-[11px] text-[#94A3B8] mt-0.5 tabular-nums">
                              {formatDuration(service.durationMinutes)} ·{' '}
                              {service.mode === 'mobile' ? 'On-Site' : 'Mobile / Pickup'}
                            </div>
                          </div>
                          <span className="font-mono text-xs text-[#EEF4FF] tabular-nums shrink-0">
                            {formatServicePrice(service)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="space-y-2 pt-3 border-t border-[#E2EEFF]/12 text-xs font-mono">
                      {estimate.diagnosticCredit > 0 && (
                        <div className="flex items-center justify-between text-[#60A5FA]">
                          <span>Electrical Diagnosis Credit</span>
                          <span className="tabular-nums">
                            -{formatCurrency(estimate.diagnosticCredit)}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-[#94A3B8]">
                        <span>Dispatch / Travel Fee</span>
                        <span className="tabular-nums text-[#4ADE80]">$0</span>
                      </div>
                      <div className="flex items-center justify-between text-[#94A3B8]">
                        <span>Estimated Labor Time</span>
                        <span className="tabular-nums text-[#EEF4FF]">
                          {formatDuration(estimate.estimatedMinutes)}
                        </span>
                      </div>
                    </div>

                    <div className="lcd-frame rounded-[12px] p-4 flex items-baseline justify-between gap-4">
                      <span className="text-sm font-medium text-[#CBD5E1]">Estimated Labor</span>
                      <span
                        data-testid="booking-estimate-total"
                        className="font-dot text-3xl font-bold lcd-glow tabular-nums"
                      >
                        {estimate.estimatedLaborLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      Labor only; parts and applicable tax are additional and confirmed before work.
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-[#E2EEFF]/12 space-y-1.5 text-xs text-[#94A3B8]">
                  <p>Questions before booking?</p>
                  <p className="font-mono text-[#EEF4FF]">
                    <a href={phoneHref} className="hover:text-accent-soft transition-colors">
                      {settings.phoneDisplay}
                    </a>{' '}
                    ·{' '}
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-accent-soft transition-colors"
                    >
                      {settings.email}
                    </a>
                  </p>
                </div>
              </div>
            </aside>
          </div>
        )}

        {bookingSnippets.length > 0 && (
          <div className="cockpit-panel rounded-[22px] p-5 sm:p-7 space-y-5">
            {bookingSnippets.map((snippet) => (
              <CodeSnippetMount
                key={snippet.id}
                snippet={snippet}
                dockFloatingWidgets
                surface="dark"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
