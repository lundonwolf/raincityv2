export const THEME_PALETTE_IDS = [
  'porcelain-slate',
  'alabaster-cobalt',
  'warm-stone',
  'nordic-pine',
  'glacier-steel',
  'gallery-bronze',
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
  'reframe-editorial',
  'braun-spec-paper',
  'polestar-gallery',
  'linear-obsidian',
  'nothing-glyph',
  'cowboy-nocturne',
  'cupertino-glass',
  'rivian-forest',
  'stripe-alabaster',
  'apple-titanium',
  'swiss-bauhaus',
  'jpl-mission',
  'aesop-parchment',
  'porsche-chalk',
  'vercel-carbon',
  'monocle-newsprint',
  'ios-liquid-glass',
  'skeuomorph-atelier',
  'spotify-obsidian',
  'notion-paper',
  'switch-neon',
  'airbnb-rausch',
  'leica-monochrome',
  'muji-linen',
  'arc-daylight',
  'emerald-ferry',
  'matcha-ceramic',
  'cobalt-blueprint',
  'espresso-brass',
  'fjord-midnight',
] as const;

export type ThemePaletteId = (typeof THEME_PALETTE_IDS)[number];

export const FLAT_ARCHITECTURAL_PALETTE_IDS: readonly ThemePaletteId[] = [
  'reframe-editorial',
  'braun-spec-paper',
  'polestar-gallery',
  'linear-obsidian',
  'nothing-glyph',
  'cowboy-nocturne',
  'cupertino-glass',
  'rivian-forest',
  'stripe-alabaster',
  'apple-titanium',
  'swiss-bauhaus',
  'jpl-mission',
  'aesop-parchment',
  'porsche-chalk',
  'vercel-carbon',
  'monocle-newsprint',
  'ios-liquid-glass',
  'spotify-obsidian',
  'notion-paper',
  'switch-neon',
  'airbnb-rausch',
  'leica-monochrome',
  'muji-linen',
  'arc-daylight',
  'emerald-ferry',
  'matcha-ceramic',
  'cobalt-blueprint',
  'espresso-brass',
  'fjord-midnight',
] as const;

export type ThemeMode = 'light' | 'dark';

export const DEFAULT_THEME_PALETTE_ID: ThemePaletteId = 'porcelain-slate';

export type ThemePaletteGroup =
  | 'White & Light'
  | 'Signature'
  | 'Pacific NW'
  | 'Motorsport'
  | 'Neon & Night'
  | 'Stealth';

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
  glowIntensity: 'off',
};

export const QUICK_ACCENT_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Vermilion', hex: '#D93829' },
  { label: 'Precision Cobalt', hex: '#1D4ED8' },
  { label: 'Graphite Ink', hex: '#18181B' },
  { label: 'Evergreen Pine', hex: '#047857' },
  { label: 'Marine Steel', hex: '#0369A1' },
  { label: 'Brushed Bronze', hex: '#9A5B13' },
  { label: 'Arctic Teal', hex: '#0D9488' },
  { label: 'Signal Orange', hex: '#D95B16' },
  { label: 'Deep Indigo', hex: '#4338CA' },
  { label: 'Slate Blue', hex: '#4F7CAC' },
  { label: 'Muted Violet', hex: '#6D28D9' },
  { label: 'Rose', hex: '#BE185D' },
];

