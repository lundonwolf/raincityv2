import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_SETTINGS, SCOOTER_SERVICES } from '../data/scooterData';
import {
  BOOTSTRAP_SCRIPT_ID,
  SSR_PALETTE_STYLE_ID,
  buildSsrPaletteStyleTag,
  injectBootstrapIntoHtml,
  parseBootstrapPayload,
} from './bootstrapState';
import { buildCustomDesignPreset } from './designPresets';

test('buildSsrPaletteStyleTag emits high-specificity :root[data-palette] CSS variables and honors themeCustomization', () => {
  const tag = buildSsrPaletteStyleTag('titanium-ice');
  assert.ok(tag.includes(`id="${SSR_PALETTE_STYLE_ID}"`));
  assert.ok(tag.includes(':root[data-palette="titanium-ice"]'));
  assert.ok(tag.includes('--cockpit-accent:#0284C7'));
  assert.ok(tag.includes('--cockpit-canvas:#070B10'));

  const customizedTag = buildSsrPaletteStyleTag('porcelain-slate', {
    accentOverride: '#1D4ED8',
    ecoOverride: '#047857',
    surfaceContrast: 'deep',
    cornerRadius: 'sharp',
    glowIntensity: 'subtle',
  });
  assert.ok(customizedTag.includes(':root[data-palette="porcelain-slate"]'));
  assert.ok(customizedTag.includes('--cockpit-accent:#1D4ED8'));
  assert.ok(customizedTag.includes('--cockpit-eco:#047857'));
});

test('injectBootstrapIntoHtml stamps palette, layout, corner-radius, surface-contrast, theme-color, style tag, and safe JSON payload idempotently', () => {
  const template = `<!doctype html>
<html lang="en" class="scroll-smooth">
  <head>
    <meta name="theme-color" content="#06080E" />
    <title>Rain City Scooter</title>
  </head>
  <body><div id="root"></div></body>
</html>`;

  const customSettings = {
    ...DEFAULT_SITE_SETTINGS,
    colorPalette: 'titanium-ice' as const,
    heroHeadline: "Seattle's only mobile scooter repair service </script><script>alert(1)</script>",
  };

  const once = injectBootstrapIntoHtml(template, {
    siteSettings: customSettings,
    services: SCOOTER_SERVICES,
    fromFirestore: true,
  });

  assert.ok(
    once.includes(
      '<html lang="en" class="scroll-smooth dark" data-palette="titanium-ice" data-theme-mode="dark" data-layout="cockpit">',
    ),
  );
  assert.ok(once.includes('<meta name="theme-color" content="#070B10" />'));
  assert.ok(once.includes(`id="${SSR_PALETTE_STYLE_ID}"`));
  assert.ok(once.includes(`id="${BOOTSTRAP_SCRIPT_ID}" type="application/json"`));
  // Neutralizes script tag breakout inside serialized settings
  assert.equal(once.includes('</script><script>alert(1)'), false);
  assert.ok(once.includes('\\u003c/script\\u003e'));

  // Non-balanced cornerRadius & surfaceContrast stamp data-corner-radius and data-surface-contrast on <html>
  const sharpDeepHtml = injectBootstrapIntoHtml(once, {
    siteSettings: {
      ...customSettings,
      colorPalette: 'porcelain-slate',
      themeCustomization: {
        accentOverride: '#1D4ED8',
        ecoOverride: '',
        surfaceContrast: 'deep',
        cornerRadius: 'sharp',
        glowIntensity: 'off',
      },
    },
    services: SCOOTER_SERVICES,
    fromFirestore: true,
  });
  assert.ok(sharpDeepHtml.includes('data-corner-radius="sharp"'));
  assert.ok(sharpDeepHtml.includes('data-surface-contrast="deep"'));
  assert.ok(sharpDeepHtml.includes('--cockpit-accent:#1D4ED8'));

  // Calling injectBootstrapIntoHtml again with balanced customization clears data-corner-radius and data-surface-contrast
  const twice = injectBootstrapIntoHtml(sharpDeepHtml, {
    siteSettings: { ...customSettings, colorPalette: 'porcelain-slate' },
    services: SCOOTER_SERVICES,
    fromFirestore: true,
  });

  assert.equal((twice.match(/rcs-bootstrap-data/g) ?? []).length, 1);
  assert.equal((twice.match(/data-palette=/g) ?? []).length, 2); // html attr + CSS selector
  assert.equal(twice.includes('data-corner-radius='), false);
  assert.equal(twice.includes('data-surface-contrast='), false);
  assert.ok(
    twice.includes(
      '<html lang="en" class="scroll-smooth" data-palette="porcelain-slate" data-theme-mode="light" data-layout="cockpit">',
    ),
  );
  assert.ok(twice.includes('--cockpit-accent:#D93829'));
  assert.ok(twice.includes('<meta name="theme-color" content="#BCC4CE" />'));

  // Calling with reframe-hk stamps data-layout="reframe-spatial" and #0F0F0E theme-color
  const reframeHtml = injectBootstrapIntoHtml(twice, {
    siteSettings: {
      ...customSettings,
      layoutArchitecture: 'reframe-spatial',
      activeDesignPresetId: 'reframe-hk',
      colorPalette: 'reframe-editorial',
    },
    services: SCOOTER_SERVICES,
    fromFirestore: true,
  });
  assert.ok(
    reframeHtml.includes(
      '<html lang="en" class="scroll-smooth dark" data-palette="reframe-editorial" data-theme-mode="dark" data-layout="reframe-spatial">',
    ),
  );
  assert.ok(reframeHtml.includes('<meta name="theme-color" content="#0F0F0E" />'));
});

