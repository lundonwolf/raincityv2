import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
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
  createAdminBooking,
  deleteAdminBooking,
  deleteAdminBookingsBulk,
  deleteAdminCustomer,
  deleteCodeSnippet,
  deleteDesignPreset,
  deleteServiceItem,
  markBookingConfirmationSent,
  refreshServerSeoCache,
  saveAdminCustomer,
  saveCodeSnippet,
  saveDesignPreset,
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
import {
  BUILT_IN_DESIGN_PRESETS,
  buildCustomDesignPreset,
  writeCachedCustomDesignPresets,
  type DesignPresetRecord,
} from '../utils/designPresets';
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
  isClosedBookingStatus,
  reconcileStatusFilterForSubTab,
  toggleCollapseAllBlocks,
  toggleCollapsedBlockKey,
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
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { AdminBlogPanel } from './AdminBlogPanel';
import { AdminCalendarPanel } from './AdminCalendarPanel';
import { AdminCodeSnippetsPanel } from './AdminCodeSnippetsPanel';
import { AdminImportPanel } from './AdminImportPanel';
import { AdminNewBookingModal } from './AdminNewBookingModal';
import { AdminSiteEditor, type SiteEditorSection } from './AdminSiteEditor';
import { AdminTasksPanel } from './AdminTasksPanel';
import { BookingConfirmationModal } from './BookingConfirmationModal';
import { BookingMessagesPanel } from './BookingMessagesPanel';
import { ConfirmBookingEmailDialog } from './ConfirmBookingEmailDialog';
import { GoogleSignInButton } from './GoogleSignInButton';
import { RescheduleReminderEmailDialog } from './RescheduleReminderEmailDialog';
import {
  ADMIN_WORKSPACES,
  getDefaultTabForWorkspace,
  getWorkspaceForTab,
  type AdminTabId,
  type AdminWorkspaceId,
} from '../utils/adminNavigation';
import { getBookingMessageKindLabel } from '../utils/bookingMessageHelpers';
import type { ManualBookingPayload } from '../utils/manualBooking';

interface AdminConsoleProps {
  services: ScooterService[];
  settings: SiteSettings;
  activeThemeSettings?: SiteSettings;
  seoSettings: SeoVerificationSettings;
  codeSnippets: CodeSnippetRecord[];
  codeSnippetsFromFirestore: boolean;
  customDesignPresets?: DesignPresetRecord[];
  onCustomDesignPresetsChange?: (next: DesignPresetRecord[]) => void;
  onBookingsDeleted?: (bookingIds: string[]) => void;
  onNavigate: (route: AppRoute) => void;
}

type AdminTab = AdminTabId;

const BOOKING_STATUSES: readonly BookingStatus[] = ALL_BOOKING_STATUSES;
const STATUS_LABELS: Record<BookingStatus, string> = BOOKING_STATUS_LABELS;

