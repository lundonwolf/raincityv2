import {
  DEFAULT_THEME_CUSTOMIZATION,
  DEFAULT_THEME_PALETTE_ID,
  normalizeThemeCustomization,
  resolveThemePaletteId,
  type ThemeCustomization,
  type ThemePaletteId,
} from './themePalettes';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  normalizeTypographySettings,
  type TypographySettings,
} from './typographySettings';

export const LAYOUT_ARCHITECTURES = [
  'cockpit',
  'reframe-spatial',
  'braun-spec',
  'polestar-gallery',
  'linear-os',
  'nothing-cad',
  'cowboy-noir',
  'macos-cupertino',
  'rivian-expedition',
  'stripe-ledger',
  'apple-pro',
  'swiss-poster',
  'nasa-telemetry',
  'aesop-atelier',
  'porsche-gt',
  'vercel-mono',
  'monocle-broadsheet',
  'ios-glass',
  'skeuomorph-leather',
  'spotify-encore',
  'notion-wiki',
  'switch-console',
  'airbnb-concierge',
  'leica-studio',
  'muji-calm',
  'arc-studio',
  'seattle-civic',
] as const;
export type LayoutArchitectureId = (typeof LAYOUT_ARCHITECTURES)[number];

export const DEFAULT_LAYOUT_ARCHITECTURE: LayoutArchitectureId = 'cockpit';
export const DEFAULT_DESIGN_PRESET_ID = 'silver-cockpit';
export const CUSTOM_DESIGN_PRESET_STORAGE_KEY = 'rain_city_scooter_custom_design_presets_v1';