test('parseBootstrapPayload merges defaults safely, round-trips customDesignPresets, and rejects malformed inputs', () => {
  assert.equal(parseBootstrapPayload(null), null);
  assert.equal(parseBootstrapPayload({}), null);

  const savedPreset = buildCustomDesignPreset({
    name: 'Night Shop Spatial',
    subtitle: 'Custom spatial workshop preset',
    layoutArchitecture: 'reframe-spatial',
    colorPalette: 'reframe-editorial',
    themeCustomization: DEFAULT_SITE_SETTINGS.themeCustomization,
    typography: DEFAULT_SITE_SETTINGS.typography,
    sortOrder: 3,
  });

  const parsed = parseBootstrapPayload({
    siteSettings: {
      heroHeadline: 'Custom Headline',
      colorPalette: 'volt-cobalt',
    },
    services: [SCOOTER_SERVICES[0]],
    customDesignPresets: [savedPreset, { invalid: true }],
    fromFirestore: true,
  });

  assert.ok(parsed);
  assert.equal(parsed.siteSettings.heroHeadline, 'Custom Headline');
  assert.equal(parsed.siteSettings.colorPalette, 'volt-cobalt');
  assert.equal(parsed.siteSettings.businessName, DEFAULT_SITE_SETTINGS.businessName);
  assert.equal(parsed.services.length, 1);
  assert.equal(parsed.customDesignPresets?.length, 1);
  assert.equal(parsed.customDesignPresets?.[0]?.name, 'Night Shop Spatial');
  assert.equal(parsed.customDesignPresets?.[0]?.layoutArchitecture, 'reframe-spatial');
  assert.equal(parsed.fromFirestore, true);

  // Unknown palette falls back cleanly to default palette
  const invalidPalette = parseBootstrapPayload({
    siteSettings: { colorPalette: 'not-a-real-palette' },
    services: [],
    fromFirestore: false,
  });
  assert.ok(invalidPalette);
  assert.equal(invalidPalette.siteSettings.colorPalette, 'porcelain-slate');
  assert.equal(invalidPalette.services.length, SCOOTER_SERVICES.length);
  assert.deepEqual(invalidPalette.customDesignPresets, []);
  assert.equal(invalidPalette.fromFirestore, false);
});

test('injectBootstrapIntoHtml injects SSR typography CSS variables and dynamic Google Font link when non-default fonts are used', () => {
  const template = `<!doctype html>
<html lang="en"><head><meta name="theme-color" content="#06080E" /></head><body></body></html>`;
  const html = injectBootstrapIntoHtml(template, {
    siteSettings: {
      ...DEFAULT_SITE_SETTINGS,
      typography: {
        ...DEFAULT_SITE_SETTINGS.typography,
        h1Font: 'orbitron',
        timeFont: 'share-tech-mono',
      },
    },
    services: SCOOTER_SERVICES,
    fromFirestore: true,
  });

  assert.ok(html.includes('id="rcs-ssr-typography"'));
  assert.ok(html.includes('--font-el-h1:"Orbitron"'));
  assert.ok(html.includes('--font-el-time:"Share Tech Mono"'));
  assert.ok(html.includes('id="rcs-dynamic-google-fonts"'));
  assert.ok(html.includes('Orbitron'));
  assert.ok(html.includes('Share+Tech+Mono'));
});

test('all admin backend panels, booking dialogs, and asset/font pickers use semantic theme tokens with zero hardcoded dark split-brain surfaces', () => {
  const componentsDir = path.resolve(process.cwd(), 'src/components');
  const entries = fs.readdirSync(componentsDir).filter(
    (file) =>
      file.endsWith('.tsx') &&
      (file.startsWith('Admin') ||
        file === 'BookingConfirmationModal.tsx' ||
        file === 'BookingMessagesPanel.tsx' ||
        file === 'ConfirmBookingEmailDialog.tsx' ||
        file === 'RescheduleReminderEmailDialog.tsx' ||
        file === 'ServerAssetPicker.tsx' ||
        file === 'ServerPdfPicker.tsx' ||
        file === 'FontDropdown.tsx' ||
        file === 'BlogEditorToolbar.tsx'),
  );

  assert.ok(entries.length >= 20, `Expected at least 20 admin/dialog component files, found ${entries.length}`);

  const bannedSplitBrainPattern =
    /\b(?:bg-\[#(?:131316|141418|101014|0A0C10|0B0C10|0B0B0E|070B12|13161E|0F1117|09090B|F4F4F0|ECECE7|F8F8F5)\]|text-\[#F4F4F0\])\b/;

  for (const file of entries) {
    const content = fs.readFileSync(path.join(componentsDir, file), 'utf8');
    const match = bannedSplitBrainPattern.exec(content);
    assert.equal(
      match,
      null,
      `Found hardcoded single-theme split-brain class "${match?.[0]}" in src/components/${file}`,
    );
  }
});

