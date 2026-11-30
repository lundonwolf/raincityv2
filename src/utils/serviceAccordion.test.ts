import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllVisibleServicesExpanded,
  reconcileExpandedServiceIds,
  toggleExpandAllVisibleServices,
  toggleServiceAccordionRow,
} from './serviceAccordion';

test('toggleServiceAccordionRow acts as compact single-open accordion and collapses open row', () => {
  assert.deepEqual(toggleServiceAccordionRow(['basic'], 'silver'), ['silver']);
  assert.deepEqual(toggleServiceAccordionRow(['silver'], 'silver'), []);
  assert.deepEqual(toggleServiceAccordionRow([], 'gold'), ['gold']);
});

test('toggleServiceAccordionRow preserves multi-open state after Expand All', () => {
  assert.deepEqual(toggleServiceAccordionRow(['basic', 'silver', 'gold'], 'silver'), [
    'basic',
    'gold',
  ]);
  assert.deepEqual(toggleServiceAccordionRow(['basic', 'gold'], 'silver'), [
    'basic',
    'gold',
    'silver',
  ]);
});

test('reconcileExpandedServiceIds keeps visible open rows or defaults to first visible row', () => {
  assert.deepEqual(reconcileExpandedServiceIds(['silver'], ['basic', 'silver', 'gold']), [
    'silver',
  ]);
  assert.deepEqual(reconcileExpandedServiceIds(['silver'], ['electrical-diag', 'battery']), [
    'electrical-diag',
  ]);
  assert.deepEqual(reconcileExpandedServiceIds(['silver'], []), []);
});

test('toggleExpandAllVisibleServices and areAllVisibleServicesExpanded toggle cleanly', () => {
  const visible = ['basic', 'silver', 'gold'];
  assert.equal(areAllVisibleServicesExpanded(['basic'], visible), false);
  const allOpen = toggleExpandAllVisibleServices(['basic'], visible);
  assert.deepEqual(allOpen, visible);
  assert.equal(areAllVisibleServicesExpanded(allOpen, visible), true);
  assert.deepEqual(toggleExpandAllVisibleServices(allOpen, visible), []);
});