export const LAYOUT_ARCHITECTURE_META: readonly {
  id: LayoutArchitectureId;
  name: string;
  shortLabel: string;
  surfaceModeLabel: string;
  description: string;
}[] = [
  {
    id: 'cockpit',
    name: 'Tactile Hardware Cockpit',
    shortLabel: 'Cockpit Layout',
    surfaceModeLabel: 'Shadowed Inset',
    description:
      'Structured instrument deck with split hero stage, rotary category dial, recessed LCD service package readout, and anodized cards.',
  },
  {
    id: 'reframe-spatial',
    name: 'ReframeHK Spatial Canvas',
    shortLabel: 'ReframeHK Spatial',
    surfaceModeLabel: 'Flat Editorial',
    description:
      'Interactive 2D draggable & fly-to spatial tile studio with central warm-bone statement card, editorial serif accents, and live Seattle coordinate HUD.',
  },
  {
    id: 'braun-spec',
    name: 'Dieter Rams Industrial Spec-Sheet',
    shortLabel: 'Braun / TE Spec',
    surfaceModeLabel: '1px Schematic Paper',
    description:
      'Teenage Engineering & Braun inspired technical manual layout with exposed 1px schematic grid lines, tabular monospace hardware ledger, and surgical safety-orange accents.',
  },
  {
    id: 'polestar-gallery',
    name: 'Polestar Nordic Mobility Showroom',
    shortLabel: 'Polestar Showroom',
    surfaceModeLabel: 'Architectural Gallery',
    description:
      'Stockholm gallery minimalism with pale architectural stages, austere monochrome grotesque typography, unadorned studio photography, and quiet arrow-link actions.',
  },
  {
    id: 'linear-os',
    name: 'Linear / Raycast Precision Dark OS',
    shortLabel: 'Linear Dark OS',
    surfaceModeLabel: 'Subpixel Dark Glass',
    description:
      'Ultra-calm obsidian workspace featuring a live quick-filter command bar for services & 172 fault codes, keycap shortcuts, and subpixel hairline bento modules.',
  },
  {
    id: 'nothing-cad',
    name: 'Nothing Tech Transparent CAD',
    shortLabel: 'Nothing CAD',
    surfaceModeLabel: 'Dot-Matrix Blueprint',
    description:
      'Transparent hardware engineering framing with Doto LED dot-matrix headers, subtle corner registration crosshairs, chalk-on-carbon contrast, and crimson glyph indicators.',
  },
  {
    id: 'cowboy-noir',
    name: 'Cowboy / VanMoof Night Mobility',
    shortLabel: 'Cowboy Night Noir',
    surfaceModeLabel: 'Nocturnal Showcase',
    description:
      'Cinematic nocturnal urban mobility stage with condensed display headlines, interactive rider repair configurator strip, and warm electric sand-gold accents.',
  },
  {
    id: 'macos-cupertino',
    name: 'macOS Sequoia & iOS Control Center',
    shortLabel: 'macOS / iOS',
    surfaceModeLabel: 'Cupertino Vibrancy',
    description:
      'Authentic Cupertino desktop & mobile OS workspace with switchable macOS Finder window chrome, iOS squircle Control Center widgets, Spotlight search, and floating translucent Dock.',
  },
  {
    id: 'rivian-expedition',
    name: 'Rivian Pacific NW Field Dispatch',
    shortLabel: 'Rivian Field',
    surfaceModeLabel: 'Organic Trail Atlas',
    description:
      'Warm sage-limestone outdoor mobility field guide with interactive Seattle terrain & weather route presets, range/brake readiness cards, and deep evergreen pine accents.',
  },
  {
    id: 'stripe-ledger',
    name: 'Stripe Transparent Rate Ledger',
    shortLabel: 'Stripe Ledger',
    surfaceModeLabel: 'Crisp Pearl Ledger',
    description:
      'Editorial fintech clarity featuring an interactive flat-rate vs shop invoice simulator, $45 diagnostic credit toggle, and structured itemized labor tables.',
  },
  {
    id: 'apple-pro',
    name: 'iOS Dark & Apple Pro Titanium Bento',
    shortLabel: 'iOS Dark / Pro',
    surfaceModeLabel: 'Machined Titanium',
    description:
      'OLED spatial titanium Bento architecture with interactive scooter subsystem X-Ray inspector tabs (Drivetrain, Brakes, Lithium BMS, Suspension) and anodized blue actions.',
  },
  {
    id: 'swiss-poster',
    name: 'Swiss International Modular Grid',
    shortLabel: 'Swiss Grid',
    surfaceModeLabel: 'Archival Poster Rule',
    description:
      'Josef Müller-Brockmann inspired asymmetric typographic poster grid with oversized tabular index numerals, 1px structural rules, and Zurich vermilion accents.',
  },
  {
    id: 'nasa-telemetry',
    name: 'NASA / JPL Diagnostic Telemetry Console',
    shortLabel: 'NASA Telemetry',
    surfaceModeLabel: 'Instrument Bay',
    description:
      'Deep-space electrical laboratory console with interactive subsystem fault-code matrix, SVG battery voltage-sag curve, and calibrated phosphor-cyan readouts.',
  },
  {
    id: 'aesop-atelier',
    name: 'Aesop Apothecary Workshop Monograph',
    shortLabel: 'Aesop Monograph',
    surfaceModeLabel: 'Warm Cotton Stock',
    description:
      'Calm literary two-column frontispiece on warm cotton parchment with numbered repair catalogue rows, single-mechanic margin notes, and apothecary umber accents.',
  },
  {
    id: 'porsche-gt',
    name: 'Porsche Weissach Dynamics Pit Wall',
    shortLabel: 'Porsche GT',
    surfaceModeLabel: 'Chalk Aero Panel',
    description:
      'Motorsport Chalk spec wall with condensed athletic headlines, interactive brake/tire/stem/controller inspection spec tabs, and Guards Red primary triggers.',
  },
  {
    id: 'vercel-mono',
    name: 'Vercel Pure Monochrome Grid',
    shortLabel: 'Vercel Mono',
    surfaceModeLabel: '1px Carbon Matrix',
    description:
      'Zero-chrome pure monochrome #050505 structural grid with intersection crosshairs and an interactive 3-step symptom-to-service triage builder.',
  },
  {
    id: 'monocle-broadsheet',
    name: 'Monocle Mobility Broadsheet Gazette',
    shortLabel: 'Monocle Gazette',
    surfaceModeLabel: 'Newsprint Column',
    description:
      'Three-column editorial broadsheet front page on warm newsprint stock pairing lead Seattle mobility dispatches, live manual archives, and classified flat-rate repair tariffs.',
  },
  {
    id: 'ios-glass',
    name: 'iOS Liquid Glass Refractive OS',
    shortLabel: 'iOS Liquid Glass',
    surfaceModeLabel: 'Refractive Liquid Glass',
    description:
      'Optical refractive iOS Liquid Glass architecture with switchable atmospheric daylight prisms, specular translucent glass capsules, and interactive Live Activity repair queue.',
  },
  {
    id: 'skeuomorph-leather',
    name: 'Classic Skeuomorphic Workshop Folio',
    shortLabel: 'Skeuomorphic Folio',
    surfaceModeLabel: 'Stitched Leather & Brass',
    description:
      'Rich tactile skeuomorphism combining a stitched saddle-leather mechanic binder, physical rocker toggle switches, yellow ruled legal-pad work order, and recessed multimeter bay.',
  },
  {
    id: 'spotify-encore',
    name: 'Spotify Encore Audio & Queue Deck',
    shortLabel: 'Spotify Encore',
    surfaceModeLabel: 'Obsidian Player Stage',
    description:
      'Three-pane Spotify desktop player architecture with a Your Library repair playlist rail, interactive numbered service tracklist, and docked Now Playing dispatch estimate bar.',
  },
  {
    id: 'notion-wiki',
    name: 'Notion Connected Wiki & Database',
    shortLabel: 'Notion Wiki',
    surfaceModeLabel: 'Warm Paper Database',
    description:
      'Clean Notion document & linked database workspace featuring structured page properties and live switching between Table View, Kanban Board View, and Fault Code Wiki.',
  },
  {
    id: 'switch-console',
    name: 'Nintendo Switch Horizon Home Deck',
    shortLabel: 'Nintendo Switch',
    surfaceModeLabel: 'Console Cartridge Grid',
    description:
      'Tactile Nintendo Switch Home Menu featuring square interactive repair cartridge tiles with Joy-Con Neon Red/Blue selection rings, circular system applets, and button legend bar.',
  },
  {
    id: 'airbnb-concierge',
    name: 'Airbnb Doorstep Concierge & Reserve',
    shortLabel: 'Airbnb Reserve',
    surfaceModeLabel: 'Gallery & Reserve Card',
    description:
      'Hospitality-grade service listing showcase paired with an interactive sticky Doorstep Reservation calculator card for picking operating days, arrival windows, and mobile repairs.',
  },
  {
    id: 'leica-studio',
    name: 'Leica Optical Atelier & Bench Inspector',
    shortLabel: 'Leica Atelier',
    surfaceModeLabel: 'Matte Optical Dark',
    description:
      'Precision optical dark studio featuring an interactive two-pane Repair Bench Inspector where clicking any service reveals its full checklist alongside a live estimate strip.',
  },
  {
    id: 'muji-calm',
    name: 'Muji Calm Craft Directory',
    shortLabel: 'Muji Calm',
    surfaceModeLabel: 'Unbleached Paper',
    description:
      'Quiet Japanese utilitarian catalog on warm unbleached linen paper with generous whitespace, clear step-by-step mobile service notes, and an effortless two-column repair index.',
  },
  {
    id: 'arc-studio',
    name: 'Arc Split-Canvas Workspace',
    shortLabel: 'Arc Studio',
    surfaceModeLabel: 'Framed Split Canvas',
    description:
      'Modern split-canvas workspace pairing a persistent left service rail & live estimate dock with an airy white right-hand stage for browsing repairs and diagnostics.',
  },
  {
    id: 'seattle-civic',
    name: 'Seattle Transit & Mobility Schedule',
    shortLabel: 'Seattle Civic',
    surfaceModeLabel: 'PNW Timetable Sheet',
    description:
      'Pacific Northwest civic mobility layout with Seattle neighborhood coverage strip, crisp flat-rate repair schedule table, and a sticky mobile dispatch itinerary card.',
  },
] as const;

export function getLayoutArchitectureMeta(layoutId: unknown): (typeof LAYOUT_ARCHITECTURE_META)[number] {
  return (
    LAYOUT_ARCHITECTURE_META.find((item) => item.id === layoutId) ?? LAYOUT_ARCHITECTURE_META[0]
  );
}

