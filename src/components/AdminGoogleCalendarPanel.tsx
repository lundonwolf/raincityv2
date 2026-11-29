import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  FolderPlus,
  Loader2,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import type { BookingRecord } from '../data/scooterData';
import {
  clearGoogleWorkspaceAccessToken,
  signInWithGoogleWorkspace,
  subscribeGoogleWorkspaceToken,
} from '../lib/googleTasksAuth';
import {
  GoogleCalendarApiError,
  createGoogleCalendar,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  listGoogleCalendarEvents,
  listGoogleCalendars,
  updateGoogleCalendarEvent,
} from '../services/googleCalendarService';
import { formatBookingDate, getTodayPacificDateKey } from '../utils/bookingDates';
import { BOOKING_STATUS_LABELS, isActiveBookingStatus } from '../utils/bookingStatus';
import {
  buildCalendarEventDraftFromBooking,
  buildDraftFromGoogleCalendarEvent,
  extractEventDateKey,
  filterAndSortGoogleCalendarEvents,
  formatCalendarEventTimeRange,
  getCalendarRangeIsoBounds,
  type GoogleCalendarEvent,
  type GoogleCalendarEventDraft,
  type GoogleCalendarListEntry,
} from '../utils/googleCalendarHelpers';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AdminGoogleCalendarPanelProps {
  bookings: BookingRecord[];
  initialBookingForCalendar?: BookingRecord | null;
  onConsumeInitialBooking?: () => void;
  onNotify: (msg: string) => void;
}

type CalendarRangeOption = 'upcoming30' | 'upcoming90' | 'past30';

type PendingCalendarAction =
  | {
      type: 'create_calendar';
      summary: string;
      description: string;
    }
  | {
      type: 'create_event';
      calendarId: string;
      calendarSummary: string;
      draft: GoogleCalendarEventDraft;
      sourceBookingRef?: string;
    }
  | {
      type: 'update_event';
      calendarId: string;
      calendarSummary: string;
      eventId: string;
      previousSummary: string;
      draft: GoogleCalendarEventDraft;
    }
  | {
      type: 'delete_event';
      calendarId: string;
      calendarSummary: string;
      event: GoogleCalendarEvent;
    };

function createEmptyEventDraft(): GoogleCalendarEventDraft {
  return {
    summary: '',
    description: '',
    location: '',
    dateKey: getTodayPacificDateKey(),
    allDay: false,
    startTime: '10:00',
    endTime: '12:00',
    attendeeEmail: '',
    includeAttendee: false,
  };
}

