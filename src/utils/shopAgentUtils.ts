import { ALL_WEEKDAYS, type BookingRecord, type BookingStatus, type OperatingDay, type TimeWindow } from '../data/scooterData.ts';
import {
  BLOG_COVER_PRESETS,
  BLOG_FIELD_LIMITS,
  getTodayDateKey,
  isBlogCategory,
  isBlogCoverPresetId,
  sanitizeBlogCoverImageUrl,
  sanitizeExternalManualUrl,
  slugifyBlogTitle,
  validateBlogPostDraft,
  type BlogCategory,
  type BlogCoverPresetId,
  type BlogDraftInput,
  type BlogPostRecord,
  type BlogPostStatus,
} from './blogUtils.ts';
import { getWeekdayNameFromDateKey } from './bookingDates.ts';
import { ALL_BOOKING_STATUSES, BOOKING_STATUS_LABELS, isActiveBookingStatus } from './bookingStatus.ts';
import {
  validateErrorCodeDraft,
  type ErrorCodeDraftInput,
  type ErrorCodeSeverity,
  type ErrorCodeSubsystem,
} from './errorCodeDb.ts';
import {
  isPSettingRiskLevel,
  validatePSettingDraft,
  type PSettingDraftInput,
  type PSettingItem,
} from './pSettingsDb.ts';
import { formatPdfFilenameAsTitle, type ServerPdfOption } from './serverPdfCatalog.ts';

export type ShopAgentPdfRef = Pick<ServerPdfOption, 'name' | 'url'>;

export interface ShopAgentCitation {
  url: string;
  title: string;
}

export interface ShopAgentRawToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export type ShopAgentParsedAction =
  | {
      callId: string;
      toolName: 'publish_or_draft_blog_post';
      kind: 'blog_post';
      label: string;
      summary: string;
      isUpdate: boolean;
      draft: BlogDraftInput;
      valid: boolean;
      validationError?: string;
    }
  | {
      callId: string;
      toolName: 'update_booking_status';
      kind: 'booking_status';
      label: string;
      summary: string;
      bookingId: string;
      referenceId: string;
      riderName: string;
      scooterModel: string;
      previousStatus: BookingStatus;
      nextStatus: BookingStatus;
      valid: boolean;
      validationError?: string;
    }
  | {
      callId: string;
      toolName: 'update_booking_job_details';
      kind: 'booking_details';
      label: string;
      summary: string;
      bookingId: string;
      referenceId: string;
      riderName: string;
      scooterModel: string;
      mergedUpdates: {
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
      };
      changedFields: string[];
      valid: boolean;
      validationError?: string;
    }
  | {
      callId: string;
      toolName: 'send_customer_job_update';
      kind: 'booking_message';
      label: string;
      summary: string;
      bookingId: string;
      referenceId: string;
      riderName: string;
      messageType: 'status_update' | 'chat';
      body: string;
      valid: boolean;
      validationError?: string;
    }
  | {
      callId: string;
      toolName: 'upsert_error_code';
      kind: 'error_code';
      label: string;
      summary: string;
      draft: ErrorCodeDraftInput;
      valid: boolean;
      validationError?: string;
    }
  | {
      callId: string;
      toolName: 'upsert_p_settings_profile';
      kind: 'p_settings';
      label: string;
      summary: string;
      draft: PSettingDraftInput;
      valid: boolean;
      validationError?: string;
    };

export interface UndocumentedBookedModel {
  model: string;
  normalizedKey: string;
  bookingCount: number;
  activeJobCount: number;
  latestBookingRef: string;
  matchingPdf?: {
    name: string;
    label: string;
    url: string;
  };
}

export interface ShopOperationsBrief {
  todayDateKey: string;
  ongoingJobs: BookingRecord[];
  todayJobs: BookingRecord[];
  pendingReviewJobs: BookingRecord[];
  upcomingConfirmedJobs: BookingRecord[];
  overdueActiveJobs: BookingRecord[];
  recentCompletedJobs: BookingRecord[];
  undocumentedBookedModels: UndocumentedBookedModel[];
  manualPostCount: number;
  guidePostCount: number;
  publishedPostCount: number;
}

export interface AgentWorkspaceBookingDigest {
  id: string;
  referenceId: string;
  riderName: string;
  scooterModel: string;
  status: BookingStatus;
  statusLabel: string;
  bookingDate: string;
  preferredDay: string;
  preferredWindow: string;
  serviceTitles: string[];
  estimatedLaborLabel: string;
  estimatedMinutes: number;
  customerIssueNotes: string;
  mechanicAdminNotes: string;
  neighborhoodHint: string;
}

export interface AgentWorkspaceBlogDigest {
  id: string;
  slug: string;
  title: string;
  category: BlogCategory;
  status: BlogPostStatus;
  scooterModels: string[];
  manualUrl: string;
}

export interface AgentWorkspaceSnapshot {
  todayDateKey: string;
  activeBookings: AgentWorkspaceBookingDigest[];
  recentCompletedBookings: AgentWorkspaceBookingDigest[];
  existingBlogPosts: AgentWorkspaceBlogDigest[];
  undocumentedBookedModels: string[];
  existingErrorCodeCount: number;
  existingPSettingFamilies: string[];
}

const GENERIC_SCOOTER_STOPWORDS = new Set([
  'unknown',
  'not sure',
  'unsure',
  'scooter',
  'electric scooter',
  'e-scooter',
  'escooter',
  'standup scooter',
  'mobility scooter',
  'n/a',
  'na',
  'none',
  'tbd',
  'other',
]);

const MODEL_TOKEN_STOPWORDS = new Set([
  'electric',
  'scooter',
  'manual',
  'user',
  'guide',
  'service',
  'pdf',
  'owners',
  'owner',
  'series',
  'edition',
  'the',
  'and',
  'for',
]);

