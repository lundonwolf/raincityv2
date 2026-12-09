import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  FONT_OPTIONS,
  FONT_OPTION_IDS,
  TYPOGRAPHY_ELEMENT_SLOTS,
  TYPOGRAPHY_PRESETS,
  buildGoogleFontsStylesheetUrl,
  getExtraGoogleFontsUrlForTypography,
  getTypographyCssVariables,
  isFontOptionId,
  normalizeTypographySettings,
  resolveFontOption,
  resolveFontOptionId,
} from './typographySettings';

test('FONT_OPTIONS covers every FONT_OPTION_IDS entry with valid CSS stacks and Google specs', () => {
  assert.equal(FONT_OPTIONS.length, FONT_OPTION_IDS.length);
  const seen = new Set<string>();
  for (const font of FONT_OPTIONS) {
    assert.ok(!seen.has(font.id), `Duplicate font id: ${font.id}`);
    seen.add(font.id);
    assert.ok(font.name.length >= 2);
    assert.ok(font.cssFamily.includes(font.name));
    assert.ok(font.googleFamilySpec.length >= 2);
  }
});

test('DEFAULT_TYPOGRAPHY_SETTINGS uses digital headings and digital clock readout by default', () => {
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h1Font, 'oxanium');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h2Font, 'oxanium');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h3Font, 'oxanium');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h4Font, 'oxanium');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.timeFont, 'doto');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.brandFont, 'doto');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.paragraphFont, 'plus-jakarta-sans');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.monoFont, 'jetbrains-mono');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.buttonFont, 'plus-jakarta-sans');
});

test('normalizeTypographySettings falls back cleanly for missing or invalid font IDs', () => {
  const normalized = normalizeTypographySettings({
    h1Font: 'orbitron',
    h2Font: 'not-a-real-font',
    timeFont: 'share-tech-mono',
    paragraphFont: 42,
    buttonFont: 'chakra-petch',
  });

  assert.equal(normalized.h1Font, 'orbitron');
  assert.equal(normalized.h2Font, DEFAULT_TYPOGRAPHY_SETTINGS.h2Font);
  assert.equal(normalized.h3Font, DEFAULT_TYPOGRAPHY_SETTINGS.h3Font);
  assert.equal(normalized.timeFont, 'share-tech-mono');
  assert.equal(normalized.paragraphFont, DEFAULT_TYPOGRAPHY_SETTINGS.paragraphFont);
  assert.equal(normalized.buttonFont, 'chakra-petch');
});

test('getTypographyCssVariables emits all 9 element CSS custom properties', () => {
  const vars = getTypographyCssVariables({
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    h1Font: 'orbitron',
    timeFont: 'vt323',
    paragraphFont: 'manrope',
  });

  assert.equal(Object.keys(vars).length, TYPOGRAPHY_ELEMENT_SLOTS.length);
  for (const slot of TYPOGRAPHY_ELEMENT_SLOTS) {
    assert.ok(typeof vars[slot.cssVar] === 'string' && vars[slot.cssVar].length > 0);
  }
  assert.ok(vars['--font-el-h1'].includes('Orbitron'));
  assert.ok(vars['--font-el-time'].includes('VT323'));
  assert.ok(vars['--font-el-paragraph'].includes('Manrope'));
});

test('buildGoogleFontsStylesheetUrl skips already-preloaded fonts by default and deduplicates', () => {
  assert.equal(
    getExtraGoogleFontsUrlForTypography(DEFAULT_TYPOGRAPHY_SETTINGS),
    null,
    'Default fonts are already preloaded in index.html',
  );

  const extraUrl = buildGoogleFontsStylesheetUrl([
    'oxanium',
    'orbitron',
    'orbitron',
    'share-tech-mono',
    'doto',
  ]);
  assert.ok(extraUrl);
  assert.ok(extraUrl.includes('family=Orbitron:'));
  assert.ok(extraUrl.includes('family=Share+Tech+Mono'));
  assert.ok(!extraUrl.includes('Oxanium'));
  assert.ok(!extraUrl.includes('Doto'));
});

test('all TYPOGRAPHY_PRESETS only use valid FONT_OPTION_IDS', () => {
  assert.ok(TYPOGRAPHY_PRESETS.length >= 4);
  for (const preset of TYPOGRAPHY_PRESETS) {
    for (const val of Object.values(preset.settings)) {
      assert.ok(isFontOptionId(val), `Invalid font id ${val} in preset ${preset.id}`);
    }
  }
  assert.equal(resolveFontOptionId('bad', 'doto'), 'doto');
  assert.equal(resolveFontOption('orbitron').name, 'Orbitron');
});
