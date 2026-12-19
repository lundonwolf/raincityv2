export const FONT_OPTION_IDS = [
  // Digital & Sci-Fi (18)
  'oxanium',
  'orbitron',
  'doto',
  'chakra-petch',
  'audiowide',
  'michroma',
  'electrolize',
  'syncopate',
  'quantico',
  'aldrich',
  'jura',
  'teko',
  'saira',
  'exo-2',
  'turret-road',
  'iceberg',
  'nova-square',
  'bruno-ace-sc',
  // Retro Pixel & LED (10)
  'share-tech-mono',
  'vt323',
  'silkscreen',
  'press-start-2p',
  'pixelify-sans',
  'jersey-10',
  'jersey-15',
  'handjet',
  'wallpoet',
  'major-mono-display',
  // Bold Display & Street (12)
  'bebas-neue',
  'russo-one',
  'black-ops-one',
  'bungee',
  'righteous',
  'anton',
  'syne',
  'bricolage-grotesque',
  'archivo-black',
  'oswald',
  'racing-sans-one',
  'goldman',
  // Clean Modern Sans (14)
  'plus-jakarta-sans',
  'inter',
  'outfit',
  'manrope',
  'dm-sans',
  'space-grotesk',
  'rajdhani',
  'sora',
  'urbanist',
  'montserrat',
  'poppins',
  'archivo',
  'barlow',
  'titillium-web',
  // Monospace & Telemetry (10)
  'jetbrains-mono',
  'space-mono',
  'ibm-plex-mono',
  'fira-code',
  'source-code-pro',
  'roboto-mono',
  'inconsolata',
  'azeret-mono',
  'red-hat-mono',
  'ubuntu-mono',
  // Editorial & Serif (6)
  'playfair-display',
  'fraunces',
  'lora',
  'merriweather',
  'cinzel',
  'cormorant-garamond',
] as const;

export type FontOptionId = (typeof FONT_OPTION_IDS)[number];

export type FontCategory = 'digital' | 'pixel' | 'display' | 'sans' | 'mono' | 'serif';

