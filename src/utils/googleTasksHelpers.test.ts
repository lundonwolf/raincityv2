import test from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRecord } from '../data/scooterData';
import {
  buildTaskDraftFromBooking,
  filterAndSortGoogleTasks,
  formatDateKeyToTasksDue,
  formatTasksDueDisplay,
  GOOGLE_TASKS_SCOPES,
  isTasksAuthErrorStatus,
  parseTasksDueToDateKey,
  type GoogleTaskItem,
} from './googleTasksHelpers';

test('GOOGLE_TASKS_SCOPES includes both requested tasks scopes', () => {
  assert.deepEqual([...GOOGLE_TASKS_SCOPES], [
    'https://www.googleapis.com/auth/tasks',
    'https://www.googleapis.com/auth/tasks.readonly',
  ]);
});

test('formatDateKeyToTasksDue and parseTasksDueToDateKey round-trip valid dates cleanly', () => {
  assert.equal(formatDateKeyToTasksDue('2026-12-05'), '2026-12-05T00:00:00.000Z');
  assert.equal(formatDateKeyToTasksDue(''), undefined);
  assert.equal(formatDateKeyToTasksDue('not-a-date'), undefined);

  assert.equal(parseTasksDueToDateKey('2026-12-05T00:00:00.000Z'), '2026-12-05');
  assert.equal(parseTasksDueToDateKey('invalid'), '');
  assert.ok(formatTasksDueDisplay('2026-12-05T00:00:00.000Z').includes('Dec'));
});

test('buildTaskDraftFromBooking formats reference, rider, scooter, due date, and notes', () => {
  const booking: BookingRecord = {
    id: 'bk-100',
    referenceId: 'RCS-9042',
    riderName: 'Maya Lin',
    contactEmail: 'maya@example.com',
    contactPhone: '206-555-0192',
    scooterModel: 'Segway Ninebot Max G2',
    address: '410 Terry Ave N, Seattle, WA',
    preferredDay: 'Saturday',
    bookingDate: '2026-12-05',
    preferredWindow: '10:00 AM – 12:00 PM',
    serviceIds: ['tire-tube-labor'],
    serviceTitles: ['Tire, Tube & Solid Tire Labor'],
    estimatedLaborLabel: '$45/hr',
    estimatedMinutes: 45,
    notes: 'Rear flat tire',
    adminNotes: 'Bring 10x2.5 tubeless valve',
    status: 'confirmed',
    createdAtIso: '2026-11-29T10:00:00.000Z',
    updatedAtIso: '2026-11-29T10:00:00.000Z',
  };

  const draft = buildTaskDraftFromBooking(booking);
  assert.equal(draft.title, '[RCS-9042] Maya Lin — Segway Ninebot Max G2');
  assert.equal(draft.dueDateKey, '2026-12-05');
  assert.ok(draft.notes.includes('410 Terry Ave N, Seattle, WA'));
  assert.ok(draft.notes.includes('Rear flat tire'));
  assert.ok(draft.notes.includes('Bring 10x2.5 tubeless valve'));
});

test('filterAndSortGoogleTasks filters status/search and orders open tasks by due date', () => {
  const tasks: GoogleTaskItem[] = [
    { id: '1', title: 'Order brake pads', status: 'needsAction', due: '2026-12-10T00:00:00.000Z' },
    { id: '2', title: 'Fix Apollo rear flat', status: 'needsAction', due: '2026-12-02T00:00:00.000Z' },
    { id: '3', title: 'Completed tune-up', status: 'completed', completed: '2026-11-28T18:00:00.000Z' },
    { id: '4', title: 'Deleted task', status: 'needsAction', deleted: true },
  ];

  const open = filterAndSortGoogleTasks(tasks, 'open', '');
  assert.deepEqual(
    open.map((t) => t.id),
    ['2', '1'],
  );

  const completed = filterAndSortGoogleTasks(tasks, 'completed', '');
  assert.deepEqual(
    completed.map((t) => t.id),
    ['3'],
  );

  const searched = filterAndSortGoogleTasks(tasks, 'all', 'apollo');
  assert.deepEqual(
    searched.map((t) => t.id),
    ['2'],
  );

  assert.equal(isTasksAuthErrorStatus(401), true);
  assert.equal(isTasksAuthErrorStatus(403), true);
  assert.equal(isTasksAuthErrorStatus(404), false);
});