const VALID_ERROR_SUBSYSTEMS = new Set<ErrorCodeSubsystem>([
  'throttle',
  'brake',
  'motor-hall',
  'controller',
  'battery-bms',
  'dashboard-comm',
  'thermal',
  'charging',
  'other',
]);

const VALID_ERROR_SEVERITIES = new Set<ErrorCodeSeverity>(['critical', 'high', 'medium', 'low']);

function normalizeTokens(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !MODEL_TOKEN_STOPWORDS.has(t));
}

export function normalizeScooterModelKey(raw: string): string {
  return normalizeTokens(raw).join(' ');
}

export function extractNeighborhoodHint(address: string): string {
  const clean = address.trim();
  if (!clean) return 'Seattle area';
  // Strip leading house/unit numbers so street addresses aren't echoed unnecessarily
  const parts = clean
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return parts.slice(1).join(', ').slice(0, 80);
  }
  return 'Seattle dispatch';
}

export function findMatchingServerPdfForModel(
  modelNames: readonly string[],
  title: string,
  serverPdfs: readonly ShopAgentPdfRef[],
): { name: string; label: string; url: string } | undefined {
  if (serverPdfs.length === 0) return undefined;
  const targetTokens = new Set<string>();
  for (const m of modelNames) {
    for (const tok of normalizeTokens(m)) targetTokens.add(tok);
  }
  for (const tok of normalizeTokens(title)) {
    targetTokens.add(tok);
  }
  if (targetTokens.size === 0) return undefined;

  let bestPdf: { name: string; label: string; url: string } | undefined;
  let bestScore = 0;

  for (const pdf of serverPdfs) {
    const label = formatPdfFilenameAsTitle(pdf.name || pdf.url);
    const pdfTokens = normalizeTokens(`${pdf.name} ${label}`);
    if (pdfTokens.length === 0) continue;
    let matches = 0;
    let specificMatches = 0;
    for (const tok of pdfTokens) {
      if (targetTokens.has(tok)) {
        matches += 1;
        if (/\d/.test(tok) || tok.length >= 4) {
          specificMatches += 1;
        }
      }
    }
    const score = matches * 2 + specificMatches * 3;
    if (matches >= 2 && specificMatches >= 1 && score > bestScore) {
      bestScore = score;
      bestPdf = { name: pdf.name, label, url: pdf.url };
    }
  }

  return bestPdf;
}

export function isModelDocumentedInBlog(
  scooterModel: string,
  blogPosts: readonly Pick<BlogPostRecord, 'title' | 'category' | 'scooterModels' | 'status'>[],
): boolean {
  const modelTokens = normalizeTokens(scooterModel);
  if (modelTokens.length === 0) return true;

  for (const post of blogPosts) {
    if (post.category !== 'manual' && post.category !== 'guide' && post.category !== 'error-codes') {
      continue;
    }
    const postCorpus = `${post.title} ${post.scooterModels.join(' ')}`;
    const postTokens = new Set(normalizeTokens(postCorpus));
    if (postTokens.size === 0) continue;

    let overlap = 0;
    let distinctModelCodeMatch = false;
    for (const tok of modelTokens) {
      if (postTokens.has(tok)) {
        overlap += 1;
        if (/\d/.test(tok)) {
          distinctModelCodeMatch = true;
        }
      }
    }

    if (overlap === modelTokens.length) return true;
    if (modelTokens.length >= 2 && overlap >= 2 && (distinctModelCodeMatch || overlap / modelTokens.length >= 0.75)) {
      return true;
    }
  }

  return false;
}

