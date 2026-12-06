import test from 'node:test';
import assert from 'node:assert/strict';
import { SCOOTER_SERVICES, type BookingRecord, type CustomerProfileRecord } from '../data/scooterData';
import {
  calculateRepairEstimate,
  deriveCustomersFromBookings,
  filterServicesByCategory,
  formatDuration,
  formatServicePrice,
  getSeattleScheduleStatus,
  reconcileSelectedServiceIds,
  validateBookingForm,
} from './repairCalculator';

test('filterServicesByCategory filters active services accurately', () => {
  const all = filterServicesByCategory(SCOOTER_SERVICES, 'all');
  assert.equal(all.length, 9);

  const packages = filterServicesByCategory(SCOOTER_SERVICES, 'packages');
  assert.equal(packages.length, 4);
  assert.ok(packages.every((item) => item.category === 'packages'));

  const mobility = filterServicesByCategory(SCOOTER_SERVICES, 'mobility');
  assert.equal(mobility.length, 1);
  assert.equal(mobility[0].id, 'mobility-scooter-labor');
});

test('calculateRepairEstimate reflects official $0 dispatch fee and fixed packages', () => {
  const silver = calculateRepairEstimate(['silver-tune-up']);
  assert.equal(silver.dispatchFee, 0);
  assert.equal(silver.estimatedLaborTotal, 65);
  assert.equal(silver.estimatedLaborLabel, '$65');
  assert.equal(silver.diagnosticCredit, 0);
  assert.equal(silver.recommendedMode, 'mobile');

  const gold = calculateRepairEstimate(['gold-commuter']);
  assert.equal(gold.estimatedLaborTotal, 110);
  assert.equal(gold.estimatedLaborLabel, '$110');
});

test('calculateRepairEstimate credits $45 electrical diagnosis when paired with repair labor', () => {
  const combined = calculateRepairEstimate([
    'electrical-diagnosis',
    'electronics-hardware-labor',
  ]);
  assert.equal(combined.diagnosticCredit, 45);
  assert.equal(combined.dispatchFee, 0);
  assert.equal(combined.estimatedLaborTotal, 45);
  assert.equal(combined.estimatedLaborLabel, 'from $45');
  assert.equal(combined.recommendedMode, 'pickup');
});

test('formatServicePrice formats fixed, from, and hourly rates cleanly', () => {
  assert.equal(formatServicePrice({ pricingType: 'fixed', price: 30 }), '$30');
  assert.equal(formatServicePrice({ pricingType: 'from', price: 175 }), 'from $175');
  assert.equal(formatServicePrice({ pricingType: 'hourly', price: 45 }), '$45/hr');
});

test('deriveCustomersFromBookings merges saved CRM profiles with booking history', () => {
  const bookings: BookingRecord[] = [
    {
      id: 'RCS-1126-1001',
      referenceId: 'RCS-1126-1001',
      riderName: 'Hannah Lindholm',
      contactEmail: 'hannah@example.com',
      contactPhone: '(206) 555-0199',
      scooterModel: 'Segway Ninebot Max G2',
      address: '912 E Pike St, Seattle, WA',
      preferredDay: 'Saturday',
      preferredWindow: '10:00 AM – 12:00 PM',
      serviceIds: ['silver-tune-up'],
      serviceTitles: ['Silver Essential Tune-Up'],
      estimatedLaborLabel: '$65',
      estimatedMinutes: 45,
      notes: '',
      adminNotes: '',
      status: 'confirmed',
      createdAtIso: '2026-11-26T10:00:00Z',
      updatedAtIso: '2026-11-26T10:00:00Z',
    },
    {
      id: 'RCS-1126-1002',
      referenceId: 'RCS-1126-1002',
      riderName: 'Hannah Lindholm',
      contactEmail: 'HANNAH@example.com',
      contactPhone: '(206) 555-0199',
      scooterModel: 'Segway Ninebot Max G2',
      address: '912 E Pike St, Seattle, WA',
      preferredDay: 'Sunday',
      preferredWindow: '12:00 PM – 2:30 PM',
      serviceIds: ['tire-tube-labor'],
      serviceTitles: ['Tire, Tube & Solid Tire Labor'],
      estimatedLaborLabel: '$45/hr est.',
      estimatedMinutes: 45,
      notes: '',
      adminNotes: '',
      status: 'pending',
      createdAtIso: '2026-11-26T11:00:00Z',
      updatedAtIso: '2026-11-26T11:00:00Z',
    },
  ];
  const saved: CustomerProfileRecord[] = [
    {
      id: 'cust-hannah',
      name: 'Hannah Lindholm',
      email: 'hannah@example.com',
      phone: '(206) 555-0199',
      address: '912 E Pike St, Seattle, WA',
      scooterModel: 'Segway Ninebot Max G2',
      serialNumber: 'N4GSD2340K0112',
      mechanicNotes: 'Prefers 50 PSI rear tire pressure.',
      updatedAtIso: '2026-11-26T12:00:00Z',
    },
  ];

  const derived = deriveCustomersFromBookings(bookings, saved);
  assert.equal(derived.length, 1);
  assert.equal(derived[0].bookingCount, 2);
  assert.equal(derived[0].serialNumber, 'N4GSD2340K0112');
  assert.equal(derived[0].hasSavedProfile, true);
});

