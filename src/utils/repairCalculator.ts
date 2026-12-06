import {
  OPERATING_DAYS,
  SCOOTER_SERVICES,
  TIME_WINDOWS,
  type BookingRecord,
  type CustomerProfileRecord,
  type OperatingDay,
  type RepairMode,
  type ScooterService,
  type ServiceCategory,
  type TimeWindow,
} from '../data/scooterData';
import {
  formatBookingDate,
  formatOperatingDaysSummary,
  getOperatingDayFromDateKey,
  getTodayPacificDateKey,
  isBlackoutDate,
  isValidDateKey,
  normalizeBookingLeadDays,
  shiftCalendarDateKey,
} from './bookingDates';

export interface RepairEstimate {
  selectedServices: ScooterService[];
  fixedLaborSubtotal: number;
  hourlyLaborEstimate: number;
  hasHourlyOrFromItem: boolean;
  diagnosticCredit: number;
  dispatchFee: number;
  estimatedLaborTotal: number;
  estimatedLaborLabel: string;
  estimatedMinutes: number;
  recommendedMode: RepairMode;
}

export interface BookingFormInput {
  selectedServiceIds: string[];
  scooterModel: string;
  riderName: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  bookingDate?: string;
  preferredDay: OperatingDay | '';
  preferredWindow: TimeWindow | '';
  notes: string;
}

export interface BookingValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof BookingFormInput, string>>;
}

export interface BookingAvailabilityConfig {
  operatingDays?: readonly string[];
  bookingTimeSlots?: readonly string[];
  blackoutDates?: readonly string[];
  blackoutNotice?: string;
  todayDateKey?: string;
  bookingLeadDays?: number;
  earliestBookableDateKey?: string;
  nextOpenDateKey?: string;
}

export interface SeattleScheduleStatus {
  hours: string;
  minutes: string;
  period: 'AM' | 'PM';
  timeString: string;
  dayLabel: string;
  isOpenNow: boolean;
  isBlackoutToday: boolean;
  statusLabel: string;
}

export interface AggregatedCustomer {
  key: string;
  profileId: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  scooterModel: string;
  serialNumber: string;
  mechanicNotes: string;
  bookingCount: number;
  lastBookingRef: string;
  lastBookingStatus: string;
  hasSavedProfile: boolean;
}

export function filterServicesByCategory(
  services: ScooterService[],
  category: ServiceCategory,
): ScooterService[] {
  const activeOnly = services.filter((service) => service.active !== false);
  if (category === 'all') {
    return activeOnly;
  }
  return activeOnly.filter((service) => service.category === category);
}

export function formatServicePrice(service: Pick<ScooterService, 'pricingType' | 'price'>): string {
  const formatted = formatCurrency(service.price);
  if (service.pricingType === 'hourly') {
    return `${formatted}/hr`;
  }
  if (service.pricingType === 'from') {
    return `from ${formatted}`;
  }
  return formatted;
}

export function reconcileSelectedServiceIds(
  selectedServiceIds: readonly string[],
  catalog: readonly ScooterService[] = SCOOTER_SERVICES,
): string[] {
  const activeIds = new Set(
    catalog.filter((service) => service.active !== false).map((service) => service.id),
  );
  const next: string[] = [];
  const seen = new Set<string>();
  for (const id of selectedServiceIds) {
    if (activeIds.has(id) && !seen.has(id)) {
      seen.add(id);
      next.push(id);
    }
  }
  return next;
}

