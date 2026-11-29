import test from 'node:test';
import assert from 'node:assert/strict';
import { SCOOTER_SERVICES } from '../data/scooterData';
import {
  getServicePhotoMeta,
  resolveServicePhotoKey,
  SERVICE_PHOTO_META,
} from './serviceImages';

test('every built-in scooter service maps to a unique dedicated photograph with alt text', () => {
  const mappedKeys = SCOOTER_SERVICES.map((svc) => resolveServicePhotoKey(svc));
  const uniqueKeys = new Set(mappedKeys);

  assert.equal(
    uniqueKeys.size,
    SCOOTER_SERVICES.length,
    'Every built-in package and service should have its own unique photo',
  );

  for (const key of uniqueKeys) {
    const meta = getServicePhotoMeta(key);
    assert.ok(meta.alt.length >= 20, `Expected descriptive alt text for ${key}`);
    assert.ok(meta.fallbackTitle.length >= 4, `Expected fallback title for ${key}`);
  }

  assert.equal(Object.keys(SERVICE_PHOTO_META).length, 9);
});

test('resolveServicePhotoKey matches custom admin-added services cleanly by keyword and category', () => {
  assert.equal(
    resolveServicePhotoKey({ id: 'custom-flat', title: 'Emergency Flat Tire Repair', category: 'standup' }),
    'tire-tube-labor',
  );
  assert.equal(
    resolveServicePhotoKey({ id: 'custom-brake', title: 'Dual Disc Brake Pad Swap', category: 'standup' }),
    'brake-hydraulic-labor',
  );
  assert.equal(
    resolveServicePhotoKey({ id: 'custom-batt', title: 'Lithium Battery Pack Replacement', category: 'electrical' }),
    'electronics-hardware-labor',
  );
  assert.equal(
    resolveServicePhotoKey({ id: 'custom-mob', title: 'Senior 4-Wheel Tune', category: 'mobility' }),
    'mobility-scooter-labor',
  );
  assert.equal(
    resolveServicePhotoKey({ id: 'custom-diag', title: 'No-Power Wiring Check', category: 'electrical' }),
    'electrical-diagnosis',
  );
});
