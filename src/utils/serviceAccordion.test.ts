import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAllVisibleServicesExpanded,
  cycleListValue,
  reconcileExpandedServiceIds,
  stepNextAccordionRow,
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

test('stepNextAccordionRow and cycleListValue step through channels and banks cyclically', () => {
  const visible = ['basic', 'silver', 'gold'];
  assert.deepEqual(stepNextAccordionRow([], visible), ['basic']);
  assert.deepEqual(stepNextAccordionRow(['basic'], visible), ['silver']);
  assert.deepEqual(stepNextAccordionRow(['gold'], visible), ['basic']);
  assert.deepEqual(stepNextAccordionRow(['basic'], []), []);

  const banks = ['all', 'packages', 'standup'] as const;
  assert.equal(cycleListValue(banks, 'all'), 'packages');
  assert.equal(cycleListValue(banks, 'standup'), 'all');
});
