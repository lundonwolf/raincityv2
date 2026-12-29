import {
  TIME_WINDOWS,
  type BookingStatus,
  type OperatingDay,
  type ScooterService,
  type TimeWindow,
} from '../data/scooterData';
import { getTodayPacificDateKey, getWeekdayNameFromDateKey, isValidDateKey } from './bookingDates';
import { isSlotOccupied } from './bookingSlots';
import { isActiveBookingStatus, normalizeBookingStatusValue } from './bookingStatus';
import { normalizeBookingEmail } from './bookingSync';
import { calculateRepairEstimate, generateDispatchReference } from './repairCalculator';

export interface ManualBookingDraft {
  referenceId?: string;
  riderName: string;
  contactEmail: string;
  contactPhone: string;
  scooterModel: string;
  address: string;
  bookingDate: string;
  preferredDay: OperatingDay;
  preferredWindow: TimeWindow;
  status: BookingStatus;
  serviceIds: string[];
  customServiceTitle: string;
  estimatedLaborLabel: string;
  estimatedMinutes: number;
  notes: string;
  adminNotes: string;
  promptConfirmationEmail: boolean;
}

export interface ManualBookingValidationErrors {
  riderName?: string;
  contactEmail?: string;
  contactPhone?: string;
  scooterModel?: string;
  address?: string;
  bookingDate?: string;
  preferredWindow?: string;
  services?: string;
  estimatedMinutes?: string;
  general?: string;
}

export interface ManualBookingPayload {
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
  adminNotes: string;
  status: BookingStatus;
}

export function getManualBookingTimeSlots(configuredSlots?: readonly string[]): string[] {
  const cleaned = (configuredSlots ?? [])
    .map((slot) => slot.trim())
    .filter((slot) => slot.length >= 4 && slot.length <= 40);
  if (cleaned.length > 0) {
    return Array.from(new Set(cleaned));
  }
  return [...TIME_WINDOWS];
}

export function pickFirstOpenTimeSlot(
  bookingDate: string,
  configuredSlots: readonly string[],
  occupiedSlots: Map<string, string>,
): string {
  if (!isValidDateKey(bookingDate)) {
    return configuredSlots[0] ?? TIME_WINDOWS[0];
  }
  const open = configuredSlots.find(
    (slot) => !isSlotOccupied(bookingDate, slot, occupiedSlots),
  );
  return open ?? configuredSlots[0] ?? TIME_WINDOWS[0];
}

export function createInitialManualBookingDraft(options: {
  configuredSlots?: readonly string[];
  occupiedSlots?: Map<string, string>;
  defaultDate?: string;
  defaultStatus?: BookingStatus;
  todayKey?: string;
}): ManualBookingDraft {
  const todayKey = options.todayKey ?? getTodayPacificDateKey();
  const rawDate = options.defaultDate && isValidDateKey(options.defaultDate)
    ? options.defaultDate
    : todayKey;
  const weekday = (getWeekdayNameFromDateKey(rawDate) as OperatingDay | null) ?? 'Monday';
  const slots = getManualBookingTimeSlots(options.configuredSlots);
  const preferredWindow = pickFirstOpenTimeSlot(
    rawDate,
    slots,
    options.occupiedSlots ?? new Map(),
  );

  return {
    riderName: '',
    contactEmail: '',
    contactPhone: '',
    scooterModel: '',
    address: '',
    bookingDate: rawDate,
    preferredDay: weekday,
    preferredWindow,
    status: options.defaultStatus ?? 'confirmed',
    serviceIds: [],
    customServiceTitle: '',
    estimatedLaborLabel: '',
    estimatedMinutes: 60,
    notes: '',
    adminNotes: '',
    promptConfirmationEmail: false,
  };
}