test('validateBookingForm catches invalid input and accepts valid booking', () => {
  const bad = validateBookingForm({
    selectedServiceIds: [],
    scooterModel: '',
    riderName: '',
    contactEmail: 'bad',
    contactPhone: '123',
    address: '1st',
    preferredDay: '',
    preferredWindow: '',
    notes: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.selectedServiceIds);
  assert.ok(bad.errors.contactEmail);

  const ok = validateBookingForm({
    selectedServiceIds: ['gold-commuter'],
    scooterModel: 'NIU KQi3 Pro',
    riderName: 'Devon Alvarez',
    contactEmail: 'devon@example.com',
    contactPhone: '(425) 555-0122',
    address: '1420 E Pine St, Seattle, WA',
    preferredDay: 'Friday',
    preferredWindow: '12:00 PM – 2:30 PM',
    notes: '',
  });
  assert.equal(ok.valid, true);
  assert.equal(formatDuration(75), '1 hr 15 min');

  const status = getSeattleScheduleStatus(new Date('2026-11-28T19:30:00Z'));
  assert.equal(status.isOpenNow, true);
  assert.equal(status.timeString, '11:30 AM');
});

test('getSeattleScheduleStatus formats 12-hour time with AM and PM across midnight, noon, and evening', () => {
  // PST is UTC-8 in late November
  const midnight = getSeattleScheduleStatus(new Date('2026-11-28T08:05:00Z'));
  assert.equal(midnight.hours, '12');
  assert.equal(midnight.minutes, '05');
  assert.equal(midnight.period, 'AM');
  assert.equal(midnight.timeString, '12:05 AM');
  assert.equal(midnight.isOpenNow, false);
  assert.match(midnight.statusLabel, /10:00 AM–5:00 PM/);

  const morning = getSeattleScheduleStatus(new Date('2026-11-28T17:45:00Z'));
  assert.equal(morning.hours, '9');
  assert.equal(morning.minutes, '45');
  assert.equal(morning.period, 'AM');
  assert.equal(morning.timeString, '9:45 AM');
  assert.equal(morning.isOpenNow, false);

  const noon = getSeattleScheduleStatus(new Date('2026-11-28T20:15:00Z'));
  assert.equal(noon.hours, '12');
  assert.equal(noon.minutes, '15');
  assert.equal(noon.period, 'PM');
  assert.equal(noon.timeString, '12:15 PM');
  assert.equal(noon.isOpenNow, true);

  const lateEvening = getSeattleScheduleStatus(new Date('2026-11-27T07:32:00Z'));
  assert.equal(lateEvening.hours, '11');
  assert.equal(lateEvening.minutes, '32');
  assert.equal(lateEvening.period, 'PM');
  assert.equal(lateEvening.timeString, '11:32 PM');
  assert.equal(lateEvening.isOpenNow, false);
});

test('validateBookingForm and getSeattleScheduleStatus respect custom operatingDays, slots, and blackoutDates', () => {
  const customAvailability = {
    operatingDays: ['Tuesday', 'Saturday'],
    bookingTimeSlots: ['9:00 AM – 11:00 AM', '5:00 PM – 7:00 PM'],
    blackoutDates: ['2026-11-28'],
    blackoutNotice: 'Shop closed for Thanksgiving weekend.',
  };

  // Saturday 2026-11-28 is blacked out
  const blocked = validateBookingForm(
    {
      selectedServiceIds: ['silver-tune-up'],
      scooterModel: 'Apollo City',
      riderName: 'Jordan Lee',
      contactEmail: 'jordan@example.com',
      contactPhone: '(206) 555-0192',
      address: '500 Pike St, Seattle, WA',
      bookingDate: '2026-11-28',
      preferredDay: 'Saturday',
      preferredWindow: '5:00 PM – 7:00 PM',
      notes: '',
    },
    customAvailability,
  );
  assert.equal(blocked.valid, false);
  assert.equal(blocked.errors.bookingDate, 'Shop closed for Thanksgiving weekend.');

  // Tuesday 2026-12-01 with custom slot is accepted
  const openTuesday = validateBookingForm(
    {
      selectedServiceIds: ['silver-tune-up'],
      scooterModel: 'Apollo City',
      riderName: 'Jordan Lee',
      contactEmail: 'jordan@example.com',
      contactPhone: '(206) 555-0192',
      address: '500 Pike St, Seattle, WA',
      bookingDate: '2026-12-01',
      preferredDay: 'Tuesday',
      preferredWindow: '5:00 PM – 7:00 PM',
      notes: '',
    },
    customAvailability,
  );
  assert.equal(openTuesday.valid, true);

  // Schedule status shows closed on blackout Saturday at noon PT
  const blackoutStatus = getSeattleScheduleStatus(
    new Date('2026-11-28T20:15:00Z'),
    customAvailability,
  );
  assert.equal(blackoutStatus.isBlackoutToday, true);
  assert.equal(blackoutStatus.isOpenNow, false);
  assert.match(blackoutStatus.statusLabel, /Blackout/i);
});

test('reconcileSelectedServiceIds and calculateRepairEstimate exclude deleted and inactive services', () => {
  const customCatalog = SCOOTER_SERVICES.map((svc) =>
    svc.id === 'silver-tune-up' ? { ...svc, active: false } : svc,
  );

  const reconciled = reconcileSelectedServiceIds(
    ['silver-tune-up', 'gold-commuter', 'deleted-service', 'gold-commuter'],
    customCatalog,
  );
  assert.deepEqual(reconciled, ['gold-commuter']);

  const est = calculateRepairEstimate(['silver-tune-up', 'gold-commuter'], customCatalog);
  assert.equal(est.selectedServices.length, 1);
  assert.equal(est.selectedServices[0].id, 'gold-commuter');
  assert.equal(est.estimatedLaborTotal, 110);
});

test('validateBookingForm rejects past dates when todayDateKey is provided', () => {
  const past = validateBookingForm(
    {
      selectedServiceIds: ['gold-commuter'],
      scooterModel: 'Segway Max G2',
      riderName: 'Alex Rider',
      contactEmail: 'alex@example.com',
      contactPhone: '(206) 555-0144',
      address: '100 Main St, Seattle, WA',
      bookingDate: '2026-11-30',
      preferredDay: 'Monday',
      preferredWindow: '10:00 AM – 12:00 PM',
      notes: '',
    },
    { todayDateKey: '2026-12-02' },
  );
  assert.equal(past.valid, false);
  assert.match(past.errors.bookingDate ?? '', /upcoming|today/i);
});

test('validateBookingForm enforces 3-day advance notice window and allows dates on or after earliest date', () => {
  const base = {
    selectedServiceIds: ['gold-commuter'],
    scooterModel: 'Segway Max G2',
    riderName: 'Alex Rider',
    contactEmail: 'alex@example.com',
    contactPhone: '(206) 555-0144',
    address: '100 Main St, Seattle, WA',
    preferredWindow: '10:00 AM – 12:00 PM',
    notes: '',
  };

  // Today is Fri Dec 4, 2026 with 3-day lead time -> Dec 4, 5, 6 blocked; Mon Dec 7 allowed
  const availability = {
    todayDateKey: '2026-12-04',
    bookingLeadDays: 3,
  };

  const sameDay = validateBookingForm(
    { ...base, bookingDate: '2026-12-04', preferredDay: 'Friday' },
    availability,
  );
  assert.equal(sameDay.valid, false);
  assert.match(sameDay.errors.bookingDate ?? '', /3 days advance notice/i);

  const twoDaysOut = validateBookingForm(
    { ...base, bookingDate: '2026-12-06', preferredDay: 'Sunday' },
    availability,
  );
  assert.equal(twoDaysOut.valid, false);
  assert.match(twoDaysOut.errors.bookingDate ?? '', /Mon, Dec 7, 2026/);

  const threeDaysOut = validateBookingForm(
    { ...base, bookingDate: '2026-12-07', preferredDay: 'Monday' },
    availability,
  );
  assert.equal(threeDaysOut.valid, true);
});




