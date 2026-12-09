export const FONT_OPTION_IDS = [
  'oxanium',
  'orbitron',
  'doto',
  'chakra-petch',
  'audiowide',
  'share-tech-mono',
  'vt323',
  'silkscreen',
  'plus-jakarta-sans',
  'outfit',
  'manrope',
  'dm-sans',
  'rajdhani',
  'jetbrains-mono',
  'space-mono',
  'ibm-plex-mono',
] as const;

export type FontOptionId = (typeof FONT_OPTION_IDS)[number];

export type FontCategory = 'digital' | 'sans' | 'mono';

export interface FontOptionDefinition {
  id: FontOptionId;
  name: string;
  category: FontCategory;
  categoryLabel: string;
  vibe: string;
  cssFamily: string;
  googleFamilySpec: string;
  preloadedInIndexHtml?: boolean;
}

export const FONT_OPTIONS: readonly FontOptionDefinition[] = [
  {
    id: 'oxanium',
    name: 'Oxanium',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Angular cockpit display with sharp geometric cuts',
    cssFamily: '"Oxanium", "JetBrains Mono", sans-serif',
    googleFamilySpec: 'Oxanium:wght@400;500;600;700;800',
    preloadedInIndexHtml: true,
  },
  {
    id: 'orbitron',
    name: 'Orbitron',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Classic futuristic digital dashboard numerals & headings',
    cssFamily: '"Orbitron", "Oxanium", sans-serif',
    googleFamilySpec: 'Orbitron:wght@400;500;600;700;800',
  },
  {
    id: 'doto',
    name: 'Doto',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Luminous LED dot-matrix readout',
    cssFamily: '"Doto", "JetBrains Mono", monospace',
    googleFamilySpec: 'Doto:wght@400;500;600;700;800',
    preloadedInIndexHtml: true,
  },
  {
    id: 'chakra-petch',
    name: 'Chakra Petch',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Squared industrial cyber-tech lettering',
    cssFamily: '"Chakra Petch", "Oxanium", sans-serif',
    googleFamilySpec: 'Chakra+Petch:wght@400;500;600;700',
  },
  {
    id: 'audiowide',
    name: 'Audiowide',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Wide-stance techno display for bold titles & clocks',
    cssFamily: '"Audiowide", "Oxanium", sans-serif',
    googleFamilySpec: 'Audiowide',
  },
  {
    id: 'share-tech-mono',
    name: 'Share Tech Mono',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Crisp narrow digital instrument & clock readout',
    cssFamily: '"Share Tech Mono", "JetBrains Mono", monospace',
    googleFamilySpec: 'Share+Tech+Mono',
  },
  {
    id: 'vt323',
    name: 'VT323',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Retro CRT terminal pixel-matrix display',
    cssFamily: '"VT323", "JetBrains Mono", monospace',
    googleFamilySpec: 'VT323',
  },
  {
    id: 'silkscreen',
    name: 'Silkscreen',
    category: 'digital',
    categoryLabel: 'Digital / Display',
    vibe: 'Compact 8-bit micro-LED matrix lettering',
    cssFamily: '"Silkscreen", "JetBrains Mono", monospace',
    googleFamilySpec: 'Silkscreen:wght@400;700',
  },
  {
    id: 'plus-jakarta-sans',
    name: 'Plus Jakarta Sans',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Balanced geometric UI sans for crisp reading',
    cssFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Plus+Jakarta+Sans:wght@200;300;400;500;600;700',
    preloadedInIndexHtml: true,
  },
  {
    id: 'outfit',
    name: 'Outfit',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Sleek geometric sans with smooth contemporary curves',
    cssFamily: '"Outfit", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Outfit:wght@300;400;500;600;700',
  },
  {
    id: 'manrope',
    name: 'Manrope',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Precision semi-geometric sans for clean body copy',
    cssFamily: '"Manrope", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Manrope:wght@300;400;500;600;700',
  },
  {
    id: 'dm-sans',
    name: 'DM Sans',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Low-contrast minimalist sans built for dark surfaces',
    cssFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'DM+Sans:wght@300;400;500;600;700',
  },
  {
    id: 'rajdhani',
    name: 'Rajdhani',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Condensed technical sans with squared telemetry geometry',
    cssFamily: '"Rajdhani", "Oxanium", sans-serif',
    googleFamilySpec: 'Rajdhani:wght@400;500;600;700',
  },
  {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Precision developer mono for codes, specs & labels',
    cssFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'JetBrains+Mono:wght@300;400;500;600',
    preloadedInIndexHtml: true,
  },
  {
    id: 'space-mono',
    name: 'Space Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Expressive editorial monospace with retro hardware flair',
    cssFamily: '"Space Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Space+Mono:wght@400;700',
  },
  {
    id: 'ibm-plex-mono',
    name: 'IBM Plex Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Engineered industrial monospace for diagnostic tables',
    cssFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'IBM+Plex+Mono:wght@300;400;500;600',
  },
] as const;