export function buildShopOperationsBrief(
  bookings: readonly BookingRecord[],
  blogPosts: readonly BlogPostRecord[],
  options: {
    todayDateKey?: string;
    serverPdfs?: readonly ShopAgentPdfRef[];
  } = {},
): ShopOperationsBrief {
  const todayDateKey = options.todayDateKey || getTodayDateKey();
  const serverPdfs = options.serverPdfs ?? [];

  const activeBookings = bookings.filter((b) => isActiveBookingStatus(b.status));

  const sortByScheduleAsc = (a: BookingRecord, b: BookingRecord): number => {
    const dateA = a.bookingDate || '9999-99-99';
    const dateB = b.bookingDate || '9999-99-99';
    if (dateA !== dateB) return dateA.localeCompare(dateB);
    return a.preferredWindow.localeCompare(b.preferredWindow);
  };

  const ongoingJobs = activeBookings
    .filter((b) => b.status === 'ongoing')
    .sort(sortByScheduleAsc);

  const todayJobs = activeBookings
    .filter((b) => b.bookingDate === todayDateKey)
    .sort(sortByScheduleAsc);

  const pendingReviewJobs = activeBookings
    .filter((b) => b.status === 'pending' || b.status === 'needs_reschedule')
    .sort(sortByScheduleAsc);

  const upcomingConfirmedJobs = activeBookings
    .filter(
      (b) =>
        (b.status === 'confirmed' || b.status === 'contacted') &&
        (!b.bookingDate || b.bookingDate > todayDateKey),
    )
    .sort(sortByScheduleAsc);

  const overdueActiveJobs = activeBookings
    .filter((b) => Boolean(b.bookingDate && b.bookingDate < todayDateKey))
    .sort(sortByScheduleAsc);

  const recentCompletedJobs = bookings
    .filter((b) => b.status === 'completed')
    .sort((a, b) => new Date(b.updatedAtIso).getTime() - new Date(a.updatedAtIso).getTime())
    .slice(0, 8);

  const modelStats = new Map<
    string,
    {
      displayModel: string;
      bookingCount: number;
      activeJobCount: number;
      latestBookingRef: string;
    }
  >();

  for (const booking of bookings) {
    if (booking.status === 'cancelled') continue;
    const rawModel = booking.scooterModel.trim();
    if (rawModel.length < 3) continue;
    if (GENERIC_SCOOTER_STOPWORDS.has(rawModel.toLowerCase())) continue;

    const normKey = normalizeScooterModelKey(rawModel);
    if (!normKey || normKey.length < 3 || GENERIC_SCOOTER_STOPWORDS.has(normKey)) continue;

    const existing = modelStats.get(normKey);
    const isActive = isActiveBookingStatus(booking.status) ? 1 : 0;
    if (existing) {
      existing.bookingCount += 1;
      existing.activeJobCount += isActive;
    } else {
      modelStats.set(normKey, {
        displayModel: rawModel,
        bookingCount: 1,
        activeJobCount: isActive,
        latestBookingRef: booking.referenceId || booking.id,
      });
    }
  }

  const undocumentedBookedModels: UndocumentedBookedModel[] = [];
  for (const [normKey, stat] of modelStats.entries()) {
    if (!isModelDocumentedInBlog(stat.displayModel, blogPosts)) {
      const matchingPdf = findMatchingServerPdfForModel([stat.displayModel], stat.displayModel, serverPdfs);
      undocumentedBookedModels.push({
        model: stat.displayModel,
        normalizedKey: normKey,
        bookingCount: stat.bookingCount,
        activeJobCount: stat.activeJobCount,
        latestBookingRef: stat.latestBookingRef,
        ...(matchingPdf ? { matchingPdf } : {}),
      });
    }
  }

  undocumentedBookedModels.sort((a, b) => {
    if (b.activeJobCount !== a.activeJobCount) return b.activeJobCount - a.activeJobCount;
    if (b.bookingCount !== a.bookingCount) return b.bookingCount - a.bookingCount;
    return a.model.localeCompare(b.model);
  });

  return {
    todayDateKey,
    ongoingJobs,
    todayJobs,
    pendingReviewJobs,
    upcomingConfirmedJobs,
    overdueActiveJobs,
    recentCompletedJobs,
    undocumentedBookedModels,
    manualPostCount: blogPosts.filter((p) => p.category === 'manual').length,
    guidePostCount: blogPosts.filter((p) => p.category === 'guide').length,
    publishedPostCount: blogPosts.filter((p) => p.status === 'published').length,
  };
}

export function buildAgentWorkspaceSnapshot(params: {
  bookings: readonly BookingRecord[];
  blogPosts: readonly BlogPostRecord[];
  errorCodeCount: number;
  pSettingFamilies: readonly string[];
  todayDateKey?: string;
}): AgentWorkspaceSnapshot {
  const todayDateKey = params.todayDateKey || getTodayDateKey();
  const brief = buildShopOperationsBrief(params.bookings, params.blogPosts, { todayDateKey });

  const toDigest = (b: BookingRecord): AgentWorkspaceBookingDigest => ({
    id: b.id,
    referenceId: b.referenceId,
    riderName: b.riderName.slice(0, 80),
    scooterModel: b.scooterModel.slice(0, 100),
    status: b.status,
    statusLabel: BOOKING_STATUS_LABELS[b.status] ?? b.status,
    bookingDate: b.bookingDate ?? '',
    preferredDay: b.preferredDay,
    preferredWindow: b.preferredWindow,
    serviceTitles: b.serviceTitles.slice(0, 8),
    estimatedLaborLabel: b.estimatedLaborLabel.slice(0, 64),
    estimatedMinutes: b.estimatedMinutes,
    customerIssueNotes: b.notes.slice(0, 320),
    mechanicAdminNotes: b.adminNotes.slice(0, 320),
    neighborhoodHint: extractNeighborhoodHint(b.address),
  });

  const activeBookings = params.bookings
    .filter((b) => isActiveBookingStatus(b.status))
    .slice(0, 30)
    .map(toDigest);

  const recentCompletedBookings = brief.recentCompletedJobs.slice(0, 8).map(toDigest);

  const existingBlogPosts: AgentWorkspaceBlogDigest[] = params.blogPosts.slice(0, 80).map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title.slice(0, 140),
    category: p.category,
    status: p.status,
    scooterModels: p.scooterModels.slice(0, 6),
    manualUrl: p.manualUrl,
  }));

  return {
    todayDateKey,
    activeBookings,
    recentCompletedBookings,
    existingBlogPosts,
    undocumentedBookedModels: brief.undocumentedBookedModels.slice(0, 15).map((u) => u.model),
    existingErrorCodeCount: params.errorCodeCount,
    existingPSettingFamilies: params.pSettingFamilies.slice(0, 30),
  };
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Scrubs customer PII (emails, phone numbers, street addresses, and booking customer full names)
 * from public-facing blog titles, summaries, and markdown bodies before saving to `/blogPosts`.
 */
