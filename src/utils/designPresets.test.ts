import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_SITE_SETTINGS } from '../data/scooterData';
import {
  BUILT_IN_DESIGN_PRESETS,
  BUILT_IN_DESIGN_PRESET_IDS,
  DEFAULT_DESIGN_PRESET_ID,
  DEFAULT_LAYOUT_ARCHITECTURE,
  LAYOUT_ARCHITECTURES,
  applyDesignPresetToState,
  buildCustomDesignPreset,
  detectMatchingDesignPresetId,
  findDesignPresetById,
  formatDesignPresetShortLabel,
  getLayoutArchitectureMeta,
  isBuiltInDesignPresetId,
  mergeDesignPresets,
  normalizeCustomDesignPresetRecord,
  resolveDefaultPresetIdForPalette,
  resolveLayoutArchitectureId,
} from './designPresets';

test('BUILT_IN_DESIGN_PRESETS defines all 27 curated design presets and 27 layout architectures', () => {
  assert.equal(LAYOUT_ARCHITECTURES.length, 27);
  assert.equal(BUILT_IN_DESIGN_PRESETS.length, 27);
  assert.deepEqual(BUILT_IN_DESIGN_PRESET_IDS, [
    'silver-cockpit',
    'reframe-hk',
    'teenage-braun',
    'polestar-showroom',
    'linear-raycast',
    'nothing-tech',
    'cowboy-urban',
    'macos-cupertino',
    'rivian-adventure',
    'stripe-fintech',
    'apple-titanium',
    'swiss-international',
    'nasa-jpl',
    'aesop-editorial',
    'porsche-motorsport',
    'vercel-geist',
    'monocle-chronicle',
    'ios-liquid-glass',
    'skeuomorphic-studio',
    'spotify-encore',
    'notion-workspace',
    'nintendo-switch',
    'airbnb-belong',
    'leica-atelier',
    'muji-zen',
    'arc-workspace',
    'seattle-ferry',
  ]);
  assert.equal(DEFAULT_DESIGN_PRESET_ID, 'silver-cockpit');
  assert.equal(DEFAULT_LAYOUT_ARCHITECTURE, 'cockpit');

  const expectedPairs: Array<[string, string, string]> = [
    ['silver-cockpit', 'cockpit', 'porcelain-slate'],
    ['reframe-hk', 'reframe-spatial', 'reframe-editorial'],
    ['teenage-braun', 'braun-spec', 'braun-spec-paper'],
    ['polestar-showroom', 'polestar-gallery', 'polestar-gallery'],
    ['linear-raycast', 'linear-os', 'linear-obsidian'],
    ['nothing-tech', 'nothing-cad', 'nothing-glyph'],
    ['cowboy-urban', 'cowboy-noir', 'cowboy-nocturne'],
    ['macos-cupertino', 'macos-cupertino', 'cupertino-glass'],
    ['rivian-adventure', 'rivian-expedition', 'rivian-forest'],
    ['stripe-fintech', 'stripe-ledger', 'stripe-alabaster'],
    ['apple-titanium', 'apple-pro', 'apple-titanium'],
    ['swiss-international', 'swiss-poster', 'swiss-bauhaus'],
    ['nasa-jpl', 'nasa-telemetry', 'jpl-mission'],
    ['aesop-editorial', 'aesop-atelier', 'aesop-parchment'],
    ['porsche-motorsport', 'porsche-gt', 'porsche-chalk'],
    ['vercel-geist', 'vercel-mono', 'vercel-carbon'],
    ['monocle-chronicle', 'monocle-broadsheet', 'monocle-newsprint'],
    ['ios-liquid-glass', 'ios-glass', 'ios-liquid-glass'],
    ['skeuomorphic-studio', 'skeuomorph-leather', 'skeuomorph-atelier'],
    ['spotify-encore', 'spotify-encore', 'spotify-obsidian'],
    ['notion-workspace', 'notion-wiki', 'notion-paper'],
    ['nintendo-switch', 'switch-console', 'switch-neon'],
    ['airbnb-belong', 'airbnb-concierge', 'airbnb-rausch'],
    ['leica-atelier', 'leica-studio', 'leica-monochrome'],
    ['muji-zen', 'muji-calm', 'muji-linen'],
    ['arc-workspace', 'arc-studio', 'arc-daylight'],
    ['seattle-ferry', 'seattle-civic', 'emerald-ferry'],
  ];

  expectedPairs.forEach(([presetId, layoutId, paletteId], index) => {
    const preset = BUILT_IN_DESIGN_PRESETS[index];
    assert.equal(preset.id, presetId);
    assert.equal(preset.layoutArchitecture, layoutId);
    assert.equal(preset.colorPalette, paletteId);
    assert.equal(preset.builtIn, true);
    assert.equal(isBuiltInDesignPresetId(presetId), true);
    const expectedPrefix = `${String(index + 1).padStart(2, '0')} · `;
    assert.ok(formatDesignPresetShortLabel(preset, index).startsWith(expectedPrefix));
    assert.equal(getLayoutArchitectureMeta(preset.layoutArchitecture).id, layoutId);
    assert.equal(resolveDefaultPresetIdForPalette(paletteId), presetId);
    assert.equal(findDesignPresetById(presetId)?.id, presetId);
  });

  assert.equal(isBuiltInDesignPresetId('my-custom-theme'), false);
});

