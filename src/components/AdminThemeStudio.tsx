import { useMemo, useState } from 'react';
import {
  Check,
  Contrast,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  DEFAULT_THEME_CUSTOMIZATION,
  QUICK_ACCENT_SWATCHES,
  THEME_PALETTES,
  getThemePaletteCssVariables,
  isDefaultThemeCustomization,
  normalizeHexColor,
  normalizeThemeCustomization,
  resolveThemePalette,
  type ThemeCornerRadius,
  type ThemeCustomization,
  type ThemeGlowIntensity,
  type ThemePaletteGroup,
  type ThemePaletteId,
  type ThemeSurfaceContrast,
} from '../utils/themePalettes';

interface AdminThemeStudioProps {
  colorPalette: ThemePaletteId;
  themeCustomization: ThemeCustomization;
  onChangePalette: (paletteId: ThemePaletteId) => void;
  onChangeCustomization: (next: ThemeCustomization) => void;
}

const PALETTE_GROUPS: readonly ('All' | ThemePaletteGroup)[] = [
  'All',
  'Signature',
  'Pacific NW',
  'Motorsport',
  'Neon & Night',
  'Stealth',
];

const SURFACE_CONTRAST_OPTIONS: readonly {
  id: ThemeSurfaceContrast;
  label: string;
  desc: string;
}[] = [
  { id: 'deep', label: 'Deep Stealth', desc: 'Darker matte housing & subtle rim lines' },
  { id: 'balanced', label: 'Balanced', desc: 'Factory cockpit contrast & hairline edges' },
  { id: 'crisp', label: 'Crisp High-Contrast', desc: 'Brighter bezel separation & sharper borders' },
];

const CORNER_RADIUS_OPTIONS: readonly {
  id: ThemeCornerRadius;
  label: string;
  desc: string;
}[] = [
  { id: 'sharp', label: 'Sharp', desc: 'Machined 6–8px tactical corners' },
  { id: 'balanced', label: 'Balanced', desc: 'Default hardware 12–20px curves' },
  { id: 'rounded', label: 'Rounded', desc: 'Smooth 24–28px pill-style contours' },
];

const GLOW_INTENSITY_OPTIONS: readonly {
  id: ThemeGlowIntensity;
  label: string;
  desc: string;
}[] = [
  { id: 'off', label: 'Off', desc: 'Flat matte glass with zero ambient bloom' },
  { id: 'subtle', label: 'Subtle', desc: 'Restrained VA-LCD sheen & ring glow' },
  { id: 'vivid', label: 'Vivid', desc: 'Stronger illuminated cluster halo' },
];