export interface TypographySettings {
  h1Font: FontOptionId;
  h2Font: FontOptionId;
  h3Font: FontOptionId;
  h4Font: FontOptionId;
  paragraphFont: FontOptionId;
  timeFont: FontOptionId;
  brandFont: FontOptionId;
  monoFont: FontOptionId;
  buttonFont: FontOptionId;
}

export type TypographySlotKey = keyof TypographySettings;

export interface TypographyElementSlotMeta {
  key: TypographySlotKey;
  cssVar: string;
  label: string;
  selectorBadge: string;
  description: string;
  sampleText: string;
}

export const TYPOGRAPHY_ELEMENT_SLOTS: readonly TypographyElementSlotMeta[] = [
  {
    key: 'h1Font',
    cssVar: '--font-el-h1',
    label: 'Heading 1',
    selectorBadge: 'h1',
    description: 'Main hero & page headlines',
    sampleText: 'Mobile scooter repair at your door.',
  },
  {
    key: 'h2Font',
    cssVar: '--font-el-h2',
    label: 'Heading 2',
    selectorBadge: 'h2',
    description: 'Section headings & major panels',
    sampleText: 'Workshop Diagnostics & Pricing',
  },
  {
    key: 'h3Font',
    cssVar: '--font-el-h3',
    label: 'Heading 3',
    selectorBadge: 'h3',
    description: 'Card titles & feature headers',
    sampleText: 'Flat Tire & Inner Tube Swap',
  },
  {
    key: 'h4Font',
    cssVar: '--font-el-h4',
    label: 'Heading 4',
    selectorBadge: 'h4',
    description: 'Sub-headings & compact group headers',
    sampleText: 'Included Diagnostic Checks',
  },
  {
    key: 'paragraphFont',
    cssVar: '--font-el-paragraph',
    label: 'Paragraph & Body',
    selectorBadge: 'p · body',
    description: 'Body copy, descriptions & blog articles',
    sampleText:
      'Independent mobile electric scooter repair across Seattle. Zero travel fees, $45/hr labor, and a 30-day warranty.',
  },
  {
    key: 'timeFont',
    cssVar: '--font-el-time',
    label: 'Clock & Time',
    selectorBadge: '.font-time',
    description: 'Seattle live digital clock readout',
    sampleText: '09:42',
  },
  {
    key: 'brandFont',
    cssVar: '--font-el-brand',
    label: 'Brand Wordmark',
    selectorBadge: '.font-brand',
    description: 'Top navigation bar & footer brand title',
    sampleText: 'Rain City Scooter',
  },
  {
    key: 'monoFont',
    cssVar: '--font-el-mono',
    label: 'Mono & Error Codes',
    selectorBadge: '.font-mono',
    description: 'Error codes, telemetry badges & eyebrows',
    sampleText: 'ERR E14 · 48V CONTROLLER FAULT',
  },
  {
    key: 'buttonFont',
    cssVar: '--font-el-button',
    label: 'Buttons & Navigation',
    selectorBadge: 'button · nav',
    description: 'Primary CTAs, tabs & menu links',
    sampleText: 'Book Mobile Repair',
  },
] as const;

export const DEFAULT_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'oxanium',
  h2Font: 'oxanium',
  h3Font: 'oxanium',
  h4Font: 'oxanium',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'doto',
  brandFont: 'doto',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export interface TypographyPreset {
  id: string;
  name: string;
  tagline: string;
  settings: TypographySettings;
}