export const FONT_CATEGORIES: readonly { id: FontCategory; label: string; shortLabel: string }[] = [
  { id: 'digital', label: 'Digital & Sci-Fi', shortLabel: 'Digital' },
  { id: 'pixel', label: 'Retro Pixel & LED', shortLabel: 'Pixel / LED' },
  { id: 'display', label: 'Bold Display & Street', shortLabel: 'Display' },
  { id: 'sans', label: 'Clean Modern Sans', shortLabel: 'Sans' },
  { id: 'mono', label: 'Monospace & Code', shortLabel: 'Mono' },
  { id: 'serif', label: 'Editorial & Serif', shortLabel: 'Serif' },
] as const;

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
  // ── Digital & Sci-Fi ────────────────────────────────────────────────────────
  {
    id: 'oxanium',
    name: 'Oxanium',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Angular cockpit display with sharp geometric cuts',
    cssFamily: '"Oxanium", "JetBrains Mono", sans-serif',
    googleFamilySpec: 'Oxanium:wght@400;500;600;700;800',
    preloadedInIndexHtml: true,
  },
  {
    id: 'orbitron',
    name: 'Orbitron',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Futuristic digital gauge numerals & sci-fi headings',
    cssFamily: '"Orbitron", "Oxanium", sans-serif',
    googleFamilySpec: 'Orbitron:wght@400;500;600;700;800',
  },
  {
    id: 'doto',
    name: 'Doto',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Luminous LED dot-matrix readout',
    cssFamily: '"Doto", "JetBrains Mono", monospace',
    googleFamilySpec: 'Doto:wght@400;500;600;700;800',
    preloadedInIndexHtml: true,
  },
  {
    id: 'chakra-petch',
    name: 'Chakra Petch',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Squared industrial cyber-tech lettering',
    cssFamily: '"Chakra Petch", "Oxanium", sans-serif',
    googleFamilySpec: 'Chakra+Petch:wght@400;500;600;700',
  },
  {
    id: 'audiowide',
    name: 'Audiowide',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Wide-stance techno display for bold titles & clocks',
    cssFamily: '"Audiowide", "Oxanium", sans-serif',
    googleFamilySpec: 'Audiowide',
  },
  {
    id: 'michroma',
    name: 'Michroma',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Ultra-wide precision automotive instrument cluster',
    cssFamily: '"Michroma", "Oxanium", sans-serif',
    googleFamilySpec: 'Michroma',
  },
  {
    id: 'electrolize',
    name: 'Electrolize',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Clean squared electro-mechanical interface face',
    cssFamily: '"Electrolize", "Oxanium", sans-serif',
    googleFamilySpec: 'Electrolize',
  },
  {
    id: 'syncopate',
    name: 'Syncopate',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Wide futuristic all-caps telemetry display',
    cssFamily: '"Syncopate", "Oxanium", sans-serif',
    googleFamilySpec: 'Syncopate:wght@400;700',
  },
  {
    id: 'quantico',
    name: 'Quantico',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Octagonal aerospace & diagnostic display font',
    cssFamily: '"Quantico", "Oxanium", sans-serif',
    googleFamilySpec: 'Quantico:wght@400;700',
  },
  {
    id: 'aldrich',
    name: 'Aldrich',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Crisp technical dashboard lettering',
    cssFamily: '"Aldrich", "Oxanium", sans-serif',
    googleFamilySpec: 'Aldrich',
  },
  {
    id: 'jura',
    name: 'Jura',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Sleek wedge-cut tech sans for headings or UI',
    cssFamily: '"Jura", "Oxanium", sans-serif',
    googleFamilySpec: 'Jura:wght@400;500;600;700',
  },
  {
    id: 'teko',
    name: 'Teko',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Tall condensed scoreboard & speedometer numerals',
    cssFamily: '"Teko", "Oxanium", sans-serif',
    googleFamilySpec: 'Teko:wght@400;500;600;700',
  },
  {
    id: 'saira',
    name: 'Saira',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Performance motorsport technical display',
    cssFamily: '"Saira", "Oxanium", sans-serif',
    googleFamilySpec: 'Saira:wght@400;500;600;700',
  },
  {
    id: 'exo-2',
    name: 'Exo 2',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Geometric neo-tech sans with smooth speed lines',
    cssFamily: '"Exo 2", "Oxanium", sans-serif',
    googleFamilySpec: 'Exo+2:wght@400;500;600;700',
  },
  {
    id: 'turret-road',
    name: 'Turret Road',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Mecha-inspired faceted futuristic display',
    cssFamily: '"Turret Road", "Oxanium", sans-serif',
    googleFamilySpec: 'Turret+Road:wght@400;500;700;800',
  },
  {
    id: 'iceberg',
    name: 'Iceberg',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Compact beveled LCD headline face',
    cssFamily: '"Iceberg", "Oxanium", sans-serif',
    googleFamilySpec: 'Iceberg',
  },
  {
    id: 'nova-square',
    name: 'Nova Square',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Flat-sided digital console display',
    cssFamily: '"Nova Square", "Oxanium", sans-serif',
    googleFamilySpec: 'Nova+Square',
  },
  {
    id: 'bruno-ace-sc',
    name: 'Bruno Ace SC',
    category: 'digital',
    categoryLabel: 'Digital & Sci-Fi',
    vibe: 'Super-wide small-caps electric hypercar badge style',
    cssFamily: '"Bruno Ace SC", "Oxanium", sans-serif',
    googleFamilySpec: 'Bruno+Ace+SC',
  },

  // ── Retro Pixel & LED ───────────────────────────────────────────────────────
  {
    id: 'share-tech-mono',
    name: 'Share Tech Mono',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Crisp narrow digital instrument & clock readout',
    cssFamily: '"Share Tech Mono", "JetBrains Mono", monospace',
    googleFamilySpec: 'Share+Tech+Mono',
  },
  {
    id: 'vt323',
    name: 'VT323',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Classic CRT terminal pixel-matrix readout',
    cssFamily: '"VT323", "JetBrains Mono", monospace',
    googleFamilySpec: 'VT323',
  },
  {
    id: 'silkscreen',
    name: 'Silkscreen',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Compact 8-bit micro-LED matrix lettering',
    cssFamily: '"Silkscreen", "JetBrains Mono", monospace',
    googleFamilySpec: 'Silkscreen:wght@400;700',
  },
  {
    id: 'press-start-2p',
    name: 'Press Start 2P',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Authentic retro arcade bitmap display',
    cssFamily: '"Press Start 2P", "JetBrains Mono", monospace',
    googleFamilySpec: 'Press+Start+2P',
  },
  {
    id: 'pixelify-sans',
    name: 'Pixelify Sans',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Modern variable-weight pixel display',
    cssFamily: '"Pixelify Sans", "JetBrains Mono", monospace',
    googleFamilySpec: 'Pixelify+Sans:wght@400;500;600;700',
  },
  {
    id: 'jersey-10',
    name: 'Jersey 10',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Tall LED transit-board dot-pixel numerals',
    cssFamily: '"Jersey 10", "JetBrains Mono", monospace',
    googleFamilySpec: 'Jersey+10',
  },
  {
    id: 'jersey-15',
    name: 'Jersey 15',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'High-resolution pixel matrix display',
    cssFamily: '"Jersey 15", "JetBrains Mono", monospace',
    googleFamilySpec: 'Jersey+15',
  },
  {
    id: 'handjet',
    name: 'Handjet',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Dot-matrix printer & digital marquee font',
    cssFamily: '"Handjet", "JetBrains Mono", monospace',
    googleFamilySpec: 'Handjet:wght@400;500;600;700',
  },
  {
    id: 'wallpoet',
    name: 'Wallpoet',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Segmented stencil digital clock readout',
    cssFamily: '"Wallpoet", "Oxanium", sans-serif',
    googleFamilySpec: 'Wallpoet',
  },
  {
    id: 'major-mono-display',
    name: 'Major Mono Display',
    category: 'pixel',
    categoryLabel: 'Retro Pixel & LED',
    vibe: 'Avant-garde geometric digital monogram face',
    cssFamily: '"Major Mono Display", "JetBrains Mono", monospace',
    googleFamilySpec: 'Major+Mono+Display',
  },

  // ── Bold Display & Street ───────────────────────────────────────────────────
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Iconic tall condensed headline lettering',
    cssFamily: '"Bebas Neue", "Oxanium", sans-serif',
    googleFamilySpec: 'Bebas+Neue',
  },
  {
    id: 'russo-one',
    name: 'Russo One',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Heavy sporty industrial headline display',
    cssFamily: '"Russo One", "Oxanium", sans-serif',
    googleFamilySpec: 'Russo+One',
  },
  {
    id: 'black-ops-one',
    name: 'Black Ops One',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Tactical military-stencil heavy display',
    cssFamily: '"Black Ops One", "Oxanium", sans-serif',
    googleFamilySpec: 'Black+Ops+One',
  },
  {
    id: 'bungee',
    name: 'Bungee',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Bold urban street-signage block display',
    cssFamily: '"Bungee", "Oxanium", sans-serif',
    googleFamilySpec: 'Bungee',
  },
  {
    id: 'righteous',
    name: 'Righteous',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Retro-modern curved geometric display',
    cssFamily: '"Righteous", "Oxanium", sans-serif',
    googleFamilySpec: 'Righteous',
  },
  {
    id: 'anton',
    name: 'Anton',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'High-impact poster & hero headline face',
    cssFamily: '"Anton", "Oxanium", sans-serif',
    googleFamilySpec: 'Anton',
  },
  {
    id: 'syne',
    name: 'Syne',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Expressive wide contemporary design-studio display',
    cssFamily: '"Syne", "Plus Jakarta Sans", sans-serif',
    googleFamilySpec: 'Syne:wght@400;500;600;700;800',
  },
  {
    id: 'bricolage-grotesque',
    name: 'Bricolage Grotesque',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Characterful neo-grotesque display with attitude',
    cssFamily: '"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif',
    googleFamilySpec: 'Bricolage+Grotesque:wght@400;500;600;700',
  },
  {
    id: 'archivo-black',
    name: 'Archivo Black',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Ultra-bold athletic & workshop signage face',
    cssFamily: '"Archivo Black", "Plus Jakarta Sans", sans-serif',
    googleFamilySpec: 'Archivo+Black',
  },
  {
    id: 'oswald',
    name: 'Oswald',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Sharp condensed gothic for tight titles & counters',
    cssFamily: '"Oswald", "Plus Jakarta Sans", sans-serif',
    googleFamilySpec: 'Oswald:wght@400;500;600;700',
  },
  {
    id: 'racing-sans-one',
    name: 'Racing Sans One',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Forward-leaning high-speed motorsport display',
    cssFamily: '"Racing Sans One", "Oxanium", sans-serif',
    googleFamilySpec: 'Racing+Sans+One',
  },
  {
    id: 'goldman',
    name: 'Goldman',
    category: 'display',
    categoryLabel: 'Bold Display & Street',
    vibe: 'Bold squared cyber-industrial poster lettering',
    cssFamily: '"Goldman", "Oxanium", sans-serif',
    googleFamilySpec: 'Goldman:wght@400;700',
  },

  // ── Clean Modern Sans ───────────────────────────────────────────────────────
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
    id: 'inter',
    name: 'Inter',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Ultra-legible screen-first interface standard',
    cssFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Inter:wght@300;400;500;600;700',
  },
  {
    id: 'outfit',
    name: 'Outfit',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Sleek geometric sans with smooth contemporary curves',
    cssFamily: '"Outfit", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Outfit:wght@300;400;500;600;700',
    preloadedInIndexHtml: true,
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
    id: 'space-grotesk',
    name: 'Space Grotesk',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Tech-forward proportional grotesque with crisp quirks',
    cssFamily: '"Space Grotesk", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Space+Grotesk:wght@300;400;500;600;700',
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
    id: 'sora',
    name: 'Sora',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Modern low-x-height geometric interface sans',
    cssFamily: '"Sora", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Sora:wght@300;400;500;600;700',
  },
  {
    id: 'urbanist',
    name: 'Urbanist',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Refined modernist geometric sans',
    cssFamily: '"Urbanist", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Urbanist:wght@300;400;500;600;700',
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Classic urban geometric sans with wide presence',
    cssFamily: '"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Montserrat:wght@300;400;500;600;700',
  },
  {
    id: 'poppins',
    name: 'Poppins',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Friendly circular geometric sans',
    cssFamily: '"Poppins", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Poppins:wght@300;400;500;600;700',
  },
  {
    id: 'archivo',
    name: 'Archivo',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Crisp neo-grotesque crafted for dense UI & specs',
    cssFamily: '"Archivo", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Archivo:wght@300;400;500;600;700',
  },
  {
    id: 'barlow',
    name: 'Barlow',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Highway-signage inspired slightly condensed sans',
    cssFamily: '"Barlow", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Barlow:wght@300;400;500;600;700',
  },
  {
    id: 'titillium-web',
    name: 'Titillium Web',
    category: 'sans',
    categoryLabel: 'Clean Modern Sans',
    vibe: 'Squared European technical UI sans',
    cssFamily: '"Titillium Web", -apple-system, BlinkMacSystemFont, sans-serif',
    googleFamilySpec: 'Titillium+Web:wght@300;400;600;700',
  },

  // ── Monospace & Code ────────────────────────────────────────────────────────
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
  {
    id: 'fira-code',
    name: 'Fira Code',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Crisp high-legibility coding monospace',
    cssFamily: '"Fira Code", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Fira+Code:wght@300;400;500;600;700',
  },
  {
    id: 'source-code-pro',
    name: 'Source Code Pro',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Clean balanced technical monospace',
    cssFamily: '"Source Code Pro", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Source+Code+Pro:wght@300;400;500;600;700',
  },
  {
    id: 'roboto-mono',
    name: 'Roboto Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Neutral crisp monospace for numbers & readouts',
    cssFamily: '"Roboto Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Roboto+Mono:wght@300;400;500;600;700',
  },
  {
    id: 'inconsolata',
    name: 'Inconsolata',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Humanist condensed code & terminal face',
    cssFamily: '"Inconsolata", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Inconsolata:wght@300;400;500;600;700',
  },
  {
    id: 'azeret-mono',
    name: 'Azeret Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Bold neo-grotesque digital telemetry mono',
    cssFamily: '"Azeret Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Azeret+Mono:wght@300;400;500;600;700',
  },
  {
    id: 'red-hat-mono',
    name: 'Red Hat Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Clean modern enterprise-grade monospace',
    cssFamily: '"Red Hat Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Red+Hat+Mono:wght@300;400;500;600;700',
  },
  {
    id: 'ubuntu-mono',
    name: 'Ubuntu Mono',
    category: 'mono',
    categoryLabel: 'Monospace & Code',
    vibe: 'Friendly curved Linux terminal monospace',
    cssFamily: '"Ubuntu Mono", ui-monospace, SFMono-Regular, monospace',
    googleFamilySpec: 'Ubuntu+Mono:wght@400;700',
  },

  // ── Editorial & Serif ───────────────────────────────────────────────────────
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    category: 'serif',
    categoryLabel: 'Editorial & Serif',
    vibe: 'High-contrast luxury magazine headline serif',
    cssFamily: '"Playfair Display", Georgia, serif',
    googleFamilySpec: 'Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500',
    preloadedInIndexHtml: true,
  },
  {
    id: 'fraunces',
    name: 'Fraunces',
    category: 'serif',
    categoryLabel: 'Editorial & Serif',
    vibe: 'Soft expressive modern editorial serif',
    cssFamily: '"Fraunces", Georgia, serif',
    googleFamilySpec: 'Fraunces:wght@400;500;600;700',
  },
  {
    id: 'lora',
    name: 'Lora',
    category: 'serif',
    categoryLabel: 'Editorial & Serif',
    vibe: 'Warm contemporary reading serif for long-form posts',
    cssFamily: '"Lora", Georgia, serif',
    googleFamilySpec: 'Lora:wght@400;500;600;700',
  },
  {
    id: 'merriweather',
    name: 'Merriweather',
    category: 'serif',
    categoryLabel: 'Editorial & Serif',
    vibe: 'Sturdy screen-optimized classic serif',
    cssFamily: '"Merriweather", Georgia, serif',
    googleFamilySpec: 'Merriweather:wght@300;400;700',
  },
  {
    id: 'cinzel',
    name: 'Cinzel',
    category: 'serif',
    categoryLabel: 'Editorial & Serif',
    vibe: 'Engraved architectural all-caps display serif',
    cssFamily: '"Cinzel", Georgia, serif',
    googleFamilySpec: 'Cinzel:wght@400;500;600;700',
  },
  {
    id: 'cormorant-garamond',
    name: 'Cormorant Garamond',
    category: 'serif',
    categoryLabel: 'Editorial & Serif',
    vibe: 'Refined literary display serif',
    cssFamily: '"Cormorant Garamond", Georgia, serif',
    googleFamilySpec: 'Cormorant+Garamond:wght@400;500;600;700',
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
  dropdownSample: string;
}

