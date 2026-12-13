import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_THEME_CUSTOMIZATION,
  DEFAULT_THEME_PALETTE_ID,
  THEME_PALETTES,
  THEME_PALETTE_IDS,
  getThemePaletteCssVariables,
  hexToRgbString,
  isDefaultThemeCustomization,
  normalizeHexColor,
  normalizeThemeCustomization,
  resolveThemePalette,
  resolveThemePaletteId,
  shiftHexBrightness,
} from './themePalettes.ts';

test('THEME_PALETTES includes 14 unique palettes matching THEME_PALETTE_IDS', () => {
  assert.equal(THEME_PALETTE_IDS.length, 14);
  assert.equal(THEME_PALETTES.length, 14);
  const ids = new Set(THEME_PALETTES.map((p) => p.id));
  assert.equal(ids.size, 14);
  for (const id of THEME_PALETTE_IDS) {
    assert.equal(resolveThemePaletteId(id), id);
    assert.equal(resolveThemePalette(id).id, id);
  }
  assert.equal(resolveThemePaletteId('non-existent'), DEFAULT_THEME_PALETTE_ID);
});

test('normalizeHexColor validates 3-digit and 6-digit hex codes and rejects junk', () => {
  assert.equal(normalizeHexColor('#f0a'), '#FF00AA');
  assert.equal(normalizeHexColor('3b82f6'), '#3B82F6');
  assert.equal(normalizeHexColor('  #14b8a6  '), '#14B8A6');
  assert.equal(normalizeHexColor(''), '');
  assert.equal(normalizeHexColor('#12345'), '');
  assert.equal(normalizeHexColor('javascript:alert(1)'), '');
});

test('hexToRgbString and shiftHexBrightness compute deterministic derived colors', () => {
  assert.equal(hexToRgbString('#E8452C'), '232, 69, 44');
  assert.equal(shiftHexBrightness('#000000', 0.5), '#808080');
  assert.equal(shiftHexBrightness('#FFFFFF', -0.5), '#808080');
});

test('normalizeThemeCustomization enforces valid enums and defaults', () => {
  assert.deepEqual(normalizeThemeCustomization(null), DEFAULT_THEME_CUSTOMIZATION);
  assert.equal(isDefaultThemeCustomization(DEFAULT_THEME_CUSTOMIZATION), true);

  const custom = normalizeThemeCustomization({
    accentOverride: '#0ea5e9',
    ecoOverride: 'not-a-color',
    surfaceContrast: 'crisp',
    cornerRadius: 'sharp',
    glowIntensity: 'vivid',
  });
  assert.deepEqual(custom, {
    accentOverride: '#0EA5E9',
    ecoOverride: '',
    surfaceContrast: 'crisp',
    cornerRadius: 'sharp',
    glowIntensity: 'vivid',
  });
  assert.equal(isDefaultThemeCustomization(custom), false);
});

test('getThemePaletteCssVariables applies custom accent, eco, contrast, radius, and glow overrides', () => {
  const baseVars = getThemePaletteCssVariables('arctic-teal');
  assert.equal(baseVars['--cockpit-accent'], '#0D9488');
  assert.equal(baseVars['--cockpit-glow-scale'], '1');
  assert.equal(baseVars['--cockpit-radius-card'], '20px');

  const customizedVars = getThemePaletteCssVariables('arctic-teal', {
    accentOverride: '#FF5500',
    ecoOverride: '#22D3EE',
    surfaceContrast: 'crisp',
    cornerRadius: 'sharp',
    glowIntensity: 'off',
  });
  assert.equal(customizedVars['--cockpit-accent'], '#FF5500');
  assert.equal(customizedVars['--cockpit-accent-rgb'], '255, 85, 0');
  assert.notEqual(customizedVars['--cockpit-accent-hover'], '#FF5500');
  assert.equal(customizedVars['--cockpit-eco'], '#22D3EE');
  assert.equal(customizedVars['--cockpit-eco-rgb'], '34, 211, 238');
  assert.equal(customizedVars['--cockpit-border-alpha'], '0.24');
  assert.equal(customizedVars['--cockpit-glow-scale'], '0');
  assert.equal(customizedVars['--cockpit-radius-card'], '8px');
  assert.equal(customizedVars['--cockpit-radius-control'], '6px');
});