export function AdminGoogleCalendarPanel({
  bookings,
  initialBookingForCalendar = null,
  onConsumeInitialBooking,
  onNotify,
}: AdminGoogleCalendarPanelProps) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [calendars, setCalendars] = useState<GoogleCalendarListEntry[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState<string>('');
  const [rangeOption, setRangeOption] = useState<CalendarRangeOption>('upcoming30');
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [loadingCalendars, setLoadingCalendars] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New secondary calendar form
  const [showNewCalendarForm, setShowNewCalendarForm] = useState(false);
  const [newCalendarName, setNewCalendarName] = useState('');
  const [newCalendarDesc, setNewCalendarDesc] = useState('');

  // Create event form
  const [newDraft, setNewDraft] = useState<GoogleCalendarEventDraft>(() => createEmptyEventDraft());

  // Inline edit event form
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<GoogleCalendarEventDraft>(() =>
    createEmptyEventDraft(),
  );

  // Mandatory centralized confirmation modal state for EVERY mutating/destructive Calendar API call
  const [pendingAction, setPendingAction] = useState<PendingCalendarAction | null>(null);
  const [executingAction, setExecutingAction] = useState(false);

  // Hold queued booking until connected and a calendar is selected
  const [queuedBooking, setQueuedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    return subscribeGoogleWorkspaceToken((token) => {
      setAccessToken(token);
      if (!token) {
        setCalendars([]);
        setSelectedCalendarId('');
        setEvents([]);
        setEditingEventId(null);
      }
    });
  }, []);

  useEffect(() => {
    if (initialBookingForCalendar) {
      setQueuedBooking(initialBookingForCalendar);
      onConsumeInitialBooking?.();
    }
  }, [initialBookingForCalendar, onConsumeInitialBooking]);

  const handleApiError = useCallback((err: unknown, fallbackMessage: string) => {
    if (err instanceof GoogleCalendarApiError && err.isAuthError) {
      clearGoogleWorkspaceAccessToken();
      setErrorMessage(
        'Your Google Calendar authorization expired or lacked permission. Please sign in with Google again to reconnect.',
      );
      return;
    }
    setErrorMessage(err instanceof Error ? err.message : fallbackMessage);
  }, []);

  const loadEventsForCalendar = useCallback(
    async (token: string, calendarId: string, range: CalendarRangeOption) => {
      if (!calendarId) {
        setEvents([]);
        return;
      }
      setLoadingEvents(true);
      setErrorMessage('');
      try {
        const bounds = getCalendarRangeIsoBounds(range);
        const list = await listGoogleCalendarEvents(token, calendarId, bounds);
        setEvents(list);
      } catch (err) {
        handleApiError(err, 'Failed to load events from Google Calendar.');
      } finally {
        setLoadingEvents(false);
      }
    },
    [handleApiError],
  );

  const loadCalendars = useCallback(
    async (token: string, preferredCalendarId?: string, range: CalendarRangeOption = rangeOption) => {
      setLoadingCalendars(true);
      setErrorMessage('');
      try {
        const list = await listGoogleCalendars(token);
        setCalendars(list);
        const targetId =
          preferredCalendarId && list.some((c) => c.id === preferredCalendarId)
            ? preferredCalendarId
            : selectedCalendarId && list.some((c) => c.id === selectedCalendarId)
              ? selectedCalendarId
              : (list.find((c) => c.primary)?.id ?? list[0]?.id ?? '');
        setSelectedCalendarId(targetId);
        if (targetId) {
          await loadEventsForCalendar(token, targetId, range);
        } else {
          setEvents([]);
        }
      } catch (err) {
        handleApiError(err, 'Failed to load your Google Calendars.');
      } finally {
        setLoadingCalendars(false);
      }
    },
    [handleApiError, loadEventsForCalendar, rangeOption, selectedCalendarId],
  );

  useEffect(() => {
    if (accessToken) {
      void loadCalendars(accessToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const selectedCalendar = useMemo(
    () => calendars.find((c) => c.id === selectedCalendarId) ?? null,
    [calendars, selectedCalendarId],
  );

  // Auto-open confirmation dialog when a booking was queued from Bookings or Dispatch Calendar
  useEffect(() => {
    if (queuedBooking && accessToken && selectedCalendar && !pendingAction) {
      setPendingAction({
        type: 'create_event',
        calendarId: selectedCalendar.id,
        calendarSummary: selectedCalendar.summary,
        draft: buildCalendarEventDraftFromBooking(queuedBooking),
        sourceBookingRef: queuedBooking.referenceId,
      });
      setQueuedBooking(null);
    }
  }, [queuedBooking, accessToken, selectedCalendar, pendingAction]);

  // Escape closes confirmation modal unless currently executing
  useEffect(() => {
    if (!pendingAction) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !executingAction) {
        setPendingAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingAction, executingAction]);

  const handleConnectGoogleCalendar = async () => {
    setConnecting(true);
    setErrorMessage('');
    try {
      const { accessToken: freshToken } = await signInWithGoogleWorkspace();
      if (!freshToken) {
        setErrorMessage(
          'Google sign-in completed, but no Google Calendar access token was returned. Please grant Calendar permissions when prompted.',
        );
      } else {
        onNotify('Connected to Google Calendar.');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Google Calendar sign-in was cancelled or blocked.',
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnect = () => {
    clearGoogleWorkspaceAccessToken();
    setPendingAction(null);
    setErrorMessage('');
    onNotify('Disconnected Google Workspace session.');
  };

  const handleSelectCalendarChange = async (nextId: string) => {
    setSelectedCalendarId(nextId);
    setEditingEventId(null);
    if (accessToken && nextId) {
      await loadEventsForCalendar(accessToken, nextId, rangeOption);
    }
  };

  const handleRangeChange = async (nextRange: CalendarRangeOption) => {
    setRangeOption(nextRange);
    if (accessToken && selectedCalendarId) {
      await loadEventsForCalendar(accessToken, selectedCalendarId, nextRange);
    }
  };

  const handleRefresh = async () => {
    if (!accessToken) return;
    await loadCalendars(accessToken, selectedCalendarId, rangeOption);
  };

  const handleQueueCreateCalendar = (e: FormEvent) => {
    e.preventDefault();
    const clean = newCalendarName.trim();
    if (!clean) {
      setErrorMessage('Enter a name for the new Google Calendar.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'create_calendar',
      summary: clean,
      description: newCalendarDesc.trim(),
    });
  };

  const handleQueueCreateEvent = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCalendar) {
      setErrorMessage('Select a Google Calendar first.');
      return;
    }
    if (!newDraft.summary.trim()) {
      setErrorMessage('Event title is required.');
      return;
    }
    if (!newDraft.allDay && newDraft.endTime <= newDraft.startTime) {
      setErrorMessage('End time must be after start time.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'create_event',
      calendarId: selectedCalendar.id,
      calendarSummary: selectedCalendar.summary,
      draft: {
        ...newDraft,
        summary: newDraft.summary.trim(),
        location: newDraft.location.trim(),
        description: newDraft.description.trim(),
        attendeeEmail: newDraft.attendeeEmail.trim(),
      },
    });
  };

  const handleQueueBookingAsEvent = (booking: BookingRecord) => {
    if (!selectedCalendar) {
      setErrorMessage('Select a Google Calendar first.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'create_event',
      calendarId: selectedCalendar.id,
      calendarSummary: selectedCalendar.summary,
      draft: buildCalendarEventDraftFromBooking(booking),
      sourceBookingRef: booking.referenceId,
    });
  };

  const openEventEditor = (event: GoogleCalendarEvent) => {
    setEditingEventId(event.id);
    setEditDraft(buildDraftFromGoogleCalendarEvent(event));
    setErrorMessage('');
  };

  const handleQueueUpdateEvent = (e: FormEvent, event: GoogleCalendarEvent) => {
    e.preventDefault();
    if (!selectedCalendar) return;
    if (!editDraft.summary.trim()) {
      setErrorMessage('Event title cannot be empty.');
      return;
    }
    if (!editDraft.allDay && editDraft.endTime <= editDraft.startTime) {
      setErrorMessage('End time must be after start time.');
      return;
    }
    setErrorMessage('');
    setPendingAction({
      type: 'update_event',
      calendarId: selectedCalendar.id,
      calendarSummary: selectedCalendar.summary,
      eventId: event.id,
      previousSummary: event.summary ?? 'Untitled event',
      draft: {
        ...editDraft,
        summary: editDraft.summary.trim(),
        location: editDraft.location.trim(),
        description: editDraft.description.trim(),
        attendeeEmail: editDraft.attendeeEmail.trim(),
      },
    });
  };

  const handleExecuteConfirmedAction = async () => {
    if (!pendingAction || !accessToken) return;
    setExecutingAction(true);
    setErrorMessage('');
    try {
      switch (pendingAction.type) {
        case 'create_calendar': {
          const created = await createGoogleCalendar(accessToken, {
            summary: pendingAction.summary,
            description: pendingAction.description,
          });
          setNewCalendarName('');
          setNewCalendarDesc('');
          setShowNewCalendarForm(false);
          setPendingAction(null);
          await loadCalendars(accessToken, created.id, rangeOption);
          onNotify(`Created Google Calendar "${created.summary}".`);
          break;
        }
        case 'create_event': {
          const created = await createGoogleCalendarEvent(
            accessToken,
            pendingAction.calendarId,
            pendingAction.draft,
          );
          if (!pendingAction.sourceBookingRef) {
            setNewDraft(createEmptyEventDraft());
          }
          setPendingAction(null);
          await loadEventsForCalendar(accessToken, pendingAction.calendarId, rangeOption);
          onNotify(
            pendingAction.sourceBookingRef
              ? `Synced booking ${pendingAction.sourceBookingRef} to "${pendingAction.calendarSummary}".`
              : `Added "${created.summary ?? pendingAction.draft.summary}" to Google Calendar.`,
          );
          break;
        }
        case 'update_event': {
          const updated = await updateGoogleCalendarEvent(
            accessToken,
            pendingAction.calendarId,
            pendingAction.eventId,
            pendingAction.draft,
          );
          setEditingEventId(null);
          setPendingAction(null);
          await loadEventsForCalendar(accessToken, pendingAction.calendarId, rangeOption);
          onNotify(`Updated Google Calendar event "${updated.summary ?? pendingAction.draft.summary}".`);
          break;
        }
        case 'delete_event': {
          await deleteGoogleCalendarEvent(
            accessToken,
            pendingAction.calendarId,
            pendingAction.event.id,
          );
          if (editingEventId === pendingAction.event.id) {
            setEditingEventId(null);
          }
          setPendingAction(null);
          await loadEventsForCalendar(accessToken, pendingAction.calendarId, rangeOption);
          onNotify(
            `Deleted "${pendingAction.event.summary ?? 'event'}" from Google Calendar.`,
          );
          break;
        }
      }
    } catch (err) {
      setPendingAction(null);
      handleApiError(err, 'Google Calendar operation failed.');
    } finally {
      setExecutingAction(false);
    }
  };

  const visibleEvents = useMemo(
    () => filterAndSortGoogleCalendarEvents(events, searchQuery),
    [events, searchQuery],
  );

  const activeBookings = useMemo(
    () => bookings.filter((b) => isActiveBookingStatus(b.status)),
    [bookings],
  );

  // Disconnected / Needs Google Calendar OAuth state
  if (!accessToken) {
    return (
      <div className="space-y-6">
        <div className="rounded-[22px] bg-[#131316] border border-white/10 p-6 sm:p-8 max-w-[740px] space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] text-[#E8452C]">
              <Calendar className="w-4 h-4" aria-hidden="true" />
              <span>GOOGLE WORKSPACE · CALENDAR SYNC</span>
            </div>
            <h2 className="text-2xl font-semibold text-[#F4F4F0]">
              Connect Google Calendar for Live Dispatch Scheduling
            </h2>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">
              View and manage your Google Calendars directly inside Rain City Scooter, create a
              dedicated repair dispatch calendar, and push confirmed mobile scooter visits with
              Seattle time windows, rider addresses, and repair notes in one click.
            </p>
          </div>

          {queuedBooking && (
            <div className="rounded-[14px] bg-[#E8452C]/12 border border-[#E8452C]/35 p-4 text-xs text-[#F4F4F0] space-y-1">
              <div className="font-mono text-[11px] text-[#FCA5A5]">BOOKING READY TO SYNC</div>
              <p className="font-semibold">
                {queuedBooking.referenceId} · {queuedBooking.riderName} ({queuedBooking.scooterModel})
              </p>
              <p className="text-[#D4D4D8]">
                {formatBookingDate(queuedBooking.bookingDate, queuedBooking.preferredDay)} ·{' '}
                {queuedBooking.preferredWindow} · {queuedBooking.address}
              </p>
              <p className="text-[#A1A1AA] pt-1">
                Sign in with Google below to review and confirm adding this visit to Google Calendar.
              </p>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-[12px] bg-[#E8452C]/15 border border-[#E8452C]/40 text-[#FCA5A5] px-4 py-3 text-xs"
            >
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-[12px] bg-[#1A1A20] border border-white/8 p-3.5 space-y-1">
              <div className="font-semibold text-[#F4F4F0]">In-Memory Session Token</div>
              <p className="text-[#A1A1AA]">
                Access tokens stay in memory for this session only and clear automatically on sign-out.
              </p>
            </div>
            <div className="rounded-[12px] bg-[#1A1A20] border border-white/8 p-3.5 space-y-1">
              <div className="font-semibold text-[#F4F4F0]">Pacific Time Dispatch</div>
              <p className="text-[#A1A1AA]">
                Syncs arrival windows, street addresses, and repair notes directly in Seattle time.
              </p>
            </div>
            <div className="rounded-[12px] bg-[#1A1A20] border border-white/8 p-3.5 space-y-1">
              <div className="font-semibold text-[#F4F4F0]">Confirmed Changes Only</div>
              <p className="text-[#A1A1AA]">
                Every calendar creation, event add, edit, or deletion asks for confirmation first.
              </p>
            </div>
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <GoogleSignInButton
              onClick={handleConnectGoogleCalendar}
              loading={connecting}
              label="Sign in with Google"
            />
            {queuedBooking && (
              <button
                type="button"
                onClick={() => setQueuedBooking(null)}
                className="min-h-[44px] px-4 py-2 rounded-[10px] border border-white/15 text-xs font-semibold text-[#A1A1AA] hover:text-white cursor-pointer"
              >
                Cancel Queued Booking
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Calendar Selector + Range + Actions */}
      <div className="rounded-[20px] bg-[#131316] border border-white/10 p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label
              htmlFor="google-calendar-select"
              className="block font-mono text-[10px] text-[#A1A1AA]"
            >
              GOOGLE CALENDAR
            </label>
            <select
              id="google-calendar-select"
              value={selectedCalendarId}
              disabled={loadingCalendars || calendars.length === 0}
              onChange={(e) => void handleSelectCalendarChange(e.target.value)}
              className="min-h-[40px] min-w-[230px] px-3 py-1.5 rounded-[10px] bg-[#1C1C22] border border-white/15 text-sm font-semibold text-[#F4F4F0] cursor-pointer disabled:opacity-50"
            >
              {calendars.length === 0 ? (
                <option value="">No calendars found</option>
              ) : (
                calendars.map((cal) => (
                  <option key={cal.id} value={cal.id}>
                    {cal.summary}
                    {cal.primary ? ' (Primary)' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewCalendarForm((prev) => !prev)}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] bg-[#1C1C22] hover:bg-[#27272F] border border-white/15 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#E8452C]" aria-hidden="true" />
              {showNewCalendarForm ? 'Close New Calendar' : 'New Calendar'}
            </button>

            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loadingCalendars || loadingEvents}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 disabled:opacity-50 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingCalendars || loadingEvents ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'upcoming30', label: 'Next 30 Days' },
              { id: 'upcoming90', label: 'Next 90 Days' },
              { id: 'past30', label: 'Past 30 Days' },
            ] as { id: CalendarRangeOption; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => void handleRangeChange(opt.id)}
              className={`min-h-[36px] px-3 py-1 rounded-[9px] text-xs font-semibold cursor-pointer transition-colors ${
                rangeOption === opt.id
                  ? 'bg-[#E8452C] text-white'
                  : 'bg-[#191920] text-[#A1A1AA] border border-white/10 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={handleDisconnect}
            className="min-h-[36px] px-3 py-1 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#A1A1AA] hover:text-[#F4F4F0] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Unlink className="w-3.5 h-3.5" aria-hidden="true" />
            Disconnect
          </button>
        </div>
      </div>

      {/* Inline New Secondary Calendar Form */}
      {showNewCalendarForm && (
        <form
          onSubmit={handleQueueCreateCalendar}
          className="rounded-[18px] bg-[#F4F4F0] text-[#121214] p-5 border border-black/15 grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end"
        >
          <div className="space-y-1">
            <label htmlFor="new-google-calendar-name" className="text-xs font-semibold">
              New Calendar Name
            </label>
            <input
              id="new-google-calendar-name"
              type="text"
              maxLength={120}
              value={newCalendarName}
              onChange={(e) => setNewCalendarName(e.target.value)}
              placeholder="e.g., Rain City Scooter Dispatch"
              className="w-full min-h-[42px] px-3.5 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214]"
              required
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="new-google-calendar-desc" className="text-xs font-semibold">
              Description (Optional)
            </label>
            <input
              id="new-google-calendar-desc"
              type="text"
              maxLength={300}
              value={newCalendarDesc}
              onChange={(e) => setNewCalendarDesc(e.target.value)}
              placeholder="Mobile scooter repair appointments across Seattle"
              className="w-full min-h-[42px] px-3.5 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214]"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Create Calendar
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewCalendarForm(false);
                setNewCalendarName('');
                setNewCalendarDesc('');
              }}
              className="min-h-[42px] px-3 py-2 rounded-[10px] border border-black/15 text-xs font-semibold text-[#52525B] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-[12px] bg-[#E8452C]/15 border border-[#E8452C]/40 text-[#FCA5A5] px-4 py-3 text-xs flex items-center justify-between gap-3"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            aria-label="Dismiss Google Calendar error"
            className="text-[#FCA5A5] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Create Event + Push Active Bookings */}
        <div className="lg:col-span-5 space-y-6">
          {/* Create New Event Form */}
          <form
            onSubmit={handleQueueCreateEvent}
            className="rounded-[20px] bg-[#F4F4F0] text-[#121214] p-5 sm:p-6 border border-black/10 space-y-4"
          >
            <div className="space-y-1">
              <div className="font-mono text-[10px] text-[#52525B]">NEW GOOGLE CALENDAR EVENT</div>
              <h3 className="text-lg font-semibold">
                Schedule on {selectedCalendar ? `"${selectedCalendar.summary}"` : 'Calendar'}
              </h3>
            </div>

            <div className="space-y-1">
              <label htmlFor="new-gcal-title" className="text-xs font-semibold">
                Event Title
              </label>
              <input
                id="new-gcal-title"
                type="text"
                maxLength={200}
                value={newDraft.summary}
                onChange={(e) => setNewDraft((prev) => ({ ...prev, summary: e.target.value }))}
                placeholder="e.g., Parts Pickup — Ballard Supply"
                className="w-full min-h-[42px] px-3.5 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="new-gcal-date" className="text-xs font-semibold">
                  Date (Seattle PT)
                </label>
                <input
                  id="new-gcal-date"
                  type="date"
                  value={newDraft.dateKey}
                  onChange={(e) => setNewDraft((prev) => ({ ...prev, dateKey: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214] tabular-nums"
                  required
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#27272A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDraft.allDay}
                    onChange={(e) => setNewDraft((prev) => ({ ...prev, allDay: e.target.checked }))}
                    className="w-4 h-4 accent-[#E8452C] cursor-pointer"
                  />
                  All-day event
                </label>
              </div>
            </div>

            {!newDraft.allDay && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="new-gcal-start" className="text-xs font-semibold">
                    Start Time
                  </label>
                  <input
                    id="new-gcal-start"
                    type="time"
                    value={newDraft.startTime}
                    onChange={(e) =>
                      setNewDraft((prev) => ({ ...prev, startTime: e.target.value }))
                    }
                    className="w-full min-h-[42px] px-3 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214] tabular-nums"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-gcal-end" className="text-xs font-semibold">
                    End Time
                  </label>
                  <input
                    id="new-gcal-end"
                    type="time"
                    value={newDraft.endTime}
                    onChange={(e) => setNewDraft((prev) => ({ ...prev, endTime: e.target.value }))}
                    className="w-full min-h-[42px] px-3 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214] tabular-nums"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="new-gcal-location" className="text-xs font-semibold">
                Location / Service Address (Optional)
              </label>
              <input
                id="new-gcal-location"
                type="text"
                maxLength={300}
                value={newDraft.location}
                onChange={(e) => setNewDraft((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="e.g., 1520 Pine St, Seattle, WA"
                className="w-full min-h-[42px] px-3.5 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214]"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="new-gcal-attendee" className="text-xs font-semibold">
                Attendee Email (Optional)
              </label>
              <input
                id="new-gcal-attendee"
                type="email"
                value={newDraft.attendeeEmail}
                onChange={(e) =>
                  setNewDraft((prev) => ({
                    ...prev,
                    attendeeEmail: e.target.value,
                    includeAttendee: Boolean(e.target.value.trim()),
                  }))
                }
                placeholder="rider@example.com"
                className="w-full min-h-[42px] px-3.5 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="new-gcal-desc" className="text-xs font-semibold">
                Notes / Description (Optional)
              </label>
              <textarea
                id="new-gcal-desc"
                rows={3}
                maxLength={4000}
                value={newDraft.description}
                onChange={(e) => setNewDraft((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Scooter model, parts to pack, gate instructions..."
                className="w-full px-3.5 py-2.5 rounded-[10px] bg-white border border-black/15 text-sm text-[#121214]"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedCalendar}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              Add Event to Google Calendar
            </button>
          </form>

          {/* Active Repair Bookings Quick Sync */}
          <div className="rounded-[20px] bg-[#131316] border border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-mono text-[10px] text-[#A1A1AA]">REPAIR DISPATCH BRIDGE</div>
                <h3 className="text-base font-semibold text-[#F4F4F0] inline-flex items-center gap-2">
                  <CalendarPlus className="w-4 h-4 text-[#E8452C]" aria-hidden="true" />
                  Sync Active Booking to Calendar
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                {activeBookings.length} ACTIVE
              </span>
            </div>

            {activeBookings.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">
                No pending, confirmed, or ongoing repair bookings right now.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {activeBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="rounded-[14px] bg-[#191920] border border-white/8 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-mono text-[11px] text-[#A1A1AA] flex flex-wrap items-center gap-2">
                        <span className="text-[#F4F4F0] font-semibold">{booking.referenceId}</span>
                        <span>·</span>
                        <span>{BOOKING_STATUS_LABELS[booking.status].toUpperCase()}</span>
                        <span>·</span>
                        <span>{formatBookingDate(booking.bookingDate, booking.preferredDay)}</span>
                      </div>
                      <p className="text-xs font-semibold text-[#F4F4F0] truncate">
                        {booking.riderName} — {booking.scooterModel}
                      </p>
                      <p className="text-[11px] text-[#A1A1AA] truncate">
                        {booking.preferredWindow} · {booking.address}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!selectedCalendar}
                      onClick={() => handleQueueBookingAsEvent(booking)}
                      className="min-h-[34px] px-3 py-1.5 rounded-[9px] bg-[#F4F4F0] hover:bg-white disabled:opacity-50 text-[#121214] text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      Queue Event
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Google Calendar Events List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="font-mono text-xs text-[#A1A1AA] tabular-nums">
              {visibleEvents.length} {visibleEvents.length === 1 ? 'EVENT' : 'EVENTS'} IN VIEW
              {selectedCalendar ? ` · ${selectedCalendar.summary.toUpperCase()}` : ''}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search Google Calendar events"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, address, notes..."
                className="w-full min-h-[38px] pl-9 pr-3 rounded-[10px] bg-[#141418] border border-white/12 text-xs text-[#F4F4F0] placeholder:text-[#71717A]"
              />
            </div>
          </div>

          {loadingCalendars || loadingEvents ? (
            <div className="rounded-[20px] bg-[#131316] border border-white/10 p-10 text-center space-y-3">
              <Loader2 className="w-6 h-6 animate-spin text-[#E8452C] mx-auto" aria-hidden="true" />
              <p className="font-mono text-xs text-[#A1A1AA]">SYNCING GOOGLE CALENDAR</p>
            </div>
          ) : visibleEvents.length === 0 ? (
            <div className="rounded-[20px] bg-[#131316] border border-white/10 p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#F4F4F0]">
                {searchQuery.trim()
                  ? 'No Google Calendar events match your search.'
                  : 'No events scheduled in this date window.'}
              </p>
              <p className="text-xs text-[#A1A1AA]">
                Add a new event on the left or sync an active Rain City Scooter booking into this
                calendar.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleEvents.map((event) => {
                const isEditing = editingEventId === event.id;
                const dateKey = extractEventDateKey(event);
                const timeRange = formatCalendarEventTimeRange(event);

                return (
                  <article
                    key={event.id}
                    className={`rounded-[18px] bg-[#131316] border p-4 sm:p-5 transition-colors ${
                      isEditing ? 'border-[#E8452C]/60' : 'border-white/10'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleQueueUpdateEvent(e, event)}
                        className="space-y-3"
                      >
                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-gcal-title-${event.id}`}
                            className="font-mono text-[10px] text-[#A1A1AA]"
                          >
                            EVENT TITLE
                          </label>
                          <input
                            id={`edit-gcal-title-${event.id}`}
                            type="text"
                            maxLength={200}
                            value={editDraft.summary}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, summary: e.target.value }))
                            }
                            className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#1C1C22] border border-white/15 text-sm text-[#F4F4F0]"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1">
                            <label
                              htmlFor={`edit-gcal-date-${event.id}`}
                              className="font-mono text-[10px] text-[#A1A1AA]"
                            >
                              DATE
                            </label>
                            <input
                              id={`edit-gcal-date-${event.id}`}
                              type="date"
                              value={editDraft.dateKey}
                              onChange={(e) =>
                                setEditDraft((prev) => ({ ...prev, dateKey: e.target.value }))
                              }
                              className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#1C1C22] border border-white/15 text-sm text-[#F4F4F0] tabular-nums"
                              required
                            />
                          </div>

                          {!editDraft.allDay && (
                            <>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`edit-gcal-start-${event.id}`}
                                  className="font-mono text-[10px] text-[#A1A1AA]"
                                >
                                  START TIME
                                </label>
                                <input
                                  id={`edit-gcal-start-${event.id}`}
                                  type="time"
                                  value={editDraft.startTime}
                                  onChange={(e) =>
                                    setEditDraft((prev) => ({
                                      ...prev,
                                      startTime: e.target.value,
                                    }))
                                  }
                                  className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#1C1C22] border border-white/15 text-sm text-[#F4F4F0] tabular-nums"
                                  required
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`edit-gcal-end-${event.id}`}
                                  className="font-mono text-[10px] text-[#A1A1AA]"
                                >
                                  END TIME
                                </label>
                                <input
                                  id={`edit-gcal-end-${event.id}`}
                                  type="time"
                                  value={editDraft.endTime}
                                  onChange={(e) =>
                                    setEditDraft((prev) => ({
                                      ...prev,
                                      endTime: e.target.value,
                                    }))
                                  }
                                  className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#1C1C22] border border-white/15 text-sm text-[#F4F4F0] tabular-nums"
                                  required
                                />
                              </div>
                            </>
                          )}
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editDraft.allDay}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, allDay: e.target.checked }))
                            }
                            className="w-4 h-4 accent-[#E8452C] cursor-pointer"
                          />
                          All-day event
                        </label>

                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-gcal-loc-${event.id}`}
                            className="font-mono text-[10px] text-[#A1A1AA]"
                          >
                            LOCATION
                          </label>
                          <input
                            id={`edit-gcal-loc-${event.id}`}
                            type="text"
                            maxLength={300}
                            value={editDraft.location}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, location: e.target.value }))
                            }
                            className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#1C1C22] border border-white/15 text-sm text-[#F4F4F0]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`edit-gcal-desc-${event.id}`}
                            className="font-mono text-[10px] text-[#A1A1AA]"
                          >
                            NOTES / DESCRIPTION
                          </label>
                          <textarea
                            id={`edit-gcal-desc-${event.id}`}
                            rows={4}
                            maxLength={4000}
                            value={editDraft.description}
                            onChange={(e) =>
                              setEditDraft((prev) => ({ ...prev, description: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-[10px] bg-[#1C1C22] border border-white/15 text-xs text-[#F4F4F0]"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingEventId(null)}
                            className="min-h-[36px] px-3 py-1.5 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="min-h-[36px] px-4 py-1.5 rounded-[9px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            Review & Save
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
                            <span className="text-[#E8452C] font-semibold">
                              {dateKey ? formatBookingDate(dateKey) : 'Unscheduled'}
                            </span>
                            <span className="text-[#F4F4F0] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#A1A1AA]" aria-hidden="true" />
                              {timeRange}
                            </span>
                          </div>

                          <h4 className="text-base font-semibold text-[#F4F4F0] break-words">
                            {event.summary || '(No title)'}
                          </h4>

                          {event.location && (
                            <p className="text-xs text-[#D4D4D8] inline-flex items-start gap-1.5">
                              <MapPin
                                className="w-3.5 h-3.5 text-[#E8452C] mt-0.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{event.location}</span>
                            </p>
                          )}

                          {event.attendees && event.attendees.length > 0 && (
                            <p className="text-xs text-[#A1A1AA] inline-flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {event.attendees.map((a) => a.email).join(', ')}
                              </span>
                            </p>
                          )}

                          {event.description && (
                            <p className="text-xs text-[#A1A1AA] whitespace-pre-line break-words leading-relaxed">
                              {event.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {event.htmlLink && (
                            <a
                              href={event.htmlLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${event.summary || 'event'} in Google Calendar`}
                              className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[9px] border border-white/15 text-[#A1A1AA] hover:text-white hover:border-white/30"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            aria-label={`Edit event ${event.summary || 'untitled'}`}
                            onClick={() => openEventEditor(event)}
                            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[9px] border border-white/15 text-[#A1A1AA] hover:text-white hover:border-white/30 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete event ${event.summary || 'untitled'}`}
                            onClick={() => {
                              if (!selectedCalendar) return;
                              setPendingAction({
                                type: 'delete_event',
                                calendarId: selectedCalendar.id,
                                calendarSummary: selectedCalendar.summary,
                                event,
                              });
                            }}
                            className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-[9px] border border-white/15 text-[#A1A1AA] hover:text-[#E8452C] hover:border-[#E8452C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mandatory Explicit Confirmation Modal for Every Mutating / Destructive Google Calendar Action */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => {
            if (!executingAction) setPendingAction(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-calendar-confirm-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] rounded-[20px] bg-[#F4F4F0] text-[#121214] border border-black/15 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="font-mono text-[10px] text-[#52525B] inline-flex items-center gap-1.5">
                  {pendingAction.type === 'delete_event' && (
                    <AlertTriangle className="w-3.5 h-3.5 text-[#E8452C]" aria-hidden="true" />
                  )}
                  <span>CONFIRM GOOGLE CALENDAR ACTION</span>
                </div>
                <h3 id="google-calendar-confirm-title" className="text-lg font-semibold">
                  {pendingAction.type === 'create_calendar' && 'Create new Google Calendar?'}
                  {pendingAction.type === 'create_event' &&
                    (pendingAction.sourceBookingRef
                      ? `Sync booking ${pendingAction.sourceBookingRef} to Google Calendar?`
                      : 'Add event to Google Calendar?')}
                  {pendingAction.type === 'update_event' && 'Save changes to Google Calendar event?'}
                  {pendingAction.type === 'delete_event' && 'Delete event from Google Calendar?'}
                </h3>
              </div>
              <button
                type="button"
                disabled={executingAction}
                aria-label="Close confirmation dialog"
                onClick={() => setPendingAction(null)}
                className="text-[#52525B] hover:text-[#121214] disabled:opacity-40 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-[14px] bg-white border border-black/10 p-4 text-xs text-[#27272A] space-y-2 max-h-[280px] overflow-y-auto">
              {pendingAction.type === 'create_calendar' && (
                <>
                  <p>
                    Create a new secondary Google Calendar named{' '}
                    <strong className="text-[#121214]">{pendingAction.summary}</strong> (Seattle /
                    Pacific time zone).
                  </p>
                  {pendingAction.description && (
                    <p className="text-[#52525B]">Description: {pendingAction.description}</p>
                  )}
                </>
              )}

              {(pendingAction.type === 'create_event' || pendingAction.type === 'update_event') && (
                <>
                  <p className="text-[#52525B]">
                    Calendar:{' '}
                    <strong className="text-[#121214]">{pendingAction.calendarSummary}</strong>
                  </p>
                  <p>
                    Title: <strong className="text-[#121214]">{pendingAction.draft.summary}</strong>
                  </p>
                  <p>
                    When:{' '}
                    <strong className="text-[#121214] tabular-nums">
                      {formatBookingDate(pendingAction.draft.dateKey)}{' '}
                      {pendingAction.draft.allDay
                        ? '· All day'
                        : `· ${pendingAction.draft.startTime} – ${pendingAction.draft.endTime} PT`}
                    </strong>
                  </p>
                  {pendingAction.draft.location && (
                    <p>
                      Location:{' '}
                      <strong className="text-[#121214]">{pendingAction.draft.location}</strong>
                    </p>
                  )}
                  {pendingAction.type === 'create_event' &&
                    pendingAction.draft.attendeeEmail && (
                      <label className="pt-1 flex items-center gap-2 text-xs text-[#121214] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pendingAction.draft.includeAttendee}
                          onChange={(e) =>
                            setPendingAction((prev) =>
                              prev && prev.type === 'create_event'
                                ? {
                                    ...prev,
                                    draft: {
                                      ...prev.draft,
                                      includeAttendee: e.target.checked,
                                    },
                                  }
                                : prev,
                            )
                          }
                          className="w-4 h-4 accent-[#E8452C] cursor-pointer"
                        />
                        <span>
                          Invite rider email (<strong>{pendingAction.draft.attendeeEmail}</strong>)
                          to this calendar event
                        </span>
                      </label>
                    )}
                  {pendingAction.draft.description && (
                    <div className="pt-1 border-t border-black/10">
                      <div className="font-mono text-[10px] text-[#52525B] mb-1">NOTES PREVIEW</div>
                      <p className="whitespace-pre-line text-[#3F3F46]">
                        {pendingAction.draft.description}
                      </p>
                    </div>
                  )}
                </>
              )}

              {pendingAction.type === 'delete_event' && (
                <p>
                  Permanently delete{' '}
                  <strong className="text-[#121214]">
                    {pendingAction.event.summary || 'this event'}
                  </strong>{' '}
                  from <strong className="text-[#121214]">{pendingAction.calendarSummary}</strong>.
                  This cannot be undone from the admin console.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={executingAction}
                onClick={() => setPendingAction(null)}
                className="min-h-[42px] px-4 py-2 rounded-[10px] border border-black/15 text-xs font-semibold text-[#3F3F46] hover:bg-black/5 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={executingAction}
                onClick={() => void handleExecuteConfirmedAction()}
                className={`min-h-[42px] px-5 py-2 rounded-[10px] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer transition-colors ${
                  pendingAction.type === 'delete_event'
                    ? 'bg-[#C82A14] hover:bg-[#A6210E]'
                    : 'bg-[#121214] hover:bg-[#27272A]'
                }`}
              >
                {executingAction && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                )}
                {pendingAction.type === 'delete_event' ? 'Confirm Delete' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
