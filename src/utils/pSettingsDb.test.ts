import test from 'node:test';
import assert from 'node:assert/strict';
import {
  P_SETTINGS_CATALOG,
  filterModelPSettingItems,
  filterPSettingsProfiles,
  getPSettingsBrandStats,
  getTotalPSettingCodeCount,
} from './pSettingsDb';

test('every model-specific P-settings profile has unique ID, activation procedure, and non-empty P-codes', () => {
  assert.ok(P_SETTINGS_CATALOG.length >= 10, 'Expected at least 10 model-specific P-settings profiles');
  const seenIds = new Set<string>();

  for (const profile of P_SETTINGS_CATALOG) {
    assert.ok(!seenIds.has(profile.id), `Duplicate P-settings profile ID: ${profile.id}`);
    seenIds.add(profile.id);

    assert.ok(profile.models.length >= 1, `Profile ${profile.id} must list specific scooter models`);
    assert.ok(profile.activationProcedure.keyCombo.trim().length > 0);
    assert.ok(profile.activationProcedure.entrySteps.length >= 1);
    assert.ok(profile.activationProcedure.saveExitSteps.length >= 1);
    assert.ok(profile.activationProcedure.safetyWarning.trim().length > 10);
    assert.ok(profile.settings.length >= 5, `Profile ${profile.id} should define at least 5 P-settings`);
  }

  assert.ok(getTotalPSettingCodeCount() >= 100, 'Expected >= 100 total model-specific P-settings');
});

test('filterPSettingsProfiles finds profiles by model name, display type, PIN, or P-code meaning', () => {
  const vsett = filterPSettingsProfiles(P_SETTINGS_CATALOG, { query: 'VSETT 10+' });
  assert.equal(vsett.length, 1);
  assert.equal(vsett[0].id, 'vsett-nfc-display');

  const kaaboPin = filterPSettingsProfiles(P_SETTINGS_CATALOG, { query: '1500' });
  assert.equal(kaaboPin.length, 1);
  assert.equal(kaaboPin[0].brand, 'Kaabo');

  const ey3 = filterPSettingsProfiles(P_SETTINGS_CATALOG, { query: 'EY3' });
  assert.ok(ey3.some((p) => p.id === 'dualtron-ey3-display'));

  const kukirin = filterPSettingsProfiles(P_SETTINGS_CATALOG, { brand: 'Kukirin / Kugoo' });
  assert.equal(kukirin.length, 1);
});

test('filterModelPSettingItems filters individual P-codes inside a selected model', () => {
  const qs = P_SETTINGS_CATALOG.find((p) => p.id === 'qs-s4-trigger-platform');
  assert.ok(qs);
  const regen = filterModelPSettingItems(qs.settings, 'regen');
  assert.ok(regen.some((item) => item.code === 'P11'));

  const p09 = filterModelPSettingItems(qs.settings, 'P09');
  assert.equal(p09.length, 1);
  assert.match(p09[0].name, /Zero-Start/i);
});

test('getPSettingsBrandStats returns unique sorted brands with counts', () => {
  const stats = getPSettingsBrandStats(P_SETTINGS_CATALOG);
  assert.ok(stats.length >= 10);
  const dualtron = stats.find((s) => s.brand === 'Dualtron / Minimotors');
  assert.ok(dualtron && dualtron.profileCount === 2 && dualtron.settingCount >= 20);
});
