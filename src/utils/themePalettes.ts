export const THEME_PALETTE_IDS = [
  'crimson-carbon',
  'volt-cobalt',
  'emerald-eco',
  'amber-turbo',
  'titanium-ice',
  'stealth-violet',
  'sunset-copper',
  'arctic-teal',
  'lime-volt',
  'rose-laser',
  'gold-motorsport',
  'pacific-slate',
  'midnight-indigo',
  'obsidian-mono',
] as const;

export type ThemePaletteId = (typeof THEME_PALETTE_IDS)[number];

export const DEFAULT_THEME_PALETTE_ID: ThemePaletteId = 'crimson-carbon';

export type ThemePaletteGroup = 'Signature' | 'Pacific NW' | 'Motorsport' | 'Neon & Night' | 'Stealth';

export const THEME_SURFACE_CONTRASTS = ['deep', 'balanced', 'crisp'] as const;
export type ThemeSurfaceContrast = (typeof THEME_SURFACE_CONTRASTS)[number];

export const THEME_CORNER_RADII = ['sharp', 'balanced', 'rounded'] as const;
export type ThemeCornerRadius = (typeof THEME_CORNER_RADII)[number];

export const THEME_GLOW_INTENSITIES = ['off', 'subtle', 'vivid'] as const;
export type ThemeGlowIntensity = (typeof THEME_GLOW_INTENSITIES)[number];

export interface ThemeCustomization {
  accentOverride: string;
  ecoOverride: string;
  surfaceContrast: ThemeSurfaceContrast;
  cornerRadius: ThemeCornerRadius;
  glowIntensity: ThemeGlowIntensity;
}

export const DEFAULT_THEME_CUSTOMIZATION: ThemeCustomization = {
  accentOverride: '',
  ecoOverride: '',
  surfaceContrast: 'balanced',
  cornerRadius: 'balanced',
  glowIntensity: 'subtle',
};

export const QUICK_ACCENT_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Crimson', hex: '#E8452C' },
  { label: 'Signal Orange', hex: '#F97316' },
  { label: 'Champagne Gold', hex: '#EAB308' },
  { label: 'Acid Lime', hex: '#84CC16' },
  { label: 'Emerald', hex: '#10B981' },
  { label: 'Arctic Teal', hex: '#14B8A6' },
  { label: 'Sky Cyan', hex: '#0EA5E9' },
  { label: 'Volt Cobalt', hex: '#3B82F6' },
  { label: 'Electric Indigo', hex: '#6366F1' },
  { label: 'Ultraviolet', hex: '#8B5CF6' },
  { label: 'Laser Rose', hex: '#EC4899' },
  { label: 'Machined Silver', hex: '#CBD5E1' },
];