export function AdminThemeStudio({
  colorPalette,
  themeCustomization,
  onChangePalette,
  onChangeCustomization,
}: AdminThemeStudioProps) {
  const [selectedGroup, setSelectedGroup] = useState<'All' | ThemePaletteGroup>('All');
  const custom = normalizeThemeCustomization(themeCustomization);
  const activePalette = resolveThemePalette(colorPalette);
  const [accentHexInput, setAccentHexInput] = useState(custom.accentOverride);
  const [ecoHexInput, setEcoHexInput] = useState(custom.ecoOverride);

  // Sync hex inputs whenever saved/reset customization changes externally
  const effectiveAccentHex = custom.accentOverride || activePalette.accent;
  const effectiveEcoHex = custom.ecoOverride || activePalette.eco;

  const filteredPalettes = useMemo(() => {
    if (selectedGroup === 'All') return THEME_PALETTES;
    return THEME_PALETTES.filter((p) => p.group === selectedGroup);
  }, [selectedGroup]);

  const previewVars = useMemo(
    () => getThemePaletteCssVariables(colorPalette, custom),
    [colorPalette, custom],
  );

  const previewCardRadius =
    custom.cornerRadius === 'sharp'
      ? '8px'
      : custom.cornerRadius === 'rounded'
        ? '26px'
        : '18px';
  const previewBtnRadius =
    custom.cornerRadius === 'sharp'
      ? '6px'
      : custom.cornerRadius === 'rounded'
        ? '9999px'
        : '11px';

  const handleAccentHexChange = (raw: string) => {
    setAccentHexInput(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      onChangeCustomization({ ...custom, accentOverride: '' });
      return;
    }
    const normalized = normalizeHexColor(trimmed);
    if (normalized) {
      onChangeCustomization({ ...custom, accentOverride: normalized });
    }
  };

  const handleEcoHexChange = (raw: string) => {
    setEcoHexInput(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      onChangeCustomization({ ...custom, ecoOverride: '' });
      return;
    }
    const normalized = normalizeHexColor(trimmed);
    if (normalized) {
      onChangeCustomization({ ...custom, ecoOverride: normalized });
    }
  };

  const handlePickAccent = (hex: string) => {
    const normalized = normalizeHexColor(hex);
    setAccentHexInput(normalized);
    onChangeCustomization({ ...custom, accentOverride: normalized });
  };

  const handlePickEco = (hex: string) => {
    const normalized = normalizeHexColor(hex);
    setEcoHexInput(normalized);
    onChangeCustomization({ ...custom, ecoOverride: normalized });
  };

  const handleResetCustomizations = () => {
    setAccentHexInput('');
    setEcoHexInput('');
    onChangeCustomization({ ...DEFAULT_THEME_CUSTOMIZATION });
  };

  return (
    <div className="space-y-6" data-testid="admin-theme-studio">
      {/* Live Mini Cockpit Preview Banner */}
      <div
        className="p-5 sm:p-6 border border-black/15 transition-all"
        style={{
          borderRadius: previewCardRadius,
          background: `linear-gradient(165deg, ${previewVars['--cockpit-bezel-top']} 0%, ${previewVars['--cockpit-bezel-bot']} 100%)`,
          boxShadow: `0 18px 40px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(226, 238, 255, ${previewVars['--cockpit-border-alpha']})`,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 border"
                style={{
                  borderRadius: previewBtnRadius,
                  color: previewVars['--cockpit-eco'],
                  borderColor: `rgba(${previewVars['--cockpit-eco-rgb']}, 0.35)`,
                  backgroundColor: `rgba(${previewVars['--cockpit-eco-rgb']}, 0.12)`,
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: previewVars['--cockpit-eco'] }}
                  aria-hidden="true"
                />
                LIVE THEME PREVIEW · {activePalette.name}
              </span>
              {!isDefaultThemeCustomization(custom) && (
                <span className="font-mono text-[10px] uppercase tracking-wider text-white/70">
                  Custom Overrides Active
                </span>
              )}
            </div>
            <h3
              className="text-lg sm:text-xl font-semibold text-[#F4F8FF]"
              style={{
                textShadow:
                  custom.glowIntensity === 'off'
                    ? 'none'
                    : `0 0 ${custom.glowIntensity === 'vivid' ? 22 : 12}px rgba(${previewVars['--cockpit-lcd-glow-rgb']}, 0.45)`,
              }}
            >
              Seattle Mobile Scooter Repair Cockpit
            </h3>
            <p className="text-xs text-[#CBD5E1] max-w-xl leading-relaxed">
              Changes preview live across the entire site immediately. Click{' '}
              <strong className="text-white">Publish All Site Changes</strong> above when you are
              ready to save your theme for all visitors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div
              className="px-3.5 py-2.5 border text-center"
              style={{
                borderRadius: previewBtnRadius,
                background: `linear-gradient(165deg, ${previewVars['--cockpit-lcd-top']} 0%, ${previewVars['--cockpit-lcd-mid']} 100%)`,
                borderColor: `rgba(226, 238, 255, ${previewVars['--cockpit-border-alpha']})`,
              }}
            >
              <div className="font-mono text-[9px] uppercase tracking-widest text-[#94A3B8]">
                ACCENT
              </div>
              <div
                className="font-mono text-xs font-semibold tabular-nums"
                style={{ color: previewVars['--cockpit-accent-soft'] }}
              >
                {effectiveAccentHex}
              </div>
            </div>
            <span
              className="px-4 py-2.5 text-xs font-semibold text-white inline-flex items-center gap-1.5"
              style={{
                borderRadius: previewBtnRadius,
                backgroundColor: previewVars['--cockpit-accent'],
                boxShadow:
                  custom.glowIntensity === 'off'
                    ? 'none'
                    : `0 0 ${custom.glowIntensity === 'vivid' ? 28 : 16}px rgba(${previewVars['--cockpit-accent-rgb']}, 0.5)`,
              }}
            >
              Book Mobile Repair
            </span>
          </div>
        </div>
      </div>

      {/* 14-Palette Picker */}
      <div
        data-testid="admin-color-palette-picker"
        className="rounded-[16px] bg-white border border-black/10 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-[#52525B] flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              COLOR PALETTES ({THEME_PALETTES.length} THEMES)
            </div>
            <p className="text-xs text-[#52525B] leading-relaxed">
              Pick a base cockpit palette for the canvas, bezel, VA-LCD glass, and highlights.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter color palettes by style"
            className="flex flex-wrap items-center gap-1.5"
          >
            {PALETTE_GROUPS.map((group) => {
              const active = selectedGroup === group;
              const count =
                group === 'All'
                  ? THEME_PALETTES.length
                  : THEME_PALETTES.filter((p) => p.group === group).length;
              return (
                <button
                  key={group}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedGroup(group)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#121214] text-[#F4F4F0]'
                      : 'bg-black/5 text-[#52525B] hover:text-[#121214] hover:bg-black/10'
                  }`}
                >
                  {group} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div
          role="group"
          aria-label="Cockpit color palette options"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"
        >
          {filteredPalettes.map((palette) => {
            const isSelected = colorPalette === palette.id;
            return (
              <button
                key={palette.id}
                type="button"
                aria-pressed={isSelected}
                data-testid={`palette-option-${palette.id}`}
                onClick={() => onChangePalette(palette.id)}
                className={`text-left rounded-[14px] p-3.5 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? 'border-[#121214] bg-[#F8FAFC] ring-2 ring-accent/35 shadow-sm'
                    : 'border-black/12 bg-white hover:border-black/30 hover:bg-[#FAFAFA]'
                }`}
              >
                <div
                  className="h-9 rounded-[9px] p-1.5 flex items-center justify-between gap-2 mb-3 border border-black/15"
                  style={{
                    background: `linear-gradient(135deg, ${palette.bezelTop} 0%, ${palette.canvas} 100%)`,
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    {palette.swatches.map((hex, swatchIdx) => (
                      <span
                        key={`${palette.id}-swatch-${swatchIdx}`}
                        className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span
                    className="h-2 w-8 rounded-full shrink-0"
                    style={{
                      backgroundColor: palette.accent,
                      boxShadow: `0 0 10px rgba(${palette.accentRgb}, 0.65)`,
                    }}
                    aria-hidden="true"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#121214]">{palette.name}</span>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-accent shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Active
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-[#71717A] shrink-0">
                      {palette.group}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#52525B] leading-snug mt-1">
                  {palette.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Granular Theme Fine-Tuning Controls */}
      <div className="rounded-[16px] bg-white border border-black/10 p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/10 pb-4">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-[#52525B] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              FINE-TUNE THEME CONTROLS
            </div>
            <p className="text-xs text-[#52525B] max-w-2xl leading-relaxed">
              Override accent or status colors on top of any palette, and dial in bezel contrast,
              corner geometry, and ambient LCD glow.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetCustomizations}
            disabled={isDefaultThemeCustomization(custom)}
            className="min-h-[34px] px-3 py-1.5 rounded-[9px] border border-black/15 hover:bg-black/5 disabled:opacity-45 text-xs font-semibold text-[#3F3F46] inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Overrides
          </button>
        </div>

        {/* Custom Accent & Eco Color Pickers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Primary Accent Override */}
          <div className="rounded-[14px] bg-[#FAFAFA] border border-black/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#121214]">
                  Custom Accent Color (Buttons &amp; Active Ring)
                </div>
                <p className="text-[11px] text-[#52525B]">
                  {custom.accentOverride
                    ? `Custom override: ${custom.accentOverride}`
                    : `Using ${activePalette.name} default (${activePalette.accent})`}
                </p>
              </div>
              {custom.accentOverride && (
                <button
                  type="button"
                  onClick={() => handlePickAccent('')}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer shrink-0"
                >
                  Use Default
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <label className="relative w-11 h-10 rounded-[10px] overflow-hidden border border-black/20 shrink-0 cursor-pointer">
                <span className="sr-only">Pick custom accent color</span>
                <input
                  type="color"
                  aria-label="Custom accent color picker"
                  value={effectiveAccentHex}
                  onChange={(e) => handlePickAccent(e.target.value)}
                  className="absolute inset-0 w-full h-full cursor-pointer border-0 p-0 bg-transparent"
                />
              </label>
              <input
                type="text"
                value={accentHexInput}
                onChange={(e) => handleAccentHexChange(e.target.value)}
                placeholder={activePalette.accent}
                maxLength={7}
                aria-label="Custom accent hex color"
                className="flex-1 min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 font-mono text-xs uppercase text-[#121214]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {QUICK_ACCENT_SWATCHES.map((swatch) => {
                const isSelected = custom.accentOverride === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={`${swatch.label} (${swatch.hex})`}
                    aria-label={`Set custom accent to ${swatch.label}`}
                    onClick={() => handlePickAccent(swatch.hex)}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      isSelected
                        ? 'scale-110 ring-2 ring-[#121214] ring-offset-1 border-white'
                        : 'border-black/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Status / Eco Highlight Override */}
          <div className="rounded-[14px] bg-[#FAFAFA] border border-black/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#121214]">
                  Status &amp; Eco Highlight Color
                </div>
                <p className="text-[11px] text-[#52525B]">
                  {custom.ecoOverride
                    ? `Custom override: ${custom.ecoOverride}`
                    : `Using ${activePalette.name} default (${activePalette.eco})`}
                </p>
              </div>
              {custom.ecoOverride && (
                <button
                  type="button"
                  onClick={() => handlePickEco('')}
                  className="text-[11px] font-semibold text-accent hover:underline cursor-pointer shrink-0"
                >
                  Use Default
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <label className="relative w-11 h-10 rounded-[10px] overflow-hidden border border-black/20 shrink-0 cursor-pointer">
                <span className="sr-only">Pick custom status highlight color</span>
                <input
                  type="color"
                  aria-label="Custom eco status color picker"
                  value={effectiveEcoHex}
                  onChange={(e) => handlePickEco(e.target.value)}
                  className="absolute inset-0 w-full h-full cursor-pointer border-0 p-0 bg-transparent"
                />
              </label>
              <input
                type="text"
                value={ecoHexInput}
                onChange={(e) => handleEcoHexChange(e.target.value)}
                placeholder={activePalette.eco}
                maxLength={7}
                aria-label="Custom eco status hex color"
                className="flex-1 min-h-[40px] px-3 rounded-[10px] bg-white border border-black/15 font-mono text-xs uppercase text-[#121214]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {[
                { label: 'Eco Green', hex: '#4ADE80' },
                { label: 'Emerald Mint', hex: '#34D399' },
                { label: 'Glacier Aqua', hex: '#2DD4BF' },
                { label: 'Sky Telemetry', hex: '#38BDF8' },
                { label: 'Volt Lime', hex: '#A3E635' },
                { label: 'Solar Amber', hex: '#FACC15' },
              ].map((swatch) => {
                const isSelected = custom.ecoOverride === swatch.hex;
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={`${swatch.label} (${swatch.hex})`}
                    aria-label={`Set status color to ${swatch.label}`}
                    onClick={() => handlePickEco(swatch.hex)}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      isSelected
                        ? 'scale-110 ring-2 ring-[#121214] ring-offset-1 border-white'
                        : 'border-black/20 hover:scale-110'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Surface Contrast, Corner Radius & Ambient Glow Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Surface Contrast */}
          <div className="rounded-[14px] bg-[#FAFAFA] border border-black/10 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[#121214] flex items-center gap-1.5">
              <Contrast className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              Surface Contrast
            </div>
            <div className="space-y-1.5" role="group" aria-label="Surface contrast options">
              {SURFACE_CONTRAST_OPTIONS.map((opt) => {
                const active = custom.surfaceContrast === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeCustomization({ ...custom, surfaceContrast: opt.id })
                    }
                    className={`w-full text-left px-3 py-2 rounded-[10px] border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#121214] text-[#F4F4F0] border-[#121214]'
                        : 'bg-white text-[#121214] border-black/12 hover:border-black/30'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[10px] leading-snug ${
                        active ? 'text-[#CBD5E1]' : 'text-[#52525B]'
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Corner Radius */}
          <div className="rounded-[14px] bg-[#FAFAFA] border border-black/10 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[#121214] flex items-center gap-1.5">
              <Square className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              Corner Geometry
            </div>
            <div className="space-y-1.5" role="group" aria-label="Corner geometry options">
              {CORNER_RADIUS_OPTIONS.map((opt) => {
                const active = custom.cornerRadius === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeCustomization({ ...custom, cornerRadius: opt.id })
                    }
                    className={`w-full text-left px-3 py-2 rounded-[10px] border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#121214] text-[#F4F4F0] border-[#121214]'
                        : 'bg-white text-[#121214] border-black/12 hover:border-black/30'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[10px] leading-snug ${
                        active ? 'text-[#CBD5E1]' : 'text-[#52525B]'
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ambient LCD Glow */}
          <div className="rounded-[14px] bg-[#FAFAFA] border border-black/10 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[#121214] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              Ambient LCD Glow
            </div>
            <div className="space-y-1.5" role="group" aria-label="Ambient LCD glow options">
              {GLOW_INTENSITY_OPTIONS.map((opt) => {
                const active = custom.glowIntensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChangeCustomization({ ...custom, glowIntensity: opt.id })
                    }
                    className={`w-full text-left px-3 py-2 rounded-[10px] border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#121214] text-[#F4F4F0] border-[#121214]'
                        : 'bg-white text-[#121214] border-black/12 hover:border-black/30'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[10px] leading-snug ${
                        active ? 'text-[#CBD5E1]' : 'text-[#52525B]'
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