export function scrubCustomerPiiFromPublicContent(
  text: string,
  bookings: readonly Pick<BookingRecord, 'riderName' | 'contactEmail' | 'contactPhone' | 'address'>[],
): string {
  if (!text) return '';
  let scrubbed = text;

  // 1. Redact exact customer booking fields first
  for (const b of bookings) {
    const email = b.contactEmail.trim();
    if (email.length >= 5 && !email.toLowerCase().endsWith('@raincityscooter.com')) {
      scrubbed = scrubbed.replace(new RegExp(escapeRegExp(email), 'gi'), '[redacted]');
    }

    const phone = b.contactPhone.trim();
    if (phone.length >= 7) {
      scrubbed = scrubbed.replace(new RegExp(escapeRegExp(phone), 'gi'), '[redacted]');
    }

    const streetSegment = b.address.split(',')[0]?.trim() ?? '';
    if (streetSegment.length >= 6 && /\d/.test(streetSegment)) {
      scrubbed = scrubbed.replace(new RegExp(escapeRegExp(streetSegment), 'gi'), 'Seattle area');
    }

    const riderName = b.riderName.trim();
    // Redact multi-word full names (e.g. "Jane Doe") or distinctive 4+ char names when matched whole-word
    if (riderName.includes(' ') && riderName.length >= 5) {
      scrubbed = scrubbed.replace(
        new RegExp(`\\b${escapeRegExp(riderName)}\\b`, 'gi'),
        'a local Seattle rider',
      );
    }
  }

  // 2. Redact any remaining non-shop email addresses
  scrubbed = scrubbed.replace(
    /\b([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    (full, _local, domain: string) => {
      if (domain.toLowerCase() === 'raincityscooter.com') {
        return full;
      }
      return '[email redacted]';
    },
  );

  // 3. Redact North American phone numbers (excluding common tire/battery specs like 10x2.50 or 36V-52V)
  scrubbed = scrubbed.replace(
    /(?:\+?1[-.\s])?\(\d{3}\)\s*\d{3}[-.\s]\d{4}|\b\d{3}[-.]\d{3}[-.]\d{4}\b/g,
    '[phone redacted]',
  );

  return scrubbed;
}

export function inferCoverPresetForBlogDraft(
  category: BlogCategory,
  title: string,
  content: string,
): BlogCoverPresetId {
  const haystack = `${title} ${content}`.toLowerCase();
  if (/mobility|4-wheel|pride|go-go/.test(haystack)) return 'preset:mobility';
  if (/tire|tube|flat|psi|puncture|tubeless|rim|valve/.test(haystack)) return 'preset:tire';
  if (/battery|bms|cell|charger|charging|voltage/.test(haystack)) return 'preset:battery';
  if (/brake|rotor|caliper|pad|hydraulic/.test(haystack)) return 'preset:brake';
  if (category === 'error-codes' || /error|fault|hall|throttle|controller|wiring|e\d{2}/i.test(haystack)) {
    return 'preset:electrical';
  }
  if (category === 'repair-job') return 'preset:van';
  if (category === 'manual') return 'preset:overhaul';
  return 'preset:studio';
}

export function resolveBookingFromIdentifier(
  identifier: string,
  bookings: readonly BookingRecord[],
): BookingRecord | undefined {
  const needle = identifier.trim();
  if (!needle) return undefined;
  const lower = needle.toLowerCase();

  const exact = bookings.find(
    (b) => b.id.toLowerCase() === lower || b.referenceId.toLowerCase() === lower,
  );
  if (exact) return exact;

  const stripped = lower.replace(/^#/, '');
  return bookings.find(
    (b) =>
      b.id.toLowerCase() === stripped ||
      b.referenceId.toLowerCase() === stripped ||
      b.referenceId.toLowerCase().endsWith(stripped),
  );
}

export function normalizeAgentBookingStatus(raw: unknown): BookingStatus | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if ((ALL_BOOKING_STATUSES as readonly string[]).includes(clean)) {
    return clean as BookingStatus;
  }
  if (clean === 'in_progress' || clean === 'active' || clean === 'working' || clean === 'on_site') {
    return 'ongoing';
  }
  if (clean === 'reschedule' || clean === 'missed') {
    return 'needs_reschedule';
  }
  if (clean === 'done' || clean === 'finished' || clean === 'closed') {
    return 'completed';
  }
  if (clean === 'canceled') {
    return 'cancelled';
  }
  return null;
}

function toStringArray(val: unknown, maxCount: number, maxLen: number): string[] {
  if (Array.isArray(val)) {
    return val
      .map((item) => String(item ?? '').trim().slice(0, maxLen))
      .filter(Boolean)
      .slice(0, maxCount);
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split(/[\n,]+/)
      .map((item) => item.trim().slice(0, maxLen))
      .filter(Boolean)
      .slice(0, maxCount);
  }
  return [];
}

export function parseAndValidateAgentToolCalls(
  rawToolCalls: readonly ShopAgentRawToolCall[],
  context: {
    bookings: readonly BookingRecord[];
    blogPosts: readonly BlogPostRecord[];
    serverPdfs?: readonly ShopAgentPdfRef[];
    defaultPublishStatus?: BlogPostStatus;
    todayDateKey?: string;
    authorName?: string;
  },
): ShopAgentParsedAction[] {
  const todayDateKey = context.todayDateKey || getTodayDateKey();
  const defaultPublishStatus: BlogPostStatus = context.defaultPublishStatus ?? 'published';
  const serverPdfs = context.serverPdfs ?? [];
  const authorName = (context.authorName?.trim() || 'Rain City Scooter').slice(
    0,
    BLOG_FIELD_LIMITS.authorNameMax,
  );

  const actions: ShopAgentParsedAction[] = [];

  for (const call of rawToolCalls) {
    const args = call.arguments ?? {};

    if (call.name === 'publish_or_draft_blog_post') {
      const rawCategory = typeof args.category === 'string' ? args.category.trim().toLowerCase() : 'manual';
      const category: BlogCategory = isBlogCategory(rawCategory) ? rawCategory : 'manual';

      const rawTitle = scrubCustomerPiiFromPublicContent(
        String(args.title ?? '').trim(),
        context.bookings,
      ).slice(0, BLOG_FIELD_LIMITS.titleMax);

      let rawSummary = scrubCustomerPiiFromPublicContent(
        String(args.summary ?? '').trim(),
        context.bookings,
      ).slice(0, BLOG_FIELD_LIMITS.summaryMax);

      let rawContent = scrubCustomerPiiFromPublicContent(
        String(args.content ?? '').trim(),
        context.bookings,
      );

      if (!rawSummary && rawContent) {
        const plainFirstLine = rawContent
          .replace(/^#+\s+/gm, '')
          .replace(/:::[^\n]*/g, '')
          .replace(/[*_`>|]/g, '')
          .trim()
          .split(/\n+/)[0] ?? '';
        rawSummary = plainFirstLine.slice(0, 220);
      }
      if (rawSummary.length > 0 && rawSummary.length < BLOG_FIELD_LIMITS.summaryMin) {
        rawSummary = `${rawSummary} — Rain City Scooter technical workshop reference.`.slice(
          0,
          BLOG_FIELD_LIMITS.summaryMax,
        );
      }

      const scooterModels = toStringArray(
        args.scooterModels,
        BLOG_FIELD_LIMITS.maxModels,
        BLOG_FIELD_LIMITS.maxModelLen,
      );
      const errorCodes = toStringArray(
        args.errorCodes,
        BLOG_FIELD_LIMITS.maxErrorCodes,
        BLOG_FIELD_LIMITS.maxErrorCodeLen,
      );
      const tags = toStringArray(args.tags, BLOG_FIELD_LIMITS.maxTags, BLOG_FIELD_LIMITS.maxTagLen);

      const requestedSlug =
        typeof args.slug === 'string' && args.slug.trim()
          ? slugifyBlogTitle(args.slug)
          : slugifyBlogTitle(rawTitle);

      const existingPost = context.blogPosts.find(
        (p) =>
          p.slug === requestedSlug ||
          (typeof args.id === 'string' && args.id.trim() && p.id === args.id.trim()),
      );

      // Resolve manualUrl & optional server PDF auto-match
      let manualUrl = sanitizeExternalManualUrl(args.manualUrl);
      let manualLabel =
        typeof args.manualLabel === 'string'
          ? args.manualLabel.trim().slice(0, BLOG_FIELD_LIMITS.manualLabelMax)
          : '';

      const matchedPdf = findMatchingServerPdfForModel(scooterModels, rawTitle, serverPdfs);
      if (!manualUrl && matchedPdf) {
        manualUrl = matchedPdf.url;
        if (!manualLabel) {
          manualLabel = `${matchedPdf.label} (PDF)`.slice(0, BLOG_FIELD_LIMITS.manualLabelMax);
        }
      }

      if (manualUrl && !manualLabel) {
        const modelHead = scooterModels[0] || rawTitle || 'Scooter';
        manualLabel = `${modelHead} User Manual`.slice(0, BLOG_FIELD_LIMITS.manualLabelMax);
      }

      // If we have a local server PDF (or direct .pdf URL) and content doesn't already embed :::pdf, embed it cleanly
      const isDirectPdfLink =
        Boolean(manualUrl) &&
        (manualUrl.startsWith('/assets/') ||
          manualUrl.startsWith('/pdfs/') ||
          manualUrl.startsWith('/docs/') ||
          manualUrl.startsWith('/uploads/') ||
          /\.pdf(?:[?#]|$)/i.test(manualUrl));

      if (isDirectPdfLink && !rawContent.includes(':::pdf')) {
        const embedSnippet = `\n\n## Official Manual PDF\n:::pdf ${manualUrl} | ${manualLabel || 'Official User Manual'} :::`;
        if (rawContent.length + embedSnippet.length <= BLOG_FIELD_LIMITS.contentMax) {
          rawContent = `${rawContent}${embedSnippet}`;
        }
      }

      rawContent = rawContent.slice(0, BLOG_FIELD_LIMITS.contentMax);

      // Cover image preset or sanitized URL
      const rawCoverArg = typeof args.coverPreset === 'string' && args.coverPreset.trim()
        ? args.coverPreset.trim()
        : typeof args.coverImageUrl === 'string'
          ? args.coverImageUrl.trim()
          : '';
      let coverImageUrl = sanitizeBlogCoverImageUrl(rawCoverArg);
      if (!coverImageUrl) {
        coverImageUrl = existingPost?.coverImageUrl || inferCoverPresetForBlogDraft(category, rawTitle, rawContent);
      }
      const presetMeta = isBlogCoverPresetId(coverImageUrl)
        ? BLOG_COVER_PRESETS.find((p) => p.id === coverImageUrl)
        : undefined;
      const coverImageAlt = (
        (typeof args.coverImageAlt === 'string' && args.coverImageAlt.trim()) ||
        existingPost?.coverImageAlt ||
        presetMeta?.defaultAlt ||
        `${rawTitle} workshop reference`
      ).slice(0, BLOG_FIELD_LIMITS.coverImageAltMax);

      const requestedStatus: BlogPostStatus =
        args.status === 'draft'
          ? 'draft'
          : args.status === 'published'
            ? 'published'
            : defaultPublishStatus;

      const draft: BlogDraftInput = {
        id: existingPost?.id ?? requestedSlug,
        slug: existingPost?.slug ?? requestedSlug,
        title: rawTitle,
        category,
        summary: rawSummary,
        content: rawContent,
        scooterModels,
        errorCodes,
        tags: tags.length > 0 ? tags : [category === 'manual' ? 'user-manual' : category],
        coverImageUrl,
        coverImageAlt,
        manualUrl,
        manualLabel,
        status: requestedStatus,
        featured: typeof args.featured === 'boolean' ? args.featured : Boolean(existingPost?.featured),
        authorName,
        publishedAt: existingPost?.publishedAt || todayDateKey,
      };

      const validation = validateBlogPostDraft(draft);
      const firstError = Object.values(validation.errors)[0];

      actions.push({
        callId: call.id,
        toolName: 'publish_or_draft_blog_post',
        kind: 'blog_post',
        label: existingPost
          ? `Update ${category} post: ${rawTitle || requestedSlug}`
          : `${requestedStatus === 'published' ? 'Publish' : 'Save draft'} ${category} post: ${rawTitle || 'Untitled'}`,
        summary: rawSummary || 'Structured workshop blog article',
        isUpdate: Boolean(existingPost),
        draft,
        valid: validation.valid,
        ...(firstError ? { validationError: firstError } : {}),
      });
      continue;
    }

    if (call.name === 'update_booking_status') {
      const bookingIdentifier = String(args.bookingId ?? args.referenceId ?? '').trim();
      const targetBooking = resolveBookingFromIdentifier(bookingIdentifier, context.bookings);
      const nextStatus = normalizeAgentBookingStatus(args.status);

      if (!targetBooking) {
        actions.push({
          callId: call.id,
          toolName: 'update_booking_status',
          kind: 'booking_status',
          label: `Update booking status (${bookingIdentifier || 'unknown'})`,
          summary: 'Booking reference could not be matched to an existing booking.',
          bookingId: bookingIdentifier,
          referenceId: bookingIdentifier,
          riderName: 'Unknown Rider',
          scooterModel: '',
          previousStatus: 'pending',
          nextStatus: nextStatus ?? 'pending',
          valid: false,
          validationError: `No booking matched "${bookingIdentifier}".`,
        });
        continue;
      }

      if (!nextStatus) {
        actions.push({
          callId: call.id,
          toolName: 'update_booking_status',
          kind: 'booking_status',
          label: `Update ${targetBooking.referenceId} status`,
          summary: `Invalid status "${String(args.status ?? '')}".`,
          bookingId: targetBooking.id,
          referenceId: targetBooking.referenceId,
          riderName: targetBooking.riderName,
          scooterModel: targetBooking.scooterModel,
          previousStatus: targetBooking.status,
          nextStatus: targetBooking.status,
          valid: false,
          validationError: `Unsupported booking status "${String(args.status ?? '')}".`,
        });
        continue;
      }

      actions.push({
        callId: call.id,
        toolName: 'update_booking_status',
        kind: 'booking_status',
        label: `Set ${targetBooking.referenceId} (${targetBooking.riderName}) to ${BOOKING_STATUS_LABELS[nextStatus]}`,
        summary: `${targetBooking.scooterModel} · ${BOOKING_STATUS_LABELS[targetBooking.status]} -> ${BOOKING_STATUS_LABELS[nextStatus]}`,
        bookingId: targetBooking.id,
        referenceId: targetBooking.referenceId,
        riderName: targetBooking.riderName,
        scooterModel: targetBooking.scooterModel,
        previousStatus: targetBooking.status,
        nextStatus,
        valid: true,
      });
      continue;
    }

    if (call.name === 'update_booking_job_details') {
      const bookingIdentifier = String(args.bookingId ?? args.referenceId ?? '').trim();
      const targetBooking = resolveBookingFromIdentifier(bookingIdentifier, context.bookings);

      if (!targetBooking) {
        actions.push({
          callId: call.id,
          toolName: 'update_booking_job_details',
          kind: 'booking_details',
          label: `Update job details (${bookingIdentifier || 'unknown'})`,
          summary: 'Booking reference could not be matched.',
          bookingId: bookingIdentifier,
          referenceId: bookingIdentifier,
          riderName: 'Unknown Rider',
          scooterModel: '',
          mergedUpdates: {
            riderName: '',
            contactEmail: '',
            contactPhone: '',
            scooterModel: '',
            address: '',
            preferredDay: 'Saturday',
            preferredWindow: '10:00 AM – 12:00 PM',
            serviceIds: [],
            serviceTitles: [],
            estimatedLaborLabel: '',
            estimatedMinutes: 0,
            notes: '',
            adminNotes: '',
            status: 'pending',
          },
          changedFields: [],
          valid: false,
          validationError: `No booking matched "${bookingIdentifier}".`,
        });
        continue;
      }

      const changedFields: string[] = [];
      let nextAdminNotes = targetBooking.adminNotes;

      if (typeof args.appendMechanicNote === 'string' && args.appendMechanicNote.trim()) {
        const entry = `[${todayDateKey}] ${args.appendMechanicNote.trim()}`;
        nextAdminNotes = nextAdminNotes.trim()
          ? `${nextAdminNotes.trim()}\n${entry}`
          : entry;
        changedFields.push('mechanic notes');
      } else if (typeof args.adminNotes === 'string' && args.adminNotes.trim() !== targetBooking.adminNotes.trim()) {
        nextAdminNotes = args.adminNotes.trim();
        changedFields.push('mechanic notes');
      }

      const parsedStatus = args.status !== undefined ? normalizeAgentBookingStatus(args.status) : null;
      const nextStatus = parsedStatus ?? targetBooking.status;
      if (parsedStatus && parsedStatus !== targetBooking.status) {
        changedFields.push(`status -> ${BOOKING_STATUS_LABELS[parsedStatus]}`);
      }

      let nextBookingDate = targetBooking.bookingDate;
      let nextPreferredDay = targetBooking.preferredDay;
      if (typeof args.bookingDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(args.bookingDate.trim())) {
        const candidateDate = args.bookingDate.trim();
        if (candidateDate !== targetBooking.bookingDate) {
          nextBookingDate = candidateDate;
          const weekday = getWeekdayNameFromDateKey(candidateDate);
          if (weekday && (ALL_WEEKDAYS as readonly string[]).includes(weekday)) {
            nextPreferredDay = weekday as OperatingDay;
          }
          changedFields.push(`date -> ${candidateDate}`);
        }
      }

      let nextWindow = targetBooking.preferredWindow;
      if (typeof args.preferredWindow === 'string' && args.preferredWindow.trim()) {
        const w = args.preferredWindow.trim() as TimeWindow;
        if (w !== targetBooking.preferredWindow) {
          nextWindow = w;
          changedFields.push(`window -> ${w}`);
        }
      }

      let nextLaborLabel = targetBooking.estimatedLaborLabel;
      if (typeof args.estimatedLaborLabel === 'string' && args.estimatedLaborLabel.trim()) {
        const l = args.estimatedLaborLabel.trim().slice(0, 80);
        if (l !== targetBooking.estimatedLaborLabel) {
          nextLaborLabel = l;
          changedFields.push(`estimate -> ${l}`);
        }
      }

      let nextMinutes = targetBooking.estimatedMinutes;
      if (typeof args.estimatedMinutes === 'number' && Number.isFinite(args.estimatedMinutes)) {
        const m = Math.max(0, Math.min(600, Math.round(args.estimatedMinutes)));
        if (m !== targetBooking.estimatedMinutes) {
          nextMinutes = m;
          changedFields.push(`duration -> ${m}m`);
        }
      }

      let nextModel = targetBooking.scooterModel;
      if (typeof args.scooterModel === 'string' && args.scooterModel.trim().length >= 2) {
        const m = args.scooterModel.trim().slice(0, 120);
        if (m !== targetBooking.scooterModel) {
          nextModel = m;
          changedFields.push(`scooter -> ${m}`);
        }
      }

      const valid = changedFields.length > 0;
      actions.push({
        callId: call.id,
        toolName: 'update_booking_job_details',
        kind: 'booking_details',
        label: `Update job ${targetBooking.referenceId} (${targetBooking.riderName})`,
        summary: valid ? `Updated ${changedFields.join(', ')}` : 'No changes specified for this job.',
        bookingId: targetBooking.id,
        referenceId: targetBooking.referenceId,
        riderName: targetBooking.riderName,
        scooterModel: nextModel,
        mergedUpdates: {
          riderName: targetBooking.riderName,
          contactEmail: targetBooking.contactEmail,
          contactPhone: targetBooking.contactPhone,
          scooterModel: nextModel,
          address: targetBooking.address,
          preferredDay: nextPreferredDay,
          bookingDate: nextBookingDate,
          preferredWindow: nextWindow,
          serviceIds: targetBooking.serviceIds,
          serviceTitles: targetBooking.serviceTitles,
          estimatedLaborLabel: nextLaborLabel,
          estimatedMinutes: nextMinutes,
          notes: targetBooking.notes,
          adminNotes: nextAdminNotes.slice(0, 2000),
          status: nextStatus,
        },
        changedFields,
        valid,
        ...(!valid ? { validationError: 'Specify at least one job note, status, or schedule field to update.' } : {}),
      });
      continue;
    }

    if (call.name === 'send_customer_job_update') {
      const bookingIdentifier = String(args.bookingId ?? args.referenceId ?? '').trim();
      const targetBooking = resolveBookingFromIdentifier(bookingIdentifier, context.bookings);
      const body = String(args.message ?? args.body ?? '').trim().slice(0, 1500);
      const messageType: 'status_update' | 'chat' =
        args.messageType === 'chat' ? 'chat' : 'status_update';

      if (!targetBooking) {
        actions.push({
          callId: call.id,
          toolName: 'send_customer_job_update',
          kind: 'booking_message',
          label: `Post customer update (${bookingIdentifier || 'unknown'})`,
          summary: 'Booking reference could not be matched.',
          bookingId: bookingIdentifier,
          referenceId: bookingIdentifier,
          riderName: 'Unknown Rider',
          messageType,
          body,
          valid: false,
          validationError: `No booking matched "${bookingIdentifier}".`,
        });
        continue;
      }

      const valid = body.length >= 3;
      actions.push({
        callId: call.id,
        toolName: 'send_customer_job_update',
        kind: 'booking_message',
        label: `Send repair update to ${targetBooking.riderName} (${targetBooking.referenceId})`,
        summary: body.slice(0, 140) || 'Empty message',
        bookingId: targetBooking.id,
        referenceId: targetBooking.referenceId,
        riderName: targetBooking.riderName,
        messageType,
        body,
        valid,
        ...(!valid ? { validationError: 'Customer message must be at least 3 characters.' } : {}),
      });
      continue;
    }

    if (call.name === 'upsert_error_code') {
      const rawSub = String(args.subsystem ?? 'other').trim().toLowerCase() as ErrorCodeSubsystem;
      const subsystem: ErrorCodeSubsystem = VALID_ERROR_SUBSYSTEMS.has(rawSub) ? rawSub : 'other';
      const rawSev = String(args.severity ?? 'high').trim().toLowerCase() as ErrorCodeSeverity;
      const severity: ErrorCodeSeverity = VALID_ERROR_SEVERITIES.has(rawSev) ? rawSev : 'high';

      const draft: ErrorCodeDraftInput = {
        code: String(args.code ?? '').trim(),
        brand: String(args.brand ?? '').trim(),
        title: String(args.title ?? '').trim(),
        subsystem,
        severity,
        models: toStringArray(args.models, 12, 60),
        beepPattern: typeof args.beepPattern === 'string' ? args.beepPattern.trim() : '',
        summary: String(args.summary ?? '').trim(),
        symptoms: typeof args.symptoms === 'string' ? args.symptoms.trim() : '',
        causes: typeof args.causes === 'string' ? args.causes.trim() : '',
        fixGuide: String(args.fixGuide ?? '').trim(),
        estimatedRepair: typeof args.estimatedRepair === 'string' ? args.estimatedRepair.trim() : '',
        relatedBlogSlug: typeof args.relatedBlogSlug === 'string' ? args.relatedBlogSlug.trim() : '',
        status: args.status === 'draft' ? 'draft' : defaultPublishStatus,
        verificationStatus: 'verified',
        updatedAtLabel: todayDateKey,
      };

      const validation = validateErrorCodeDraft(draft);
      const firstError = Object.values(validation.errors)[0];
      actions.push({
        callId: call.id,
        toolName: 'upsert_error_code',
        kind: 'error_code',
        label: `Save error code ${draft.brand} ${draft.code}: ${draft.title}`,
        summary: draft.summary || 'Scooter fault code diagnostic entry',
        draft,
        valid: validation.valid,
        ...(firstError ? { validationError: firstError } : {}),
      });
      continue;
    }

    if (call.name === 'upsert_p_settings_profile') {
      const rawSettings = Array.isArray(args.settings) ? args.settings : [];
      const settings: PSettingItem[] = rawSettings
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s) => ({
          code: String(s.code ?? 'P01').trim(),
          name: String(s.name ?? 'Setting').trim(),
          range: String(s.range ?? '').trim(),
          defaultValue: String(s.defaultValue ?? '').trim(),
          meaning: String(s.meaning ?? '').trim(),
          risk: isPSettingRiskLevel(s.risk) ? s.risk : 'caution',
          ...(typeof s.note === 'string' && s.note.trim() ? { note: s.note.trim() } : {}),
        }));

      const draft: PSettingDraftInput = {
        brand: String(args.brand ?? '').trim(),
        modelFamily: String(args.modelFamily ?? '').trim(),
        displayType: String(args.displayType ?? 'LCD Display').trim(),
        models: toStringArray(args.models, 24, 60),
        summary: String(args.summary ?? '').trim(),
        activationProcedure: {
          keyCombo: String(args.keyCombo ?? 'Hold + and - for 2–3 seconds').trim(),
          ...(typeof args.pinCode === 'string' && args.pinCode.trim() ? { pinCode: args.pinCode.trim() } : {}),
          entrySteps: toStringArray(args.entrySteps, 12, 220),
          navigationSteps: toStringArray(args.navigationSteps, 12, 220),
          saveExitSteps: toStringArray(args.saveExitSteps, 12, 220),
          safetyWarning: String(
            args.safetyWarning ??
              'Do not alter battery voltage, motor pole pairs, or wheel diameter settings unless matching actual hardware.',
          ).trim(),
        },
        settings,
        status: args.status === 'draft' ? 'draft' : defaultPublishStatus,
        updatedAtLabel: todayDateKey,
      };

      if (draft.activationProcedure.entrySteps.length === 0) {
        draft.activationProcedure.entrySteps = [
          `Power on the scooter display and ${draft.activationProcedure.keyCombo.toLowerCase()}.`,
        ];
      }

      const validation = validatePSettingDraft(draft);
      const firstError = Object.values(validation.errors)[0];
      actions.push({
        callId: call.id,
        toolName: 'upsert_p_settings_profile',
        kind: 'p_settings',
        label: `Save P-Settings profile: ${draft.brand} ${draft.modelFamily}`,
        summary: `${settings.length} P-codes · ${draft.displayType}`,
        draft,
        valid: validation.valid,
        ...(firstError ? { validationError: firstError } : {}),
      });
    }
  }

  return actions;
}

export function parseBatchManualQueue(rawInput: string, maxItems = 8): string[] {
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const part of rawInput.split(/[\n,;]+/)) {
    const clean = part.trim().replace(/\s+/g, ' ').slice(0, 100);
    if (clean.length < 3) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push(clean);
    if (queue.length >= maxItems) break;
  }
  return queue;
}

export function buildManualResearchPrompt(
  modelOrTopic: string,
  options: {
    publishStatus: BlogPostStatus;
    matchingPdfUrl?: string;
    matchingPdfLabel?: string;
  },
): string {
  const pdfHint = options.matchingPdfUrl
    ? ` We already have an uploaded PDF on our server at "${options.matchingPdfUrl}" ("${options.matchingPdfLabel || modelOrTopic}") — set manualUrl to "${options.matchingPdfUrl}" and embed it with :::pdf ${options.matchingPdfUrl} | ${options.matchingPdfLabel || `${modelOrTopic} User Manual`} :::.`
    : ' Use Google Search to find accurate official manufacturer specs and, if a direct official manual page or PDF URL exists, include it in manualUrl.';

  return [
    `Research "${modelOrTopic}" and create a comprehensive, workshop-grade Manual & Service Reference blog post (category: "manual", status: "${options.publishStatus}") by calling publish_or_draft_blog_post.`,
    'Include:',
    '1. Quick Specs block (:::specs with battery voltage/capacity, motor wattage, tire size, recommended tire PSI front/rear, brake type, and water resistance rating).',
    '2. Fastener torque & routine maintenance schedule table (Markdown pipe table).',
    '3. Common dashboard error codes or P-settings notes if applicable.',
    '4. Seattle wet-weather & commuter reliability tips (:::tip or :::warning callout).',
    pdfHint,
  ].join(' ');
}

export function buildRepairJobWriteupPrompt(
  booking: BookingRecord,
  publishStatus: BlogPostStatus,
): string {
  return [
    `Turn booking ${booking.referenceId} (${booking.scooterModel}, services: ${booking.serviceTitles.join(', ') || 'Repair'}) into an anonymized "repair-job" workshop blog post (status: "${publishStatus}") using publish_or_draft_blog_post.`,
    'IMPORTANT PRIVACY RULE: Never include the customer name, email, phone number, or street address — refer only to the scooter model and general Seattle neighborhood.',
    `Reported symptoms: "${booking.notes || 'Routine service & inspection'}".`,
    `Mechanic notes: "${booking.adminNotes || 'Completed bench/mobile repair and safety check'}".`,
    'Structure the post with symptoms, diagnostic findings, step-by-step repair performed, parts/specs table, and rider takeaway tip.',
  ].join(' ');
}