export interface DesignPresetThemeState {
  layoutArchitecture: LayoutArchitectureId;
  activeDesignPresetId: string;
  colorPalette: ThemePaletteId;
  themeCustomization: ThemeCustomization;
  typography: TypographySettings;
}

export interface DesignPresetRecord {
  id: string;
  name: string;
  shortLabel?: string;
  subtitle: string;
  badge: string;
  builtIn: boolean;
  layoutArchitecture: LayoutArchitectureId;
  colorPalette: ThemePaletteId;
  themeCustomization: ThemeCustomization;
  typography: TypographySettings;
  sortOrder: number;
  updatedAtIso?: string;
}

export const REFRAME_HK_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const TEENAGE_BRAUN_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'archivo',
  h2Font: 'archivo',
  h3Font: 'archivo',
  h4Font: 'archivo',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'ibm-plex-mono',
  brandFont: 'archivo',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'archivo',
};

export const POLESTAR_SHOWROOM_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'manrope',
  h2Font: 'manrope',
  h3Font: 'manrope',
  h4Font: 'manrope',
  paragraphFont: 'manrope',
  timeFont: 'jetbrains-mono',
  brandFont: 'manrope',
  monoFont: 'jetbrains-mono',
  buttonFont: 'manrope',
};

export const LINEAR_RAYCAST_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const NOTHING_TECH_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'doto',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'doto',
  brandFont: 'doto',
  monoFont: 'space-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const COWBOY_URBAN_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'oswald',
  h2Font: 'oswald',
  h3Font: 'dm-sans',
  h4Font: 'dm-sans',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'oswald',
  monoFont: 'jetbrains-mono',
  buttonFont: 'dm-sans',
};

export const MACOS_CUPERTINO_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'dm-sans',
};

export const RIVIAN_ADVENTURE_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'outfit',
  h2Font: 'outfit',
  h3Font: 'outfit',
  h4Font: 'outfit',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'outfit',
  monoFont: 'jetbrains-mono',
  buttonFont: 'dm-sans',
};

export const STRIPE_LEDGER_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'manrope',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'manrope',
};

export const APPLE_PRO_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'outfit',
  h2Font: 'outfit',
  h3Font: 'outfit',
  h4Font: 'outfit',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'outfit',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const SWISS_POSTER_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'archivo',
  h2Font: 'archivo',
  h3Font: 'archivo',
  h4Font: 'archivo',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'ibm-plex-mono',
  brandFont: 'archivo',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const NASA_TELEMETRY_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'chakra-petch',
  h2Font: 'chakra-petch',
  h3Font: 'chakra-petch',
  h4Font: 'chakra-petch',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'ibm-plex-mono',
  brandFont: 'chakra-petch',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const AESOP_ATELIER_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'cormorant-garamond',
  h2Font: 'cormorant-garamond',
  h3Font: 'cormorant-garamond',
  h4Font: 'lora',
  paragraphFont: 'lora',
  timeFont: 'ibm-plex-mono',
  brandFont: 'cormorant-garamond',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'lora',
};

export const PORSCHE_GT_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'oswald',
  h2Font: 'oswald',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'oswald',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const VERCEL_MONO_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'dm-sans',
};

export const MONOCLE_BROADSHEET_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'fraunces',
  h2Font: 'fraunces',
  h3Font: 'fraunces',
  h4Font: 'lora',
  paragraphFont: 'lora',
  timeFont: 'ibm-plex-mono',
  brandFont: 'fraunces',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'lora',
};

export const IOS_LIQUID_GLASS_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'dm-sans',
  timeFont: 'outfit',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const SKEUOMORPHIC_STUDIO_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'merriweather',
  h2Font: 'merriweather',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'share-tech-mono',
  brandFont: 'merriweather',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const SPOTIFY_ENCORE_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'dm-sans',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const NOTION_WIKI_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'lora',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'ibm-plex-mono',
  brandFont: 'lora',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const NINTENDO_SWITCH_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'outfit',
  h2Font: 'outfit',
  h3Font: 'outfit',
  h4Font: 'outfit',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'outfit',
  monoFont: 'jetbrains-mono',
  buttonFont: 'outfit',
};

export const AIRBNB_CONCIERGE_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'manrope',
  h2Font: 'manrope',
  h3Font: 'manrope',
  h4Font: 'manrope',
  paragraphFont: 'plus-jakarta-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'manrope',
  monoFont: 'jetbrains-mono',
  buttonFont: 'manrope',
};

export const LEICA_ATELIER_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'outfit',
  h2Font: 'outfit',
  h3Font: 'outfit',
  h4Font: 'outfit',
  paragraphFont: 'dm-sans',
  timeFont: 'ibm-plex-mono',
  brandFont: 'outfit',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'outfit',
};

export const MUJI_CALM_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'manrope',
  h2Font: 'manrope',
  h3Font: 'manrope',
  h4Font: 'manrope',
  paragraphFont: 'dm-sans',
  timeFont: 'ibm-plex-mono',
  brandFont: 'manrope',
  monoFont: 'ibm-plex-mono',
  buttonFont: 'manrope',
};

export const ARC_STUDIO_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'plus-jakarta-sans',
  h2Font: 'plus-jakarta-sans',
  h3Font: 'plus-jakarta-sans',
  h4Font: 'plus-jakarta-sans',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'plus-jakarta-sans',
  monoFont: 'jetbrains-mono',
  buttonFont: 'plus-jakarta-sans',
};

export const SEATTLE_CIVIC_TYPOGRAPHY_SETTINGS: TypographySettings = {
  h1Font: 'archivo',
  h2Font: 'archivo',
  h3Font: 'archivo',
  h4Font: 'archivo',
  paragraphFont: 'dm-sans',
  timeFont: 'jetbrains-mono',
  brandFont: 'archivo',
  monoFont: 'jetbrains-mono',
  buttonFont: 'archivo',
};

