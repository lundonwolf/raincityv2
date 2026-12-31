import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_THEME_CUSTOMIZATION,
  DEFAULT_THEME_PALETTE_ID,
  FLAT_ARCHITECTURAL_PALETTE_IDS,
  THEME_PALETTES,
  THEME_PALETTE_IDS,
  getPaletteCtaTextColor,
  getThemePaletteCssVariables,
  hexToRgbString,
  isDefaultThemeCustomization,
  isFlatArchitecturalPaletteId,
  isLightThemePaletteId,
  normalizeHexColor,
  normalizeThemeCustomization,
  resolveThemePalette,
  resolveThemePaletteId,
  shiftHexBrightness,
} from './themePalettes';

test('THEME_PALETTES includes 50 unique palettes (25 White & Light + 25 Dark) matching THEME_PALETTE_IDS', () => {
  assert.equal(DEFAULT_THEME_PALETTE_ID, 'porcelain-slate');
  assert.equal(THEME_PALETTE_IDS.length, 50);
  assert.equal(THEME_PALETTES.length, 50);
  const ids = new Set(THEME_PALETTES.map((p) => p.id));
  assert.equal(ids.size, 50);
  const lightCount = THEME_PALETTES.filter((p) => p.mode === 'light').length;
  const darkCount = THEME_PALETTES.filter((p) => p.mode === 'dark').length;
  assert.equal(lightCount, 25);
  assert.equal(darkCount, 25);
  assert.equal(FLAT_ARCHITECTURAL_PALETTE_IDS.length, 29);
  for (const id of THEME_PALETTE_IDS) {
    assert.equal(resolveThemePaletteId(id), id);
    assert.equal(resolveThemePalette(id).id, id);
  }
  assert.equal(isLightThemePaletteId('porcelain-slate'), true);
  assert.equal(isLightThemePaletteId('braun-spec-paper'), true);
  assert.equal(isLightThemePaletteId('polestar-gallery'), true);
  assert.equal(isLightThemePaletteId('cupertino-glass'), true);
  assert.equal(isLightThemePaletteId('rivian-forest'), true);
  assert.equal(isLightThemePaletteId('stripe-alabaster'), true);
  assert.equal(isLightThemePaletteId('swiss-bauhaus'), true);
  assert.equal(isLightThemePaletteId('aesop-parchment'), true);
  assert.equal(isLightThemePaletteId('porsche-chalk'), true);
  assert.equal(isLightThemePaletteId('monocle-newsprint'), true);
  assert.equal(isLightThemePaletteId('ios-liquid-glass'), true);
  assert.equal(isLightThemePaletteId('skeuomorph-atelier'), true);
  assert.equal(isLightThemePaletteId('notion-paper'), true);
  assert.equal(isLightThemePaletteId('switch-neon'), true);
  assert.equal(isLightThemePaletteId('airbnb-rausch'), true);
  assert.equal(isLightThemePaletteId('muji-linen'), true);
  assert.equal(isLightThemePaletteId('arc-daylight'), true);
  assert.equal(isLightThemePaletteId('emerald-ferry'), true);
  assert.equal(isLightThemePaletteId('matcha-ceramic'), true);
  assert.equal(isLightThemePaletteId('cobalt-blueprint'), true);
  assert.equal(isLightThemePaletteId('crimson-carbon'), false);
  assert.equal(isLightThemePaletteId('reframe-editorial'), false);
  assert.equal(isLightThemePaletteId('linear-obsidian'), false);
  assert.equal(isLightThemePaletteId('nothing-glyph'), false);
  assert.equal(isLightThemePaletteId('cowboy-nocturne'), false);
  assert.equal(isLightThemePaletteId('apple-titanium'), false);
  assert.equal(isLightThemePaletteId('jpl-mission'), false);
  assert.equal(isLightThemePaletteId('vercel-carbon'), false);
  assert.equal(isLightThemePaletteId('spotify-obsidian'), false);
  assert.equal(isLightThemePaletteId('leica-monochrome'), false);
  assert.equal(isLightThemePaletteId('espresso-brass'), false);
  assert.equal(isLightThemePaletteId('fjord-midnight'), false);

  const reframeVars = getThemePaletteCssVariables('reframe-editorial');
  assert.equal(reframeVars['--cockpit-canvas'], '#0F0F0E');
  assert.equal(reframeVars['--cockpit-accent'], '#FF521B');
  assert.equal(reframeVars['--theme-ink-primary'], '#EBE8E1');
  assert.equal(reframeVars['--theme-shadow-inset'], 'none');

  const cupertinoVars = getThemePaletteCssVariables('cupertino-glass');
  assert.equal(cupertinoVars['--cockpit-canvas'], '#EDF1F7');
  assert.equal(cupertinoVars['--cockpit-accent'], '#0071E3');
  assert.equal(cupertinoVars['--theme-ink-primary'], '#1D1D1F');
  assert.equal(cupertinoVars['--theme-shadow-inset'], 'none');

  const iosLiquidVars = getThemePaletteCssVariables('ios-liquid-glass');
  assert.equal(iosLiquidVars['--theme-shadow-inset'], 'none');
  assert.ok(iosLiquidVars['--theme-shadow-card'].includes('rgba(255, 255, 255, 0.92)'));

  const skeuomorphVars = getThemePaletteCssVariables('skeuomorph-atelier');
  assert.equal(isFlatArchitecturalPaletteId('skeuomorph-atelier'), false);
  assert.ok(skeuomorphVars['--theme-shadow-inset'].includes('inset '));
  assert.equal(skeuomorphVars['--theme-surface-chrome'], '#C2B39B');

  const leicaVars = getThemePaletteCssVariables('leica-monochrome');
  assert.equal(leicaVars['--cockpit-accent'], '#D91E2A');
  assert.equal(leicaVars['--theme-shadow-inset'], 'none');
  assert.equal(isFlatArchitecturalPaletteId('leica-monochrome'), true);

  const ferryVars = getThemePaletteCssVariables('emerald-ferry');
  assert.equal(ferryVars['--cockpit-accent'], '#0B6E4F');
  assert.equal(ferryVars['--theme-shadow-inset'], 'none');
  assert.equal(isFlatArchitecturalPaletteId('emerald-ferry'), true);

  assert.equal(resolveThemePaletteId('non-existent'), DEFAULT_THEME_PALETTE_ID);
});

