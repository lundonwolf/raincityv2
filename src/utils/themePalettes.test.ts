import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_THEME_PALETTE_ID,
  THEME_PALETTES,
  THEME_PALETTE_IDS,
  getThemePaletteCssVariables,
  isThemePaletteId,
  resolveThemePalette,
  resolveThemePaletteId,
} from './themePalettes';

test('THEME_PALETTES covers every ThemePaletteId with valid hex and RGB tokens', () => {
  assert.equal(THEME_PALETTES.length, THEME_PALETTE_IDS.length);
  const hexRegex = /^#[0-9A-F]{6}$/i;
  const rgbRegex = /^\d{1,3},\s*\d{1,3},\s*\d{1,3}$/;

  for (const id of THEME_PALETTE_IDS) {
    assert.equal(isThemePaletteId(id), true);
    const palette = resolveThemePalette(id);
    assert.equal(palette.id, id);
    assert.match(palette.canvas, hexRegex);
    assert.match(palette.accent, hexRegex);
    assert.match(palette.accentHover, hexRegex);
    assert.match(palette.accentSoft, hexRegex);
    assert.match(palette.eco, hexRegex);
    assert.match(palette.accentRgb, rgbRegex);
    assert.match(palette.lcdGlowRgb, rgbRegex);
    assert.equal(palette.swatches.length, 4);
  }
});

test('resolveThemePaletteId falls back cleanly on unknown or empty values', () => {
  assert.equal(resolveThemePaletteId('volt-cobalt'), 'volt-cobalt');
  assert.equal(resolveThemePaletteId('unknown-theme'), DEFAULT_THEME_PALETTE_ID);
  assert.equal(resolveThemePaletteId(''), DEFAULT_THEME_PALETTE_ID);
  assert.equal(resolveThemePaletteId(null), DEFAULT_THEME_PALETTE_ID);
  assert.equal(resolveThemePaletteId(undefined), DEFAULT_THEME_PALETTE_ID);
});

test('getThemePaletteCssVariables emits complete cockpit CSS custom properties', () => {
  const vars = getThemePaletteCssVariables('emerald-eco');
  assert.equal(vars['--cockpit-canvas'], '#050C0A');
  assert.equal(vars['--cockpit-accent'], '#059669');
  assert.equal(vars['--cockpit-accent-soft'], '#34D399');
  assert.equal(vars['--cockpit-accent-rgb'], '5, 150, 105');

  const fallbackVars = getThemePaletteCssVariables('invalid');
  assert.equal(fallbackVars['--cockpit-accent'], '#E8452C');
});
