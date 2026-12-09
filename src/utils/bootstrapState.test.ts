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

test('buildSsrPaletteStyleTag emits high-specificity :root[data-palette] CSS variables', () => {
  const tag = buildSsrPaletteStyleTag('titanium-ice');
  assert.ok(tag.includes(`id="${SSR_PALETTE_STYLE_ID}"`));
  assert.ok(tag.includes(':root[data-palette="titanium-ice"]'));
  assert.ok(tag.includes('--cockpit-accent:#0284C7'));
  assert.ok(tag.includes('--cockpit-canvas:#070B10'));
});

test('injectBootstrapIntoHtml stamps palette attribute, theme-color, style tag, and safe JSON payload idempotently', () => {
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

  assert.ok(once.includes('<html lang="en" class="scroll-smooth" data-palette="titanium-ice">'));
  assert.ok(once.includes('<meta name="theme-color" content="#070B10" />'));
  assert.ok(once.includes(`id="${SSR_PALETTE_STYLE_ID}"`));
  assert.ok(once.includes(`id="${BOOTSTRAP_SCRIPT_ID}" type="application/json"`));
  // Neutralizes script tag breakout inside serialized settings
  assert.equal(once.includes('</script><script>alert(1)'), false);
  assert.ok(once.includes('\\u003c/script\\u003e'));

  // Calling injectBootstrapIntoHtml a second time stays idempotent (single block & single data-palette)
  const twice = injectBootstrapIntoHtml(once, {
    siteSettings: { ...customSettings, colorPalette: 'emerald-eco' },
    services: SCOOTER_SERVICES,
    fromFirestore: true,
  });

  assert.equal((twice.match(/rcs-bootstrap-data/g) ?? []).length, 1);
  assert.equal((twice.match(/data-palette=/g) ?? []).length, 2); // html attr + CSS selector
  assert.ok(twice.includes('<html lang="en" class="scroll-smooth" data-palette="emerald-eco">'));
  assert.ok(twice.includes('--cockpit-accent:#059669'));
});

test('parseBootstrapPayload merges defaults safely and rejects malformed inputs', () => {
  assert.equal(parseBootstrapPayload(null), null);
  assert.equal(parseBootstrapPayload({}), null);

  const parsed = parseBootstrapPayload({
    siteSettings: {
      heroHeadline: 'Custom Headline',
      colorPalette: 'volt-cobalt',
    },
    services: [SCOOTER_SERVICES[0]],
    fromFirestore: true,
  });

  assert.ok(parsed);
  assert.equal(parsed.siteSettings.heroHeadline, 'Custom Headline');
  assert.equal(parsed.siteSettings.colorPalette, 'volt-cobalt');
  assert.equal(parsed.siteSettings.businessName, DEFAULT_SITE_SETTINGS.businessName);
  assert.equal(parsed.services.length, 1);
  assert.equal(parsed.fromFirestore, true);

  // Unknown palette falls back cleanly to default palette
  const invalidPalette = parseBootstrapPayload({
    siteSettings: { colorPalette: 'not-a-real-palette' },
    services: [],
    fromFirestore: false,
  });
  assert.ok(invalidPalette);
  assert.equal(invalidPalette.siteSettings.colorPalette, 'crimson-carbon');
  assert.equal(invalidPalette.services.length, SCOOTER_SERVICES.length);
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