export const BUILT_IN_DESIGN_PRESETS: readonly DesignPresetRecord[] = [
  {
    id: 'silver-cockpit',
    name: 'Brushed Silver Cockpit',
    shortLabel: 'Silver Cockpit',
    subtitle:
      'Anodized brushed silver-aluminum housings, deep gunmetal-silver shadowed insets, tactile LCD package deck, and rotary category selector.',
    badge: '01 · Saved Theme',
    builtIn: true,
    layoutArchitecture: 'cockpit',
    colorPalette: DEFAULT_THEME_PALETTE_ID,
    themeCustomization: { ...DEFAULT_THEME_CUSTOMIZATION },
    typography: { ...DEFAULT_TYPOGRAPHY_SETTINGS },
    sortOrder: 1,
  },
  {
    id: 'reframe-hk',
    name: 'ReframeHK Spatial Studio',
    shortLabel: 'ReframeHK',
    subtitle:
      'Ground-up 2D draggable & fly-to spatial tile canvas on #0F0F0E matte carbon with warm bone #ECE9E2 hero card, #FF521B signal vermilion, and italic editorial serif contrast.',
    badge: '02 · ReframeHK',
    builtIn: true,
    layoutArchitecture: 'reframe-spatial',
    colorPalette: 'reframe-editorial',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...REFRAME_HK_TYPOGRAPHY_SETTINGS },
    sortOrder: 2,
  },
  {
    id: 'teenage-braun',
    name: 'Teenage Engineering / Braun',
    shortLabel: 'Braun / TE',
    subtitle:
      'Dieter Rams industrial specification sheet on #EAE9E2 matte paper with exposed 1px schematic grid lines, IBM Plex Mono hardware tables, and #FF5400 safety orange.',
    badge: '03 · Braun / TE',
    builtIn: true,
    layoutArchitecture: 'braun-spec',
    colorPalette: 'braun-spec-paper',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...TEENAGE_BRAUN_TYPOGRAPHY_SETTINGS },
    sortOrder: 3,
  },
  {
    id: 'polestar-showroom',
    name: 'Polestar Nordic Showroom',
    shortLabel: 'Polestar',
    subtitle:
      'Austere Stockholm gallery-gray #EFEFEF mobility showroom with single-family Manrope grotesque typography, architectural whitespace, and quiet monochrome arrow actions.',
    badge: '04 · Polestar',
    builtIn: true,
    layoutArchitecture: 'polestar-gallery',
    colorPalette: 'polestar-gallery',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...POLESTAR_SHOWROOM_TYPOGRAPHY_SETTINGS },
    sortOrder: 4,
  },
  {
    id: 'linear-raycast',
    name: 'Linear / Raycast Dark OS',
    shortLabel: 'Linear OS',
    subtitle:
      'Calm #08090A obsidian workspace with an instant service & 172-fault-code quick-filter command bar, keyboard keycap shortcuts, subpixel borders, and #5E6AD2 electric indigo.',
    badge: '05 · Linear OS',
    builtIn: true,
    layoutArchitecture: 'linear-os',
    colorPalette: 'linear-obsidian',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...LINEAR_RAYCAST_TYPOGRAPHY_SETTINGS },
    sortOrder: 5,
  },
  {
    id: 'nothing-tech',
    name: 'Nothing Tech Transparent CAD',
    shortLabel: 'Nothing CAD',
    subtitle:
      'Transparent hardware blueprint framing on #0A0A0C carbon with Doto LED dot-matrix headers, corner registration marks, Space Mono specs, and #D71921 Nothing crimson.',
    badge: '06 · Nothing Tech',
    builtIn: true,
    layoutArchitecture: 'nothing-cad',
    colorPalette: 'nothing-glyph',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...NOTHING_TECH_TYPOGRAPHY_SETTINGS },
    sortOrder: 6,
  },
  {
    id: 'cowboy-urban',
    name: 'Cowboy / VanMoof Night Mobility',
    shortLabel: 'Cowboy Noir',
    subtitle:
      'Nocturnal #0C0E11 wet-asphalt editorial showcase with condensed Oswald display headlines, interactive rider repair configurator cards, and #E5C158 warm electric sand.',
    badge: '07 · Cowboy Noir',
    builtIn: true,
    layoutArchitecture: 'cowboy-noir',
    colorPalette: 'cowboy-nocturne',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...COWBOY_URBAN_TYPOGRAPHY_SETTINGS },
    sortOrder: 7,
  },
  {
    id: 'macos-cupertino',
    name: 'macOS Sequoia & iOS Cupertino',
    shortLabel: 'macOS / iOS',
    subtitle:
      'Frosted Cupertino #EDF1F7 vibrancy with switchable macOS Finder desktop window chrome, iOS 18 squircle Control Center widgets, Spotlight search, and floating translucent Dock.',
    badge: '08 · macOS / iOS',
    builtIn: true,
    layoutArchitecture: 'macos-cupertino',
    colorPalette: 'cupertino-glass',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'rounded',
      glowIntensity: 'off',
    },
    typography: { ...MACOS_CUPERTINO_TYPOGRAPHY_SETTINGS },
    sortOrder: 8,
  },
  {
    id: 'rivian-adventure',
    name: 'Rivian Pacific NW Adventure',
    shortLabel: 'Rivian Field',
    subtitle:
      'Warm sage-limestone #E6E9E2 trail dispatch guide with interactive Seattle hill & rain commuter presets, weatherproofing packages, and #1B4D3E evergreen pine.',
    badge: '09 · Rivian PNW',
    builtIn: true,
    layoutArchitecture: 'rivian-expedition',
    colorPalette: 'rivian-forest',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...RIVIAN_ADVENTURE_TYPOGRAPHY_SETTINGS },
    sortOrder: 9,
  },
  {
    id: 'stripe-fintech',
    name: 'Stripe Transparent Ledger',
    shortLabel: 'Stripe Ledger',
    subtitle:
      'Crisp #F6F9FC architectural pearl rate sheet featuring an interactive flat-rate vs traditional shop invoice simulator, $45 diagnostic credit toggle, and #4F46E5 iris indigo.',
    badge: '10 · Stripe Ledger',
    builtIn: true,
    layoutArchitecture: 'stripe-ledger',
    colorPalette: 'stripe-alabaster',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...STRIPE_LEDGER_TYPOGRAPHY_SETTINGS },
    sortOrder: 10,
  },
  {
    id: 'apple-titanium',
    name: 'iOS Dark / Apple Pro Titanium',
    shortLabel: 'iOS Dark Pro',
    subtitle:
      'Spatial #050507 OLED titanium Bento grid with interactive scooter subsystem X-Ray inspector tabs (Drivetrain, Brakes, Lithium BMS, Suspension) and #2997FF anodized blue.',
    badge: '11 · iOS Dark Pro',
    builtIn: true,
    layoutArchitecture: 'apple-pro',
    colorPalette: 'apple-titanium',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'rounded',
      glowIntensity: 'off',
    },
    typography: { ...APPLE_PRO_TYPOGRAPHY_SETTINGS },
    sortOrder: 11,
  },
  {
    id: 'swiss-international',
    name: 'Swiss International Poster Grid',
    shortLabel: 'Swiss Grid',
    subtitle:
      'Josef Müller-Brockmann modular poster grid on #F2F0EA gallery stock with stark 1px architectural rules, oversized tabular numerals, and #D9231A Zurich vermilion.',
    badge: '12 · Swiss Grid',
    builtIn: true,
    layoutArchitecture: 'swiss-poster',
    colorPalette: 'swiss-bauhaus',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...SWISS_POSTER_TYPOGRAPHY_SETTINGS },
    sortOrder: 12,
  },
  {
    id: 'nasa-jpl',
    name: 'NASA / JPL Telemetry Console',
    shortLabel: 'NASA / JPL',
    subtitle:
      'Deep-space #070B12 diagnostic instrument console with interactive 9-subsystem fault telemetry filter, SVG voltage-sag calibration curve, and #38BDF8 phosphor cyan.',
    badge: '13 · NASA / JPL',
    builtIn: true,
    layoutArchitecture: 'nasa-telemetry',
    colorPalette: 'jpl-mission',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...NASA_TELEMETRY_TYPOGRAPHY_SETTINGS },
    sortOrder: 13,
  },
  {
    id: 'aesop-editorial',
    name: 'Aesop Apothecary Monograph',
    shortLabel: 'Aesop Atelier',
    subtitle:
      'Literary two-column workshop monograph on #F3EEE4 warm cotton parchment with Cormorant Garamond & Lora serif typography, numbered repair catalogue, and #7C3215 umber.',
    badge: '14 · Aesop Atelier',
    builtIn: true,
    layoutArchitecture: 'aesop-atelier',
    colorPalette: 'aesop-parchment',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...AESOP_ATELIER_TYPOGRAPHY_SETTINGS },
    sortOrder: 14,
  },
  {
    id: 'porsche-motorsport',
    name: 'Porsche Weissach Pit Wall',
    shortLabel: 'Porsche GT',
    subtitle:
      'Motorsport Chalk #E4E5E2 performance tuning deck with condensed Oswald headlines, interactive brake/tire/stem/controller inspection spec tabs, and #C9001A Guards Red.',
    badge: '15 · Porsche GT',
    builtIn: true,
    layoutArchitecture: 'porsche-gt',
    colorPalette: 'porsche-chalk',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...PORSCHE_GT_TYPOGRAPHY_SETTINGS },
    sortOrder: 15,
  },
  {
    id: 'vercel-geist',
    name: 'Vercel Monochrome Grid',
    shortLabel: 'Vercel Mono',
    subtitle:
      'Zero-chrome #050505 pure monochrome structural matrix with corner intersection markers, 3-step symptom-to-service triage builder, and #FAFAFA high-contrast white actions.',
    badge: '16 · Vercel Mono',
    builtIn: true,
    layoutArchitecture: 'vercel-mono',
    colorPalette: 'vercel-carbon',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...VERCEL_MONO_TYPOGRAPHY_SETTINGS },
    sortOrder: 16,
  },
  {
    id: 'monocle-chronicle',
    name: 'Monocle Mobility Broadsheet',
    shortLabel: 'Monocle',
    subtitle:
      'Warm #EFEAE0 broadsheet newsprint gazette with Fraunces & Lora editorial columns, live Seattle workshop dispatches, and classified flat-rate repair tariffs in #1D3557 navy.',
    badge: '17 · Monocle',
    builtIn: true,
    layoutArchitecture: 'monocle-broadsheet',
    colorPalette: 'monocle-newsprint',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...MONOCLE_BROADSHEET_TYPOGRAPHY_SETTINGS },
    sortOrder: 17,
  },
  {
    id: 'ios-liquid-glass',
    name: 'iOS Liquid Glass OS',
    shortLabel: 'iOS Liquid Glass',
    subtitle:
      'Optical refractive iOS Liquid Glass panes over switchable daylight sky-prism backdrops with 1px specular light rims, Live Activity repair capsule, and #0066FF sapphire blue.',
    badge: '18 · iOS Glass',
    builtIn: true,
    layoutArchitecture: 'ios-glass',
    colorPalette: 'ios-liquid-glass',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'rounded',
      glowIntensity: 'off',
    },
    typography: { ...IOS_LIQUID_GLASS_TYPOGRAPHY_SETTINGS },
    sortOrder: 18,
  },
  {
    id: 'skeuomorphic-studio',
    name: 'Classic Skeuomorphic Folio',
    shortLabel: 'Skeuomorphic',
    subtitle:
      'Tactile stitched saddle-leather & linen binder with physical brushed-metal rocker toggle switches, yellow ruled legal-pad work order, brass rivets, and recessed multimeter readout.',
    badge: '19 · Skeuomorph',
    builtIn: true,
    layoutArchitecture: 'skeuomorph-leather',
    colorPalette: 'skeuomorph-atelier',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'deep',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...SKEUOMORPHIC_STUDIO_TYPOGRAPHY_SETTINGS },
    sortOrder: 19,
  },
  {
    id: 'spotify-encore',
    name: 'Spotify Encore Player',
    shortLabel: 'Spotify Encore',
    subtitle:
      'Deep #090909 Spotify desktop player workspace with Your Library service mixes, interactive numbered repair tracklist, docked Now Playing estimate bar, and #1ED760 Encore green.',
    badge: '20 · Spotify',
    builtIn: true,
    layoutArchitecture: 'spotify-encore',
    colorPalette: 'spotify-obsidian',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...SPOTIFY_ENCORE_TYPOGRAPHY_SETTINGS },
    sortOrder: 20,
  },
  {
    id: 'notion-workspace',
    name: 'Notion Wiki & Database',
    shortLabel: 'Notion Wiki',
    subtitle:
      'Warm #F7F6F3 Notion workspace page with structured workshop properties and live switching between Database Table View, Kanban Category Board, and 172-Code Fault Wiki.',
    badge: '21 · Notion',
    builtIn: true,
    layoutArchitecture: 'notion-wiki',
    colorPalette: 'notion-paper',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...NOTION_WIKI_TYPOGRAPHY_SETTINGS },
    sortOrder: 21,
  },
  {
    id: 'nintendo-switch',
    name: 'Nintendo Switch Horizon',
    shortLabel: 'Nintendo Switch',
    subtitle:
      'Crisp #EBECEC console home deck featuring interactive square repair cartridge tiles, Joy-Con #D90011 Neon Red & #007FA3 Neon Blue accents, circular system applets, and button bar.',
    badge: '22 · Switch OS',
    builtIn: true,
    layoutArchitecture: 'switch-console',
    colorPalette: 'switch-neon',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...NINTENDO_SWITCH_TYPOGRAPHY_SETTINGS },
    sortOrder: 22,
  },
  {
    id: 'airbnb-belong',
    name: 'Airbnb Doorstep Reserve',
    shortLabel: 'Airbnb Reserve',
    subtitle:
      'Clean #F7F7F7 service showcase paired with an interactive sticky Doorstep Reservation widget for selecting operating days, arrival windows, and #D90B3E Rausch CTAs.',
    badge: '23 · Airbnb',
    builtIn: true,
    layoutArchitecture: 'airbnb-concierge',
    colorPalette: 'airbnb-rausch',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'rounded',
      glowIntensity: 'off',
    },
    typography: { ...AIRBNB_CONCIERGE_TYPOGRAPHY_SETTINGS },
    sortOrder: 23,
  },
  {
    id: 'leica-atelier',
    name: 'Leica Optical Atelier',
    shortLabel: 'Leica Atelier',
    subtitle:
      'Matte #0C0D0F obsidian precision stage with an interactive two-pane Repair Bench Inspector, brushed silver hairlines, and signature #D91E2A optical crimson.',
    badge: '24 · Leica',
    builtIn: true,
    layoutArchitecture: 'leica-studio',
    colorPalette: 'leica-monochrome',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...LEICA_ATELIER_TYPOGRAPHY_SETTINGS },
    sortOrder: 24,
  },
  {
    id: 'muji-zen',
    name: 'Muji Calm Craft Catalog',
    shortLabel: 'Muji Calm',
    subtitle:
      'Serene #F4F1EA unbleached linen paper directory with quiet whitespace, straightforward two-column repair menu, and understated #264166 indigo-slate actions.',
    badge: '25 · Muji',
    builtIn: true,
    layoutArchitecture: 'muji-calm',
    colorPalette: 'muji-linen',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'sharp',
      glowIntensity: 'off',
    },
    typography: { ...MUJI_CALM_TYPOGRAPHY_SETTINGS },
    sortOrder: 25,
  },
  {
    id: 'arc-workspace',
    name: 'Arc Split-Canvas Studio',
    shortLabel: 'Arc Studio',
    subtitle:
      'Daylight split-canvas workspace on #F2F4F9 with a persistent left navigation & estimate rail, crisp white framed stage, and #3451D1 studio cobalt actions.',
    badge: '26 · Arc',
    builtIn: true,
    layoutArchitecture: 'arc-studio',
    colorPalette: 'arc-daylight',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'balanced',
      cornerRadius: 'rounded',
      glowIntensity: 'off',
    },
    typography: { ...ARC_STUDIO_TYPOGRAPHY_SETTINGS },
    sortOrder: 26,
  },
  {
    id: 'seattle-ferry',
    name: 'Seattle Ferry Civic Transit',
    shortLabel: 'Seattle Civic',
    subtitle:
      'Pacific Northwest transit timetable aesthetic on #EDF2F0 mist with neighborhood coverage, structured flat-rate repair schedule, and #0B6E4F ferry emerald.',
    badge: '27 · Seattle',
    builtIn: true,
    layoutArchitecture: 'seattle-civic',
    colorPalette: 'emerald-ferry',
    themeCustomization: {
      accentOverride: '',
      ecoOverride: '',
      surfaceContrast: 'crisp',
      cornerRadius: 'balanced',
      glowIntensity: 'off',
    },
    typography: { ...SEATTLE_CIVIC_TYPOGRAPHY_SETTINGS },
    sortOrder: 27,
  },
] as const;