export const TYPOGRAPHY_ELEMENT_SLOTS: readonly TypographyElementSlotMeta[] = [
  {
    key: 'h1Font',
    cssVar: '--font-el-h1',
    label: 'Heading 1',
    selectorBadge: 'h1',
    description: 'Main hero & page headlines',
    sampleText: 'Mobile scooter repair at your door.',
    dropdownSample: 'Abc 123',
  },
  {
    key: 'h2Font',
    cssVar: '--font-el-h2',
    label: 'Heading 2',
    selectorBadge: 'h2',
    description: 'Section headings & major panels',
    sampleText: 'Workshop Diagnostics & Pricing',
    dropdownSample: 'Abc 123',
  },
  {
    key: 'h3Font',
    cssVar: '--font-el-h3',
    label: 'Heading 3',
    selectorBadge: 'h3',
    description: 'Card titles & feature headers',
    sampleText: 'Flat Tire & Inner Tube Swap',
    dropdownSample: 'Abc 123',
  },
  {
    key: 'h4Font',
    cssVar: '--font-el-h4',
    label: 'Heading 4',
    selectorBadge: 'h4',
    description: 'Sub-headings & compact group headers',
    sampleText: 'Included Diagnostic Checks',
    dropdownSample: 'Abc 123',
  },
  {
    key: 'paragraphFont',
    cssVar: '--font-el-paragraph',
    label: 'Paragraph & Body',
    selectorBadge: 'p · body',
    description: 'Body copy, descriptions & blog articles',
    sampleText:
      'Independent mobile electric scooter repair across Seattle. Zero travel fees, $45/hr labor, and a 30-day warranty.',
    dropdownSample: 'The quick scooter',
  },
  {
    key: 'timeFont',
    cssVar: '--font-el-time',
    label: 'Clock & Time',
    selectorBadge: '.font-time',
    description: 'Seattle live digital clock readout',
    sampleText: '09:42',
    dropdownSample: '09:42',
  },
  {
    key: 'brandFont',
    cssVar: '--font-el-brand',
    label: 'Brand Wordmark',
    selectorBadge: '.font-brand',
    description: 'Top navigation bar & footer brand title',
    sampleText: 'Rain City Scooter',
    dropdownSample: 'Rain City',
  },
  {
    key: 'monoFont',
    cssVar: '--font-el-mono',
    label: 'Mono & Error Codes',
    selectorBadge: '.font-mono',
    description: 'Error codes, telemetry badges & eyebrows',
    sampleText: 'ERR E14 · 48V CONTROLLER FAULT',
    dropdownSample: 'E14 · 48V',
  },
  {
    key: 'buttonFont',
    cssVar: '--font-el-button',
    label: 'Buttons & Navigation',
    selectorBadge: 'button · nav',
    description: 'Primary CTAs, tabs & menu links',
    sampleText: 'Book Mobile Repair',
    dropdownSample: 'Book Now',
  },
] as const;