export function calculateRepairEstimate(
  selectedServiceIds: string[],
  catalog: ScooterService[] = SCOOTER_SERVICES,
): RepairEstimate {
  const uniqueIds = Array.from(new Set(selectedServiceIds));
  const selectedServices = catalog.filter(
    (service) => service.active !== false && uniqueIds.includes(service.id),
  );

  const hasElectricalDiagnosis = selectedServices.some(
    (service) => service.id === 'electrical-diagnosis',
  );
  const hasCompanionRepair = selectedServices.some(
    (service) => service.id !== 'electrical-diagnosis' && service.id !== 'basic-inspection',
  );
  const diagnosisService = selectedServices.find(
    (service) => service.id === 'electrical-diagnosis',
  );
  const diagnosticCredit =
    hasElectricalDiagnosis && hasCompanionRepair && diagnosisService
      ? diagnosisService.price
      : 0;

  let fixedLaborSubtotal = 0;
  let hourlyLaborEstimate = 0;
  let hasHourlyOrFromItem = false;

  for (const service of selectedServices) {
    if (service.pricingType === 'hourly') {
      hourlyLaborEstimate += service.price;
      hasHourlyOrFromItem = true;
    } else if (service.pricingType === 'from') {
      fixedLaborSubtotal += service.price;
      hasHourlyOrFromItem = true;
    } else {
      fixedLaborSubtotal += service.price;
    }
  }

  // Official Rain City Scooter policy: $0 dispatch/travel fee
  const dispatchFee = 0;
  const estimatedLaborTotal = Math.max(
    0,
    fixedLaborSubtotal + hourlyLaborEstimate - diagnosticCredit + dispatchFee,
  );

  const estimatedMinutes = selectedServices.reduce(
    (sum, service) => sum + service.durationMinutes,
    0,
  );

  const requiresPickup = selectedServices.some((service) => service.mode === 'pickup');
  const recommendedMode: RepairMode = requiresPickup ? 'pickup' : 'mobile';

  let estimatedLaborLabel = '$0';
  if (selectedServices.length > 0) {
    if (selectedServices.length === 1 && selectedServices[0].pricingType === 'hourly') {
      estimatedLaborLabel = `${formatCurrency(selectedServices[0].price)}/hr est.`;
    } else if (hasHourlyOrFromItem) {
      estimatedLaborLabel = `from ${formatCurrency(estimatedLaborTotal)}`;
    } else {
      estimatedLaborLabel = formatCurrency(estimatedLaborTotal);
    }
  }

  return {
    selectedServices,
    fixedLaborSubtotal,
    hourlyLaborEstimate,
    hasHourlyOrFromItem,
    diagnosticCredit,
    dispatchFee,
    estimatedLaborTotal,
    estimatedLaborLabel,
    estimatedMinutes,
    recommendedMode,
  };
}

