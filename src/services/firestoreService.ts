import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type QueryDocumentSnapshot,
  type Transaction,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  ALL_WEEKDAYS,
  DEFAULT_CODE_SNIPPETS,
  DEFAULT_SITE_SETTINGS,
  SCOOTER_SERVICES,
  type BookingMessageRecord,
  type BookingMessageType,
  type BookingRecord,
  type BookingStatus,
  type CodeSnippetPlacement,
  type CodeSnippetRecord,
  type CustomerProfileRecord,
  type OperatingDay,
  type ScooterService,
  type SiteSettings,
  type TimeWindow,
  type UserAccountRecord,
} from '../data/scooterData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAILS,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  getWeekdayNameFromDateKey,
  isValidDateKey,
} from '../utils/bookingDates';
import {
  BookingSlotConflictError,
  bookingRequiresSlotLock,
  buildBookingSlotId,
  findDuplicateBookingConflicts,
  getDesiredSlotLocksFromBookings,
  isBookingSlotConflictError,
  type BookingSlotLock,
  type DuplicateSlotConflict,
} from '../utils/bookingSlots';
import { isActiveBookingStatus, normalizeBookingStatusValue } from '../utils/bookingStatus';
import {
  getCustomerEmailQueryVariants,
  normalizeBookingEmail,
} from '../utils/bookingSync';
import { isValidFirestoreDocId } from '../utils/bookingMessageHelpers';
import {
  buildPageViewKey,
  isExcludedAdminVisitor,
  sanitizePageViewLabel,
  sanitizePageViewTargetKey,
  type PageViewKind,
  type PageViewRecord,
} from '../utils/pageViews';
import { isValidSnippetPlacement } from '../utils/codeSnippets';
import {
  DEFAULT_ROBOTS_TXT,
  DEFAULT_SEO_VERIFICATION_SETTINGS,
  MAX_HEAD_VERIFICATION_LENGTH,
  sanitizeAdsTxt,
  sanitizeRobotsTxt,
  type SeoVerificationSettings,
} from '../utils/seoVerification';
import {
  mergeSiteSettingsDocs,
  partitionSiteSettingsForFirestore,
  SITE_SETTINGS_DOC_IDS,
  trimStr,
  type SiteSettingsDocId,
} from '../utils/siteSettingsStorage';
import {
  STARTER_BLOG_POSTS,
  isBlogCategory,
  sanitizeBlogCoverImageUrl,
  sanitizeExternalManualUrl,
  sortBlogPosts,
  validateBlogPostDraft,
  type BlogDraftInput,
  type BlogPostRecord,
} from '../utils/blogUtils';
import {
  STARTER_ERROR_CODES,
  isErrorCodeSeverity,
  isErrorCodeSubsystem,
  mergeErrorCodeCatalog,
  sanitizeRelatedBlogSlug,
  sortErrorCodes,
  validateErrorCodeDraft,
  type ErrorCodeDraftInput,
  type ErrorCodeRecord,
} from '../utils/errorCodeDb';
import {
  STARTER_P_SETTINGS,
  isPSettingRiskLevel,
  mergePSettingsCatalog,
  sortPSettingProfiles,
  validatePSettingDraft,
  type PSettingDraftInput,
  type PSettingItem,
  type PSettingRecord,
} from '../utils/pSettingsDb';
import {
  isBuiltInDesignPresetId,
  normalizeCustomDesignPresetRecord,
  readCachedCustomDesignPresets,
  resolveLayoutArchitectureId,
  sanitizeDesignPresetId,
  writeCachedCustomDesignPresets,
  type DesignPresetRecord,
} from '../utils/designPresets';
import {
  normalizeThemeCustomization,
  resolveThemePaletteId,
} from '../utils/themePalettes';
import { normalizeTypographySettings } from '../utils/typographySettings';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
): Unsubscribe {
  const docState: Record<SiteSettingsDocId, Record<string, unknown> | null> = {
    main: null,
    availability: null,
    homePricing: null,
    reviewsPolicies: null,
    typography: null,
  };
  const loadedDocs = new Set<SiteSettingsDocId>();

  const emitMerged = () => {
    // Wait until all split docs report their initial snapshot so partial loads never flash defaults
    if (loadedDocs.size < SITE_SETTINGS_DOC_IDS.length) {
      return;
    }
    onData(mergeSiteSettingsDocs(docState));
  };

  const unsubscribers = SITE_SETTINGS_DOC_IDS.map((docId) =>
    onSnapshot(
      doc(db, 'siteSettings', docId),
      (snap) => {
        if (!snap.exists() && snap.metadata.fromCache) {
          return;
        }
        docState[docId] = snap.exists() ? (snap.data() as Record<string, unknown>) : null;
        loadedDocs.add(docId);
        emitMerged();
      },
      (error) => {
        console.warn(`SiteSettings (${docId}) listener fallback:`, error.message);
        // Preserve already-bootstrapped SSR/cached settings instead of flashing hardcoded defaults
      },
    ),
  );

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

async function refreshCurrentAdminServerCache(): Promise<void> {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    await refreshServerSeoCache(idToken);
  } catch {
    // Non-blocking: server cache also auto-refreshes after TTL
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const partitioned = partitionSiteSettingsForFirestore(settings);
  const entries: { docId: SiteSettingsDocId; data: Record<string, unknown> }[] = [
    { docId: 'main', data: { ...partitioned.main, updatedAt: serverTimestamp() } },
    { docId: 'availability', data: { ...partitioned.availability, updatedAt: serverTimestamp() } },
    { docId: 'homePricing', data: { ...partitioned.homePricing, updatedAt: serverTimestamp() } },
    {
      docId: 'reviewsPolicies',
      data: { ...partitioned.reviewsPolicies, updatedAt: serverTimestamp() },
    },
    {
      docId: 'typography',
      data: { ...partitioned.typography, updatedAt: serverTimestamp() },
    },
  ];

  await Promise.all(
    entries.map(async ({ docId, data }) => {
      const path = `siteSettings/${docId}`;
      try {
        await setDoc(doc(db, 'siteSettings', docId), data);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }),
  );

  await refreshCurrentAdminServerCache();
}

export function subscribeServices(
  onData: (services: ScooterService[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'services'), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        if (snapshot.metadata.fromCache) {
          return;
        }
        onData(SCOOTER_SERVICES);
        return;
      }
      const list: ScooterService[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          index: typeof d.index === 'string' ? d.index : '01',
          title: typeof d.title === 'string' ? d.title : 'Service',
          shortLabel: typeof d.shortLabel === 'string' ? d.shortLabel : 'Service',
          category: d.category as ScooterService['category'],
          categoryLabel: typeof d.categoryLabel === 'string' ? d.categoryLabel : 'Service',
          pricingType: d.pricingType as ScooterService['pricingType'],
          price: typeof d.price === 'number' ? d.price : 45,
          durationMinutes: typeof d.durationMinutes === 'number' ? d.durationMinutes : 45,
          mode: d.mode === 'pickup' ? 'pickup' : 'mobile',
          summary: typeof d.summary === 'string' ? d.summary : '',
          includes: Array.isArray(d.includes) ? d.includes.map(String) : [],
          featuredTone: d.featuredTone === 'light' ? 'light' : 'dark',
          active: typeof d.active === 'boolean' ? d.active : true,
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : 1,
        };
      });
      onData(list);
    },
    (error) => {
      console.warn('Services listener fallback:', error.message);
      // Preserve already-bootstrapped SSR/cached services instead of flashing hardcoded defaults
    },
  );
}

