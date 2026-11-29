import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  WORKFLOW_STATUS_STEPS,
  canTransitionBookingStatus,
  getBookingTransitionTargets,
  getNextWorkflowStatus,
  getWorkflowStepIndex,
  isActiveBookingStatus,
  isValidBookingStatus,
  normalizeBookingStatusValue,
} from './bookingStatus';

test('workflow steps define pending -> confirmed -> ongoing -> completed in order', () => {
  assert.deepEqual(WORKFLOW_STATUS_STEPS, ['pending', 'confirmed', 'ongoing', 'completed']);
  assert.deepEqual(ALL_BOOKING_STATUSES, [
    'pending',
    'confirmed',
    'ongoing',
    'completed',
    'cancelled',
  ]);
  assert.equal(BOOKING_STATUS_LABELS.pending, 'Pending');
  assert.equal(BOOKING_STATUS_LABELS.ongoing, 'Ongoing');
});

test('normalizeBookingStatusValue maps canonical and legacy statuses accurately', () => {
  assert.equal(normalizeBookingStatusValue('pending'), 'pending');
  assert.equal(normalizeBookingStatusValue('new'), 'pending');
  assert.equal(normalizeBookingStatusValue('confirmed'), 'confirmed');
  assert.equal(normalizeBookingStatusValue('ongoing'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('in_progress'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('in-progress'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('awaiting parts'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('completed'), 'completed');
  assert.equal(normalizeBookingStatusValue('cancelled'), 'cancelled');
  assert.equal(normalizeBookingStatusValue('canceled'), 'cancelled');
  assert.equal(normalizeBookingStatusValue(undefined), 'pending');
  assert.equal(normalizeBookingStatusValue('unknown_state'), 'pending');
});

test('status transitions allow moving freely between pending, confirmed, ongoing, and completed', () => {
  assert.equal(canTransitionBookingStatus('pending', 'confirmed'), true);
  assert.equal(canTransitionBookingStatus('confirmed', 'ongoing'), true);
  assert.equal(canTransitionBookingStatus('ongoing', 'completed'), true);
  assert.equal(canTransitionBookingStatus('completed', 'ongoing'), true);
  assert.equal(canTransitionBookingStatus('ongoing', 'pending'), true);
  assert.equal(canTransitionBookingStatus('confirmed', 'confirmed'), false);

  assert.equal(getNextWorkflowStatus('pending'), 'confirmed');
  assert.equal(getNextWorkflowStatus('confirmed'), 'ongoing');
  assert.equal(getNextWorkflowStatus('ongoing'), 'completed');
  assert.equal(getNextWorkflowStatus('completed'), null);
  assert.equal(getNextWorkflowStatus('cancelled'), null);

  assert.deepEqual(getBookingTransitionTargets('confirmed'), ['pending', 'ongoing', 'completed']);
  assert.deepEqual(getBookingTransitionTargets('cancelled'), [
    'pending',
    'confirmed',
    'ongoing',
    'completed',
  ]);
});

test('active booking and workflow step index helpers handle all statuses', () => {
  assert.equal(isActiveBookingStatus('pending'), true);
  assert.equal(isActiveBookingStatus('confirmed'), true);
  assert.equal(isActiveBookingStatus('ongoing'), true);
  assert.equal(isActiveBookingStatus('completed'), false);
  assert.equal(isActiveBookingStatus('cancelled'), false);

  assert.equal(getWorkflowStepIndex('pending'), 0);
  assert.equal(getWorkflowStepIndex('confirmed'), 1);
  assert.equal(getWorkflowStepIndex('ongoing'), 2);
  assert.equal(getWorkflowStepIndex('completed'), 3);
  assert.equal(getWorkflowStepIndex('cancelled'), -1);

  assert.equal(isValidBookingStatus('ongoing'), true);
  assert.equal(isValidBookingStatus('pending'), true);
  assert.equal(isValidBookingStatus('new'), false);
});