export const TYPOGRAPHY_PRESETS: readonly TypographyPreset[] = [
  {
    id: 'digital-cockpit',
    name: 'Digital Cockpit',
    tagline: 'Oxanium headings, LED dot-matrix clock & clean body copy',
    settings: { ...DEFAULT_TYPOGRAPHY_SETTINGS },
  },
  {
    id: 'cyber-gauge',
    name: 'Cyber Gauge',
    tagline: 'Orbitron display & clock with Chakra Petch sub-headings',
    settings: {
      h1Font: 'orbitron',
      h2Font: 'orbitron',
      h3Font: 'chakra-petch',
      h4Font: 'chakra-petch',
      paragraphFont: 'rajdhani',
      timeFont: 'orbitron',
      brandFont: 'orbitron',
      monoFont: 'share-tech-mono',
      buttonFont: 'chakra-petch',
    },
  },
  {
    id: 'led-matrix',
    name: 'LED Matrix',
    tagline: 'Doto LED titles & clock paired with crisp industrial headings',
    settings: {
      h1Font: 'doto',
      h2Font: 'chakra-petch',
      h3Font: 'chakra-petch',
      h4Font: 'oxanium',
      paragraphFont: 'plus-jakarta-sans',
      timeFont: 'doto',
      brandFont: 'doto',
      monoFont: 'jetbrains-mono',
      buttonFont: 'plus-jakarta-sans',
    },
  },
  {
    id: 'retro-terminal',
    name: 'Retro Terminal',
    tagline: 'Share Tech Mono display & clock with IBM Plex telemetry',
    settings: {
      h1Font: 'share-tech-mono',
      h2Font: 'share-tech-mono',
      h3Font: 'ibm-plex-mono',
      h4Font: 'ibm-plex-mono',
      paragraphFont: 'dm-sans',
      timeFont: 'vt323',
      brandFont: 'share-tech-mono',
      monoFont: 'ibm-plex-mono',
      buttonFont: 'space-mono',
    },
  },
  {
    id: 'clean-studio',
    name: 'Clean Studio',
    tagline: 'Outfit geometric headings with Manrope body & digital clock',
    settings: {
      h1Font: 'outfit',
      h2Font: 'outfit',
      h3Font: 'outfit',
      h4Font: 'outfit',
      paragraphFont: 'manrope',
      timeFont: 'oxanium',
      brandFont: 'doto',
      monoFont: 'jetbrains-mono',
      buttonFont: 'manrope',
    },
  },
] as const;

const FONT_OPTION_MAP: Record<FontOptionId, FontOptionDefinition> = FONT_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FontOptionId, FontOptionDefinition>,
);

const FONT_ID_SET = new Set<string>(FONT_OPTION_IDS);

export function isFontOptionId(value: unknown): value is FontOptionId {
  return typeof value === 'string' && FONT_ID_SET.has(value);
}

export function resolveFontOptionId(
  value: unknown,
  fallback: FontOptionId = 'oxanium',
): FontOptionId {
  return isFontOptionId(value) ? value : fallback;
}

export function resolveFontOption(
  value: unknown,
  fallback: FontOptionId = 'oxanium',
): FontOptionDefinition {
  return FONT_OPTION_MAP[resolveFontOptionId(value, fallback)];
}

export function normalizeTypographySettings(raw: unknown): TypographySettings {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    h1Font: resolveFontOptionId(source.h1Font, DEFAULT_TYPOGRAPHY_SETTINGS.h1Font),
    h2Font: resolveFontOptionId(source.h2Font, DEFAULT_TYPOGRAPHY_SETTINGS.h2Font),
    h3Font: resolveFontOptionId(source.h3Font, DEFAULT_TYPOGRAPHY_SETTINGS.h3Font),
    h4Font: resolveFontOptionId(source.h4Font, DEFAULT_TYPOGRAPHY_SETTINGS.h4Font),
    paragraphFont: resolveFontOptionId(
      source.paragraphFont,
      DEFAULT_TYPOGRAPHY_SETTINGS.paragraphFont,
    ),
    timeFont: resolveFontOptionId(source.timeFont, DEFAULT_TYPOGRAPHY_SETTINGS.timeFont),
    brandFont: resolveFontOptionId(source.brandFont, DEFAULT_TYPOGRAPHY_SETTINGS.brandFont),
    monoFont: resolveFontOptionId(source.monoFont, DEFAULT_TYPOGRAPHY_SETTINGS.monoFont),
    buttonFont: resolveFontOptionId(source.buttonFont, DEFAULT_TYPOGRAPHY_SETTINGS.buttonFont),
  };
}

