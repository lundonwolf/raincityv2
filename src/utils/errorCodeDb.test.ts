import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STARTER_ERROR_CODES,
  buildErrorCodeId,
  compareErrorCodeLabels,
  filterErrorCodes,
  getErrorCodeBrandStats,
  inferErrorCodeSeverity,
  inferErrorCodeSubsystem,
  mergeErrorCodeCatalog,
  parseBulkErrorCodesInput,
  sortErrorCodes,
  validateErrorCodeDraft,
} from './errorCodeDb';

test('every starter error code passes strict schema validation with unique IDs', () => {
  assert.ok(STARTER_ERROR_CODES.length >= 100, 'Expected an expanded 100+ starter error code catalog');
  const seenIds = new Set<string>();

  for (const entry of STARTER_ERROR_CODES) {
    assert.ok(!seenIds.has(entry.id), `Duplicate starter error code ID: ${entry.id}`);
    seenIds.add(entry.id);

    const result = validateErrorCodeDraft(entry);
    assert.equal(
      result.valid,
      true,
      `Starter code ${entry.id} failed validation: ${JSON.stringify(result.errors)}`,
    );
    assert.ok(result.normalized);
    assert.equal(result.normalized.id, entry.id);
  }
});

test('buildErrorCodeId generates deterministic Firestore-safe IDs', () => {
  assert.equal(buildErrorCodeId('Segway / Ninebot', 'E14'), 'segway-ninebot-e14');
  assert.equal(buildErrorCodeId('Dualtron / Minimotors', 'Error 07'), 'dualtron-minimotors-error-07');
  assert.match(buildErrorCodeId('NIU KQi3 Pro!', '03 / BMS'), /^[a-z0-9-]+$/);
});

test('compareErrorCodeLabels sorts numerically so E2 precedes E10', () => {
  const codes = ['E14', 'E2', 'E10', 'E1', 'E07'];
  const sorted = [...codes].sort(compareErrorCodeLabels);
  assert.deepEqual(sorted, ['E1', 'E2', 'E07', 'E10', 'E14']);
});

test('filterErrorCodes matches numeric code shorthand, brand, subsystem, severity, and model keywords', () => {
  const byNumber = filterErrorCodes(STARTER_ERROR_CODES, { query: '14' });
  assert.ok(byNumber.length >= 2);
  assert.ok(byNumber.every((c) => c.code.includes('14') || c.fixGuide.includes('14')));

  const segwayThrottle = filterErrorCodes(STARTER_ERROR_CODES, {
    brand: 'Segway / Ninebot',
    subsystem: 'throttle',
  });
  assert.equal(segwayThrottle.length, 1);
  assert.equal(segwayThrottle[0].code, 'E14');

  const criticalOnly = filterErrorCodes(STARTER_ERROR_CODES, { severity: 'critical' });
  assert.ok(criticalOnly.length >= 4);
  assert.ok(criticalOnly.every((c) => c.severity === 'critical'));

  const byModel = filterErrorCodes(STARTER_ERROR_CODES, { query: 'G30P' });
  assert.ok(byModel.length >= 5);
});

test('sortErrorCodes supports severity and brand sorting', () => {
  const bySeverity = sortErrorCodes(STARTER_ERROR_CODES, 'severity');
  assert.equal(bySeverity[0].severity, 'critical');
  assert.equal(bySeverity[bySeverity.length - 1].severity, 'low');

  const byBrand = sortErrorCodes(STARTER_ERROR_CODES, 'brand');
  assert.equal(byBrand[0].brand, 'Apollo');
});

test('getErrorCodeBrandStats aggregates counts accurately across all 13 brands', () => {
  const stats = getErrorCodeBrandStats(STARTER_ERROR_CODES);
  assert.ok(stats.length >= 13, `Expected at least 13 brands, got ${stats.length}`);
  const segway = stats.find((s) => s.brand === 'Segway / Ninebot');
  assert.ok(segway && segway.count >= 15 && segway.criticalCount >= 5);

  for (const expectedBrand of [
    'NIU',
    'VSETT',
    'Hiboy',
    'InMotion',
    'EMOVE / Voro',
    'FluidFreeRide',
    'NAMI',
  ]) {
    const stat = stats.find((s) => s.brand === expectedBrand);
    assert.ok(stat && stat.count >= 6, `Expected >= 6 codes for ${expectedBrand}`);
  }
});

test('filterErrorCodes finds newly populated NIU, VSETT, Hiboy, InMotion, EMOVE, FluidFreeRide, and NAMI codes', () => {
  const niuThrottle = filterErrorCodes(STARTER_ERROR_CODES, { brand: 'NIU', query: 'KQi3' });
  assert.ok(niuThrottle.length >= 10);

  const vsettMotor = filterErrorCodes(STARTER_ERROR_CODES, { brand: 'VSETT', query: 'E07' });
  assert.equal(vsettMotor.length, 1);
  assert.equal(vsettMotor[0].subsystem, 'motor-hall');

  const inmotionClimber = filterErrorCodes(STARTER_ERROR_CODES, { query: 'Climber' });
  assert.ok(inmotionClimber.length >= 10);

  const namiRear = filterErrorCodes(STARTER_ERROR_CODES, { brand: 'NAMI', query: '201' });
  assert.equal(namiRear.length, 1);
  assert.match(namiRear[0].title, /Rear Motor/i);
});

test('mergeErrorCodeCatalog keeps Firestore overrides while exposing newly added built-in codes', () => {
  const customizedSegway = {
    ...STARTER_ERROR_CODES[0],
    title: 'Custom Admin Override Title',
  };
  const merged = mergeErrorCodeCatalog([customizedSegway], STARTER_ERROR_CODES);
  assert.equal(merged.length, STARTER_ERROR_CODES.length);
  const found = merged.find((c) => c.id === customizedSegway.id);
  assert.equal(found?.title, 'Custom Admin Override Title');
});

