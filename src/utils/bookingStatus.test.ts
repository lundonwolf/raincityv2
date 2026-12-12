import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_BOOKING_BLOCK_KEYS,
  ALL_BOOKING_STATUSES,
  ARCHIVE_BOOKING_BLOCK_KEYS,
  BOOKING_STATUS_LABELS,
  CLOSED_BOOKING_STATUSES,
  WORKFLOW_STATUS_STEPS,
  canTransitionBookingStatus,
  getBookingBlockKeyForStatus,
  getBookingSubTabForStatus,
  getBookingTransitionTargets,
  getNextWorkflowStatus,
  getStatusFiltersForSubTab,
  getWorkflowStepIndex,
  groupBookingsIntoDispatchBlocks,
  isActiveBookingStatus,
  isBookingBlockExpanded,
  isBookingCardExpanded,
  isClosedBookingStatus,
  isValidBookingStatus,
  normalizeBookingStatusValue,
  partitionBookingsForAdminList,
  reconcileStatusFilterForSubTab,
  toggleCollapseAllBlocks,
  toggleCollapsedBlockKey,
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

test('groupBookingsIntoDispatchBlocks groups bookings into upcoming, ongoing, needs_reschedule, completed, and cancelled blocks with schedule sorting', () => {
  const sample = [
    { id: 'u-late', status: 'confirmed' as const, bookingDate: '2026-12-20', createdAtIso: '2026-12-01T10:00:00Z' },
    { id: 'u-unscheduled', status: 'pending' as const, bookingDate: '', createdAtIso: '2026-12-10T10:00:00Z' },
    { id: 'u-soon', status: 'contacted' as const, bookingDate: '2026-12-12', createdAtIso: '2026-12-02T10:00:00Z' },
    { id: 'o-2', status: 'ongoing' as const, bookingDate: '2026-12-15', createdAtIso: '2026-12-05T10:00:00Z' },
    { id: 'o-1', status: 'ongoing' as const, bookingDate: '2026-12-11', createdAtIso: '2026-12-04T10:00:00Z' },
    { id: 'r-old', status: 'needs_reschedule' as const, bookingDate: '2026-12-01', createdAtIso: '2026-11-28T10:00:00Z' },
    { id: 'r-new', status: 'needs_reschedule' as const, bookingDate: '2026-12-09', createdAtIso: '2026-12-06T10:00:00Z' },
    { id: 'c-old', status: 'completed' as const, bookingDate: '2026-11-15', createdAtIso: '2026-11-10T10:00:00Z' },
    { id: 'c-new', status: 'completed' as const, bookingDate: '2026-12-08', createdAtIso: '2026-12-01T10:00:00Z' },
    { id: 'x-1', status: 'cancelled' as const, bookingDate: '2026-12-07', createdAtIso: '2026-12-02T10:00:00Z' },
  ];

  const grouped = groupBookingsIntoDispatchBlocks(sample);

  assert.deepEqual(
    grouped.upcoming.map((b) => b.id),
    ['u-soon', 'u-late', 'u-unscheduled'],
  );
  assert.deepEqual(
    grouped.ongoing.map((b) => b.id),
    ['o-1', 'o-2'],
  );
  assert.deepEqual(
    grouped.needsReschedule.map((b) => b.id),
    ['r-new', 'r-old'],
  );
  assert.deepEqual(
    grouped.completed.map((b) => b.id),
    ['c-new', 'c-old'],
  );
  assert.deepEqual(
    grouped.cancelled.map((b) => b.id),
    ['x-1'],
  );
  assert.equal(grouped.activeTotal, 7);
  assert.equal(grouped.archiveTotal, 3);
  assert.deepEqual(grouped.upcomingBreakdown, {
    pending: 1,
    contacted: 1,
    confirmed: 1,
  });
});

test('sub-tab routing, filter reconciliation, and collapsible block toggles work across active and archive tabs', () => {
  assert.equal(getBookingSubTabForStatus('pending'), 'active');
  assert.equal(getBookingSubTabForStatus('contacted'), 'active');
  assert.equal(getBookingSubTabForStatus('confirmed'), 'active');
  assert.equal(getBookingSubTabForStatus('ongoing'), 'active');
  assert.equal(getBookingSubTabForStatus('needs_reschedule'), 'active');
  assert.equal(getBookingSubTabForStatus('completed'), 'archive');
  assert.equal(getBookingSubTabForStatus('cancelled'), 'archive');

  assert.equal(getBookingBlockKeyForStatus('pending'), 'upcoming');
  assert.equal(getBookingBlockKeyForStatus('contacted'), 'upcoming');
  assert.equal(getBookingBlockKeyForStatus('confirmed'), 'upcoming');
  assert.equal(getBookingBlockKeyForStatus('ongoing'), 'ongoing');
  assert.equal(getBookingBlockKeyForStatus('needs_reschedule'), 'needs_reschedule');
  assert.equal(getBookingBlockKeyForStatus('completed'), 'completed');
  assert.equal(getBookingBlockKeyForStatus('cancelled'), 'cancelled');

  assert.deepEqual(getStatusFiltersForSubTab('active'), [
    'pending',
    'contacted',
    'confirmed',
    'ongoing',
    'needs_reschedule',
  ]);
  assert.deepEqual(getStatusFiltersForSubTab('archive'), ['completed', 'cancelled']);

  assert.equal(reconcileStatusFilterForSubTab('ongoing', 'archive'), 'all');
  assert.equal(reconcileStatusFilterForSubTab('completed', 'archive'), 'completed');
  assert.equal(reconcileStatusFilterForSubTab('cancelled', 'active'), 'all');
  assert.equal(reconcileStatusFilterForSubTab('needs_reschedule', 'active'), 'needs_reschedule');

  let collapsed = toggleCollapsedBlockKey([], 'upcoming');
  assert.deepEqual(collapsed, ['upcoming']);
  assert.equal(isBookingBlockExpanded('upcoming', collapsed), false);
  assert.equal(isBookingBlockExpanded('ongoing', collapsed), true);
  // Forced-open block (e.g. active editor inside that block) stays expanded
  assert.equal(isBookingBlockExpanded('upcoming', collapsed, ['upcoming']), true);

  // Collapse all active blocks, then expand all active blocks
  collapsed = toggleCollapseAllBlocks(collapsed, ACTIVE_BOOKING_BLOCK_KEYS);
  assert.deepEqual(collapsed, ['upcoming', 'ongoing', 'needs_reschedule']);
  collapsed = toggleCollapseAllBlocks(collapsed, ACTIVE_BOOKING_BLOCK_KEYS);
  assert.deepEqual(collapsed, []);

  // Archive block collapse-all operates cleanly too
  const archiveCollapsed = toggleCollapseAllBlocks([], ARCHIVE_BOOKING_BLOCK_KEYS);
  assert.deepEqual(archiveCollapsed, ['completed', 'cancelled']);
  assert.deepEqual(toggleCollapseAllBlocks(archiveCollapsed, ARCHIVE_BOOKING_BLOCK_KEYS), []);
});