export const BUILT_IN_DESIGN_PRESET_IDS: readonly string[] = BUILT_IN_DESIGN_PRESETS.map(
  (p) => p.id,
);

const BUILT_IN_PRESET_ID_SET = new Set<string>(BUILT_IN_DESIGN_PRESET_IDS);

export function formatDesignPresetShortLabel(preset: DesignPresetRecord, index: number): string {
  const num = String(index + 1).padStart(2, '0');
  const label = preset.shortLabel?.trim() || preset.name;
  return `${num} · ${label}`;
}

export function isBuiltInDesignPresetId(id: unknown): boolean {
  return typeof id === 'string' && BUILT_IN_PRESET_ID_SET.has(id);
}

export function isLayoutArchitectureId(value: unknown): value is LayoutArchitectureId {
  return (
    typeof value === 'string' &&
    (LAYOUT_ARCHITECTURES as readonly string[]).includes(value)
  );
}

const PALETTE_TO_DEFAULT_LAYOUT: Partial<Record<ThemePaletteId, LayoutArchitectureId>> = {
  'reframe-editorial': 'reframe-spatial',
  'braun-spec-paper': 'braun-spec',
  'polestar-gallery': 'polestar-gallery',
  'linear-obsidian': 'linear-os',
  'nothing-glyph': 'nothing-cad',
  'cowboy-nocturne': 'cowboy-noir',
  'cupertino-glass': 'macos-cupertino',
  'rivian-forest': 'rivian-expedition',
  'stripe-alabaster': 'stripe-ledger',
  'apple-titanium': 'apple-pro',
  'swiss-bauhaus': 'swiss-poster',
  'jpl-mission': 'nasa-telemetry',
  'aesop-parchment': 'aesop-atelier',
  'porsche-chalk': 'porsche-gt',
  'vercel-carbon': 'vercel-mono',
  'monocle-newsprint': 'monocle-broadsheet',
  'ios-liquid-glass': 'ios-glass',
  'skeuomorph-atelier': 'skeuomorph-leather',
  'spotify-obsidian': 'spotify-encore',
  'notion-paper': 'notion-wiki',
  'switch-neon': 'switch-console',
  'airbnb-rausch': 'airbnb-concierge',
  'leica-monochrome': 'leica-studio',
  'muji-linen': 'muji-calm',
  'arc-daylight': 'arc-studio',
  'emerald-ferry': 'seattle-civic',
};