test('parseBulkErrorCodesInput parses Markdown tables with custom headers', () => {
  const md = [
    '| Code | Meaning | Cause | Fix | Beep Pattern |',
    '| :--- | :--- | :--- | :--- | :--- |',
    '| `E01` | Brake Lever Fault | Stuck magnetic reed switch | Realign sensor; test with meter | 1 beep |',
    '| `E21` | Battery BMS Comm Lost | Unplugged BMS harness | Reseat 3-pin cable; check pack voltage | 2 long, 1 short |',
  ].join('\n');

  const result = parseBulkErrorCodesInput(md, {
    brand: 'NIU',
    models: ['KQi3 Pro', 'KQi2 Pro'],
  });

  assert.equal(result.format, 'markdown-table');
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[0].valid, true);
  assert.equal(result.rows[0].draft.code, 'E01');
  assert.equal(result.rows[0].draft.brand, 'NIU');
  assert.equal(result.rows[0].draft.subsystem, 'brake');
  assert.equal(result.rows[0].draft.beepPattern, '1 beep');
  assert.deepEqual(result.rows[0].draft.models, ['KQi3 Pro', 'KQi2 Pro']);

  assert.equal(result.rows[1].valid, true);
  assert.equal(result.rows[1].draft.subsystem, 'battery-bms');
  assert.equal(result.rows[1].draft.severity, 'critical');
  assert.ok(result.rows[1].draft.fixGuide.includes(':::danger'));
});

test('parseBulkErrorCodesInput parses spreadsheet TSV and pipe-delimited lines', () => {
  const tsv = [
    'Code\tTitle\tCause\tFix',
    'E04\tController Overheat\tSteep hill climb on low tire PSI\tCool 15 min and inflate to 50 PSI',
    'E08\tThrottle Hall Error\tPinched grip rubbing thumb lever\tSlide grip outward and reboot',
  ].join('\n');

  const tsvResult = parseBulkErrorCodesInput(tsv, {
    brand: 'VSETT',
    models: ['VSETT 10+'],
  });
  assert.equal(tsvResult.format, 'tsv');
  assert.equal(tsvResult.rows.length, 2);
  assert.equal(tsvResult.rows[0].draft.subsystem, 'thermal');
  assert.equal(tsvResult.rows[0].draft.severity, 'medium');
  assert.equal(tsvResult.rows[1].draft.subsystem, 'throttle');

  const pipeLines = [
    'E11 | Motor Phase Current Fault | Shorted phase lead | Inspect deck bullet connectors',
    'E12 | Battery Charging Port Fault | Wrong charger voltage | Verify 54.6V charger output',
  ].join('\n');
  const pipeResult = parseBulkErrorCodesInput(pipeLines, {
    brand: 'Hiboy',
    models: ['S2 Pro'],
  });
  assert.equal(pipeResult.format, 'pipe-lines');
  assert.equal(pipeResult.rows.length, 2);
  assert.equal(pipeResult.rows[0].valid, true);
  assert.equal(pipeResult.rows[1].draft.subsystem, 'charging');
});

test('parseBulkErrorCodesInput parses shorthand colon/dash lines cleanly', () => {
  const shorthand = [
    'E14: Throttle Hall Fault - Check stem connector and swap throttle',
    'E18: Motor Hall Sensor Fault - Inspect 5-pin white JST plug under deck',
  ].join('\n');
  const res = parseBulkErrorCodesInput(shorthand, {
    brand: 'InMotion',
    models: ['Climber'],
  });
  assert.equal(res.format, 'shorthand');
  assert.equal(res.rows.length, 2);
  assert.equal(res.rows[0].valid, true);
  assert.equal(res.rows[0].draft.code, 'E14');
  assert.equal(res.rows[1].draft.subsystem, 'motor-hall');
});

test('subsystem & severity inference handles domain scooter terms accurately', () => {
  assert.equal(inferErrorCodeSubsystem('MOSFET short on ESC mainboard'), 'controller');
  assert.equal(inferErrorCodeSeverity('MOSFET short circuit', 'controller'), 'critical');
  assert.equal(inferErrorCodeSubsystem('BLE dashboard UART timeout'), 'dashboard-comm');
  assert.equal(inferErrorCodeSeverity('Overheat thermal limp mode', 'thermal'), 'medium');
});

test('catalog includes expanded verified brands plus dedicated unverified community-reported codes', () => {
  const verified = filterErrorCodes(STARTER_ERROR_CODES, { verification: 'verified' });
  const unverified = filterErrorCodes(STARTER_ERROR_CODES, { verification: 'unverified' });

  assert.ok(verified.length >= 140, `Expected >= 140 verified codes, got ${verified.length}`);
  assert.ok(unverified.length >= 20, `Expected >= 20 unverified codes, got ${unverified.length}`);
  assert.equal(verified.length + unverified.length, STARTER_ERROR_CODES.length);

  for (const brand of ['Kukirin / Kugoo', 'Unagi', 'Okai', 'Joyor / Varla']) {
    const brandCodes = filterErrorCodes(STARTER_ERROR_CODES, { brand, verification: 'verified' });
    assert.ok(brandCodes.length >= 5, `Expected >= 5 verified codes for ${brand}`);
  }

  const segwayUnverified = filterErrorCodes(STARTER_ERROR_CODES, {
    brand: 'Segway / Ninebot',
    verification: 'unverified',
  });
  assert.ok(segwayUnverified.some((c) => c.code === 'E50'));
  assert.ok(segwayUnverified.every((c) => c.verificationStatus === 'unverified'));
});