test('getPaletteCtaTextColor and --theme-cta-ink guarantee high-contrast CTA text across dark and bright accents', () => {
  assert.equal(getPaletteCtaTextColor('porcelain-slate'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('polestar-gallery'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('linear-obsidian'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('nothing-glyph'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('cupertino-glass'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('stripe-alabaster'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('rivian-forest'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('ios-liquid-glass'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('skeuomorph-atelier'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('notion-paper'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('switch-neon'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('airbnb-rausch'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('leica-monochrome'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('muji-linen'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('arc-daylight'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('emerald-ferry'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('matcha-ceramic'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('cobalt-blueprint'), '#FFFFFF');
  assert.equal(getPaletteCtaTextColor('reframe-editorial'), '#111110');
  assert.equal(getPaletteCtaTextColor('braun-spec-paper'), '#111110');
  assert.equal(getPaletteCtaTextColor('cowboy-nocturne'), '#111110');
  assert.equal(getPaletteCtaTextColor('apple-titanium'), '#111110');
  assert.equal(getPaletteCtaTextColor('jpl-mission'), '#111110');
  assert.equal(getPaletteCtaTextColor('vercel-carbon'), '#111110');
  assert.equal(getPaletteCtaTextColor('spotify-obsidian'), '#111110');
  assert.equal(getPaletteCtaTextColor('espresso-brass'), '#111110');
  assert.equal(getPaletteCtaTextColor('fjord-midnight'), '#111110');

  // Custom bright override on a dark-accent palette switches CTA ink to dark charcoal
  assert.equal(getPaletteCtaTextColor('linear-obsidian', '#FACC15'), '#111110');
  assert.equal(getThemePaletteCssVariables('cowboy-nocturne')['--theme-cta-ink'], '#111110');
  assert.equal(getThemePaletteCssVariables('vercel-carbon')['--theme-cta-ink'], '#111110');
  assert.equal(getThemePaletteCssVariables('spotify-obsidian')['--theme-cta-ink'], '#111110');
  assert.equal(getThemePaletteCssVariables('espresso-brass')['--theme-cta-ink'], '#111110');
  assert.equal(getThemePaletteCssVariables('fjord-midnight')['--theme-cta-ink'], '#111110');
  assert.equal(getThemePaletteCssVariables('cupertino-glass')['--theme-cta-ink'], '#FFFFFF');
  assert.equal(getThemePaletteCssVariables('polestar-gallery')['--theme-cta-ink'], '#FFFFFF');
  assert.equal(getThemePaletteCssVariables('leica-monochrome')['--theme-cta-ink'], '#FFFFFF');
  assert.equal(getThemePaletteCssVariables('emerald-ferry')['--theme-cta-ink'], '#FFFFFF');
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

test('normalizeThemeCustomization enforces valid enums and modern non-flashy defaults', () => {
  assert.deepEqual(normalizeThemeCustomization(null), DEFAULT_THEME_CUSTOMIZATION);
  assert.equal(DEFAULT_THEME_CUSTOMIZATION.glowIntensity, 'off');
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

test('getThemePaletteCssVariables emits brushed silver metallic shadowed-inset tokens and dark matte tokens cleanly', () => {
  const lightVars = getThemePaletteCssVariables('porcelain-slate');
  assert.equal(lightVars['--theme-mode'], 'light');
  assert.equal(lightVars['--theme-ink-primary'], '#0F172A');
  assert.equal(lightVars['--cockpit-canvas'], '#BCC4CE');
  assert.equal(lightVars['--theme-surface-card'], '#CFD6DF');
  assert.equal(lightVars['--theme-surface-inset'], '#AAB3BF');
  assert.notEqual(lightVars['--theme-surface-card'], '#FFFFFF');
  assert.ok(lightVars['--theme-surface-raised'].startsWith('#'));
  assert.ok(lightVars['--theme-shadow-inset'].includes('inset'));
  assert.ok(lightVars['--theme-shadow-card'].includes('inset'));
  assert.ok(lightVars['--theme-shadow-control'].includes('inset'));
  assert.equal('--theme-grain-opacity' in lightVars, false);
  assert.equal('--theme-texture-dot' in lightVars, false);
  assert.equal(lightVars['--cockpit-glow-scale'], '0');
  assert.equal(lightVars['--cockpit-radius-card'], '14px');
  assert.equal(lightVars['--cockpit-radius-inset'], '10px');
  assert.equal(lightVars['--cockpit-radius-control'], '8px');

  const baseVars = getThemePaletteCssVariables('arctic-teal');
  assert.equal(baseVars['--theme-mode'], 'dark');
  assert.equal(baseVars['--theme-ink-primary'], '#F1F5F9');
  assert.equal(baseVars['--cockpit-accent'], '#0D9488');
  assert.equal(baseVars['--cockpit-glow-scale'], '0');
  assert.equal(baseVars['--cockpit-radius-card'], '14px');
  assert.equal(baseVars['--cockpit-radius-inset'], '10px');
  assert.equal(baseVars['--cockpit-radius-control'], '8px');

  const customizedVars = getThemePaletteCssVariables('arctic-teal', {
    accentOverride: '#FF5500',
    ecoOverride: '#22D3EE',
    surfaceContrast: 'crisp',
    cornerRadius: 'sharp',
    glowIntensity: 'subtle',
  });
  assert.equal(customizedVars['--cockpit-accent'], '#FF5500');
  assert.equal(customizedVars['--cockpit-accent-rgb'], '255, 85, 0');
  assert.notEqual(customizedVars['--cockpit-accent-hover'], '#FF5500');
  assert.equal(customizedVars['--cockpit-eco'], '#22D3EE');
  assert.equal(customizedVars['--cockpit-eco-rgb'], '34, 211, 238');
  assert.equal(customizedVars['--cockpit-border-alpha'], '0.19');
  assert.equal(customizedVars['--cockpit-glow-scale'], '1');
  assert.equal(customizedVars['--cockpit-radius-card'], '6px');
  assert.equal(customizedVars['--cockpit-radius-inset'], '5px');
  assert.equal(customizedVars['--cockpit-radius-control'], '4px');
});

test('inset and well shadows across all 26 palettes use flat architectural tokens or pure inward 360-degree cavity depth with zero bottom-only lines', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');

  const splitShadowLayers = (shadowValue: string): string[] => {
    const layers: string[] = [];
    let current = '';
    let depth = 0;
    for (const ch of shadowValue) {
      if (ch === '(') depth += 1;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) {
        layers.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) layers.push(current.trim());
    return layers;
  };

  for (const id of THEME_PALETTE_IDS) {
    const vars = getThemePaletteCssVariables(id);
    assert.ok(vars['--theme-border-inset'], `${id} must define --theme-border-inset`);
    assert.ok(vars['--theme-rim-highlight'], `${id} must define --theme-rim-highlight`);

    for (const token of ['--theme-shadow-inset', '--theme-shadow-well'] as const) {
      const val = vars[token];
      if (isFlatArchitecturalPaletteId(id)) {
        assert.equal(val, 'none', `${id} ${token} should emit flat 'none' shadow`);
        continue;
      }
      const layers = splitShadowLayers(val);
      assert.ok(layers.length >= 3, `${id} ${token} should use multi-layered inward cavity shadows`);
      for (const layer of layers) {
        assert.ok(
          layer.startsWith('inset '),
          `${id} ${token} must not contain any outer bottom shadow underneath inset fields: "${layer}"`,
        );
        assert.ok(
          !/inset\s+0(?:px)?\s+-\d/.test(layer),
          `${id} ${token} must not contain a bottom-only inner highlight line: "${layer}"`,
        );
      }
    }
  }

  const cssSource = await fs.readFile(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  for (const varName of ['--theme-shadow-inset', '--theme-shadow-well']) {
    const match = new RegExp(`${varName}:\\s*([^;]+);`).exec(cssSource);
    assert.ok(match, `src/index.css must define ${varName}`);
    const layers = splitShadowLayers(match[1]);
    for (const layer of layers) {
      assert.ok(
        layer.startsWith('inset '),
        `src/index.css ${varName} fallback must not project an outer bottom line: "${layer}"`,
      );
      assert.ok(
        !/inset\s+0(?:px)?\s+-\d/.test(layer),
        `src/index.css ${varName} fallback must not project a bottom-only inner highlight line: "${layer}"`,
      );
    }
  }
});
