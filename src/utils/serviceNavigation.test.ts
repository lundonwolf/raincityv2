import assert from 'node:assert/strict';
import test from 'node:test';
import { SCOOTER_SERVICES } from '../data/scooterData';
import {
  filterServicesByQuery,
  getAdjacentServiceId,
  getStepDirection,
} from './serviceNavigation';

test('filterServicesByQuery returns all services on blank query and matches title, summary, or included items', () => {
  assert.equal(filterServicesByQuery(SCOOTER_SERVICES, '   ').length, SCOOTER_SERVICES.length);

  const tireMatches = filterServicesByQuery(SCOOTER_SERVICES, 'tire');
  assert.ok(tireMatches.some((s) => s.id === 'tire-tube-labor'));

  const hydraulicMatches = filterServicesByQuery(SCOOTER_SERVICES, 'hydraulic');
  assert.ok(hydraulicMatches.some((s) => s.id === 'brake-hydraulic-labor'));

  assert.equal(filterServicesByQuery(SCOOTER_SERVICES, 'nonexistent-xyz-term').length, 0);
});

test('getAdjacentServiceId cycles cleanly forward and backward across visible services', () => {
  const subset = SCOOTER_SERVICES.slice(0, 3);
  assert.equal(getAdjacentServiceId(subset, subset[0].id, 1), subset[1].id);
  assert.equal(getAdjacentServiceId(subset, subset[2].id, 1), subset[0].id);
  assert.equal(getAdjacentServiceId(subset, subset[0].id, -1), subset[2].id);
  assert.equal(getAdjacentServiceId([], 'any', 1), null);
});

test('getStepDirection returns forward (1) or backward (-1) relative to list order', () => {
  const subset = SCOOTER_SERVICES.slice(0, 4);
  assert.equal(getStepDirection(subset, subset[0].id, subset[2].id), 1);
  assert.equal(getStepDirection(subset, subset[3].id, subset[1].id), -1);
  assert.equal(getStepDirection(subset, subset[1].id, subset[1].id), 1);
});