export const DEFAULT_TYPOGRAPHY_SETTINGS: TypographySettings = {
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

export interface TypographyPreset {
  id: string;
  name: string;
  tagline: string;
  settings: TypographySettings;
}

export const TYPOGRAPHY_PRESETS: readonly TypographyPreset[] = [
  {
    id: 'modern-architectural',
    name: 'Modern Architectural',
    tagline: 'Outfit geometric headings & brand with Plus Jakarta Sans body and JetBrains Mono metrics',
    settings: { ...DEFAULT_TYPOGRAPHY_SETTINGS },
  },
  {
    id: 'digital-cockpit',
    name: 'Digital Cockpit',
    tagline: 'Oxanium headings, LED dot-matrix clock & clean body copy',
    settings: {
      h1Font: 'oxanium',
      h2Font: 'oxanium',
      h3Font: 'oxanium',
      h4Font: 'oxanium',
      paragraphFont: 'plus-jakarta-sans',
      timeFont: 'doto',
      brandFont: 'doto',
      monoFont: 'jetbrains-mono',
      buttonFont: 'plus-jakarta-sans',
    },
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
    id: 'arcade-pixel',
    name: 'Retro Pixel',
    tagline: 'Pixelify Sans & Jersey 10 transit-board clock with Fira Code',
    settings: {
      h1Font: 'pixelify-sans',
      h2Font: 'silkscreen',
      h3Font: 'chakra-petch',
      h4Font: 'share-tech-mono',
      paragraphFont: 'space-grotesk',
      timeFont: 'jersey-10',
      brandFont: 'silkscreen',
      monoFont: 'fira-code',
      buttonFont: 'space-grotesk',
    },
  },
  {
    id: 'street-moto',
    name: 'Street Moto',
    tagline: 'Bebas Neue & Russo One street display with Wallpoet clock',
    settings: {
      h1Font: 'bebas-neue',
      h2Font: 'russo-one',
      h3Font: 'saira',
      h4Font: 'barlow',
      paragraphFont: 'inter',
      timeFont: 'wallpoet',
      brandFont: 'bruno-ace-sc',
      monoFont: 'azeret-mono',
      buttonFont: 'saira',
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

/**
 * Splits a large font list into multiple short Google Fonts CSS2 URLs (grouped in batches of <= 18)
 * so every stylesheet link stays compact and loads fast in parallel without URL-length errors.
 */
export function buildChunkedGoogleFontsUrls(
  fontIds: readonly FontOptionId[],
  options?: { includePreloaded?: boolean; chunkSize?: number },
): string[] {
  const includePreloaded = options?.includePreloaded ?? false;
  const chunkSize = Math.max(1, options?.chunkSize ?? 16);
  const uniqueIds: FontOptionId[] = [];
  const seen = new Set<FontOptionId>();

  for (const id of fontIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const def = FONT_OPTION_MAP[id];
    if (!def) continue;
    if (!includePreloaded && def.preloadedInIndexHtml) continue;
    uniqueIds.push(id);
  }

  const urls: string[] = [];
  for (let i = 0; i < uniqueIds.length; i += chunkSize) {
    const chunk = uniqueIds.slice(i, i + chunkSize);
    const url = buildGoogleFontsStylesheetUrl(chunk, { includePreloaded: true });
    if (url) urls.push(url);
  }
  return urls;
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
const PREVIEW_FONT_LINK_PREFIX = 'rcs-admin-preview-fonts-';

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
  const urls = buildChunkedGoogleFontsUrls(FONT_OPTION_IDS, {
    includePreloaded: false,
    chunkSize: 14,
  });
  urls.forEach((url, index) => {
    const linkId = `${PREVIEW_FONT_LINK_PREFIX}${index}`;
    if (document.getElementById(linkId)) return;
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = url;
    document.head.appendChild(link);
  });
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
