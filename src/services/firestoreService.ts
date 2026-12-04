import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import {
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
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  isValidDateKey,
} from '../utils/bookingDates';
import { normalizeBookingStatusValue } from '../utils/bookingStatus';
import {
  getCustomerEmailQueryVariants,
  normalizeBookingEmail,
} from '../utils/bookingSync';
import { isValidFirestoreDocId } from '../utils/bookingMessageHelpers';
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
  };
  const loadedDocs = new Set<SiteSettingsDocId>();

  const emitMerged = () => {
    // Wait until all 4 split docs report their initial snapshot so partial loads never flash defaults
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

  const docBody: Record<string, unknown> = {
    referenceId: safeRef,
    riderName: trimStr(payload.riderName, 100),
    contactEmail: trimStr(normalizeBookingEmail(payload.contactEmail), 120),
    contactPhone: trimStr(payload.contactPhone, 32),
    scooterModel: trimStr(payload.scooterModel, 120),
    address: trimStr(payload.address, 200),
    preferredDay: payload.preferredDay,
    preferredWindow: trimStr(payload.preferredWindow, 40),
    serviceIds: payload.serviceIds.slice(0, 12).map((s) => s.slice(0, 64)),
    serviceTitles: payload.serviceTitles.slice(0, 12).map((s) => trimStr(s, 120)),
    estimatedLaborLabel: trimStr(payload.estimatedLaborLabel, 64),
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(payload.estimatedMinutes))),
    notes: trimStr(payload.notes || '', 1000),
    adminNotes: trimStr(payload.adminNotes || '', 1000),
    status: normalizeBookingStatusValue(payload.status),
    createdAt: Timestamp.fromMillis(safeCreatedMs),
    updatedAt: serverTimestamp(),
  };

  if (isValidDateKey(payload.bookingDate)) {
    docBody.bookingDate = payload.bookingDate;
  }

  try {
    await setDoc(doc(db, 'bookings', bookingId), docBody);
    return bookingId;
  } catch (error) {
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
  const docBody: Record<string, unknown> = {
    referenceId: trimStr(payload.referenceId.toUpperCase(), 32),
    riderName: trimStr(payload.riderName, 100),
    contactEmail: trimStr(payload.contactEmail.toLowerCase(), 120),
    contactPhone: trimStr(payload.contactPhone, 32),
    scooterModel: trimStr(payload.scooterModel, 120),
    address: trimStr(payload.address, 200),
    preferredDay: payload.preferredDay,
    preferredWindow: trimStr(payload.preferredWindow, 40),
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
  if (isValidDateKey(payload.bookingDate)) {
    docBody.bookingDate = payload.bookingDate;
  }
  if (payload.customerUid && /^[a-zA-Z0-9_-]{1,128}$/.test(payload.customerUid)) {
    docBody.customerUid = payload.customerUid;
  }
  try {
    await setDoc(doc(db, 'bookings', bookingId), docBody);
    return bookingId;
  } catch (error) {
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
  const payload: Record<string, unknown> = {
    riderName: trimStr(updates.riderName, 100),
    contactEmail: trimStr(normalizeBookingEmail(updates.contactEmail), 120),
    contactPhone: trimStr(updates.contactPhone, 32),
    scooterModel: trimStr(updates.scooterModel, 120),
    address: trimStr(updates.address, 200),
    preferredDay: updates.preferredDay,
    preferredWindow: trimStr(updates.preferredWindow, 40),
    serviceIds: updates.serviceIds.slice(0, 12),
    serviceTitles: updates.serviceTitles.slice(0, 12).map((t) => trimStr(t, 120)),
    estimatedLaborLabel: trimStr(updates.estimatedLaborLabel, 64),
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(updates.estimatedMinutes))),
    notes: trimStr(updates.notes, 1000),
    adminNotes: trimStr(updates.adminNotes, 1000),
    status: normalizeBookingStatusValue(updates.status),
    updatedAt: serverTimestamp(),
  };

  if (isValidDateKey(updates.bookingDate)) {
    payload.bookingDate = updates.bookingDate;
  } else if (updates.bookingDate === '') {
    payload.bookingDate = deleteField();
  }

  try {
    await updateDoc(doc(db, 'bookings', bookingId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAdminBookingStatus(
  bookingId: string,
  status: BookingStatus,
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: normalizeBookingStatusValue(status),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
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
  const payload: Record<string, unknown> = {
    confirmationSentAt: trimStr(options.sentAtIso ?? new Date().toISOString(), 40),
    updatedAt: serverTimestamp(),
  };
  if (options.status) {
    payload.status = normalizeBookingStatusValue(options.status);
  }
  if (typeof options.adminNotes === 'string') {
    payload.adminNotes = trimStr(options.adminNotes, 1000);
  }
  if (typeof options.confirmationMessageId === 'string' && options.confirmationMessageId.trim()) {
    payload.confirmationMessageId = trimStr(options.confirmationMessageId, 120);
  }
  try {
    await updateDoc(doc(db, 'bookings', bookingId), payload);
  } catch (error) {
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
    await deleteDoc(doc(db, 'bookings', bookingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cancelCustomerBooking(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: 'cancelled' as BookingStatus,
      updatedAt: serverTimestamp(),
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
    await deleteDoc(doc(db, 'bookings', bookingId));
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
        Authorization: `Bearer ${idToken}`,
      },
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


