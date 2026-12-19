import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  FONT_CATEGORIES,
  FONT_OPTIONS,
  FONT_OPTION_IDS,
  TYPOGRAPHY_ELEMENT_SLOTS,
  TYPOGRAPHY_PRESETS,
  buildChunkedGoogleFontsUrls,
  buildGoogleFontsStylesheetUrl,
  getExtraGoogleFontsUrlForTypography,
  getTypographyCssVariables,
  isFontOptionId,
  normalizeTypographySettings,
  resolveFontOption,
  resolveFontOptionId,
} from './typographySettings';

test('FONT_OPTIONS covers all 70+ FONT_OPTION_IDS with valid kebab-case slugs, CSS stacks, and categories', () => {
  assert.ok(FONT_OPTIONS.length >= 65, `Expected 65+ fonts, got ${FONT_OPTIONS.length}`);
  assert.equal(FONT_OPTIONS.length, FONT_OPTION_IDS.length);
  const validCategories = new Set(FONT_CATEGORIES.map((c) => c.id));
  const seen = new Set<string>();
  for (const font of FONT_OPTIONS) {
    assert.ok(!seen.has(font.id), `Duplicate font id: ${font.id}`);
    assert.match(font.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, `Invalid font slug: ${font.id}`);
    assert.ok(font.id.length >= 2 && font.id.length <= 40);
    seen.add(font.id);
    assert.ok(validCategories.has(font.category), `Unknown category ${font.category}`);
    assert.ok(font.name.length >= 2);
    assert.ok(font.cssFamily.includes(font.name));
    assert.ok(font.googleFamilySpec.length >= 2);
  }
});

test('DEFAULT_TYPOGRAPHY_SETTINGS uses modern geometric headings and monospace tabular clock readout by default', () => {
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h1Font, 'outfit');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h2Font, 'outfit');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h3Font, 'outfit');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.h4Font, 'outfit');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.timeFont, 'jetbrains-mono');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.brandFont, 'outfit');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.paragraphFont, 'plus-jakarta-sans');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.monoFont, 'jetbrains-mono');
  assert.equal(DEFAULT_TYPOGRAPHY_SETTINGS.buttonFont, 'plus-jakarta-sans');
});

test('normalizeTypographySettings falls back cleanly for missing or invalid font IDs', () => {
  const normalized = normalizeTypographySettings({
    h1Font: 'bebas-neue',
    h2Font: 'not-a-real-font',
    timeFont: 'jersey-10',
    paragraphFont: 42,
    buttonFont: 'chakra-petch',
  });

  assert.equal(normalized.h1Font, 'bebas-neue');
  assert.equal(normalized.h2Font, DEFAULT_TYPOGRAPHY_SETTINGS.h2Font);
  assert.equal(normalized.h3Font, DEFAULT_TYPOGRAPHY_SETTINGS.h3Font);
  assert.equal(normalized.timeFont, 'jersey-10');
  assert.equal(normalized.paragraphFont, DEFAULT_TYPOGRAPHY_SETTINGS.paragraphFont);
  assert.equal(normalized.buttonFont, 'chakra-petch');
});

test('getTypographyCssVariables emits all 9 element CSS custom properties', () => {
  const vars = getTypographyCssVariables({
    ...DEFAULT_TYPOGRAPHY_SETTINGS,
    h1Font: 'orbitron',
    timeFont: 'wallpoet',
    paragraphFont: 'manrope',
  });

  assert.equal(Object.keys(vars).length, TYPOGRAPHY_ELEMENT_SLOTS.length);
  for (const slot of TYPOGRAPHY_ELEMENT_SLOTS) {
    assert.ok(typeof vars[slot.cssVar] === 'string' && vars[slot.cssVar].length > 0);
  }
  assert.ok(vars['--font-el-h1'].includes('Orbitron'));
  assert.ok(vars['--font-el-time'].includes('Wallpoet'));
  assert.ok(vars['--font-el-paragraph'].includes('Manrope'));
});

test('buildGoogleFontsStylesheetUrl and buildChunkedGoogleFontsUrls skip preloaded fonts and keep URLs compact', () => {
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

  const chunks = buildChunkedGoogleFontsUrls(FONT_OPTION_IDS, {
    includePreloaded: false,
    chunkSize: 14,
  });
  assert.ok(chunks.length >= 4);
  for (const url of chunks) {
    assert.ok(url.startsWith('https://fonts.googleapis.com/css2?'));
    assert.ok(url.length < 1000, `Chunk URL too long (${url.length} chars)`);
  }
});

test('all TYPOGRAPHY_PRESETS only use valid FONT_OPTION_IDS', () => {
  assert.ok(TYPOGRAPHY_PRESETS.length >= 5);
  for (const preset of TYPOGRAPHY_PRESETS) {
    for (const val of Object.values(preset.settings)) {
      assert.ok(isFontOptionId(val), `Invalid font id ${val} in preset ${preset.id}`);
    }
  }
  assert.equal(resolveFontOptionId('bad', 'doto'), 'doto');
  assert.equal(resolveFontOption('playfair-display').name, 'Playfair Display');
});
