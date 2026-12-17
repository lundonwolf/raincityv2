import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  AlertTriangle,
  Archive,
  BookOpen,
  Bot,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Code2,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  ALL_WEEKDAYS,
  SCOOTER_SERVICES,
  TIME_WINDOWS,
  type BookingRecord,
  type BookingStatus,
  type CodeSnippetRecord,
  type CustomerProfileRecord,
  type OperatingDay,
  type PricingType,
  type ScooterService,
  type ServiceCategory,
  type SiteSettings,
  type TimeWindow,
} from '../data/scooterData';
import { auth, BOOTSTRAPPED_ADMIN_EMAILS } from '../lib/firebase';
import {
  clearGoogleGmailAccessToken,
  clearGoogleTasksAccessToken,
  clearGoogleWorkspaceAccessToken,
  connectGoogleGmail,
  getGoogleGmailAccessToken,
  signInWithGoogleTasks,
  subscribeGoogleGmailToken,
} from '../lib/googleTasksAuth';
import {
  checkIsAdminDocument,
  deleteAdminBooking,
  deleteAdminBookingsBulk,
  deleteAdminCustomer,
  deleteCodeSnippet,
  deleteServiceItem,
  markBookingConfirmationSent,
  refreshServerSeoCache,
  saveAdminCustomer,
  saveCodeSnippet,
  saveSeoVerificationSettings,
  saveServiceItem,
  saveSiteSettings,
  seedDefaultServicesToFirestore,
  sendBookingMessage,
  subscribeAdminBlogPosts,
  subscribeAdminBookings,
  subscribeAdminCustomers,
  subscribeAdminErrorCodes,
  subscribeAdminPSettings,
  subscribeAdminPageViews,
  subscribeBookingSlots,
  syncExistingBookingSlots,
  updateAdminBooking,
  updateAdminBookingStatus,
} from '../services/firestoreService';
import type { ErrorCodeRecord } from '../utils/errorCodeDb';
import type { PSettingRecord } from '../utils/pSettingsDb';
import type { PageViewRecord } from '../utils/pageViews';
import {
  GmailApiError,
  sendBookingConfirmationViaGmail,
  sendRescheduleReminderViaGmail,
  type ConfirmationEmailApiResponse,
} from '../services/mailService';
import type { AppRoute } from '../types/routes';
import {
  formatConfirmationTimestamp,
  resolveAdminCopyEmail,
  shouldPromptAutoConfirmationEmail,
  shouldPromptRescheduleReminderEmail,
} from '../utils/bookingConfirmation';
import {
  formatBookingDate,
  getBookingDateBadgeParts,
  getTodayPacificDateKey,
  getWeekdayNameFromDateKey,
  normalizeBlackoutDates,
} from '../utils/bookingDates';
import {
  ACTIVE_BOOKING_BLOCK_KEYS,
  ALL_BOOKING_STATUSES,
  ARCHIVE_BOOKING_BLOCK_KEYS,
  BOOKING_STATUS_LABELS,
  BOOKING_STATUS_META,
  WORKFLOW_STATUS_STEPS,
  canTransitionBookingStatus,
  getBookingBlockKeyForStatus,
  getBookingSubTabForStatus,
  getStatusFiltersForSubTab,
  groupBookingsIntoDispatchBlocks,
  isActiveBookingStatus,
  isBookingBlockExpanded,
  isBookingCardExpanded,
  isClosedBookingStatus,
  reconcileStatusFilterForSubTab,
  toggleCollapseAllBlocks,
  toggleCollapsedBlockKey,
  toggleExpandAllBookings,
  toggleExpandedBookingId,
  type BookingBlockKey,
  type BookingsSubTab,
} from '../utils/bookingStatus';
import {
  buildEffectiveOccupiedSlotMap,
  findDuplicateBookingConflicts,
  isSlotOccupied,
  type BookingSlotLock,
} from '../utils/bookingSlots';
import { mapFirebaseAuthError } from '../utils/customerAuth';
import {
  deriveCustomersFromBookings,
  formatServicePrice,
  type AggregatedCustomer,
} from '../utils/repairCalculator';
import type { SeoVerificationSettings } from '../utils/seoVerification';
import type { BlogPostRecord } from '../utils/blogUtils';
import { AdminAgentPanel } from './AdminAgentPanel';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { AdminBlogPanel } from './AdminBlogPanel';
import { AdminCalendarPanel } from './AdminCalendarPanel';
import { AdminCodeSnippetsPanel } from './AdminCodeSnippetsPanel';
import { AdminImportPanel } from './AdminImportPanel';
import { AdminSiteEditor, type SiteEditorSection } from './AdminSiteEditor';
import { AdminTasksPanel } from './AdminTasksPanel';
import { BookingConfirmationModal } from './BookingConfirmationModal';
import { BookingMessagesPanel } from './BookingMessagesPanel';
import { ConfirmBookingEmailDialog } from './ConfirmBookingEmailDialog';
import { GoogleSignInButton } from './GoogleSignInButton';
import { RescheduleReminderEmailDialog } from './RescheduleReminderEmailDialog';
import { getBookingMessageKindLabel } from '../utils/bookingMessageHelpers';

interface AdminConsoleProps {
  services: ScooterService[];
  settings: SiteSettings;
  seoSettings: SeoVerificationSettings;
  codeSnippets: CodeSnippetRecord[];
  codeSnippetsFromFirestore: boolean;
  onBookingsDeleted?: (bookingIds: string[]) => void;
  onNavigate: (route: AppRoute) => void;
}

type AdminTab =
  | 'bookings'
  | 'agent'
  | 'calendar'
  | 'tasks'
  | 'analytics'
  | 'customers'
  | 'blog'
  | 'site'
  | 'snippets'
  | 'import';

const BOOKING_STATUSES: readonly BookingStatus[] = ALL_BOOKING_STATUSES;
const STATUS_LABELS: Record<BookingStatus, string> = BOOKING_STATUS_LABELS;