export function AdminConsole({
  services,
  settings,
  activeThemeSettings,
  seoSettings,
  codeSnippets,
  codeSnippetsFromFirestore,
  customDesignPresets = [],
  onCustomDesignPresetsChange,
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
  const [selectedDetailBookingId, setSelectedDetailBookingId] = useState<string | null>(null);
  const [mobileBookingDetailOpen, setMobileBookingDetailOpen] = useState(false);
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
  const [newBookingModalOpen, setNewBookingModalOpen] = useState(false);
  const [newBookingDefaultDate, setNewBookingDefaultDate] = useState<string | undefined>(undefined);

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

  const orderedVisibleBookings = useMemo(() => {
    if (bookingsSubTab === 'active') {
      return [
        ...groupedVisibleBookings.upcoming,
        ...groupedVisibleBookings.ongoing,
        ...groupedVisibleBookings.needsReschedule,
      ];
    }
    return [
      ...groupedVisibleBookings.completed,
      ...groupedVisibleBookings.cancelled,
    ];
  }, [bookingsSubTab, groupedVisibleBookings]);

  const focusedBooking = useMemo(
    () =>
      orderedVisibleBookings.find((b) => b.id === selectedDetailBookingId) ??
      orderedVisibleBookings[0] ??
      null,
    [orderedVisibleBookings, selectedDetailBookingId],
  );

  const handleSelectBookingForDetail = (booking: BookingRecord) => {
    setSelectedDetailBookingId(booking.id);
    setMobileBookingDetailOpen(true);
    setConfirmDeleteBookingId(null);
    if (editingBooking && editingBooking.id !== booking.id) {
      setEditingBooking(null);
      setEditCustomerUpdate('');
    }
    if (confirmingBookingId && confirmingBookingId !== booking.id) {
      setConfirmingBookingId(null);
    }
    if (messagingBookingId && messagingBookingId !== booking.id) {
      setMessagingBookingId(null);
    }
  };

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
    setSelectedDetailBookingId(booking.id);
    setMobileBookingDetailOpen(true);
    scrollToBookingCard(booking.id);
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

  const allCustomersForPrefill = useMemo<AggregatedCustomer[]>(
    () => deriveCustomersFromBookings(bookings, customers),
    [bookings, customers],
  );

  const openNewBookingModal = (defaultDateKey?: string) => {
    setNewBookingDefaultDate(defaultDateKey);
    setNewBookingModalOpen(true);
  };

  const handleCreateManualBooking = async (
    payload: ManualBookingPayload,
    options: { promptConfirmationEmail: boolean },
  ) => {
    const createdId = await createAdminBooking(payload);
    const nowIso = new Date().toISOString();
    const createdRecord: BookingRecord = {
      id: createdId,
      referenceId: payload.referenceId,
      riderName: payload.riderName,
      contactEmail: payload.contactEmail,
      contactPhone: payload.contactPhone,
      scooterModel: payload.scooterModel,
      address: payload.address,
      preferredDay: payload.preferredDay,
      bookingDate: payload.bookingDate,
      preferredWindow: payload.preferredWindow,
      serviceIds: payload.serviceIds,
      serviceTitles: payload.serviceTitles,
      estimatedLaborLabel: payload.estimatedLaborLabel,
      estimatedMinutes: payload.estimatedMinutes,
      notes: payload.notes,
      adminNotes: payload.adminNotes,
      status: payload.status,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };

    const targetSubTab = getBookingSubTabForStatus(payload.status);
    setBookingsSubTab(targetSubTab);
    setStatusFilter('all');
    setBookingSearch('');
    setSelectedDetailBookingId(createdId);
    setMobileBookingDetailOpen(true);
    setActiveTab('bookings');

    if (options.promptConfirmationEmail && payload.status === 'confirmed') {
      setPendingConfirmEmailAction({ booking: createdRecord, source: 'quick' });
      showToast(`Created booking ${payload.referenceId}. Review confirmation email below.`);
    } else {
      showToast(`Created manual booking ${payload.referenceId} (${STATUS_LABELS[payload.status]}).`);
    }
  };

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

  const [savingDesignPreset, setSavingDesignPreset] = useState(false);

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

  const handleSaveCustomDesignPreset = async (input: {
    name: string;
    subtitle: string;
    draftSettings: SiteSettings;
  }): Promise<DesignPresetRecord | null> => {
    setSavingDesignPreset(true);
    setDataError('');
    try {
      const baseSortOrder = BUILT_IN_DESIGN_PRESETS.length + 1;
      const nextSortOrder = Math.max(baseSortOrder, customDesignPresets.length + baseSortOrder);
      const preset = buildCustomDesignPreset({
        name: input.name,
        subtitle: input.subtitle,
        layoutArchitecture: input.draftSettings.layoutArchitecture,
        colorPalette: input.draftSettings.colorPalette,
        themeCustomization: input.draftSettings.themeCustomization,
        typography: input.draftSettings.typography,
        sortOrder: nextSortOrder,
      });
      await saveDesignPreset(preset);
      const updated = [
        ...customDesignPresets.filter((item) => item.id !== preset.id),
        preset,
      ];
      writeCachedCustomDesignPresets(updated);
      onCustomDesignPresetsChange?.(updated);
      void auth.currentUser
        ?.getIdToken()
        .then((token) => refreshServerSeoCache(token))
        .catch(() => {});
      showToast(`Saved "${preset.name}" to your Theme & Layout Preset library.`);
      return preset;
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to save theme preset.');
      return null;
    } finally {
      setSavingDesignPreset(false);
    }
  };

  const handleDeleteCustomDesignPreset = async (presetId: string): Promise<void> => {
    setSavingDesignPreset(true);
    setDataError('');
    try {
      await deleteDesignPreset(presetId);
      const updated = customDesignPresets.filter((item) => item.id !== presetId);
      writeCachedCustomDesignPresets(updated);
      onCustomDesignPresetsChange?.(updated);
      void auth.currentUser
        ?.getIdToken()
        .then((token) => refreshServerSeoCache(token))
        .catch(() => {});
      showToast('Deleted custom theme preset.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete theme preset.');
    } finally {
      setSavingDesignPreset(false);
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
    setSelectedDetailBookingId(bookingId);
    setMobileBookingDetailOpen(true);
    window.setTimeout(() => {
      const el =
        document.getElementById('booking-detail-pane') ??
        document.getElementById(`booking-row-${bookingId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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

  const effectiveThemeSettings = activeThemeSettings ?? settings;
  const isReframeSpatial = effectiveThemeSettings.layoutArchitecture === 'reframe-spatial';

  // Auth loading state
  if (!authReady) {
    return (
      <section className="py-24">
        <div className="max-w-[680px] mx-auto px-5 text-center space-y-4">
          <Loader2 className="w-7 h-7 animate-spin text-accent-soft mx-auto" aria-hidden="true" />
          <p className="font-mono text-xs text-ink-muted">Initializing admin authentication</p>
        </div>
      </section>
    );
  }

  // Signed-out or unauthorized gate
  if (!user || !isAdmin) {
    return (
      <section aria-labelledby="admin-gate-heading" className="py-16 sm:py-24">
        <div className="max-w-[600px] mx-auto px-5 space-y-4">
          <div className="cockpit-panel rounded-[24px] p-6 sm:p-8 text-ink space-y-6 relative overflow-hidden">
            {isReframeSpatial && (
              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="pointer-events-none absolute -top-8 -right-8 w-36 h-36 text-accent/25"
              >
                <circle
                  cx="90"
                  cy="30"
                  r="48"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle
                  cx="90"
                  cy="30"
                  r="28"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                />
              </svg>
            )}

            <div className="surface-inset rounded-[14px] p-5 text-ink space-y-3 relative">
              <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                <span>Admin Backend Access</span>
                <ShieldCheck className="w-4 h-4 text-accent-soft" aria-hidden="true" />
              </div>
              <h1 id="admin-gate-heading" className="text-2xl font-semibold text-ink tracking-tight">
                {settings.businessName}{' '}
                <span
                  className={
                    isReframeSpatial
                      ? 'font-reframe-serif italic font-normal text-accent-soft'
                      : ''
                  }
                >
                  Admin Console
                </span>
              </h1>
              <p className="text-xs text-ink-secondary leading-relaxed">
                Sign in with your authorized owner Google account to inspect bookings, update
                dispatch schedules, manage customer equipment profiles, and edit live site themes
                and pricing.
              </p>
            </div>

            {user && !isAdmin && (
              <div
                role="alert"
                className="rounded-[12px] bg-rose-500/12 border border-rose-500/35 p-4 text-xs text-rose-700 dark:text-rose-300 space-y-2"
              >
                <p className="font-semibold">Access denied for {user.email}</p>
                <p>
                  This portal is restricted to the verified Rain City Scooter administrator account.
                </p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="underline font-semibold text-ink cursor-pointer"
                >
                  Sign out and switch account
                </button>
              </div>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-[12px] bg-rose-500/12 border border-rose-500/35 p-3 text-xs text-rose-700 dark:text-rose-300"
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
  const needsRescheduleCount = bookings.filter((b) => b.status === 'needs_reschedule').length;
  const activeWorkspace = getWorkspaceForTab(activeTab);

  const handleSelectWorkspace = (workspaceId: AdminWorkspaceId) => {
    if (activeWorkspace.id === workspaceId) return;
    setActiveTab(getDefaultTabForWorkspace(workspaceId));
  };

  const renderWorkspaceIcon = (workspaceId: AdminWorkspaceId) => {
    switch (workspaceId) {
      case 'dispatch':
        return <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'customers':
        return <Users className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'catalog':
        return <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />;
      case 'settings':
        return <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />;
    }
  };

  const getWorkspaceCount = (workspaceId: AdminWorkspaceId): number | null => {
    if (workspaceId === 'dispatch') return openBookingsCount;
    if (workspaceId === 'customers') return aggregatedCustomers.length;
    if (workspaceId === 'catalog') return services.length;
    return null;
  };

  const jumpToActiveStatus = (status: BookingStatus | 'all') => {
    setBookingsSubTab('active');
    setStatusFilter(status);
    if (status !== 'all') {
      const targetBlock = getBookingBlockKeyForStatus(status);
      setCollapsedBookingBlocks((prev) => prev.filter((k) => k !== targetBlock));
    }
  };

  return (
    <section aria-labelledby="admin-console-heading" className="py-8 sm:py-10">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:grid lg:grid-cols-[232px_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
          {/* Desktop Left Sidebar — 4 Clean Workspaces */}
          <aside
            aria-label="Admin navigation"
            className="hidden lg:flex flex-col justify-between sticky top-24 w-full rounded-[18px] cockpit-panel p-3.5 min-h-[calc(100vh-8rem)]"
          >
            <div className="space-y-4">
              <div className="px-2.5 pt-1 pb-3 border-b border-line">
                <p className="text-xs font-semibold text-ink tracking-tight">
                  {settings.businessName}
                </p>
                <p className="text-[11px] text-ink-muted truncate mt-0.5">{user.email}</p>
              </div>

              <nav aria-label="Primary admin sections" className="space-y-1">
                {ADMIN_WORKSPACES.map((workspace) => {
                  const isActive = activeWorkspace.id === workspace.id;
                  const count = getWorkspaceCount(workspace.id);
                  return (
                    <button
                      key={workspace.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      data-testid={`admin-nav-${workspace.id}`}
                      onClick={() => handleSelectWorkspace(workspace.id)}
                      className={`w-full min-h-[42px] px-3 py-2 rounded-[11px] text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isActive
                          ? 'os-glass-control-active text-ink'
                          : 'text-ink-muted hover:text-ink hover:bg-surface-raised/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        {renderWorkspaceIcon(workspace.id)}
                        <span className="truncate">{workspace.label}</span>
                      </span>
                      {count !== null && (
                        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-3 mt-6 border-t border-line space-y-1">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="w-full min-h-[38px] px-3 py-2 rounded-[10px] text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-raised/60 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>View Live Site</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[38px] px-3 py-2 rounded-[10px] text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-raised/60 flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>

          {/* Main Workspace Viewport */}
          <div className="w-full min-w-0 space-y-5">
            {/* Mobile Compact 4-Workspace Navigation */}
            <div className="lg:hidden space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-ink-muted truncate">{user.email}</p>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[36px] px-3 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
              <nav
                aria-label="Mobile admin sections"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-[12px] surface-inset"
              >
                {ADMIN_WORKSPACES.map((workspace) => {
                  const isActive = activeWorkspace.id === workspace.id;
                  const count = getWorkspaceCount(workspace.id);
                  return (
                    <button
                      key={workspace.id}
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleSelectWorkspace(workspace.id)}
                      className={`min-h-[40px] px-2.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? 'os-glass-control-active text-ink'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {renderWorkspaceIcon(workspace.id)}
                      <span className="truncate">{workspace.label}</span>
                      {count !== null && (
                        <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Clean Single-Row Workspace Header (Title + Single Contextual Primary Action) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
              <div className="space-y-0.5 min-w-0">
                <h1
                  id="admin-console-heading"
                  className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink"
                >
                  {activeWorkspace.label}
                </h1>
                <p className="text-xs text-ink-muted">{activeWorkspace.description}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(activeTab === 'bookings' || activeTab === 'calendar') && (
                  <button
                    type="button"
                    data-testid="admin-add-booking-button"
                    onClick={() => openNewBookingModal()}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                    <span>New Booking</span>
                  </button>
                )}
                {activeTab === 'customers' && (
                  <button
                    type="button"
                    onClick={handleCreateNewCustomer}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" aria-hidden="true" />
                    <span>Add Customer</span>
                  </button>
                )}
                {activeTab === 'services' && (
                  <button
                    type="button"
                    onClick={openNewServiceEditor}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add Service</span>
                  </button>
                )}
              </div>
            </div>

            {/* Clean Sub-View Switcher (2 to 4 Focused Items) */}
            {activeWorkspace.subTabs.length > 0 && (
              <div
                role="tablist"
                aria-label={`${activeWorkspace.label} views`}
                className="flex flex-wrap items-center gap-1 p-1 rounded-[12px] surface-inset self-start sm:inline-flex"
              >
                {activeWorkspace.subTabs.map((subTab) => {
                  const isSelected = activeTab === subTab.id;
                  return (
                    <button
                      key={subTab.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      data-testid={`admin-subtab-${subTab.id}`}
                      onClick={() => setActiveTab(subTab.id)}
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isSelected
                          ? 'os-glass-control-active text-ink shadow-xs'
                          : 'text-ink-muted hover:text-ink'
                      }`}
                    >
                      {subTab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Active Maintenance Mode Alert */}
            {settings.maintenanceMode && (
              <div
                role="alert"
                data-testid="admin-maintenance-active-banner"
                className="rounded-[12px] bg-amber-500/12 border border-amber-500/45 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 text-xs font-medium text-ink">
                  <AlertTriangle
                    className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-semibold">Maintenance Mode is ON.</strong> Visitors see
                    your temporary closure message everywhere except the Blog, Policies, and /admin.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSiteEditorSection('global');
                    setActiveTab('site');
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-[8px] os-glass-control text-xs font-semibold text-ink whitespace-nowrap cursor-pointer"
                >
                  Manage / Reopen Site
                </button>
              </div>
            )}

            {/* Feedback / Error Banners */}
            {feedback && (
              <div
                role="status"
                className="cockpit-panel rounded-[12px] text-ink px-4 py-3 text-xs font-semibold flex items-center gap-2 border-accent/35"
              >
                <Check className="w-4 h-4 text-accent-soft shrink-0" aria-hidden="true" />
                <span>{feedback}</span>
              </div>
            )}
            {dataError && (
              <div
                role="alert"
                className="rounded-[12px] bg-rose-500/12 border border-rose-500/35 text-rose-700 dark:text-rose-300 px-4 py-3 text-xs break-words"
              >
                {dataError}
              </div>
            )}

        {/* WORKSPACE 1: BOOKINGS QUEUE */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            {/* Slim Single-Line Overview Bar (Replaces 4 KPI Cards + 3 Block Cards) */}
            <div
              aria-label="Booking summary"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[12px] surface-inset px-4 py-2.5 text-xs"
            >
              <button
                type="button"
                onClick={() => jumpToActiveStatus('all')}
                className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  bookingsSubTab === 'active' && statusFilter === 'all'
                    ? 'text-ink font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>Active</span>
                <span className="font-mono tabular-nums text-ink font-semibold">
                  {openBookingsCount}
                </span>
              </button>
              <span className="text-line-strong" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => jumpToActiveStatus('pending')}
                className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  statusFilter === 'pending'
                    ? 'text-accent-soft font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>Pending</span>
                <span className="font-mono tabular-nums font-semibold text-accent-soft">
                  {pendingBookingsCount}
                </span>
              </button>
              <span className="text-line-strong" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => jumpToActiveStatus('ongoing')}
                className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  statusFilter === 'ongoing'
                    ? 'text-amber-600 dark:text-amber-300 font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>Ongoing</span>
                <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-300">
                  {ongoingBookingsCount}
                </span>
              </button>
              <span className="text-line-strong" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => jumpToActiveStatus('needs_reschedule')}
                className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  statusFilter === 'needs_reschedule'
                    ? 'text-rose-600 dark:text-rose-300 font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>Needs Reschedule</span>
                <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-300">
                  {needsRescheduleCount}
                </span>
              </button>
              <span className="hidden sm:inline text-line-strong" aria-hidden="true">·</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-ink-muted ml-auto">
                <span>Labor Rate</span>
                <span className="font-mono tabular-nums font-semibold text-ink">
                  ${settings.hourlyRate}/hr
                </span>
              </span>
            </div>

            {/* Single-Row Queue Switch + Status Dropdown + Search */}
            <div className="flex flex-col md:flex-row md:items-center gap-2.5">
              <div
                role="tablist"
                aria-label="Booking queues"
                className="inline-flex items-center gap-1 p-1 rounded-[10px] surface-inset self-start shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={bookingsSubTab === 'active'}
                  data-testid="bookings-subtab-active"
                  onClick={() => handleSwitchBookingsSubTab('active')}
                  className={`min-h-[36px] px-3 py-1 rounded-[8px] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    bookingsSubTab === 'active'
                      ? 'os-glass-control-active text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>Active</span>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {allGroupedBookings.activeTotal}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bookingsSubTab === 'archive'}
                  data-testid="bookings-subtab-archive"
                  onClick={() => handleSwitchBookingsSubTab('archive')}
                  className={`min-h-[36px] px-3 py-1 rounded-[8px] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    bookingsSubTab === 'archive'
                      ? 'os-glass-control-active text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>Closed</span>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {allGroupedBookings.archiveTotal}
                  </span>
                </button>
              </div>

              <select
                aria-label="Filter by booking status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
                className="min-h-[40px] px-3 rounded-[10px] input-inset text-xs font-medium shrink-0 md:w-48"
              >
                <option value="all">
                  {bookingsSubTab === 'active'
                    ? `All Active (${searchGroupedBookings.activeTotal})`
                    : `All Closed (${searchGroupedBookings.archiveTotal})`}
                </option>
                {getStatusFiltersForSubTab(bookingsSubTab).map((status) => {
                  const count = searchMatchedBookings.filter((b) => b.status === status).length;
                  return (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]} ({count})
                    </option>
                  );
                })}
              </select>

              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search bookings"
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  placeholder="Search reference, rider, scooter, address..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-[10px] input-inset text-xs"
                />
              </div>
            </div>

            {!gmailToken && (
              <div className="surface-inset rounded-[12px] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <p className="text-xs text-ink-secondary">
                  <span className="font-semibold text-ink">Gmail Auto-Emails:</span> Connect once
                  per session to send confirmation &amp; reschedule emails from{' '}
                  <span className="font-mono text-ink">
                    {resolveAdminCopyEmail(user.email, settings.email)}
                  </span>
                  .
                </p>
                <GoogleSignInButton
                  onClick={handleConnectGmailOnBookings}
                  loading={connectingGmail}
                  label="Connect Gmail"
                />
              </div>
            )}

            {duplicateConflicts.length > 0 && (
              <div
                role="alert"
                data-testid="admin-duplicate-conflicts-banner"
                className="rounded-[18px] bg-rose-500/10 border border-rose-500/45 p-5 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="text-sm font-semibold text-ink">
                      Duplicate Timeslot Conflict Detected ({duplicateConflicts.length})
                    </h2>
                    <p className="text-xs text-ink-secondary leading-relaxed">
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
                      className="surface-inset rounded-[12px] border border-rose-500/30 p-3.5 space-y-2.5"
                    >
                      <div className="font-mono text-xs font-semibold text-rose-700 dark:text-rose-300">
                        {formatBookingDate(conflict.bookingDate)} · {conflict.preferredWindow} (
                        {conflict.bookings.length} active bookings)
                      </div>
                      <div className="divide-y divide-line">
                        {conflict.bookings.map((cb) => (
                          <div
                            key={cb.id}
                            className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="text-ink">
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
                                className="min-h-[32px] px-3 py-1 rounded-[8px] os-glass-control font-semibold cursor-pointer"
                              >
                                Reschedule
                              </button>
                              <button
                                type="button"
                                disabled={updatingStatusId === cb.id}
                                onClick={() => handleQuickStatusChange(cb, 'cancelled')}
                                className="min-h-[32px] px-3 py-1 rounded-[8px] border border-rose-500/45 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white font-semibold cursor-pointer disabled:opacity-50"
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
                className="cockpit-panel rounded-[22px] text-ink p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                  <div>
                    <span className="font-mono text-xs text-ink-muted">EDITING BOOKING</span>
                    <h2 className="text-xl font-semibold text-ink">
                      {editingBooking.referenceId} · {editingBooking.riderName}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingBooking(null)}
                    className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <p className="text-xs text-ink-secondary">
                  This booking is currently hidden by your active filter. Clear filters to view its
                  card, or save changes here.
                </p>
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      revealBookingInBookingsTab(editingBooking);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                  >
                    Show Booking Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBooking(null)}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-cta-glow text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </form>
            )}

            {filteredBookings.length === 0 ? (
              <div className="cockpit-panel rounded-[20px] p-10 text-center space-y-3">
                <p className="text-sm font-medium text-ink">
                  {bookingsSubTab === 'active'
                    ? 'No active bookings match this view.'
                    : 'No completed or cancelled bookings match this view.'}
                </p>
                <p className="text-xs text-ink-muted">
                  {bookingsSubTab === 'active'
                    ? 'Upcoming, ongoing, and needs-reschedule appointments appear here in real time.'
                    : 'Finished and cancelled jobs move here automatically once closed.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openNewBookingModal()}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    New Booking
                  </button>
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
                        className="min-h-[40px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                      >
                        View{' '}
                        {bookingsSubTab === 'active'
                          ? `${searchGroupedBookings.archiveTotal} match${searchGroupedBookings.archiveTotal === 1 ? '' : 'es'} in Closed`
                          : `${searchGroupedBookings.activeTotal} match${searchGroupedBookings.activeTotal === 1 ? '' : 'es'} in Active`}
                      </button>
                    )}
                </div>
              </div>
            ) : (
              <div
                data-testid="admin-bookings-split-workspace"
                className="cockpit-panel rounded-[20px] overflow-hidden border border-line"
              >
                {(() => {
                  const currentTabBlockKeys: readonly BookingBlockKey[] =
                    bookingsSubTab === 'active'
                      ? ACTIVE_BOOKING_BLOCK_KEYS
                      : ARCHIVE_BOOKING_BLOCK_KEYS;
                  const allBlocksCollapsed = currentTabBlockKeys.every((k) =>
                    collapsedBookingBlocks.includes(k),
                  );

                  const forcedExpandedBlocks: BookingBlockKey[] = [];
                  for (const activeId of [
                    focusedBooking?.id,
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

                  const sidebarSections: ReadonlyArray<{
                    blockKey: BookingBlockKey;
                    title: string;
                    items: BookingRecord[];
                    dotClass: string;
                  }> =
                    bookingsSubTab === 'active'
                      ? [
                          ...(statusFilter === 'all' ||
                          statusFilter === 'pending' ||
                          statusFilter === 'contacted' ||
                          statusFilter === 'confirmed'
                            ? [
                                {
                                  blockKey: 'upcoming' as const,
                                  title: 'Upcoming',
                                  items: groupedVisibleBookings.upcoming,
                                  dotClass: 'bg-emerald-500',
                                },
                              ]
                            : []),
                          ...(statusFilter === 'all' || statusFilter === 'ongoing'
                            ? [
                                {
                                  blockKey: 'ongoing' as const,
                                  title: 'Ongoing',
                                  items: groupedVisibleBookings.ongoing,
                                  dotClass: 'bg-amber-500',
                                },
                              ]
                            : []),
                          ...(statusFilter === 'all' || statusFilter === 'needs_reschedule'
                            ? [
                                {
                                  blockKey: 'needs_reschedule' as const,
                                  title: 'Needs Reschedule',
                                  items: groupedVisibleBookings.needsReschedule,
                                  dotClass: 'bg-rose-500',
                                },
                              ]
                            : []),
                        ]
                      : [
                          ...(statusFilter === 'all' || statusFilter === 'completed'
                            ? [
                                {
                                  blockKey: 'completed' as const,
                                  title: 'Completed',
                                  items: groupedVisibleBookings.completed,
                                  dotClass: 'bg-emerald-500',
                                },
                              ]
                            : []),
                          ...(statusFilter === 'all' || statusFilter === 'cancelled'
                            ? [
                                {
                                  blockKey: 'cancelled' as const,
                                  title: 'Cancelled',
                                  items: groupedVisibleBookings.cancelled,
                                  dotClass: 'bg-ink-muted',
                                },
                              ]
                            : []),
                        ];

                  const activeDetail = focusedBooking;
                  const isUpdatingDetail = activeDetail
                    ? updatingStatusId === activeDetail.id
                    : false;
                  const isConfirmOpen = activeDetail
                    ? confirmingBookingId === activeDetail.id
                    : false;
                  const isMessagesOpen = activeDetail
                    ? messagingBookingId === activeDetail.id
                    : false;
                  const isEditingDetail = activeDetail
                    ? editingBooking?.id === activeDetail.id
                    : false;
                  const detailDateBadge = activeDetail
                    ? getBookingDateBadgeParts(
                        activeDetail.bookingDate,
                        activeDetail.preferredDay,
                        todayDateKey,
                        { isClosed: isClosedBookingStatus(activeDetail.status) },
                      )
                    : null;
                  const detailSentLabel = activeDetail
                    ? formatConfirmationTimestamp(activeDetail.confirmationSentAt)
                    : '';

                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] min-h-[620px]">
                      {/* LEFT SIDEBAR: Organized Pick-List */}
                      <aside
                        aria-label="Organized bookings list"
                        data-testid="admin-bookings-sidebar"
                        className={`border-b lg:border-b-0 lg:border-r border-line flex flex-col bg-surface/35 ${
                          mobileBookingDetailOpen ? 'hidden lg:flex' : 'flex'
                        }`}
                      >
                        {/* Sidebar Controls Bar */}
                        <div className="px-3.5 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-2 bg-surface/60">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer">
                            <input
                              type="checkbox"
                              checked={
                                filteredBookings.length > 0 &&
                                filteredBookings.every((b) => selectedBookingIds.includes(b.id))
                              }
                              onChange={handleToggleSelectAllVisibleBookings}
                              className="w-3.5 h-3.5 accent-[#E8452C] cursor-pointer"
                            />
                            <span>All ({filteredBookings.length})</span>
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedBookingBlocks((prev) =>
                                toggleCollapseAllBlocks(prev, currentTabBlockKeys),
                              )
                            }
                            className="text-[11px] font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                          >
                            {allBlocksCollapsed ? (
                              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{allBlocksCollapsed ? 'Expand' : 'Collapse'}</span>
                          </button>
                        </div>

                        {/* Bulk Delete Strip (only when rows checked) */}
                        {selectedBookingIds.length > 0 && (
                          <div className="px-3.5 py-2 border-b border-line bg-rose-500/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-[11px] font-semibold text-ink">
                              {selectedBookingIds.length} selected
                            </span>
                            {confirmBulkDeleteBookings ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={bulkDeletingBookings}
                                  onClick={handleBulkDeleteBookings}
                                  className="px-2.5 py-1 rounded-[7px] bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {bulkDeletingBookings ? 'Deleting...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmBulkDeleteBookings(false)}
                                  className="px-2 py-1 rounded-[7px] os-glass-control text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setConfirmBulkDeleteBookings(true)}
                                  className="px-2.5 py-1 rounded-[7px] bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedBookingIds([])}
                                  className="px-2 py-1 rounded-[7px] os-glass-control text-[11px] cursor-pointer"
                                >
                                  Clear
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Grouped Scrollable Pick-List */}
                        <div
                          data-testid={
                            bookingsSubTab === 'archive'
                              ? 'closed-bookings-archive'
                              : 'active-bookings-list'
                          }
                          className="flex-1 lg:max-h-[780px] lg:overflow-y-auto divide-y divide-line"
                        >
                          {sidebarSections.map((group) => {
                            const isOpen = isBookingBlockExpanded(
                              group.blockKey,
                              collapsedBookingBlocks,
                              forcedExpandedBlocks,
                            );
                            return (
                              <section
                                key={group.blockKey}
                                data-testid={`booking-block-${group.blockKey}`}
                                aria-label={group.title}
                              >
                                <button
                                  type="button"
                                  aria-expanded={isOpen}
                                  onClick={() =>
                                    setCollapsedBookingBlocks((prev) =>
                                      toggleCollapsedBlockKey(prev, group.blockKey),
                                    )
                                  }
                                  className="w-full px-3.5 py-2 flex items-center justify-between gap-2 bg-canvas/70 hover:bg-canvas text-left sticky top-0 z-10 border-b border-line/70 cursor-pointer"
                                >
                                  <span className="inline-flex items-center gap-2 min-w-0">
                                    {isOpen ? (
                                      <ChevronDown
                                        className="w-3.5 h-3.5 text-ink-muted shrink-0"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <ChevronRight
                                        className="w-3.5 h-3.5 text-ink-muted shrink-0"
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${group.dotClass}`}
                                      aria-hidden="true"
                                    />
                                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary truncate">
                                      {group.title}
                                    </span>
                                  </span>
                                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                    {group.items.length}
                                  </span>
                                </button>

                                {isOpen && (
                                  <div className="divide-y divide-line/70">
                                    {group.items.length === 0 ? (
                                      <p className="px-4 py-4 text-xs text-ink-muted">
                                        No bookings in this group.
                                      </p>
                                    ) : (
                                      group.items.map((item) => {
                                        const isActive = activeDetail?.id === item.id;
                                        const isChecked = selectedBookingIds.includes(item.id);
                                        const badge = getBookingDateBadgeParts(
                                          item.bookingDate,
                                          item.preferredDay,
                                          todayDateKey,
                                          { isClosed: isClosedBookingStatus(item.status) },
                                        );
                                        return (
                                          <div
                                            key={item.id}
                                            id={`booking-row-${item.id}`}
                                            data-testid={`booking-row-${item.id}`}
                                            className={`flex items-start gap-2.5 px-3.5 py-3 transition-colors ${
                                              isActive
                                                ? 'bg-accent/[0.11] shadow-[inset_3px_0_0_var(--cockpit-accent)]'
                                                : 'hover:bg-surface/80'
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              aria-label={`Select booking ${item.referenceId}`}
                                              checked={isChecked}
                                              onChange={() => toggleBookingSelection(item.id)}
                                              className="w-3.5 h-3.5 mt-1 accent-[#E8452C] shrink-0 cursor-pointer"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => handleSelectBookingForDetail(item)}
                                              aria-current={isActive ? 'true' : undefined}
                                              className="flex-1 min-w-0 text-left space-y-1 cursor-pointer"
                                            >
                                              <div className="flex items-baseline justify-between gap-2">
                                                <span className="text-sm font-semibold text-ink truncate">
                                                  {item.riderName}
                                                </span>
                                                <span
                                                  className={`font-mono text-[11px] font-semibold shrink-0 tabular-nums ${
                                                    badge.relativeTag === 'TODAY'
                                                      ? 'text-accent'
                                                      : badge.relativeTag === 'PAST DUE'
                                                        ? 'text-rose-600 dark:text-rose-300'
                                                        : 'text-ink-muted'
                                                  }`}
                                                >
                                                  {badge.relativeTag
                                                    ? badge.relativeTag
                                                    : badge.hasExactDate
                                                      ? `${badge.monthShort} ${badge.dayNumber}`
                                                      : badge.weekdayShort}
                                                </span>
                                              </div>

                                              <div className="text-xs text-ink-secondary truncate">
                                                {item.scooterModel} · {item.preferredWindow}
                                              </div>

                                              <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                                                <span
                                                  className={`inline-flex items-center gap-1.5 font-semibold ${BOOKING_STATUS_META[item.status].textColorClass}`}
                                                >
                                                  <span
                                                    className={`w-1.5 h-1.5 rounded-full ${BOOKING_STATUS_META[item.status].dotColorClass}`}
                                                    aria-hidden="true"
                                                  />
                                                  {STATUS_LABELS[item.status]}
                                                </span>
                                                <span className="text-ink-muted tabular-nums">
                                                  {item.estimatedLaborLabel}
                                                </span>
                                              </div>

                                              {conflictBookingIds.has(item.id) && (
                                                <div className="font-mono text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                                                  Duplicate slot conflict
                                                </div>
                                              )}
                                            </button>
                                          </div>
                                        );
                                      })
                                    )}
                                  </div>
                                )}
                              </section>
                            );
                          })}
                        </div>
                      </aside>

                      {/* CENTRAL DETAIL AREA: Full Booking Workspace */}
                      <section
                        id="booking-detail-pane"
                        data-testid="admin-booking-detail-pane"
                        aria-label="Selected booking details"
                        className={`p-5 sm:p-7 flex-1 min-w-0 flex flex-col gap-6 ${
                          mobileBookingDetailOpen ? 'flex' : 'hidden lg:flex'
                        }`}
                      >
                        {!activeDetail || !detailDateBadge ? (
                          <div className="flex-1 flex flex-col items-center justify-center text-center py-16 space-y-2">
                            <p className="text-sm font-semibold text-ink">
                              Select a booking from the list
                            </p>
                            <p className="text-xs text-ink-muted">
                              All customer contact info, repair scope, notes, and messages open
                              right here.
                            </p>
                          </div>
                        ) : (
                          <>
                            {/* Mobile Back Trigger */}
                            <button
                              type="button"
                              onClick={() => setMobileBookingDetailOpen(false)}
                              className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-ink self-start cursor-pointer"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Back to Bookings List</span>
                            </button>

                            {/* Detail Header */}
                            <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4 border-b border-line pb-5">
                              <div className="space-y-2 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                                  <span className="font-bold text-ink">
                                    {activeDetail.referenceId}
                                  </span>
                                  <span className="text-ink-muted">·</span>
                                  <span
                                    className={`inline-flex items-center gap-1.5 font-semibold ${BOOKING_STATUS_META[activeDetail.status].textColorClass}`}
                                  >
                                    <span
                                      className={`w-2 h-2 rounded-full ${BOOKING_STATUS_META[activeDetail.status].dotColorClass}`}
                                      aria-hidden="true"
                                    />
                                    {STATUS_LABELS[activeDetail.status]}
                                  </span>
                                  {detailDateBadge.relativeTag && (
                                    <span
                                      className={`px-2 py-0.5 rounded-[5px] text-[10px] font-bold uppercase ${
                                        detailDateBadge.relativeTag === 'TODAY'
                                          ? 'os-cta-glow'
                                          : detailDateBadge.relativeTag === 'TOMORROW'
                                            ? 'bg-amber-400 text-[#121214]'
                                            : 'bg-rose-500/20 text-rose-700 dark:text-rose-200'
                                      }`}
                                    >
                                      {detailDateBadge.relativeTag}
                                    </span>
                                  )}
                                  {conflictBookingIds.has(activeDetail.id) && (
                                    <span className="px-2 py-0.5 rounded-[5px] bg-rose-500/15 text-rose-700 dark:text-rose-300 text-[10px] font-bold uppercase">
                                      Duplicate Slot Conflict
                                    </span>
                                  )}
                                </div>

                                <h2 className="text-2xl sm:text-[26px] font-bold text-ink tracking-tight leading-tight">
                                  {activeDetail.riderName}
                                </h2>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-secondary">
                                  <span className="font-semibold text-ink">
                                    {detailDateBadge.fullDateLabel}
                                  </span>
                                  <span className="font-mono text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-500/12 border border-amber-500/25 px-2 py-0.5 rounded-[6px] tabular-nums">
                                    {activeDetail.preferredWindow}
                                  </span>
                                  <span className="font-mono font-semibold text-ink tabular-nums">
                                    {activeDetail.estimatedLaborLabel}
                                  </span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <label className="sr-only" htmlFor={`detail-status-${activeDetail.id}`}>
                                  Booking status
                                </label>
                                <select
                                  id={`detail-status-${activeDetail.id}`}
                                  disabled={isUpdatingDetail}
                                  value={activeDetail.status}
                                  onChange={(e) =>
                                    handleQuickStatusChange(
                                      activeDetail,
                                      e.target.value as BookingStatus,
                                    )
                                  }
                                  className="min-h-[38px] px-3 py-1.5 rounded-[10px] input-inset text-xs font-semibold cursor-pointer disabled:opacity-50"
                                >
                                  {BOOKING_STATUSES.map((st) => (
                                    <option key={st} value={st}>
                                      Status: {STATUS_LABELS[st]}
                                    </option>
                                  ))}
                                </select>

                                {confirmDeleteBookingId === activeDetail.id ? (
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteBooking(activeDetail.id)}
                                      className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteBookingId(null)}
                                      className="min-h-[38px] px-2.5 py-1.5 rounded-[10px] os-glass-control text-xs cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={`Delete booking ${activeDetail.referenceId}`}
                                    onClick={() => setConfirmDeleteBookingId(activeDetail.id)}
                                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[10px] os-glass-control text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* 1-Click Workflow Status Bar */}
                            <div
                              role="group"
                              aria-label={`Transition status for ${activeDetail.referenceId}`}
                              className="flex flex-wrap items-center gap-1.5"
                            >
                              {WORKFLOW_STATUS_STEPS.map((step) => {
                                const isCurrent = activeDetail.status === step;
                                const activeClasses =
                                  step === 'contacted'
                                    ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/45'
                                    : step === 'confirmed'
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/45'
                                      : step === 'ongoing'
                                        ? 'bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/45'
                                        : step === 'completed'
                                          ? 'bg-surface-raised text-ink border-line-strong'
                                          : 'bg-accent/15 text-accent-soft border-accent/50';
                                return (
                                  <button
                                    key={step}
                                    type="button"
                                    disabled={isUpdatingDetail || isCurrent}
                                    aria-pressed={isCurrent}
                                    onClick={() => handleQuickStatusChange(activeDetail, step)}
                                    className={`min-h-[32px] px-3 py-1 rounded-[8px] border font-mono text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                      isCurrent
                                        ? `${activeClasses} cursor-default`
                                        : 'bg-surface border-line text-ink-muted hover:text-ink hover:border-line-strong cursor-pointer disabled:opacity-50'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isCurrent
                                          ? BOOKING_STATUS_META[step].dotColorClass
                                          : 'bg-ink-muted/40'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    {STATUS_LABELS[step]}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                disabled={
                                  isUpdatingDetail || activeDetail.status === 'needs_reschedule'
                                }
                                aria-pressed={activeDetail.status === 'needs_reschedule'}
                                onClick={() =>
                                  handleQuickStatusChange(activeDetail, 'needs_reschedule')
                                }
                                className={`min-h-[32px] px-3 py-1 rounded-[8px] border font-mono text-[11px] font-semibold transition-colors inline-flex items-center gap-1.5 ${
                                  activeDetail.status === 'needs_reschedule'
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-200 border-rose-500/50 cursor-default'
                                    : 'bg-surface border-rose-500/30 text-rose-700 dark:text-rose-300 hover:border-rose-500/60 cursor-pointer disabled:opacity-50'
                                }`}
                              >
                                <CalendarClock className="w-3 h-3" aria-hidden="true" />
                                Needs Reschedule
                              </button>
                            </div>

                            {/* Central Action & View Bar */}
                            <div className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBooking(null);
                                  setConfirmingBookingId(null);
                                  setMessagingBookingId(null);
                                }}
                                className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold cursor-pointer transition-colors ${
                                  !isEditingDetail && !isConfirmOpen && !isMessagesOpen
                                    ? 'os-glass-control-active text-ink'
                                    : 'os-glass-control'
                                }`}
                              >
                                Overview
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBooking(null);
                                  setMessagingBookingId(null);
                                  setConfirmingBookingId(isConfirmOpen ? null : activeDetail.id);
                                }}
                                className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isConfirmOpen
                                    ? 'os-glass-control-active text-ink'
                                    : activeDetail.status === 'pending' ||
                                        !activeDetail.confirmationSentAt
                                      ? 'os-cta-glow'
                                      : 'os-glass-control'
                                }`}
                              >
                                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                                {activeDetail.confirmationSentAt
                                  ? 'Resend Confirmation'
                                  : 'Send Confirmation'}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBooking(null);
                                  setConfirmingBookingId(null);
                                  setMessagingBookingId(isMessagesOpen ? null : activeDetail.id);
                                }}
                                className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isMessagesOpen
                                    ? 'os-glass-control-active text-ink'
                                    : 'os-glass-control'
                                }`}
                              >
                                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                Updates &amp; Chat
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmingBookingId(null);
                                  setMessagingBookingId(null);
                                  setEditCustomerUpdate('');
                                  setEditingBooking(isEditingDetail ? null : { ...activeDetail });
                                }}
                                className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                  isEditingDetail
                                    ? 'os-glass-control-active text-ink'
                                    : 'os-glass-control'
                                }`}
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                Edit Details
                              </button>

                              <div className="flex items-center gap-2 sm:ml-auto">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPendingCalendarBooking(activeDetail);
                                    setActiveTab('calendar');
                                  }}
                                  className="min-h-[36px] px-3 py-1.5 rounded-[9px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <CalendarPlus
                                    className="w-3.5 h-3.5 text-accent-soft"
                                    aria-hidden="true"
                                  />
                                  Calendar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPendingTaskBooking(activeDetail);
                                    setActiveTab('tasks');
                                  }}
                                  className="min-h-[36px] px-3 py-1.5 rounded-[9px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <CheckSquare
                                    className="w-3.5 h-3.5 text-accent-soft"
                                    aria-hidden="true"
                                  />
                                  Tasks
                                </button>
                              </div>
                            </div>

                            {/* CENTRAL BODY: Overview, Edit Form, Confirmation Composer, or Chat */}
                            {isEditingDetail && editingBooking ? (
                              <form onSubmit={handleSaveBookingEdit} className="space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-status-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Status
                                    </label>
                                    <select
                                      id={`edit-status-${activeDetail.id}`}
                                      value={editingBooking.status}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          status: e.target.value as BookingStatus,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                                      htmlFor={`edit-booking-date-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Appointment Date
                                    </label>
                                    <input
                                      id={`edit-booking-date-${activeDetail.id}`}
                                      type="date"
                                      value={editingBooking.bookingDate ?? ''}
                                      onChange={(e) => {
                                        const nextDate = e.target.value;
                                        const derivedDay = nextDate
                                          ? (getWeekdayNameFromDateKey(
                                              nextDate,
                                            ) as OperatingDay | null)
                                          : null;
                                        setEditingBooking({
                                          ...editingBooking,
                                          bookingDate: nextDate || undefined,
                                          preferredDay: derivedDay ?? editingBooking.preferredDay,
                                        });
                                      }}
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
                                    />
                                  </div>

                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-day-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Scheduled Day
                                    </label>
                                    <select
                                      id={`edit-day-${activeDetail.id}`}
                                      value={editingBooking.preferredDay}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          preferredDay: e.target.value as OperatingDay,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                                    >
                                      {ALL_WEEKDAYS.map((day) => (
                                        <option key={day} value={day}>
                                          {day}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-window-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Time Window (1 Booking Max)
                                    </label>
                                    <select
                                      id={`edit-window-${activeDetail.id}`}
                                      value={editingBooking.preferredWindow}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          preferredWindow: e.target.value as TimeWindow,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                                              {takenByOther
                                                ? `${slot} — Booked (Unavailable)`
                                                : slot}
                                            </option>
                                          );
                                        })}
                                    </select>
                                  </div>

                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-estimate-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Quoted Labor Label
                                    </label>
                                    <input
                                      id={`edit-estimate-${activeDetail.id}`}
                                      type="text"
                                      value={editingBooking.estimatedLaborLabel}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          estimatedLaborLabel: e.target.value,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                                    />
                                  </div>

                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-scooter-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Scooter Model
                                    </label>
                                    <input
                                      id={`edit-scooter-${activeDetail.id}`}
                                      type="text"
                                      value={editingBooking.scooterModel}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          scooterModel: e.target.value,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-contact-email-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Rider Contact Email
                                    </label>
                                    <input
                                      id={`edit-contact-email-${activeDetail.id}`}
                                      type="email"
                                      value={editingBooking.contactEmail}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          contactEmail: e.target.value,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                                    />
                                  </div>

                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-contact-phone-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Rider Phone
                                    </label>
                                    <input
                                      id={`edit-contact-phone-${activeDetail.id}`}
                                      type="tel"
                                      value={editingBooking.contactPhone}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          contactPhone: e.target.value,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                                    />
                                  </div>

                                  <div className="sm:col-span-2 space-y-1">
                                    <label
                                      htmlFor={`edit-address-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Service Address
                                    </label>
                                    <input
                                      id={`edit-address-${activeDetail.id}`}
                                      type="text"
                                      value={editingBooking.address}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          address: e.target.value,
                                        })
                                      }
                                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-admin-notes-${activeDetail.id}`}
                                      className="text-xs font-semibold"
                                    >
                                      Internal Mechanic Notes (Private)
                                    </label>
                                    <textarea
                                      id={`edit-admin-notes-${activeDetail.id}`}
                                      rows={3}
                                      value={editingBooking.adminNotes}
                                      onChange={(e) =>
                                        setEditingBooking({
                                          ...editingBooking,
                                          adminNotes: e.target.value,
                                        })
                                      }
                                      placeholder="Private parts cost, torque specs, diagnostic findings..."
                                      className="w-full p-3 rounded-[10px] input-inset text-sm"
                                    />
                                  </div>

                                  <div className="space-y-1">
                                    <label
                                      htmlFor={`edit-customer-update-${activeDetail.id}`}
                                      className="text-xs font-semibold text-accent-soft"
                                    >
                                      Post Repair Update to Customer (Optional)
                                    </label>
                                    <textarea
                                      id={`edit-customer-update-${activeDetail.id}`}
                                      rows={3}
                                      maxLength={1500}
                                      value={editCustomerUpdate}
                                      onChange={(e) => setEditCustomerUpdate(e.target.value)}
                                      placeholder="e.g. Replaced rear inner tube, adjusted brake caliper..."
                                      className="w-full p-3 rounded-[10px] input-inset border-accent/40 text-sm"
                                    />
                                  </div>
                                </div>

                                {editSlotConflict && (
                                  <p
                                    role="alert"
                                    className="rounded-[10px] bg-rose-500/12 border border-rose-500/40 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
                                  >
                                    This date and arrival window is already reserved by another
                                    active booking. Pick an open date or time window (or set status
                                    to Cancelled / Completed).
                                  </p>
                                )}

                                <div className="flex items-center justify-end gap-3 pt-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingBooking(null);
                                      setEditCustomerUpdate('');
                                    }}
                                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={savingBooking || editSlotConflict}
                                    className="min-h-[40px] px-5 py-2 rounded-[10px] os-cta-glow disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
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
                            ) : isConfirmOpen ? (
                              <BookingConfirmationModal
                                booking={activeDetail}
                                settings={settings}
                                adminEmail={user.email ?? ''}
                                saving={savingConfirmation}
                                onClose={() => setConfirmingBookingId(null)}
                                onTriggerConfirmationEmail={triggerConfirmationEmail}
                                onRecordConfirmation={handleRecordConfirmation}
                              />
                            ) : isMessagesOpen ? (
                              <BookingMessagesPanel
                                booking={activeDetail}
                                viewerRole="admin"
                                viewerUid={user.uid}
                                viewerEmail={user.email ?? ''}
                                viewerName={settings.businessName}
                                businessName={settings.businessName}
                                surface="light"
                                onUpdateStatus={async (nextStatus) => {
                                  if (
                                    shouldPromptAutoConfirmationEmail(
                                      activeDetail.status,
                                      nextStatus,
                                    )
                                  ) {
                                    setPendingConfirmEmailAction({
                                      booking: activeDetail,
                                      source: 'messages',
                                    });
                                    return;
                                  }
                                  if (
                                    shouldPromptRescheduleReminderEmail(
                                      activeDetail.status,
                                      nextStatus,
                                    )
                                  ) {
                                    setPendingRescheduleEmailAction({
                                      booking: activeDetail,
                                      source: 'messages',
                                    });
                                    return;
                                  }
                                  await updateAdminBookingStatus(activeDetail.id, nextStatus);
                                  showToast(
                                    `Updated ${activeDetail.referenceId} status to ${STATUS_LABELS[nextStatus]}.`,
                                  );
                                }}
                                onMessageDeleted={(deletedMsg) => {
                                  const kind = getBookingMessageKindLabel(deletedMsg.messageType);
                                  showToast(
                                    `Deleted ${kind} from ${activeDetail.referenceId}.`,
                                  );
                                }}
                              />
                            ) : (
                              /* Default Overview Panel */
                              <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* Customer & Location Details */}
                                  <div className="space-y-3">
                                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                      Customer &amp; Dispatch Location
                                    </h3>
                                    <dl className="divide-y divide-line border-t border-b border-line text-sm">
                                      <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-ink-muted inline-flex items-center gap-1.5 shrink-0">
                                          <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                                          Phone
                                        </dt>
                                        <dd className="text-ink font-medium text-right">
                                          {activeDetail.contactPhone ? (
                                            <a
                                              href={`tel:${activeDetail.contactPhone.replace(/[^\d+]/g, '')}`}
                                              className="hover:underline"
                                            >
                                              {activeDetail.contactPhone}
                                            </a>
                                          ) : (
                                            '—'
                                          )}
                                        </dd>
                                      </div>
                                      <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-ink-muted inline-flex items-center gap-1.5 shrink-0">
                                          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                                          Email
                                        </dt>
                                        <dd className="text-ink font-medium text-right break-all">
                                          {activeDetail.contactEmail ? (
                                            <a
                                              href={`mailto:${activeDetail.contactEmail}`}
                                              className="hover:underline"
                                            >
                                              {activeDetail.contactEmail}
                                            </a>
                                          ) : (
                                            '—'
                                          )}
                                        </dd>
                                      </div>
                                      <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-ink-muted inline-flex items-center gap-1.5 shrink-0">
                                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                                          Address
                                        </dt>
                                        <dd className="text-ink font-medium text-right">
                                          {activeDetail.address ? (
                                            <a
                                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeDetail.address)}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="hover:underline inline-flex items-center gap-1 justify-end"
                                            >
                                              <span>{activeDetail.address}</span>
                                              <ExternalLink
                                                className="w-3 h-3 text-ink-muted shrink-0"
                                                aria-hidden="true"
                                              />
                                            </a>
                                          ) : (
                                            '—'
                                          )}
                                        </dd>
                                      </div>
                                      <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-ink-muted shrink-0">Confirmation</dt>
                                        <dd className="text-right font-mono text-xs">
                                          {detailSentLabel ? (
                                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                              Sent {detailSentLabel}
                                            </span>
                                          ) : (
                                            <span className="text-ink-muted">Not sent yet</span>
                                          )}
                                        </dd>
                                      </div>
                                    </dl>
                                  </div>

                                  {/* Scooter & Repair Scope */}
                                  <div className="space-y-3">
                                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                      Scooter &amp; Repair Scope
                                    </h3>
                                    <dl className="divide-y divide-line border-t border-b border-line text-sm">
                                      <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-ink-muted shrink-0">Scooter</dt>
                                        <dd className="text-ink font-semibold text-right">
                                          {activeDetail.scooterModel || '—'}
                                        </dd>
                                      </div>
                                      <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-ink-muted shrink-0">Estimated Labor</dt>
                                        <dd className="text-ink font-mono font-semibold text-right tabular-nums">
                                          {activeDetail.estimatedLaborLabel}
                                        </dd>
                                      </div>
                                      <div className="py-2.5 space-y-1.5">
                                        <dt className="text-ink-muted">Selected Services</dt>
                                        <dd className="text-ink">
                                          {activeDetail.serviceTitles.length > 0 ? (
                                            <ul className="space-y-1 text-sm">
                                              {activeDetail.serviceTitles.map((title) => (
                                                <li
                                                  key={title}
                                                  className="flex items-start gap-2"
                                                >
                                                  <Check
                                                    className="w-3.5 h-3.5 text-accent shrink-0 mt-1"
                                                    aria-hidden="true"
                                                  />
                                                  <span>{title}</span>
                                                </li>
                                              ))}
                                            </ul>
                                          ) : (
                                            <span className="text-ink-muted text-xs">
                                              No specific services listed
                                            </span>
                                          )}
                                        </dd>
                                      </div>
                                    </dl>
                                  </div>
                                </div>

                                {/* Rider & Mechanic Notes */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                                  <div className="space-y-1.5">
                                    <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                      Rider Notes
                                    </h3>
                                    <div className="rounded-[12px] surface-inset p-3.5 text-sm text-ink-secondary min-h-[76px] whitespace-pre-line">
                                      {activeDetail.notes?.trim()
                                        ? activeDetail.notes
                                        : 'No notes provided by the rider.'}
                                    </div>
                                  </div>

                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                        Private Mechanic Notes
                                      </h3>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmingBookingId(null);
                                          setMessagingBookingId(null);
                                          setEditCustomerUpdate('');
                                          setEditingBooking({ ...activeDetail });
                                        }}
                                        className="text-xs font-medium text-accent hover:underline cursor-pointer"
                                      >
                                        Edit notes
                                      </button>
                                    </div>
                                    <div className="rounded-[12px] surface-inset p-3.5 text-sm text-sky-700 dark:text-sky-300 min-h-[76px] whitespace-pre-line">
                                      {activeDetail.adminNotes?.trim()
                                        ? activeDetail.adminNotes
                                        : 'No private mechanic notes yet.'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </section>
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
            onAddBookingForDate={(dateKey) => openNewBookingModal(dateKey)}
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

        {/* WORKSPACE 2: CUSTOMERS CRM */}
        {activeTab === 'customers' && (
          <div className="space-y-5">
            <div className="relative w-full sm:max-w-md">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search customers"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search rider name, email, phone, or scooter..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-[10px] input-inset text-xs"
              />
            </div>

            {editingCustomer && editingCustomerKey === '__new__' && (
              <form
                onSubmit={handleSaveCustomer}
                className="cockpit-panel rounded-[22px] text-ink p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-line pb-3">
                  <h2 className="text-lg font-semibold text-ink">
                    New Customer Equipment &amp; Contact Profile
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null);
                      setEditingCustomerKey(null);
                    }}
                    className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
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
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="cust-new-notes" className="text-xs font-semibold">
                    Mechanic Service History &amp; Notes
                  </label>
                  <textarea
                    id="cust-new-notes"
                    rows={3}
                    value={editingCustomer.mechanicNotes}
                    onChange={(e) =>
                      setEditingCustomer({ ...editingCustomer, mechanicNotes: e.target.value })
                    }
                    className="w-full p-3 rounded-[10px] input-inset text-sm"
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCustomer(null);
                      setEditingCustomerKey(null);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingCustomer}
                    className="min-h-[40px] px-5 py-2 rounded-[10px] os-cta-glow text-xs font-semibold cursor-pointer"
                  >
                    {savingCustomer ? 'Saving...' : 'Save Customer Profile'}
                  </button>
                </div>
              </form>
            )}

            {aggregatedCustomers.length === 0 ? (
              <div className="cockpit-panel rounded-[20px] p-10 text-center text-sm text-ink-muted">
                No customer records yet. Customer entries automatically populate from incoming
                bookings or can be added manually above.
              </div>
            ) : (
              <div className="space-y-4">
                {/* Bulk Selection Bar for Customers */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] surface-inset px-4 py-2.5">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink-secondary cursor-pointer">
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
                      <span className="font-mono text-[11px] text-ink-muted">
                        {selectedCustomerKeys.length} SELECTED
                      </span>
                      {confirmBulkDeleteCustomers ? (
                        <>
                          <button
                            type="button"
                            disabled={bulkDeletingCustomers}
                            onClick={handleBulkDeleteCustomers}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                          >
                            {bulkDeletingCustomers
                              ? 'Deleting...'
                              : `Confirm Delete (${selectedCustomerKeys.length}) & Bookings`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDeleteCustomers(false)}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] os-glass-control text-xs cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmBulkDeleteCustomers(true)}
                            className="min-h-[34px] px-3 py-1 rounded-[9px] bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-600 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete Selected ({selectedCustomerKeys.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCustomerKeys([])}
                            className="min-h-[34px] px-2.5 py-1 rounded-[9px] os-glass-control text-xs cursor-pointer"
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
                          className={`cockpit-panel rounded-[18px] p-5 flex flex-col justify-between gap-4 transition-colors ${
                            isEditingThis || isSelected ? 'border-accent/60' : ''
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-ink-muted">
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
                            <h3 className="text-base font-semibold text-ink">{cust.name}</h3>
                            <p className="text-xs text-ink-secondary">
                              {cust.phone} · {cust.email}
                            </p>
                            <p className="text-xs text-ink-muted">
                              Scooter: {cust.scooterModel || '—'}
                              {cust.serialNumber ? ` · S/N ${cust.serialNumber}` : ''}
                            </p>
                            {cust.address && (
                              <p className="text-xs text-ink-muted">Address: {cust.address}</p>
                            )}
                            {cust.mechanicNotes && (
                              <p className="text-xs text-sky-600 dark:text-sky-400">
                                Notes: {cust.mechanicNotes}
                              </p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-line space-y-2.5">
                            {isConfirmingDelete ? (
                              <div className="rounded-[12px] bg-rose-500/10 border border-rose-500/35 p-3 space-y-2.5">
                                <p className="text-xs text-rose-700 dark:text-rose-300">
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
                                      className="min-h-[34px] px-3 py-1 rounded-[9px] os-glass-control text-xs font-semibold disabled:opacity-50 cursor-pointer"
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
                                    className="min-h-[34px] px-3 py-1 rounded-[9px] bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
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
                                    className="min-h-[34px] px-2.5 py-1 rounded-[9px] os-glass-control text-xs cursor-pointer"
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
                                      ? 'os-glass-control-active text-ink ring-2 ring-accent/45'
                                      : 'os-glass-control'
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
                                  className="min-h-[38px] px-3 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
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
                            className="cockpit-panel rounded-[18px] text-ink p-5 space-y-4"
                          >
                            <div className="flex items-center justify-between border-b border-line pb-2.5">
                              <div>
                                <span className="font-mono text-[11px] text-ink-muted">
                                  EDITING CUSTOMER
                                </span>
                                <h3 className="text-base font-semibold text-ink">
                                  {editingCustomer.name || cust.name}
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomer(null);
                                  setEditingCustomerKey(null);
                                }}
                                className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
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
                                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                  className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label
                                htmlFor={`cust-notes-${cust.key}`}
                                className="text-xs font-semibold"
                              >
                                Mechanic Service History &amp; Notes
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
                                className="w-full p-3 rounded-[10px] input-inset text-sm"
                              />
                            </div>

                            <div className="flex justify-end gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCustomer(null);
                                  setEditingCustomerKey(null);
                                }}
                                className="min-h-[38px] px-4 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={savingCustomer}
                                className="min-h-[38px] px-4 py-1.5 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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

        {/* WORKSPACE 4: WEBSITE & THEME EDITOR */}
        {activeTab === 'site' && (
          <AdminSiteEditor
            settings={settings}
            saving={savingSettings}
            initialSection={siteEditorSection}
            customDesignPresets={customDesignPresets}
            savingDesignPreset={savingDesignPreset}
            onSaveDesignPreset={handleSaveCustomDesignPreset}
            onDeleteDesignPreset={handleDeleteCustomDesignPreset}
            onSave={handleSaveSiteSettings}
            onNavigate={onNavigate}
            onOpenCodeSnippets={() => setActiveTab('snippets')}
          />
        )}

        {/* WORKSPACE 3: SERVICE PRICING CATALOG */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                Live pricing packages and labor items shown on the public Pricing &amp; Booking pages.
              </p>
              <button
                type="button"
                onClick={handleSeedDefaults}
                disabled={savingService}
                className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Sync Official Defaults ({SCOOTER_SERVICES.length})
              </button>
            </div>

              {editingService && editingServiceIsNew && (
                <form
                  onSubmit={handleSaveService}
                  className="cockpit-panel rounded-[22px] text-ink p-6 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-line pb-3">
                    <h3 className="text-lg font-semibold text-ink">
                      {editingService.title || 'New Service Item'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingService(null);
                        setEditingServiceIsNew(false);
                      }}
                      className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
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
                        className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                        className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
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
                        className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                        className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                        className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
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
                        className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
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
                      className="w-full p-3 rounded-[10px] input-inset text-sm"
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
                      className="w-full p-3 rounded-[10px] input-inset text-sm"
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingService(null);
                        setEditingServiceIsNew(false);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingService}
                      className="min-h-[40px] px-5 py-2 rounded-[10px] os-cta-glow text-xs font-semibold cursor-pointer"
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
                        className={`cockpit-panel rounded-[18px] p-5 flex flex-col justify-between gap-4 transition-colors ${
                          isEditingThis ? 'border-accent/60' : ''
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between font-mono text-[11px] text-ink-muted">
                            <span>
                              {svc.index} · {svc.categoryLabel}
                            </span>
                            <span className={svc.active ? 'text-ink' : 'text-accent-soft'}>
                              {svc.active ? 'VISIBLE' : 'HIDDEN'}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-ink">{svc.title}</h3>
                          <div className="font-dot text-2xl font-bold text-ink tabular-nums">
                            {formatServicePrice(svc)}
                          </div>
                          <p className="text-xs text-ink-muted line-clamp-2">{svc.summary}</p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
                          <button
                            type="button"
                            onClick={() => openServiceEditor(svc)}
                            className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer transition-colors ${
                              isEditingThis
                                ? 'os-glass-control-active text-ink ring-2 ring-accent/45'
                                : 'os-glass-control'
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
                                className="min-h-[36px] px-2.5 py-1 rounded-[9px] bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteServiceId(null)}
                                className="min-h-[36px] px-2.5 py-1 rounded-[9px] os-glass-control text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${svc.title}`}
                              onClick={() => setConfirmDeleteServiceId(svc.id)}
                              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-[10px] os-glass-control text-ink-muted hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingThis && editingService && (
                        <form
                          onSubmit={handleSaveService}
                          className="cockpit-panel rounded-[18px] text-ink p-4 sm:p-5 space-y-3.5"
                        >
                          <div className="flex items-center justify-between border-b border-line pb-2.5">
                            <span className="font-mono text-[11px] text-ink-muted">
                              EDITING SERVICE
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingService(null)}
                              className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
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
                              className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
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
                                className="w-full min-h-[38px] px-2.5 rounded-[10px] input-inset text-sm"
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
                                className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm"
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
                                className="w-full min-h-[38px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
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
                                className="w-full min-h-[38px] px-2.5 rounded-[10px] input-inset text-sm"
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
                              className="w-full p-2.5 rounded-[10px] input-inset text-sm"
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
                              className="w-full p-2.5 rounded-[10px] input-inset text-sm"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingService(null)}
                              className="min-h-[36px] px-3.5 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={savingService}
                              className="min-h-[36px] px-4 py-1.5 rounded-[10px] os-cta-glow text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
        </div>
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

      <AdminNewBookingModal
        isOpen={newBookingModalOpen}
        initialDateKey={newBookingDefaultDate}
        services={services}
        settings={settings}
        existingBookings={bookings}
        customers={allCustomersForPrefill}
        occupiedSlots={effectiveOccupiedSlots}
        onClose={() => setNewBookingModalOpen(false)}
        onCreate={handleCreateManualBooking}
      />
    </section>
  );
}