export interface ThemePaletteDefinition {
  id: ThemePaletteId;
  name: string;
  mode: ThemeMode;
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
  // ── Brushed Silver Metallic & Architectural Light Palettes (Deep Insets) ───
  {
    id: 'porcelain-slate',
    name: 'Brushed Silver & Vermilion',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Anodized brushed silver-aluminum housings with milled gunmetal-silver insets and vermilion accents.',
    canvas: '#BCC4CE',
    canvasElevated: '#CFD6DF',
    navBg: 'rgba(210, 217, 226, 0.88)',
    bezelTop: '#DEE4EC',
    bezelMid: '#CCD3DC',
    bezelBot: '#BDC6D1',
    lcdTop: '#AAB3BF',
    lcdMid: '#9DA7B4',
    lcdBot: '#B5BEC9',
    lcdSheenRgb: '15, 23, 42',
    lcdGlowRgb: '15, 23, 42',
    panelTop: '#CFD6DF',
    panelBot: '#C1C9D4',
    accent: '#D93829',
    accentHover: '#BF2C1E',
    accentSoft: '#B4281B',
    accentRgb: '217, 56, 41',
    eco: '#066A4E',
    ecoRgb: '6, 106, 78',
    swatches: ['#DEE4EC', '#AAB3BF', '#0F172A', '#D93829'],
  },
  {
    id: 'alabaster-cobalt',
    name: 'Machined Silver & Cobalt',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Brushed platinum-silver housings with deep steel-slate inset wells and precision cobalt blue.',
    canvas: '#BBC5D2',
    canvasElevated: '#CED7E3',
    navBg: 'rgba(208, 217, 229, 0.88)',
    bezelTop: '#DDE4EE',
    bezelMid: '#CBD4E0',
    bezelBot: '#BCC7D5',
    lcdTop: '#A8B4C4',
    lcdMid: '#9BA9BB',
    lcdBot: '#B3BFCE',
    lcdSheenRgb: '30, 64, 175',
    lcdGlowRgb: '30, 64, 175',
    panelTop: '#CED7E3',
    panelBot: '#C0CAD8',
    accent: '#1D4ED8',
    accentHover: '#1E40AF',
    accentSoft: '#1E3A8A',
    accentRgb: '29, 78, 216',
    eco: '#066A4E',
    ecoRgb: '6, 106, 78',
    swatches: ['#DDE4EE', '#A8B4C4', '#0F172A', '#1D4ED8'],
  },
  {
    id: 'warm-stone',
    name: 'Warm Stone & Graphite',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Deep earthy limestone-beige cards with carved taupe wells and matte graphite controls.',
    canvas: '#C2B8A8',
    canvasElevated: '#D1C7B7',
    navBg: 'rgba(211, 201, 185, 0.9)',
    bezelTop: '#D6CEBF',
    bezelMid: '#CCC2B2',
    bezelBot: '#C4B9A8',
    lcdTop: '#B0A594',
    lcdMid: '#A49886',
    lcdBot: '#B9AF9E',
    lcdSheenRgb: '28, 24, 21',
    lcdGlowRgb: '28, 24, 21',
    panelTop: '#D1C7B7',
    panelBot: '#C6BCAB',
    accent: '#1F1B18',
    accentHover: '#2E2924',
    accentSoft: '#1F1B18',
    accentRgb: '31, 27, 24',
    eco: '#066A4E',
    ecoRgb: '6, 106, 78',
    swatches: ['#D1C7B7', '#B0A594', '#4F463D', '#1F1B18'],
  },
  {
    id: 'nordic-pine',
    name: 'Pacific Lichen & Pine',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Darkened sage-ash panels over deep moss-slate inset trays with evergreen accents.',
    canvas: '#C4CEC9',
    canvasElevated: '#D5DED9',
    navBg: 'rgba(213, 222, 217, 0.9)',
    bezelTop: '#DAE2DD',
    bezelMid: '#D0D9D4',
    bezelBot: '#C8D2CC',
    lcdTop: '#B4C1BB',
    lcdMid: '#A8B6AF',
    lcdBot: '#BDCAC4',
    lcdSheenRgb: '6, 95, 70',
    lcdGlowRgb: '6, 95, 70',
    panelTop: '#D5DED9',
    panelBot: '#CAD4CE',
    accent: '#047857',
    accentHover: '#065F46',
    accentSoft: '#065F46',
    accentRgb: '4, 120, 87',
    eco: '#047857',
    ecoRgb: '4, 120, 87',
    swatches: ['#D5DED9', '#B4C1BB', '#0F172A', '#047857'],
  },
  {
    id: 'glacier-steel',
    name: 'Anodized Steel & Marine',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Satin brushed steel-silver panels over milled marine-slate wells with steel-blue accents.',
    canvas: '#B9C3CE',
    canvasElevated: '#CCD5E0',
    navBg: 'rgba(206, 215, 226, 0.88)',
    bezelTop: '#DCE3ED',
    bezelMid: '#C9D2DD',
    bezelBot: '#BAC4D1',
    lcdTop: '#A6B2C0',
    lcdMid: '#99A6B6',
    lcdBot: '#B1BCC9',
    lcdSheenRgb: '3, 105, 161',
    lcdGlowRgb: '3, 105, 161',
    panelTop: '#CCD5E0',
    panelBot: '#BEC8D5',
    accent: '#0369A1',
    accentHover: '#075985',
    accentSoft: '#075985',
    accentRgb: '3, 105, 161',
    eco: '#0F766E',
    ecoRgb: '15, 118, 110',
    swatches: ['#DCE3ED', '#A6B2C0', '#0F172A', '#0369A1'],
  },
  {
    id: 'gallery-bronze',
    name: 'Travertine & Bronze',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Darkened warm travertine-beige housings with deep sandstone insets and brushed bronze trim.',
    canvas: '#C7BCAA',
    canvasElevated: '#D6CBB8',
    navBg: 'rgba(214, 203, 184, 0.9)',
    bezelTop: '#DBD1BF',
    bezelMid: '#D1C5B2',
    bezelBot: '#C9BCA8',
    lcdTop: '#B5A894',
    lcdMid: '#A99B86',
    lcdBot: '#BEB29E',
    lcdSheenRgb: '124, 65, 12',
    lcdGlowRgb: '124, 65, 12',
    panelTop: '#D6CBB8',
    panelBot: '#CBBFA9',
    accent: '#8C4F0F',
    accentHover: '#733F0A',
    accentSoft: '#78420B',
    accentRgb: '140, 79, 15',
    eco: '#066A4E',
    ecoRgb: '6, 106, 78',
    swatches: ['#D6CBB8', '#B5A894', '#1C1815', '#8C4F0F'],
  },
  {
    id: 'braun-spec-paper',
    name: 'Braun / TE Spec Paper',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Dieter Rams & Teenage Engineering matte technical paper (#EAE9E2), crisp 1px schematic borders, and surgical #FF5400 safety orange.',
    canvas: '#EAE9E2',
    canvasElevated: '#F4F3ED',
    navBg: 'rgba(244, 243, 237, 0.93)',
    bezelTop: '#F6F5F0',
    bezelMid: '#F2F1EB',
    bezelBot: '#ECEAE3',
    lcdTop: '#E2E0D8',
    lcdMid: '#DAD8CF',
    lcdBot: '#E6E4DC',
    lcdSheenRgb: '22, 22, 21',
    lcdGlowRgb: '255, 84, 0',
    panelTop: '#F4F3ED',
    panelBot: '#EEECE5',
    accent: '#FF5400',
    accentHover: '#E04800',
    accentSoft: '#C23B00',
    accentRgb: '255, 84, 0',
    eco: '#0F6E4F',
    ecoRgb: '15, 110, 79',
    swatches: ['#EAE9E2', '#F4F3ED', '#161615', '#FF5400'],
  },
  {
    id: 'polestar-gallery',
    name: 'Polestar Gallery Gray',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Austere Stockholm mobility showroom stages (#EFEFEF), crisp monochrome ink (#141414), and Swedish safety gold-orange (#C84B11) status indicators.',
    canvas: '#EFEFEF',
    canvasElevated: '#F8F8F7',
    navBg: 'rgba(248, 248, 247, 0.92)',
    bezelTop: '#FAFAFA',
    bezelMid: '#F6F6F5',
    bezelBot: '#F0F0EE',
    lcdTop: '#E6E6E4',
    lcdMid: '#DFDFDD',
    lcdBot: '#EAEAE8',
    lcdSheenRgb: '20, 20, 20',
    lcdGlowRgb: '200, 75, 17',
    panelTop: '#F8F8F7',
    panelBot: '#F2F2F0',
    accent: '#141414',
    accentHover: '#2B2B2B',
    accentSoft: '#141414',
    accentRgb: '20, 20, 20',
    eco: '#C84B11',
    ecoRgb: '200, 75, 17',
    swatches: ['#EFEFEF', '#F8F8F7', '#141414', '#C84B11'],
  },

  // ── Dark Matte Architectural Palettes ───────────────────────────────────────
  {
    id: 'crimson-carbon',
    name: 'Crimson Carbon',
    mode: 'dark',
    group: 'Signature',
    subtitle: 'Matte carbon slate with recessed obsidian wells and restrained crimson accents.',
    canvas: '#0B0E14',
    canvasElevated: '#121721',
    navBg: 'rgba(13, 17, 25, 0.9)',
    bezelTop: '#161B26',
    bezelMid: '#12161F',
    bezelBot: '#0E121A',
    lcdTop: '#0A0D14',
    lcdMid: '#070A0F',
    lcdBot: '#090C12',
    lcdSheenRgb: '148, 163, 184',
    lcdGlowRgb: '148, 163, 184',
    panelTop: '#141923',
    panelBot: '#10141D',
    accent: '#E8452C',
    accentHover: '#D53A22',
    accentSoft: '#FF7A68',
    accentRgb: '232, 69, 44',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0B0E14', '#161B26', '#E8452C', '#34D399'],
  },
  {
    id: 'volt-cobalt',
    name: 'Volt Cobalt',
    mode: 'dark',
    group: 'Signature',
    subtitle: 'Deep navy architectural surfaces with recessed dark wells and cobalt blue highlights.',
    canvas: '#0A0F1C',
    canvasElevated: '#11182B',
    navBg: 'rgba(11, 16, 29, 0.9)',
    bezelTop: '#151E32',
    bezelMid: '#101828',
    bezelBot: '#0C1220',
    lcdTop: '#080D19',
    lcdMid: '#060A13',
    lcdBot: '#070C17',
    lcdSheenRgb: '96, 165, 250',
    lcdGlowRgb: '125, 211, 252',
    panelTop: '#131B2E',
    panelBot: '#0E1524',
    accent: '#2563EB',
    accentHover: '#1D4ED8',
    accentSoft: '#60A5FA',
    accentRgb: '37, 99, 235',
    eco: '#34D399',
    ecoRgb: '16, 185, 129',
    swatches: ['#0A0F1C', '#151E32', '#2563EB', '#60A5FA'],
  },
  {
    id: 'emerald-eco',
    name: 'Pacific Emerald',
    mode: 'dark',
    group: 'Pacific NW',
    subtitle: 'Deep evergreen slate inspired by Seattle rain rides with clean emerald accents.',
    canvas: '#09110F',
    canvasElevated: '#101B18',
    navBg: 'rgba(10, 18, 16, 0.9)',
    bezelTop: '#14231F',
    bezelMid: '#0F1B18',
    bezelBot: '#0B1412',
    lcdTop: '#070E0C',
    lcdMid: '#050B09',
    lcdBot: '#070D0B',
    lcdSheenRgb: '110, 231, 183',
    lcdGlowRgb: '167, 243, 208',
    panelTop: '#12201C',
    panelBot: '#0D1815',
    accent: '#059669',
    accentHover: '#047857',
    accentSoft: '#34D399',
    accentRgb: '5, 150, 105',
    eco: '#4ADE80',
    ecoRgb: '74, 222, 128',
    swatches: ['#09110F', '#14231F', '#059669', '#34D399'],
  },
  {
    id: 'amber-turbo',
    name: 'Amber Turbo',
    mode: 'dark',
    group: 'Motorsport',
    subtitle: 'Warm matte graphite housing with recessed charcoal insets and burnt-amber trim.',
    canvas: '#0F0D0B',
    canvasElevated: '#181511',
    navBg: 'rgba(15, 13, 11, 0.9)',
    bezelTop: '#211C17',
    bezelMid: '#181410',
    bezelBot: '#120F0C',
    lcdTop: '#0C0A08',
    lcdMid: '#090706',
    lcdBot: '#0B0907',
    lcdSheenRgb: '251, 191, 36',
    lcdGlowRgb: '253, 224, 71',
    panelTop: '#1C1813',
    panelBot: '#15120E',
    accent: '#D95B16',
    accentHover: '#C24D0E',
    accentSoft: '#FB923C',
    accentRgb: '217, 91, 22',
    eco: '#34D399',
    ecoRgb: '34, 197, 94',
    swatches: ['#0F0D0B', '#211C17', '#D95B16', '#FB923C'],
  },
  {
    id: 'titanium-ice',
    name: 'Titanium Ice',
    mode: 'dark',
    group: 'Pacific NW',
    subtitle: 'Cool machined gunmetal panels with recessed slate wells and sky-blue highlights.',
    canvas: '#070B10',
    canvasElevated: '#0E151F',
    navBg: 'rgba(10, 15, 22, 0.9)',
    bezelTop: '#18212C',
    bezelMid: '#121922',
    bezelBot: '#0D131A',
    lcdTop: '#081018',
    lcdMid: '#050B11',
    lcdBot: '#070E16',
    lcdSheenRgb: '56, 189, 248',
    lcdGlowRgb: '186, 230, 253',
    panelTop: '#131B24',
    panelBot: '#0E151C',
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
    mode: 'dark',
    group: 'Neon & Night',
    subtitle: 'Muted charcoal-slate panels with shadowed insets and restrained violet-indigo trim.',
    canvas: '#0C0C14',
    canvasElevated: '#141422',
    navBg: 'rgba(14, 14, 24, 0.9)',
    bezelTop: '#1B1A2A',
    bezelMid: '#141320',
    bezelBot: '#0F0E19',
    lcdTop: '#0A0912',
    lcdMid: '#07070D',
    lcdBot: '#090810',
    lcdSheenRgb: '196, 181, 253',
    lcdGlowRgb: '221, 214, 254',
    panelTop: '#171625',
    panelBot: '#12111D',
    accent: '#6D28D9',
    accentHover: '#5B21B6',
    accentSoft: '#A78BFA',
    accentRgb: '109, 40, 217',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0C0C14', '#1B1A2A', '#6D28D9', '#A78BFA'],
  },
  {
    id: 'sunset-copper',
    name: 'Sunset Copper',
    mode: 'dark',
    group: 'Motorsport',
    subtitle: 'Brushed bronze-charcoal surfaces with warm copper accents and recessed wells.',
    canvas: '#0F0B0A',
    canvasElevated: '#181210',
    navBg: 'rgba(15, 11, 10, 0.9)',
    bezelTop: '#241A16',
    bezelMid: '#1A1210',
    bezelBot: '#130D0B',
    lcdTop: '#0D0908',
    lcdMid: '#090605',
    lcdBot: '#0B0807',
    lcdSheenRgb: '253, 186, 116',
    lcdGlowRgb: '254, 215, 170',
    panelTop: '#1E1512',
    panelBot: '#150F0D',
    accent: '#C2592A',
    accentHover: '#A9491E',
    accentSoft: '#F08C5C',
    accentRgb: '194, 89, 42',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0F0B0A', '#241A16', '#C2592A', '#F08C5C'],
  },
  {
    id: 'arctic-teal',
    name: 'Arctic Teal',
    mode: 'dark',
    group: 'Pacific NW',
    subtitle: 'Deep Puget Sound marine slate with crisp teal accents and shadowed inset trays.',
    canvas: '#081013',
    canvasElevated: '#0F1B20',
    navBg: 'rgba(9, 17, 20, 0.9)',
    bezelTop: '#14242A',
    bezelMid: '#0E1B20',
    bezelBot: '#0A1317',
    lcdTop: '#070F12',
    lcdMid: '#050B0E',
    lcdBot: '#060D10',
    lcdSheenRgb: '45, 212, 191',
    lcdGlowRgb: '153, 246, 228',
    panelTop: '#112026',
    panelBot: '#0C171B',
    accent: '#0D9488',
    accentHover: '#0F766E',
    accentSoft: '#2DD4BF',
    accentRgb: '13, 148, 136',
    eco: '#5EEAD4',
    ecoRgb: '94, 234, 212',
    swatches: ['#081013', '#14242A', '#0D9488', '#2DD4BF'],
  },
  {
    id: 'lime-volt',
    name: 'Lime Volt',
    mode: 'dark',
    group: 'Neon & Night',
    subtitle: 'Matte carbon frame paired with clean olive-lime accents and recessed dark wells.',
    canvas: '#0A0E09',
    canvasElevated: '#121810',
    navBg: 'rgba(10, 14, 9, 0.9)',
    bezelTop: '#1A2317',
    bezelMid: '#121910',
    bezelBot: '#0D120C',
    lcdTop: '#080C07',
    lcdMid: '#060905',
    lcdBot: '#070B06',
    lcdSheenRgb: '163, 230, 53',
    lcdGlowRgb: '217, 249, 157',
    panelTop: '#151D13',
    panelBot: '#0F150E',
    accent: '#65A30D',
    accentHover: '#4D7C0F',
    accentSoft: '#A3E635',
    accentRgb: '101, 163, 13',
    eco: '#84CC16',
    ecoRgb: '132, 204, 22',
    swatches: ['#0A0E09', '#1A2317', '#65A30D', '#A3E635'],
  },
  {
    id: 'rose-laser',
    name: 'Rose Carbon',
    mode: 'dark',
    group: 'Neon & Night',
    subtitle: 'Deep charcoal surfaces with muted crimson-rose accents and tactile recessed trays.',
    canvas: '#0F0A0E',
    canvasElevated: '#181117',
    navBg: 'rgba(15, 10, 14, 0.9)',
    bezelTop: '#241722',
    bezelMid: '#191018',
    bezelBot: '#120C11',
    lcdTop: '#0D080C',
    lcdMid: '#090508',
    lcdBot: '#0B070A',
    lcdSheenRgb: '244, 114, 182',
    lcdGlowRgb: '251, 207, 232',
    panelTop: '#1E131C',
    panelBot: '#140D13',
    accent: '#DB2777',
    accentHover: '#BE185D',
    accentSoft: '#F472B6',
    accentRgb: '219, 39, 119',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0F0A0E', '#241722', '#DB2777', '#F472B6'],
  },
  {
    id: 'gold-motorsport',
    name: 'Gold Motorsport',
    mode: 'dark',
    group: 'Motorsport',
    subtitle: 'Matte charcoal panels with satin championship gold trim and recessed wells.',
    canvas: '#0D0C08',
    canvasElevated: '#16140E',
    navBg: 'rgba(13, 12, 8, 0.9)',
    bezelTop: '#221F15',
    bezelMid: '#17150E',
    bezelBot: '#110F0A',
    lcdTop: '#0B0A06',
    lcdMid: '#080704',
    lcdBot: '#0A0905',
    lcdSheenRgb: '250, 204, 21',
    lcdGlowRgb: '254, 240, 138',
    panelTop: '#1C1911',
    panelBot: '#13110C',
    accent: '#CA8A04',
    accentHover: '#A16207',
    accentSoft: '#FACC15',
    accentRgb: '202, 138, 4',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0D0C08', '#221F15', '#CA8A04', '#FACC15'],
  },
  {
    id: 'pacific-slate',
    name: 'Pacific Slate',
    mode: 'dark',
    group: 'Pacific NW',
    subtitle: 'Seattle steel-slate architecture with understated blue-grey highlights and deep insets.',
    canvas: '#0A0E14',
    canvasElevated: '#121823',
    navBg: 'rgba(11, 15, 22, 0.9)',
    bezelTop: '#1C2533',
    bezelMid: '#141B26',
    bezelBot: '#0F141D',
    lcdTop: '#080C12',
    lcdMid: '#06090E',
    lcdBot: '#070B10',
    lcdSheenRgb: '148, 163, 184',
    lcdGlowRgb: '203, 213, 225',
    panelTop: '#17202D',
    panelBot: '#111822',
    accent: '#4F7CAC',
    accentHover: '#3E6796',
    accentSoft: '#8AB4E1',
    accentRgb: '79, 124, 172',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0A0E14', '#1C2533', '#4F7CAC', '#94A3B8'],
  },
  {
    id: 'midnight-indigo',
    name: 'Midnight Indigo',
    mode: 'dark',
    group: 'Signature',
    subtitle: 'Deep indigo-slate surfaces with crisp periwinkle accents and recessed wells.',
    canvas: '#090B18',
    canvasElevated: '#111428',
    navBg: 'rgba(10, 12, 25, 0.9)',
    bezelTop: '#191D38',
    bezelMid: '#121529',
    bezelBot: '#0D0F1E',
    lcdTop: '#070914',
    lcdMid: '#05060F',
    lcdBot: '#060812',
    lcdSheenRgb: '129, 140, 248',
    lcdGlowRgb: '199, 210, 254',
    panelTop: '#151931',
    panelBot: '#0F1224',
    accent: '#4F46E5',
    accentHover: '#4338CA',
    accentSoft: '#818CF8',
    accentRgb: '79, 70, 229',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#090B18', '#191D38', '#4F46E5', '#818CF8'],
  },
  {
    id: 'obsidian-mono',
    name: 'Obsidian Mono',
    mode: 'dark',
    group: 'Stealth',
    subtitle: 'Pure monochrome architectural zinc and matte carbon for distraction-free clarity.',
    canvas: '#0A0A0C',
    canvasElevated: '#131316',
    navBg: 'rgba(11, 11, 13, 0.9)',
    bezelTop: '#1E1E23',
    bezelMid: '#151519',
    bezelBot: '#101013',
    lcdTop: '#09090B',
    lcdMid: '#060608',
    lcdBot: '#08080A',
    lcdSheenRgb: '228, 228, 231',
    lcdGlowRgb: '244, 244, 245',
    panelTop: '#18181D',
    panelBot: '#121216',
    accent: '#52525B',
    accentHover: '#3F3F46',
    accentSoft: '#D4D4D8',
    accentRgb: '82, 82, 91',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0A0A0C', '#1E1E23', '#52525B', '#E4E4E7'],
  },
  {
    id: 'reframe-editorial',
    name: 'ReframeHK Editorial',
    mode: 'dark',
    group: 'Signature',
    subtitle: 'Deep matte #0F0F0E carbon stage, warm bone #ECE9E2 editorial contrast, and #FF521B signal vermilion.',
    canvas: '#0F0F0E',
    canvasElevated: '#161615',
    navBg: 'rgba(18, 18, 17, 0.84)',
    bezelTop: '#161615',
    bezelMid: '#151514',
    bezelBot: '#141413',
    lcdTop: '#111110',
    lcdMid: '#0D0D0C',
    lcdBot: '#10100F',
    lcdSheenRgb: '235, 232, 225',
    lcdGlowRgb: '255, 82, 27',
    panelTop: '#161615',
    panelBot: '#141413',
    accent: '#FF521B',
    accentHover: '#E54410',
    accentSoft: '#FF6A3A',
    accentRgb: '255, 82, 27',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0F0F0E', '#ECE9E2', '#FF521B', '#161615'],
  },
  {
    id: 'linear-obsidian',
    name: 'Linear / Raycast Obsidian',
    mode: 'dark',
    group: 'Signature',
    subtitle: 'Ultra-calm #08090A obsidian workspace with razor-thin subpixel borders, subtle top-edge luminance, and #5E6AD2 Linear electric indigo.',
    canvas: '#08090A',
    canvasElevated: '#101216',
    navBg: 'rgba(13, 15, 19, 0.86)',
    bezelTop: '#14161B',
    bezelMid: '#101216',
    bezelBot: '#0C0E12',
    lcdTop: '#0B0C0F',
    lcdMid: '#07080A',
    lcdBot: '#0A0B0E',
    lcdSheenRgb: '244, 245, 248',
    lcdGlowRgb: '94, 106, 210',
    panelTop: '#111318',
    panelBot: '#0D0F13',
    accent: '#5E6AD2',
    accentHover: '#4E5AC0',
    accentSoft: '#9AA4F8',
    accentRgb: '94, 106, 210',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#08090A', '#111318', '#5E6AD2', '#F4F5F8'],
  },
  {
    id: 'nothing-glyph',
    name: 'Nothing Tech Glyph',
    mode: 'dark',
    group: 'Stealth',
    subtitle: 'Transparent CAD blueprint contrast on #0A0A0C carbon with stark chalk #F5F5F3 typography and #D71921 Nothing crimson indicators.',
    canvas: '#0A0A0C',
    canvasElevated: '#121215',
    navBg: 'rgba(14, 14, 17, 0.88)',
    bezelTop: '#151519',
    bezelMid: '#121215',
    bezelBot: '#0E0E11',
    lcdTop: '#08080A',
    lcdMid: '#050507',
    lcdBot: '#070709',
    lcdSheenRgb: '245, 245, 243',
    lcdGlowRgb: '215, 25, 33',
    panelTop: '#121215',
    panelBot: '#0E0E11',
    accent: '#D71921',
    accentHover: '#B8141B',
    accentSoft: '#FF6B70',
    accentRgb: '215, 25, 33',
    eco: '#E4E4E7',
    ecoRgb: '228, 228, 231',
    swatches: ['#0A0A0C', '#121215', '#F5F5F3', '#D71921'],
  },
  {
    id: 'cowboy-nocturne',
    name: 'Cowboy / VanMoof Nocturne',
    mode: 'dark',
    group: 'Motorsport',
    subtitle: 'Nocturnal #0C0E11 wet-asphalt mobility studio with warm chalk #F3F1EC headlines and #E5C158 electric sand-gold accents.',
    canvas: '#0C0E11',
    canvasElevated: '#14181E',
    navBg: 'rgba(16, 20, 25, 0.88)',
    bezelTop: '#181D24',
    bezelMid: '#14181E',
    bezelBot: '#101318',
    lcdTop: '#090B0E',
    lcdMid: '#06080A',
    lcdBot: '#080A0D',
    lcdSheenRgb: '243, 241, 236',
    lcdGlowRgb: '229, 193, 88',
    panelTop: '#14181E',
    panelBot: '#101419',
    accent: '#E5C158',
    accentHover: '#D4AF42',
    accentSoft: '#EAD07A',
    accentRgb: '229, 193, 88',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0C0E11', '#14181E', '#F3F1EC', '#E5C158'],
  },
  {
    id: 'cupertino-glass',
    name: 'macOS Sequoia & iOS Cupertino',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Frosted Cupertino daylight vibrancy (#EDF1F7), translucent white cards, #1D1D1F system ink, and #0071E3 Apple system blue.',
    canvas: '#EDF1F7',
    canvasElevated: '#F8FAFC',
    navBg: 'rgba(255, 255, 255, 0.84)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FAFBFD',
    bezelBot: '#F2F5FA',
    lcdTop: '#EFF3F8',
    lcdMid: '#E6EBF3',
    lcdBot: '#EEF2F8',
    lcdSheenRgb: '29, 29, 31',
    lcdGlowRgb: '0, 113, 227',
    panelTop: '#FFFFFF',
    panelBot: '#F7F9FC',
    accent: '#0071E3',
    accentHover: '#005BB5',
    accentSoft: '#0062C4',
    accentRgb: '0, 113, 227',
    eco: '#1E8E3E',
    ecoRgb: '30, 142, 62',
    swatches: ['#EDF1F7', '#FFFFFF', '#1D1D1F', '#0071E3'],
  },
  {
    id: 'rivian-forest',
    name: 'Rivian Pacific NW Pine',
    mode: 'light',
    group: 'Pacific NW',
    subtitle: 'Organic Pacific Northwest sage-limestone (#E6E9E2) field canvas with #1B4D3E deep evergreen pine and warm compass ochre.',
    canvas: '#E6E9E2',
    canvasElevated: '#F2F4EE',
    navBg: 'rgba(242, 244, 238, 0.91)',
    bezelTop: '#F5F7F2',
    bezelMid: '#EFF1EB',
    bezelBot: '#E8EBE3',
    lcdTop: '#DDE2D8',
    lcdMid: '#D4DAD0',
    lcdBot: '#E2E6DE',
    lcdSheenRgb: '22, 35, 28',
    lcdGlowRgb: '27, 77, 62',
    panelTop: '#F3F5F0',
    panelBot: '#ECEEE8',
    accent: '#1B4D3E',
    accentHover: '#143B2F',
    accentSoft: '#164235',
    accentRgb: '27, 77, 62',
    eco: '#B45309',
    ecoRgb: '180, 83, 9',
    swatches: ['#E6E9E2', '#F3F5F0', '#1B4D3E', '#B45309'],
  },
  {
    id: 'stripe-alabaster',
    name: 'Stripe Architectural Pearl',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Crisp #F6F9FC fintech pearl canvas, pure white ledger sheets, #0A2540 deep slate-navy ink, and #4F46E5 iris indigo.',
    canvas: '#F6F9FC',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(255, 255, 255, 0.91)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FCFDFE',
    bezelBot: '#F4F7FB',
    lcdTop: '#EEF2F7',
    lcdMid: '#E5ECF3',
    lcdBot: '#F1F5F9',
    lcdSheenRgb: '10, 37, 64',
    lcdGlowRgb: '79, 70, 229',
    panelTop: '#FFFFFF',
    panelBot: '#FAFBFD',
    accent: '#4F46E5',
    accentHover: '#4338CA',
    accentSoft: '#4338CA',
    accentRgb: '79, 70, 229',
    eco: '#047857',
    ecoRgb: '4, 120, 87',
    swatches: ['#F6F9FC', '#FFFFFF', '#0A2540', '#4F46E5'],
  },
  {
    id: 'apple-titanium',
    name: 'iOS Dark & Pro Titanium',
    mode: 'dark',
    group: 'Stealth',
    subtitle: 'Spatial #050507 OLED black with #14151A machined titanium Bento surfaces, #F5F5F7 silver-white ink, and #2997FF anodized blue.',
    canvas: '#050507',
    canvasElevated: '#111216',
    navBg: 'rgba(16, 17, 22, 0.86)',
    bezelTop: '#181920',
    bezelMid: '#14151A',
    bezelBot: '#0F1014',
    lcdTop: '#0B0C0F',
    lcdMid: '#08090B',
    lcdBot: '#0A0B0E',
    lcdSheenRgb: '245, 245, 247',
    lcdGlowRgb: '41, 151, 255',
    panelTop: '#14151A',
    panelBot: '#101116',
    accent: '#2997FF',
    accentHover: '#147CE5',
    accentSoft: '#64B5FF',
    accentRgb: '41, 151, 255',
    eco: '#30D158',
    ecoRgb: '48, 209, 88',
    swatches: ['#050507', '#14151A', '#F5F5F7', '#2997FF'],
  },
  {
    id: 'swiss-bauhaus',
    name: 'Swiss International Vermilion',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Archival Zurich poster stock (#F2F0EA), stark #111111 architectural rules, and #D9231A international vermilion.',
    canvas: '#F2F0EA',
    canvasElevated: '#FAF9F5',
    navBg: 'rgba(250, 249, 245, 0.94)',
    bezelTop: '#FCFBF8',
    bezelMid: '#F8F6F1',
    bezelBot: '#F0EDE5',
    lcdTop: '#E8E5DC',
    lcdMid: '#DFDCD2',
    lcdBot: '#ECE9E0',
    lcdSheenRgb: '17, 17, 17',
    lcdGlowRgb: '217, 35, 26',
    panelTop: '#FAF9F5',
    panelBot: '#F4F2EC',
    accent: '#D9231A',
    accentHover: '#B81B13',
    accentSoft: '#B81B13',
    accentRgb: '217, 35, 26',
    eco: '#111111',
    ecoRgb: '17, 17, 17',
    swatches: ['#F2F0EA', '#FAF9F5', '#111111', '#D9231A'],
  },
  {
    id: 'jpl-mission',
    name: 'NASA / JPL Telemetry Cyan',
    mode: 'dark',
    group: 'Signature',
    subtitle: 'Deep-space #070B12 laboratory instrument slate with #0F1725 telemetry bays and #38BDF8 calibrated phosphor cyan.',
    canvas: '#070B12',
    canvasElevated: '#0E1522',
    navBg: 'rgba(11, 17, 28, 0.9)',
    bezelTop: '#131D2E',
    bezelMid: '#0F1725',
    bezelBot: '#0B111C',
    lcdTop: '#080D16',
    lcdMid: '#050910',
    lcdBot: '#070C14',
    lcdSheenRgb: '230, 239, 250',
    lcdGlowRgb: '56, 189, 248',
    panelTop: '#0F1725',
    panelBot: '#0B111C',
    accent: '#38BDF8',
    accentHover: '#0EA5E9',
    accentSoft: '#7DD3FC',
    accentRgb: '56, 189, 248',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#070B12', '#0F1725', '#38BDF8', '#E6EFFA'],
  },
  {
    id: 'aesop-parchment',
    name: 'Aesop Apothecary Parchment',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Warm cotton parchment (#F3EEE4) monograph sheets with #221D19 espresso ink and #7C3215 apothecary burnt umber.',
    canvas: '#F3EEE4',
    canvasElevated: '#FAF7F0',
    navBg: 'rgba(250, 247, 240, 0.93)',
    bezelTop: '#FCFBF7',
    bezelMid: '#F8F4EC',
    bezelBot: '#F0EAE0',
    lcdTop: '#EAE3D5',
    lcdMid: '#E1D9C9',
    lcdBot: '#EEE8DB',
    lcdSheenRgb: '34, 29, 25',
    lcdGlowRgb: '124, 50, 21',
    panelTop: '#FAF7F0',
    panelBot: '#F4EFE5',
    accent: '#7C3215',
    accentHover: '#63260E',
    accentSoft: '#6E2B11',
    accentRgb: '124, 50, 21',
    eco: '#365314',
    ecoRgb: '54, 83, 20',
    swatches: ['#F3EEE4', '#FAF7F0', '#221D19', '#7C3215'],
  },
  {
    id: 'porsche-chalk',
    name: 'Porsche Weissach Chalk',
    mode: 'light',
    group: 'Motorsport',
    subtitle: 'Porsche Chalk (#E4E5E2) motorsport body panels, #121315 carbon black typography, and #C9001A Guards Red triggers.',
    canvas: '#E4E5E2',
    canvasElevated: '#F0F1EE',
    navBg: 'rgba(240, 241, 238, 0.92)',
    bezelTop: '#F4F5F2',
    bezelMid: '#EFF0ED',
    bezelBot: '#E7E8E4',
    lcdTop: '#DBDCD8',
    lcdMid: '#D2D4CF',
    lcdBot: '#E0E1DD',
    lcdSheenRgb: '18, 19, 21',
    lcdGlowRgb: '201, 0, 26',
    panelTop: '#F1F2EF',
    panelBot: '#E9EAE6',
    accent: '#C9001A',
    accentHover: '#A60015',
    accentSoft: '#AD0016',
    accentRgb: '201, 0, 26',
    eco: '#15653B',
    ecoRgb: '21, 101, 59',
    swatches: ['#E4E5E2', '#F1F2EF', '#121315', '#C9001A'],
  },
  {
    id: 'vercel-carbon',
    name: 'Vercel Pure Monochrome',
    mode: 'dark',
    group: 'Stealth',
    subtitle: 'Zero-chrome #050505 pure carbon grid, crisp 1px #262626 structural borders, and #FAFAFA high-contrast white actions.',
    canvas: '#050505',
    canvasElevated: '#0E0E10',
    navBg: 'rgba(8, 8, 9, 0.88)',
    bezelTop: '#121214',
    bezelMid: '#0E0E10',
    bezelBot: '#0A0A0C',
    lcdTop: '#080809',
    lcdMid: '#040405',
    lcdBot: '#070708',
    lcdSheenRgb: '250, 250, 250',
    lcdGlowRgb: '250, 250, 250',
    panelTop: '#0E0E10',
    panelBot: '#0A0A0C',
    accent: '#FAFAFA',
    accentHover: '#E4E4E7',
    accentSoft: '#EDEDED',
    accentRgb: '250, 250, 250',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#050505', '#0E0E10', '#262626', '#FAFAFA'],
  },
  {
    id: 'monocle-newsprint',
    name: 'Monocle Broadsheet Newsprint',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Warm #EFEAE0 broadsheet newsprint stock, #181816 printer ink, brass editorial rules, and #1D3557 maritime navy.',
    canvas: '#EFEAE0',
    canvasElevated: '#F7F4EC',
    navBg: 'rgba(247, 244, 236, 0.94)',
    bezelTop: '#FAF8F2',
    bezelMid: '#F5F2E9',
    bezelBot: '#EDE8DC',
    lcdTop: '#E5DFD2',
    lcdMid: '#DDD6C7',
    lcdBot: '#EAE4D7',
    lcdSheenRgb: '24, 24, 22',
    lcdGlowRgb: '29, 53, 87',
    panelTop: '#F8F5ED',
    panelBot: '#F1EDE3',
    accent: '#1D3557',
    accentHover: '#14253E',
    accentSoft: '#1D3557',
    accentRgb: '29, 53, 87',
    eco: '#8B5E00',
    ecoRgb: '139, 94, 0',
    swatches: ['#EFEAE0', '#F8F5ED', '#181816', '#1D3557'],
  },
  {
    id: 'ios-liquid-glass',
    name: 'iOS Liquid Glass Prism',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Optical refractive iOS Liquid Glass panes (#EEF4FD) over cool sky-prism ambience (#DCE6F5) with 1px specular rims and #0066FF sapphire blue.',
    canvas: '#DCE6F5',
    canvasElevated: '#EFF5FE',
    navBg: 'rgba(244, 248, 255, 0.68)',
    bezelTop: '#F8FBFF',
    bezelMid: '#F1F6FE',
    bezelBot: '#E6EFFB',
    lcdTop: '#E2ECFA',
    lcdMid: '#D6E3F6',
    lcdBot: '#E7F0FC',
    lcdSheenRgb: '11, 19, 36',
    lcdGlowRgb: '0, 102, 255',
    panelTop: '#F3F8FF',
    panelBot: '#E8F0FC',
    accent: '#0066FF',
    accentHover: '#0052CC',
    accentSoft: '#0055D4',
    accentRgb: '0, 102, 255',
    eco: '#0D8A4E',
    ecoRgb: '13, 138, 78',
    swatches: ['#DCE6F5', '#F3F8FF', '#0B1324', '#0066FF'],
  },
  {
    id: 'skeuomorph-atelier',
    name: 'Classic Skeuomorphic Leather & Linen',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Tactile stitched vellum-linen & saddle-walnut desk (#C9BCA6), beveled brass-trimmed housings, deep 360-degree recessed cavities, and #8B3A1A mahogany.',
    canvas: '#C9BCA6',
    canvasElevated: '#DFD3BE',
    navBg: 'rgba(225, 213, 193, 0.92)',
    bezelTop: '#F2E9D8',
    bezelMid: '#E6DAC5',
    bezelBot: '#D6C7AE',
    lcdTop: '#CBBCA2',
    lcdMid: '#BEAE92',
    lcdBot: '#D4C6AD',
    lcdSheenRgb: '35, 26, 18',
    lcdGlowRgb: '139, 58, 26',
    panelTop: '#EDE3D0',
    panelBot: '#DDD0B9',
    accent: '#8B3A1A',
    accentHover: '#702D13',
    accentSoft: '#7A3115',
    accentRgb: '139, 58, 26',
    eco: '#1F6B43',
    ecoRgb: '31, 107, 67',
    swatches: ['#C9BCA6', '#EDE3D0', '#231A12', '#8B3A1A'],
  },
  {
    id: 'spotify-obsidian',
    name: 'Spotify Encore Green & Obsidian',
    mode: 'dark',
    group: 'Neon & Night',
    subtitle: 'Deep #090909 Spotify desktop stage, #121212 library & tracklist decks, crisp white headlines, and #1ED760 Encore green action triggers.',
    canvas: '#090909',
    canvasElevated: '#121212',
    navBg: 'rgba(12, 12, 12, 0.9)',
    bezelTop: '#181818',
    bezelMid: '#141414',
    bezelBot: '#101010',
    lcdTop: '#0E0E0E',
    lcdMid: '#080808',
    lcdBot: '#0C0C0C',
    lcdSheenRgb: '255, 255, 255',
    lcdGlowRgb: '30, 215, 96',
    panelTop: '#121212',
    panelBot: '#0F0F0F',
    accent: '#1ED760',
    accentHover: '#1ABC54',
    accentSoft: '#3BE477',
    accentRgb: '30, 215, 96',
    eco: '#1ED760',
    ecoRgb: '30, 215, 96',
    swatches: ['#090909', '#121212', '#FFFFFF', '#1ED760'],
  },
  {
    id: 'notion-paper',
    name: 'Notion Warm Stone & Paper',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Warm Notion workspace stone (#F7F6F3), crisp white database sheets, #37352F editorial ink, and #0F6CBD Notion blue actions.',
    canvas: '#F7F6F3',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(255, 255, 255, 0.93)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FDFCFA',
    bezelBot: '#F5F4F0',
    lcdTop: '#EFECE6',
    lcdMid: '#E7E3DC',
    lcdBot: '#F3F1EC',
    lcdSheenRgb: '55, 53, 47',
    lcdGlowRgb: '15, 108, 189',
    panelTop: '#FFFFFF',
    panelBot: '#FBFaf8',
    accent: '#0F6CBD',
    accentHover: '#0B5799',
    accentSoft: '#0D5EA8',
    accentRgb: '15, 108, 189',
    eco: '#0F7B6C',
    ecoRgb: '15, 123, 108',
    swatches: ['#F7F6F3', '#FFFFFF', '#37352F', '#0F6CBD'],
  },
  {
    id: 'switch-neon',
    name: 'Nintendo Switch Horizon Neon',
    mode: 'light',
    group: 'Signature',
    subtitle: 'Crisp #EBECEC console shell canvas, pure white cartridge tiles, #D90011 Joy-Con Neon Red primary triggers, and #007FA3 Neon Blue.',
    canvas: '#EBECEC',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(248, 249, 249, 0.93)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FAFAFA',
    bezelBot: '#EFEFEF',
    lcdTop: '#DFE1E2',
    lcdMid: '#D4D7D9',
    lcdBot: '#E6E8E9',
    lcdSheenRgb: '35, 37, 39',
    lcdGlowRgb: '217, 0, 17',
    panelTop: '#FFFFFF',
    panelBot: '#F8F9F9',
    accent: '#D90011',
    accentHover: '#B5000E',
    accentSoft: '#C2000F',
    accentRgb: '217, 0, 17',
    eco: '#007FA3',
    ecoRgb: '0, 127, 163',
    swatches: ['#EBECEC', '#FFFFFF', '#232527', '#D90011'],
  },
  {
    id: 'airbnb-rausch',
    name: 'Airbnb Rausch & Gallery White',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Clean #F7F7F7 architectural listing canvas, elevated white reservation cards, #222222 charcoal ink, and #D90B3E Rausch coral-crimson.',
    canvas: '#F7F7F7',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(255, 255, 255, 0.94)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FCFCFC',
    bezelBot: '#F4F4F4',
    lcdTop: '#EFEFEF',
    lcdMid: '#E6E6E6',
    lcdBot: '#F3F3F3',
    lcdSheenRgb: '34, 34, 34',
    lcdGlowRgb: '217, 11, 62',
    panelTop: '#FFFFFF',
    panelBot: '#FAFAFA',
    accent: '#D90B3E',
    accentHover: '#B80833',
    accentSoft: '#C40937',
    accentRgb: '217, 11, 62',
    eco: '#008A05',
    ecoRgb: '0, 138, 5',
    swatches: ['#F7F7F7', '#FFFFFF', '#222222', '#D90B3E'],
  },
  {
    id: 'leica-monochrome',
    name: 'Leica Optical Atelier',
    mode: 'dark',
    group: 'Stealth',
    subtitle: 'Matte anodized obsidian (#0C0D0F), brushed charcoal-zinc surfaces, chalk silver ink, and signature #D91E2A optical crimson.',
    canvas: '#0C0D0F',
    canvasElevated: '#141519',
    navBg: 'rgba(14, 15, 18, 0.9)',
    bezelTop: '#1A1B20',
    bezelMid: '#15161A',
    bezelBot: '#101114',
    lcdTop: '#0E0F12',
    lcdMid: '#090A0C',
    lcdBot: '#0C0D10',
    lcdSheenRgb: '242, 242, 240',
    lcdGlowRgb: '217, 30, 42',
    panelTop: '#141519',
    panelBot: '#101114',
    accent: '#D91E2A',
    accentHover: '#B91722',
    accentSoft: '#FF6B73',
    accentRgb: '217, 30, 42',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#0C0D0F', '#141519', '#F2F2F0', '#D91E2A'],
  },
  {
    id: 'muji-linen',
    name: 'Muji Unbleached Linen',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Quiet unbleached cotton paper (#F4F1EA), soft warm-white craft sheets, deep sumi ink, and serene #264166 indigo-slate.',
    canvas: '#F4F1EA',
    canvasElevated: '#FCFBF7',
    navBg: 'rgba(252, 251, 247, 0.93)',
    bezelTop: '#FDFCF9',
    bezelMid: '#FAF8F3',
    bezelBot: '#F2EFE7',
    lcdTop: '#EAE5DB',
    lcdMid: '#E1DBD0',
    lcdBot: '#EEEAE1',
    lcdSheenRgb: '31, 30, 27',
    lcdGlowRgb: '38, 65, 102',
    panelTop: '#FCFBF7',
    panelBot: '#F7F4ED',
    accent: '#264166',
    accentHover: '#1C314F',
    accentSoft: '#223A5C',
    accentRgb: '38, 65, 102',
    eco: '#2F6B4E',
    ecoRgb: '47, 107, 78',
    swatches: ['#F4F1EA', '#FCFBF7', '#1F1E1B', '#264166'],
  },
  {
    id: 'arc-daylight',
    name: 'Arc Studio Daylight',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Airy sky-ivory frame (#F2F4F9), luminous white split-canvas panels, midnight slate ink, and #3451D1 studio cobalt.',
    canvas: '#F2F4F9',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(255, 255, 255, 0.92)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FCFDFF',
    bezelBot: '#F3F6FC',
    lcdTop: '#E9EEF8',
    lcdMid: '#DFE6F4',
    lcdBot: '#EEF2FA',
    lcdSheenRgb: '20, 25, 38',
    lcdGlowRgb: '52, 81, 209',
    panelTop: '#FFFFFF',
    panelBot: '#F8FAFD',
    accent: '#3451D1',
    accentHover: '#2841B4',
    accentSoft: '#2B44B8',
    accentRgb: '52, 81, 209',
    eco: '#0F766E',
    ecoRgb: '15, 118, 110',
    swatches: ['#F2F4F9', '#FFFFFF', '#141926', '#3451D1'],
  },
  {
    id: 'emerald-ferry',
    name: 'Seattle Ferry Emerald',
    mode: 'light',
    group: 'Pacific NW',
    subtitle: 'Crisp Puget Sound mist (#EDF2F0), pure white route cards, maritime charcoal ink, and Washington State Ferry #0B6E4F emerald.',
    canvas: '#EDF2F0',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(255, 255, 255, 0.93)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FAFDFB',
    bezelBot: '#EEF4F1',
    lcdTop: '#E1EBE7',
    lcdMid: '#D6E3DE',
    lcdBot: '#E7F0EC',
    lcdSheenRgb: '16, 32, 27',
    lcdGlowRgb: '11, 110, 79',
    panelTop: '#FFFFFF',
    panelBot: '#F6FAF8',
    accent: '#0B6E4F',
    accentHover: '#08573E',
    accentSoft: '#095D42',
    accentRgb: '11, 110, 79',
    eco: '#B45309',
    ecoRgb: '180, 83, 9',
    swatches: ['#EDF2F0', '#FFFFFF', '#10201B', '#0B6E4F'],
  },
  {
    id: 'matcha-ceramic',
    name: 'Kyoto Matcha Ceramic',
    mode: 'light',
    group: 'Pacific NW',
    subtitle: 'Mineral ceramic glaze (#F1F3EE), soft chalk porcelain cards, deep forest-slate ink, and #2B6A44 ceremonial matcha green.',
    canvas: '#F1F3EE',
    canvasElevated: '#FAFBF8',
    navBg: 'rgba(250, 251, 248, 0.93)',
    bezelTop: '#FCFDFB',
    bezelMid: '#F8FAF6',
    bezelBot: '#EEF1EA',
    lcdTop: '#E5EAE0',
    lcdMid: '#DCE2D6',
    lcdBot: '#EAEFE5',
    lcdSheenRgb: '27, 36, 30',
    lcdGlowRgb: '43, 106, 68',
    panelTop: '#FAFBF8',
    panelBot: '#F3F6F0',
    accent: '#2B6A44',
    accentHover: '#215435',
    accentSoft: '#245B3A',
    accentRgb: '43, 106, 68',
    eco: '#9A5B13',
    ecoRgb: '154, 91, 19',
    swatches: ['#F1F3EE', '#FAFBF8', '#1B241E', '#2B6A44'],
  },
  {
    id: 'cobalt-blueprint',
    name: 'Cobalt Drafting Blueprint',
    mode: 'light',
    group: 'White & Light',
    subtitle: 'Crisp drafting vellum (#F2F6FC), pure white technical specification sheets, navy-slate ink, and #1D4ED8 blueprint cobalt.',
    canvas: '#F2F6FC',
    canvasElevated: '#FFFFFF',
    navBg: 'rgba(255, 255, 255, 0.93)',
    bezelTop: '#FFFFFF',
    bezelMid: '#FAFCFF',
    bezelBot: '#EFF4FC',
    lcdTop: '#E4ECF8',
    lcdMid: '#D9E4F5',
    lcdBot: '#EAF0FA',
    lcdSheenRgb: '15, 30, 58',
    lcdGlowRgb: '29, 78, 216',
    panelTop: '#FFFFFF',
    panelBot: '#F7FAFE',
    accent: '#1D4ED8',
    accentHover: '#1E40AF',
    accentSoft: '#1E40AF',
    accentRgb: '29, 78, 216',
    eco: '#0F766E',
    ecoRgb: '15, 118, 110',
    swatches: ['#F2F6FC', '#FFFFFF', '#0F1E3A', '#1D4ED8'],
  },
  {
    id: 'espresso-brass',
    name: 'Espresso & Brushed Brass',
    mode: 'dark',
    group: 'Motorsport',
    subtitle: 'Deep roasted espresso studio (#110E0C), warm walnut-charcoal cards, linen cream typography, and #D4A359 satin brass.',
    canvas: '#110E0C',
    canvasElevated: '#1A1512',
    navBg: 'rgba(19, 15, 13, 0.9)',
    bezelTop: '#221C18',
    bezelMid: '#1A1512',
    bezelBot: '#14100E',
    lcdTop: '#120E0C',
    lcdMid: '#0B0907',
    lcdBot: '#100C0A',
    lcdSheenRgb: '243, 237, 228',
    lcdGlowRgb: '212, 163, 89',
    panelTop: '#1A1512',
    panelBot: '#14100E',
    accent: '#D4A359',
    accentHover: '#BE8E45',
    accentSoft: '#E3BA78',
    accentRgb: '212, 163, 89',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#110E0C', '#1A1512', '#F3EDE4', '#D4A359'],
  },
  {
    id: 'fjord-midnight',
    name: 'Nordic Fjord Midnight',
    mode: 'dark',
    group: 'Neon & Night',
    subtitle: 'Deep maritime fjord slate (#091118), machined steel-blue panels, frost-white typography, and #38D3C2 glacial aqua.',
    canvas: '#091118',
    canvasElevated: '#111C26',
    navBg: 'rgba(11, 20, 28, 0.9)',
    bezelTop: '#162431',
    bezelMid: '#111C26',
    bezelBot: '#0C151D',
    lcdTop: '#0B141C',
    lcdMid: '#070E14',
    lcdBot: '#09121A',
    lcdSheenRgb: '237, 245, 250',
    lcdGlowRgb: '56, 211, 194',
    panelTop: '#111C26',
    panelBot: '#0D161F',
    accent: '#38D3C2',
    accentHover: '#26B9A9',
    accentSoft: '#6EE7D8',
    accentRgb: '56, 211, 194',
    eco: '#34D399',
    ecoRgb: '52, 211, 153',
    swatches: ['#091118', '#111C26', '#EDF5FA', '#38D3C2'],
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
  if (!clean) return [217, 56, 41];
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
 * Relative perceptual luminance in [0, 1] used to guarantee readable accent text on white vs dark cards.
 */
function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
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

export function isLightThemePaletteId(value: unknown): boolean {
  return resolveThemePalette(value).mode === 'light';
}

export function resolveThemePaletteId(value: unknown): ThemePaletteId {
  return isThemePaletteId(value) ? value : DEFAULT_THEME_PALETTE_ID;
}

export function resolveThemePalette(value: unknown): ThemePaletteDefinition {
  const id = resolveThemePaletteId(value);
  return THEME_PALETTES.find((palette) => palette.id === id) ?? THEME_PALETTES[0];
}

export function isFlatArchitecturalPaletteId(value: unknown): boolean {
  const id = resolveThemePaletteId(value);
  return FLAT_ARCHITECTURAL_PALETTE_IDS.includes(id);
}

function getWcagRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex).map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Returns WCAG AA compliant foreground text color ('#111110' vs '#FFFFFF') for primary solid accent CTAs
 * by comparing exact WCAG 2.1 contrast ratios against white (#FFFFFF) and charcoal (#111110).
 */
export function getPaletteCtaTextColor(
  paletteValue: unknown,
  accentOverride?: string,
): string {
  const p = resolveThemePalette(paletteValue);
  const cleanOverride = normalizeHexColor(accentOverride);
  const effectiveAccent = cleanOverride || p.accent;
  const bgLum = getWcagRelativeLuminance(effectiveAccent);
  const darkInkLum = getWcagRelativeLuminance('#111110');
  const whiteContrast = 1.05 / (bgLum + 0.05);
  const darkContrast = (Math.max(bgLum, darkInkLum) + 0.05) / (Math.min(bgLum, darkInkLum) + 0.05);
  return darkContrast > whiteContrast ? '#111110' : '#FFFFFF';
}

export function getThemePaletteCssVariables(
  value: unknown,
  customization?: unknown,
): Record<string, string> {
  const p = resolveThemePalette(value);
  const custom = normalizeThemeCustomization(customization);
  const isLight = p.mode === 'light';

  const hasAccentOverride = custom.accentOverride.length > 0;
  const accent = hasAccentOverride ? custom.accentOverride : p.accent;
  const accentHover = hasAccentOverride ? shiftHexBrightness(accent, -0.14) : p.accentHover;
  const accentSoft = hasAccentOverride
    ? isLight
      ? getRelativeLuminance(accent) > 0.42
        ? shiftHexBrightness(accent, -0.35)
        : shiftHexBrightness(accent, -0.12)
      : shiftHexBrightness(accent, 0.28)
    : p.accentSoft;
  const accentRgb = hasAccentOverride ? hexToRgbString(accent) : p.accentRgb;

  const hasEcoOverride = custom.ecoOverride.length > 0;
  const eco = hasEcoOverride ? custom.ecoOverride : p.eco;
  const ecoRgb = hasEcoOverride ? hexToRgbString(eco) : p.ecoRgb;
  const ecoInk = isLight
    ? getRelativeLuminance(eco) > 0.45
      ? shiftHexBrightness(eco, -0.45)
      : eco
    : eco;

  const surfaceDelta = isLight
    ? custom.surfaceContrast === 'deep'
      ? -0.028
      : custom.surfaceContrast === 'crisp'
        ? 0.015
        : 0
    : custom.surfaceContrast === 'deep'
      ? -0.22
      : custom.surfaceContrast === 'crisp'
        ? 0.08
        : 0;

  const canvas =
    custom.surfaceContrast === 'deep'
      ? shiftHexBrightness(p.canvas, isLight ? -0.025 : -0.25)
      : p.canvas;
  const canvasElevated =
    surfaceDelta === 0
      ? p.canvasElevated
      : shiftHexBrightness(p.canvasElevated, surfaceDelta);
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

  const lcdTop =
    isLight && custom.surfaceContrast === 'deep'
      ? shiftHexBrightness(p.lcdTop, -0.04)
      : p.lcdTop;
  const lcdMid =
    isLight && custom.surfaceContrast === 'deep'
      ? shiftHexBrightness(p.lcdMid, -0.048)
      : p.lcdMid;

  const isWarmLight =
    isLight &&
    (p.id === 'warm-stone' || p.id === 'gallery-bronze' || p.id === 'skeuomorph-atelier');

  const borderAlpha =
    custom.surfaceContrast === 'deep'
      ? isLight
        ? '0.085'
        : '0.065'
      : custom.surfaceContrast === 'crisp'
        ? isLight
          ? '0.16'
          : '0.19'
        : isLight
          ? '0.105'
          : '0.085';

  // Restrained depth scale (never flashy neon bloom)
  const glowScale =
    custom.glowIntensity === 'off'
      ? '0'
      : custom.glowIntensity === 'vivid'
        ? '1.85'
        : '1';

  const radiusCard =
    custom.cornerRadius === 'sharp'
      ? '6px'
      : custom.cornerRadius === 'rounded'
        ? '24px'
        : '14px';
  const radiusInset =
    custom.cornerRadius === 'sharp'
      ? '5px'
      : custom.cornerRadius === 'rounded'
        ? '18px'
        : '10px';
  const radiusControl =
    custom.cornerRadius === 'sharp'
      ? '4px'
      : custom.cornerRadius === 'rounded'
        ? '16px'
        : '8px';

  const isFlatArchitectural = FLAT_ARCHITECTURAL_PALETTE_IDS.includes(p.id);
  const shadowRgb = isWarmLight ? '38, 29, 20' : '15, 23, 42';
  const rimRgb = isWarmLight ? '255, 250, 240' : '255, 255, 255';
  const ctaInk = getPaletteCtaTextColor(p.id, custom.accentOverride);

  const bespokeTokens: Partial<
    Record<
      ThemePaletteId,
      {
        inkPrimary: string;
        inkSecondary: string;
        inkMuted: string;
        border: string;
        borderStrong: string;
        raised: string;
        chrome: string;
      }
    >
  > = {
    'reframe-editorial': {
      inkPrimary: '#EBE8E1',
      inkSecondary: '#C6C1B7',
      inkMuted: '#8E8A82',
      border: `rgba(235, 232, 225, ${custom.surfaceContrast === 'crisp' ? '0.135' : '0.09'})`,
      borderStrong: 'rgba(235, 232, 225, 0.2)',
      raised: '#1E1E1C',
      chrome: '#111110',
    },
    'braun-spec-paper': {
      inkPrimary: '#161615',
      inkSecondary: '#393834',
      inkMuted: '#5C5A53',
      border: `rgba(22, 22, 21, ${custom.surfaceContrast === 'crisp' ? '0.18' : '0.14'})`,
      borderStrong: 'rgba(22, 22, 21, 0.3)',
      raised: '#FAF9F4',
      chrome: '#E2E0D8',
    },
    'polestar-gallery': {
      inkPrimary: '#111111',
      inkSecondary: '#383838',
      inkMuted: '#636363',
      border: `rgba(17, 17, 17, ${custom.surfaceContrast === 'crisp' ? '0.13' : '0.09'})`,
      borderStrong: 'rgba(17, 17, 17, 0.22)',
      raised: '#FFFFFF',
      chrome: '#E9E9E7',
    },
    'linear-obsidian': {
      inkPrimary: '#F4F5F8',
      inkSecondary: '#C8CDD6',
      inkMuted: '#8A909B',
      border: `rgba(255, 255, 255, ${custom.surfaceContrast === 'crisp' ? '0.115' : '0.08'})`,
      borderStrong: 'rgba(255, 255, 255, 0.16)',
      raised: '#171A21',
      chrome: '#0A0B0E',
    },
    'nothing-glyph': {
      inkPrimary: '#F5F5F3',
      inkSecondary: '#C9C9C5',
      inkMuted: '#8E8E8A',
      border: `rgba(245, 245, 243, ${custom.surfaceContrast === 'crisp' ? '0.16' : '0.115'})`,
      borderStrong: 'rgba(245, 245, 243, 0.26)',
      raised: '#18181C',
      chrome: '#0C0C0F',
    },
    'cowboy-nocturne': {
      inkPrimary: '#F3F1EC',
      inkSecondary: '#C6C3BC',
      inkMuted: '#8D929A',
      border: `rgba(243, 241, 236, ${custom.surfaceContrast === 'crisp' ? '0.13' : '0.085'})`,
      borderStrong: 'rgba(243, 241, 236, 0.19)',
      raised: '#1B2028',
      chrome: '#0E1115',
    },
    'cupertino-glass': {
      inkPrimary: '#1D1D1F',
      inkSecondary: '#424245',
      inkMuted: '#6E6E73',
      border: `rgba(29, 29, 31, ${custom.surfaceContrast === 'crisp' ? '0.13' : '0.085'})`,
      borderStrong: 'rgba(29, 29, 31, 0.18)',
      raised: '#FFFFFF',
      chrome: '#E4E9F1',
    },
    'rivian-forest': {
      inkPrimary: '#16231C',
      inkSecondary: '#33453B',
      inkMuted: '#55695E',
      border: `rgba(22, 35, 28, ${custom.surfaceContrast === 'crisp' ? '0.16' : '0.11'})`,
      borderStrong: 'rgba(22, 35, 28, 0.22)',
      raised: '#FAFBF8',
      chrome: '#DCE1D7',
    },
    'stripe-alabaster': {
      inkPrimary: '#0A2540',
      inkSecondary: '#334E68',
      inkMuted: '#5A7184',
      border: `rgba(10, 37, 64, ${custom.surfaceContrast === 'crisp' ? '0.13' : '0.09'})`,
      borderStrong: 'rgba(10, 37, 64, 0.18)',
      raised: '#FFFFFF',
      chrome: '#EBF0F6',
    },
    'apple-titanium': {
      inkPrimary: '#F5F5F7',
      inkSecondary: '#C7C7CC',
      inkMuted: '#8E8E93',
      border: `rgba(255, 255, 255, ${custom.surfaceContrast === 'crisp' ? '0.14' : '0.095'})`,
      borderStrong: 'rgba(255, 255, 255, 0.2)',
      raised: '#1C1D24',
      chrome: '#0B0C0F',
    },
    'swiss-bauhaus': {
      inkPrimary: '#111111',
      inkSecondary: '#2D2D2B',
      inkMuted: '#575652',
      border: `rgba(17, 17, 17, ${custom.surfaceContrast === 'crisp' ? '0.24' : '0.17'})`,
      borderStrong: 'rgba(17, 17, 17, 0.38)',
      raised: '#FFFFFF',
      chrome: '#E7E4DB',
    },
    'jpl-mission': {
      inkPrimary: '#E6EFFA',
      inkSecondary: '#BAC8DC',
      inkMuted: '#7D90AA',
      border: `rgba(125, 211, 252, ${custom.surfaceContrast === 'crisp' ? '0.2' : '0.135'})`,
      borderStrong: 'rgba(125, 211, 252, 0.3)',
      raised: '#162033',
      chrome: '#090E18',
    },
    'aesop-parchment': {
      inkPrimary: '#221D19',
      inkSecondary: '#463E37',
      inkMuted: '#6B6056',
      border: `rgba(34, 29, 25, ${custom.surfaceContrast === 'crisp' ? '0.16' : '0.11'})`,
      borderStrong: 'rgba(34, 29, 25, 0.22)',
      raised: '#FFFDF9',
      chrome: '#E8E1D3',
    },
    'porsche-chalk': {
      inkPrimary: '#121315',
      inkSecondary: '#32353A',
      inkMuted: '#5B6068',
      border: `rgba(18, 19, 21, ${custom.surfaceContrast === 'crisp' ? '0.17' : '0.12'})`,
      borderStrong: 'rgba(18, 19, 21, 0.26)',
      raised: '#FAFBF9',
      chrome: '#DADBD7',
    },
    'vercel-carbon': {
      inkPrimary: '#FAFAFA',
      inkSecondary: '#C8C8CC',
      inkMuted: '#8A8A93',
      border: `rgba(255, 255, 255, ${custom.surfaceContrast === 'crisp' ? '0.16' : '0.115'})`,
      borderStrong: 'rgba(255, 255, 255, 0.25)',
      raised: '#17171A',
      chrome: '#080809',
    },
    'monocle-newsprint': {
      inkPrimary: '#181816',
      inkSecondary: '#3A3935',
      inkMuted: '#626059',
      border: `rgba(24, 24, 22, ${custom.surfaceContrast === 'crisp' ? '0.18' : '0.13'})`,
      borderStrong: 'rgba(24, 24, 22, 0.26)',
      raised: '#FCFBF7',
      chrome: '#E4DECF',
    },
    'ios-liquid-glass': {
      inkPrimary: '#0B1324',
      inkSecondary: '#28364E',
      inkMuted: '#4D5E78',
      border: `rgba(255, 255, 255, ${custom.surfaceContrast === 'crisp' ? '0.82' : '0.68'})`,
      borderStrong: 'rgba(0, 102, 255, 0.32)',
      raised: '#FFFFFF',
      chrome: '#D2DFF2',
    },
    'skeuomorph-atelier': {
      inkPrimary: '#231A12',
      inkSecondary: '#463729',
      inkMuted: '#634F3C',
      border: `rgba(56, 38, 22, ${custom.surfaceContrast === 'crisp' ? '0.24' : '0.17'})`,
      borderStrong: 'rgba(56, 38, 22, 0.32)',
      raised: '#F8F2E6',
      chrome: '#C2B39B',
    },
    'spotify-obsidian': {
      inkPrimary: '#FFFFFF',
      inkSecondary: '#CECECE',
      inkMuted: '#969696',
      border: `rgba(255, 255, 255, ${custom.surfaceContrast === 'crisp' ? '0.14' : '0.09'})`,
      borderStrong: 'rgba(255, 255, 255, 0.22)',
      raised: '#1E1E1E',
      chrome: '#070707',
    },
    'notion-paper': {
      inkPrimary: '#37352F',
      inkSecondary: '#524F49',
      inkMuted: '#706D66',
      border: `rgba(55, 53, 47, ${custom.surfaceContrast === 'crisp' ? '0.15' : '0.105'})`,
      borderStrong: 'rgba(55, 53, 47, 0.22)',
      raised: '#FFFFFF',
      chrome: '#ECEAE4',
    },
    'switch-neon': {
      inkPrimary: '#232527',
      inkSecondary: '#43474B',
      inkMuted: '#646970',
      border: `rgba(35, 37, 39, ${custom.surfaceContrast === 'crisp' ? '0.15' : '0.105'})`,
      borderStrong: 'rgba(0, 127, 163, 0.36)',
      raised: '#FFFFFF',
      chrome: '#DFE1E2',
    },
    'airbnb-rausch': {
      inkPrimary: '#222222',
      inkSecondary: '#484848',
      inkMuted: '#6A6A6A',
      border: `rgba(34, 34, 34, ${custom.surfaceContrast === 'crisp' ? '0.14' : '0.095'})`,
      borderStrong: 'rgba(34, 34, 34, 0.22)',
      raised: '#FFFFFF',
      chrome: '#EEEEEE',
    },
    'leica-monochrome': {
      inkPrimary: '#F2F2F0',
      inkSecondary: '#C8C9C6',
      inkMuted: '#8D8E92',
      border: `rgba(242, 242, 240, ${custom.surfaceContrast === 'crisp' ? '0.145' : '0.095'})`,
      borderStrong: 'rgba(242, 242, 240, 0.22)',
      raised: '#1D1E24',
      chrome: '#090A0C',
    },
    'muji-linen': {
      inkPrimary: '#1F1E1B',
      inkSecondary: '#46443E',
      inkMuted: '#6C6960',
      border: `rgba(31, 30, 27, ${custom.surfaceContrast === 'crisp' ? '0.15' : '0.105'})`,
      borderStrong: 'rgba(31, 30, 27, 0.22)',
      raised: '#FFFFFF',
      chrome: '#EAE5DB',
    },
    'arc-daylight': {
      inkPrimary: '#141926',
      inkSecondary: '#3A4357',
      inkMuted: '#626C82',
      border: `rgba(20, 25, 38, ${custom.surfaceContrast === 'crisp' ? '0.135' : '0.09'})`,
      borderStrong: 'rgba(52, 81, 209, 0.28)',
      raised: '#FFFFFF',
      chrome: '#E8ECF6',
    },
    'emerald-ferry': {
      inkPrimary: '#10201B',
      inkSecondary: '#2F463F',
      inkMuted: '#536B63',
      border: `rgba(16, 32, 27, ${custom.surfaceContrast === 'crisp' ? '0.15' : '0.1'})`,
      borderStrong: 'rgba(11, 110, 79, 0.28)',
      raised: '#FFFFFF',
      chrome: '#E2ECE8',
    },
    'matcha-ceramic': {
      inkPrimary: '#1B241E',
      inkSecondary: '#3A4A3F',
      inkMuted: '#5E6E63',
      border: `rgba(27, 36, 30, ${custom.surfaceContrast === 'crisp' ? '0.15' : '0.1'})`,
      borderStrong: 'rgba(43, 106, 68, 0.28)',
      raised: '#FFFFFF',
      chrome: '#E6EBE2',
    },
    'cobalt-blueprint': {
      inkPrimary: '#0F1E3A',
      inkSecondary: '#314468',
      inkMuted: '#576A8F',
      border: `rgba(15, 30, 58, ${custom.surfaceContrast === 'crisp' ? '0.145' : '0.095'})`,
      borderStrong: 'rgba(29, 78, 216, 0.28)',
      raised: '#FFFFFF',
      chrome: '#E6EEF9',
    },
    'espresso-brass': {
      inkPrimary: '#F3EDE4',
      inkSecondary: '#CFC5B8',
      inkMuted: '#998E80',
      border: `rgba(243, 237, 228, ${custom.surfaceContrast === 'crisp' ? '0.145' : '0.095'})`,
      borderStrong: 'rgba(212, 163, 89, 0.3)',
      raised: '#241E1A',
      chrome: '#0C0A08',
    },
    'fjord-midnight': {
      inkPrimary: '#EDF5FA',
      inkSecondary: '#BDD0DE',
      inkMuted: '#8299AC',
      border: `rgba(237, 245, 250, ${custom.surfaceContrast === 'crisp' ? '0.145' : '0.095'})`,
      borderStrong: 'rgba(56, 211, 194, 0.3)',
      raised: '#182735',
      chrome: '#070E14',
    },
  };

  const bespoke = bespokeTokens[p.id];

  const themeInkPrimary =
    bespoke?.inkPrimary ?? (isLight ? (isWarmLight ? '#1C1815' : '#0F172A') : '#F1F5F9');

  const themeInkSecondary =
    bespoke?.inkSecondary ?? (isLight ? (isWarmLight ? '#3D362F' : '#283445') : '#CBD5E1');

  const themeInkMuted =
    bespoke?.inkMuted ?? (isLight ? (isWarmLight ? '#52493F' : '#465467') : '#94A3B8');

  const themeBorder =
    bespoke?.border ??
    (isLight ? `rgba(${shadowRgb}, ${borderAlpha})` : `rgba(226, 238, 255, ${borderAlpha})`);

  const themeBorderStrong =
    bespoke?.borderStrong ??
    (isLight ? `rgba(${shadowRgb}, 0.165)` : 'rgba(226, 238, 255, 0.14)');

  const themeBorderInset = isFlatArchitectural
    ? themeBorder
    : isLight
      ? `rgba(${shadowRgb}, ${custom.surfaceContrast === 'crisp' ? '0.21' : custom.surfaceContrast === 'deep' ? '0.18' : '0.16'})`
      : 'rgba(0, 0, 0, 0.56)';

  const themeRimHighlight = isFlatArchitectural
    ? isLight
      ? 'rgba(255, 255, 255, 0.65)'
      : 'rgba(255, 255, 255, 0.05)'
    : isLight
      ? `rgba(${rimRgb}, 0.84)`
      : 'rgba(255, 255, 255, 0.1)';

  const themeSurfaceCard = panelTop;
  const themeSurfaceRaised =
    bespoke?.raised ??
    (isLight ? shiftHexBrightness(panelTop, 0.34) : shiftHexBrightness(panelTop, 0.055));
  const themeSurfaceInset = isLight ? lcdTop : p.lcdTop;
  const themeSurfaceWell = isLight ? lcdMid : p.lcdMid;
  const themeSurfaceChrome =
    bespoke?.chrome ??
    (isLight ? shiftHexBrightness(canvas, -0.035) : shiftHexBrightness(panelBot, -0.14));

  const depthBoost = custom.surfaceContrast === 'deep' ? 1.22 : 1;

  const themeShadowCard = isFlatArchitectural
    ? p.id === 'ios-liquid-glass'
      ? 'inset 0 1px 0.5px rgba(255, 255, 255, 0.92), inset 0 -1px 0.5px rgba(255, 255, 255, 0.45), 0 8px 24px -8px rgba(15, 35, 75, 0.11), 0 22px 48px -18px rgba(0, 82, 204, 0.12)'
      : p.id === 'cupertino-glass' || p.id === 'airbnb-rausch' || p.id === 'arc-daylight'
        ? '0 2px 10px rgba(15, 23, 42, 0.05), 0 18px 40px -16px rgba(15, 23, 42, 0.09)'
        : p.id === 'stripe-alabaster' || p.id === 'emerald-ferry' || p.id === 'cobalt-blueprint'
          ? '0 2px 6px rgba(10, 37, 64, 0.045), 0 14px 28px -12px rgba(10, 37, 64, 0.08)'
          : isLight
            ? '0 1px 2px rgba(17, 17, 17, 0.04)'
            : p.id === 'linear-obsidian' ||
                p.id === 'apple-titanium' ||
                p.id === 'leica-monochrome' ||
                p.id === 'fjord-midnight'
              ? 'inset 0 1px 0 rgba(255, 255, 255, 0.065), 0 16px 36px -16px rgba(0, 0, 0, 0.76)'
              : '0 1px 0 rgba(255, 255, 255, 0.03), 0 18px 40px -18px rgba(0, 0, 0, 0.72)'
    : isLight
      ? `0 2px 5px rgba(${shadowRgb}, ${(0.105 * depthBoost).toFixed(3)}), 0 14px 28px -7px rgba(${shadowRgb}, ${(0.165 * depthBoost).toFixed(3)}), 0 30px 56px -14px rgba(${shadowRgb}, ${(0.185 * depthBoost).toFixed(3)}), inset 0 1px 0.5px rgba(${rimRgb}, 0.82), inset 0 -1.5px 3px rgba(${shadowRgb}, 0.08)`
      : '0 2px 6px rgba(0, 0, 0, 0.52), 0 16px 34px -8px rgba(0, 0, 0, 0.66), 0 34px 62px -16px rgba(0, 0, 0, 0.74), inset 0 1px 1px rgba(255, 255, 255, 0.09), inset 0 -2px 4px rgba(0, 0, 0, 0.45)';

  const themeShadowBar = isFlatArchitectural
    ? isLight
      ? '0 4px 16px -8px rgba(17, 17, 17, 0.08)'
      : '0 10px 30px -10px rgba(0, 0, 0, 0.75)'
    : isLight
      ? `0 2px 6px rgba(${shadowRgb}, 0.095), 0 14px 30px -8px rgba(${shadowRgb}, 0.155), inset 0 1px 0.5px rgba(${rimRgb}, 0.8), inset 0 -1.5px 2.5px rgba(${shadowRgb}, 0.065)`
      : '0 2px 6px rgba(0, 0, 0, 0.52), 0 16px 34px -8px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.1), inset 0 -1.5px 3px rgba(0, 0, 0, 0.42)';

  const themeShadowInset = isFlatArchitectural
    ? 'none'
    : isLight
      ? `inset 0 2px 4px rgba(${shadowRgb}, ${(0.165 * depthBoost).toFixed(3)}), inset 0 8px 18px -4px rgba(${shadowRgb}, ${(0.215 * depthBoost).toFixed(3)}), inset 0 0 9px rgba(${shadowRgb}, ${(0.085 * depthBoost).toFixed(3)})`
      : 'inset 0 2px 5px rgba(0, 0, 0, 0.7), inset 0 9px 18px -4px rgba(0, 0, 0, 0.78), inset 0 0 10px rgba(0, 0, 0, 0.42)';

  const themeShadowWell = isFlatArchitectural
    ? 'none'
    : isLight
      ? `inset 0 2.5px 5px rgba(${shadowRgb}, ${(0.195 * depthBoost).toFixed(3)}), inset 0 10px 22px -5px rgba(${shadowRgb}, ${(0.245 * depthBoost).toFixed(3)}), inset 0 0 11px rgba(${shadowRgb}, ${(0.105 * depthBoost).toFixed(3)})`
      : 'inset 0 3px 6px rgba(0, 0, 0, 0.78), inset 0 11px 22px -5px rgba(0, 0, 0, 0.86), inset 0 0 12px rgba(0, 0, 0, 0.48)';

  const themeShadowControl = isFlatArchitectural
    ? 'none'
    : isLight
      ? `0 2px 4px rgba(${shadowRgb}, 0.105), 0 7px 15px -4px rgba(${shadowRgb}, 0.145), inset 0 1px 0.5px rgba(${rimRgb}, 0.88), inset 0 -1.5px 2.5px rgba(${shadowRgb}, 0.075)`
      : '0 2px 4px rgba(0, 0, 0, 0.54), 0 7px 15px -4px rgba(0, 0, 0, 0.58), inset 0 1px 1px rgba(255, 255, 255, 0.1), inset 0 -1.5px 3px rgba(0, 0, 0, 0.42)';

  const themeShadowCta = isFlatArchitectural
    ? isLight
      ? `0 4px 12px -4px rgba(${accentRgb}, 0.24)`
      : `0 8px 20px -6px rgba(${accentRgb}, 0.32)`
    : isLight
      ? `0 2px 5px rgba(${shadowRgb}, 0.16), 0 10px 22px -5px rgba(${accentRgb}, 0.34), inset 0 1px 0.5px rgba(255, 255, 255, 0.34), inset 0 -1.5px 3px rgba(0, 0, 0, 0.18)`
      : `0 2px 6px rgba(0, 0, 0, 0.54), 0 10px 22px -5px rgba(${accentRgb}, 0.38), inset 0 1px 1px rgba(255, 255, 255, 0.24), inset 0 -1.5px 3px rgba(0, 0, 0, 0.26)`;

  return {
    '--theme-mode': p.mode,
    '--theme-ink-primary': themeInkPrimary,
    '--theme-ink-secondary': themeInkSecondary,
    '--theme-ink-muted': themeInkMuted,
    '--theme-cta-ink': ctaInk,
    '--theme-accent-ink': accentSoft,
    '--theme-eco-ink': ecoInk,
    '--theme-surface-card': themeSurfaceCard,
    '--theme-surface-raised': themeSurfaceRaised,
    '--theme-surface-inset': themeSurfaceInset,
    '--theme-surface-well': themeSurfaceWell,
    '--theme-surface-chrome': themeSurfaceChrome,
    '--theme-border': themeBorder,
    '--theme-border-strong': themeBorderStrong,
    '--theme-border-inset': themeBorderInset,
    '--theme-rim-highlight': themeRimHighlight,
    '--theme-shadow-card': themeShadowCard,
    '--theme-shadow-bar': themeShadowBar,
    '--theme-shadow-inset': themeShadowInset,
    '--theme-shadow-well': themeShadowWell,
    '--theme-shadow-control': themeShadowControl,
    '--theme-shadow-cta': themeShadowCta,
    '--cockpit-canvas': canvas,
    '--cockpit-canvas-elevated': canvasElevated,
    '--cockpit-nav-bg': p.navBg,
    '--cockpit-bezel-top': bezelTop,
    '--cockpit-bezel-mid': bezelMid,
    '--cockpit-bezel-bot': bezelBot,
    '--cockpit-lcd-top': lcdTop,
    '--cockpit-lcd-mid': lcdMid,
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
    '--cockpit-radius-inset': radiusInset,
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
  root.dataset.themeMode = palette.mode;
  root.dataset.surfaceContrast = custom.surfaceContrast;
  root.dataset.cornerRadius = custom.cornerRadius;
  root.dataset.glowIntensity = custom.glowIntensity;
  root.classList.toggle('dark', palette.mode === 'dark');
  root.style.colorScheme = palette.mode;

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