export function AdminConsole({
  services,
  settings,
  seoSettings,
  codeSnippets,
  codeSnippetsFromFirestore,
  onBookingsDeleted,
  onNavigate,
}: AdminConsoleProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [pendingTaskBooking, setPendingTaskBooking] = useState<BookingRecord | null>(null);
  const [pendingCalendarBooking, setPendingCalendarBooking] = useState<BookingRecord | null>(null);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [occupiedSlotLocks, setOccupiedSlotLocks] = useState<BookingSlotLock[]>([]);
  const [customers, setCustomers] = useState<CustomerProfileRecord[]>([]);
  const [adminBlogPosts, setAdminBlogPosts] = useState<BlogPostRecord[]>([]);
  const [adminErrorCodes, setAdminErrorCodes] = useState<ErrorCodeRecord[]>([]);
  const [adminPSettings, setAdminPSettings] = useState<PSettingRecord[]>([]);
  const [adminPageViews, setAdminPageViews] = useState<PageViewRecord[]>([]);
  const [dataError, setDataError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Bookings sub-tab, filter, status, confirmation, messaging & editor state
  const [bookingsSubTab, setBookingsSubTab] = useState<BookingsSubTab>('active');
  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [editingBooking, setEditingBooking] = useState<BookingRecord | null>(null);
  const [editCustomerUpdate, setEditCustomerUpdate] = useState('');
  const [confirmingBookingId, setConfirmingBookingId] = useState<string | null>(null);
  const [messagingBookingId, setMessagingBookingId] = useState<string | null>(null);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [savingConfirmation, setSavingConfirmation] = useState(false);
  const [gmailToken, setGmailToken] = useState<string | null>(null);
  const [connectingGmail, setConnectingGmail] = useState(false);
  const [collapsedBookingBlocks, setCollapsedBookingBlocks] = useState<BookingBlockKey[]>([]);
  const [expandedBookingIds, setExpandedBookingIds] = useState<string[]>([]);
  const todayDateKey = useMemo(() => getTodayPacificDateKey(), []);
  const [pendingConfirmEmailAction, setPendingConfirmEmailAction] = useState<{
    booking: BookingRecord;
    source: 'quick' | 'edit' | 'messages';
    initialCustomNote?: string;
  } | null>(null);
  const [pendingRescheduleEmailAction, setPendingRescheduleEmailAction] = useState<{
    booking: BookingRecord;
    source: 'quick' | 'edit' | 'messages';
    initialCustomNote?: string;
  } | null>(null);
  const [confirmDeleteBookingId, setConfirmDeleteBookingId] = useState<string | null>(null);
  const [selectedBookingIds, setSelectedBookingIds] = useState<string[]>([]);
  const [confirmBulkDeleteBookings, setConfirmBulkDeleteBookings] = useState(false);
  const [bulkDeletingBookings, setBulkDeletingBookings] = useState(false);
  const [savingBooking, setSavingBooking] = useState(false);

  // Customers CRM editor & deletion state
  const [customerSearch, setCustomerSearch] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<
    Omit<CustomerProfileRecord, 'updatedAtIso'> | null
  >(null);
  const [editingCustomerKey, setEditingCustomerKey] = useState<string | null>(null);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [confirmDeleteCustomerKey, setConfirmDeleteCustomerKey] = useState<string | null>(null);
  const [deletingCustomerKey, setDeletingCustomerKey] = useState<string | null>(null);
  const [selectedCustomerKeys, setSelectedCustomerKeys] = useState<string[]>([]);
  const [confirmBulkDeleteCustomers, setConfirmBulkDeleteCustomers] = useState(false);
  const [bulkDeletingCustomers, setBulkDeletingCustomers] = useState(false);

  // Site settings & service pricing editor state
  const [savingSettings, setSavingSettings] = useState(false);
  const [editingService, setEditingService] = useState<ScooterService | null>(null);
  const [editingServiceIsNew, setEditingServiceIsNew] = useState(false);
  const [includesDraftText, setIncludesDraftText] = useState('');
  const [savingService, setSavingService] = useState(false);
  const [confirmDeleteServiceId, setConfirmDeleteServiceId] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError('');
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const emailLower = (nextUser.email ?? '').toLowerCase();
      const verified = Boolean(nextUser.emailVerified);
      const isBootstrapped = verified && BOOTSTRAPPED_ADMIN_EMAILS.includes(emailLower);

      if (isBootstrapped) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      const hasAdminDoc = verified ? await checkIsAdminDocument(nextUser.uid) : false;
      setIsAdmin(hasAdminDoc);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    return subscribeGoogleGmailToken((token) => {
      setGmailToken(token);
    });
  }, []);

  // Subscribe to protected Firestore collections ONLY once verified as admin
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setBookings([]);
      setOccupiedSlotLocks([]);
      setCustomers([]);
      setAdminBlogPosts([]);
      setAdminErrorCodes([]);
      setAdminPageViews([]);
      return;
    }

    setDataError('');
    const unsubBookings = subscribeAdminBookings(
      (list) => setBookings(list),
      (err) => setDataError(err.message),
    );
    const unsubSlots = subscribeBookingSlots((slots) => setOccupiedSlotLocks(slots));
    const unsubCustomers = subscribeAdminCustomers(
      (list) => setCustomers(list),
      (err) => setDataError(err.message),
    );
    const unsubBlogPosts = subscribeAdminBlogPosts(
      (list) => setAdminBlogPosts(list),
      (err) => setDataError(err.message),
    );
    const unsubErrorCodes = subscribeAdminErrorCodes(
      (list) => setAdminErrorCodes(list),
      (err) => setDataError(err.message),
    );
    const unsubPSettings = subscribeAdminPSettings(
      (list) => setAdminPSettings(list),
      (err) => setDataError(err.message),
    );
    const unsubPageViews = subscribeAdminPageViews(
      (list) => setAdminPageViews(list),
      (err) => setDataError(err.message),
    );

    return () => {
      unsubBookings();
      unsubSlots();
      unsubCustomers();
      unsubBlogPosts();
      unsubErrorCodes();
      unsubPSettings();
      unsubPageViews();
    };
  }, [authReady, isAdmin]);

  // Automatically backfill missing /bookingSlots/{slotId} locks for existing active bookings
  useEffect(() => {
    if (!authReady || !isAdmin || bookings.length === 0) return;
    let cancelled = false;
    void syncExistingBookingSlots(bookings).then((result) => {
      if (!cancelled && result.syncedCount > 0) {
        showToast(
          `Locked ${result.syncedCount} existing active timeslot${result.syncedCount === 1 ? '' : 's'} against double-booking.`,
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, isAdmin, bookings]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(''), 4000);
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithGoogleTasks();
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleConnectGmailOnBookings = async () => {
    setConnectingGmail(true);
    setDataError('');
    try {
      const result = await connectGoogleGmail(user?.email ?? undefined);
      if (!result.accessToken) {
        setDataError(
          'Google did not grant Gmail send permission. Please approve Gmail sending in the Google popup and try again.',
        );
        return;
      }
      showToast(
        `Gmail connected for ${result.user.email ?? user?.email ?? 'your account'} — automatic booking emails are ready.`,
      );
    } catch (err) {
      setDataError(mapFirebaseAuthError(err));
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleSignOut = async () => {
    clearGoogleGmailAccessToken();
    clearGoogleTasksAccessToken();
    await signOut(auth);
    setEditingBooking(null);
    setEditingCustomer(null);
    setEditingService(null);
    setPendingTaskBooking(null);
    setPendingCalendarBooking(null);
  };

  const duplicateConflicts = useMemo(
    () => findDuplicateBookingConflicts(bookings),
    [bookings],
  );

  const conflictBookingIds = useMemo(
    () => new Set(duplicateConflicts.flatMap((c) => c.bookings.map((b) => b.id))),
    [duplicateConflicts],
  );

  const effectiveOccupiedSlots = useMemo(
    () => buildEffectiveOccupiedSlotMap(occupiedSlotLocks, bookings),
    [occupiedSlotLocks, bookings],
  );

  const editSlotConflict = useMemo(() => {
    if (!editingBooking) return false;
    if (!isActiveBookingStatus(editingBooking.status) || !editingBooking.bookingDate) return false;
    return isSlotOccupied(
      editingBooking.bookingDate,
      editingBooking.preferredWindow,
      effectiveOccupiedSlots,
      editingBooking.id,
    );
  }, [editingBooking, effectiveOccupiedSlots]);

  const allGroupedBookings = useMemo(
    () => groupBookingsIntoDispatchBlocks(bookings),
    [bookings],
  );

  const searchMatchedBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter(
      (b) =>
        b.referenceId.toLowerCase().includes(q) ||
        b.riderName.toLowerCase().includes(q) ||
        b.contactEmail.toLowerCase().includes(q) ||
        b.scooterModel.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q),
    );
  }, [bookings, bookingSearch]);

  const searchGroupedBookings = useMemo(
    () => groupBookingsIntoDispatchBlocks(searchMatchedBookings),
    [searchMatchedBookings],
  );

  const filteredBookings = useMemo(() => {
    return searchMatchedBookings.filter((b) => {
      if (getBookingSubTabForStatus(b.status) !== bookingsSubTab) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      return true;
    });
  }, [searchMatchedBookings, bookingsSubTab, statusFilter]);

  const groupedVisibleBookings = useMemo(
    () => groupBookingsIntoDispatchBlocks(filteredBookings),
    [filteredBookings],
  );

  const handleSwitchBookingsSubTab = (nextSubTab: BookingsSubTab) => {
    setBookingsSubTab(nextSubTab);
    setStatusFilter((prev) => reconcileStatusFilterForSubTab(prev, nextSubTab));
  };

  const revealBookingInBookingsTab = (booking: BookingRecord) => {
    const targetSubTab = getBookingSubTabForStatus(booking.status);
    const targetBlock = getBookingBlockKeyForStatus(booking.status);
    setBookingsSubTab(targetSubTab);
    setStatusFilter('all');
    setBookingSearch('');
    setCollapsedBookingBlocks((prev) => prev.filter((k) => k !== targetBlock));
    scrollToBookingCard(booking.id);
  };

  const scrollToBookingBlock = (blockKey: BookingBlockKey) => {
    setCollapsedBookingBlocks((prev) => prev.filter((k) => k !== blockKey));
    window.setTimeout(() => {
      const el = document.getElementById(`booking-block-${blockKey}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const aggregatedCustomers = useMemo<AggregatedCustomer[]>(() => {
    const merged = deriveCustomersFromBookings(bookings, customers);
    const q = customerSearch.trim().toLowerCase();
    if (!q) return merged;
    return merged.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.scooterModel.toLowerCase().includes(q),
    );
  }, [bookings, customers, customerSearch]);

  const persistBookingEdit = async (bookingDraft: BookingRecord, postedUpdateText: string, statusChanged: boolean) => {
    await updateAdminBooking(bookingDraft.id, {
      riderName: bookingDraft.riderName,
      contactEmail: bookingDraft.contactEmail,
      contactPhone: bookingDraft.contactPhone,
      scooterModel: bookingDraft.scooterModel,
      address: bookingDraft.address,
      bookingDate: bookingDraft.bookingDate ?? '',
      preferredDay: bookingDraft.preferredDay,
      preferredWindow: bookingDraft.preferredWindow,
      serviceIds: bookingDraft.serviceIds,
      serviceTitles: bookingDraft.serviceTitles,
      estimatedLaborLabel: bookingDraft.estimatedLaborLabel,
      estimatedMinutes: bookingDraft.estimatedMinutes,
      notes: bookingDraft.notes,
      adminNotes: bookingDraft.adminNotes,
      status: bookingDraft.status,
    });

    const autoStatusBody = statusChanged
      ? `Booking status updated to ${STATUS_LABELS[bookingDraft.status]} (${formatBookingDate(bookingDraft.bookingDate, bookingDraft.preferredDay)} · ${bookingDraft.preferredWindow}).`
      : '';
    const messageBody = postedUpdateText || autoStatusBody;

    if (messageBody && user) {
      try {
        await sendBookingMessage({
          booking: bookingDraft,
          senderUid: user.uid,
          senderRole: 'admin',
          senderName: settings.businessName,
          messageType: 'status_update',
          body: messageBody,
        });
      } catch {
        // Non-blocking: booking edits already saved
      }
    }
  };

  const handleSaveBookingEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;
    const previousBooking = bookings.find((item) => item.id === editingBooking.id);
    const statusChanged =
      Boolean(previousBooking) && previousBooking?.status !== editingBooking.status;
    const postedUpdateText = editCustomerUpdate.trim();

    if (statusChanged && shouldPromptAutoConfirmationEmail(previousBooking?.status, editingBooking.status)) {
      setPendingConfirmEmailAction({
        booking: { ...editingBooking },
        source: 'edit',
        initialCustomNote: postedUpdateText,
      });
      return;
    }

    if (statusChanged && shouldPromptRescheduleReminderEmail(previousBooking?.status, editingBooking.status)) {
      setPendingRescheduleEmailAction({
        booking: { ...editingBooking },
        source: 'edit',
        initialCustomNote: postedUpdateText,
      });
      return;
    }

    setSavingBooking(true);
    setDataError('');
    try {
      await persistBookingEdit(editingBooking, postedUpdateText, statusChanged);

      setEditingBooking(null);
      setEditCustomerUpdate('');
      showToast(
        postedUpdateText
          ? `Saved booking ${editingBooking.referenceId} & posted repair update to customer.`
          : statusChanged
            ? `Saved booking ${editingBooking.referenceId} (${STATUS_LABELS[editingBooking.status]}).`
            : `Saved booking ${editingBooking.referenceId}.`,
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update booking.');
    } finally {
      setSavingBooking(false);
    }
  };

  const applyStatusUpdateWithoutEmail = async (
    booking: BookingRecord,
    nextStatus: BookingStatus,
    customNote = '',
  ) => {
    setUpdatingStatusId(booking.id);
    setDataError('');
    try {
      await updateAdminBookingStatus(booking.id, nextStatus);
      if (user) {
        try {
          const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
          const trimmedNote = customNote.trim();
          await sendBookingMessage({
            booking,
            senderUid: user.uid,
            senderRole: 'admin',
            senderName: settings.businessName,
            messageType: 'status_update',
            body: `Booking status updated to ${STATUS_LABELS[nextStatus]} (${scheduleLabel} · ${booking.preferredWindow}).${
              trimmedNote ? `\nMechanic note: ${trimmedNote}` : ''
            }`,
          });
        } catch {
          // Non-blocking: booking status already updated
        }
      }
      showToast(`Updated ${booking.referenceId} status to ${STATUS_LABELS[nextStatus]}.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update booking status.');
      throw err;
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleQuickStatusChange = async (booking: BookingRecord, nextStatus: BookingStatus) => {
    if (!canTransitionBookingStatus(booking.status, nextStatus)) return;
    if (shouldPromptAutoConfirmationEmail(booking.status, nextStatus)) {
      setPendingConfirmEmailAction({ booking, source: 'quick' });
      return;
    }
    if (shouldPromptRescheduleReminderEmail(booking.status, nextStatus)) {
      setPendingRescheduleEmailAction({ booking, source: 'quick' });
      return;
    }
    try {
      await applyStatusUpdateWithoutEmail(booking, nextStatus);
    } catch {
      // Error surfaced via setDataError
    }
  };

  /**
   * Sends real booking confirmation emails to BOTH the rider and the shop/admin email via Gmail API,
   * records delivery metadata + Confirmed status on the booking, and posts
   * a confirmation update directly into the customer's My Account timeline.
   */
  const triggerConfirmationEmail = async (
    booking: BookingRecord,
    options: { setConfirmed: boolean; customNote: string; ownerCopyEmail?: string },
  ): Promise<ConfirmationEmailApiResponse> => {
    if (!auth.currentUser) {
      throw new Error('Admin session expired. Please sign in again.');
    }
    const gmailAccessToken = getGoogleGmailAccessToken();
    if (!gmailAccessToken) {
      throw new GmailApiError(
        'Please connect Gmail using "Sign in with Google" before sending.',
        401,
        true,
      );
    }

    const resolvedOwnerCopy =
      options.ownerCopyEmail !== undefined
        ? options.ownerCopyEmail
        : resolveAdminCopyEmail(auth.currentUser.email, settings.email);

    setSavingConfirmation(true);
    setDataError('');
    try {
      const response = await sendBookingConfirmationViaGmail({
        booking,
        settings,
        customNote: options.customNote,
        ownerCopyEmail: resolvedOwnerCopy || undefined,
        gmailAccessToken,
      });

      const recipientsSummary = response.ownerCopyTo
        ? `${response.to} & ${response.ownerCopyTo}`
        : response.to;
      const noteStamp = `[${formatConfirmationTimestamp(response.acceptedAt)}] Confirmation emails sent via ${response.provider} to ${recipientsSummary} (${response.messageId})${
        options.customNote.trim() ? `: ${options.customNote.trim()}` : ''
      }`;
      const nextAdminNotes = booking.adminNotes.trim()
        ? `${booking.adminNotes.trim()}\n${noteStamp}`
        : noteStamp;

      await markBookingConfirmationSent(booking.id, {
        status: options.setConfirmed ? 'confirmed' : undefined,
        adminNotes: nextAdminNotes,
        sentAtIso: response.acceptedAt,
        confirmationMessageId: response.messageId,
      });

      try {
        const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
        await sendBookingMessage({
          booking,
          senderUid: auth.currentUser.uid,
          senderRole: 'admin',
          senderName: settings.businessName,
          messageType: 'confirmation_email',
          body: [
            `Confirmation email sent via Gmail to ${response.to} (Ref: ${response.messageId}).`,
            `Scheduled: ${scheduleLabel} · ${booking.preferredWindow} at ${booking.address}.`,
            options.customNote.trim() ? `Mechanic note: ${options.customNote.trim()}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        });
      } catch {
        // Non-blocking: email API and booking record already succeeded
      }

      if (response.ownerCopyWarning) {
        setDataError(response.ownerCopyWarning);
      }

      showToast(
        response.ownerCopyTo
          ? `Confirmed ${booking.referenceId} — emails sent to ${response.to} & ${response.ownerCopyTo}.`
          : `Real confirmation email sent via Gmail to ${response.to}.`,
      );
      return response;
    } catch (err) {
      if (err instanceof GmailApiError && err.requiresReauth) {
        clearGoogleGmailAccessToken();
        clearGoogleWorkspaceAccessToken();
      }
      const message =
        err instanceof Error ? err.message : 'Failed to send booking confirmation email via Gmail.';
      setDataError(message);
      throw err;
    } finally {
      setSavingConfirmation(false);
    }
  };

  const triggerRescheduleReminderEmail = async (
    booking: BookingRecord,
    options: { customNote: string; ownerCopyEmail?: string },
  ): Promise<ConfirmationEmailApiResponse> => {
    if (!auth.currentUser) {
      throw new Error('Admin session expired. Please sign in again.');
    }
    const gmailAccessToken = getGoogleGmailAccessToken();
    if (!gmailAccessToken) {
      throw new GmailApiError(
        'Please connect Gmail using "Sign in with Google" before sending the reminder.',
        401,
        true,
      );
    }

    setSavingConfirmation(true);
    setDataError('');
    try {
      const response = await sendRescheduleReminderViaGmail({
        booking,
        settings,
        customNote: options.customNote,
        ownerCopyEmail: options.ownerCopyEmail,
        gmailAccessToken,
      });

      const recipientsSummary = response.ownerCopyTo
        ? `${response.to} & ${response.ownerCopyTo}`
        : response.to;
      const noteStamp = `[${formatConfirmationTimestamp(response.acceptedAt)}] Missed-appointment reschedule/cancel reminder sent via ${response.provider} to ${recipientsSummary} (${response.messageId})${
        options.customNote.trim() ? `: ${options.customNote.trim()}` : ''
      }`;
      const nextAdminNotes = booking.adminNotes.trim()
        ? `${booking.adminNotes.trim()}\n${noteStamp}`
        : noteStamp;

      await updateAdminBooking(booking.id, {
        riderName: booking.riderName,
        contactEmail: booking.contactEmail,
        contactPhone: booking.contactPhone,
        scooterModel: booking.scooterModel,
        address: booking.address,
        bookingDate: booking.bookingDate ?? '',
        preferredDay: booking.preferredDay,
        preferredWindow: booking.preferredWindow,
        serviceIds: booking.serviceIds,
        serviceTitles: booking.serviceTitles,
        estimatedLaborLabel: booking.estimatedLaborLabel,
        estimatedMinutes: booking.estimatedMinutes,
        notes: booking.notes,
        adminNotes: nextAdminNotes,
        status: 'needs_reschedule',
      });

      try {
        const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
        await sendBookingMessage({
          booking,
          senderUid: auth.currentUser.uid,
          senderRole: 'admin',
          senderName: settings.businessName,
          messageType: 'status_update',
          body: [
            `We sincerely apologize for missing your appointment on ${scheduleLabel} (${booking.preferredWindow}).`,
            'Would you like to reschedule for a new date/window, or cancel your booking? Reply here or to our email with your preference.',
            options.customNote.trim() ? `Mechanic note: ${options.customNote.trim()}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        });
      } catch {
        // Non-blocking: email and status update already succeeded
      }

      if (response.ownerCopyWarning) {
        setDataError(response.ownerCopyWarning);
      }

      showToast(
        response.ownerCopyTo
          ? `Marked ${booking.referenceId} Needs Reschedule — reminder sent to ${response.to} & ${response.ownerCopyTo}.`
          : `Marked ${booking.referenceId} Needs Reschedule — apology & reminder sent to ${response.to}.`,
      );
      return response;
    } catch (err) {
      if (err instanceof GmailApiError && err.requiresReauth) {
        clearGoogleGmailAccessToken();
        clearGoogleWorkspaceAccessToken();
      }
      const message =
        err instanceof Error ? err.message : 'Failed to send reschedule reminder email via Gmail.';
      setDataError(message);
      throw err;
    } finally {
      setSavingConfirmation(false);
    }
  };

  const handleConfirmPendingEmailSend = async (options: {
    ownerCopyEmail: string;
    customNote: string;
  }) => {
    if (!pendingConfirmEmailAction) return;
    const { booking, source } = pendingConfirmEmailAction;

    if (source === 'edit') {
      setSavingBooking(true);
      try {
        await updateAdminBooking(booking.id, {
          riderName: booking.riderName,
          contactEmail: booking.contactEmail,
          contactPhone: booking.contactPhone,
          scooterModel: booking.scooterModel,
          address: booking.address,
          bookingDate: booking.bookingDate ?? '',
          preferredDay: booking.preferredDay,
          preferredWindow: booking.preferredWindow,
          serviceIds: booking.serviceIds,
          serviceTitles: booking.serviceTitles,
          estimatedLaborLabel: booking.estimatedLaborLabel,
          estimatedMinutes: booking.estimatedMinutes,
          notes: booking.notes,
          adminNotes: booking.adminNotes,
          status: 'confirmed',
        });
      } finally {
        setSavingBooking(false);
      }
    } else if (!isActiveBookingStatus(booking.status)) {
      // Enforce strict slot-lock check before sending any confirmation email when re-activating a cancelled booking
      await updateAdminBookingStatus(booking.id, 'confirmed');
    }

    await triggerConfirmationEmail(booking, {
      setConfirmed: true,
      customNote: options.customNote,
      ownerCopyEmail: options.ownerCopyEmail,
    });

    if (source === 'edit') {
      setEditingBooking(null);
      setEditCustomerUpdate('');
    }
    setPendingConfirmEmailAction(null);
  };

  const handleConfirmPendingWithoutEmail = async (options: { customNote: string }) => {
    if (!pendingConfirmEmailAction) return;
    const { booking, source } = pendingConfirmEmailAction;

    if (source === 'edit') {
      setSavingBooking(true);
      setDataError('');
      try {
        await persistBookingEdit(booking, options.customNote.trim(), true);
        setEditingBooking(null);
        setEditCustomerUpdate('');
        showToast(`Saved booking ${booking.referenceId} (Confirmed).`);
      } catch (err) {
        setDataError(err instanceof Error ? err.message : 'Failed to update booking.');
        throw err;
      } finally {
        setSavingBooking(false);
      }
    } else {
      await applyStatusUpdateWithoutEmail(booking, 'confirmed', options.customNote);
    }

    setPendingConfirmEmailAction(null);
  };

  const handleSendPendingRescheduleReminder = async (options: {
    ownerCopyEmail?: string;
    customNote: string;
  }) => {
    if (!pendingRescheduleEmailAction) return;
    const { booking, source } = pendingRescheduleEmailAction;

    await triggerRescheduleReminderEmail(booking, {
      customNote: options.customNote,
      ownerCopyEmail: options.ownerCopyEmail,
    });

    if (source === 'edit') {
      setEditingBooking(null);
      setEditCustomerUpdate('');
    }
    setPendingRescheduleEmailAction(null);
  };

  const handleMarkPendingRescheduleWithoutEmail = async (options: { customNote: string }) => {
    if (!pendingRescheduleEmailAction) return;
    const { booking, source } = pendingRescheduleEmailAction;

    if (source === 'edit') {
      setSavingBooking(true);
      setDataError('');
      try {
        await persistBookingEdit(booking, options.customNote.trim(), true);
        setEditingBooking(null);
        setEditCustomerUpdate('');
        showToast(`Saved booking ${booking.referenceId} (Needs Reschedule).`);
      } catch (err) {
        setDataError(err instanceof Error ? err.message : 'Failed to update booking.');
        throw err;
      } finally {
        setSavingBooking(false);
      }
    } else {
      await applyStatusUpdateWithoutEmail(booking, 'needs_reschedule', options.customNote);
    }

    setPendingRescheduleEmailAction(null);
  };

  const handleRecordConfirmation = async (
    booking: BookingRecord,
    options: {
      setConfirmed: boolean;
      channel: 'email' | 'sms' | 'copy' | 'manual';
      customNote: string;
    },
  ) => {
    setSavingConfirmation(true);
    setDataError('');
    try {
      const nowIso = new Date().toISOString();
      const channelLabel =
        options.channel === 'email'
          ? 'Email confirmation opened'
          : options.channel === 'sms'
            ? 'SMS confirmation opened'
            : options.channel === 'copy'
              ? 'Confirmation message copied'
              : 'Marked confirmed';
      const noteStamp = `[${formatConfirmationTimestamp(nowIso)}] ${channelLabel}${
        options.customNote.trim() ? `: ${options.customNote.trim()}` : ''
      }`;
      const nextAdminNotes = booking.adminNotes.trim()
        ? `${booking.adminNotes.trim()}\n${noteStamp}`
        : noteStamp;

      await markBookingConfirmationSent(booking.id, {
        status: options.setConfirmed ? 'confirmed' : undefined,
        adminNotes: nextAdminNotes,
        sentAtIso: nowIso,
      });

      if (user) {
        try {
          const scheduleLabel = formatBookingDate(booking.bookingDate, booking.preferredDay);
          await sendBookingMessage({
            booking,
            senderUid: user.uid,
            senderRole: 'admin',
            senderName: settings.businessName,
            messageType: options.channel === 'manual' ? 'status_update' : 'confirmation_email',
            body: `${channelLabel} for ${scheduleLabel} (${booking.preferredWindow}).${
              options.customNote.trim() ? ` Note: ${options.customNote.trim()}` : ''
            }`,
          });
        } catch {
          // Non-blocking
        }
      }

      showToast(
        options.setConfirmed
          ? `${booking.referenceId} marked Confirmed & confirmation logged.`
          : `Confirmation logged for ${booking.referenceId}.`,
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to log booking confirmation.');
    } finally {
      setSavingConfirmation(false);
    }
  };

  const handleDeleteBooking = async (bookingId: string) => {
    try {
      await deleteAdminBooking(bookingId);
      onBookingsDeleted?.([bookingId]);
      setConfirmDeleteBookingId(null);
      setSelectedBookingIds((prev) => prev.filter((id) => id !== bookingId));
      if (editingBooking?.id === bookingId) setEditingBooking(null);
      showToast('Booking deleted.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete booking.');
    }
  };

  const toggleBookingSelection = (bookingId: string) => {
    setConfirmBulkDeleteBookings(false);
    setSelectedBookingIds((prev) =>
      prev.includes(bookingId) ? prev.filter((id) => id !== bookingId) : [...prev, bookingId],
    );
  };

  const handleToggleSelectAllVisibleBookings = () => {
    setConfirmBulkDeleteBookings(false);
    const visibleIds = filteredBookings.map((b) => b.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedBookingIds.includes(id));
    if (allSelected) {
      setSelectedBookingIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedBookingIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteBookings = async () => {
    if (selectedBookingIds.length === 0) return;
    setBulkDeletingBookings(true);
    setDataError('');
    try {
      const deletedIds = [...selectedBookingIds];
      const count = deletedIds.length;
      await deleteAdminBookingsBulk(deletedIds);
      onBookingsDeleted?.(deletedIds);
      if (editingBooking && deletedIds.includes(editingBooking.id)) {
        setEditingBooking(null);
      }
      setSelectedBookingIds([]);
      setConfirmBulkDeleteBookings(false);
      showToast(`Deleted ${count} booking${count === 1 ? '' : 's'}.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete selected bookings.');
    } finally {
      setBulkDeletingBookings(false);
    }
  };

  const handleOpenCustomerEditor = (cust: AggregatedCustomer) => {
    if (editingCustomerKey === cust.key && editingCustomer) {
      setEditingCustomer(null);
      setEditingCustomerKey(null);
      return;
    }
    setConfirmDeleteCustomerKey(null);
    setEditingCustomerKey(cust.key);
    setEditingCustomer({
      id: cust.profileId,
      name: cust.name,
      email: cust.email,
      phone: cust.phone,
      address: cust.address,
      scooterModel: cust.scooterModel,
      serialNumber: cust.serialNumber,
      mechanicNotes: cust.mechanicNotes,
    });
  };

  const handleCreateNewCustomer = () => {
    if (editingCustomerKey === '__new__' && editingCustomer) {
      setEditingCustomer(null);
      setEditingCustomerKey(null);
      return;
    }
    setEditingCustomerKey('__new__');
    setEditingCustomer({
      id: `cust-${Date.now()}`,
      name: '',
      email: '',
      phone: '',
      address: '',
      scooterModel: '',
      serialNumber: '',
      mechanicNotes: '',
    });
  };

  const handleSaveCustomer = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    if (editingCustomer.name.trim().length < 2 || !editingCustomer.email.includes('@')) {
      setDataError('Customer name and valid email address are required.');
      return;
    }
    setSavingCustomer(true);
    setDataError('');
    try {
      await saveAdminCustomer(editingCustomer);
      setEditingCustomer(null);
      setEditingCustomerKey(null);
      showToast(`Saved customer profile for ${editingCustomer.name}.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to save customer profile.');
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleDeleteCustomer = async (
    cust: AggregatedCustomer,
    mode: 'profile_only' | 'customer_and_bookings',
  ) => {
    setDeletingCustomerKey(cust.key);
    setDataError('');
    try {
      if (cust.hasSavedProfile) {
        await deleteAdminCustomer(cust.profileId);
      }
      let deletedBookingsCount = 0;
      if (mode === 'customer_and_bookings') {
        const matchingBookingIds = bookings
          .filter((b) => b.contactEmail.trim().toLowerCase() === cust.key)
          .map((b) => b.id);
        if (matchingBookingIds.length > 0) {
          await deleteAdminBookingsBulk(matchingBookingIds);
          onBookingsDeleted?.(matchingBookingIds);
          deletedBookingsCount = matchingBookingIds.length;
        }
      }
      if (
        editingCustomer &&
        (editingCustomer.id === cust.profileId ||
          editingCustomer.email.trim().toLowerCase() === cust.key ||
          editingCustomerKey === cust.key)
      ) {
        setEditingCustomer(null);
        setEditingCustomerKey(null);
      }
      setConfirmDeleteCustomerKey(null);
      setSelectedCustomerKeys((prev) => prev.filter((key) => key !== cust.key));
      if (mode === 'profile_only') {
        showToast(`Removed saved CRM profile for ${cust.name}.`);
      } else if (deletedBookingsCount > 0) {
        showToast(
          `Deleted ${cust.name} and ${deletedBookingsCount} associated booking${
            deletedBookingsCount === 1 ? '' : 's'
          }.`,
        );
      } else {
        showToast(`Deleted customer ${cust.name}.`);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete customer data.');
    } finally {
      setDeletingCustomerKey(null);
    }
  };

  const toggleCustomerSelection = (customerKey: string) => {
    setConfirmBulkDeleteCustomers(false);
    setSelectedCustomerKeys((prev) =>
      prev.includes(customerKey) ? prev.filter((k) => k !== customerKey) : [...prev, customerKey],
    );
  };

  const handleToggleSelectAllVisibleCustomers = () => {
    setConfirmBulkDeleteCustomers(false);
    const visibleKeys = aggregatedCustomers.map((c) => c.key);
    const allSelected =
      visibleKeys.length > 0 && visibleKeys.every((key) => selectedCustomerKeys.includes(key));
    if (allSelected) {
      setSelectedCustomerKeys((prev) => prev.filter((key) => !visibleKeys.includes(key)));
    } else {
      setSelectedCustomerKeys((prev) => Array.from(new Set([...prev, ...visibleKeys])));
    }
  };

  const handleBulkDeleteCustomers = async () => {
    if (selectedCustomerKeys.length === 0) return;
    setBulkDeletingCustomers(true);
    setDataError('');
    try {
      const selectedSet = new Set(selectedCustomerKeys);
      const targets = aggregatedCustomers.filter((c) => selectedSet.has(c.key));
      const profileDeletes = targets
        .filter((c) => c.hasSavedProfile)
        .map((c) => deleteAdminCustomer(c.profileId));
      await Promise.all(profileDeletes);

      const bookingIdsToDelete = bookings
        .filter((b) => selectedSet.has(b.contactEmail.trim().toLowerCase()))
        .map((b) => b.id);
      if (bookingIdsToDelete.length > 0) {
        await deleteAdminBookingsBulk(bookingIdsToDelete);
        onBookingsDeleted?.(bookingIdsToDelete);
      }

      setSelectedCustomerKeys([]);
      setConfirmBulkDeleteCustomers(false);
      setEditingCustomer(null);
      setEditingCustomerKey(null);
      showToast(
        `Deleted ${targets.length} customer${targets.length === 1 ? '' : 's'}${
          bookingIdsToDelete.length > 0
            ? ` and ${bookingIdsToDelete.length} booking${bookingIdsToDelete.length === 1 ? '' : 's'}`
            : ''
        }.`,
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete selected customers.');
    } finally {
      setBulkDeletingCustomers(false);
    }
  };

  const [siteEditorSection, setSiteEditorSection] = useState<SiteEditorSection | undefined>(
    undefined,
  );

  const handleSaveSiteSettings = async (nextSettings: SiteSettings) => {
    setSavingSettings(true);
    setDataError('');
    try {
      await saveSiteSettings(nextSettings);
      void auth.currentUser
        ?.getIdToken()
        .then((token) => refreshServerSeoCache(token))
        .catch(() => {});
      showToast('All website changes published live to Firestore.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to save site settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleToggleBlackoutDate = async (dateKey: string) => {
    const exists = settings.blackoutDates.includes(dateKey);
    const nextBlackouts = exists
      ? settings.blackoutDates.filter((d) => d !== dateKey)
      : normalizeBlackoutDates([...settings.blackoutDates, dateKey]);
    setSavingSettings(true);
    setDataError('');
    try {
      await saveSiteSettings({
        ...settings,
        blackoutDates: nextBlackouts,
      });
      showToast(
        exists
          ? `Removed blackout on ${formatBookingDate(dateKey)}.`
          : `Blackout enabled for ${formatBookingDate(dateKey)}.`,
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to update blackout date.');
    } finally {
      setSavingSettings(false);
    }
  };

  const openServiceEditor = (svc: ScooterService) => {
    if (editingService && !editingServiceIsNew && editingService.id === svc.id) {
      setEditingService(null);
      return;
    }
    setConfirmDeleteServiceId(null);
    setEditingServiceIsNew(false);
    setEditingService({ ...svc });
    setIncludesDraftText(svc.includes.join('\n'));
  };

  const openNewServiceEditor = () => {
    if (editingService && editingServiceIsNew) {
      setEditingService(null);
      setEditingServiceIsNew(false);
      return;
    }
    const nextNum = String(services.length + 1).padStart(2, '0');
    setEditingServiceIsNew(true);
    setEditingService({
      id: `custom-service-${Date.now()}`,
      index: nextNum,
      title: '',
      shortLabel: '',
      category: 'standup',
      categoryLabel: 'Stand-Up Labor',
      pricingType: 'hourly',
      price: settings.hourlyRate,
      durationMinutes: 45,
      mode: 'mobile',
      summary: '',
      includes: ['Scope confirmed before work'],
      featuredTone: 'dark',
      active: true,
      sortOrder: services.length + 1,
    });
    setIncludesDraftText('Scope confirmed before work');
  };

  const scrollToBookingCard = (bookingId: string) => {
    window.setTimeout(() => {
      const el = document.getElementById(`booking-card-${bookingId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    if (editingService.title.trim().length < 2 || editingService.summary.trim().length < 4) {
      setDataError('Service title and summary are required.');
      return;
    }
    setSavingService(true);
    setDataError('');
    try {
      const includesList = includesDraftText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await saveServiceItem({
        ...editingService,
        includes: includesList.length > 0 ? includesList : ['Scope confirmed before work'],
      });
      setEditingService(null);
      showToast(`Saved "${editingService.title}" live.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to save service item.');
    } finally {
      setSavingService(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSavingService(true);
    setDataError('');
    try {
      await seedDefaultServicesToFirestore();
      await saveSiteSettings(settings);
      showToast('Synced official raincityscooter.com pricing catalog to Firestore.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to seed defaults.');
    } finally {
      setSavingService(false);
    }
  };

  // Auth loading state
  if (!authReady) {
    return (
      <section className="py-24">
        <div className="max-w-[680px] mx-auto px-5 text-center space-y-4">
          <Loader2 className="w-7 h-7 animate-spin text-[#E8452C] mx-auto" aria-hidden="true" />
          <p className="font-mono text-xs text-[#A1A1AA]">INITIALIZING ADMIN AUTHENTICATION</p>
        </div>
      </section>
    );
  }

  // Signed-out or unauthorized gate
  if (!user || !isAdmin) {
    return (
      <section aria-labelledby="admin-gate-heading" className="py-16 sm:py-24">
        <div className="max-w-[560px] mx-auto px-5">
          <div className="hw-chassis rounded-[24px] p-6 sm:p-8 text-[#121214] border border-white/60 space-y-6">
            <div className="oled-well rounded-[14px] p-5 text-[#F4F4F0] space-y-3">
              <div className="flex items-center justify-between font-mono text-[11px] text-[#A1A1AA]">
                <span>ADMIN ACCESS GATE</span>
                <ShieldCheck className="w-4 h-4 text-[#E8452C]" aria-hidden="true" />
              </div>
              <h1 id="admin-gate-heading" className="text-2xl font-semibold text-white">
                Rain City Scooter Admin Console
              </h1>
              <p className="text-xs text-[#B4B4BC] leading-relaxed">
                Sign in with your authorized owner Google account to inspect bookings, update
                dispatch schedules, manage customer equipment profiles, and edit live site pricing.
              </p>
            </div>

            {user && !isAdmin && (
              <div
                role="alert"
                className="rounded-[12px] bg-[#E8452C]/12 border border-[#E8452C]/35 p-4 text-xs text-[#7F1D1D] space-y-2"
              >
                <p className="font-semibold">Access denied for {user.email}</p>
                <p>
                  This portal is restricted to the verified Rain City Scooter administrator account.
                </p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="underline font-semibold text-[#121214] cursor-pointer"
                >
                  Sign out and switch account
                </button>
              </div>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-[12px] bg-[#E8452C]/12 border border-[#E8452C]/35 p-3 text-xs text-[#7F1D1D]"
              >
                {authError}
              </p>
            )}

            <GoogleSignInButton
              onClick={handleGoogleSignIn}
              loading={signingIn}
              label="Sign in with Google"
              fullWidth
            />
          </div>
        </div>
      </section>
    );
  }

  const openBookingsCount = bookings.filter((b) => isActiveBookingStatus(b.status)).length;
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const ongoingBookingsCount = bookings.filter((b) => b.status === 'ongoing').length;

  return (
    <section aria-labelledby="admin-console-heading" className="py-12 sm:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 space-y-8">
        {/* Top Console Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/10 pb-6">
          <div className="space-y-2">
            <p className="font-mono text-xs text-[#A1A1AA]">
              ADMIN BACKEND · SIGNED IN AS {user.email?.toUpperCase()}
            </p>
            <h1
              id="admin-console-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]"
            >
              Operations & Site Control
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Admin sections"
              className="flex items-center gap-1 p-1.5 rounded-[14px] bg-[#141418] border border-white/10 overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: 'bookings', label: `Bookings (${bookings.length})` },
                  { id: 'agent', label: 'Shop Agent' },
                  { id: 'calendar', label: 'Calendar' },
                  { id: 'tasks', label: 'Tasks' },
                  { id: 'analytics', label: 'Analytics' },
                  { id: 'customers', label: `Customers (${aggregatedCustomers.length})` },
                  { id: 'blog', label: `Blog & Codes (${adminBlogPosts.length + adminErrorCodes.length})` },
                  { id: 'site', label: 'Site, Theme & Pricing' },
                  { id: 'snippets', label: `Snippets & SEO (${codeSnippets.length})` },
                  { id: 'import', label: 'Import Data' },
                ] as { id: AdminTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#F4F4F0] text-[#121214]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  {tab.id === 'agent' && <Bot className="w-3.5 h-3.5" aria-hidden="true" />}
                  {tab.id === 'calendar' && <Calendar className="w-3.5 h-3.5" aria-hidden="true" />}
                  {tab.id === 'tasks' && <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />}
                  {tab.id === 'blog' && <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />}
                  {tab.id === 'snippets' && <Code2 className="w-3.5 h-3.5" aria-hidden="true" />}
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[42px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-[18px] bg-[#F4F4F0] text-[#121214] p-5 border border-black/10">
            <div className="font-mono text-[11px] text-[#52525B]">ACTIVE BOOKINGS</div>
            <div className="font-dot text-3xl font-extrabold tabular-nums mt-1">
              {openBookingsCount}
            </div>
            {(pendingBookingsCount > 0 || ongoingBookingsCount > 0) && (
              <div className="font-mono text-[11px] text-[#52525B] mt-1 flex flex-wrap gap-x-2">
                {pendingBookingsCount > 0 && (
                  <span className="text-[#C82A14]">{pendingBookingsCount} PENDING</span>
                )}
                {ongoingBookingsCount > 0 && (
                  <span className="text-[#B45309]">{ongoingBookingsCount} ONGOING</span>
                )}
              </div>
            )}
          </div>
          <div className="rounded-[18px] bg-[#131316] p-5 border border-white/10">
            <div className="font-mono text-[11px] text-[#A1A1AA]">TOTAL REQUESTS</div>
            <div className="font-dot text-3xl font-extrabold tabular-nums mt-1">
              {bookings.length}
            </div>
          </div>
          <div className="rounded-[18px] bg-[#131316] p-5 border border-white/10">
            <div className="font-mono text-[11px] text-[#A1A1AA]">CUSTOMER RECORDS</div>
            <div className="font-dot text-3xl font-extrabold tabular-nums mt-1">
              {aggregatedCustomers.length}
            </div>
          </div>
          <div className="rounded-[18px] bg-[#131316] p-5 border border-white/10">
            <div className="font-mono text-[11px] text-[#A1A1AA]">LIVE LABOR RATE</div>
            <div className="font-dot text-3xl font-extrabold text-accent-soft tabular-nums mt-1">
              ${settings.hourlyRate}/hr
            </div>
          </div>
        </div>

        {/* Feedback / Error Banners */}
        {feedback && (
          <div
            role="status"
            className="rounded-[12px] bg-[#F4F4F0] text-[#121214] px-4 py-3 text-xs font-semibold flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-[#E8452C]" aria-hidden="true" />
            {feedback}
          </div>
        )}
        {dataError && (
          <div
            role="alert"
            className="rounded-[12px] bg-[#E8452C]/15 border border-[#E8452C]/40 text-[#FCA5A5] px-4 py-3 text-xs break-words"
          >
            {dataError}
          </div>
        )}

        {/* TAB 1: BOOKINGS MANAGER */}
        {activeTab === 'bookings' && (
          <div className="space-y-6">
            {/* Primary Bookings Sub-Tabs: Active Dispatch vs Completed & Cancelled */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div
                role="tablist"
                aria-label="Booking queues"
                className="inline-flex items-center gap-1.5 p-1.5 rounded-[14px] bg-[#141418] border border-white/12 self-start max-w-full overflow-x-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={bookingsSubTab === 'active'}
                  data-testid="bookings-subtab-active"
                  onClick={() => handleSwitchBookingsSubTab('active')}
                  className={`min-h-[40px] px-4 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    bookingsSubTab === 'active'
                      ? 'bg-[#E8452C] text-white shadow-sm'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Active Dispatch</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[6px] font-mono text-[10px] tabular-nums ${
                      bookingsSubTab === 'active'
                        ? 'bg-black/25 text-white'
                        : 'bg-white/8 text-[#D4D4D8]'
                    }`}
                  >
                    {allGroupedBookings.activeTotal}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bookingsSubTab === 'archive'}
                  data-testid="bookings-subtab-archive"
                  onClick={() => handleSwitchBookingsSubTab('archive')}
                  className={`min-h-[40px] px-4 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    bookingsSubTab === 'archive'
                      ? 'bg-[#F4F4F0] text-[#121214] shadow-sm'
                      : 'text-[#A1A1AA] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Completed &amp; Cancelled</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[6px] font-mono text-[10px] tabular-nums ${
                      bookingsSubTab === 'archive'
                        ? 'bg-black/10 text-[#121214]'
                        : 'bg-white/8 text-[#D4D4D8]'
                    }`}
                  >
                    {allGroupedBookings.archiveTotal}
                  </span>
                </button>
              </div>

              <div className="relative w-full lg:w-80">
                <Search
                  className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search bookings"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search ref, rider, scooter, address..."
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-[10px] bg-[#141418] border border-white/12 text-xs text-[#F4F4F0] placeholder:text-[#71717A]"
                />
              </div>
            </div>

            {/* Interactive Block Overview Strip */}
            {bookingsSubTab === 'active' ? (
              <div
                aria-label="Active dispatch block overview"
                className="grid grid-cols-1 sm:grid-cols-3 gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    scrollToBookingBlock('upcoming');
                  }}
                  className="rounded-[16px] bg-[#131318] border border-emerald-400/20 hover:border-emerald-400/45 p-4 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-emerald-300 uppercase">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      Upcoming Jobs
                    </span>
                    <span className="font-dot text-2xl font-extrabold text-white tabular-nums">
                      {searchGroupedBookings.upcoming.length}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#A1A1AA] group-hover:text-[#D4D4D8]">
                    {searchGroupedBookings.upcomingBreakdown.pending} Pending ·{' '}
                    {searchGroupedBookings.upcomingBreakdown.contacted} Contacted ·{' '}
                    {searchGroupedBookings.upcomingBreakdown.confirmed} Confirmed
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    scrollToBookingBlock('ongoing');
                  }}
                  className="rounded-[16px] bg-[#131318] border border-amber-400/25 hover:border-amber-400/50 p-4 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-amber-300 uppercase">
                      <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                      Current / Ongoing
                    </span>
                    <span className="font-dot text-2xl font-extrabold text-white tabular-nums">
                      {searchGroupedBookings.ongoing.length}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#A1A1AA] group-hover:text-[#D4D4D8]">
                    Active repairs in progress or awaiting parts
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    scrollToBookingBlock('needs_reschedule');
                  }}
                  className="rounded-[16px] bg-[#131318] border border-rose-400/25 hover:border-rose-400/50 p-4 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-rose-300 uppercase">
                      <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                      Needs Rescheduling
                    </span>
                    <span className="font-dot text-2xl font-extrabold text-white tabular-nums">
                      {searchGroupedBookings.needsReschedule.length}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#A1A1AA] group-hover:text-[#D4D4D8]">
                    Missed slots waiting on a new time or cancellation
                  </p>
                </button>
              </div>
            ) : (
              <div
                aria-label="Completed and cancelled overview"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    scrollToBookingBlock('completed');
                  }}
                  className="rounded-[16px] bg-[#131318] border border-emerald-500/20 hover:border-emerald-400/45 p-4 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-emerald-300 uppercase">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Completed Jobs
                    </span>
                    <span className="font-dot text-2xl font-extrabold text-white tabular-nums">
                      {searchGroupedBookings.completed.length}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#A1A1AA] group-hover:text-[#D4D4D8]">
                    Finished repairs closed under workmanship warranty
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    scrollToBookingBlock('cancelled');
                  }}
                  className="rounded-[16px] bg-[#131318] border border-white/12 hover:border-white/25 p-4 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-[#A1A1AA] uppercase">
                      <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                      Cancelled Jobs
                    </span>
                    <span className="font-dot text-2xl font-extrabold text-white tabular-nums">
                      {searchGroupedBookings.cancelled.length}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-[#A1A1AA] group-hover:text-[#D4D4D8]">
                    Cancelled appointments with released time slots
                  </p>
                </button>
              </div>
            )}

            {/* Scoped Status Filter Pills for the current sub-tab */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', ...getStatusFiltersForSubTab(bookingsSubTab)] as const).map((status) => {
                const count =
                  status === 'all'
                    ? bookingsSubTab === 'active'
                      ? searchGroupedBookings.activeTotal
                      : searchGroupedBookings.archiveTotal
                    : searchMatchedBookings.filter((b) => b.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`min-h-[34px] px-3 py-1 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                      statusFilter === status
                        ? 'bg-[#E8452C] text-white'
                        : 'bg-[#141418] text-[#A1A1AA] border border-white/10 hover:text-white'
                    }`}
                  >
                    <span>
                      {status === 'all'
                        ? bookingsSubTab === 'active'
                          ? 'All Active'
                          : 'All Closed'
                        : STATUS_LABELS[status]}
                    </span>
                    <span
                      className={`font-mono text-[10px] tabular-nums ${
                        statusFilter === status ? 'text-white/85' : 'text-[#71717A]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {!gmailToken && (
              <div className="rounded-[14px] bg-[#141418] border border-white/12 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#D4D4D8]">
                  <span className="font-semibold text-white">
                    Auto-Emails (Confirm &amp; Reschedule):
                  </span>{' '}
                  Connect Gmail once per session so marking a booking{' '}
                  <span className="text-emerald-300 font-semibold">Confirmed</span> emails both the
                  customer and{' '}
                  <span className="font-mono text-[#F4F4F0]">
                    {resolveAdminCopyEmail(user.email, settings.email)}
                  </span>
                  , and{' '}
                  <span className="text-rose-300 font-semibold">Needs Reschedule</span> emails a
                  missed-appointment apology &amp; reschedule/cancel reminder.
                </div>
                <GoogleSignInButton
                  onClick={handleConnectGmailOnBookings}
                  loading={connectingGmail}
                  label="Sign in with Google"
                />
              </div>
            )}

            {duplicateConflicts.length > 0 && (
              <div
                role="alert"
                data-testid="admin-duplicate-conflicts-banner"
                className="rounded-[18px] bg-[#241215] border border-[#E8452C]/55 p-5 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="w-5 h-5 text-[#FF8573] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-white">
                      Duplicate Timeslot Conflict Detected ({duplicateConflicts.length})
                    </h2>
                    <p className="text-xs text-[#E2E8F0] leading-relaxed">
                      Strict single-booking-per-slot rules are now enforced at the database level
                      and cannot be overridden. Reschedule or cancel one of the overlapping bookings
                      below to clear this existing conflict.
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {duplicateConflicts.map((conflict) => (
                    <div
                      key={conflict.slotId}
                      className="rounded-[12px] bg-[#140B0D] border border-[#E8452C]/30 p-3.5 space-y-2.5"
                    >
                      <div className="font-mono text-xs font-semibold text-[#FCA5A5]">
                        {formatBookingDate(conflict.bookingDate)} · {conflict.preferredWindow} (
                        {conflict.bookings.length} active bookings)
                      </div>
                      <div className="divide-y divide-white/10">
                        {conflict.bookings.map((cb) => (
                          <div
                            key={cb.id}
                            className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="text-[#F4F4F0]">
                              <span className="font-mono font-semibold">{cb.referenceId}</span> ·{' '}
                              <span className="font-medium">{cb.riderName}</span> ({cb.scooterModel}
                              ) ·{' '}
                              <span className={BOOKING_STATUS_META[cb.status].textColorClass}>
                                {STATUS_LABELS[cb.status]}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmingBookingId(null);
                                  setMessagingBookingId(null);
                                  setEditCustomerUpdate('');
                                  setEditingBooking({ ...cb });
                                  revealBookingInBookingsTab(cb);
                                }}
                                className="min-h-[32px] px-3 py-1 rounded-[8px] bg-[#F4F4F0] text-[#121214] hover:bg-white font-semibold cursor-pointer"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                disabled={updatingStatusId === cb.id}
                                onClick={() => handleQuickStatusChange(cb, 'cancelled')}
                                className="min-h-[32px] px-3 py-1 rounded-[8px] border border-[#E8452C]/50 text-[#FCA5A5] hover:bg-[#E8452C] hover:text-white font-semibold cursor-pointer disabled:opacity-50"
                              >
                                Cancel Booking
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {editingBooking && !filteredBookings.some((b) => b.id === editingBooking.id) && (
              <form
                onSubmit={handleSaveBookingEdit}
                className="rounded-[22px] bg-[#F4F4F0] text-[#121214] p-6 border border-black/15 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
                  <div>
                    <span className="font-mono text-xs text-[#52525B]">EDITING BOOKING</span>
                    <h2 className="text-xl font-semibold">
                      {editingBooking.referenceId} · {editingBooking.riderName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingBooking(null)}
                    className="text-xs font-semibold text-[#52525B] hover:text-[#121214] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-xs text-[#52525B]">
                  This booking is currently hidden by your active filter. Clear filters to view its
                  card, or save changes here.
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      revealBookingInBookingsTab(editingBooking);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] border border-black/15 text-xs font-semibold cursor-pointer"
                  >
                    Show Booking Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBooking(null)}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#121214] text-white text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </form>
            )}

            {filteredBookings.length === 0 ? (
              <div className="rounded-[20px] bg-[#131316] border border-white/10 p-10 text-center space-y-3">
                <p className="text-sm font-medium text-[#F4F4F0]">
                  {bookingsSubTab === 'active'
                    ? 'No active bookings match this view.'
                    : 'No completed or cancelled bookings match this view.'}
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  {bookingsSubTab === 'active'
                    ? 'Upcoming, ongoing, and needs-reschedule appointments appear here in real time.'
                    : 'Finished and cancelled jobs move here automatically once closed.'}
                </p>
                {bookingSearch.trim().length > 0 &&
                  (bookingsSubTab === 'active'
                    ? searchGroupedBookings.archiveTotal > 0
                    : searchGroupedBookings.activeTotal > 0) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSwitchBookingsSubTab(
                          bookingsSubTab === 'active' ? 'archive' : 'active',
                        )
                      }
                      className="min-h-[38px] px-4 py-2 rounded-[10px] bg-[#F4F4F0] text-[#121214] hover:bg-white text-xs font-semibold cursor-pointer"
                    >
                      View{' '}
                      {bookingsSubTab === 'active'
                        ? `${searchGroupedBookings.archiveTotal} match${searchGroupedBookings.archiveTotal === 1 ? '' : 'es'} in Completed & Cancelled`
                        : `${searchGroupedBookings.activeTotal} match${searchGroupedBookings.activeTotal === 1 ? '' : 'es'} in Active Dispatch`}
                    </button>
                  )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Bulk Selection & Expand/Collapse Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#141418] border border-white/10 px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4D4D8] cursor-pointer pr-1">
                      <input
                        type="checkbox"
                        checked={
                          filteredBookings.length > 0 &&
                          filteredBookings.every((b) => selectedBookingIds.includes(b.id))
                        }
                        onChange={handleToggleSelectAllVisibleBookings}
                        className="w-4 h-4 accent-[#E8452C] cursor-pointer"
                      />
                      Select All Visible ({filteredBookings.length})
                    </label>

                    {(() => {
                      const currentTabBlockKeys: readonly BookingBlockKey[] =
                        bookingsSubTab === 'active'
                          ? ACTIVE_BOOKING_BLOCK_KEYS
                          : ARCHIVE_BOOKING_BLOCK_KEYS;
                      const allBlocksCollapsed = currentTabBlockKeys.every((k) =>
                        collapsedBookingBlocks.includes(k),
                      );
                      const visibleIds = filteredBookings.map((b) => b.id);
                      const allCardsExpanded =
                        visibleIds.length > 0 &&
                        visibleIds.every((id) => expandedBookingIds.includes(id));

                      return (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedBookingBlocks((prev) =>
                                toggleCollapseAllBlocks(prev, currentTabBlockKeys),
                              )
                            }
                            className="min-h-[32px] px-2.5 py-1 rounded-[8px] border border-white/12 bg-[#1A1A22] hover:bg-white/10 text-xs font-semibold text-[#D4D4D8] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            {allBlocksCollapsed ? (
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {allBlocksCollapsed ? 'Expand All Blocks' : 'Collapse All Blocks'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBookingIds((prev) =>
                                toggleExpandAllBookings(prev, visibleIds),
                              )
                            }
                            className="min-h-[32px] px-2.5 py-1 rounded-[8px] border border-white/12 bg-[#1A1A22] hover:bg-white/10 text-xs font-semibold text-[#D4D4D8] hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            {allCardsExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {allCardsExpanded ? 'Collapse All Cards' : 'Expand All Cards'}
                          </button>
                        </>
                      );
                    })()}
                  </div>

                  {selectedBookingIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#A1A1AA]">
                        {selectedBookingIds.length} SELECTED
                      </span>
                      {confirmBulkDeleteBookings ? (
                        <>
                          <button
                            type="button"
                            disabled={bulkDeletingBookings}
                            onClick={handleBulkDeleteBookings}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            {bulkDeletingBookings
                              ? 'Deleting...'
                              : `Confirm Delete (${selectedBookingIds.length})`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDeleteBookings(false)}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDeleteBookings(true)}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] bg-[#E8452C]/15 border border-[#E8452C]/40 text-[#FCA5A5] hover:bg-[#E8452C] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete Selected ({selectedBookingIds.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedBookingIds([])}
                            className="min-h-[34px] px-2.5 py-1 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {(() => {
                  const forcedExpandedBlocks: BookingBlockKey[] = [];
                  for (const activeId of [
                    editingBooking?.id,
                    confirmingBookingId,
                    messagingBookingId,
                  ]) {
                    if (!activeId) continue;
                    const match = filteredBookings.find((item) => item.id === activeId);
                    if (match) {
                      forcedExpandedBlocks.push(getBookingBlockKeyForStatus(match.status));
                    }
                  }
                  if (statusFilter !== 'all') {
                    forcedExpandedBlocks.push(getBookingBlockKeyForStatus(statusFilter));
                  }

                  const renderBookingCard = (b: BookingRecord) => {
                  const isUpdatingThis = updatingStatusId === b.id;
                  const isConfirmOpen = confirmingBookingId === b.id;
                  const isMessagesOpen = messagingBookingId === b.id;
                  const isEditingThis = editingBooking?.id === b.id;
                  const isSelected = selectedBookingIds.includes(b.id);
                  const isExpanded = isBookingCardExpanded(b.id, expandedBookingIds, [
                    editingBooking?.id,
                    confirmingBookingId,
                    messagingBookingId,
                  ]);
                  const sentLabel = formatConfirmationTimestamp(b.confirmationSentAt);
                  const dateBadge = getBookingDateBadgeParts(
                    b.bookingDate,
                    b.preferredDay,
                    todayDateKey,
                    { isClosed: isClosedBookingStatus(b.status) },
                  );
                  const dateHeaderBarClass =
                    dateBadge.relativeTag === 'TODAY'
                      ? 'bg-[#E8452C] text-white'
                      : dateBadge.relativeTag === 'TOMORROW'
                        ? 'bg-amber-400 text-[#121214]'
                        : dateBadge.relativeTag === 'PAST DUE'
                          ? 'bg-rose-500 text-white'
                          : dateBadge.hasExactDate
                            ? 'bg-[#F4F4F0] text-[#121214]'
                            : 'bg-amber-500/25 text-amber-200';
                  return (
                    <div key={b.id} id={`booking-card-${b.id}`} className="space-y-3">
                      <article
                        data-testid={`booking-card-${b.id}`}
                        data-expanded={isExpanded ? 'true' : 'false'}
                        className={`rounded-[18px] bg-[#131316] border transition-colors overflow-hidden ${
                          isEditingThis || isSelected
                            ? 'border-[#E8452C]/65'
                            : dateBadge.relativeTag === 'TODAY'
                              ? 'border-[#E8452C]/45'
                              : 'border-white/10'
                        }`}
                      >
                        {/* Always-Visible Compact Summary Header with Super-Obvious Date Tile */}
                        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              aria-label={`Select booking ${b.referenceId}`}
                              checked={isSelected}
                              onChange={() => toggleBookingSelection(b.id)}
                              className="w-4 h-4 mt-1 sm:mt-0 accent-[#E8452C] shrink-0 cursor-pointer"
                            />

                            {/* Clickable Summary Disclosure Button */}
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={`booking-details-${b.id}`}
                              onClick={() =>
                                setExpandedBookingIds((prev) =>
                                  toggleExpandedBookingId(prev, b.id),
                                )
                              }
                              className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0 flex-1 text-left group cursor-pointer"
                            >
                              {/* Prominent Calendar Tear-Off Date Tile */}
                              <div
                                className={`w-[74px] sm:w-[82px] shrink-0 rounded-[12px] overflow-hidden border text-center shadow-sm ${
                                  dateBadge.relativeTag === 'TODAY'
                                    ? 'border-[#E8452C] bg-[#1C1214]'
                                    : dateBadge.relativeTag === 'PAST DUE'
                                      ? 'border-rose-500/60 bg-[#1B1115]'
                                      : 'border-white/15 bg-[#1A1A22]'
                                }`}
                              >
                                <div
                                  className={`px-1.5 py-1 font-mono text-[10px] font-bold tracking-wider uppercase ${dateHeaderBarClass}`}
                                >
                                  {dateBadge.hasExactDate
                                    ? `${dateBadge.weekdayShort} · ${dateBadge.monthShort}`
                                    : dateBadge.monthShort}
                                </div>
                                <div className="py-1.5 px-1">
                                  <div className="font-dot text-2xl sm:text-[26px] leading-none font-extrabold text-white tabular-nums">
                                    {dateBadge.dayNumber}
                                  </div>
                                  <div className="font-mono text-[9px] font-semibold tracking-wider mt-1 uppercase text-[#A1A1AA]">
                                    {dateBadge.relativeTag ? (
                                      <span
                                        className={
                                          dateBadge.relativeTag === 'TODAY'
                                            ? 'text-[#FF8573]'
                                            : dateBadge.relativeTag === 'TOMORROW'
                                              ? 'text-amber-300'
                                              : 'text-rose-300'
                                        }
                                      >
                                        {dateBadge.relativeTag}
                                      </span>
                                    ) : dateBadge.hasExactDate ? (
                                      dateBadge.year
                                    ) : (
                                      dateBadge.weekdayShort
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* High-Contrast Date + Time + Rider Summary */}
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                  <span className="text-sm sm:text-base font-bold text-white tracking-tight">
                                    {dateBadge.fullDateLabel}
                                  </span>
                                  <span className="font-mono text-xs sm:text-[13px] font-semibold text-[#FDE68A] bg-amber-400/12 border border-amber-400/30 px-2 py-0.5 rounded-[6px] tabular-nums">
                                    {b.preferredWindow}
                                  </span>
                                  {dateBadge.relativeTag && (
                                    <span
                                      className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-[6px] ${
                                        dateBadge.relativeTag === 'TODAY'
                                          ? 'bg-[#E8452C] text-white'
                                          : dateBadge.relativeTag === 'TOMORROW'
                                            ? 'bg-amber-400 text-[#121214]'
                                            : 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                                      }`}
                                    >
                                      {dateBadge.relativeTag}
                                    </span>
                                  )}
                                  {conflictBookingIds.has(b.id) && (
                                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-[6px] bg-[#E8452C]/25 border border-[#E8452C]/60 text-[#FCA5A5] font-semibold">
                                      DUPLICATE SLOT CONFLICT
                                    </span>
                                  )}
                                </div>

                                <div className="text-sm sm:text-base font-semibold text-[#E4E4E7] group-hover:text-white transition-colors truncate">
                                  {b.riderName} · {b.scooterModel}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#A1A1AA]">
                                  <span className="text-[#F4F4F0] font-semibold">
                                    {b.referenceId}
                                  </span>
                                  <span
                                    className={`font-semibold inline-flex items-center gap-1.5 ${BOOKING_STATUS_META[b.status].textColorClass}`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${BOOKING_STATUS_META[b.status].dotColorClass}`}
                                      aria-hidden="true"
                                    />
                                    {STATUS_LABELS[b.status].toUpperCase()}
                                  </span>
                                  <span className="text-[#F4F4F0] tabular-nums">
                                    {b.estimatedLaborLabel}
                                  </span>
                                  {sentLabel && (
                                    <span className="text-emerald-400">
                                      · CONFIRMED {sentLabel.toUpperCase()}
                                    </span>
                                  )}
                                  {!isExpanded && b.serviceTitles.length > 0 && (
                                    <span className="truncate max-w-[260px] text-[#A1A1AA]">
                                      · {b.serviceTitles.join(', ')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>
                          </div>

                          {/* Right Controls Always Accessible (Quick Status + Expand/Collapse Toggle) */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-7 lg:pl-0">
                            <label className="sr-only" htmlFor={`status-${b.id}`}>
                              Status for {b.referenceId}
                            </label>
                            <select
                              id={`status-${b.id}`}
                              disabled={isUpdatingThis}
                              value={b.status}
                              onChange={(e) =>
                                handleQuickStatusChange(b, e.target.value as BookingStatus)
                              }
                              className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-[#1C1C22] border border-white/15 text-[#F4F4F0] text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {BOOKING_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  Status: {STATUS_LABELS[st]}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={`booking-details-${b.id}`}
                              aria-label={
                                isExpanded
                                  ? `Collapse booking ${b.referenceId}`
                                  : `Expand booking ${b.referenceId}`
                              }
                              onClick={() =>
                                setExpandedBookingIds((prev) =>
                                  toggleExpandedBookingId(prev, b.id),
                                )
                              }
                              className="min-h-[38px] px-3 py-1.5 rounded-[10px] border border-white/15 bg-[#191920] hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              {isExpanded ? (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                                  Collapse
                                </>
                              ) : (
                                <>
                                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                                  Details
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Collapsible Booking Details & Full Action Drawer */}
                        {isExpanded && (
                          <div
                            id={`booking-details-${b.id}`}
                            className="border-t border-white/10 bg-[#0F0F13]/85 px-4 sm:px-5 py-4 space-y-4"
                          >
                            <div className="text-xs text-[#A1A1AA] space-y-1">
                              <p className="text-[#E4E4E7]">
                                {b.contactPhone} · {b.contactEmail} · {b.address}
                              </p>
                              <p className="text-[#D4D4D8]">
                                Services: {b.serviceTitles.join(', ')}
                              </p>
                              {b.notes && <p className="text-[#A1A1AA]">Rider note: {b.notes}</p>}
                              {b.adminNotes && (
                                <p className="text-[#4A82E8] whitespace-pre-line">
                                  Mechanic note: {b.adminNotes}
                                </p>
                              )}
                            </div>

                            {/* 1-Click Lifecycle Transition Strip: Pending -> Contacted -> Confirmed -> Ongoing -> Completed + Needs Reschedule */}
                            <div
                              role="group"
                              aria-label={`Transition status for ${b.referenceId}`}
                              className="flex flex-wrap items-center gap-1.5"
                            >
                              {WORKFLOW_STATUS_STEPS.map((step) => {
                                const isCurrent = b.status === step;
                                const activeClasses =
                                  step === 'contacted'
                                    ? 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                                    : step === 'confirmed'
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                                      : step === 'ongoing'
                                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                                        : step === 'completed'
                                          ? 'bg-white/15 text-[#F4F4F0] border-white/35'
                                          : 'bg-[#E8452C]/22 text-[#FCA5A5] border-[#E8452C]/55';
                                return (
                                  <button
                                    key={step}
                                    type="button"
                                    disabled={isUpdatingThis || isCurrent}
                                    aria-pressed={isCurrent}
                                    onClick={() => handleQuickStatusChange(b, step)}
                                    className={`min-h-[30px] px-2.5 py-0.5 rounded-[7px] border font-mono text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                      isCurrent
                                        ? `${activeClasses} cursor-default`
                                        : 'bg-[#191920] border-white/10 text-[#A1A1AA] hover:text-white hover:border-white/30 cursor-pointer disabled:opacity-50'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isCurrent
                                          ? BOOKING_STATUS_META[step].dotColorClass
                                          : 'bg-white/25'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    {STATUS_LABELS[step]}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                disabled={isUpdatingThis || b.status === 'needs_reschedule'}
                                aria-pressed={b.status === 'needs_reschedule'}
                                onClick={() => handleQuickStatusChange(b, 'needs_reschedule')}
                                className={`min-h-[30px] px-2.5 py-0.5 rounded-[7px] border font-mono text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                  b.status === 'needs_reschedule'
                                    ? 'bg-rose-500/20 text-rose-200 border-rose-400/55 cursor-default'
                                    : 'bg-[#191920] border-rose-400/25 text-rose-300/85 hover:text-rose-100 hover:border-rose-400/60 cursor-pointer disabled:opacity-50'
                                }`}
                              >
                                <CalendarClock className="w-3 h-3" aria-hidden="true" />
                                Needs Reschedule
                              </button>
                            </div>

                            {/* Full Action Buttons Row */}
                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/8">
                              {/* Send Confirmation Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBooking(null);
                                  setMessagingBookingId(null);
                                  setConfirmingBookingId(isConfirmOpen ? null : b.id);
                                }}
                                className={`min-h-[38px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isConfirmOpen
                                    ? 'bg-white text-[#121214]'
                                    : b.status === 'pending' || !b.confirmationSentAt
                                      ? 'bg-[#E8452C] hover:bg-[#D53A22] text-white'
                                      : 'border border-white/15 text-[#F4F4F0] hover:bg-white/10'
                                }`}
                              >
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                {isConfirmOpen
                                  ? 'Close Composer'
                                  : b.confirmationSentAt
                                    ? 'Resend Confirmation'
                                    : 'Send Confirmation'}
                              </button>

                              {/* Customer Updates & Chat Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBooking(null);
                                  setConfirmingBookingId(null);
                                  setMessagingBookingId(isMessagesOpen ? null : b.id);
                                }}
                                className={`min-h-[38px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isMessagesOpen
                                    ? 'bg-white text-[#121214]'
                                    : 'border border-white/15 text-[#F4F4F0] hover:bg-white/10'
                                }`}
                              >
                                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                {isMessagesOpen ? 'Hide Updates' : 'Updates & Chat'}
                              </button>

                              {/* Add to Google Tasks Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingTaskBooking(b);
                                  setActiveTab('tasks');
                                }}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] border border-white/15 text-[#F4F4F0] hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <CheckSquare
                                  className="w-3.5 h-3.5 text-[#E8452C]"
                                  aria-hidden="true"
                                />
                                Add to Tasks
                              </button>

                              {/* Add to Google Calendar Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setPendingCalendarBooking(b);
                                  setActiveTab('calendar');
                                }}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] border border-white/15 text-[#F4F4F0] hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <CalendarPlus
                                  className="w-3.5 h-3.5 text-[#E8452C]"
                                  aria-hidden="true"
                                />
                                Add to Calendar
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmingBookingId(null);
                                  setMessagingBookingId(null);
                                  setEditCustomerUpdate('');
                                  setEditingBooking(isEditingThis ? null : { ...b });
                                }}
                                className={`min-h-[38px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                                  isEditingThis
                                    ? 'bg-white text-[#121214] ring-2 ring-[#E8452C]/50'
                                    : 'bg-[#F4F4F0] text-[#121214] hover:bg-white'
                                }`}
                              >
                                {isEditingThis ? 'Close Editor' : 'Edit Details'}
                              </button>

                              {confirmDeleteBookingId === b.id ? (
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBooking(b.id)}
                                    className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-[#E8452C] text-white text-xs font-semibold cursor-pointer"
                                  >
                                    Confirm Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteBookingId(null)}
                                    className="min-h-[38px] px-2.5 py-1.5 rounded-[10px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Delete booking ${b.referenceId}`}
                                  onClick={() => setConfirmDeleteBookingId(b.id)}
                                  className="min-h-[38px] min-w-[38px] ml-auto inline-flex items-center justify-center rounded-[10px] border border-white/15 text-[#A1A1AA] hover:text-[#E8452C] hover:border-[#E8452C] cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </article>

                      {isEditingThis && editingBooking && (
                        <form
                          onSubmit={handleSaveBookingEdit}
                          className="rounded-[20px] bg-[#F4F4F0] text-[#121214] p-5 sm:p-6 border border-black/15 space-y-5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-3">
                            <div>
                              <span className="font-mono text-xs text-[#52525B]">
                                EDITING BOOKING
                              </span>
                              <h2 className="text-lg font-semibold">
                                {editingBooking.referenceId} · {editingBooking.riderName}
                              </h2>
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditingBooking(null)}
                              className="text-xs font-semibold text-[#52525B] hover:text-[#121214] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                            <div className="space-y-1">
                              <label htmlFor={`edit-status-${b.id}`} className="text-xs font-semibold">
                                Status
                              </label>
                              <select
                                id={`edit-status-${b.id}`}
                                value={editingBooking.status}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    status: e.target.value as BookingStatus,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              >
                                {BOOKING_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-booking-date-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Appointment Date
                              </label>
                              <input
                                id={`edit-booking-date-${b.id}`}
                                type="date"
                                value={editingBooking.bookingDate ?? ''}
                                onChange={(e) => {
                                  const nextDate = e.target.value;
                                  const derivedDay = nextDate
                                    ? (getWeekdayNameFromDateKey(nextDate) as OperatingDay | null)
                                    : null;
                                  setEditingBooking({
                                    ...editingBooking,
                                    bookingDate: nextDate || undefined,
                                    preferredDay: derivedDay ?? editingBooking.preferredDay,
                                  });
                                }}
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm tabular-nums"
                              />
                            </div>

                            <div className="space-y-1">
                              <label htmlFor={`edit-day-${b.id}`} className="text-xs font-semibold">
                                Scheduled Day
                              </label>
                              <select
                                id={`edit-day-${b.id}`}
                                value={editingBooking.preferredDay}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    preferredDay: e.target.value as OperatingDay,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              >
                                {ALL_WEEKDAYS.map((day) => (
                                  <option key={day} value={day}>
                                    {day}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label htmlFor={`edit-window-${b.id}`} className="text-xs font-semibold">
                                Time Window (1 Booking Max)
                              </label>
                              <select
                                id={`edit-window-${b.id}`}
                                value={editingBooking.preferredWindow}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    preferredWindow: e.target.value as TimeWindow,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              >
                                {Array.from(
                                  new Set([
                                    ...(settings.bookingTimeSlots.length > 0
                                      ? settings.bookingTimeSlots
                                      : [...TIME_WINDOWS]),
                                    editingBooking.preferredWindow,
                                  ]),
                                )
                                  .filter(Boolean)
                                  .map((slot) => {
                                    const takenByOther =
                                      isActiveBookingStatus(editingBooking.status) &&
                                      Boolean(editingBooking.bookingDate) &&
                                      isSlotOccupied(
                                        editingBooking.bookingDate,
                                        slot,
                                        effectiveOccupiedSlots,
                                        editingBooking.id,
                                      );
                                    return (
                                      <option key={slot} value={slot} disabled={takenByOther}>
                                        {takenByOther ? `${slot} — Booked (Unavailable)` : slot}
                                      </option>
                                    );
                                  })}
                              </select>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-estimate-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Quoted Labor Label
                              </label>
                              <input
                                id={`edit-estimate-${b.id}`}
                                type="text"
                                value={editingBooking.estimatedLaborLabel}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    estimatedLaborLabel: e.target.value,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-contact-email-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Rider Contact Email
                              </label>
                              <input
                                id={`edit-contact-email-${b.id}`}
                                type="email"
                                value={editingBooking.contactEmail}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    contactEmail: e.target.value,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-contact-phone-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Rider Phone
                              </label>
                              <input
                                id={`edit-contact-phone-${b.id}`}
                                type="tel"
                                value={editingBooking.contactPhone}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    contactPhone: e.target.value,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-address-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Service Address
                              </label>
                              <input
                                id={`edit-address-${b.id}`}
                                type="text"
                                value={editingBooking.address}
                                onChange={(e) =>
                                  setEditingBooking({ ...editingBooking, address: e.target.value })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-scooter-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Scooter Model
                              </label>
                              <input
                                id={`edit-scooter-${b.id}`}
                                type="text"
                                value={editingBooking.scooterModel}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    scooterModel: e.target.value,
                                  })
                                }
                                className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-admin-notes-${b.id}`}
                                className="text-xs font-semibold"
                              >
                                Internal Mechanic Notes (Private — Admin Only)
                              </label>
                              <textarea
                                id={`edit-admin-notes-${b.id}`}
                                rows={3}
                                value={editingBooking.adminNotes}
                                onChange={(e) =>
                                  setEditingBooking({
                                    ...editingBooking,
                                    adminNotes: e.target.value,
                                  })
                                }
                                placeholder="Private parts cost, torque specs, diagnostic findings..."
                                className="w-full p-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`edit-customer-update-${b.id}`}
                                className="text-xs font-semibold text-[#C82A14]"
                              >
                                Post Scooter Repair Update to Customer (Optional — Live in My
                                Account)
                              </label>
                              <textarea
                                id={`edit-customer-update-${b.id}`}
                                rows={3}
                                maxLength={1500}
                                value={editCustomerUpdate}
                                onChange={(e) => setEditCustomerUpdate(e.target.value)}
                                placeholder="e.g. Replaced rear inner tube, adjusted rear brake caliper, waiting on replacement throttle..."
                                className="w-full p-3 rounded-[10px] bg-white border border-[#E8452C]/35 text-sm"
                              />
                            </div>
                          </div>

                          {editSlotConflict && (
                            <p
                              role="alert"
                              className="rounded-[10px] bg-[#FEE2E2] border border-[#DC2626]/40 px-3.5 py-2.5 text-xs font-medium text-[#991B1B]"
                            >
                              This date and arrival window is already reserved by another active
                              booking. Pick an open date or time window (or set status to Cancelled
                              / Completed) — strict single-booking rules cannot be overridden.
                            </p>
                          )}

                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBooking(null);
                                setEditCustomerUpdate('');
                              }}
                              className="min-h-[40px] px-4 py-2 rounded-[10px] border border-black/15 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingBooking || editSlotConflict}
                              className="min-h-[40px] px-5 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" aria-hidden="true" />
                              {savingBooking
                                ? 'Saving...'
                                : editSlotConflict
                                  ? 'Slot Already Booked'
                                  : editCustomerUpdate.trim()
                                    ? 'Save & Post Repair Update'
                                    : 'Save Changes'}
                            </button>
                          </div>
                        </form>
                      )}

                      {isConfirmOpen && (
                        <BookingConfirmationModal
                          booking={b}
                          settings={settings}
                          adminEmail={user.email ?? ''}
                          saving={savingConfirmation}
                          onClose={() => setConfirmingBookingId(null)}
                          onTriggerConfirmationEmail={triggerConfirmationEmail}
                          onRecordConfirmation={handleRecordConfirmation}
                        />
                      )}

                      {isMessagesOpen && (
                        <BookingMessagesPanel
                          booking={b}
                          viewerRole="admin"
                          viewerUid={user.uid}
                          viewerEmail={user.email ?? ''}
                          viewerName={settings.businessName}
                          businessName={settings.businessName}
                          surface="light"
                          onUpdateStatus={async (nextStatus) => {
                            if (shouldPromptAutoConfirmationEmail(b.status, nextStatus)) {
                              setPendingConfirmEmailAction({ booking: b, source: 'messages' });
                              return;
                            }
                            if (shouldPromptRescheduleReminderEmail(b.status, nextStatus)) {
                              setPendingRescheduleEmailAction({ booking: b, source: 'messages' });
                              return;
                            }
                            await updateAdminBookingStatus(b.id, nextStatus);
                            showToast(
                              `Updated ${b.referenceId} status to ${STATUS_LABELS[nextStatus]}.`,
                            );
                          }}
                          onMessageDeleted={(deletedMsg) => {
                            const kind = getBookingMessageKindLabel(deletedMsg.messageType);
                            showToast(`Deleted ${kind} from ${b.referenceId}.`);
                          }}
                        />
                      )}
                    </div>
                  );
                  };

                  const renderCollapsibleBlock = ({
                    blockKey,
                    title,
                    subtitle,
                    emptyText,
                    items,
                    borderClass,
                    headerBgClass,
                    iconBadgeClass,
                    countBadgeClass,
                    icon,
                  }: {
                    blockKey: BookingBlockKey;
                    title: string;
                    subtitle: string;
                    emptyText: string;
                    items: BookingRecord[];
                    borderClass: string;
                    headerBgClass: string;
                    iconBadgeClass: string;
                    countBadgeClass: string;
                    icon: React.ReactNode;
                  }) => {
                    const isBlockOpen = isBookingBlockExpanded(
                      blockKey,
                      collapsedBookingBlocks,
                      forcedExpandedBlocks,
                    );
                    const blockPanelId = `booking-block-panel-${blockKey}`;
                    const blockBookingIds = items.map((item) => item.id);
                    const allBlockCardsExpanded =
                      blockBookingIds.length > 0 &&
                      blockBookingIds.every((id) => expandedBookingIds.includes(id));

                    return (
                      <section
                        key={blockKey}
                        id={`booking-block-${blockKey}`}
                        aria-label={title}
                        data-testid={`booking-block-${blockKey}`}
                        className={`rounded-[20px] bg-[#101014] border overflow-hidden scroll-mt-6 ${borderClass}`}
                      >
                        <div
                          className={`flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 ${headerBgClass}`}
                        >
                          <button
                            type="button"
                            aria-expanded={isBlockOpen}
                            aria-controls={blockPanelId}
                            onClick={() =>
                              setCollapsedBookingBlocks((prev) =>
                                toggleCollapsedBlockKey(prev, blockKey),
                              )
                            }
                            className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer group"
                          >
                            <span className="shrink-0 text-[#A1A1AA] group-hover:text-white transition-colors">
                              {isBlockOpen ? (
                                <ChevronDown className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <ChevronRight className="w-4 h-4" aria-hidden="true" />
                              )}
                            </span>
                            <span
                              className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 ${iconBadgeClass}`}
                            >
                              {icon}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-sm sm:text-base font-semibold text-[#F4F4F0] tracking-tight">
                                  {title}
                                </h2>
                                <span
                                  className={`px-2 py-0.5 rounded-[7px] font-mono text-[11px] font-bold tabular-nums ${countBadgeClass}`}
                                >
                                  {items.length}
                                </span>
                              </div>
                              <p className="font-mono text-[11px] text-[#A1A1AA] truncate">
                                {subtitle}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            {isBlockOpen && items.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedBookingIds((prev) =>
                                    toggleExpandAllBookings(prev, blockBookingIds),
                                  )
                                }
                                className="min-h-[30px] px-2.5 py-1 rounded-[8px] border border-white/12 bg-black/25 hover:bg-white/10 text-[11px] font-semibold text-[#D4D4D8] hover:text-white transition-colors cursor-pointer"
                              >
                                {allBlockCardsExpanded ? 'Collapse Cards' : 'Expand Cards'}
                              </button>
                            )}
                            <button
                              type="button"
                              aria-expanded={isBlockOpen}
                              aria-controls={blockPanelId}
                              onClick={() =>
                                setCollapsedBookingBlocks((prev) =>
                                  toggleCollapsedBlockKey(prev, blockKey),
                                )
                              }
                              className="min-h-[30px] px-2.5 py-1 rounded-[8px] border border-white/12 bg-black/25 hover:bg-white/10 font-mono text-[11px] font-semibold text-[#F4F4F0] transition-colors cursor-pointer"
                            >
                              {isBlockOpen ? 'Hide' : 'Show'}
                            </button>
                          </div>
                        </div>

                        {isBlockOpen && (
                          <div
                            id={blockPanelId}
                            className="border-t border-white/10 p-3.5 sm:p-4 space-y-3 bg-[#0C0C0F]/65"
                          >
                            {items.length > 0 ? (
                              items.map(renderBookingCard)
                            ) : (
                              <p className="py-4 text-center text-xs text-[#71717A]">{emptyText}</p>
                            )}
                          </div>
                        )}
                      </section>
                    );
                  };

                  if (bookingsSubTab === 'active') {
                    const showUpcoming =
                      statusFilter === 'all' ||
                      statusFilter === 'pending' ||
                      statusFilter === 'contacted' ||
                      statusFilter === 'confirmed';
                    const showOngoing = statusFilter === 'all' || statusFilter === 'ongoing';
                    const showReschedule =
                      statusFilter === 'all' || statusFilter === 'needs_reschedule';

                    return (
                      <div className="space-y-5">
                        {showUpcoming &&
                          renderCollapsibleBlock({
                            blockKey: 'upcoming',
                            title: 'Upcoming Jobs',
                            subtitle: `${groupedVisibleBookings.upcomingBreakdown.pending} Pending · ${groupedVisibleBookings.upcomingBreakdown.contacted} Contacted · ${groupedVisibleBookings.upcomingBreakdown.confirmed} Confirmed · Soonest date first`,
                            emptyText: 'No upcoming jobs scheduled right now.',
                            items: groupedVisibleBookings.upcoming,
                            borderClass: 'border-emerald-400/25',
                            headerBgClass: 'bg-emerald-500/[0.06]',
                            iconBadgeClass:
                              'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30',
                            countBadgeClass:
                              'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30',
                            icon: <Calendar className="w-4 h-4" aria-hidden="true" />,
                          })}

                        {showOngoing &&
                          renderCollapsibleBlock({
                            blockKey: 'ongoing',
                            title: 'Current / Ongoing Jobs',
                            subtitle: 'Active repairs in progress, awaiting parts, or multi-visit follow-ups',
                            emptyText: 'No current or ongoing jobs right now.',
                            items: groupedVisibleBookings.ongoing,
                            borderClass: 'border-amber-400/30',
                            headerBgClass: 'bg-amber-500/[0.07]',
                            iconBadgeClass:
                              'bg-amber-500/15 text-amber-300 border border-amber-400/35',
                            countBadgeClass:
                              'bg-amber-500/20 text-amber-200 border border-amber-400/35',
                            icon: <Wrench className="w-4 h-4" aria-hidden="true" />,
                          })}

                        {showReschedule &&
                          renderCollapsibleBlock({
                            blockKey: 'needs_reschedule',
                            title: 'Needs Rescheduling',
                            subtitle: 'Missed appointments waiting for a new time slot or cancellation',
                            emptyText: 'No appointments need rescheduling right now.',
                            items: groupedVisibleBookings.needsReschedule,
                            borderClass: 'border-rose-400/30',
                            headerBgClass: 'bg-rose-500/[0.07]',
                            iconBadgeClass:
                              'bg-rose-500/15 text-rose-300 border border-rose-400/35',
                            countBadgeClass:
                              'bg-rose-500/20 text-rose-200 border border-rose-400/35',
                            icon: <CalendarClock className="w-4 h-4" aria-hidden="true" />,
                          })}
                      </div>
                    );
                  }

                  const showCompleted = statusFilter === 'all' || statusFilter === 'completed';
                  const showCancelled = statusFilter === 'all' || statusFilter === 'cancelled';

                  return (
                    <div
                      data-testid="closed-bookings-archive"
                      className="space-y-5"
                    >
                      {showCompleted &&
                        renderCollapsibleBlock({
                          blockKey: 'completed',
                          title: 'Completed Jobs',
                          subtitle: 'Finished repairs closed under workmanship warranty · Most recent first',
                          emptyText: 'No completed jobs yet.',
                          items: groupedVisibleBookings.completed,
                          borderClass: 'border-emerald-500/20',
                          headerBgClass: 'bg-emerald-500/[0.04]',
                          iconBadgeClass:
                            'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25',
                          countBadgeClass:
                            'bg-emerald-500/15 text-emerald-200 border border-emerald-400/25',
                          icon: <Check className="w-4 h-4" aria-hidden="true" />,
                        })}

                      {showCancelled &&
                        renderCollapsibleBlock({
                          blockKey: 'cancelled',
                          title: 'Cancelled Jobs',
                          subtitle: 'Cancelled requests with released calendar slots · Most recent first',
                          emptyText: 'No cancelled jobs.',
                          items: groupedVisibleBookings.cancelled,
                          borderClass: 'border-white/12',
                          headerBgClass: 'bg-white/[0.02]',
                          iconBadgeClass: 'bg-white/8 text-[#A1A1AA] border border-white/15',
                          countBadgeClass: 'bg-white/10 text-[#D4D4D8] border border-white/15',
                          icon: <Archive className="w-4 h-4" aria-hidden="true" />,
                        })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: DISPATCH & REPAIR CALENDAR */}
        {activeTab === 'calendar' && (
          <AdminCalendarPanel
            bookings={bookings}
            settings={settings}
            updatingStatusId={updatingStatusId}
            togglingBlackout={savingSettings}
            initialBookingForGoogleCalendar={pendingCalendarBooking}
            onConsumeInitialBookingForGoogleCalendar={() => setPendingCalendarBooking(null)}
            onNotify={showToast}
            onToggleBlackoutDate={handleToggleBlackoutDate}
            onOpenAvailability={() => {
              setSiteEditorSection('availability');
              setActiveTab('site');
            }}
            onQuickStatusChange={handleQuickStatusChange}
            onEditBooking={(b) => {
              setConfirmingBookingId(null);
              setMessagingBookingId(null);
              setEditingBooking({ ...b });
              setActiveTab('bookings');
              revealBookingInBookingsTab(b);
            }}
            onOpenConfirm={(b) => {
              setEditingBooking(null);
              setMessagingBookingId(null);
              setConfirmingBookingId(b.id);
              setActiveTab('bookings');
              revealBookingInBookingsTab(b);
            }}
            onOpenMessages={(b) => {
              setEditingBooking(null);
              setConfirmingBookingId(null);
              setMessagingBookingId(b.id);
              setActiveTab('bookings');
              revealBookingInBookingsTab(b);
            }}
            onDeleteBooking={handleDeleteBooking}
          />
        )}

        {/* TAB 3: GOOGLE TASKS */}
        {activeTab === 'tasks' && (
          <AdminTasksPanel
            bookings={bookings}
            initialBookingForTask={pendingTaskBooking}
            onConsumeInitialBooking={() => setPendingTaskBooking(null)}
            onNotify={showToast}
          />
        )}

        {/* TAB 4: BOOKING & SERVICE ANALYTICS */}
        {activeTab === 'analytics' && (
          <AdminAnalyticsPanel
            bookings={bookings}
            services={services}
            blogPosts={adminBlogPosts}
            pageViews={adminPageViews}
            onSwitchToBookings={() => setActiveTab('bookings')}
          />
        )}

        {/* TAB 3: CUSTOMERS CRM */}
        {activeTab === 'customers' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search
                  className="w-4 h-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search customers"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search rider name, email, scooter..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-[10px] bg-[#141418] border border-white/12 text-xs text-[#F4F4F0] placeholder:text-[#71717A]"
                />
              </div>

              <button
                type="button"
                onClick={handleCreateNewCustomer}
                className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Customer Profile
              </button>
            </div>

            {editingCustomer && editingCustomerKey === '__new__' && (
              <form
                onSubmit={handleSaveCustomer}
                className="rounded-[22px] bg-[#F4F4F0] text-[#121214] p-6 border border-black/15 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-black/10 pb-3">
                  <h2 className="text-lg font-semibold">New Customer Equipment & Contact Profile</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null);
                      setEditingCustomerKey(null);
                    }}
                    className="text-xs font-semibold text-[#52525B] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="cust-new-name" className="text-xs font-semibold">
                      Full Name
                    </label>
                    <input
                      id="cust-new-name"
                      type="text"
                      required
                      value={editingCustomer.name}
                      onChange={(e) =>
                        setEditingCustomer({ ...editingCustomer, name: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cust-new-email" className="text-xs font-semibold">
                      Email
                    </label>
                    <input
                      id="cust-new-email"
                      type="email"
                      required
                      value={editingCustomer.email}
                      onChange={(e) =>
                        setEditingCustomer({ ...editingCustomer, email: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cust-new-phone" className="text-xs font-semibold">
                      Phone
                    </label>
                    <input
                      id="cust-new-phone"
                      type="tel"
                      required
                      value={editingCustomer.phone}
                      onChange={(e) =>
                        setEditingCustomer({ ...editingCustomer, phone: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="cust-new-address" className="text-xs font-semibold">
                      Service Address
                    </label>
                    <input
                      id="cust-new-address"
                      type="text"
                      value={editingCustomer.address}
                      onChange={(e) =>
                        setEditingCustomer({ ...editingCustomer, address: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cust-new-scooter" className="text-xs font-semibold">
                      Scooter Model
                    </label>
                    <input
                      id="cust-new-scooter"
                      type="text"
                      value={editingCustomer.scooterModel}
                      onChange={(e) =>
                        setEditingCustomer({ ...editingCustomer, scooterModel: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="cust-new-serial" className="text-xs font-semibold">
                      Serial Number / VIN
                    </label>
                    <input
                      id="cust-new-serial"
                      type="text"
                      value={editingCustomer.serialNumber}
                      onChange={(e) =>
                        setEditingCustomer({ ...editingCustomer, serialNumber: e.target.value })
                      }
                      className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="cust-new-notes" className="text-xs font-semibold">
                    Mechanic Service History & Notes
                  </label>
                  <textarea
                    id="cust-new-notes"
                    rows={3}
                    value={editingCustomer.mechanicNotes}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, mechanicNotes: e.target.value })
                    }
                    className="w-full p-3 rounded-[10px] bg-white border border-black/15 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null);
                      setEditingCustomerKey(null);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] border border-black/15 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingCustomer}
                    className="min-h-[40px] px-5 py-2 rounded-[10px] bg-[#E8452C] text-white text-xs font-semibold cursor-pointer"
                  >
                    {savingCustomer ? 'Saving...' : 'Save Customer Profile'}
                  </button>
                </div>
              </form>
            )}

            {aggregatedCustomers.length === 0 ? (
              <div className="rounded-[20px] bg-[#131316] border border-white/10 p-10 text-center text-sm text-[#A1A1AA]">
                No customer records yet. Customer entries automatically populate from incoming
                bookings or can be added manually above.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Bulk Selection Bar for Customers */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[#141418] border border-white/10 px-4 py-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#D4D4D8] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={
                        aggregatedCustomers.length > 0 &&
                        aggregatedCustomers.every((c) => selectedCustomerKeys.includes(c.key))
                      }
                      onChange={handleToggleSelectAllVisibleCustomers}
                      className="w-4 h-4 accent-[#E8452C] cursor-pointer"
                    />
                    Select All Visible ({aggregatedCustomers.length})
                  </label>

                  {selectedCustomerKeys.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#A1A1AA]">
                        {selectedCustomerKeys.length} SELECTED
                      </span>
                      {confirmBulkDeleteCustomers ? (
                        <>
                          <button
                            type="button"
                            disabled={bulkDeletingCustomers}
                            onClick={handleBulkDeleteCustomers}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            {bulkDeletingCustomers
                              ? 'Deleting...'
                              : `Confirm Delete (${selectedCustomerKeys.length}) & Bookings`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDeleteCustomers(false)}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDeleteCustomers(true)}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] bg-[#E8452C]/15 border border-[#E8452C]/40 text-[#FCA5A5] hover:bg-[#E8452C] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete Selected ({selectedCustomerKeys.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerKeys([])}
                            className="min-h-[34px] px-2.5 py-1 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  {aggregatedCustomers.map((cust) => {
                    const isConfirmingDelete = confirmDeleteCustomerKey === cust.key;
                    const isDeletingThis = deletingCustomerKey === cust.key;
                    const isEditingThis =
                      editingCustomer !== null && editingCustomerKey === cust.key;
                    const isSelected = selectedCustomerKeys.includes(cust.key);
                    return (
                      <div key={cust.key} className="space-y-3">
                        <article
                          className={`rounded-[18px] bg-[#131316] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                            isEditingThis || isSelected ? 'border-[#E8452C]/60' : 'border-white/10'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#A1A1AA]">
                              <label className="inline-flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  aria-label={`Select customer ${cust.name}`}
                                  checked={isSelected}
                                  onChange={() => toggleCustomerSelection(cust.key)}
                                  className="w-4 h-4 accent-[#E8452C] cursor-pointer"
                                />
                                <span>
                                  {cust.bookingCount} BOOKING{cust.bookingCount === 1 ? '' : 'S'} ·
                                  LAST {cust.lastBookingRef}
                                </span>
                              </label>
                              <span>{cust.hasSavedProfile ? 'SAVED CRM' : 'FROM BOOKING'}</span>
                            </div>
                            <h3 className="text-base font-semibold text-[#F4F4F0]">{cust.name}</h3>
                            <p className="text-xs text-[#D4D4D8]">
                              {cust.phone} · {cust.email}
                            </p>
                            <p className="text-xs text-[#A1A1AA]">
                              Scooter: {cust.scooterModel || '—'}
                              {cust.serialNumber ? ` · S/N ${cust.serialNumber}` : ''}
                            </p>
                            {cust.address && (
                              <p className="text-xs text-[#A1A1AA]">Address: {cust.address}</p>
                            )}
                            {cust.mechanicNotes && (
                              <p className="text-xs text-[#4A82E8]">Notes: {cust.mechanicNotes}</p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-white/10 space-y-2.5">
                            {isConfirmingDelete ? (
                              <div className="rounded-[12px] bg-[#1A1416] border border-[#E8452C]/35 p-3 space-y-2.5">
                                <p className="text-xs text-[#FCA5A5]">
                                  {cust.bookingCount > 0
                                    ? `Delete ${cust.name}? Removing all ${cust.bookingCount} booking${
                                        cust.bookingCount === 1 ? '' : 's'
                                      } permanently removes them from this list.`
                                    : `Permanently delete customer profile for ${cust.name}?`}
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                  {cust.hasSavedProfile && cust.bookingCount > 0 && (
                                    <button
                                      type="button"
                                      disabled={isDeletingThis}
                                      onClick={() => handleDeleteCustomer(cust, 'profile_only')}
                                      className="min-h-[34px] px-3 py-1 rounded-[9px] border border-white/20 text-xs font-semibold text-[#F4F4F0] hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                                    >
                                      Delete CRM Profile Only
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isDeletingThis}
                                    onClick={() =>
                                      handleDeleteCustomer(cust, 'customer_and_bookings')
                                    }
                                    className="min-h-[34px] px-3 py-1 rounded-[9px] bg-[#E8452C] hover:bg-[#D53A22] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    {isDeletingThis
                                      ? 'Deleting...'
                                      : cust.bookingCount > 0
                                        ? `Delete Customer & ${cust.bookingCount} Booking${
                                            cust.bookingCount === 1 ? '' : 's'
                                          }`
                                        : 'Confirm Delete Customer'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeletingThis}
                                    onClick={() => setConfirmDeleteCustomerKey(null)}
                                    className="min-h-[34px] px-2.5 py-1 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCustomerEditor(cust)}
                                  className={`min-h-[38px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                                    isEditingThis
                                      ? 'bg-white text-[#121214] ring-2 ring-[#E8452C]/50'
                                      : 'bg-[#F4F4F0] text-[#121214] hover:bg-white'
                                  }`}
                                >
                                  {isEditingThis
                                    ? 'Close Editor'
                                    : cust.hasSavedProfile
                                      ? 'Edit Profile'
                                      : 'Save to CRM'}
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Delete customer ${cust.name}`}
                                  onClick={() => setConfirmDeleteCustomerKey(cust.key)}
                                  className="min-h-[38px] px-3 py-1.5 rounded-[10px] border border-white/15 text-xs font-semibold text-[#A1A1AA] hover:text-[#E8452C] hover:border-[#E8452C] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </article>

                        {isEditingThis && editingCustomer && (
                          <form
                            onSubmit={handleSaveCustomer}
                            className="rounded-[18px] bg-[#F4F4F0] text-[#121214] p-5 border border-black/15 space-y-4"
                          >
                            <div className="flex items-center justify-between border-b border-black/10 pb-2.5">
                              <div>
                                <span className="font-mono text-[11px] text-[#52525B]">
                                  EDITING CUSTOMER
                                </span>
                                <h3 className="text-base font-semibold">
                                  {editingCustomer.name || cust.name}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomer(null);
                                  setEditingCustomerKey(null);
                                }}
                                className="text-xs font-semibold text-[#52525B] hover:text-[#121214] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label
                                  htmlFor={`cust-name-${cust.key}`}
                                  className="text-xs font-semibold"
                                >
                                  Full Name
                                </label>
                                <input
                                  id={`cust-name-${cust.key}`}
                                  type="text"
                                  required
                                  value={editingCustomer.name}
                                  onChange={(e) =>
                                    setEditingCustomer({ ...editingCustomer, name: e.target.value })
                                  }
                                  className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`cust-email-${cust.key}`}
                                  className="text-xs font-semibold"
                                >
                                  Email
                                </label>
                                <input
                                  id={`cust-email-${cust.key}`}
                                  type="email"
                                  required
                                  value={editingCustomer.email}
                                  onChange={(e) =>
                                    setEditingCustomer({
                                      ...editingCustomer,
                                      email: e.target.value,
                                    })
                                  }
                                  className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`cust-phone-${cust.key}`}
                                  className="text-xs font-semibold"
                                >
                                  Phone
                                </label>
                                <input
                                  id={`cust-phone-${cust.key}`}
                                  type="tel"
                                  required
                                  value={editingCustomer.phone}
                                  onChange={(e) =>
                                    setEditingCustomer({
                                      ...editingCustomer,
                                      phone: e.target.value,
                                    })
                                  }
                                  className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`cust-scooter-${cust.key}`}
                                  className="text-xs font-semibold"
                                >
                                  Scooter Model
                                </label>
                                <input
                                  id={`cust-scooter-${cust.key}`}
                                  type="text"
                                  value={editingCustomer.scooterModel}
                                  onChange={(e) =>
                                    setEditingCustomer({
                                      ...editingCustomer,
                                      scooterModel: e.target.value,
                                    })
                                  }
                                  className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`cust-address-${cust.key}`}
                                  className="text-xs font-semibold"
                                >
                                  Service Address
                                </label>
                                <input
                                  id={`cust-address-${cust.key}`}
                                  type="text"
                                  value={editingCustomer.address}
                                  onChange={(e) =>
                                    setEditingCustomer({
                                      ...editingCustomer,
                                      address: e.target.value,
                                    })
                                  }
                                  className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                                />
                              </div>
                              <div className="space-y-1">
                                <label
                                  htmlFor={`cust-serial-${cust.key}`}
                                  className="text-xs font-semibold"
                                >
                                  Serial Number / VIN
                                </label>
                                <input
                                  id={`cust-serial-${cust.key}`}
                                  type="text"
                                  value={editingCustomer.serialNumber}
                                  onChange={(e) =>
                                    setEditingCustomer({
                                      ...editingCustomer,
                                      serialNumber: e.target.value,
                                    })
                                  }
                                  className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`cust-notes-${cust.key}`}
                                className="text-xs font-semibold"
                              >
                                Mechanic Service History & Notes
                              </label>
                              <textarea
                                id={`cust-notes-${cust.key}`}
                                rows={3}
                                value={editingCustomer.mechanicNotes}
                                onChange={(e) =>
                                  setEditingCustomer({
                                    ...editingCustomer,
                                    mechanicNotes: e.target.value,
                                  })
                                }
                                className="w-full p-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>

                            <div className="flex justify-end gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomer(null);
                                  setEditingCustomerKey(null);
                                }}
                                className="min-h-[38px] px-4 py-1.5 rounded-[10px] border border-black/15 text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={savingCustomer}
                                className="min-h-[38px] px-4 py-1.5 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                                {savingCustomer ? 'Saving...' : 'Save Customer'}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FULL-SITE VISUAL EDITOR & PRICING CATALOG */}
        {activeTab === 'site' && (
          <div className="space-y-8">
            <AdminSiteEditor
              settings={settings}
              saving={savingSettings}
              initialSection={siteEditorSection}
              onSave={handleSaveSiteSettings}
              onNavigate={onNavigate}
              onOpenCodeSnippets={() => setActiveTab('snippets')}
            />

            {/* Live Pricing Catalog Editor */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-xs text-[#A1A1AA]">PRICING & SERVICE CATALOG</div>
                  <h2 className="text-xl font-semibold text-[#F4F4F0]">
                    Manage Live Packages & Labor Items
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleSeedDefaults}
                    disabled={savingService}
                    className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Sync Official Defaults ({SCOOTER_SERVICES.length})
                  </button>
                  <button
                    type="button"
                    onClick={openNewServiceEditor}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Service Item
                  </button>
                </div>
              </div>

              {editingService && editingServiceIsNew && (
                <form
                  onSubmit={handleSaveService}
                  className="rounded-[22px] bg-[#F4F4F0] text-[#121214] p-6 border border-black/15 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-black/10 pb-3">
                    <h3 className="text-lg font-semibold">
                      {editingService.title || 'New Service Item'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingService(null);
                        setEditingServiceIsNew(false);
                      }}
                      className="text-xs font-semibold text-[#52525B] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-1 sm:col-span-2">
                      <label htmlFor="svc-new-title" className="text-xs font-semibold">
                        Service Title
                      </label>
                      <input
                        id="svc-new-title"
                        type="text"
                        required
                        value={editingService.title}
                        onChange={(e) =>
                          setEditingService({ ...editingService, title: e.target.value })
                        }
                        className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="svc-new-price" className="text-xs font-semibold">
                        Price ($)
                      </label>
                      <input
                        id="svc-new-price"
                        type="number"
                        min={0}
                        max={2000}
                        value={editingService.price}
                        onChange={(e) =>
                          setEditingService({ ...editingService, price: Number(e.target.value) })
                        }
                        className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="svc-new-pricing-type" className="text-xs font-semibold">
                        Pricing Type
                      </label>
                      <select
                        id="svc-new-pricing-type"
                        value={editingService.pricingType}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            pricingType: e.target.value as PricingType,
                          })
                        }
                        className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                      >
                        <option value="fixed">Fixed Price ($65)</option>
                        <option value="from">Starting From (from $175)</option>
                        <option value="hourly">Hourly Rate ($45/hr)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="space-y-1">
                      <label htmlFor="svc-new-short" className="text-xs font-semibold">
                        Short Label
                      </label>
                      <input
                        id="svc-new-short"
                        type="text"
                        value={editingService.shortLabel}
                        onChange={(e) =>
                          setEditingService({ ...editingService, shortLabel: e.target.value })
                        }
                        className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="svc-new-cat" className="text-xs font-semibold">
                        Category
                      </label>
                      <select
                        id="svc-new-cat"
                        value={editingService.category}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            category: e.target.value as Exclude<ServiceCategory, 'all'>,
                          })
                        }
                        className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                      >
                        <option value="packages">Packages</option>
                        <option value="standup">Stand-Up Labor</option>
                        <option value="electrical">Electrical</option>
                        <option value="mobility">Mobility</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="svc-new-mins" className="text-xs font-semibold">
                        Est. Minutes
                      </label>
                      <input
                        id="svc-new-mins"
                        type="number"
                        min={5}
                        max={480}
                        value={editingService.durationMinutes}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            durationMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 text-sm tabular-nums"
                      />
                    </div>
                    <div className="space-y-1 flex flex-col justify-end">
                      <label className="inline-flex items-center gap-2 min-h-[40px] text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingService.active}
                          onChange={(e) =>
                            setEditingService({ ...editingService, active: e.target.checked })
                          }
                          className="w-4 h-4 accent-[#E8452C]"
                        />
                        Visible on Public Site
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="svc-new-summary" className="text-xs font-semibold">
                      Summary
                    </label>
                    <textarea
                      id="svc-new-summary"
                      rows={2}
                      value={editingService.summary}
                      onChange={(e) =>
                        setEditingService({ ...editingService, summary: e.target.value })
                      }
                      className="w-full p-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="svc-new-includes" className="text-xs font-semibold">
                      Included Items (One per line)
                    </label>
                    <textarea
                      id="svc-new-includes"
                      rows={3}
                      value={includesDraftText}
                      onChange={(e) => setIncludesDraftText(e.target.value)}
                      className="w-full p-3 rounded-[10px] bg-white border border-black/15 text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingService(null);
                        setEditingServiceIsNew(false);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-[10px] border border-black/15 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingService}
                      className="min-h-[40px] px-5 py-2 rounded-[10px] bg-[#E8452C] text-white text-xs font-semibold cursor-pointer"
                    >
                      {savingService ? 'Saving...' : 'Save Service'}
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
                {services.map((svc) => {
                  const isEditingThis =
                    editingService !== null && !editingServiceIsNew && editingService.id === svc.id;
                  return (
                    <div key={svc.id} className="space-y-3">
                      <div
                        className={`rounded-[18px] bg-[#131316] border p-5 flex flex-col justify-between gap-4 transition-colors ${
                          isEditingThis ? 'border-[#E8452C]/60' : 'border-white/10'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between font-mono text-[11px] text-[#A1A1AA]">
                            <span>
                              {svc.index} · {svc.categoryLabel}
                            </span>
                            <span className={svc.active ? 'text-[#F4F4F0]' : 'text-[#E8452C]'}>
                              {svc.active ? 'VISIBLE' : 'HIDDEN'}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-[#F4F4F0]">{svc.title}</h3>
                          <div className="font-dot text-2xl font-bold text-[#F4F4F0] tabular-nums">
                            {formatServicePrice(svc)}
                          </div>
                          <p className="text-xs text-[#A1A1AA] line-clamp-2">{svc.summary}</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => openServiceEditor(svc)}
                            className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                              isEditingThis
                                ? 'bg-white text-[#121214] ring-2 ring-[#E8452C]/50'
                                : 'bg-[#F4F4F0] text-[#121214] hover:bg-white'
                            }`}
                          >
                            {isEditingThis ? 'Close Editor' : 'Edit Price / Details'}
                          </button>
                          {confirmDeleteServiceId === svc.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await deleteServiceItem(svc.id);
                                    setConfirmDeleteServiceId(null);
                                    if (editingService?.id === svc.id) {
                                      setEditingService(null);
                                    }
                                    showToast(`Removed ${svc.title}.`);
                                  } catch (err) {
                                    setDataError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Failed to delete service.',
                                    );
                                  }
                                }}
                                className="min-h-[36px] px-2.5 py-1 rounded-[9px] bg-[#E8452C] text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteServiceId(null)}
                                className="min-h-[36px] px-2.5 py-1 rounded-[9px] border border-white/15 text-xs text-[#A1A1AA] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${svc.title}`}
                              onClick={() => setConfirmDeleteServiceId(svc.id)}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[10px] border border-white/15 text-[#A1A1AA] hover:text-[#E8452C] hover:border-[#E8452C] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingThis && editingService && (
                        <form
                          onSubmit={handleSaveService}
                          className="rounded-[18px] bg-[#F4F4F0] text-[#121214] p-4 sm:p-5 border border-black/15 space-y-3.5"
                        >
                          <div className="flex items-center justify-between border-b border-black/10 pb-2.5">
                            <span className="font-mono text-[11px] text-[#52525B]">
                              EDITING SERVICE
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingService(null)}
                              className="text-xs font-semibold text-[#52525B] hover:text-[#121214] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor={`svc-title-${svc.id}`}
                              className="text-xs font-semibold"
                            >
                              Service Title
                            </label>
                            <input
                              id={`svc-title-${svc.id}`}
                              type="text"
                              required
                              value={editingService.title}
                              onChange={(e) =>
                                setEditingService({ ...editingService, title: e.target.value })
                              }
                              className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label
                                htmlFor={`svc-price-${svc.id}`}
                                className="text-xs font-semibold"
                              >
                                Price ($)
                              </label>
                              <input
                                id={`svc-price-${svc.id}`}
                                type="number"
                                min={0}
                                max={2000}
                                value={editingService.price}
                                onChange={(e) =>
                                  setEditingService({
                                    ...editingService,
                                    price: Number(e.target.value),
                                  })
                                }
                                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm tabular-nums"
                              />
                            </div>
                            <div className="space-y-1">
                              <label
                                htmlFor={`svc-pricing-type-${svc.id}`}
                                className="text-xs font-semibold"
                              >
                                Pricing Type
                              </label>
                              <select
                                id={`svc-pricing-type-${svc.id}`}
                                value={editingService.pricingType}
                                onChange={(e) =>
                                  setEditingService({
                                    ...editingService,
                                    pricingType: e.target.value as PricingType,
                                  })
                                }
                                className="w-full min-h-[38px] px-2.5 rounded-[10px] bg-white border border-black/15 text-sm"
                              >
                                <option value="fixed">Fixed ($)</option>
                                <option value="from">From ($)</option>
                                <option value="hourly">Hourly</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label
                                htmlFor={`svc-short-${svc.id}`}
                                className="text-xs font-semibold"
                              >
                                Short Label
                              </label>
                              <input
                                id={`svc-short-${svc.id}`}
                                type="text"
                                value={editingService.shortLabel}
                                onChange={(e) =>
                                  setEditingService({
                                    ...editingService,
                                    shortLabel: e.target.value,
                                  })
                                }
                                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm"
                              />
                            </div>
                            <div className="space-y-1">
                              <label
                                htmlFor={`svc-mins-${svc.id}`}
                                className="text-xs font-semibold"
                              >
                                Est. Minutes
                              </label>
                              <input
                                id={`svc-mins-${svc.id}`}
                                type="number"
                                min={5}
                                max={480}
                                value={editingService.durationMinutes}
                                onChange={(e) =>
                                  setEditingService({
                                    ...editingService,
                                    durationMinutes: Number(e.target.value),
                                  })
                                }
                                className="w-full min-h-[38px] px-3 rounded-[10px] bg-white border border-black/15 text-sm tabular-nums"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 items-end">
                            <div className="space-y-1">
                              <label
                                htmlFor={`svc-cat-${svc.id}`}
                                className="text-xs font-semibold"
                              >
                                Category
                              </label>
                              <select
                                id={`svc-cat-${svc.id}`}
                                value={editingService.category}
                                onChange={(e) =>
                                  setEditingService({
                                    ...editingService,
                                    category: e.target.value as Exclude<ServiceCategory, 'all'>,
                                  })
                                }
                                className="w-full min-h-[38px] px-2.5 rounded-[10px] bg-white border border-black/15 text-sm"
                              >
                                <option value="packages">Packages</option>
                                <option value="standup">Stand-Up Labor</option>
                                <option value="electrical">Electrical</option>
                                <option value="mobility">Mobility</option>
                              </select>
                            </div>
                            <label className="inline-flex items-center gap-2 min-h-[38px] text-xs font-semibold cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editingService.active}
                                onChange={(e) =>
                                  setEditingService({
                                    ...editingService,
                                    active: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 accent-[#E8452C]"
                              />
                              Visible
                            </label>
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor={`svc-summary-${svc.id}`}
                              className="text-xs font-semibold"
                            >
                              Summary
                            </label>
                            <textarea
                              id={`svc-summary-${svc.id}`}
                              rows={2}
                              value={editingService.summary}
                              onChange={(e) =>
                                setEditingService({ ...editingService, summary: e.target.value })
                              }
                              className="w-full p-2.5 rounded-[10px] bg-white border border-black/15 text-sm"
                            />
                          </div>

                          <div className="space-y-1">
                            <label
                              htmlFor={`svc-includes-${svc.id}`}
                              className="text-xs font-semibold"
                            >
                              Included Items (One per line)
                            </label>
                            <textarea
                              id={`svc-includes-${svc.id}`}
                              rows={3}
                              value={includesDraftText}
                              onChange={(e) => setIncludesDraftText(e.target.value)}
                              className="w-full p-2.5 rounded-[10px] bg-white border border-black/15 text-sm"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingService(null)}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-[10px] border border-black/15 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingService}
                              className="min-h-[36px] px-4 py-1.5 rounded-[10px] bg-[#E8452C] hover:bg-[#D53A22] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" aria-hidden="true" />
                              {savingService ? 'Saving...' : 'Save Service'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: CODE SNIPPETS, VERIFICATION & ROBOTS.TXT */}
        {activeTab === 'snippets' && (
          <AdminCodeSnippetsPanel
            snippets={codeSnippets}
            isFromFirestore={codeSnippetsFromFirestore}
            seoSettings={seoSettings}
            onSaveSeoSettings={async (nextSeo) => {
              await saveSeoVerificationSettings(nextSeo);
              await refreshServerSeoCache(await user?.getIdToken());
              showToast('Saved <head> verification tags, robots.txt & ads.txt live.');
            }}
            onSaveSnippet={async (snippet) => {
              await saveCodeSnippet(snippet);
              if (snippet.placement === 'head') {
                await refreshServerSeoCache(await user?.getIdToken());
              }
              showToast(`Saved snippet "${snippet.name}" live.`);
            }}
            onDeleteSnippet={async (snippetId) => {
              await deleteCodeSnippet(snippetId);
              await refreshServerSeoCache(await user?.getIdToken());
              showToast('Deleted code snippet.');
            }}
            onNavigate={onNavigate}
          />
        )}

        {/* TAB 6: WORKSHOP BLOG, ERROR CODES & P-SETTINGS */}
        {activeTab === 'blog' && (
          <AdminBlogPanel
            posts={adminBlogPosts}
            errorCodes={adminErrorCodes}
            pSettings={adminPSettings}
            pageViews={adminPageViews}
            businessName={settings.businessName}
            onFeedback={showToast}
            onError={setDataError}
            onNavigate={onNavigate}
          />
        )}

        {/* TAB 6B: SHOP AGENT (AUTO MANUALS, BLOG & ACTIVE JOBS CO-PILOT) */}
        {activeTab === 'agent' && (
          <AdminAgentPanel
            user={user}
            bookings={bookings}
            blogPosts={adminBlogPosts}
            errorCodes={adminErrorCodes}
            pSettings={adminPSettings}
            todayDateKey={todayDateKey}
            businessName={settings.businessName}
            onFeedback={showToast}
            onError={setDataError}
            onNavigate={onNavigate}
            onJumpToBooking={(booking) => {
              const targetSubTab = getBookingSubTabForStatus(booking.status);
              const blockKey = getBookingBlockKeyForStatus(booking.status);
              setBookingsSubTab(targetSubTab);
              setStatusFilter('all');
              setBookingSearch('');
              setCollapsedBookingBlocks((prev) => prev.filter((k) => k !== blockKey));
              setExpandedBookingIds((prev) =>
                prev.includes(booking.id) ? prev : [...prev, booking.id],
              );
              setActiveTab('bookings');
              scrollToBookingCard(booking.id);
            }}
            onSendBookingToTasks={(booking) => {
              setPendingTaskBooking(booking);
              setActiveTab('tasks');
            }}
            onOpenBlogTab={() => setActiveTab('blog')}
          />
        )}

        {/* TAB 7: REPLIT POSTGRESQL DATA IMPORTER */}
        {activeTab === 'import' && (
          <AdminImportPanel
            services={services}
            onImportComplete={(entity, count) => {
              showToast(`Imported ${count} ${entity} record${count === 1 ? '' : 's'} into Firestore.`);
            }}
          />
        )}
      </div>

      {pendingConfirmEmailAction && (
        <ConfirmBookingEmailDialog
          booking={pendingConfirmEmailAction.booking}
          settings={settings}
          adminEmail={user.email ?? ''}
          initialCustomNote={pendingConfirmEmailAction.initialCustomNote}
          busy={savingConfirmation || savingBooking || updatingStatusId !== null}
          onCancel={() => setPendingConfirmEmailAction(null)}
          onConfirmAndSendEmails={handleConfirmPendingEmailSend}
          onConfirmWithoutEmail={handleConfirmPendingWithoutEmail}
        />
      )}

      {pendingRescheduleEmailAction && (
        <RescheduleReminderEmailDialog
          booking={pendingRescheduleEmailAction.booking}
          settings={settings}
          adminEmail={user.email ?? ''}
          initialCustomNote={pendingRescheduleEmailAction.initialCustomNote}
          busy={savingConfirmation || savingBooking || updatingStatusId !== null}
          onCancel={() => setPendingRescheduleEmailAction(null)}
          onSendRescheduleReminder={handleSendPendingRescheduleReminder}
          onMarkNeedsRescheduleWithoutEmail={handleMarkPendingRescheduleWithoutEmail}
        />
      )}
    </section>
  );
}
