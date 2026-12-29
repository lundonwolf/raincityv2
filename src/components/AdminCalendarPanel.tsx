import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Calendar as CalendarIcon,
  CalendarClock,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  Wrench,
} from 'lucide-react';
import { AdminGoogleCalendarPanel } from './AdminGoogleCalendarPanel';
import type { BookingRecord, BookingStatus, SiteSettings } from '../data/scooterData';
import {
  buildMonthCalendarGrid,
  formatBookingDate,
  formatBookingDateShort,
  formatOperatingDaysSummary,
  getBookingsMissingDate,
  getMonthTitle,
  getOngoingBookings,
  getTodayPacificDateKey,
  getUpcomingDatedBookings,
  isBlackoutDate,
  isValidDateKey,
} from '../utils/bookingDates';
import {
  ALL_BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  BOOKING_STATUS_META,
} from '../utils/bookingStatus';

interface AdminCalendarPanelProps {
  bookings: BookingRecord[];
  settings: SiteSettings;
  updatingStatusId: string | null;
  togglingBlackout?: boolean;
  initialBookingForGoogleCalendar?: BookingRecord | null;
  onConsumeInitialBookingForGoogleCalendar?: () => void;
  onNotify?: (msg: string) => void;
  onToggleBlackoutDate?: (dateKey: string) => Promise<void>;
  onOpenAvailability?: () => void;
  onQuickStatusChange: (booking: BookingRecord, nextStatus: BookingStatus) => Promise<void>;
  onEditBooking: (booking: BookingRecord) => void;
  onOpenConfirm: (booking: BookingRecord) => void;
  onOpenMessages: (booking: BookingRecord) => void;
  onAddBookingForDate?: (dateKey: string) => void;
  onDeleteBooking: (bookingId: string) => Promise<void>;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const STATUS_OPTIONS: { value: BookingStatus; label: string }[] = ALL_BOOKING_STATUSES.map(
  (value) => ({ value, label: BOOKING_STATUS_LABELS[value] }),
);

const STATUS_DOT_COLOR: Record<BookingStatus, string> = {
  pending: BOOKING_STATUS_META.pending.dotColorClass,
  contacted: BOOKING_STATUS_META.contacted.dotColorClass,
  confirmed: BOOKING_STATUS_META.confirmed.dotColorClass,
  ongoing: BOOKING_STATUS_META.ongoing.dotColorClass,
  needs_reschedule: BOOKING_STATUS_META.needs_reschedule.dotColorClass,
  completed: BOOKING_STATUS_META.completed.dotColorClass,
  cancelled: BOOKING_STATUS_META.cancelled.dotColorClass,
};

const STATUS_CHIP_CLASS: Record<BookingStatus, string> = {
  pending: BOOKING_STATUS_META.pending.calendarChipClass,
  contacted: BOOKING_STATUS_META.contacted.calendarChipClass,
  confirmed: BOOKING_STATUS_META.confirmed.calendarChipClass,
  ongoing: BOOKING_STATUS_META.ongoing.calendarChipClass,
  needs_reschedule: BOOKING_STATUS_META.needs_reschedule.calendarChipClass,
  completed: BOOKING_STATUS_META.completed.calendarChipClass,
  cancelled: BOOKING_STATUS_META.cancelled.calendarChipClass,
};

const STATUS_LABEL_MAP: Record<BookingStatus, string> = BOOKING_STATUS_LABELS;

function shortWindowLabel(win: string): string {
  if (win.startsWith('10:')) return '10a';
  if (win.startsWith('12:')) return '12p';
  if (win.startsWith('2:')) return '2:30p';
  return win.slice(0, 5);
}

export function AdminCalendarPanel({
  bookings,
  settings,
  updatingStatusId,
  togglingBlackout = false,
  initialBookingForGoogleCalendar = null,
  onConsumeInitialBookingForGoogleCalendar,
  onNotify,
  onToggleBlackoutDate,
  onOpenAvailability,
  onQuickStatusChange,
  onEditBooking,
  onOpenConfirm,
  onOpenMessages,
  onAddBookingForDate,
  onDeleteBooking,
}: AdminCalendarPanelProps) {
  const todayKey = useMemo(() => getTodayPacificDateKey(), []);
  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = todayKey.split('-').map(Number);
    return [y, m - 1];
  }, [todayKey]);

  const [calendarSubView, setCalendarSubView] = useState<'dispatch' | 'google'>('dispatch');
  const [pendingGoogleBooking, setPendingGoogleBooking] = useState<BookingRecord | null>(null);
  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [statusFilter, setStatusFilter] = useState<'active' | 'all' | BookingStatus>('active');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (initialBookingForGoogleCalendar) {
      setPendingGoogleBooking(initialBookingForGoogleCalendar);
      setCalendarSubView('google');
      onConsumeInitialBookingForGoogleCalendar?.();
    }
  }, [initialBookingForGoogleCalendar, onConsumeInitialBookingForGoogleCalendar]);

  const visibleBookings = useMemo(() => {
    if (statusFilter === 'all') return bookings;
    if (statusFilter === 'active') {
      return bookings.filter((b) => b.status !== 'cancelled');
    }
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const cells = useMemo(
    () =>
      buildMonthCalendarGrid(
        viewYear,
        viewMonth,
        todayKey,
        visibleBookings,
        settings.operatingDays,
        settings.blackoutDates,
      ),
    [viewYear, viewMonth, todayKey, visibleBookings, settings.operatingDays, settings.blackoutDates],
  );

  const selectedIsBlackout = isBlackoutDate(selectedDateKey, settings.blackoutDates);

  const selectedDayBookings = useMemo(() => {
    const match = cells.find((c) => c.dateKey === selectedDateKey);
    if (match) return match.bookings;
    return visibleBookings.filter((b) => b.bookingDate === selectedDateKey);
  }, [cells, selectedDateKey, visibleBookings]);

  const ongoingBookings = useMemo(() => getOngoingBookings(bookings), [bookings]);
  const upcomingBookings = useMemo(
    () => getUpcomingDatedBookings(bookings, todayKey),
    [bookings, todayKey],
  );
  const missingDateBookings = useMemo(() => getBookingsMissingDate(bookings), [bookings]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToDateKey = (dateKey: string) => {
    if (!isValidDateKey(dateKey)) return;
    const [y, m] = dateKey.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDateKey(dateKey);
  };

  const monthBookingCount = useMemo(
    () =>
      cells
        .filter((c) => c.inCurrentMonth)
        .reduce((sum, cell) => sum + cell.bookings.length, 0),
    [cells],
  );

  return (
    <div className="space-y-6">
      {/* Sub-view Switcher: Dispatch Calendar vs Google Calendar Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Calendar views"
          className="inline-flex items-center gap-1 p-1 rounded-[12px] surface-inset"
        >
          <button
            type="button"
            role="tab"
            aria-selected={calendarSubView === 'dispatch'}
            onClick={() => setCalendarSubView('dispatch')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              calendarSubView === 'dispatch'
                ? 'os-glass-control-active text-ink'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Dispatch Calendar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={calendarSubView === 'google'}
            onClick={() => setCalendarSubView('google')}
            className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              calendarSubView === 'google'
                ? 'os-glass-control-active text-ink'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <CalendarPlus className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
            Google Calendar Sync
          </button>
        </div>
      </div>

      {calendarSubView === 'google' ? (
        <AdminGoogleCalendarPanel
          bookings={bookings}
          initialBookingForCalendar={pendingGoogleBooking}
          onConsumeInitialBooking={() => setPendingGoogleBooking(null)}
          onNotify={(msg) => onNotify?.(msg)}
        />
      ) : (
      <>
      {/* Calendar Header & Controls */}
      <div className="rounded-[20px] cockpit-panel p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[10px] os-glass-control cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => jumpToDateKey(todayKey)}
              className="min-h-[38px] px-3 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[10px] os-glass-control cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div>
            <h2 className="text-xl font-semibold text-ink">
              {getMonthTitle(viewYear, viewMonth)}
            </h2>
            <p className="font-mono text-[11px] text-ink-muted">
              {monthBookingCount} SCHEDULED THIS MONTH · {ongoingBookings.length} ONGOING ·{' '}
              {upcomingBookings.length} UPCOMING
            </p>
          </div>
        </div>

        {/* Status Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'active', label: 'Active' },
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'contacted', label: 'Contacted' },
              { id: 'confirmed', label: 'Confirmed' },
              { id: 'ongoing', label: 'Ongoing' },
              { id: 'needs_reschedule', label: 'Needs Reschedule' },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`min-h-[34px] px-2.5 py-1 rounded-[8px] text-xs font-semibold cursor-pointer transition-colors ${
                statusFilter === opt.id
                  ? 'os-cta-glow'
                  : 'surface-inset text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Month Grid + Selected Day & Upcoming/Ongoing Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_0.95fr] gap-6 items-start">
        {/* Left: Month Calendar Grid */}
        <div className="rounded-[22px] cockpit-panel p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[11px] text-ink-muted pb-1">
            {WEEKDAY_HEADERS.map((day) => {
              const isOpen = settings.operatingDays.some((d) => d.startsWith(day));
              return (
                <div key={day} className="py-1">
                  <span className={isOpen ? 'text-ink font-semibold' : 'text-ink-muted'}>
                    {day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              const isSelected = cell.dateKey === selectedDateKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`${formatBookingDate(cell.dateKey)}${cell.isBlackout ? ', Blackout date' : ''}, ${cell.bookings.length} booking${cell.bookings.length === 1 ? '' : 's'}`}
                  aria-pressed={isSelected}
                  className={`min-h-[96px] sm:min-h-[112px] p-2 rounded-[12px] border text-left flex flex-col gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-surface-raised border-accent ring-1 ring-accent'
                      : cell.isBlackout
                        ? 'bg-rose-500/12 border-rose-500/45 hover:border-rose-500'
                        : cell.inCurrentMonth
                          ? cell.isOperatingDay
                            ? 'bg-surface-raised border-line hover:border-line-strong'
                            : 'surface-inset border-line hover:border-line-strong'
                          : 'surface-inset border-line opacity-55 hover:opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`font-mono text-xs tabular-nums inline-flex items-center justify-center rounded-md ${
                        cell.isToday
                          ? 'os-cta-glow font-bold px-1.5 py-0.5'
                          : cell.isBlackout
                            ? 'text-rose-700 dark:text-rose-300 font-semibold'
                            : cell.inCurrentMonth
                              ? 'text-ink font-semibold'
                              : 'text-ink-muted'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    <div className="flex items-center gap-1">
                      {cell.isBlackout && (
                        <span className="font-mono text-[9px] font-bold uppercase px-1 py-0.5 rounded bg-rose-500/20 text-rose-700 dark:text-rose-300">
                          OFF
                        </span>
                      )}
                      {cell.bookings.length > 0 && (
                        <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                          {cell.bookings.length}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 w-full overflow-hidden">
                    {cell.bookings.slice(0, 3).map((b) => (
                      <div
                        key={b.id}
                        className={`px-1.5 py-0.5 rounded-[6px] border text-[10px] leading-tight truncate flex items-center gap-1 ${STATUS_CHIP_CLASS[b.status]}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT_COLOR[b.status]}`}
                          aria-hidden="true"
                        />
                        <span className="font-mono opacity-80 shrink-0">
                          {shortWindowLabel(b.preferredWindow)}
                        </span>
                        <span className="truncate font-medium">{b.riderName}</span>
                      </div>
                    ))}
                    {cell.bookings.length > 3 && (
                      <div className="font-mono text-[10px] text-ink-muted px-1">
                        +{cell.bookings.length - 3} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-line font-mono text-[11px] text-ink-muted">
            {STATUS_OPTIONS.filter((s) => s.value !== 'cancelled').map((s) => (
              <span key={s.value} className="inline-flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${STATUS_DOT_COLOR[s.value]}`}
                  aria-hidden="true"
                />
                {s.label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 text-rose-700 dark:text-rose-300">
              <span className="w-2 h-2 rounded-sm bg-rose-500/70" aria-hidden="true" />
              Blackout (OFF)
            </span>
            <span className="ml-auto text-[10px] text-ink-muted">
              Open days: {formatOperatingDaysSummary(settings.operatingDays)}
            </span>
          </div>
        </div>

        {/* Right Column: Selected Day Agenda + Ongoing Spotlight + Upcoming Queue */}
        <div className="space-y-5">
          {/* Selected Day Schedule */}
          <div className="rounded-[22px] cockpit-panel text-ink p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <div className="font-mono text-[11px] text-ink-muted flex items-center gap-1.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  SELECTED DAY SCHEDULE
                </div>
                <h3 className="text-lg font-semibold mt-0.5 text-ink">
                  {formatBookingDate(selectedDateKey)}
                </h3>
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  {selectedDayBookings.length}{' '}
                  {selectedDayBookings.length === 1 ? 'BOOKING' : 'BOOKINGS'}
                </span>
                {onAddBookingForDate && (
                  <button
                    type="button"
                    data-testid="calendar-add-booking-button"
                    onClick={() => onAddBookingForDate(selectedDateKey)}
                    className="min-h-[34px] px-3 py-1 rounded-[8px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Booking
                  </button>
                )}
              </div>
            </div>

            {/* 1-Click Blackout & Availability Controls */}
            {(onToggleBlackoutDate || onOpenAvailability) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] surface-inset px-3.5 py-2.5">
                <div className="text-xs">
                  {selectedIsBlackout ? (
                    <span className="font-semibold text-rose-700 dark:text-rose-300">
                      Blackout active — online booking is blocked on this date.
                    </span>
                  ) : (
                    <span className="text-ink-muted">
                      Need the day off? Block this date from online bookings.
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onToggleBlackoutDate && (
                    <button
                      type="button"
                      disabled={togglingBlackout}
                      onClick={() => onToggleBlackoutDate(selectedDateKey)}
                      className={`min-h-[32px] px-3 py-1 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                        selectedIsBlackout
                          ? 'os-cta-glow'
                          : 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border border-rose-500/35 hover:bg-rose-500/20'
                      }`}
                    >
                      <Ban className="w-3 h-3" aria-hidden="true" />
                      {selectedIsBlackout ? 'Remove Blackout' : 'Blackout Date'}
                    </button>
                  )}
                  {onOpenAvailability && (
                    <button
                      type="button"
                      onClick={onOpenAvailability}
                      className="min-h-[32px] px-2.5 py-1 rounded-[8px] os-glass-control text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CalendarClock className="w-3 h-3" aria-hidden="true" />
                      Slots &amp; Rules
                    </button>
                  )}
                </div>
              </div>
            )}

            {selectedDayBookings.length === 0 ? (
              <p className="text-xs text-ink-muted py-4">
                No appointments scheduled on {formatBookingDate(selectedDateKey)}. Click any
                highlighted calendar date or an upcoming booking below to inspect its details.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedDayBookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-[14px] bg-surface-raised border border-line p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] text-ink-muted flex flex-wrap items-center gap-x-2">
                          <span className="font-semibold text-ink">{b.referenceId}</span>
                          <span>{b.preferredWindow}</span>
                          <span>{b.estimatedLaborLabel}</span>
                        </div>
                        <div className="text-sm font-semibold text-ink mt-0.5">
                          {b.riderName} · {b.scooterModel}
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5">{b.address}</p>
                        <p className="text-xs text-ink-secondary mt-1">
                          {b.serviceTitles.join(', ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line">
                      <label className="sr-only" htmlFor={`cal-status-${b.id}`}>
                        Status for {b.referenceId}
                      </label>
                      <select
                        id={`cal-status-${b.id}`}
                        disabled={updatingStatusId === b.id}
                        value={b.status}
                        onChange={(e) =>
                          onQuickStatusChange(b, e.target.value as BookingStatus)
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-[8px] input-inset text-xs font-semibold cursor-pointer"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => onOpenConfirm(b)}
                        className="min-h-[34px] px-2.5 py-1 rounded-[8px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3 h-3" aria-hidden="true" />
                        Confirm
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenMessages(b)}
                        className="min-h-[34px] px-2.5 py-1 rounded-[8px] os-glass-control text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" aria-hidden="true" />
                        Updates
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditBooking(b)}
                        className="min-h-[34px] px-2.5 py-1 rounded-[8px] os-glass-control text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setPendingGoogleBooking(b);
                          setCalendarSubView('google');
                        }}
                        className="min-h-[34px] px-2.5 py-1 rounded-[8px] os-glass-control text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CalendarPlus className="w-3 h-3 text-accent-soft" aria-hidden="true" />
                        Google Cal
                      </button>

                      {confirmDeleteId === b.id ? (
                        <div className="flex items-center gap-1 ml-auto">
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteBooking(b.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[32px] px-2.5 rounded-[8px] bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[32px] px-2 rounded-[8px] os-glass-control text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete booking ${b.referenceId}`}
                          onClick={() => setConfirmDeleteId(b.id)}
                          className="min-h-[34px] min-w-[34px] ml-auto inline-flex items-center justify-center rounded-[8px] border border-line text-ink-muted hover:text-rose-600 hover:border-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Ongoing & In-Progress Repairs Spotlight */}
          <div className="rounded-[20px] cockpit-panel border border-amber-500/30 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-xs text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                ONGOING REPAIRS ({ongoingBookings.length})
              </div>
            </div>

            {ongoingBookings.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No repairs currently marked Ongoing. Transition any active, multi-day, or
                parts-ordered job to <strong>Ongoing</strong> to keep it pinned here.
              </p>
            ) : (
              <div className="space-y-2">
                {ongoingBookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-[12px] surface-inset p-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (b.bookingDate) {
                          jumpToDateKey(b.bookingDate);
                        } else {
                          onEditBooking(b);
                        }
                      }}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span
                          className={
                            b.status === 'ongoing'
                              ? 'text-amber-700 dark:text-amber-300 font-semibold'
                              : 'text-sky-700 dark:text-sky-400 font-semibold'
                          }
                        >
                          {STATUS_LABEL_MAP[b.status].toUpperCase()}
                        </span>
                        <span className="text-ink-muted">
                          {formatBookingDateShort(b.bookingDate, b.preferredDay)}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-ink truncate mt-0.5">
                        {b.riderName} · {b.scooterModel}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditBooking(b)}
                      className="min-h-[32px] px-2.5 rounded-[8px] os-glass-control text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Scheduled Queue */}
          <div className="rounded-[20px] cockpit-panel p-5 space-y-3">
            <div className="font-mono text-xs text-ink-muted font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
              UPCOMING DATED BOOKINGS ({upcomingBookings.length})
            </div>

            {upcomingBookings.length === 0 ? (
              <p className="text-xs text-ink-muted">
                No upcoming dated appointments from today onward.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {upcomingBookings.slice(0, 10).map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => b.bookingDate && jumpToDateKey(b.bookingDate)}
                    className="w-full text-left rounded-[12px] surface-inset hover:bg-surface-raised p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_DOT_COLOR[b.status]}`}
                          aria-hidden="true"
                        />
                        <span className="text-ink font-semibold">
                          {formatBookingDateShort(b.bookingDate, b.preferredDay)}
                        </span>
                        <span className="text-ink-muted">{b.preferredWindow}</span>
                      </div>
                      <div className="text-xs font-medium text-ink-secondary truncate mt-0.5">
                        {b.riderName} · {b.scooterModel}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-ink-muted shrink-0">
                      {STATUS_LABEL_MAP[b.status].toUpperCase()}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Legacy / Unscheduled Bookings Missing Exact Date */}
          {missingDateBookings.length > 0 && (
            <div className="rounded-[20px] cockpit-panel p-5 space-y-3">
              <div className="font-mono text-xs text-accent-soft font-semibold">
                NEEDS EXACT DATE ({missingDateBookings.length})
              </div>
              <p className="text-xs text-ink-muted">
                These older or imported bookings only have a weekday. Click Assign Date to place
                them on the calendar.
              </p>
              <div className="space-y-2">
                {missingDateBookings.slice(0, 6).map((b) => (
                  <div
                    key={b.id}
                    className="rounded-[10px] surface-inset px-3 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate">
                        {b.riderName} · {b.scooterModel}
                      </div>
                      <div className="font-mono text-[11px] text-ink-muted">
                        {b.preferredDay} · {b.preferredWindow}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEditBooking(b)}
                      className="min-h-[32px] px-2.5 rounded-[8px] os-cta-glow text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Assign Date
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      </>
      )}
    </div>
  );
}