export interface ThemePaletteDefinition {
  id: ThemePaletteId;
  name: string;
  group: ThemePaletteGroup;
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
    group: 'Signature',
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
    group: 'Signature',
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
    group: 'Pacific NW',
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
    group: 'Motorsport',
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
    group: 'Pacific NW',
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
    group: 'Neon & Night',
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
  {
    id: 'sunset-copper',
    name: 'Sunset Copper',
    group: 'Motorsport',
    subtitle: 'Brushed bronze-charcoal chassis with warm anodized copper accents and ivory glass.',
    canvas: '#0C0807',
    canvasElevated: '#17100E',
    navBg: 'rgba(12, 8, 7, 0.92)',
    bezelTop: '#261A16',
    bezelMid: '#18100E',
    bezelBot: '#100B09',
    lcdTop: '#18100D',
    lcdMid: '#0A0605',
    lcdBot: '#120C09',
    lcdSheenRgb: '253, 186, 116',
    lcdGlowRgb: '254, 215, 170',
    panelTop: '#1D1411',
    panelBot: '#130D0B',
    accent: '#C2592A',
    accentHover: '#A9491E',
    accentSoft: '#F08C5C',
    accentRgb: '194, 89, 42',
    eco: '#4ADE80',
    ecoRgb: '74, 222, 128',
    swatches: ['#0C0807', '#261A16', '#C2592A', '#F08C5C'],
  },
  {
    id: 'arctic-teal',
    name: 'Arctic Teal',
    group: 'Pacific NW',
    subtitle: 'Deep Puget Sound marine slate with crisp turquoise ring and glacier-aqua readout.',
    canvas: '#050C0E',
    canvasElevated: '#0B171B',
    navBg: 'rgba(5, 12, 14, 0.92)',
    bezelTop: '#12242A',
    bezelMid: '#0B171B',
    bezelBot: '#070F12',
    lcdTop: '#07181E',
    lcdMid: '#030B0E',
    lcdBot: '#061318',
    lcdSheenRgb: '45, 212, 191',
    lcdGlowRgb: '153, 246, 228',
    panelTop: '#0E1C21',
    panelBot: '#091317',
    accent: '#0D9488',
    accentHover: '#0F766E',
    accentSoft: '#2DD4BF',
    accentRgb: '13, 148, 136',
    eco: '#5EEAD4',
    ecoRgb: '94, 234, 212',
    swatches: ['#050C0E', '#12242A', '#0D9488', '#2DD4BF'],
  },
  {
    id: 'lime-volt',
    name: 'Lime Volt',
    group: 'Neon & Night',
    subtitle: 'Stealth carbon frame lit by high-visibility race-lime telemetry and phosphor glow.',
    canvas: '#070A06',
    canvasElevated: '#0F150D',
    navBg: 'rgba(7, 10, 6, 0.92)',
    bezelTop: '#1A2416',
    bezelMid: '#10160E',
    bezelBot: '#0A0E09',
    lcdTop: '#0E170B',
    lcdMid: '#050904',
    lcdBot: '#0B1209',
    lcdSheenRgb: '163, 230, 53',
    lcdGlowRgb: '217, 249, 157',
    panelTop: '#141B11',
    panelBot: '#0D120B',
    accent: '#65A30D',
    accentHover: '#4D7C0F',
    accentSoft: '#A3E635',
    accentRgb: '101, 163, 13',
    eco: '#84CC16',
    ecoRgb: '132, 204, 22',
    swatches: ['#070A06', '#1A2416', '#65A30D', '#A3E635'],
  },
  {
    id: 'rose-laser',
    name: 'Rose Laser',
    group: 'Neon & Night',
    subtitle: 'Midnight obsidian cockpit with laser-crimson magenta accent and soft rose ice.',
    canvas: '#0C060B',
    canvasElevated: '#170C15',
    navBg: 'rgba(12, 6, 11, 0.92)',
    bezelTop: '#261423',
    bezelMid: '#180D16',
    bezelBot: '#10080F',
    lcdTop: '#180A16',
    lcdMid: '#0A0409',
    lcdBot: '#120810',
    lcdSheenRgb: '244, 114, 182',
    lcdGlowRgb: '251, 207, 232',
    panelTop: '#1D101B',
    panelBot: '#130A12',
    accent: '#DB2777',
    accentHover: '#BE185D',
    accentSoft: '#F472B6',
    accentRgb: '219, 39, 119',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0C060B', '#261423', '#DB2777', '#F472B6'],
  },
  {
    id: 'gold-motorsport',
    name: 'Gold Motorsport',
    group: 'Motorsport',
    subtitle: 'Endurance matte-black bezel with satin championship gold ring and warm amber readout.',
    canvas: '#0A0905',
    canvasElevated: '#14120B',
    navBg: 'rgba(10, 9, 5, 0.92)',
    bezelTop: '#231F14',
    bezelMid: '#16130C',
    bezelBot: '#0E0C08',
    lcdTop: '#161209',
    lcdMid: '#080703',
    lcdBot: '#110E07',
    lcdSheenRgb: '250, 204, 21',
    lcdGlowRgb: '254, 240, 138',
    panelTop: '#1B170F',
    panelBot: '#120F0A',
    accent: '#CA8A04',
    accentHover: '#A16207',
    accentSoft: '#FACC15',
    accentRgb: '202, 138, 4',
    eco: '#4ADE80',
    ecoRgb: '74, 222, 128',
    swatches: ['#0A0905', '#231F14', '#CA8A04', '#FACC15'],
  },
  {
    id: 'pacific-slate',
    name: 'Pacific Slate',
    group: 'Pacific NW',
    subtitle: 'Rain-soaked Seattle steel slate housing with understated blue-grey cockpit highlights.',
    canvas: '#080B10',
    canvasElevated: '#111722',
    navBg: 'rgba(8, 11, 16, 0.92)',
    bezelTop: '#1E2736',
    bezelMid: '#141B26',
    bezelBot: '#0D121A',
    lcdTop: '#0E1623',
    lcdMid: '#060A10',
    lcdBot: '#0B111C',
    lcdSheenRgb: '148, 163, 184',
    lcdGlowRgb: '203, 213, 225',
    panelTop: '#17202D',
    panelBot: '#101620',
    accent: '#4F7CAC',
    accentHover: '#3E6796',
    accentSoft: '#7FA9D6',
    accentRgb: '79, 124, 172',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#080B10', '#1E2736', '#4F7CAC', '#94A3B8'],
  },
  {
    id: 'midnight-indigo',
    name: 'Midnight Indigo',
    group: 'Signature',
    subtitle: 'Deep indigo-obsidian instrumentation with electric periwinkle ring and crisp white LCD.',
    canvas: '#060714',
    canvasElevated: '#0E1026',
    navBg: 'rgba(6, 7, 20, 0.92)',
    bezelTop: '#1A1E3D',
    bezelMid: '#101329',
    bezelBot: '#0A0C1C',
    lcdTop: '#0D1029',
    lcdMid: '#050612',
    lcdBot: '#0A0D20',
    lcdSheenRgb: '129, 140, 248',
    lcdGlowRgb: '199, 210, 254',
    panelTop: '#141833',
    panelBot: '#0D1023',
    accent: '#4F46E5',
    accentHover: '#4338CA',
    accentSoft: '#818CF8',
    accentRgb: '79, 70, 229',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#060714', '#1A1E3D', '#4F46E5', '#818CF8'],
  },
  {
    id: 'obsidian-mono',
    name: 'Obsidian Mono',
    group: 'Stealth',
    subtitle: 'Pure monochrome CNC aluminum and matte black carbon for distraction-free minimalism.',
    canvas: '#070708',
    canvasElevated: '#121215',
    navBg: 'rgba(7, 7, 8, 0.92)',
    bezelTop: '#222227',
    bezelMid: '#151519',
    bezelBot: '#0E0E11',
    lcdTop: '#121216',
    lcdMid: '#070709',
    lcdBot: '#0D0D10',
    lcdSheenRgb: '228, 228, 231',
    lcdGlowRgb: '244, 244, 245',
    panelTop: '#19191E',
    panelBot: '#111115',
    accent: '#71717A',
    accentHover: '#52525B',
    accentSoft: '#D4D4D8',
    accentRgb: '113, 113, 122',
    eco: '#4ADE80',
    ecoRgb: '74, 222, 128',
    swatches: ['#070708', '#222227', '#71717A', '#E4E4E7'],
  },
];

