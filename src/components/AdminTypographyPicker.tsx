import { useEffect } from 'react';
import { Check, RotateCcw, Sparkles, Type } from 'lucide-react';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  FONT_CATEGORIES,
  FONT_OPTIONS,
  TYPOGRAPHY_ELEMENT_SLOTS,
  TYPOGRAPHY_PRESETS,
  loadAllFontOptionsForPreview,
  resolveFontOption,
  type FontOptionId,
  type TypographySettings,
  type TypographySlotKey,
} from '../utils/typographySettings';
import { FontDropdown } from './FontDropdown';

interface AdminTypographyPickerProps {
  value: TypographySettings;
  businessName: string;
  onChange: (next: TypographySettings) => void;
}

function areTypographyEqual(a: TypographySettings, b: TypographySettings): boolean {
  return (
    a.h1Font === b.h1Font &&
    a.h2Font === b.h2Font &&
    a.h3Font === b.h3Font &&
    a.h4Font === b.h4Font &&
    a.paragraphFont === b.paragraphFont &&
    a.timeFont === b.timeFont &&
    a.brandFont === b.brandFont &&
    a.monoFont === b.monoFont &&
    a.buttonFont === b.buttonFont
  );
}

export function AdminTypographyPicker({
  value,
  businessName,
  onChange,
}: AdminTypographyPickerProps) {
  useEffect(() => {
    loadAllFontOptionsForPreview();
  }, []);

  const handleSlotChange = (key: TypographySlotKey, fontId: FontOptionId) => {
    onChange({
      ...value,
      [key]: fontId,
    });
  };

  const handleApplyAllHeadings = (fontId: FontOptionId) => {
    onChange({
      ...value,
      h1Font: fontId,
      h2Font: fontId,
      h3Font: fontId,
      h4Font: fontId,
    });
  };

  const allHeadingsSame =
    value.h1Font === value.h2Font &&
    value.h2Font === value.h3Font &&
    value.h3Font === value.h4Font;

  const h1Css = resolveFontOption(value.h1Font).cssFamily;
  const h2Css = resolveFontOption(value.h2Font).cssFamily;
  const h3Css = resolveFontOption(value.h3Font).cssFamily;
  const h4Css = resolveFontOption(value.h4Font).cssFamily;
  const pCss = resolveFontOption(value.paragraphFont).cssFamily;
  const timeCss = resolveFontOption(value.timeFont).cssFamily;
  const brandCss = resolveFontOption(value.brandFont).cssFamily;
  const monoCss = resolveFontOption(value.monoFont).cssFamily;
  const buttonCss = resolveFontOption(value.buttonFont).cssFamily;

  return (
    <div className="space-y-6">
      {/* Header & Quick Presets */}
      <div className="rounded-[18px] surface-inset text-ink p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[10px] bg-surface-raised border border-line inline-flex items-center justify-center text-ink">
              <Type className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-ink">
                Element Font Picker · {FONT_OPTIONS.length} Fonts across {FONT_CATEGORIES.length}{' '}
                Styles
              </h3>
              <p className="text-xs text-ink-muted">
                Open any dropdown to search, filter by style, and preview every font in its actual
                typeface. Changes preview live site-wide until published.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_TYPOGRAPHY_SETTINGS })}
            className="min-h-[34px] px-3 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset to Defaults
          </button>
        </div>

        {/* One-Click Presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            <Sparkles className="w-3 h-3 text-accent" aria-hidden="true" />
            Quick Typography Presets
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
            {TYPOGRAPHY_PRESETS.map((preset) => {
              const isSelected = areTypographyEqual(value, preset.settings);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ ...preset.settings })}
                  aria-pressed={isSelected}
                  className={`text-left rounded-[12px] p-3 border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-surface-raised border-accent ring-2 ring-accent/25 shadow-sm text-ink'
                      : 'bg-surface-raised/80 border-line hover:bg-surface-raised hover:border-line-strong text-ink'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="text-xs font-bold text-ink truncate"
                        style={{ fontFamily: resolveFontOption(preset.settings.h1Font).cssFamily }}
                      >
                        {preset.name}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-[11px] text-ink-muted leading-snug mt-1">{preset.tagline}</p>
                  </div>
                  <div className="mt-2 pt-2 border-t border-line flex items-center justify-between text-[11px] text-ink-secondary">
                    <span
                      style={{ fontFamily: resolveFontOption(preset.settings.timeFont).cssFamily }}
                      className="font-semibold tabular-nums"
                    >
                      09:42
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted truncate ml-2">
                      {resolveFontOption(preset.settings.h1Font).name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Active-Theme Specimen Preview */}
      <div className="rounded-[20px] cockpit-panel p-5 sm:p-6 text-ink space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
          <div className="flex items-center gap-3">
            <span
              className="text-base sm:text-lg font-medium tracking-tight text-ink"
              style={{ fontFamily: brandCss }}
            >
              {businessName || 'Rain City Scooter'}
            </span>
            <span
              className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 rounded surface-inset text-ink-muted"
              style={{ fontFamily: monoCss }}
            >
              LIVE SPECIMEN
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-ink tabular-nums"
              style={{ fontFamily: timeCss }}
            >
              09:42
            </span>
            <span
              className="text-[11px] font-medium tracking-[0.14em] text-accent-soft"
              style={{ fontFamily: monoCss }}
            >
              AM · SEATTLE PT
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.75fr] gap-5 items-start">
          <div className="space-y-3">
            <div
              className="text-[11px] tracking-[0.16em] uppercase text-accent-soft"
              style={{ fontFamily: monoCss }}
            >
              ERR E14 · MOBILE SCOOTER DIAGNOSTICS
            </div>
            <div
              className="text-2xl sm:text-3xl font-semibold leading-tight text-ink"
              style={{ fontFamily: h1Css }}
            >
              H1 · Mobile scooter repair at your door.
            </div>
            <div
              className="text-lg sm:text-xl font-semibold text-ink-secondary"
              style={{ fontFamily: h2Css }}
            >
              H2 · Transparent Pricing &amp; Fast Diagnostics
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-[12px] surface-inset p-3 space-y-1">
                <div
                  className="text-sm font-semibold text-ink"
                  style={{ fontFamily: h3Css }}
                >
                  H3 · Tire &amp; Brake Overhaul
                </div>
                <div
                  className="text-xs font-semibold text-ink-muted"
                  style={{ fontFamily: h4Css }}
                >
                  H4 · On-Site Mobile Bench
                </div>
              </div>
              <div className="rounded-[12px] surface-inset p-3 flex flex-col justify-between gap-2">
                <div
                  className="text-xs text-ink-secondary leading-relaxed"
                  style={{ fontFamily: pCss }}
                >
                  Paragraph copy: Mobile electric scooter repair in Seattle with a 30-day labor warranty.
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[14px] surface-inset p-4 space-y-3">
            <div
              className="text-[11px] uppercase tracking-[0.14em] text-ink-muted"
              style={{ fontFamily: monoCss }}
            >
              CONTROLS &amp; NAVIGATION
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed" style={{ fontFamily: pCss }}>
              Buttons, navigation tabs, and primary booking CTAs inherit the Button font class.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className="inline-flex items-center justify-center px-3.5 py-2 rounded-[10px] os-cta-glow text-xs font-semibold"
                style={{ fontFamily: buttonCss }}
              >
                Book Repair Now
              </span>
              <span
                className="inline-flex items-center justify-center px-3 py-2 rounded-[10px] os-glass-control text-xs font-medium"
                style={{ fontFamily: buttonCss }}
              >
                View Pricing
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Shortcut for All Headings */}
      <div className="rounded-[14px] bg-surface-raised border border-line px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-ink">
            Quick Sync: Set All Headings (H1–H4) Together
          </div>
          <p className="text-[11px] text-ink-muted">
            Pick one font for H1, H2, H3, and H4 at once, or fine-tune each heading individually
            below.
          </p>
        </div>
        <div className="w-full sm:w-[280px] shrink-0">
          <FontDropdown
            id="font-sync-all-headings"
            ariaLabel="Set all headings H1 through H4"
            value={allHeadingsSame ? value.h1Font : ''}
            placeholderLabel="Mixed (custom per heading)"
            samplePreview="H1–H4"
            compact
            align="right"
            onChange={handleApplyAllHeadings}
          />
        </div>
      </div>

      {/* Per-Element-Class Live-Preview Font Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {TYPOGRAPHY_ELEMENT_SLOTS.map((slot) => {
          const activeFont = resolveFontOption(value[slot.key]);
          const selectId = `font-slot-${slot.key}`;
          return (
            <div
              key={slot.key}
              className="rounded-[16px] bg-surface-raised border border-line p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <label htmlFor={selectId} className="text-sm font-bold text-ink block">
                      {slot.label}
                    </label>
                    <p className="text-[11px] text-ink-muted leading-snug mt-0.5">
                      {slot.description}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md surface-inset text-ink-secondary whitespace-nowrap shrink-0">
                    {slot.selectorBadge}
                  </span>
                </div>

                <FontDropdown
                  id={selectId}
                  ariaLabel={`${slot.label} font`}
                  value={activeFont.id}
                  samplePreview={slot.dropdownSample}
                  onChange={(fontId) => handleSlotChange(slot.key, fontId)}
                />
              </div>

              {/* Per-Element Live Mini Preview */}
              <div className="rounded-[10px] surface-inset px-3 py-2.5 text-ink overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted">
                    {activeFont.name}
                  </span>
                  <span className="font-mono text-[9px] text-accent-soft">
                    {activeFont.categoryLabel}
                  </span>
                </div>
                <div
                  className={`truncate ${
                    slot.key === 'timeFont'
                      ? 'text-2xl font-semibold tracking-tight tabular-nums'
                      : slot.key === 'h1Font'
                        ? 'text-lg font-semibold'
                        : slot.key === 'h2Font'
                          ? 'text-base font-semibold'
                          : slot.key === 'h3Font' || slot.key === 'h4Font'
                            ? 'text-sm font-semibold'
                            : slot.key === 'brandFont'
                              ? 'text-base font-medium'
                              : 'text-xs'
                  }`}
                  style={{ fontFamily: activeFont.cssFamily }}
                >
                  {slot.sampleText}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