test('applyDesignPresetToState switches layout architecture, palette, customization, and typography atomically across all 27 presets', () => {
  let state = DEFAULT_SITE_SETTINGS;

  for (const preset of BUILT_IN_DESIGN_PRESETS) {
    state = applyDesignPresetToState(state, preset);
    assert.equal(state.activeDesignPresetId, preset.id);
    assert.equal(state.layoutArchitecture, preset.layoutArchitecture);
    assert.equal(state.colorPalette, preset.colorPalette);
    assert.equal(state.typography.h1Font, preset.typography.h1Font);
    assert.equal(state.typography.monoFont, preset.typography.monoFont);
    assert.equal(detectMatchingDesignPresetId(state), preset.id);
  }
});

test('buildCustomDesignPreset and mergeDesignPresets preserve all 27 built-in presets and sort custom saved presets', () => {
  const customA = buildCustomDesignPreset({
    id: 'seattle-night-spatial',
    name: 'Seattle Night Spatial',
    subtitle: 'macOS Cupertino layout with Arctic Teal palette',
    layoutArchitecture: 'macos-cupertino',
    colorPalette: 'arctic-teal',
    themeCustomization: {
      accentOverride: '#38BDF8',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'rounded',
      glowIntensity: 'off',
    },
    typography: DEFAULT_SITE_SETTINGS.typography,
    sortOrder: 28,
  });

  for (const reservedId of BUILT_IN_DESIGN_PRESET_IDS) {
    const spoofAttempt = normalizeCustomDesignPresetRecord({
      id: reservedId,
      name: 'Spoofed Built-In',
      layoutArchitecture: 'reframe-spatial',
      colorPalette: 'crimson-carbon',
    });
    assert.equal(spoofAttempt, null);
  }

  const merged = mergeDesignPresets([customA]);
  assert.equal(merged.length, 28);
  assert.equal(merged[0].id, 'silver-cockpit');
  assert.equal(merged[7].id, 'macos-cupertino');
  assert.equal(merged[17].id, 'ios-liquid-glass');
  assert.equal(merged[18].id, 'skeuomorphic-studio');
  assert.equal(merged[22].id, 'airbnb-belong');
  assert.equal(merged[26].id, 'seattle-ferry');
  assert.equal(merged[27].id, 'seattle-night-spatial');
  assert.equal(merged[27].layoutArchitecture, 'macos-cupertino');
  assert.equal(merged[27].colorPalette, 'arctic-teal');
  assert.equal(merged[27].themeCustomization.accentOverride, '#38BDF8');

  const appliedCustom = applyDesignPresetToState(DEFAULT_SITE_SETTINGS, merged[27]);
  assert.equal(detectMatchingDesignPresetId(appliedCustom, merged), 'seattle-night-spatial');
});