export function generateUniqueManualReferenceId(
  existingReferenceIds: readonly string[],
  date: Date = new Date(),
): string {
  const taken = new Set(existingReferenceIds.map((r) => r.trim().toUpperCase()));
  const base = generateDispatchReference(date).toUpperCase().replace(/[^A-Z0-9-]/g, '-');
  if (!taken.has(base)) {
    return base.slice(0, 32);
  }
  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const candidate = `${base.slice(0, 28)}-${suffix}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
  }
  const randomTail = Math.floor(1000 + Math.random() * 9000);
  return `RCS-${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-${randomTail}`;
}

export function validateManualBookingDraft(
  draft: ManualBookingDraft,
  occupiedSlots: Map<string, string>,
): ManualBookingValidationErrors {
  const errors: ManualBookingValidationErrors = {};
  const name = draft.riderName.trim();
  const email = normalizeBookingEmail(draft.contactEmail);
  const phone = draft.contactPhone.trim();
  const scooter = draft.scooterModel.trim();
  const address = draft.address.trim();
  const windowLabel = draft.preferredWindow.trim();
  const status = normalizeBookingStatusValue(draft.status);
  const dateKey = draft.bookingDate.trim();

  if (name.length < 2) {
    errors.riderName = 'Enter a rider name (at least 2 characters).';
  }
  if (email.length < 5 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.contactEmail = 'Enter a valid email address (e.g. rider@example.com).';
  }
  if (phone.length < 4) {
    errors.contactPhone = 'Enter a phone number (at least 4 characters).';
  }
  if (scooter.length < 2) {
    errors.scooterModel = 'Enter a scooter model (at least 2 characters).';
  }
  if (address.length < 2) {
    errors.address = 'Enter a service address or location.';
  }

  if (dateKey && !isValidDateKey(dateKey)) {
    errors.bookingDate = 'Use a valid date (YYYY-MM-DD) or leave blank for undated entries.';
  }

  if (windowLabel.length < 4 || windowLabel.length > 40) {
    errors.preferredWindow = 'Choose or enter a time window (4–40 characters).';
  } else if (
    dateKey &&
    isValidDateKey(dateKey) &&
    isActiveBookingStatus(status) &&
    isSlotOccupied(dateKey, windowLabel, occupiedSlots)
  ) {
    errors.preferredWindow = `${windowLabel} on ${dateKey} is already occupied by another active booking.`;
  }

  const hasSelectedService = draft.serviceIds.length > 0;
  const hasCustomService = draft.customServiceTitle.trim().length >= 2;
  if (!hasSelectedService && !hasCustomService) {
    errors.services = 'Select at least one service or enter a custom repair title.';
  }

  if (
    !Number.isFinite(draft.estimatedMinutes) ||
    draft.estimatedMinutes < 0 ||
    draft.estimatedMinutes > 600
  ) {
    errors.estimatedMinutes = 'Estimated minutes must be between 0 and 600.';
  }

  return errors;
}

export function buildManualBookingPayload(
  draft: ManualBookingDraft,
  catalog: readonly ScooterService[],
  existingReferenceIds: readonly string[],
  date: Date = new Date(),
): ManualBookingPayload {
  const cleanCustom = draft.customServiceTitle.trim().slice(0, 120);
  const estimate = calculateRepairEstimate(draft.serviceIds, [...catalog]);
  const serviceIds: string[] = estimate.selectedServices.map((s) => s.id.slice(0, 64));
  const serviceTitles: string[] = estimate.selectedServices.map((s) => s.title.slice(0, 120));

  if (cleanCustom.length >= 2 && serviceIds.length < 12) {
    serviceIds.push('custom-repair');
    serviceTitles.push(cleanCustom);
  }

  if (serviceIds.length === 0) {
    serviceIds.push('general-labor');
    serviceTitles.push(cleanCustom || 'General Repair Labor');
  }

  const computedMinutes =
    draft.estimatedMinutes > 0
      ? draft.estimatedMinutes
      : estimate.estimatedMinutes > 0
        ? estimate.estimatedMinutes
        : 60;

  const trimmedLabel = draft.estimatedLaborLabel.trim();
  const finalLaborLabel = (
    trimmedLabel ||
    (estimate.selectedServices.length > 0 ? estimate.estimatedLaborLabel : 'TBD / Custom')
  ).slice(0, 80);

  const rawDate = draft.bookingDate.trim();
  const validDate = isValidDateKey(rawDate) ? rawDate : undefined;
  const derivedDay = validDate
    ? (getWeekdayNameFromDateKey(validDate) as OperatingDay | null)
    : null;

  const referenceId =
    draft.referenceId && /^[A-Z0-9-]{6,32}$/.test(draft.referenceId.trim().toUpperCase())
      ? draft.referenceId.trim().toUpperCase()
      : generateUniqueManualReferenceId(existingReferenceIds, date);

  return {
    referenceId,
    riderName: draft.riderName.trim().slice(0, 100),
    contactEmail: normalizeBookingEmail(draft.contactEmail).slice(0, 120),
    contactPhone: draft.contactPhone.trim().slice(0, 32),
    scooterModel: draft.scooterModel.trim().slice(0, 120),
    address: draft.address.trim().slice(0, 200),
    preferredDay: derivedDay ?? draft.preferredDay,
    ...(validDate ? { bookingDate: validDate } : {}),
    preferredWindow: draft.preferredWindow.trim().slice(0, 40),
    serviceIds: serviceIds.slice(0, 12),
    serviceTitles: serviceTitles.slice(0, 12),
    estimatedLaborLabel: finalLaborLabel,
    estimatedMinutes: Math.max(0, Math.min(600, Math.round(computedMinutes))),
    notes: draft.notes.trim().slice(0, 2000),
    adminNotes: draft.adminNotes.trim().slice(0, 2000),
    status: normalizeBookingStatusValue(draft.status),
  };
}