export async function saveServiceItem(service: ScooterService): Promise<void> {
  const safeId = service.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  const path = `services/${safeId}`;
  const cleanIncludes = service.includes
    .map((item) => trimStr(item, 160))
    .filter(Boolean)
    .slice(0, 8);

  try {
    await setDoc(doc(db, 'services', safeId), {
      id: safeId,
      index: trimStr(service.index || '01', 8),
      title: trimStr(service.title, 100),
      shortLabel: trimStr(service.shortLabel || service.title, 48),
      category: service.category,
      categoryLabel: trimStr(service.categoryLabel || 'Service', 48),
      pricingType: service.pricingType,
      price: Math.max(0, Math.min(2000, Number(service.price) || 0)),
      durationMinutes: Math.max(5, Math.min(480, Number(service.durationMinutes) || 45)),
      mode: service.mode,
      summary: trimStr(service.summary, 400),
      includes: cleanIncludes.length > 0 ? cleanIncludes : ['Scope confirmed prior to work'],
      featuredTone: service.featuredTone,
      active: Boolean(service.active),
      sortOrder: Math.max(0, Math.min(100, Number(service.sortOrder) || 1)),
      updatedAt: serverTimestamp(),
    });
    await refreshCurrentAdminServerCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedDefaultServicesToFirestore(): Promise<void> {
  for (const service of SCOOTER_SERVICES) {
    await saveServiceItem(service);
  }
}

export async function deleteServiceItem(serviceId: string): Promise<void> {
  const path = `services/${serviceId}`;
  try {
    await deleteDoc(doc(db, 'services', serviceId));
    await refreshCurrentAdminServerCache();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CreateBookingPayload {
  referenceId: string;
  riderName: string;
  contactEmail: string;
  contactPhone: string;
  scooterModel: string;
  address: string;
  preferredDay: OperatingDay;
  bookingDate?: string;
  preferredWindow: TimeWindow;
  serviceIds: string[];
  serviceTitles: string[];
  estimatedLaborLabel: string;
  estimatedMinutes: number;
  notes: string;
  customerUid?: string;
}

export interface AdminImportBookingPayload extends CreateBookingPayload {
  status: BookingStatus;
  adminNotes: string;
  createdAtDate: Date;
}

function getExistingBookingSlotInfo(data: Record<string, unknown>): {
  hasSlot: boolean;
  bookingDate?: string;
  preferredWindow?: string;
  slotId?: string;
} {
  const bookingDate = typeof data.bookingDate === 'string' ? data.bookingDate : undefined;
  const preferredWindow =
    typeof data.preferredWindow === 'string' ? data.preferredWindow.trim() : undefined;
  const status = typeof data.status === 'string' ? data.status : undefined;
  if (!bookingRequiresSlotLock(status, bookingDate, preferredWindow)) {
    return { hasSlot: false };
  }
  return {
    hasSlot: true,
    bookingDate: bookingDate!,
    preferredWindow: preferredWindow!,
    slotId: buildBookingSlotId(bookingDate!, preferredWindow!),
  };
}

class BookingValidationError extends Error {
  readonly isBookingValidation = true;
  constructor(message: string) {
    super(message);
    this.name = 'BookingValidationError';
  }
}

function isUserActionableBookingError(err: unknown): boolean {
  return (
    isBookingSlotConflictError(err) ||
    err instanceof BookingValidationError ||
    (typeof err === 'object' &&
      err !== null &&
      'isBookingValidation' in err &&
      (err as { isBookingValidation?: unknown }).isBookingValidation === true)
  );
}

async function applyBookingUpdateWithSlotLock(
  tx: Transaction,
  bookingId: string,
  nextValues: {
    status?: BookingStatus;
    bookingDate?: string | null; // null => explicitly deleteField(), undefined => keep existing
    preferredWindow?: string;
    isAdminUpdate?: boolean;
  },
  updatePayload: Record<string, unknown>,
): Promise<void> {
  const bookingRef = doc(db, 'bookings', bookingId);
  const existingSnap = await tx.get(bookingRef);
  if (!existingSnap.exists()) {
    throw new BookingValidationError('Booking no longer exists.');
  }

  const existingData = existingSnap.data() as Record<string, unknown>;
  const oldSlot = getExistingBookingSlotInfo(existingData);

  const nextStatus = normalizeBookingStatusValue(nextValues.status ?? existingData.status);
  const nextDate =
    nextValues.bookingDate === null
      ? undefined
      : nextValues.bookingDate !== undefined
        ? nextValues.bookingDate
        : typeof existingData.bookingDate === 'string'
          ? existingData.bookingDate
          : undefined;
  const nextWindow = trimStr(
    nextValues.preferredWindow ?? String(existingData.preferredWindow ?? ''),
    40,
  );

  if (oldSlot.hasSlot && isActiveBookingStatus(nextStatus) && !isValidDateKey(nextDate)) {
    throw new BookingValidationError(
      'Active scheduled bookings must keep a valid appointment date. Mark the booking Cancelled or Completed first if you need to clear its date.',
    );
  }

  const nextHasSlot = bookingRequiresSlotLock(nextStatus, nextDate, nextWindow);
  const nextSlotId = nextHasSlot ? buildBookingSlotId(nextDate!, nextWindow) : undefined;

  // Perform all reads BEFORE any writes (strict Firestore transaction requirement)
  const oldSlotRef = oldSlot.slotId ? doc(db, 'bookingSlots', oldSlot.slotId) : null;
  const nextSlotRef = nextSlotId ? doc(db, 'bookingSlots', nextSlotId) : null;

  const oldSlotSnap = oldSlotRef ? await tx.get(oldSlotRef) : null;
  const nextSlotSnap =
    nextSlotRef && nextSlotId !== oldSlot.slotId
      ? await tx.get(nextSlotRef)
      : nextSlotId && nextSlotId === oldSlot.slotId
        ? oldSlotSnap
        : null;

  if (nextHasSlot && nextSlotSnap?.exists()) {
    const holderId = String(nextSlotSnap.data()?.bookingId ?? '');
    if (holderId !== bookingId) {
      throw new BookingSlotConflictError(
        nextDate!,
        nextWindow,
        `Cannot save: ${nextWindow} on ${nextDate} is already reserved by booking ${holderId}. Only one booking is allowed per time slot.`,
      );
    }
  }

  // Release old lock if this booking owned it and is moving away or becoming inactive
  if (
    oldSlotRef &&
    oldSlot.slotId !== nextSlotId &&
    oldSlotSnap?.exists() &&
    String(oldSlotSnap.data()?.bookingId ?? '') === bookingId
  ) {
    tx.delete(oldSlotRef);
  }

  // Acquire new lock (or backfill missing lock for legacy active booking)
  if (nextHasSlot && nextSlotRef && nextSlotId && (!nextSlotSnap || !nextSlotSnap.exists())) {
    tx.set(nextSlotRef, {
      slotId: nextSlotId,
      bookingDate: nextDate!,
      preferredWindow: nextWindow,
      bookingId,
      createdAt: serverTimestamp(),
    });
  }

  const finalPayload: Record<string, unknown> = { ...updatePayload };
  if (nextValues.isAdminUpdate !== false) {
    if (typeof existingData.notes !== 'string' && !('notes' in finalPayload)) {
      finalPayload.notes = '';
    } else if (typeof existingData.notes === 'string' && existingData.notes.length > 2000 && !('notes' in finalPayload)) {
      finalPayload.notes = existingData.notes.slice(0, 2000);
    }

    if (typeof existingData.adminNotes !== 'string' && !('adminNotes' in finalPayload)) {
      finalPayload.adminNotes = '';
    } else if (
      typeof existingData.adminNotes === 'string' &&
      existingData.adminNotes.length > 2000 &&
      !('adminNotes' in finalPayload)
    ) {
      finalPayload.adminNotes = existingData.adminNotes.slice(0, 2000);
    }

    if (
      (!Array.isArray(existingData.serviceIds) || existingData.serviceIds.length === 0) &&
      !('serviceIds' in finalPayload)
    ) {
      finalPayload.serviceIds = ['general-labor'];
    }
    if (
      (!Array.isArray(existingData.serviceTitles) || existingData.serviceTitles.length === 0) &&
      !('serviceTitles' in finalPayload)
    ) {
      finalPayload.serviceTitles = ['General Repair Labor'];
    }
    if (
      typeof existingData.estimatedLaborLabel !== 'string' &&
      !('estimatedLaborLabel' in finalPayload)
    ) {
      finalPayload.estimatedLaborLabel = '';
    } else if (
      typeof existingData.estimatedLaborLabel === 'string' &&
      existingData.estimatedLaborLabel.length > 80 &&
      !('estimatedLaborLabel' in finalPayload)
    ) {
      finalPayload.estimatedLaborLabel = existingData.estimatedLaborLabel.slice(0, 80);
    }
    if (
      (typeof existingData.estimatedMinutes !== 'number' ||
        !Number.isFinite(existingData.estimatedMinutes) ||
        existingData.estimatedMinutes < 0 ||
        existingData.estimatedMinutes > 600) &&
      !('estimatedMinutes' in finalPayload)
    ) {
      const numericMin = Number(existingData.estimatedMinutes);
      finalPayload.estimatedMinutes = Number.isFinite(numericMin)
        ? Math.max(0, Math.min(600, Math.round(numericMin)))
        : 0;
    }
    if (existingData.bookingDate === '' && !('bookingDate' in finalPayload)) {
      finalPayload.bookingDate = deleteField();
    }
    if (
      typeof existingData.preferredWindow === 'string' &&
      existingData.preferredWindow !== nextWindow &&
      nextWindow.length >= 4 &&
      !('preferredWindow' in finalPayload)
    ) {
      finalPayload.preferredWindow = nextWindow;
    }
    if (
      (typeof existingData.preferredDay !== 'string' ||
        !(ALL_WEEKDAYS as readonly string[]).includes(existingData.preferredDay)) &&
      !('preferredDay' in finalPayload)
    ) {
      finalPayload.preferredDay =
        (nextDate ? getWeekdayNameFromDateKey(nextDate) : null) ?? 'Saturday';
    }

    const mergedRider = String(('riderName' in finalPayload ? finalPayload.riderName : existingData.riderName) ?? '').trim();
    const mergedEmail = String(('contactEmail' in finalPayload ? finalPayload.contactEmail : existingData.contactEmail) ?? '').trim();
    const mergedPhone = String(('contactPhone' in finalPayload ? finalPayload.contactPhone : existingData.contactPhone) ?? '').trim();
    const mergedScooter = String(('scooterModel' in finalPayload ? finalPayload.scooterModel : existingData.scooterModel) ?? '').trim();
    const mergedAddress = String(('address' in finalPayload ? finalPayload.address : existingData.address) ?? '').trim();

    if (mergedRider.length < 2) {
      throw new BookingValidationError('Open Edit on this booking to enter a rider name (2+ characters) before saving.');
    }
    if (mergedEmail.length < 5) {
      throw new BookingValidationError('Open Edit on this booking to enter a valid rider email before saving.');
    }
    if (mergedPhone.length < 4) {
      throw new BookingValidationError('Open Edit on this booking to enter a valid rider phone number before saving.');
    }
    if (mergedScooter.length < 2) {
      throw new BookingValidationError('Open Edit on this booking to enter a scooter model before saving.');
    }
    if (mergedAddress.length < 2) {
      throw new BookingValidationError('Open Edit on this booking to enter a service address before saving.');
    }
  }

  tx.update(bookingRef, finalPayload);
}

export function subscribeBookingSlots(
  onData: (slots: BookingSlotLock[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'bookingSlots';
  const q = query(collection(db, 'bookingSlots'), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: BookingSlotLock[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          slotId: typeof d.slotId === 'string' && d.slotId ? d.slotId : docSnap.id,
          bookingDate: String(d.bookingDate ?? ''),
          preferredWindow: String(d.preferredWindow ?? ''),
          bookingId: String(d.bookingId ?? ''),
          createdAtIso: d.createdAt ? toIsoString(d.createdAt) : undefined,
        };
      });
      onData(list);
    },
    (error) => {
      console.warn('BookingSlots listener error:', error.message);
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    },
  );
}

/**
 * Idempotently backfills missing `/bookingSlots/{slotId}` locks for existing active bookings
 * created before strict slot locking was enabled, without ever overwriting an existing lock.
 */
export async function syncExistingBookingSlots(
  bookings: readonly BookingRecord[],
): Promise<{ syncedCount: number; conflicts: DuplicateSlotConflict[] }> {
  const conflicts = findDuplicateBookingConflicts(bookings);
  const desiredLocks = getDesiredSlotLocksFromBookings(bookings);
  let syncedCount = 0;

  for (const desired of desiredLocks) {
    try {
      const created = await runTransaction(db, async (tx) => {
        const slotRef = doc(db, 'bookingSlots', desired.slotId);
        const bookingRef = doc(db, 'bookings', desired.bookingId);
        const [slotSnap, bookingSnap] = await Promise.all([tx.get(slotRef), tx.get(bookingRef)]);
        if (slotSnap.exists() || !bookingSnap.exists()) {
          return false;
        }
        const liveSlot = getExistingBookingSlotInfo(bookingSnap.data() as Record<string, unknown>);
        if (!liveSlot.hasSlot || liveSlot.slotId !== desired.slotId) {
          return false;
        }
        tx.set(slotRef, {
          slotId: desired.slotId,
          bookingDate: liveSlot.bookingDate!,
          preferredWindow: trimStr(liveSlot.preferredWindow!, 40),
          bookingId: desired.bookingId,
          createdAt: serverTimestamp(),
        });
        return true;
      });
      if (created) syncedCount += 1;
    } catch {
      // Non-blocking: slot may have been locked concurrently or booking changed
    }
  }

  return { syncedCount, conflicts };
}

export async function importAdminBooking(payload: AdminImportBookingPayload): Promise<string> {
  const safeRef = trimStr(
    payload.referenceId.toUpperCase().replace(/[^A-Z0-9-]/g, '-'),
    32,
  );
  const bookingId = safeRef.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `bookings/${bookingId}`;
  const nowMs = Date.now();
  const safeCreatedMs =
    Number.isFinite(payload.createdAtDate.getTime()) && payload.createdAtDate.getTime() <= nowMs
      ? payload.createdAtDate.getTime()
      : nowMs - 1000;
  const cleanWindow = trimStr(payload.preferredWindow, 40);
  const normalizedStatus = normalizeBookingStatusValue(payload.status);

  const docBody: Record<string, unknown> = {
    referenceId: safeRef,
    riderName: trimStr(payload.riderName, 100),
    contactEmail: trimStr(normalizeBookingEmail(payload.contactEmail), 120),
    contactPhone: trimStr(payload.contactPhone, 32),
    scooterModel: trimStr(payload.scooterModel, 120),
    address: trimStr(payload.address, 200),
    preferredDay: payload.preferredDay,
    preferredWindow: cleanWindow,
    serviceIds: payload.serviceIds.slice(0, 12).map((s) => s.slice(0, 64)),
    serviceTitles: payload.serviceTitles.slice(0, 12).map((s) => trimStr(s, 120)),
    estimatedLaborLabel: trimStr(payload.estimatedLaborLabel, 64),
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(payload.estimatedMinutes))),
    notes: trimStr(payload.notes || '', 1000),
    adminNotes: trimStr(payload.adminNotes || '', 1000),
    status: normalizedStatus,
    createdAt: Timestamp.fromMillis(safeCreatedMs),
    updatedAt: serverTimestamp(),
  };

  if (isValidDateKey(payload.bookingDate)) {
    docBody.bookingDate = payload.bookingDate;
  }

  try {
    if (bookingRequiresSlotLock(normalizedStatus, payload.bookingDate, cleanWindow)) {
      const slotId = buildBookingSlotId(payload.bookingDate!, cleanWindow);
      await runTransaction(db, async (tx) => {
        const slotRef = doc(db, 'bookingSlots', slotId);
        const slotSnap = await tx.get(slotRef);
        if (slotSnap.exists()) {
          throw new BookingSlotConflictError(
            payload.bookingDate!,
            cleanWindow,
            `Import skipped: ${cleanWindow} on ${payload.bookingDate} is already occupied by another active booking.`,
          );
        }
        tx.set(doc(db, 'bookings', bookingId), docBody);
        tx.set(slotRef, {
          slotId,
          bookingDate: payload.bookingDate!,
          preferredWindow: cleanWindow,
          bookingId,
          createdAt: serverTimestamp(),
        });
      });
    } else {
      await setDoc(doc(db, 'bookings', bookingId), docBody);
    }
    return bookingId;
  } catch (error) {
    if (isBookingSlotConflictError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface CreateAdminBookingPayload extends CreateBookingPayload {
  status: BookingStatus;
  adminNotes: string;
}

/**
 * Creates a manual admin booking atomically with its `/bookingSlots/{slotId}` lock
 * whenever status is active and a valid `bookingDate` is provided.
 */
export async function createAdminBooking(payload: CreateAdminBookingPayload): Promise<string> {
  const safeRef = trimStr(
    payload.referenceId.toUpperCase().replace(/[^A-Z0-9-]/g, '-'),
    32,
  );
  const bookingId = safeRef.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `bookings/${bookingId}`;
  const cleanWindow = trimStr(payload.preferredWindow, 40);
  const normalizedStatus = normalizeBookingStatusValue(payload.status);
  const cleanDate = payload.bookingDate?.trim() ?? '';

  const docBody: Record<string, unknown> = {
    referenceId: safeRef,
    riderName: trimStr(payload.riderName, 100),
    contactEmail: trimStr(normalizeBookingEmail(payload.contactEmail), 120),
    contactPhone: trimStr(payload.contactPhone, 32),
    scooterModel: trimStr(payload.scooterModel, 120),
    address: trimStr(payload.address, 200),
    preferredDay: payload.preferredDay,
    preferredWindow: cleanWindow,
    serviceIds: payload.serviceIds.slice(0, 12).map((s) => trimStr(s, 64)),
    serviceTitles: payload.serviceTitles.slice(0, 12).map((s) => trimStr(s, 120)),
    estimatedLaborLabel: trimStr(payload.estimatedLaborLabel, 80),
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(payload.estimatedMinutes))),
    notes: trimStr(payload.notes || '', 2000),
    adminNotes: trimStr(payload.adminNotes || '', 2000),
    status: normalizedStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (isValidDateKey(cleanDate)) {
    docBody.bookingDate = cleanDate;
  }

  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    if (bookingRequiresSlotLock(normalizedStatus, cleanDate, cleanWindow)) {
      const slotId = buildBookingSlotId(cleanDate, cleanWindow);
      await runTransaction(db, async (tx) => {
        const slotRef = doc(db, 'bookingSlots', slotId);
        const [slotSnap, existingBookingSnap] = await Promise.all([
          tx.get(slotRef),
          tx.get(bookingRef),
        ]);
        if (existingBookingSnap.exists()) {
          throw new BookingValidationError(
            `Booking reference ${safeRef} already exists. Please submit again to generate a new reference.`,
          );
        }
        if (slotSnap.exists()) {
          throw new BookingSlotConflictError(
            cleanDate,
            cleanWindow,
            `${cleanWindow} on ${cleanDate} is already reserved by another active booking.`,
          );
        }
        tx.set(bookingRef, docBody);
        tx.set(slotRef, {
          slotId,
          bookingDate: cleanDate,
          preferredWindow: cleanWindow,
          bookingId,
          createdAt: serverTimestamp(),
        });
      });
    } else {
      await runTransaction(db, async (tx) => {
        const existingBookingSnap = await tx.get(bookingRef);
        if (existingBookingSnap.exists()) {
          throw new BookingValidationError(
            `Booking reference ${safeRef} already exists. Please submit again to generate a new reference.`,
          );
        }
        tx.set(bookingRef, docBody);
      });
    }
    return bookingId;
  } catch (error) {
    if (isUserActionableBookingError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapBookingDoc(docSnap: QueryDocumentSnapshot): BookingRecord {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    referenceId: String(d.referenceId ?? docSnap.id),
    riderName: String(d.riderName ?? ''),
    contactEmail: String(d.contactEmail ?? ''),
    contactPhone: String(d.contactPhone ?? ''),
    scooterModel: String(d.scooterModel ?? ''),
    address: String(d.address ?? ''),
    preferredDay: (d.preferredDay ?? 'Saturday') as OperatingDay,
    bookingDate:
      typeof d.bookingDate === 'string' && isValidDateKey(d.bookingDate)
        ? d.bookingDate
        : undefined,
    preferredWindow: (d.preferredWindow ?? '10:00 AM – 12:00 PM') as TimeWindow,
    serviceIds: Array.isArray(d.serviceIds) ? d.serviceIds.map(String) : [],
    serviceTitles: Array.isArray(d.serviceTitles) ? d.serviceTitles.map(String) : [],
    estimatedLaborLabel: String(d.estimatedLaborLabel ?? ''),
    estimatedMinutes: Number(d.estimatedMinutes ?? 0),
    notes: String(d.notes ?? ''),
    adminNotes: String(d.adminNotes ?? ''),
    status: normalizeBookingStatusValue(d.status),
    customerUid:
      typeof d.customerUid === 'string' && d.customerUid.trim().length > 0
        ? d.customerUid
        : undefined,
    confirmationSentAt:
      typeof d.confirmationSentAt === 'string' && d.confirmationSentAt.trim().length > 0
        ? d.confirmationSentAt
        : undefined,
    confirmationMessageId:
      typeof d.confirmationMessageId === 'string' && d.confirmationMessageId.trim().length > 0
        ? d.confirmationMessageId
        : undefined,
    createdAtIso: toIsoString(d.createdAt),
    updatedAtIso: toIsoString(d.updatedAt),
  };
}

function mapBookingSnapshotData(id: string, d: Record<string, unknown>): BookingRecord {
  return {
    id,
    referenceId: String(d.referenceId ?? id),
    riderName: String(d.riderName ?? ''),
    contactEmail: String(d.contactEmail ?? ''),
    contactPhone: String(d.contactPhone ?? ''),
    scooterModel: String(d.scooterModel ?? ''),
    address: String(d.address ?? ''),
    preferredDay: (d.preferredDay ?? 'Saturday') as OperatingDay,
    bookingDate:
      typeof d.bookingDate === 'string' && isValidDateKey(d.bookingDate)
        ? d.bookingDate
        : undefined,
    preferredWindow: (d.preferredWindow ?? '10:00 AM – 12:00 PM') as TimeWindow,
    serviceIds: Array.isArray(d.serviceIds) ? d.serviceIds.map(String) : [],
    serviceTitles: Array.isArray(d.serviceTitles) ? d.serviceTitles.map(String) : [],
    estimatedLaborLabel: String(d.estimatedLaborLabel ?? ''),
    estimatedMinutes: Number(d.estimatedMinutes ?? 0),
    notes: String(d.notes ?? ''),
    adminNotes: String(d.adminNotes ?? ''),
    status: normalizeBookingStatusValue(d.status),
    customerUid:
      typeof d.customerUid === 'string' && d.customerUid.trim().length > 0
        ? d.customerUid
        : undefined,
    confirmationSentAt:
      typeof d.confirmationSentAt === 'string' && d.confirmationSentAt.trim().length > 0
        ? d.confirmationSentAt
        : undefined,
    confirmationMessageId:
      typeof d.confirmationMessageId === 'string' && d.confirmationMessageId.trim().length > 0
        ? d.confirmationMessageId
        : undefined,
    createdAtIso: toIsoString(d.createdAt),
    updatedAtIso: toIsoString(d.updatedAt),
  };
}

export function subscribeBookingById(
  bookingId: string,
  onData: (booking: BookingRecord | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const safeId = bookingId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `bookings/${safeId}`;
  return onSnapshot(
    doc(db, 'bookings', safeId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapBookingSnapshotData(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export async function createPublicBooking(payload: CreateBookingPayload): Promise<string> {
  const bookingId = payload.referenceId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `bookings/${bookingId}`;
  const cleanDate = payload.bookingDate?.trim() ?? '';
  const cleanWindow = trimStr(payload.preferredWindow, 40);

  if (!bookingRequiresSlotLock('pending', cleanDate, cleanWindow)) {
    throw new Error('Please choose a valid appointment date and arrival time slot.');
  }

  const slotId = buildBookingSlotId(cleanDate, cleanWindow);

  const docBody: Record<string, unknown> = {
    referenceId: trimStr(payload.referenceId.toUpperCase(), 32),
    riderName: trimStr(payload.riderName, 100),
    contactEmail: trimStr(payload.contactEmail.toLowerCase(), 120),
    contactPhone: trimStr(payload.contactPhone, 32),
    scooterModel: trimStr(payload.scooterModel, 120),
    address: trimStr(payload.address, 200),
    preferredDay: payload.preferredDay,
    bookingDate: cleanDate,
    preferredWindow: cleanWindow,
    serviceIds: payload.serviceIds.slice(0, 12).map((s) => s.slice(0, 64)),
    serviceTitles: payload.serviceTitles.slice(0, 12).map((s) => trimStr(s, 120)),
    estimatedLaborLabel: trimStr(payload.estimatedLaborLabel, 64),
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(payload.estimatedMinutes))),
    notes: trimStr(payload.notes || '', 1000),
    adminNotes: '',
    status: 'pending' as BookingStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (payload.customerUid && /^[a-zA-Z0-9_-]{1,128}$/.test(payload.customerUid)) {
    docBody.customerUid = payload.customerUid;
  }
  try {
    await runTransaction(db, async (tx) => {
      const slotRef = doc(db, 'bookingSlots', slotId);
      const slotSnap = await tx.get(slotRef);
      if (slotSnap.exists()) {
        throw new BookingSlotConflictError(cleanDate, cleanWindow);
      }
      tx.set(doc(db, 'bookings', bookingId), docBody);
      tx.set(slotRef, {
        slotId,
        bookingDate: cleanDate,
        preferredWindow: cleanWindow,
        bookingId,
        createdAt: serverTimestamp(),
      });
    });
    return bookingId;
  } catch (error) {
    if (isBookingSlotConflictError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAdminBookings(
  onData: (bookings: BookingRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'bookings';
  const q = query(collection(db, 'bookings'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map(mapBookingDoc));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export function subscribeCustomerBookings(
  uid: string,
  email: string,
  onData: (bookings: BookingRecord[], meta: { loaded: boolean }) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const emailVariants = getCustomerEmailQueryVariants(email);
  const queries = [
    query(collection(db, 'bookings'), where('customerUid', '==', uid)),
    ...emailVariants.map((variant) =>
      query(collection(db, 'bookings'), where('contactEmail', '==', variant)),
    ),
  ];

  const maps = queries.map(() => new Map<string, BookingRecord>());
  const settled = queries.map(() => false);

  const emitMerged = () => {
    const merged = new Map<string, BookingRecord>();
    for (let i = maps.length - 1; i >= 0; i -= 1) {
      for (const [id, rec] of maps[i].entries()) {
        merged.set(id, rec);
      }
    }
    const sorted = Array.from(merged.values()).sort(
      (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime(),
    );
    const loaded = settled.every(Boolean);
    onData(sorted, { loaded });
  };

  const unsubscribers = queries.map((q, idx) =>
    onSnapshot(
      q,
      (snap) => {
        maps[idx].clear();
        snap.docs.forEach((docSnap) => maps[idx].set(docSnap.id, mapBookingDoc(docSnap)));
        settled[idx] = true;
        emitMerged();
      },
      (error) => {
        maps[idx].clear();
        settled[idx] = true;
        emitMerged();
        try {
          handleFirestoreError(error, OperationType.LIST, 'bookings');
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) onError(wrapped);
        }
      },
    ),
  );

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

export async function updateAdminBooking(
  bookingId: string,
  updates: {
    riderName: string;
    contactEmail: string;
    contactPhone: string;
    scooterModel: string;
    address: string;
    preferredDay: OperatingDay;
    bookingDate?: string;
    preferredWindow: TimeWindow;
    serviceIds: string[];
    serviceTitles: string[];
    estimatedLaborLabel: string;
    estimatedMinutes: number;
    notes: string;
    adminNotes: string;
    status: BookingStatus;
  },
): Promise<void> {
  const path = `bookings/${bookingId}`;
  const cleanRiderName = trimStr(updates.riderName, 100);
  const cleanEmail = trimStr(normalizeBookingEmail(updates.contactEmail), 120);
  const cleanPhone = trimStr(updates.contactPhone, 32);
  const cleanModel = trimStr(updates.scooterModel, 120);
  const cleanAddress = trimStr(updates.address, 200);
  const cleanWindow = trimStr(updates.preferredWindow, 40);
  const nextStatus = normalizeBookingStatusValue(updates.status);

  if (cleanRiderName.length < 2) {
    throw new Error('Rider name must be at least 2 characters.');
  }
  if (cleanEmail.length < 5 || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid contact email address.');
  }
  if (cleanPhone.length < 4) {
    throw new Error('Please enter a valid contact phone number.');
  }
  if (cleanModel.length < 2) {
    throw new Error('Scooter model must be at least 2 characters.');
  }
  if (cleanAddress.length < 2) {
    throw new Error('Service address must be at least 2 characters.');
  }

  const safeServiceIds = updates.serviceIds
    .map((id) => trimStr(id, 64))
    .filter(Boolean)
    .slice(0, 12);
  const safeServiceTitles = updates.serviceTitles
    .map((t) => trimStr(t, 120))
    .filter(Boolean)
    .slice(0, 12);

  const payload: Record<string, unknown> = {
    riderName: cleanRiderName,
    contactEmail: cleanEmail,
    contactPhone: cleanPhone,
    scooterModel: cleanModel,
    address: cleanAddress,
    preferredDay: updates.preferredDay,
    preferredWindow: cleanWindow,
    serviceIds: safeServiceIds.length > 0 ? safeServiceIds : ['general-labor'],
    serviceTitles: safeServiceTitles.length > 0 ? safeServiceTitles : ['General Repair Labor'],
    estimatedLaborLabel: trimStr(updates.estimatedLaborLabel, 80),
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(updates.estimatedMinutes))),
    notes: trimStr(updates.notes, 2000),
    adminNotes: trimStr(updates.adminNotes, 2000),
    status: nextStatus,
    updatedAt: serverTimestamp(),
  };

  let nextDateArg: string | null | undefined;
  if (isValidDateKey(updates.bookingDate)) {
    payload.bookingDate = updates.bookingDate;
    nextDateArg = updates.bookingDate;
  } else if (updates.bookingDate === '') {
    payload.bookingDate = deleteField();
    nextDateArg = null;
  }

  try {
    await runTransaction(db, async (tx) => {
      await applyBookingUpdateWithSlotLock(
        tx,
        bookingId,
        {
          status: nextStatus,
          bookingDate: nextDateArg,
          preferredWindow: cleanWindow,
          isAdminUpdate: true,
        },
        payload,
      );
    });
  } catch (error) {
    if (isUserActionableBookingError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAdminBookingStatus(
  bookingId: string,
  status: BookingStatus,
): Promise<void> {
  const path = `bookings/${bookingId}`;
  const nextStatus = normalizeBookingStatusValue(status);
  try {
    await runTransaction(db, async (tx) => {
      await applyBookingUpdateWithSlotLock(
        tx,
        bookingId,
        { status: nextStatus, isAdminUpdate: true },
        {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        },
      );
    });
  } catch (error) {
    if (isUserActionableBookingError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markBookingConfirmationSent(
  bookingId: string,
  options: {
    status?: BookingStatus;
    adminNotes?: string;
    sentAtIso?: string;
    confirmationMessageId?: string;
  },
): Promise<void> {
  const path = `bookings/${bookingId}`;
  const nextStatus = options.status ? normalizeBookingStatusValue(options.status) : undefined;
  const payload: Record<string, unknown> = {
    confirmationSentAt: trimStr(options.sentAtIso ?? new Date().toISOString(), 40),
    updatedAt: serverTimestamp(),
  };
  if (nextStatus) {
    payload.status = nextStatus;
  }
  if (typeof options.adminNotes === 'string') {
    payload.adminNotes = trimStr(options.adminNotes, 2000);
  }
  if (typeof options.confirmationMessageId === 'string' && options.confirmationMessageId.trim()) {
    payload.confirmationMessageId = trimStr(options.confirmationMessageId, 120);
  }
  try {
    await runTransaction(db, async (tx) => {
      await applyBookingUpdateWithSlotLock(
        tx,
        bookingId,
        { status: nextStatus, isAdminUpdate: true },
        payload,
      );
    });
  } catch (error) {
    if (isUserActionableBookingError(error)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserAccount(
  uid: string,
  onData: (account: UserAccountRecord | null) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `userAccounts/${uid}`;
  return onSnapshot(
    doc(db, 'userAccounts', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        uid: String(d.uid ?? uid),
        displayName: String(d.displayName ?? ''),
        email: String(d.email ?? ''),
        phone: String(d.phone ?? ''),
        defaultAddress: String(d.defaultAddress ?? ''),
        defaultScooterModel: String(d.defaultScooterModel ?? ''),
        updatedAtIso: toIsoString(d.updatedAt),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) onError(wrapped);
      }
    },
  );
}

export async function saveUserAccount(
  account: Omit<UserAccountRecord, 'updatedAtIso'>,
): Promise<void> {
  const path = `userAccounts/${account.uid}`;
  try {
    await setDoc(doc(db, 'userAccounts', account.uid), {
      uid: trimStr(account.uid, 128),
      displayName: trimStr(account.displayName || 'Rider', 100),
      email: trimStr(account.email, 120),
      phone: trimStr(account.phone || '', 32),
      defaultAddress: trimStr(account.defaultAddress || '', 200),
      defaultScooterModel: trimStr(account.defaultScooterModel || '', 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function mapBookingMessageDoc(
  bookingId: string,
  docSnap: QueryDocumentSnapshot,
): BookingMessageRecord {
  const d = docSnap.data();
  return {
    id: docSnap.id,
    bookingId: String(d.bookingId ?? bookingId),
    bookingOwnerEmail: String(d.bookingOwnerEmail ?? ''),
    bookingOwnerUid: String(d.bookingOwnerUid ?? ''),
    senderUid: String(d.senderUid ?? ''),
    senderRole: d.senderRole === 'admin' ? ('admin' as const) : ('customer' as const),
    senderName: String(d.senderName ?? ''),
    messageType: (d.messageType ?? 'chat') as BookingMessageType,
    body: String(d.body ?? ''),
    createdAtIso: toIsoString(d.createdAt),
  };
}

export function subscribeBookingMessages(
  bookingId: string,
  viewer: { role: 'admin' } | { role: 'customer'; email: string; uid?: string },
  onData: (messages: BookingMessageRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `bookings/${bookingId}/messages`;
  const messagesRef = collection(db, 'bookings', bookingId, 'messages');

  if (viewer.role === 'admin') {
    const q = query(messagesRef, orderBy('createdAt', 'asc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs
          .map((docSnap) => mapBookingMessageDoc(bookingId, docSnap))
          .sort((a, b) => new Date(a.createdAtIso).getTime() - new Date(b.createdAtIso).getTime());
        onData(list);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) onError(wrapped);
        }
      },
    );
  }

  const emailVariants = getCustomerEmailQueryVariants(viewer.email);
  const queries = [
    ...emailVariants.map((variant) =>
      query(messagesRef, where('bookingOwnerEmail', '==', variant)),
    ),
    ...(viewer.uid ? [query(messagesRef, where('bookingOwnerUid', '==', viewer.uid))] : []),
  ];

  const maps = queries.map(() => new Map<string, BookingMessageRecord>());
  const emitMerged = () => {
    const merged = new Map<string, BookingMessageRecord>();
    for (const m of maps) {
      for (const [id, msg] of m.entries()) merged.set(id, msg);
    }
    const sorted = Array.from(merged.values()).sort(
      (a, b) => new Date(a.createdAtIso).getTime() - new Date(b.createdAtIso).getTime(),
    );
    onData(sorted);
  };

  const unsubscribers = queries.map((q, idx) =>
    onSnapshot(
      q,
      (snapshot) => {
        maps[idx].clear();
        snapshot.docs.forEach((docSnap) =>
          maps[idx].set(docSnap.id, mapBookingMessageDoc(bookingId, docSnap)),
        );
        emitMerged();
      },
      (error) => {
        maps[idx].clear();
        emitMerged();
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (wrapped) {
          if (onError && wrapped instanceof Error) onError(wrapped);
        }
      },
    ),
  );

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

export async function sendBookingMessage(payload: {
  booking: BookingRecord;
  senderUid: string;
  senderRole: 'customer' | 'admin';
  senderName: string;
  messageType: BookingMessageType;
  body: string;
}): Promise<string> {
  const messageId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `bookings/${payload.booking.id}/messages/${messageId}`;
  const cleanBody = trimStr(payload.body, 1500);
  if (!cleanBody) {
    throw new Error('Message text cannot be empty.');
  }
  try {
    await setDoc(doc(db, 'bookings', payload.booking.id, 'messages', messageId), {
      bookingId: payload.booking.id,
      bookingOwnerEmail: trimStr(payload.booking.contactEmail, 120),
      bookingOwnerUid: trimStr(payload.booking.customerUid ?? '', 128),
      senderUid: trimStr(payload.senderUid, 128),
      senderRole: payload.senderRole,
      senderName: trimStr(payload.senderName || 'User', 100),
      messageType: payload.messageType,
      body: cleanBody,
      createdAt: serverTimestamp(),
    });
    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBookingMessage(bookingId: string, messageId: string): Promise<void> {
  if (!isValidFirestoreDocId(bookingId) || !isValidFirestoreDocId(messageId)) {
    throw new Error('Invalid booking or repair update ID.');
  }
  const path = `bookings/${bookingId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function deleteBookingDocWithSlotLock(bookingId: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const bookingRef = doc(db, 'bookings', bookingId);
    const existingSnap = await tx.get(bookingRef);
    if (!existingSnap.exists()) {
      return;
    }
    const oldSlot = getExistingBookingSlotInfo(existingSnap.data() as Record<string, unknown>);
    const oldSlotRef = oldSlot.slotId ? doc(db, 'bookingSlots', oldSlot.slotId) : null;
    const oldSlotSnap = oldSlotRef ? await tx.get(oldSlotRef) : null;

    if (
      oldSlotRef &&
      oldSlotSnap?.exists() &&
      String(oldSlotSnap.data()?.bookingId ?? '') === bookingId
    ) {
      tx.delete(oldSlotRef);
    }
    tx.delete(bookingRef);
  });
}

export async function deleteAdminBooking(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  // Best-effort cleanup of nested messages subcollection before deleting the parent booking document
  try {
    const msgSnap = await getDocs(collection(db, 'bookings', bookingId, 'messages'));
    if (!msgSnap.empty) {
      await Promise.all(
        msgSnap.docs.map((msgDoc) =>
          deleteDoc(doc(db, 'bookings', bookingId, 'messages', msgDoc.id)).catch(() => {}),
        ),
      );
    }
  } catch {
    // Non-blocking: parent booking deletion must still proceed
  }

  try {
    await deleteBookingDocWithSlotLock(bookingId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cancelCustomerBooking(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await runTransaction(db, async (tx) => {
      await applyBookingUpdateWithSlotLock(
        tx,
        bookingId,
        { status: 'cancelled', isAdminUpdate: false },
        {
          status: 'cancelled' as BookingStatus,
          updatedAt: serverTimestamp(),
        },
      );
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomerBooking(
  bookingId: string,
  customerEmail: string,
  customerUid?: string,
): Promise<void> {
  const path = `bookings/${bookingId}`;
  // Best-effort owner-scoped cleanup of nested booking messages before deleting the booking
  try {
    const messagesRef = collection(db, 'bookings', bookingId, 'messages');
    const messageIds = new Set<string>();
    const emailVariants = getCustomerEmailQueryVariants(customerEmail);
    const queries = [
      ...emailVariants.map((variant) =>
        query(messagesRef, where('bookingOwnerEmail', '==', variant)),
      ),
      ...(customerUid ? [query(messagesRef, where('bookingOwnerUid', '==', customerUid))] : []),
    ];
    for (const q of queries) {
      try {
        const snap = await getDocs(q);
        snap.docs.forEach((d) => messageIds.add(d.id));
      } catch {
        // Ignore individual query fallback errors
      }
    }
    if (messageIds.size > 0) {
      await Promise.all(
        Array.from(messageIds).map((msgId) =>
          deleteDoc(doc(db, 'bookings', bookingId, 'messages', msgId)).catch(() => {}),
        ),
      );
    }
  } catch {
    // Non-blocking: booking deletion still proceeds
  }

  try {
    await deleteBookingDocWithSlotLock(bookingId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAdminBookingsBulk(bookingIds: string[]): Promise<number> {
  let deleted = 0;
  for (const id of bookingIds) {
    await deleteAdminBooking(id);
    deleted += 1;
  }
  return deleted;
}

export function subscribeAdminCustomers(
  onData: (customers: CustomerProfileRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = 'customers';
  const q = query(collection(db, 'customers'), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: CustomerProfileRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          email: String(d.email ?? ''),
          phone: String(d.phone ?? ''),
          address: String(d.address ?? ''),
          scooterModel: String(d.scooterModel ?? ''),
          serialNumber: String(d.serialNumber ?? ''),
          mechanicNotes: String(d.mechanicNotes ?? ''),
          updatedAtIso: toIsoString(d.updatedAt),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

export async function saveAdminCustomer(profile: Omit<CustomerProfileRecord, 'updatedAtIso'>): Promise<void> {
  const safeId = profile.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 96);
  const path = `customers/${safeId}`;
  try {
    await setDoc(doc(db, 'customers', safeId), {
      name: trimStr(profile.name, 100),
      email: trimStr(profile.email, 120),
      phone: trimStr(profile.phone, 32),
      address: trimStr(profile.address, 200),
      scooterModel: trimStr(profile.scooterModel, 120),
      serialNumber: trimStr(profile.serialNumber, 80),
      mechanicNotes: trimStr(profile.mechanicNotes, 1200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAdminCustomer(customerId: string): Promise<void> {
  const path = `customers/${customerId}`;
  try {
    await deleteDoc(doc(db, 'customers', customerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkIsAdminDocument(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeCodeSnippets(
  onData: (snippets: CodeSnippetRecord[], fromFirestore: boolean) => void,
): Unsubscribe {
  const q = query(collection(db, 'codeSnippets'), orderBy('sortOrder', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_CODE_SNIPPETS, false);
        return;
      }
      const list: CodeSnippetRecord[] = snapshot.docs.map((docSnap, idx) => {
        const d = docSnap.data();
        const placement: CodeSnippetPlacement = isValidSnippetPlacement(d.placement)
          ? d.placement
          : 'reviews_section';
        return {
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? 'Custom Snippet'),
          placement,
          code: String(d.code ?? ''),
          enabled: d.enabled !== false,
          sortOrder: typeof d.sortOrder === 'number' ? d.sortOrder : idx + 1,
          updatedAtIso: toIsoString(d.updatedAt),
        };
      });
      onData(list, true);
    },
    (error) => {
      console.warn('CodeSnippets listener fallback:', error.message);
      onData(DEFAULT_CODE_SNIPPETS, false);
    },
  );
}

export async function saveCodeSnippet(
  snippet: Omit<CodeSnippetRecord, 'updatedAtIso'>,
): Promise<void> {
  const safeId = snippet.id
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  const finalId = safeId.length >= 2 ? safeId : `snippet-${Date.now().toString().slice(-5)}`;
  const path = `codeSnippets/${finalId}`;
  const placement: CodeSnippetPlacement = isValidSnippetPlacement(snippet.placement)
    ? snippet.placement
    : 'reviews_section';

  try {
    await setDoc(doc(db, 'codeSnippets', finalId), {
      id: finalId,
      name: trimStr(snippet.name || 'Custom Snippet', 100),
      placement,
      code: snippet.code.trim().slice(0, 10000),
      enabled: Boolean(snippet.enabled),
      sortOrder: Math.max(0, Math.min(1000, Math.round(Number(snippet.sortOrder) || 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCodeSnippet(snippetId: string): Promise<void> {
  const path = `codeSnippets/${snippetId}`;
  try {
    await deleteDoc(doc(db, 'codeSnippets', snippetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeSeoVerificationSettings(
  onData: (seo: SeoVerificationSettings) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'siteSettings', 'seo'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SEO_VERIFICATION_SETTINGS);
        return;
      }
      const d = snap.data();
      const rawRobots = typeof d.robotsTxt === 'string' ? sanitizeRobotsTxt(d.robotsTxt) : '';
      const rawAds = typeof d.adsTxt === 'string' ? sanitizeAdsTxt(d.adsTxt) : '';
      onData({
        headVerificationTags:
          typeof d.headVerificationTags === 'string'
            ? d.headVerificationTags.slice(0, MAX_HEAD_VERIFICATION_LENGTH)
            : '',
        robotsTxt: rawRobots || DEFAULT_ROBOTS_TXT,
        adsTxt: rawAds,
      });
    },
    (error) => {
      console.warn('SiteSettings (seo) listener fallback:', error.message);
      onData(DEFAULT_SEO_VERIFICATION_SETTINGS);
    },
  );
}

export async function saveSeoVerificationSettings(
  seo: SeoVerificationSettings,
): Promise<void> {
  const path = 'siteSettings/seo';
  const cleanHead = seo.headVerificationTags.trim().slice(0, MAX_HEAD_VERIFICATION_LENGTH);
  const cleanRobots = sanitizeRobotsTxt(seo.robotsTxt);
  const cleanAds = sanitizeAdsTxt(seo.adsTxt);

  try {
    await setDoc(doc(db, 'siteSettings', 'seo'), {
      headVerificationTags: cleanHead,
      robotsTxt: cleanRobots,
      adsTxt: cleanAds,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function refreshServerSeoCache(idToken: string | undefined): Promise<void> {
  if (!idToken) return;
  try {
    await fetch('/api/seo-cache/refresh', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Firebase-Id-Token': idToken,
      },
      body: JSON.stringify({ idToken }),
    });
  } catch {
    // Non-blocking: server cache also auto-refreshes after 30s
  }
}

function mapBlogPostDoc(docSnap: QueryDocumentSnapshot): BlogPostRecord {
  const d = docSnap.data();
  const category = isBlogCategory(d.category) ? d.category : 'repair-job';
  const status = d.status === 'draft' ? 'draft' : 'published';
  return {
    id: typeof d.id === 'string' && d.id.trim() ? d.id.trim() : docSnap.id,
    slug: typeof d.slug === 'string' && d.slug.trim() ? d.slug.trim() : docSnap.id,
    title: typeof d.title === 'string' ? d.title : 'Workshop Post',
    category,
    summary: typeof d.summary === 'string' ? d.summary : '',
    content: typeof d.content === 'string' ? d.content : '',
    scooterModels: Array.isArray(d.scooterModels) ? d.scooterModels.map(String).filter(Boolean) : [],
    errorCodes: Array.isArray(d.errorCodes) ? d.errorCodes.map(String).filter(Boolean) : [],
    tags: Array.isArray(d.tags) ? d.tags.map(String).filter(Boolean) : [],
    coverImageUrl: sanitizeBlogCoverImageUrl(d.coverImageUrl),
    coverImageAlt: typeof d.coverImageAlt === 'string' ? d.coverImageAlt : '',
    manualUrl: sanitizeExternalManualUrl(d.manualUrl),
    manualLabel: typeof d.manualLabel === 'string' ? d.manualLabel : '',
    readTimeMinutes:
      typeof d.readTimeMinutes === 'number' && Number.isFinite(d.readTimeMinutes)
        ? Math.max(1, Math.min(60, Math.round(d.readTimeMinutes)))
        : 2,
    status,
    featured: Boolean(d.featured),
    authorName: typeof d.authorName === 'string' && d.authorName.trim() ? d.authorName.trim() : 'Rain City Scooter',
    publishedAt: typeof d.publishedAt === 'string' ? d.publishedAt : new Date().toISOString().slice(0, 10),
    createdAtIso: d.createdAt ? toIsoString(d.createdAt) : undefined,
    updatedAtIso: d.updatedAt ? toIsoString(d.updatedAt) : undefined,
  };
}

export function subscribePublishedBlogPosts(
  onData: (posts: BlogPostRecord[], fromFirestore: boolean) => void,
): Unsubscribe {
  const q = query(collection(db, 'blogPosts'), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        if (snapshot.metadata.fromCache) {
          return;
        }
        onData(sortBlogPosts(STARTER_BLOG_POSTS), false);
        return;
      }
      const list = sortBlogPosts(snapshot.docs.map(mapBlogPostDoc));
      onData(list, true);
    },
    (error) => {
      console.warn('Published blogPosts listener fallback:', error.message);
      onData(sortBlogPosts(STARTER_BLOG_POSTS), false);
    },
  );
}

export function subscribeAdminBlogPosts(
  onData: (posts: BlogPostRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'blogPosts'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = sortBlogPosts(snapshot.docs.map(mapBlogPostDoc));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'blogPosts');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(error.message));
      }
    },
  );
}

export async function saveBlogPost(draft: BlogDraftInput): Promise<BlogPostRecord> {
  const validation = validateBlogPostDraft(draft);
  if (!validation.valid || !validation.normalized) {
    const firstError = Object.values(validation.errors)[0] || 'Please fix the highlighted fields.';
    throw new Error(firstError);
  }

  const normalized = validation.normalized;
  const path = `blogPosts/${normalized.id}`;
  const ref = doc(db, 'blogPosts', normalized.id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        slug: normalized.slug,
        title: normalized.title,
        category: normalized.category,
        summary: normalized.summary,
        content: normalized.content,
        scooterModels: normalized.scooterModels,
        errorCodes: normalized.errorCodes,
        tags: normalized.tags,
        coverImageUrl: normalized.coverImageUrl,
        coverImageAlt: normalized.coverImageAlt,
        manualUrl: normalized.manualUrl,
        manualLabel: normalized.manualLabel,
        readTimeMinutes: normalized.readTimeMinutes,
        status: normalized.status,
        featured: normalized.featured,
        authorName: normalized.authorName,
        publishedAt: normalized.publishedAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...normalized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  await refreshCurrentAdminServerCache();
  return normalized;
}

export async function deleteBlogPost(postId: string): Promise<void> {
  const path = `blogPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'blogPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
  await refreshCurrentAdminServerCache();
}

export async function seedStarterBlogPostsToFirestore(): Promise<number> {
  let createdCount = 0;
  for (const post of STARTER_BLOG_POSTS) {
    const ref = doc(db, 'blogPosts', post.id);
    const snap = await getDoc(ref);
    if (snap.exists()) continue;
    try {
      await setDoc(ref, {
        id: post.id,
        slug: post.slug,
        title: post.title,
        category: post.category,
        summary: post.summary,
        content: post.content,
        scooterModels: post.scooterModels,
        errorCodes: post.errorCodes,
        tags: post.tags,
        coverImageUrl: post.coverImageUrl,
        coverImageAlt: post.coverImageAlt,
        manualUrl: post.manualUrl,
        manualLabel: post.manualLabel,
        readTimeMinutes: post.readTimeMinutes,
        status: post.status,
        featured: post.featured,
        authorName: post.authorName,
        publishedAt: post.publishedAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `blogPosts/${post.id}`);
    }
  }
  await refreshCurrentAdminServerCache();
  return createdCount;
}

function mapErrorCodeDoc(docSnap: QueryDocumentSnapshot): ErrorCodeRecord {
  const d = docSnap.data();
  const subsystem = isErrorCodeSubsystem(d.subsystem) ? d.subsystem : 'other';
  const severity = isErrorCodeSeverity(d.severity) ? d.severity : 'high';
  const status = d.status === 'draft' ? 'draft' : 'published';
  return {
    id: typeof d.id === 'string' && d.id.trim() ? d.id.trim() : docSnap.id,
    code: typeof d.code === 'string' ? d.code.trim() : docSnap.id,
    brand: typeof d.brand === 'string' && d.brand.trim() ? d.brand.trim() : 'Other',
    title: typeof d.title === 'string' ? d.title : 'Scooter Error Code',
    subsystem,
    severity,
    models: Array.isArray(d.models) ? d.models.map(String).filter(Boolean) : [],
    beepPattern: typeof d.beepPattern === 'string' ? d.beepPattern : '',
    summary: typeof d.summary === 'string' ? d.summary : '',
    symptoms: typeof d.symptoms === 'string' ? d.symptoms : '',
    causes: typeof d.causes === 'string' ? d.causes : '',
    fixGuide: typeof d.fixGuide === 'string' ? d.fixGuide : '',
    estimatedRepair: typeof d.estimatedRepair === 'string' ? d.estimatedRepair : '',
    relatedBlogSlug: sanitizeRelatedBlogSlug(typeof d.relatedBlogSlug === 'string' ? d.relatedBlogSlug : ''),
    status,
    verificationStatus: d.verificationStatus === 'unverified' ? 'unverified' : 'verified',
    updatedAtLabel:
      typeof d.updatedAtLabel === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.updatedAtLabel)
        ? d.updatedAtLabel
        : new Date().toISOString().slice(0, 10),
    createdAtIso: d.createdAt ? toIsoString(d.createdAt) : undefined,
    updatedAtIso: d.updatedAt ? toIsoString(d.updatedAt) : undefined,
  };
}

export function subscribePublishedErrorCodes(
  onData: (codes: ErrorCodeRecord[], fromFirestore: boolean) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'errorCodes'),
    where('status', '==', 'published'),
    limit(500),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        if (snapshot.metadata.fromCache) {
          return;
        }
        onData(sortErrorCodes(STARTER_ERROR_CODES, 'code'), false);
        return;
      }
      const firestoreList = snapshot.docs.map(mapErrorCodeDoc);
      const merged = mergeErrorCodeCatalog(firestoreList, STARTER_ERROR_CODES);
      onData(merged, true);
    },
    (error) => {
      console.warn('Published errorCodes listener fallback:', error.message);
      onData(sortErrorCodes(STARTER_ERROR_CODES, 'code'), false);
    },
  );
}

export function subscribeAdminErrorCodes(
  onData: (codes: ErrorCodeRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'errorCodes'), limit(500));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = sortErrorCodes(snapshot.docs.map(mapErrorCodeDoc), 'code');
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'errorCodes');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(error.message));
      }
    },
  );
}

export async function saveErrorCodeEntry(draft: ErrorCodeDraftInput): Promise<ErrorCodeRecord> {
  const validation = validateErrorCodeDraft(draft);
  if (!validation.valid || !validation.normalized) {
    const firstError = Object.values(validation.errors)[0] || 'Please fix the highlighted fields.';
    throw new Error(firstError);
  }

  const normalized = validation.normalized;
  const path = `errorCodes/${normalized.id}`;
  const ref = doc(db, 'errorCodes', normalized.id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        code: normalized.code,
        brand: normalized.brand,
        title: normalized.title,
        subsystem: normalized.subsystem,
        severity: normalized.severity,
        models: normalized.models,
        beepPattern: normalized.beepPattern,
        summary: normalized.summary,
        symptoms: normalized.symptoms,
        causes: normalized.causes,
        fixGuide: normalized.fixGuide,
        estimatedRepair: normalized.estimatedRepair,
        relatedBlogSlug: normalized.relatedBlogSlug,
        status: normalized.status,
        verificationStatus: normalized.verificationStatus === 'unverified' ? 'unverified' : 'verified',
        updatedAtLabel: normalized.updatedAtLabel,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: normalized.id,
        code: normalized.code,
        brand: normalized.brand,
        title: normalized.title,
        subsystem: normalized.subsystem,
        severity: normalized.severity,
        models: normalized.models,
        beepPattern: normalized.beepPattern,
        summary: normalized.summary,
        symptoms: normalized.symptoms,
        causes: normalized.causes,
        fixGuide: normalized.fixGuide,
        estimatedRepair: normalized.estimatedRepair,
        relatedBlogSlug: normalized.relatedBlogSlug,
        status: normalized.status,
        verificationStatus: normalized.verificationStatus === 'unverified' ? 'unverified' : 'verified',
        updatedAtLabel: normalized.updatedAtLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return normalized;
}

export async function saveErrorCodeEntriesBulk(
  drafts: ErrorCodeDraftInput[],
): Promise<{ saved: number; failed: number }> {
  let saved = 0;
  let failed = 0;
  for (const draft of drafts) {
    try {
      await saveErrorCodeEntry(draft);
      saved += 1;
    } catch {
      failed += 1;
    }
  }
  return { saved, failed };
}

export async function deleteErrorCodeEntry(codeId: string): Promise<void> {
  const path = `errorCodes/${codeId}`;
  try {
    await deleteDoc(doc(db, 'errorCodes', codeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterErrorCodesToFirestore(): Promise<number> {
  const existingIds = new Set<string>();
  try {
    const existingSnap = await getDocs(query(collection(db, 'errorCodes'), limit(500)));
    existingSnap.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'errorCodes');
  }

  let createdCount = 0;
  for (const entry of STARTER_ERROR_CODES) {
    if (existingIds.has(entry.id)) continue;
    const ref = doc(db, 'errorCodes', entry.id);
    try {
      await setDoc(ref, {
        id: entry.id,
        code: entry.code,
        brand: entry.brand,
        title: entry.title,
        subsystem: entry.subsystem,
        severity: entry.severity,
        models: entry.models,
        beepPattern: entry.beepPattern,
        summary: entry.summary,
        symptoms: entry.symptoms,
        causes: entry.causes,
        fixGuide: entry.fixGuide,
        estimatedRepair: entry.estimatedRepair,
        relatedBlogSlug: entry.relatedBlogSlug,
        status: entry.status,
        verificationStatus: entry.verificationStatus === 'unverified' ? 'unverified' : 'verified',
        updatedAtLabel: entry.updatedAtLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `errorCodes/${entry.id}`);
    }
  }
  return createdCount;
}

function mapPSettingDoc(docSnap: QueryDocumentSnapshot): PSettingRecord {
  const d = docSnap.data();
  const procRaw =
    d.activationProcedure && typeof d.activationProcedure === 'object'
      ? (d.activationProcedure as Record<string, unknown>)
      : {};
  const settingsRaw = Array.isArray(d.settings) ? d.settings : [];
  const settings: PSettingItem[] = settingsRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const entry: PSettingItem = {
        code: typeof item.code === 'string' ? item.code : 'P00',
        name: typeof item.name === 'string' ? item.name : 'Setting',
        range: typeof item.range === 'string' ? item.range : '',
        defaultValue: typeof item.defaultValue === 'string' ? item.defaultValue : '',
        meaning: typeof item.meaning === 'string' ? item.meaning : '',
        risk: isPSettingRiskLevel(item.risk) ? item.risk : 'caution',
      };
      if (typeof item.note === 'string' && item.note.trim()) {
        entry.note = item.note;
      }
      return entry;
    });

  const pinCode =
    typeof procRaw.pinCode === 'string' && procRaw.pinCode.trim() ? procRaw.pinCode.trim() : undefined;

  return {
    id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
    brand: typeof d.brand === 'string' ? d.brand : 'Generic',
    modelFamily: typeof d.modelFamily === 'string' ? d.modelFamily : 'Scooter Profile',
    displayType: typeof d.displayType === 'string' ? d.displayType : 'LCD Display',
    models: Array.isArray(d.models) ? d.models.map(String) : [],
    summary: typeof d.summary === 'string' ? d.summary : '',
    updatedAtLabel: typeof d.updatedAtLabel === 'string' ? d.updatedAtLabel : '',
    activationProcedure: {
      keyCombo: typeof procRaw.keyCombo === 'string' ? procRaw.keyCombo : '',
      ...(pinCode ? { pinCode } : {}),
      entrySteps: Array.isArray(procRaw.entrySteps) ? procRaw.entrySteps.map(String) : [],
      navigationSteps: Array.isArray(procRaw.navigationSteps)
        ? procRaw.navigationSteps.map(String)
        : [],
      saveExitSteps: Array.isArray(procRaw.saveExitSteps) ? procRaw.saveExitSteps.map(String) : [],
      safetyWarning: typeof procRaw.safetyWarning === 'string' ? procRaw.safetyWarning : '',
    },
    settings,
    status: d.status === 'draft' ? 'draft' : 'published',
    createdAtIso: toIsoString(d.createdAt),
    updatedAtIso: toIsoString(d.updatedAt),
  };
}

function serializePSettingPayload(profile: PSettingRecord): Record<string, unknown> {
  const proc: Record<string, unknown> = {
    keyCombo: profile.activationProcedure.keyCombo,
    entrySteps: profile.activationProcedure.entrySteps,
    navigationSteps: profile.activationProcedure.navigationSteps,
    saveExitSteps: profile.activationProcedure.saveExitSteps,
    safetyWarning: profile.activationProcedure.safetyWarning,
  };
  if (profile.activationProcedure.pinCode) {
    proc.pinCode = profile.activationProcedure.pinCode;
  }

  return {
    brand: profile.brand,
    modelFamily: profile.modelFamily,
    displayType: profile.displayType,
    models: profile.models,
    summary: profile.summary,
    updatedAtLabel: profile.updatedAtLabel,
    activationProcedure: proc,
    settings: profile.settings.map((item) => {
      const obj: Record<string, unknown> = {
        code: item.code,
        name: item.name,
        range: item.range,
        defaultValue: item.defaultValue,
        meaning: item.meaning,
        risk: item.risk,
      };
      if (item.note) {
        obj.note = item.note;
      }
      return obj;
    }),
    status: profile.status,
  };
}

export function subscribePublishedPSettings(
  onData: (profiles: PSettingRecord[], fromFirestore: boolean) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'pSettings'),
    where('status', '==', 'published'),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        if (snapshot.metadata.fromCache) {
          return;
        }
        onData(sortPSettingProfiles(STARTER_P_SETTINGS), false);
        return;
      }
      const firestoreList = snapshot.docs.map(mapPSettingDoc);
      const merged = mergePSettingsCatalog(firestoreList, STARTER_P_SETTINGS, {
        publishedOnly: true,
      });
      onData(merged, true);
    },
    (error) => {
      console.warn('Published pSettings listener fallback:', error.message);
      onData(sortPSettingProfiles(STARTER_P_SETTINGS), false);
    },
  );
}

export function subscribeAdminPSettings(
  onData: (profiles: PSettingRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'pSettings'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = sortPSettingProfiles(snapshot.docs.map(mapPSettingDoc));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'pSettings');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(error.message));
      }
    },
  );
}

export async function savePSettingProfile(draft: PSettingDraftInput): Promise<PSettingRecord> {
  const validation = validatePSettingDraft(draft);
  if (!validation.valid || !validation.normalized) {
    const firstError = Object.values(validation.errors)[0] || 'Please fix the highlighted fields.';
    throw new Error(firstError);
  }

  const normalized = validation.normalized;
  const path = `pSettings/${normalized.id}`;
  const ref = doc(db, 'pSettings', normalized.id);
  const body = serializePSettingPayload(normalized);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...body,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: normalized.id,
        ...body,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return normalized;
}

export async function deletePSettingProfile(profileId: string): Promise<void> {
  const path = `pSettings/${profileId}`;
  try {
    await deleteDoc(doc(db, 'pSettings', profileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterPSettingsToFirestore(): Promise<number> {
  const existingIds = new Set<string>();
  try {
    const existingSnap = await getDocs(query(collection(db, 'pSettings'), limit(200)));
    existingSnap.forEach((docSnap) => {
      existingIds.add(docSnap.id);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'pSettings');
  }

  let createdCount = 0;
  for (const profile of STARTER_P_SETTINGS) {
    if (existingIds.has(profile.id)) continue;
    const ref = doc(db, 'pSettings', profile.id);
    try {
      await setDoc(ref, {
        id: profile.id,
        ...serializePSettingPayload(profile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `pSettings/${profile.id}`);
    }
  }
  return createdCount;
}

function mapPageViewDoc(docSnap: QueryDocumentSnapshot): PageViewRecord {
  const d = docSnap.data();
  const rawKind = d.kind;
  const kind: PageViewKind =
    rawKind === 'blog_post' || rawKind === 'code_page' || rawKind === 'blog_index'
      ? rawKind
      : 'blog_post';
  const views = typeof d.views === 'number' && Number.isFinite(d.views) ? Math.max(0, Math.floor(d.views)) : 0;
  const uniqueVisitors =
    typeof d.uniqueVisitors === 'number' && Number.isFinite(d.uniqueVisitors)
      ? Math.max(0, Math.min(views, Math.floor(d.uniqueVisitors)))
      : 0;
  return {
    pageKey: typeof d.pageKey === 'string' && d.pageKey ? d.pageKey : docSnap.id,
    kind,
    targetKey: typeof d.targetKey === 'string' && d.targetKey ? d.targetKey : docSnap.id,
    label: typeof d.label === 'string' && d.label ? d.label : docSnap.id,
    views,
    uniqueVisitors,
    createdAtIso: toIsoString(d.createdAt),
    lastViewedAtIso: toIsoString(d.lastViewedAt),
  };
}

export async function fetchPageViews(): Promise<PageViewRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'pageViews'), limit(250)));
    return snap.docs.map(mapPageViewDoc);
  } catch (error) {
    console.warn('Could not load page view counts:', error instanceof Error ? error.message : String(error));
    return [];
  }
}

export function subscribeAdminPageViews(
  onData: (records: PageViewRecord[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'pageViews'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map(mapPageViewDoc));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'pageViews');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

const adminRoleLookupCache = new Map<string, boolean>();

/**
 * Waits for Firebase Auth to finish restoring any active session, then returns true
 * if the signed-in user is an admin (either via BOOTSTRAPPED_ADMIN_EMAILS or `/users/{uid}.role === 'admin'`).
 */
export async function isCurrentUserExcludedFromPageViews(): Promise<boolean> {
  try {
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
  } catch {
    // Continue with current auth state if authStateReady is unavailable
  }

  const currentUser = auth.currentUser;
  if (!currentUser) return false;

  if (isExcludedAdminVisitor(currentUser, BOOTSTRAPPED_ADMIN_EMAILS)) {
    return true;
  }

  const cached = adminRoleLookupCache.get(currentUser.uid);
  if (typeof cached === 'boolean') {
    return cached;
  }

  try {
    const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
    const role = userSnap.exists() ? String(userSnap.data()?.role ?? '') : null;
    const excluded = isExcludedAdminVisitor(currentUser, BOOTSTRAPPED_ADMIN_EMAILS, role);
    adminRoleLookupCache.set(currentUser.uid, excluded);
    return excluded;
  } catch {
    return false;
  }
}

export async function recordPageView(input: {
  kind: PageViewKind;
  targetKey: string;
  label: string;
  isUniqueVisitor: boolean;
}): Promise<boolean> {
  if (await isCurrentUserExcludedFromPageViews()) {
    return false;
  }

  const safeTargetKey = sanitizePageViewTargetKey(input.targetKey) || 'home';
  const pageKey = buildPageViewKey(input.kind, safeTargetKey);
  if (!isValidFirestoreDocId(pageKey)) return false;

  const safeLabel = sanitizePageViewLabel(input.label, safeTargetKey);
  const ref = doc(db, 'pageViews', pageKey);

  const updatePayload: Record<string, unknown> = {
    views: increment(1),
    label: safeLabel,
    lastViewedAt: serverTimestamp(),
  };
  if (input.isUniqueVisitor) {
    updatePayload.uniqueVisitors = increment(1);
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, updatePayload);
      return true;
    }

    try {
      await setDoc(ref, {
        pageKey,
        kind: input.kind,
        targetKey: safeTargetKey,
        label: safeLabel,
        views: 1,
        uniqueVisitors: input.isUniqueVisitor ? 1 : 0,
        createdAt: serverTimestamp(),
        lastViewedAt: serverTimestamp(),
      });
      return true;
    } catch {
      // Race with concurrent first-time visitor: retry atomic increment once
      try {
        await updateDoc(ref, updatePayload);
        return true;
      } catch {
        return false;
      }
    }
  } catch {
    return false;
  }
}

export function subscribeDesignPresets(
  onData: (presets: DesignPresetRecord[]) => void,
): Unsubscribe {
  const q = query(collection(db, 'designPresets'), orderBy('sortOrder', 'asc'), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: DesignPresetRecord[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const normalized = normalizeCustomDesignPresetRecord(
            {
              ...d,
              id: typeof d.id === 'string' && d.id.trim() ? d.id : docSnap.id,
              updatedAtIso: toIsoString(d.updatedAt),
            },
            docSnap.id,
          );
          return normalized;
        })
        .filter((item): item is DesignPresetRecord => item !== null);
      writeCachedCustomDesignPresets(list);
      onData(list);
    },
    (error) => {
      console.warn('DesignPresets listener fallback:', error.message);
      onData(readCachedCustomDesignPresets());
    },
  );
}

export async function saveDesignPreset(preset: DesignPresetRecord): Promise<void> {
  const cleanId = sanitizeDesignPresetId(preset.id, '');
  const finalId =
    cleanId && !isBuiltInDesignPresetId(cleanId)
      ? cleanId
      : `custom-preset-${Date.now().toString(36).slice(-5)}`;
  const path = `designPresets/${finalId}`;
  const custom = normalizeThemeCustomization(preset.themeCustomization);
  const typo = normalizeTypographySettings(preset.typography);

  try {
    await setDoc(doc(db, 'designPresets', finalId), {
      id: finalId,
      name: trimStr(preset.name || 'Custom Studio Theme', 80),
      subtitle: trimStr(preset.subtitle || 'Saved custom theme and layout preset.', 220),
      badge: trimStr(preset.badge || 'Saved Custom', 32),
      layoutArchitecture: resolveLayoutArchitectureId(
        preset.layoutArchitecture,
        preset.colorPalette,
      ),
      colorPalette: resolveThemePaletteId(preset.colorPalette),
      themeAccentOverride: custom.accentOverride,
      themeEcoOverride: custom.ecoOverride,
      themeSurfaceContrast: custom.surfaceContrast,
      themeCornerRadius: custom.cornerRadius,
      themeGlowIntensity: custom.glowIntensity,
      h1Font: typo.h1Font,
      h2Font: typo.h2Font,
      h3Font: typo.h3Font,
      h4Font: typo.h4Font,
      paragraphFont: typo.paragraphFont,
      timeFont: typo.timeFont,
      brandFont: typo.brandFont,
      monoFont: typo.monoFont,
      buttonFont: typo.buttonFont,
      sortOrder: Math.max(3, Math.min(999, Math.round(Number(preset.sortOrder) || 10))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDesignPreset(presetId: string): Promise<void> {
  if (isBuiltInDesignPresetId(presetId)) {
    throw new Error('Built-in theme presets cannot be deleted.');
  }
  const cleanId = sanitizeDesignPresetId(presetId, '');
  if (!cleanId) return;
  const path = `designPresets/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'designPresets', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}




