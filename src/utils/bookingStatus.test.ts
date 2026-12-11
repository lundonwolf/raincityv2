import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  CLOSED_BOOKING_STATUSES,
  WORKFLOW_STATUS_STEPS,
  canTransitionBookingStatus,
  getBookingTransitionTargets,
  getNextWorkflowStatus,
  getWorkflowStepIndex,
  isActiveBookingStatus,
  isBookingCardExpanded,
  isClosedBookingStatus,
  isValidBookingStatus,
  normalizeBookingStatusValue,
  partitionBookingsForAdminList,
  toggleExpandAllBookings,
  toggleExpandedBookingId,
} from './bookingStatus';

test('workflow steps define pending -> contacted -> confirmed -> ongoing -> completed in order', () => {
  assert.deepEqual(WORKFLOW_STATUS_STEPS, [
    'pending',
    'contacted',
    'confirmed',
    'ongoing',
    'completed',
  ]);
  assert.deepEqual(ALL_BOOKING_STATUSES, [
    'pending',
    'contacted',
    'confirmed',
    'ongoing',
    'needs_reschedule',
    'completed',
    'cancelled',
  ]);
  assert.deepEqual(CLOSED_BOOKING_STATUSES, ['completed', 'cancelled']);
  assert.equal(BOOKING_STATUS_LABELS.pending, 'Pending');
  assert.equal(BOOKING_STATUS_LABELS.contacted, 'Contacted');
  assert.equal(BOOKING_STATUS_LABELS.needs_reschedule, 'Needs Reschedule');
  assert.equal(BOOKING_STATUS_LABELS.ongoing, 'Ongoing');
});