const PALETTE_TO_DEFAULT_PRESET_ID: Partial<Record<ThemePaletteId, string>> = {
  'reframe-editorial': 'reframe-hk',
  'braun-spec-paper': 'teenage-braun',
  'polestar-gallery': 'polestar-showroom',
  'linear-obsidian': 'linear-raycast',
  'nothing-glyph': 'nothing-tech',
  'cowboy-nocturne': 'cowboy-urban',
  'cupertino-glass': 'macos-cupertino',
  'rivian-forest': 'rivian-adventure',
  'stripe-alabaster': 'stripe-fintech',
  'apple-titanium': 'apple-titanium',
  'swiss-bauhaus': 'swiss-international',
  'jpl-mission': 'nasa-jpl',
  'aesop-parchment': 'aesop-editorial',
  'porsche-chalk': 'porsche-motorsport',
  'vercel-carbon': 'vercel-geist',
  'monocle-newsprint': 'monocle-chronicle',
  'ios-liquid-glass': 'ios-liquid-glass',
  'skeuomorph-atelier': 'skeuomorphic-studio',
  'spotify-obsidian': 'spotify-encore',
  'notion-paper': 'notion-workspace',
  'switch-neon': 'nintendo-switch',
  'airbnb-rausch': 'airbnb-belong',
  'leica-monochrome': 'leica-atelier',
  'muji-linen': 'muji-zen',
  'arc-daylight': 'arc-workspace',
  'emerald-ferry': 'seattle-ferry',
};

