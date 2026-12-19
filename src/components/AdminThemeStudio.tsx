import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Contrast,
  Layers,
  LayoutGrid,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import {
  LAYOUT_ARCHITECTURE_META,
  detectMatchingDesignPresetId,
  getLayoutArchitectureMeta,
  mergeDesignPresets,
  resolveLayoutArchitectureId,
  type DesignPresetRecord,
  type LayoutArchitectureId,
} from '../utils/designPresets';
import {
  DEFAULT_THEME_CUSTOMIZATION,
  QUICK_ACCENT_SWATCHES,
  THEME_PALETTES,
  getPaletteCtaTextColor,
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
import type { TypographySettings } from '../utils/typographySettings';

interface AdminThemeStudioProps {
  layoutArchitecture: LayoutArchitectureId;
  activeDesignPresetId: string;
  colorPalette: ThemePaletteId;
  themeCustomization: ThemeCustomization;
  typography: TypographySettings;
  customPresets?: readonly DesignPresetRecord[];
  savingPreset?: boolean;
  onApplyPreset: (preset: DesignPresetRecord) => void;
  onChangeLayoutArchitecture: (layoutId: LayoutArchitectureId) => void;
  onChangePalette: (paletteId: ThemePaletteId) => void;
  onChangeCustomization: (next: ThemeCustomization) => void;
  onSaveCustomPreset?: (input: { name: string; subtitle: string }) => Promise<void> | void;
  onDeleteCustomPreset?: (presetId: string) => Promise<void> | void;
}

const PALETTE_GROUPS: readonly ('All' | ThemePaletteGroup)[] = [
  'All',
  'White & Light',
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
  { id: 'deep', label: 'Deep Inset', desc: 'Deeper shadowed inset wells & recessed contrast' },
  { id: 'balanced', label: 'Balanced', desc: 'Crisp architectural card & inset separation' },
  { id: 'crisp', label: 'Crisp High-Contrast', desc: 'Sharper hairline borders & defined edges' },
];

const CORNER_RADIUS_OPTIONS: readonly {
  id: ThemeCornerRadius;
  label: string;
  desc: string;
}[] = [
  { id: 'sharp', label: 'Sharp', desc: 'Machined 6–8px architectural corners' },
  { id: 'balanced', label: 'Balanced', desc: 'Modern 12–20px tactile curves' },
  { id: 'rounded', label: 'Rounded', desc: 'Soft 18–28px contoured edges' },
];

const GLOW_INTENSITY_OPTIONS: readonly {
  id: ThemeGlowIntensity;
  label: string;
  desc: string;
}[] = [
  { id: 'off', label: 'Off (Recommended)', desc: 'Clean matte surfaces with zero ambient bloom' },
  { id: 'subtle', label: 'Subtle', desc: 'Soft understated accent depth' },
  { id: 'vivid', label: 'Elevated', desc: 'Stronger accent rim emphasis' },
];

export function AdminThemeStudio({
  layoutArchitecture,
  activeDesignPresetId,
  colorPalette,
  themeCustomization,
  typography,
  customPresets = [],
  savingPreset = false,
  onApplyPreset,
  onChangeLayoutArchitecture,
  onChangePalette,
  onChangeCustomization,
  onSaveCustomPreset,
  onDeleteCustomPreset,
}: AdminThemeStudioProps) {
  const [selectedGroup, setSelectedGroup] = useState<'All' | ThemePaletteGroup>('All');
  const custom = normalizeThemeCustomization(themeCustomization);
  const currentLayout = resolveLayoutArchitectureId(layoutArchitecture, colorPalette);
  const activePalette = resolveThemePalette(colorPalette);
  const [accentHexInput, setAccentHexInput] = useState(custom.accentOverride);
  const [ecoHexInput, setEcoHexInput] = useState(custom.ecoOverride);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetSubtitle, setNewPresetSubtitle] = useState('');
  const [presetError, setPresetError] = useState('');

  const allPresets = useMemo(() => mergeDesignPresets(customPresets), [customPresets]);
  const matchedPresetId = useMemo(
    () =>
      detectMatchingDesignPresetId(
        {
          layoutArchitecture: currentLayout,
          activeDesignPresetId,
          colorPalette,
          themeCustomization: custom,
          typography,
        },
        allPresets,
      ),
    [currentLayout, activeDesignPresetId, colorPalette, custom, typography, allPresets],
  );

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
        ? '18px'
        : '12px';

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

  const handleApplySavedPreset = (preset: DesignPresetRecord) => {
    setAccentHexInput(preset.themeCustomization.accentOverride);
    setEcoHexInput(preset.themeCustomization.ecoOverride);
    onApplyPreset(preset);
  };

  const handleSaveCurrentAsPreset = async () => {
    const cleanName = newPresetName.trim();
    if (cleanName.length < 2) {
      setPresetError('Enter a preset name (at least 2 characters) to save this theme and layout.');
      return;
    }
    setPresetError('');
    if (onSaveCustomPreset) {
      await onSaveCustomPreset({
        name: cleanName,
        subtitle: newPresetSubtitle.trim(),
      });
      setNewPresetName('');
      setNewPresetSubtitle('');
    }
  };

  const currentLayoutMeta = getLayoutArchitectureMeta(currentLayout);
  const ctaPreviewInk = getPaletteCtaTextColor(colorPalette, custom.accentOverride);

  return (
    <div className="space-y-6" data-testid="admin-theme-studio">
      {/* Saved Theme & Layout Preset Framework */}
      <div
        data-testid="admin-design-preset-framework"
        className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              SAVED THEME &amp; LAYOUT PRESETS ({allPresets.length})
            </div>
            <p className="text-xs text-ink-muted max-w-2xl leading-relaxed">
              Switch the entire website&apos;s layout architecture, color palette, surface tuning,
              and typography together — or save your current setup as a reusable preset.
            </p>
          </div>
          <span className="font-mono text-[11px] text-ink-muted shrink-0">
            Active:{' '}
            <strong className="text-ink">
              {allPresets.find((p) => p.id === matchedPresetId)?.name ?? 'Custom Unsaved Setup'}
            </strong>
          </span>
        </div>

        <div
          role="group"
          aria-label="Saved theme and layout presets"
          className="grid grid-cols-1 md:grid-cols-2 gap-3.5"
        >
          {allPresets.map((preset) => {
            const presetPalette = resolveThemePalette(preset.colorPalette);
            const isSelected = matchedPresetId === preset.id;
            const layoutLabel = getLayoutArchitectureMeta(preset.layoutArchitecture).shortLabel;
            return (
              <div
                key={preset.id}
                data-testid={`design-preset-card-${preset.id}`}
                className={`rounded-[14px] p-4 border transition-all flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-accent bg-surface-raised ring-2 ring-accent/35 shadow-sm'
                    : 'border-line surface-inset hover:border-line-strong'
                }`}
              >
                <div className="space-y-3">
                  <div
                    className="h-11 rounded-[10px] px-3 flex items-center justify-between gap-2 border border-black/15"
                    style={{
                      background: `linear-gradient(135deg, ${presetPalette.bezelTop} 0%, ${presetPalette.canvas} 100%)`,
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      {presetPalette.swatches.map((hex, sIdx) => (
                        <span
                          key={`${preset.id}-sw-${sIdx}`}
                          className={`w-4 h-4 rounded-full border shrink-0 ${
                            presetPalette.mode === 'light'
                              ? 'border-black/15'
                              : 'border-white/25'
                          }`}
                          style={{ backgroundColor: hex }}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span
                      className="font-mono text-[10px] font-medium px-2 py-0.5 rounded-[5px]"
                      style={{
                        backgroundColor:
                          preset.themeCustomization.accentOverride || presetPalette.accent,
                        color: getPaletteCtaTextColor(
                          preset.colorPalette,
                          preset.themeCustomization.accentOverride,
                        ),
                      }}
                    >
                      {preset.badge}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-ink">{preset.name}</h4>
                      <span className="font-mono text-[10px] text-ink-muted shrink-0">
                        {layoutLabel}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted leading-relaxed mt-1">
                      {preset.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleApplySavedPreset(preset)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-[9px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      isSelected
                        ? 'os-cta-glow'
                        : 'os-glass-control'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Active Theme &amp; Layout
                      </>
                    ) : (
                      <>Use {preset.name}</>
                    )}
                  </button>

                  {!preset.builtIn && onDeleteCustomPreset && (
                    <button
                      type="button"
                      aria-label={`Delete saved preset ${preset.name}`}
                      onClick={() => onDeleteCustomPreset(preset.id)}
                      className="min-h-[36px] px-2.5 py-1.5 rounded-[9px] border border-line hover:border-rose-500 text-xs font-medium text-ink-muted hover:text-rose-500 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Save Current Theme + Layout as Reusable Custom Preset */}
        {onSaveCustomPreset && (
          <div className="rounded-[12px] surface-inset p-4 space-y-3">
            <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
              <BookmarkPlus className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              SAVE CURRENT THEME &amp; LAYOUT AS NEW PRESET
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.3fr_auto] gap-2.5 items-start">
              <input
                type="text"
                maxLength={80}
                value={newPresetName}
                onChange={(e) => {
                  setNewPresetName(e.target.value);
                  if (presetError) setPresetError('');
                }}
                placeholder="Preset name (e.g. Emerald Spatial Studio)"
                aria-label="New theme preset name"
                className="min-h-[40px] px-3 rounded-[10px] input-inset text-xs"
              />
              <input
                type="text"
                maxLength={220}
                value={newPresetSubtitle}
                onChange={(e) => setNewPresetSubtitle(e.target.value)}
                placeholder="Optional note (layout, colors, season, or purpose)"
                aria-label="New theme preset description"
                className="min-h-[40px] px-3 rounded-[10px] input-inset text-xs"
              />
              <button
                type="button"
                disabled={savingPreset}
                onClick={() => void handleSaveCurrentAsPreset()}
                className="min-h-[40px] px-4 rounded-[10px] os-cta-glow disabled:opacity-60 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                {savingPreset ? 'Saving Preset...' : 'Save New Preset'}
              </button>
            </div>
            {presetError && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {presetError}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Layout Architecture Selector */}
      <div
        data-testid="admin-layout-architecture-picker"
        className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
            <LayoutGrid className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
            PAGE LAYOUT ARCHITECTURE
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Pair any of the {THEME_PALETTES.length} color palettes below with any of the{' '}
            {LAYOUT_ARCHITECTURE_META.length} ground-up page layout architectures.
          </p>
        </div>

        <div
          role="group"
          aria-label="Website layout architecture"
          className="grid grid-cols-1 md:grid-cols-2 gap-3"
        >
          {LAYOUT_ARCHITECTURE_META.map((arch) => {
            const active = currentLayout === arch.id;
            return (
              <button
                key={arch.id}
                type="button"
                aria-pressed={active}
                data-testid={`layout-option-${arch.id}`}
                onClick={() => onChangeLayoutArchitecture(arch.id)}
                className={`text-left rounded-[14px] p-4 border transition-all cursor-pointer ${
                  active
                    ? 'border-accent bg-surface-raised ring-2 ring-accent/30 text-ink shadow-sm'
                    : 'border-line surface-inset text-ink hover:border-line-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{arch.name}</span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      active ? 'text-accent-soft' : 'text-ink-muted'
                    }`}
                  >
                    {active ? 'ACTIVE LAYOUT' : arch.shortLabel}
                  </span>
                </div>
                <p className="text-xs leading-relaxed mt-1.5 text-ink-muted">
                  {arch.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Theme Preview Banner (Elevated Card + Shadowed Inset Well) */}
      <div
        className="p-5 sm:p-6 border transition-all"
        style={{
          borderRadius: previewCardRadius,
          backgroundColor: previewVars['--cockpit-canvas'],
          borderColor: previewVars['--theme-border-strong'],
        }}
      >
        <div
          className="p-4 sm:p-5 border transition-all"
          style={{
            borderRadius: previewCardRadius,
            background: previewVars['--theme-surface-card'],
            borderColor: previewVars['--theme-border'],
            boxShadow: previewVars['--theme-shadow-card'],
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className="font-semibold"
                  style={{ color: previewVars['--theme-eco-ink'] }}
                >
                  Live Preview · {activePalette.name} · {currentLayoutMeta.shortLabel}
                </span>
                {!isDefaultThemeCustomization(custom) && (
                  <span style={{ color: previewVars['--theme-ink-muted'] }}>
                    · Custom Overrides Active
                  </span>
                )}
              </div>
              <h3
                className="text-lg sm:text-xl font-semibold"
                style={{ color: previewVars['--theme-ink-primary'] }}
              >
                Seattle Mobile Electric Scooter Repair
              </h3>
              <p
                className="text-xs max-w-xl leading-relaxed"
                style={{ color: previewVars['--theme-ink-secondary'] }}
              >
                Changes preview live across the entire site immediately. Click{' '}
                <strong style={{ color: previewVars['--theme-ink-primary'] }}>
                  Publish All Site Changes
                </strong>{' '}
                above when you are ready to make this theme and layout live for all visitors.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div
                className="px-3.5 py-2 border text-center"
                style={{
                  borderRadius: previewBtnRadius,
                  background: previewVars['--theme-surface-inset'],
                  borderColor: previewVars['--theme-border'],
                  boxShadow: previewVars['--theme-shadow-inset'],
                }}
              >
                <div
                  className="font-mono text-[10px]"
                  style={{ color: previewVars['--theme-ink-muted'] }}
                >
                  {currentLayoutMeta.surfaceModeLabel}
                </div>
                <div
                  className="font-mono text-xs font-semibold tabular-nums"
                  style={{ color: previewVars['--theme-accent-ink'] }}
                >
                  {effectiveAccentHex}
                </div>
              </div>
              <span
                className="px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
                style={{
                  borderRadius: previewBtnRadius,
                  backgroundColor: previewVars['--cockpit-accent'],
                  color: ctaPreviewInk,
                  boxShadow: previewVars['--theme-shadow-cta'],
                }}
              >
                Book Repair
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 21-Palette Picker */}
      <div
        data-testid="admin-color-palette-picker"
        className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              COLOR PALETTES ({THEME_PALETTES.length} THEMES)
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Choose a crisp white architectural palette with shadowed insets or a matte dark theme.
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
                      ? 'os-cta-glow'
                      : 'surface-inset text-ink-muted hover:text-ink'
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
                    ? 'border-accent bg-surface-raised ring-2 ring-accent/35 shadow-sm'
                    : 'border-line surface-inset hover:border-line-strong'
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
                        className={`w-4 h-4 rounded-full border shrink-0 ${
                          palette.mode === 'light' ? 'border-black/15' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span
                    className="h-2 w-8 rounded-full shrink-0"
                    style={{
                      backgroundColor: palette.accent,
                      boxShadow:
                        palette.mode === 'light'
                          ? 'none'
                          : `0 0 8px rgba(${palette.accentRgb}, 0.45)`,
                    }}
                    aria-hidden="true"
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{palette.name}</span>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-accent-soft shrink-0">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Active
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-ink-muted shrink-0">
                      {palette.group}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-ink-muted leading-snug mt-1">
                  {palette.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Granular Theme Fine-Tuning Controls */}
      <div className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              FINE-TUNE THEME CONTROLS
            </div>
            <p className="text-xs text-ink-muted max-w-2xl leading-relaxed">
              Override accent or status colors on top of any palette, and dial in bezel contrast,
              corner geometry, and ambient LCD glow.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetCustomizations}
            disabled={isDefaultThemeCustomization(custom)}
            className="min-h-[34px] px-3 py-1.5 rounded-[9px] os-glass-control disabled:opacity-45 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Overrides
          </button>
        </div>

        {/* Custom Accent & Eco Color Pickers */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Primary Accent Override */}
          <div className="rounded-[14px] surface-inset p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-ink">
                  Custom Accent Color (Buttons &amp; Active Ring)
                </div>
                <p className="text-[11px] text-ink-muted">
                  {custom.accentOverride
                    ? `Custom override: ${custom.accentOverride}`
                    : `Using ${activePalette.name} default (${activePalette.accent})`}
                </p>
              </div>
              {custom.accentOverride && (
                <button
                  type="button"
                  onClick={() => handlePickAccent('')}
                  className="text-[11px] font-semibold text-accent-soft hover:underline cursor-pointer shrink-0"
                >
                  Use Default
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <label className="relative w-11 h-10 rounded-[10px] overflow-hidden border border-line-strong shrink-0 cursor-pointer">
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
                className="flex-1 min-h-[40px] px-3 rounded-[10px] input-inset font-mono text-xs uppercase"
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
                        ? 'scale-110 ring-2 ring-accent ring-offset-1 border-white'
                        : 'border-line-strong hover:scale-110'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Status / Eco Highlight Override */}
          <div className="rounded-[14px] surface-inset p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-ink">
                  Status &amp; Eco Highlight Color
                </div>
                <p className="text-[11px] text-ink-muted">
                  {custom.ecoOverride
                    ? `Custom override: ${custom.ecoOverride}`
                    : `Using ${activePalette.name} default (${activePalette.eco})`}
                </p>
              </div>
              {custom.ecoOverride && (
                <button
                  type="button"
                  onClick={() => handlePickEco('')}
                  className="text-[11px] font-semibold text-accent-soft hover:underline cursor-pointer shrink-0"
                >
                  Use Default
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <label className="relative w-11 h-10 rounded-[10px] overflow-hidden border border-line-strong shrink-0 cursor-pointer">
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
                className="flex-1 min-h-[40px] px-3 rounded-[10px] input-inset font-mono text-xs uppercase"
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
                        ? 'scale-110 ring-2 ring-accent ring-offset-1 border-white'
                        : 'border-line-strong hover:scale-110'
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
          <div className="rounded-[14px] surface-inset p-4 space-y-2.5">
            <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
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
                        ? 'bg-surface-raised text-ink border-accent ring-2 ring-accent/25'
                        : 'bg-surface-raised/70 text-ink border-line hover:border-line-strong'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] leading-snug text-ink-muted">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Corner Radius */}
          <div className="rounded-[14px] surface-inset p-4 space-y-2.5">
            <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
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
                        ? 'bg-surface-raised text-ink border-accent ring-2 ring-accent/25'
                        : 'bg-surface-raised/70 text-ink border-line hover:border-line-strong'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] leading-snug text-ink-muted">
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ambient LCD Glow */}
          <div className="rounded-[14px] surface-inset p-4 space-y-2.5">
            <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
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
                        ? 'bg-surface-raised text-ink border-accent ring-2 ring-accent/25'
                        : 'bg-surface-raised/70 text-ink border-line hover:border-line-strong'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div className="text-[10px] leading-snug text-ink-muted">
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