test('normalizeBookingStatusValue maps canonical, new, and legacy statuses accurately', () => {
  assert.equal(normalizeBookingStatusValue('pending'), 'pending');
  assert.equal(normalizeBookingStatusValue('new'), 'pending');
  assert.equal(normalizeBookingStatusValue('contacted'), 'contacted');
  assert.equal(normalizeBookingStatusValue('reached_out'), 'contacted');
  assert.equal(normalizeBookingStatusValue('confirmed'), 'confirmed');
  assert.equal(normalizeBookingStatusValue('ongoing'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('in_progress'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('in-progress'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('awaiting parts'), 'ongoing');
  assert.equal(normalizeBookingStatusValue('needs_reschedule'), 'needs_reschedule');
  assert.equal(normalizeBookingStatusValue('needs reschedule'), 'needs_reschedule');
  assert.equal(normalizeBookingStatusValue('missed'), 'needs_reschedule');
  assert.equal(normalizeBookingStatusValue('completed'), 'completed');
  assert.equal(normalizeBookingStatusValue('cancelled'), 'cancelled');
  assert.equal(normalizeBookingStatusValue('canceled'), 'cancelled');
  assert.equal(normalizeBookingStatusValue(undefined), 'pending');
  assert.equal(normalizeBookingStatusValue('unknown_state'), 'pending');
});

test('status transitions allow moving freely across workflow and reschedule statuses', () => {
  assert.equal(canTransitionBookingStatus('pending', 'contacted'), true);
  assert.equal(canTransitionBookingStatus('contacted', 'confirmed'), true);
  assert.equal(canTransitionBookingStatus('confirmed', 'ongoing'), true);
  assert.equal(canTransitionBookingStatus('ongoing', 'completed'), true);
  assert.equal(canTransitionBookingStatus('confirmed', 'needs_reschedule'), true);
  assert.equal(canTransitionBookingStatus('needs_reschedule', 'confirmed'), true);
  assert.equal(canTransitionBookingStatus('completed', 'ongoing'), true);
  assert.equal(canTransitionBookingStatus('confirmed', 'confirmed'), false);

  assert.equal(getNextWorkflowStatus('pending'), 'contacted');
  assert.equal(getNextWorkflowStatus('contacted'), 'confirmed');
  assert.equal(getNextWorkflowStatus('confirmed'), 'ongoing');
  assert.equal(getNextWorkflowStatus('ongoing'), 'completed');
  assert.equal(getNextWorkflowStatus('completed'), null);
  assert.equal(getNextWorkflowStatus('needs_reschedule'), null);
  assert.equal(getNextWorkflowStatus('cancelled'), null);

  assert.deepEqual(getBookingTransitionTargets('confirmed'), [
    'pending',
    'contacted',
    'ongoing',
    'completed',
  ]);
  assert.deepEqual(getBookingTransitionTargets('cancelled'), [
    'pending',
    'contacted',
    'confirmed',
    'ongoing',
    'completed',
  ]);
});

test('active, closed, and workflow step index helpers handle all statuses', () => {
  assert.equal(isActiveBookingStatus('pending'), true);
  assert.equal(isActiveBookingStatus('contacted'), true);
  assert.equal(isActiveBookingStatus('confirmed'), true);
  assert.equal(isActiveBookingStatus('ongoing'), true);
  assert.equal(isActiveBookingStatus('needs_reschedule'), false);
  assert.equal(isActiveBookingStatus('completed'), false);
  assert.equal(isActiveBookingStatus('cancelled'), false);

  assert.equal(isClosedBookingStatus('completed'), true);
  assert.equal(isClosedBookingStatus('cancelled'), true);
  assert.equal(isClosedBookingStatus('pending'), false);
  assert.equal(isClosedBookingStatus('contacted'), false);
  assert.equal(isClosedBookingStatus('needs_reschedule'), false);

  assert.equal(getWorkflowStepIndex('pending'), 0);
  assert.equal(getWorkflowStepIndex('contacted'), 1);
  assert.equal(getWorkflowStepIndex('confirmed'), 2);
  assert.equal(getWorkflowStepIndex('ongoing'), 3);
  assert.equal(getWorkflowStepIndex('completed'), 4);
  assert.equal(getWorkflowStepIndex('needs_reschedule'), -1);
  assert.equal(getWorkflowStepIndex('cancelled'), -1);

  assert.equal(isValidBookingStatus('contacted'), true);
  assert.equal(isValidBookingStatus('needs_reschedule'), true);
  assert.equal(isValidBookingStatus('ongoing'), true);
  assert.equal(isValidBookingStatus('new'), false);
});

test('partitionBookingsForAdminList separates completed/cancelled into collapsible archive cleanly', () => {
  const sample = [
    { id: '1', status: 'pending' as const },
    { id: '2', status: 'contacted' as const },
    { id: '3', status: 'needs_reschedule' as const },
    { id: '4', status: 'completed' as const },
    { id: '5', status: 'cancelled' as const },
    { id: '6', status: 'completed' as const },
  ];

  const defaultView = partitionBookingsForAdminList(sample, 'all', '');
  assert.deepEqual(
    defaultView.activeBookings.map((b) => b.id),
    ['1', '2', '3'],
  );
  assert.deepEqual(
    defaultView.closedBookings.map((b) => b.id),
    ['4', '5', '6'],
  );
  assert.equal(defaultView.completedCount, 2);
  assert.equal(defaultView.cancelledCount, 1);
  assert.equal(defaultView.shouldAutoExpandArchive, false);

  const completedFilter = partitionBookingsForAdminList(
    sample.filter((b) => b.status === 'completed'),
    'completed',
    '',
  );
  assert.equal(completedFilter.activeBookings.length, 0);
  assert.equal(completedFilter.closedBookings.length, 2);
  assert.equal(completedFilter.shouldAutoExpandArchive, true);

  const mixedSearchView = partitionBookingsForAdminList(sample, 'all', 'jordan');
  assert.equal(mixedSearchView.shouldAutoExpandArchive, false);

  const closedOnlySearchView = partitionBookingsForAdminList(
    sample.filter((b) => b.status === 'cancelled'),
    'all',
    'jordan',
  );
  assert.equal(closedOnlySearchView.shouldAutoExpandArchive, true);
});

test('individual booking collapse and expand-all helpers manage card disclosure cleanly', () => {
  let expanded: string[] = [];
  expanded = toggleExpandedBookingId(expanded, 'b-1');
  assert.deepEqual(expanded, ['b-1']);
  assert.equal(isBookingCardExpanded('b-1', expanded), true);
  assert.equal(isBookingCardExpanded('b-2', expanded), false);

  // Force-expanded bookings (e.g., open editor/messages) stay expanded even if collapsed in state
  assert.equal(isBookingCardExpanded('b-2', expanded, ['b-2']), true);

  expanded = toggleExpandedBookingId(expanded, 'b-1');
  assert.deepEqual(expanded, []);

  // Expand all visible, then collapse all visible
  const allExpanded = toggleExpandAllBookings([], ['b-1', 'b-2', 'b-3']);
  assert.deepEqual(allExpanded, ['b-1', 'b-2', 'b-3']);
  const allCollapsed = toggleExpandAllBookings(allExpanded, ['b-1', 'b-2', 'b-3']);
  assert.deepEqual(allCollapsed, []);
});
