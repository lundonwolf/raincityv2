import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STARTER_P_SETTINGS,
  filterPSettingsProfiles,
  mergePSettingsCatalog,
  slugifyPSettingId,
  suggestNextPSettingCode,
  validatePSettingDraft,
  type PSettingDraftInput,
  type PSettingRecord,
} from './pSettingsDb.ts';

function makeValidDraft(overrides: Partial<PSettingDraftInput> = {}): PSettingDraftInput {
  return {
    brand: 'Dualtron',
    modelFamily: 'Custom EY3 Bench Profile',
    displayType: 'EY3 LCD Trigger',
    models: ['Dualtron Eagle', 'Dualtron Victor'],
    summary: 'Custom shop P-Settings profile verified on the Seattle mobile bench.',
    activationProcedure: {
      keyCombo: 'Hold MODE 2–3 seconds',
      pinCode: '1500',
      entrySteps: ['Power on scooter', 'Hold MODE until P0 appears'],
      navigationSteps: ['Tap MODE to step through codes', 'Tap DOT to edit'],
      saveExitSteps: ['Hold MODE 3 seconds to save'],
      safetyWarning: 'Confirm battery voltage before riding.',
    },
    settings: [
      {
        code: 'P00',
        name: 'Wheel Diameter',
        range: '8.0 – 13.0 in',
        defaultValue: '10.0',
        meaning: 'Sets tire diameter for accurate speedometer and odometer calibration.',
        risk: 'caution',
        note: 'Verify actual tire sidewall size.',
      },
      {
        code: 'P01',
        name: 'Backlight Brightness',
        range: '1 – 3',
        defaultValue: '3',
        meaning: 'Adjusts LCD brightness.',
        risk: 'safe',
      },
    ],
    status: 'published',
    updatedAtLabel: '2026-12-13',
    ...overrides,
  };
}

test('slugifyPSettingId produces clean Firestore-safe IDs', () => {
  assert.equal(slugifyPSettingId('Segway / Ninebot', 'MAX G2 & G30'), 'segway-ninebot-max-g2-g30');
  assert.equal(slugifyPSettingId('Kaabo', 'Mantis King GT (TFT)'), 'kaabo-mantis-king-gt-tft');
});

test('suggestNextPSettingCode increments highest P-code cleanly', () => {
  assert.equal(suggestNextPSettingCode([]), 'P00');
  assert.equal(
    suggestNextPSettingCode([
      { code: 'P00', name: 'A', range: '1', defaultValue: '1', meaning: 'A', risk: 'safe' },
      { code: 'P09', name: 'B', range: '1', defaultValue: '1', meaning: 'B', risk: 'safe' },
    ]),
    'P10',
  );
});

test('validatePSettingDraft accepts valid drafts and rejects missing required fields', () => {
  const ok = validatePSettingDraft(makeValidDraft());
  assert.equal(ok.valid, true);
  assert.ok(ok.normalized);
  assert.equal(ok.normalized.id, 'dualtron-custom-ey3-bench-profile');
  assert.equal(ok.normalized.settings.length, 2);
  assert.equal(ok.normalized.activationProcedure.pinCode, '1500');

  const missingSettings = validatePSettingDraft(makeValidDraft({ settings: [] }));
  assert.equal(missingSettings.valid, false);
  assert.ok(missingSettings.errors.settings);

  const missingKeyCombo = validatePSettingDraft(
    makeValidDraft({
      activationProcedure: {
        keyCombo: '',
        entrySteps: [],
        navigationSteps: [],
        saveExitSteps: [],
        safetyWarning: '',
      },
    }),
  );
  assert.equal(missingKeyCombo.valid, false);
  assert.ok(missingKeyCombo.errors.keyCombo);
  assert.ok(missingKeyCombo.errors.entrySteps);
});

test('mergePSettingsCatalog overrides starter by id, appends custom profiles, and respects publishedOnly', () => {
  const starterFirst = STARTER_P_SETTINGS[0];
  const editedStarter: PSettingRecord = {
    ...starterFirst,
    summary: 'Updated from Firestore admin console.',
    status: 'published',
  };
  const customDraft: PSettingRecord = {
    ...validatePSettingDraft(makeValidDraft({ id: 'custom-draft', status: 'draft' })).normalized!,
  };

  const publicList = mergePSettingsCatalog([editedStarter, customDraft], STARTER_P_SETTINGS, {
    publishedOnly: true,
  });
  assert.equal(publicList.length, STARTER_P_SETTINGS.length);
  assert.equal(
    publicList.find((p) => p.id === starterFirst.id)?.summary,
    'Updated from Firestore admin console.',
  );
  assert.equal(publicList.some((p) => p.id === 'custom-draft'), false);

  const adminList = mergePSettingsCatalog([editedStarter, customDraft], STARTER_P_SETTINGS, {
    publishedOnly: false,
  });
  assert.equal(adminList.length, STARTER_P_SETTINGS.length + 1);
  assert.equal(adminList.some((p) => p.id === 'custom-draft'), true);

  const draftOnly = filterPSettingsProfiles(adminList, { status: 'draft' });
  assert.equal(draftOnly.length, 1);
  assert.equal(draftOnly[0].id, 'custom-draft');
});

test('all built-in starter P-settings profiles (including Eoeotwo) pass schema validation and lookup', () => {
  const seenIds = new Set<string>();
  for (const profile of STARTER_P_SETTINGS) {
    assert.equal(seenIds.has(profile.id), false, `Duplicate starter id: ${profile.id}`);
    seenIds.add(profile.id);
    const check = validatePSettingDraft(profile);
    assert.equal(
      check.valid,
      true,
      `Starter profile ${profile.id} failed validation: ${JSON.stringify(check.errors)}`,
    );
  }

  const eoeotwoByBrand = filterPSettingsProfiles(STARTER_P_SETTINGS, { brand: 'Eoeotwo' });
  assert.equal(eoeotwoByBrand.length, 2);
  assert.ok(eoeotwoByBrand.some((p) => p.id === 'eoeotwo-gt-series-p01-p20'));
  assert.ok(eoeotwoByBrand.some((p) => p.id === 'eoeotwo-gt08-compact-p01-p09'));

  const eoeotwoByModel = filterPSettingsProfiles(STARTER_P_SETTINGS, { query: 'GT08' });
  assert.equal(eoeotwoByModel.length, 2);
});