const HEX_6_RE = /^#([0-9a-fA-F]{6})$/;
const HEX_3_RE = /^#([0-9a-fA-F]{3})$/;

export function normalizeHexColor(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  if (HEX_6_RE.test(withHash)) {
    return withHash.toUpperCase();
  }
  const shortMatch = HEX_3_RE.exec(withHash);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return '';
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = normalizeHexColor(hex);
  if (!clean) return [232, 69, 44];
  const intVal = Number.parseInt(clean.slice(1), 16);
  return [(intVal >> 16) & 255, (intVal >> 8) & 255, intVal & 255];
}

export function hexToRgbString(hex: string): string {
  const [r, g, b] = hexToRgbTuple(hex);
  return `${r}, ${g}, ${b}`;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function rgbTupleToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((channel) => channel.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Mixes a hex color toward white (amount > 0) or black (amount < 0) by a fraction in [-1, 1].
 */
export function shiftHexBrightness(hex: string, amount: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  const clamped = Math.max(-1, Math.min(1, amount));
  if (clamped >= 0) {
    return rgbTupleToHex(
      r + (255 - r) * clamped,
      g + (255 - g) * clamped,
      b + (255 - b) * clamped,
    );
  }
  const keep = 1 + clamped;
  return rgbTupleToHex(r * keep, g * keep, b * keep);
}

export function isThemeSurfaceContrast(value: unknown): value is ThemeSurfaceContrast {
  return (
    typeof value === 'string' &&
    (THEME_SURFACE_CONTRASTS as readonly string[]).includes(value)
  );
}

export function isThemeCornerRadius(value: unknown): value is ThemeCornerRadius {
  return (
    typeof value === 'string' &&
    (THEME_CORNER_RADII as readonly string[]).includes(value)
  );
}

export function isThemeGlowIntensity(value: unknown): value is ThemeGlowIntensity {
  return (
    typeof value === 'string' &&
    (THEME_GLOW_INTENSITIES as readonly string[]).includes(value)
  );
}

export function normalizeThemeCustomization(raw: unknown): ThemeCustomization {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_THEME_CUSTOMIZATION };
  }
  const obj = raw as Record<string, unknown>;
  return {
    accentOverride: normalizeHexColor(obj.accentOverride),
    ecoOverride: normalizeHexColor(obj.ecoOverride),
    surfaceContrast: isThemeSurfaceContrast(obj.surfaceContrast)
      ? obj.surfaceContrast
      : DEFAULT_THEME_CUSTOMIZATION.surfaceContrast,
    cornerRadius: isThemeCornerRadius(obj.cornerRadius)
      ? obj.cornerRadius
      : DEFAULT_THEME_CUSTOMIZATION.cornerRadius,
    glowIntensity: isThemeGlowIntensity(obj.glowIntensity)
      ? obj.glowIntensity
      : DEFAULT_THEME_CUSTOMIZATION.glowIntensity,
  };
}

