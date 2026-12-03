export const THEME_PALETTE_IDS = [
  'crimson-carbon',
  'volt-cobalt',
  'emerald-eco',
  'amber-turbo',
  'titanium-ice',
  'stealth-violet',
] as const;

export type ThemePaletteId = (typeof THEME_PALETTE_IDS)[number];

export const DEFAULT_THEME_PALETTE_ID: ThemePaletteId = 'crimson-carbon';

export interface ThemePaletteDefinition {
  id: ThemePaletteId;
  name: string;
  subtitle: string;
  canvas: string;
  canvasElevated: string;
  navBg: string;
  bezelTop: string;
  bezelMid: string;
  bezelBot: string;
  lcdTop: string;
  lcdMid: string;
  lcdBot: string;
  lcdSheenRgb: string;
  lcdGlowRgb: string;
  panelTop: string;
  panelBot: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentRgb: string;
  eco: string;
  ecoRgb: string;
  swatches: [string, string, string, string];
}

export const THEME_PALETTES: readonly ThemePaletteDefinition[] = [
  {
    id: 'crimson-carbon',
    name: 'Crimson Carbon',
    subtitle: 'Matte carbon obsidian with anodized crimson ring and ice-white VA-LCD.',
    canvas: '#06080E',
    canvasElevated: '#0D1119',
    navBg: 'rgba(6, 8, 14, 0.92)',
    bezelTop: '#171C26',
    bezelMid: '#0E1219',
    bezelBot: '#0A0D13',
    lcdTop: '#090E18',
    lcdMid: '#04060B',
    lcdBot: '#070B13',
    lcdSheenRgb: '147, 197, 253',
    lcdGlowRgb: '147, 197, 253',
    panelTop: '#121620',
    panelBot: '#0D1017',
    accent: '#E8452C',
    accentHover: '#D53A22',
    accentSoft: '#FF6B57',
    accentRgb: '232, 69, 44',
    eco: '#4ADE80',
    ecoRgb: '34, 197, 94',
    swatches: ['#06080E', '#171C26', '#E8452C', '#4ADE80'],
  },
  {
    id: 'volt-cobalt',
    name: 'Volt Cobalt',
    subtitle: 'Midnight navy cluster with electric cobalt telemetry accent and ice LCD.',
    canvas: '#050914',
    canvasElevated: '#0B1222',
    navBg: 'rgba(5, 9, 20, 0.92)',
    bezelTop: '#141E30',
    bezelMid: '#0C1320',
    bezelBot: '#080D17',
    lcdTop: '#071022',
    lcdMid: '#030711',
    lcdBot: '#060D1A',
    lcdSheenRgb: '96, 165, 250',
    lcdGlowRgb: '125, 211, 252',
    panelTop: '#101829',
    panelBot: '#0B111E',
    accent: '#2563EB',
    accentHover: '#1D4ED8',
    accentSoft: '#60A5FA',
    accentRgb: '37, 99, 235',
    eco: '#34D399',
    ecoRgb: '16, 185, 129',
    swatches: ['#050914', '#141E30', '#2563EB', '#60A5FA'],
  },
  {
    id: 'emerald-eco',
    name: 'Pacific Emerald',
    subtitle: 'Deep evergreen obsidian inspired by Seattle rain rides and high-contrast mint.',
    canvas: '#050C0A',
    canvasElevated: '#0B1613',
    navBg: 'rgba(5, 12, 10, 0.92)',
    bezelTop: '#13221D',
    bezelMid: '#0B1512',
    bezelBot: '#070E0C',
    lcdTop: '#071612',
    lcdMid: '#030A08',
    lcdBot: '#06120E',
    lcdSheenRgb: '110, 231, 183',
    lcdGlowRgb: '167, 243, 208',
    panelTop: '#0F1B17',
    panelBot: '#0A1310',
    accent: '#059669',
    accentHover: '#047857',
    accentSoft: '#34D399',
    accentRgb: '5, 150, 105',
    eco: '#4ADE80',
    ecoRgb: '74, 222, 128',
    swatches: ['#050C0A', '#13221D', '#059669', '#34D399'],
  },
  {
    id: 'amber-turbo',
    name: 'Amber Turbo',
    subtitle: 'Warm graphite housing with motorsport burnt-amber ring and smoked amber LCD.',
    canvas: '#0B0907',
    canvasElevated: '#15120E',
    navBg: 'rgba(11, 9, 7, 0.92)',
    bezelTop: '#211C16',
    bezelMid: '#15120E',
    bezelBot: '#0F0C09',
    lcdTop: '#14100B',
    lcdMid: '#080604',
    lcdBot: '#100D09',
    lcdSheenRgb: '251, 191, 36',
    lcdGlowRgb: '253, 224, 71',
    panelTop: '#191511',
    panelBot: '#120F0C',
    accent: '#D95B16',
    accentHover: '#C24D0E',
    accentSoft: '#FB923C',
    accentRgb: '217, 91, 22',
    eco: '#4ADE80',
    ecoRgb: '34, 197, 94',
    swatches: ['#0B0907', '#211C16', '#D95B16', '#FB923C'],
  },
  {
    id: 'titanium-ice',
    name: 'Titanium Ice',
    subtitle: 'Cool machined titanium gunmetal with glacial sky-cyan illuminated display.',
    canvas: '#070B10',
    canvasElevated: '#0E151F',
    navBg: 'rgba(7, 11, 16, 0.92)',
    bezelTop: '#18212C',
    bezelMid: '#10161E',
    bezelBot: '#0A0F15',
    lcdTop: '#08131E',
    lcdMid: '#04090F',
    lcdBot: '#07101A',
    lcdSheenRgb: '56, 189, 248',
    lcdGlowRgb: '186, 230, 253',
    panelTop: '#131B24',
    panelBot: '#0D131A',
    accent: '#0284C7',
    accentHover: '#0369A1',
    accentSoft: '#38BDF8',
    accentRgb: '2, 132, 199',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#070B10', '#18212C', '#0284C7', '#38BDF8'],
  },
  {
    id: 'stealth-violet',
    name: 'Stealth Violet',
    subtitle: 'Dark anodized slate bezel paired with restrained ultraviolet night-mode trim.',
    canvas: '#08070F',
    canvasElevated: '#110F1E',
    navBg: 'rgba(8, 7, 15, 0.92)',
    bezelTop: '#1B182B',
    bezelMid: '#12101D',
    bezelBot: '#0C0A14',
    lcdTop: '#0D0A1B',
    lcdMid: '#05040C',
    lcdBot: '#0A0816',
    lcdSheenRgb: '196, 181, 253',
    lcdGlowRgb: '221, 214, 254',
    panelTop: '#161324',
    panelBot: '#100E1B',
    accent: '#7C3AED',
    accentHover: '#6D28D9',
    accentSoft: '#A78BFA',
    accentRgb: '124, 58, 237',
    eco: '#4ADE80',
    ecoRgb: '74, 222, 128',
    swatches: ['#08070F', '#1B182B', '#7C3AED', '#A78BFA'],
  },
];