export function resolveDefaultPresetIdForPalette(paletteId: unknown): string {
  if (typeof paletteId === 'string' && paletteId in PALETTE_TO_DEFAULT_PRESET_ID) {
    return PALETTE_TO_DEFAULT_PRESET_ID[paletteId as ThemePaletteId] ?? DEFAULT_DESIGN_PRESET_ID;
  }
  return DEFAULT_DESIGN_PRESET_ID;
}

export function resolveLayoutArchitectureId(
  value: unknown,
  fallbackPalette?: unknown,
): LayoutArchitectureId {
  if (isLayoutArchitectureId(value)) {
    return value;
  }
  if (typeof fallbackPalette === 'string' && fallbackPalette in PALETTE_TO_DEFAULT_LAYOUT) {
    return (
      PALETTE_TO_DEFAULT_LAYOUT[fallbackPalette as ThemePaletteId] ?? DEFAULT_LAYOUT_ARCHITECTURE
    );
  }
  return DEFAULT_LAYOUT_ARCHITECTURE;
}

export function sanitizeDesignPresetId(
  value: unknown,
  fallback: string = DEFAULT_DESIGN_PRESET_ID,
): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function slugifyPresetName(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  const safeBase = base.length >= 2 ? base : 'custom-theme';
  if (BUILT_IN_PRESET_ID_SET.has(safeBase)) {
    return `${safeBase}-custom`;
  }
  return safeBase;
}

export function buildCustomDesignPreset(input: {
  id?: string;
  name: string;
  subtitle?: string;
  badge?: string;
  layoutArchitecture: LayoutArchitectureId;
  colorPalette: ThemePaletteId;
  themeCustomization: ThemeCustomization;
  typography: TypographySettings;
  sortOrder?: number;
  updatedAtIso?: string;
}): DesignPresetRecord {
  const cleanName = input.name.trim().slice(0, 80) || 'Custom Studio Theme';
  const generatedId = input.id
    ? sanitizeDesignPresetId(input.id, slugifyPresetName(cleanName))
    : `${slugifyPresetName(cleanName)}-${Date.now().toString(36).slice(-4)}`;
  const finalId = BUILT_IN_PRESET_ID_SET.has(generatedId)
    ? `${generatedId}-custom`
    : generatedId;

  const layoutMeta = getLayoutArchitectureMeta(input.layoutArchitecture);
  const cleanSubtitle =
    (input.subtitle ?? '').trim().slice(0, 220) ||
    `${layoutMeta.name} · ${input.colorPalette}`;

  return {
    id: finalId,
    name: cleanName,
    subtitle: cleanSubtitle,
    badge: (input.badge ?? '').trim().slice(0, 32) || 'Saved Custom',
    builtIn: false,
    layoutArchitecture: resolveLayoutArchitectureId(input.layoutArchitecture),
    colorPalette: resolveThemePaletteId(input.colorPalette),
    themeCustomization: normalizeThemeCustomization(input.themeCustomization),
    typography: normalizeTypographySettings(input.typography),
    sortOrder:
      typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
        ? Math.max(3, Math.min(999, Math.round(input.sortOrder)))
        : 10,
    updatedAtIso: input.updatedAtIso ?? new Date().toISOString(),
  };
}