export function getTypographyCssVariables(raw: unknown): Record<string, string> {
  const normalized = normalizeTypographySettings(raw);
  return {
    '--font-el-h1': FONT_OPTION_MAP[normalized.h1Font].cssFamily,
    '--font-el-h2': FONT_OPTION_MAP[normalized.h2Font].cssFamily,
    '--font-el-h3': FONT_OPTION_MAP[normalized.h3Font].cssFamily,
    '--font-el-h4': FONT_OPTION_MAP[normalized.h4Font].cssFamily,
    '--font-el-paragraph': FONT_OPTION_MAP[normalized.paragraphFont].cssFamily,
    '--font-el-time': FONT_OPTION_MAP[normalized.timeFont].cssFamily,
    '--font-el-brand': FONT_OPTION_MAP[normalized.brandFont].cssFamily,
    '--font-el-mono': FONT_OPTION_MAP[normalized.monoFont].cssFamily,
    '--font-el-button': FONT_OPTION_MAP[normalized.buttonFont].cssFamily,
  };
}

export function buildGoogleFontsStylesheetUrl(
  fontIds: readonly FontOptionId[],
  options?: { includePreloaded?: boolean },
): string | null {
  const includePreloaded = options?.includePreloaded ?? false;
  const specs: string[] = [];
  const seen = new Set<FontOptionId>();

  for (const id of fontIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const def = FONT_OPTION_MAP[id];
    if (!def) continue;
    if (!includePreloaded && def.preloadedInIndexHtml) continue;
    specs.push(`family=${def.googleFamilySpec}`);
  }

  if (specs.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${specs.join('&')}&display=swap`;
}

export function getExtraGoogleFontsUrlForTypography(raw: unknown): string | null {
  const normalized = normalizeTypographySettings(raw);
  const usedIds: FontOptionId[] = [
    normalized.h1Font,
    normalized.h2Font,
    normalized.h3Font,
    normalized.h4Font,
    normalized.paragraphFont,
    normalized.timeFont,
    normalized.brandFont,
    normalized.monoFont,
    normalized.buttonFont,
  ];
  return buildGoogleFontsStylesheetUrl(usedIds, { includePreloaded: false });
}

const DYNAMIC_FONTS_LINK_ID = 'rcs-dynamic-google-fonts';
const PREVIEW_ALL_FONTS_LINK_ID = 'rcs-admin-preview-fonts';

export function ensureGoogleFontsLoaded(fontIds: readonly FontOptionId[]): void {
  if (typeof document === 'undefined') return;
  const url = buildGoogleFontsStylesheetUrl(fontIds, { includePreloaded: false });
  const existing = document.getElementById(DYNAMIC_FONTS_LINK_ID) as HTMLLinkElement | null;
  if (!url) {
    return;
  }
  if (existing) {
    if (existing.href !== url) {
      existing.href = url;
    }
    return;
  }
  const link = document.createElement('link');
  link.id = DYNAMIC_FONTS_LINK_ID;
  link.rel = 'stylesheet';
  link.href = url;
  document.head.appendChild(link);
}

export function loadAllFontOptionsForPreview(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(PREVIEW_ALL_FONTS_LINK_ID)) return;
  const url = buildGoogleFontsStylesheetUrl(FONT_OPTION_IDS, { includePreloaded: false });
  if (!url) return;
  const link = document.createElement('link');
  link.id = PREVIEW_ALL_FONTS_LINK_ID;
  link.rel = 'stylesheet';
  link.href = url;
  document.head.appendChild(link);
}

export function applyTypographyToDocument(raw: unknown): TypographySettings {
  const normalized = normalizeTypographySettings(raw);
  if (typeof document === 'undefined') {
    return normalized;
  }
  const root = document.documentElement;
  const vars = getTypographyCssVariables(normalized);
  for (const [prop, val] of Object.entries(vars)) {
    root.style.setProperty(prop, val);
  }
  ensureGoogleFontsLoaded([
    normalized.h1Font,
    normalized.h2Font,
    normalized.h3Font,
    normalized.h4Font,
    normalized.paragraphFont,
    normalized.timeFont,
    normalized.brandFont,
    normalized.monoFont,
    normalized.buttonFont,
  ]);
  return normalized;
}