export function isThemePaletteId(value: unknown): value is ThemePaletteId {
  return (
    typeof value === 'string' &&
    (THEME_PALETTE_IDS as readonly string[]).includes(value)
  );
}

export function resolveThemePaletteId(value: unknown): ThemePaletteId {
  return isThemePaletteId(value) ? value : DEFAULT_THEME_PALETTE_ID;
}

export function resolveThemePalette(value: unknown): ThemePaletteDefinition {
  const id = resolveThemePaletteId(value);
  return THEME_PALETTES.find((palette) => palette.id === id) ?? THEME_PALETTES[0];
}

export function getThemePaletteCssVariables(value: unknown): Record<string, string> {
  const p = resolveThemePalette(value);
  return {
    '--cockpit-canvas': p.canvas,
    '--cockpit-canvas-elevated': p.canvasElevated,
    '--cockpit-nav-bg': p.navBg,
    '--cockpit-bezel-top': p.bezelTop,
    '--cockpit-bezel-mid': p.bezelMid,
    '--cockpit-bezel-bot': p.bezelBot,
    '--cockpit-lcd-top': p.lcdTop,
    '--cockpit-lcd-mid': p.lcdMid,
    '--cockpit-lcd-bot': p.lcdBot,
    '--cockpit-lcd-sheen-rgb': p.lcdSheenRgb,
    '--cockpit-lcd-glow-rgb': p.lcdGlowRgb,
    '--cockpit-panel-top': p.panelTop,
    '--cockpit-panel-bot': p.panelBot,
    '--cockpit-accent': p.accent,
    '--cockpit-accent-hover': p.accentHover,
    '--cockpit-accent-soft': p.accentSoft,
    '--cockpit-accent-rgb': p.accentRgb,
    '--cockpit-eco': p.eco,
    '--cockpit-eco-rgb': p.ecoRgb,
  };
}

export function applyThemePaletteToDocument(value: unknown): ThemePaletteDefinition {
  const palette = resolveThemePalette(value);
  if (typeof document === 'undefined') {
    return palette;
  }

  const root = document.documentElement;
  root.dataset.palette = palette.id;

  const vars = getThemePaletteCssVariables(palette.id);
  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }

  const themeColorMeta = document.head.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', palette.canvas);
  }

  return palette;
}