test('resolveLayoutArchitectureId infers matching architectural layout when palette is paired and layout is omitted', () => {
  assert.equal(resolveLayoutArchitectureId('cockpit', 'reframe-editorial'), 'cockpit');
  assert.equal(resolveLayoutArchitectureId('linear-os', 'porcelain-slate'), 'linear-os');
  assert.equal(resolveLayoutArchitectureId(undefined, 'reframe-editorial'), 'reframe-spatial');
  assert.equal(resolveLayoutArchitectureId(undefined, 'braun-spec-paper'), 'braun-spec');
  assert.equal(resolveLayoutArchitectureId(undefined, 'polestar-gallery'), 'polestar-gallery');
  assert.equal(resolveLayoutArchitectureId(undefined, 'linear-obsidian'), 'linear-os');
  assert.equal(resolveLayoutArchitectureId(undefined, 'nothing-glyph'), 'nothing-cad');
  assert.equal(resolveLayoutArchitectureId(undefined, 'cowboy-nocturne'), 'cowboy-noir');
  assert.equal(resolveLayoutArchitectureId(undefined, 'cupertino-glass'), 'macos-cupertino');
  assert.equal(resolveLayoutArchitectureId(undefined, 'rivian-forest'), 'rivian-expedition');
  assert.equal(resolveLayoutArchitectureId(undefined, 'stripe-alabaster'), 'stripe-ledger');
  assert.equal(resolveLayoutArchitectureId(undefined, 'apple-titanium'), 'apple-pro');
  assert.equal(resolveLayoutArchitectureId(undefined, 'swiss-bauhaus'), 'swiss-poster');
  assert.equal(resolveLayoutArchitectureId(undefined, 'jpl-mission'), 'nasa-telemetry');
  assert.equal(resolveLayoutArchitectureId(undefined, 'aesop-parchment'), 'aesop-atelier');
  assert.equal(resolveLayoutArchitectureId(undefined, 'porsche-chalk'), 'porsche-gt');
  assert.equal(resolveLayoutArchitectureId(undefined, 'vercel-carbon'), 'vercel-mono');
  assert.equal(resolveLayoutArchitectureId(undefined, 'monocle-newsprint'), 'monocle-broadsheet');
  assert.equal(resolveLayoutArchitectureId(undefined, 'ios-liquid-glass'), 'ios-glass');
  assert.equal(resolveLayoutArchitectureId(undefined, 'skeuomorph-atelier'), 'skeuomorph-leather');
  assert.equal(resolveLayoutArchitectureId(undefined, 'spotify-obsidian'), 'spotify-encore');
  assert.equal(resolveLayoutArchitectureId(undefined, 'notion-paper'), 'notion-wiki');
  assert.equal(resolveLayoutArchitectureId(undefined, 'switch-neon'), 'switch-console');
  assert.equal(resolveLayoutArchitectureId(undefined, 'airbnb-rausch'), 'airbnb-concierge');
  assert.equal(resolveLayoutArchitectureId(undefined, 'leica-monochrome'), 'leica-studio');
  assert.equal(resolveLayoutArchitectureId(undefined, 'muji-linen'), 'muji-calm');
  assert.equal(resolveLayoutArchitectureId(undefined, 'arc-daylight'), 'arc-studio');
  assert.equal(resolveLayoutArchitectureId(undefined, 'emerald-ferry'), 'seattle-civic');
  assert.equal(resolveLayoutArchitectureId('unknown-layout', 'porcelain-slate'), 'cockpit');
});