export function isDefaultThemeCustomization(custom: ThemeCustomization): boolean {
  return (
    custom.accentOverride === '' &&
    custom.ecoOverride === '' &&
    custom.surfaceContrast === DEFAULT_THEME_CUSTOMIZATION.surfaceContrast &&
    custom.cornerRadius === DEFAULT_THEME_CUSTOMIZATION.cornerRadius &&
    custom.glowIntensity === DEFAULT_THEME_CUSTOMIZATION.glowIntensity
  );
}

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

export function getThemePaletteCssVariables(
  value: unknown,
  customization?: unknown,
): Record<string, string> {
  const p = resolveThemePalette(value);
  const custom = normalizeThemeCustomization(customization);

  const hasAccentOverride = custom.accentOverride.length > 0;
  const accent = hasAccentOverride ? custom.accentOverride : p.accent;
  const accentHover = hasAccentOverride ? shiftHexBrightness(accent, -0.14) : p.accentHover;
  const accentSoft = hasAccentOverride ? shiftHexBrightness(accent, 0.28) : p.accentSoft;
  const accentRgb = hasAccentOverride ? hexToRgbString(accent) : p.accentRgb;

  const hasEcoOverride = custom.ecoOverride.length > 0;
  const eco = hasEcoOverride ? custom.ecoOverride : p.eco;
  const ecoRgb = hasEcoOverride ? hexToRgbString(eco) : p.ecoRgb;

  // Surface contrast tuning shifts bezel/panel elevation and rim hairline opacity
  const surfaceDelta =
    custom.surfaceContrast === 'deep'
      ? -0.22
      : custom.surfaceContrast === 'crisp'
        ? 0.08
        : 0;
  const canvas =
    custom.surfaceContrast === 'deep' ? shiftHexBrightness(p.canvas, -0.25) : p.canvas;
  const canvasElevated =
    surfaceDelta === 0 ? p.canvasElevated : shiftHexBrightness(p.canvasElevated, surfaceDelta);
  const bezelTop =
    surfaceDelta === 0 ? p.bezelTop : shiftHexBrightness(p.bezelTop, surfaceDelta);
  const bezelMid =
    surfaceDelta === 0 ? p.bezelMid : shiftHexBrightness(p.bezelMid, surfaceDelta);
  const bezelBot =
    surfaceDelta === 0 ? p.bezelBot : shiftHexBrightness(p.bezelBot, surfaceDelta);
  const panelTop =
    surfaceDelta === 0 ? p.panelTop : shiftHexBrightness(p.panelTop, surfaceDelta);
  const panelBot =
    surfaceDelta === 0 ? p.panelBot : shiftHexBrightness(p.panelBot, surfaceDelta);
  const borderAlpha =
    custom.surfaceContrast === 'deep'
      ? '0.07'
      : custom.surfaceContrast === 'crisp'
        ? '0.24'
        : '0.12';

  const glowScale =
    custom.glowIntensity === 'off'
      ? '0'
      : custom.glowIntensity === 'vivid'
        ? '1.85'
        : '1';

  const radiusCard =
    custom.cornerRadius === 'sharp'
      ? '8px'
      : custom.cornerRadius === 'rounded'
        ? '28px'
        : '20px';
  const radiusControl =
    custom.cornerRadius === 'sharp'
      ? '6px'
      : custom.cornerRadius === 'rounded'
        ? '18px'
        : '12px';

  return {
    '--cockpit-canvas': canvas,
    '--cockpit-canvas-elevated': canvasElevated,
    '--cockpit-nav-bg': p.navBg,
    '--cockpit-bezel-top': bezelTop,
    '--cockpit-bezel-mid': bezelMid,
    '--cockpit-bezel-bot': bezelBot,
    '--cockpit-lcd-top': p.lcdTop,
    '--cockpit-lcd-mid': p.lcdMid,
    '--cockpit-lcd-bot': p.lcdBot,
    '--cockpit-lcd-sheen-rgb': p.lcdSheenRgb,
    '--cockpit-lcd-glow-rgb': p.lcdGlowRgb,
    '--cockpit-panel-top': panelTop,
    '--cockpit-panel-bot': panelBot,
    '--cockpit-accent': accent,
    '--cockpit-accent-hover': accentHover,
    '--cockpit-accent-soft': accentSoft,
    '--cockpit-accent-rgb': accentRgb,
    '--cockpit-eco': eco,
    '--cockpit-eco-rgb': ecoRgb,
    '--cockpit-border-alpha': borderAlpha,
    '--cockpit-glow-scale': glowScale,
    '--cockpit-radius-card': radiusCard,
    '--cockpit-radius-control': radiusControl,
  };
}

export function applyThemePaletteToDocument(
  value: unknown,
  customization?: unknown,
): ThemePaletteDefinition {
  const palette = resolveThemePalette(value);
  const custom = normalizeThemeCustomization(customization);
  if (typeof document === 'undefined') {
    return palette;
  }

  const root = document.documentElement;
  root.dataset.palette = palette.id;
  root.dataset.surfaceContrast = custom.surfaceContrast;
  root.dataset.cornerRadius = custom.cornerRadius;
  root.dataset.glowIntensity = custom.glowIntensity;

  const vars = getThemePaletteCssVariables(palette.id, custom);
  for (const [key, val] of Object.entries(vars)) {
    root.style.setProperty(key, val);
  }

  const themeColorMeta = document.head.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', vars['--cockpit-canvas'] ?? palette.canvas);
  }

  return palette;
}