export function normalizeCustomDesignPresetRecord(
  raw: unknown,
  fallbackId?: string,
): DesignPresetRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawId = typeof obj.id === 'string' && obj.id.trim() ? obj.id : fallbackId;
  const id = sanitizeDesignPresetId(rawId, '');
  if (!id || BUILT_IN_PRESET_ID_SET.has(id)) {
    return null;
  }
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 80) : '';
  if (name.length < 2) {
    return null;
  }
  const subtitle =
    typeof obj.subtitle === 'string' && obj.subtitle.trim().length > 0
      ? obj.subtitle.trim().slice(0, 220)
      : 'Saved custom theme and layout preset.';
  const badge =
    typeof obj.badge === 'string' && obj.badge.trim().length > 0
      ? obj.badge.trim().slice(0, 32)
      : 'Saved Custom';

  const customFromFlatOrNested =
    obj.themeCustomization && typeof obj.themeCustomization === 'object'
      ? obj.themeCustomization
      : {
          accentOverride: obj.themeAccentOverride,
          ecoOverride: obj.themeEcoOverride,
          surfaceContrast: obj.themeSurfaceContrast,
          cornerRadius: obj.themeCornerRadius,
          glowIntensity: obj.themeGlowIntensity,
        };

  const typographyFromFlatOrNested =
    obj.typography && typeof obj.typography === 'object'
      ? obj.typography
      : {
          h1Font: obj.h1Font,
          h2Font: obj.h2Font,
          h3Font: obj.h3Font,
          h4Font: obj.h4Font,
          paragraphFont: obj.paragraphFont,
          timeFont: obj.timeFont,
          brandFont: obj.brandFont,
          monoFont: obj.monoFont,
          buttonFont: obj.buttonFont,
        };

  return {
    id,
    name,
    subtitle,
    badge,
    builtIn: false,
    layoutArchitecture: resolveLayoutArchitectureId(obj.layoutArchitecture, obj.colorPalette),
    colorPalette: resolveThemePaletteId(obj.colorPalette),
    themeCustomization: normalizeThemeCustomization(customFromFlatOrNested),
    typography: normalizeTypographySettings(typographyFromFlatOrNested),
    sortOrder:
      typeof obj.sortOrder === 'number' && Number.isFinite(obj.sortOrder)
        ? Math.max(3, Math.min(999, Math.round(obj.sortOrder)))
        : 10,
    updatedAtIso:
      typeof obj.updatedAtIso === 'string' ? obj.updatedAtIso : undefined,
  };
}

export function mergeDesignPresets(
  customPresets: readonly DesignPresetRecord[] = [],
): DesignPresetRecord[] {
  const seen = new Set<string>(BUILT_IN_DESIGN_PRESETS.map((p) => p.id));
  const validCustom: DesignPresetRecord[] = [];

  for (const item of customPresets) {
    if (!item || seen.has(item.id)) continue;
    const normalized = normalizeCustomDesignPresetRecord(item, item.id);
    if (!normalized || seen.has(normalized.id)) continue;
    seen.add(normalized.id);
    validCustom.push(normalized);
  }

  validCustom.sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.name.localeCompare(b.name);
  });

  return [...BUILT_IN_DESIGN_PRESETS.map((p) => ({ ...p })), ...validCustom];
}

export function findDesignPresetById(
  id: string | undefined | null,
  customPresets: readonly DesignPresetRecord[] = [],
): DesignPresetRecord | undefined {
  if (!id) return undefined;
  const all = mergeDesignPresets(customPresets);
  return all.find((preset) => preset.id === id);
}

export function doesStateMatchPreset(
  state: {
    layoutArchitecture: LayoutArchitectureId;
    colorPalette: ThemePaletteId;
    themeCustomization: ThemeCustomization;
    typography: TypographySettings;
  },
  preset: DesignPresetRecord,
): boolean {
  const cA = normalizeThemeCustomization(state.themeCustomization);
  const cB = normalizeThemeCustomization(preset.themeCustomization);
  const tA = normalizeTypographySettings(state.typography);
  const tB = normalizeTypographySettings(preset.typography);

  return (
    resolveLayoutArchitectureId(state.layoutArchitecture) === preset.layoutArchitecture &&
    resolveThemePaletteId(state.colorPalette) === preset.colorPalette &&
    cA.accentOverride === cB.accentOverride &&
    cA.ecoOverride === cB.ecoOverride &&
    cA.surfaceContrast === cB.surfaceContrast &&
    cA.cornerRadius === cB.cornerRadius &&
    cA.glowIntensity === cB.glowIntensity &&
    tA.h1Font === tB.h1Font &&
    tA.h2Font === tB.h2Font &&
    tA.h3Font === tB.h3Font &&
    tA.h4Font === tB.h4Font &&
    tA.paragraphFont === tB.paragraphFont &&
    tA.timeFont === tB.timeFont &&
    tA.brandFont === tB.brandFont &&
    tA.monoFont === tB.monoFont &&
    tA.buttonFont === tB.buttonFont
  );
}

export function detectMatchingDesignPresetId(
  state: {
    layoutArchitecture: LayoutArchitectureId;
    activeDesignPresetId?: string;
    colorPalette: ThemePaletteId;
    themeCustomization: ThemeCustomization;
    typography: TypographySettings;
  },
  presets: readonly DesignPresetRecord[] = BUILT_IN_DESIGN_PRESETS,
): string {
  if (state.activeDesignPresetId) {
    const claimed = presets.find((p) => p.id === state.activeDesignPresetId);
    if (claimed && doesStateMatchPreset(state, claimed)) {
      return claimed.id;
    }
  }
  const matched = presets.find((p) => doesStateMatchPreset(state, p));
  return matched ? matched.id : 'custom';
}

export function applyDesignPresetToState<T extends DesignPresetThemeState>(
  current: T,
  preset: DesignPresetRecord,
): T {
  return {
    ...current,
    activeDesignPresetId: preset.id,
    layoutArchitecture: resolveLayoutArchitectureId(preset.layoutArchitecture),
    colorPalette: resolveThemePaletteId(preset.colorPalette),
    themeCustomization: { ...normalizeThemeCustomization(preset.themeCustomization) },
    typography: { ...normalizeTypographySettings(preset.typography) },
  };
}

export function applyLayoutArchitectureToDocument(
  value: unknown,
  fallbackPalette?: unknown,
): LayoutArchitectureId {
  const layout = resolveLayoutArchitectureId(value, fallbackPalette);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.layout = layout;
  }
  return layout;
}

export function readCachedCustomDesignPresets(): DesignPresetRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_DESIGN_PRESET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => normalizeCustomDesignPresetRecord(item))
      .filter((item): item is DesignPresetRecord => item !== null);
  } catch {
    return [];
  }
}

export function writeCachedCustomDesignPresets(presets: readonly DesignPresetRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    const customOnly = presets.filter((p) => !p.builtIn && !isBuiltInDesignPresetId(p.id));
    window.localStorage.setItem(CUSTOM_DESIGN_PRESET_STORAGE_KEY, JSON.stringify(customOnly));
  } catch {
    // Ignore storage quota errors
  }
}
