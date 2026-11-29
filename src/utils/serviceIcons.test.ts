import test from 'node:test';
import assert from 'node:assert/strict';
import { SCOOTER_SERVICES } from '../data/scooterData';
import {
  CORE_SERVICE_SPECIALTIES,
  getServiceIconAlt,
  resolveServiceIconKey,
} from './serviceIcons';

test('CORE_SERVICE_SPECIALTIES includes all 4 core services with unique keys and target IDs', () => {
  assert.equal(CORE_SERVICE_SPECIALTIES.length, 4);
  assert.deepEqual(
    CORE_SERVICE_SPECIALTIES.map((s) => s.key),
    ['tire-repair', 'brake-adjustment', 'electrical-diagnostics', 'battery-health'],
  );
  for (const specialty of CORE_SERVICE_SPECIALTIES) {
    assert.ok(
      SCOOTER_SERVICES.some((svc) => svc.id === specialty.targetServiceId),
      `Expected target service ${specialty.targetServiceId} to exist in catalog`,
    );
    assert.ok(getServiceIconAlt(specialty.key).length > 10);
  }
});

test('resolveServiceIconKey maps built-in and custom services accurately', () => {
  assert.equal(
    resolveServiceIconKey({ id: 'tire-tube-labor', title: 'Tire, Tube & Solid Tire Labor', category: 'standup' }),
    'tire-repair',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'brake-hydraulic-labor', title: 'Brake, Rotor & Hydraulic Labor', category: 'standup' }),
    'brake-adjustment',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'electrical-diagnosis', title: 'Electrical Diagnosis', category: 'electrical' }),
    'electrical-diagnostics',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'electronics-hardware-labor', title: 'Controller, Display, Battery & Steering Labor', category: 'electrical' }),
    'battery-health',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'mobility-scooter-labor', title: 'Mobility Scooter Service & Labor', category: 'mobility' }),
    'battery-health',
  );

  // Custom admin-added service keyword matching
  assert.equal(
    resolveServiceIconKey({ id: 'custom-1', title: 'Rear Flat Tire Swap', category: 'standup' }),
    'tire-repair',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'custom-2', title: 'Hydraulic Brake Bleed', category: 'standup' }),
    'brake-adjustment',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'custom-3', title: 'Battery Capacity Check', category: 'electrical' }),
    'battery-health',
  );
  assert.equal(
    resolveServiceIconKey({ id: 'custom-4', title: 'Error Code Diagnostic', category: 'electrical' }),
    'electrical-diagnostics',
  );
});
