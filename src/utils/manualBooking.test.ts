import test from 'node:test';
import assert from 'node:assert/strict';
import { SCOOTER_SERVICES } from '../data/scooterData';
import { buildBookingSlotId } from './bookingSlots';
import {
  buildManualBookingPayload,
  createInitialManualBookingDraft,
  generateUniqueManualReferenceId,
  validateManualBookingDraft,
} from './manualBooking';

test('createInitialManualBookingDraft chooses first open time slot and derives weekday', () => {
  const slots = ['10:00 AM – 12:00 PM', '12:00 PM – 2:30 PM', '2:30 PM – 5:00 PM'];
  const occupied = new Map<string, string>([
    [buildBookingSlotId('2026-12-29', slots[0]), 'RCS-1229-0001'],
  ]);

  const draft = createInitialManualBookingDraft({
    configuredSlots: slots,
    occupiedSlots: occupied,
    defaultDate: '2026-12-29',
    todayKey: '2026-12-29',
  });

  assert.equal(draft.bookingDate, '2026-12-29');
  assert.equal(draft.preferredDay, 'Tuesday');
  assert.equal(draft.preferredWindow, slots[1]);
  assert.equal(draft.status, 'confirmed');
});

test('generateUniqueManualReferenceId avoids collisions and matches schema pattern', () => {
  const fixedDate = new Date('2026-12-29T18:00:00.000Z');
  const first = generateUniqueManualReferenceId([], fixedDate);
  assert.match(first, /^[A-Z0-9-]{6,32}$/);

  const second = generateUniqueManualReferenceId([first], fixedDate);
  assert.notEqual(second, first);
  assert.match(second, /^[A-Z0-9-]{6,32}$/);
});

test('validateManualBookingDraft catches missing fields and slot conflicts for active bookings', () => {
  const occupied = new Map<string, string>([
    [buildBookingSlotId('2026-12-29', '10:00 AM – 12:00 PM'), 'RCS-EXISTING'],
  ]);

  const emptyDraft = createInitialManualBookingDraft({ defaultDate: '2026-12-29' });
  const emptyErrors = validateManualBookingDraft(emptyDraft, occupied);
  assert.ok(emptyErrors.riderName);
  assert.ok(emptyErrors.contactEmail);
  assert.ok(emptyErrors.contactPhone);
  assert.ok(emptyErrors.scooterModel);
  assert.ok(emptyErrors.address);
  assert.ok(emptyErrors.services);

  const conflictDraft = {
    ...emptyDraft,
    riderName: 'Jordan Lee',
    contactEmail: 'jordan@example.com',
    contactPhone: '206-555-0199',
    scooterModel: 'Ninebot Max G30',
    address: '123 Pike St, Seattle, WA',
    preferredWindow: '10:00 AM – 12:00 PM',
    status: 'confirmed' as const,
    customServiceTitle: 'Rear brake tune',
  };
  const conflictErrors = validateManualBookingDraft(conflictDraft, occupied);
  assert.ok(conflictErrors.preferredWindow);

  // Completed/cancelled records do not hold a slot lock and are allowed on an occupied slot
  const archivedErrors = validateManualBookingDraft(
    { ...conflictDraft, status: 'completed' },
    occupied,
  );
  assert.equal(archivedErrors.preferredWindow, undefined);
});

test('buildManualBookingPayload handles catalog services, custom service, and schema limits', () => {
  const sampleService = SCOOTER_SERVICES[0];
  const draft = {
    ...createInitialManualBookingDraft({ defaultDate: '2026-12-30' }),
    riderName: '  Alex Rivera  ',
    contactEmail: '  Alex@Example.com ',
    contactPhone: '425-555-0142',
    scooterModel: 'NIU KQi3 Pro',
    address: '400 Pine St, Seattle, WA',
    serviceIds: [sampleService.id],
    customServiceTitle: 'Install phone mount',
    estimatedLaborLabel: '',
    estimatedMinutes: 0,
    notes: 'Called in for afternoon drop-by',
    adminNotes: 'Bring spare tube',
  };

  const payload = buildManualBookingPayload(
    draft,
    SCOOTER_SERVICES,
    [],
    new Date('2026-12-29T18:00:00.000Z'),
  );

  assert.equal(payload.riderName, 'Alex Rivera');
  assert.equal(payload.contactEmail, 'alex@example.com');
  assert.equal(payload.preferredDay, 'Wednesday');
  assert.equal(payload.bookingDate, '2026-12-30');
  assert.ok(payload.serviceIds.includes(sampleService.id));
  assert.ok(payload.serviceIds.includes('custom-repair'));
  assert.ok(payload.serviceTitles.includes('Install phone mount'));
  assert.ok(payload.estimatedMinutes > 0);
  assert.ok(!('zoneId' in payload));
  assert.ok(!('zoneName' in payload));
});