export function validateBookingForm(
  input: BookingFormInput,
  availability?: BookingAvailabilityConfig,
): BookingValidationResult {
  const errors: Partial<Record<keyof BookingFormInput, string>> = {};
  const activeOperatingDays =
    availability?.operatingDays && availability.operatingDays.length > 0
      ? availability.operatingDays
      : OPERATING_DAYS;
  const activeTimeSlots =
    availability?.bookingTimeSlots && availability.bookingTimeSlots.length > 0
      ? availability.bookingTimeSlots
      : TIME_WINDOWS;
  const activeBlackoutDates = availability?.blackoutDates ?? [];
  const daysSummary = formatOperatingDaysSummary(activeOperatingDays);

  if (!input.selectedServiceIds || input.selectedServiceIds.length === 0) {
    errors.selectedServiceIds = 'Select at least one service package or labor item.';
  }

  if (!input.scooterModel.trim() || input.scooterModel.trim().length < 2) {
    errors.scooterModel = 'Enter your scooter make and model (e.g. Segway Max G2).';
  }

  if (!input.riderName.trim() || input.riderName.trim().length < 2) {
    errors.riderName = 'Enter your full name so Ian knows who to meet.';
  }

  const emailTrimmed = input.contactEmail.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailTrimmed || !emailRegex.test(emailTrimmed)) {
    errors.contactEmail = 'Enter a valid email address for appointment confirmation.';
  }

  const phoneDigits = input.contactPhone.replace(/\D/g, '');
  if (phoneDigits.length < 10) {
    errors.contactPhone = 'Enter a 10-digit mobile number for arrival updates.';
  }

  if (!input.address.trim() || input.address.trim().length < 5) {
    errors.address = 'Enter a street address or cross-streets for mobile service.';
  }

  if (typeof input.bookingDate === 'string') {
    const trimmedDate = input.bookingDate.trim();
    const leadDays =
      typeof availability?.bookingLeadDays === 'number'
        ? normalizeBookingLeadDays(availability.bookingLeadDays, 0)
        : 0;
    const earliestDateKey =
      availability?.earliestBookableDateKey && isValidDateKey(availability.earliestBookableDateKey)
        ? availability.earliestBookableDateKey
        : availability?.todayDateKey &&
            isValidDateKey(availability.todayDateKey) &&
            leadDays > 0
          ? shiftCalendarDateKey(availability.todayDateKey, leadDays)
          : undefined;

    if (!trimmedDate || !isValidDateKey(trimmedDate)) {
      errors.bookingDate = 'Choose a valid appointment date.';
    } else if (
      availability?.todayDateKey &&
      isValidDateKey(availability.todayDateKey) &&
      trimmedDate < availability.todayDateKey
    ) {
      errors.bookingDate = 'Please choose an upcoming appointment date.';
    } else if (earliestDateKey && trimmedDate < earliestDateKey) {
      const displayDateKey =
        availability?.nextOpenDateKey && isValidDateKey(availability.nextOpenDateKey)
          ? availability.nextOpenDateKey
          : earliestDateKey;
      errors.bookingDate =
        leadDays > 0
          ? `Bookings require at least ${leadDays} ${leadDays === 1 ? 'day' : 'days'} advance notice so we can confirm and prepare — next open date is ${formatBookingDate(displayDateKey)}.`
          : `Please choose ${formatBookingDate(displayDateKey)} or a later date.`;
    } else if (isBlackoutDate(trimmedDate, activeBlackoutDates)) {
      errors.bookingDate =
        availability?.blackoutNotice?.trim() ||
        'This date is unavailable (shop closed / blackout date). Please pick another open date.';
    } else if (!getOperatingDayFromDateKey(trimmedDate, activeOperatingDays)) {
      errors.bookingDate = `We currently book on ${daysSummary} — please choose one of those dates.`;
    }
  }

  if (!input.preferredDay || !activeOperatingDays.includes(input.preferredDay)) {
    errors.preferredDay = `Choose an operating day (${daysSummary}).`;
  }

  if (!input.preferredWindow || !activeTimeSlots.includes(input.preferredWindow)) {
    errors.preferredWindow = 'Choose an available arrival window.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function deriveCustomersFromBookings(
  bookings: BookingRecord[],
  savedProfiles: CustomerProfileRecord[],
): AggregatedCustomer[] {
  const map = new Map<string, AggregatedCustomer>();

  for (const profile of savedProfiles) {
    const emailKey = profile.email.trim().toLowerCase();
    if (!emailKey) continue;
    map.set(emailKey, {
      key: emailKey,
      profileId: profile.id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      address: profile.address,
      scooterModel: profile.scooterModel,
      serialNumber: profile.serialNumber,
      mechanicNotes: profile.mechanicNotes,
      bookingCount: 0,
      lastBookingRef: '—',
      lastBookingStatus: '—',
      hasSavedProfile: true,
    });
  }

  for (const booking of bookings) {
    const emailKey = booking.contactEmail.trim().toLowerCase();
    if (!emailKey) continue;
    const existing = map.get(emailKey);
    if (existing) {
      existing.bookingCount += 1;
      if (existing.lastBookingRef === '—') {
        existing.lastBookingRef = booking.referenceId;
        existing.lastBookingStatus = booking.status;
      }
      if (!existing.scooterModel) existing.scooterModel = booking.scooterModel;
      if (!existing.address) existing.address = booking.address;
      if (!existing.phone) existing.phone = booking.contactPhone;
    } else {
      const safeId = emailKey.replace(/[^a-z0-9]/g, '-').slice(0, 64);
      map.set(emailKey, {
        key: emailKey,
        profileId: `cust-${safeId}`,
        name: booking.riderName,
        email: booking.contactEmail,
        phone: booking.contactPhone,
        address: booking.address,
        scooterModel: booking.scooterModel,
        serialNumber: '',
        mechanicNotes: '',
        bookingCount: 1,
        lastBookingRef: booking.referenceId,
        lastBookingStatus: booking.status,
        hasSavedProfile: false,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.bookingCount - a.bookingCount || a.name.localeCompare(b.name));
}

export function generateDispatchReference(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const tail = String(date.getTime()).slice(-4);
  return `RCS-${month}${day}-${tail}`;
}

export function formatCurrency(amount: number): string {
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 min';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

export function getSeattleScheduleStatus(
  now: Date = new Date(),
  availability?: Pick<BookingAvailabilityConfig, 'operatingDays' | 'blackoutDates'>,
): SeattleScheduleStatus {
  const timeFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dayFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const weekdayLongFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    weekday: 'long',
  });

  const parts = timeFormatter.formatToParts(now);
  const hourStr = parts.find((p) => p.type === 'hour')?.value ?? '10';
  const minuteStr = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const hourNum = Number(hourStr) % 24;
  const period: 'AM' | 'PM' = hourNum >= 12 ? 'PM' : 'AM';
  const hour12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  const hour12Str = String(hour12);

  const activeOperatingDays = availability?.operatingDays ?? OPERATING_DAYS;
  const activeBlackoutDates = availability?.blackoutDates ?? [];
  const todayKey = getTodayPacificDateKey(now);
  const isBlackoutToday = isBlackoutDate(todayKey, activeBlackoutDates);
  const weekdayLong = weekdayLongFormatter.format(now);
  const isOperatingDay = activeOperatingDays.includes(weekdayLong);
  const isOpenNow = !isBlackoutToday && isOperatingDay && hourNum >= 10 && hourNum < 17;

  return {
    hours: hour12Str,
    minutes: minuteStr,
    period,
    timeString: `${hour12Str}:${minuteStr} ${period}`,
    dayLabel: dayFormatter.format(now).toUpperCase(),
    isOpenNow,
    isBlackoutToday,
    statusLabel: isBlackoutToday
      ? 'Closed Today · Blackout Date'
      : isOpenNow
        ? 'Dispatch Open · 10:00 AM–5:00 PM PT'
        : `Next Dispatch · ${formatOperatingDaysSummary(activeOperatingDays)} 10:00 AM–5:00 PM`,
  };
}
