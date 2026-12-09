import { useEffect } from 'react';
import { Check, RotateCcw, Sparkles, Type } from 'lucide-react';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  FONT_OPTIONS,
  TYPOGRAPHY_ELEMENT_SLOTS,
  TYPOGRAPHY_PRESETS,
  loadAllFontOptionsForPreview,
  resolveFontOption,
  type FontCategory,
  type FontOptionId,
  type TypographySettings,
  type TypographySlotKey,
} from '../utils/typographySettings';

interface AdminTypographyPickerProps {
  value: TypographySettings;
  businessName: string;
  onChange: (next: TypographySettings) => void;
}

const FONT_GROUPS: { category: FontCategory; label: string }[] = [
  { category: 'digital', label: 'Digital / Display' },
  { category: 'sans', label: 'Clean Modern Sans' },
  { category: 'mono', label: 'Monospace & Code' },
];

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
      <div className="rounded-[18px] bg-[#ECECE7] border border-black/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[10px] bg-white border border-black/10 inline-flex items-center justify-center text-[#121214]">
              <Type className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#121214]">
                Element Font Picker & Digital Typography
              </h3>
              <p className="text-xs text-[#52525B]">
                Choose a font for every element class (H1–H4, paragraphs, live clock time, brand
                wordmark, mono codes, and buttons). Changes preview live site-wide until published.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_TYPOGRAPHY_SETTINGS })}
            className="min-h-[34px] px-3 rounded-[10px] bg-white border border-black/12 text-xs font-semibold text-[#18181B] inline-flex items-center gap-1.5 hover:bg-black/[0.04] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset to Defaults
          </button>
        </div>

        {/* One-Click Presets */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52525B]">
            <Sparkles className="w-3 h-3 text-accent" aria-hidden="true" />
            Quick Typography Presets
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {TYPOGRAPHY_PRESETS.map((preset) => {
              const isSelected = areTypographyEqual(value, preset.settings);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ ...preset.settings })}
                  aria-pressed={isSelected}
                  className={`text-left rounded-[12px] p-3 border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-accent ring-2 ring-accent/25 shadow-sm'
                      : 'bg-white/80 border-black/10 hover:bg-white hover:border-black/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className="text-xs font-bold text-[#121214] truncate"
                      style={{ fontFamily: resolveFontOption(preset.settings.h1Font).cssFamily }}
                    >
                      {preset.name}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#52525B] leading-snug mt-1">{preset.tagline}</p>
                  <div
                    className="mt-2 pt-2 border-t border-black/8 flex items-center justify-between text-[11px] text-[#18181B]"
                  >
                    <span
                      style={{ fontFamily: resolveFontOption(preset.settings.timeFont).cssFamily }}
                      className="font-semibold tabular-nums"
                    >
                      09:42
                    </span>
                    <span className="font-mono text-[10px] text-[#71717A]">
                      {resolveFontOption(preset.settings.h1Font).name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Dark Cockpit Specimen Preview */}
      <div className="rounded-[20px] bg-[#06080E] border border-white/12 p-5 sm:p-6 text-[#EEF4FF] space-y-5 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <span
              className="text-base sm:text-lg font-medium tracking-tight text-[#F4F8FF]"
              style={{ fontFamily: brandCss }}
            >
              {businessName || 'Rain City Scooter'}
            </span>
            <span
              className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 rounded bg-white/8 border border-white/12 text-[#94A3B8]"
              style={{ fontFamily: monoCss }}
            >
              LIVE SPECIMEN
            </span>
          </div>

          <div className="flex items-baseline gap-1.5">
            <span
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F8FF] tabular-nums"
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
              className="text-2xl sm:text-3xl font-semibold leading-tight text-[#F4F8FF]"
              style={{ fontFamily: h1Css }}
            >
              H1 · Mobile scooter repair at your door.
            </div>
            <div
              className="text-lg sm:text-xl font-semibold text-[#E2E8F0]"
              style={{ fontFamily: h2Css }}
            >
              H2 · Transparent Pricing &amp; Fast Diagnostics
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="rounded-[12px] bg-white/[0.04] border border-white/10 p-3 space-y-1">
                <div
                  className="text-sm font-semibold text-[#F4F8FF]"
                  style={{ fontFamily: h3Css }}
                >
                  H3 · Tire &amp; Brake Overhaul
                </div>
                <div
                  className="text-xs font-semibold text-[#94A3B8]"
                  style={{ fontFamily: h4Css }}
                >
                  H4 · On-Site Mobile Bench
                </div>
              </div>
              <div className="rounded-[12px] bg-white/[0.04] border border-white/10 p-3 flex flex-col justify-between gap-2">
                <div
                  className="text-xs text-[#CBD5E1] leading-relaxed"
                  style={{ fontFamily: pCss }}
                >
                  Paragraph copy: $0 travel fees anywhere in Seattle with a 30-day labor warranty.
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[14px] bg-white/[0.03] border border-white/10 p-4 space-y-3">
            <div
              className="text-[11px] uppercase tracking-[0.14em] text-[#94A3B8]"
              style={{ fontFamily: monoCss }}
            >
              CONTROLS &amp; NAVIGATION
            </div>
            <p className="text-xs text-[#CBD5E1] leading-relaxed" style={{ fontFamily: pCss }}>
              Buttons, navigation tabs, and primary booking CTAs inherit the Button font class.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span
                className="inline-flex items-center justify-center px-3.5 py-2 rounded-[10px] bg-accent text-white text-xs font-semibold"
                style={{ fontFamily: buttonCss }}
              >
                Book Repair Now
              </span>
              <span
                className="inline-flex items-center justify-center px-3 py-2 rounded-[10px] bg-white/8 border border-white/15 text-[#EEF4FF] text-xs font-medium"
                style={{ fontFamily: buttonCss }}
              >
                View Pricing
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Shortcut for All Headings */}
      <div className="rounded-[14px] bg-white border border-black/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-[#121214]">
            Quick Sync: Set All Headings (H1–H4) Together
          </div>
          <p className="text-[11px] text-[#52525B]">
            Apply one typeface across H1, H2, H3, and H4 at once, or fine-tune each level below.
          </p>
        </div>
        <select
          aria-label="Set all headings H1 through H4"
          value={allHeadingsSame ? value.h1Font : ''}
          onChange={(e) => {
            if (e.target.value) {
              handleApplyAllHeadings(e.target.value as FontOptionId);
            }
          }}
          className="min-h-[38px] px-3 rounded-[10px] bg-[#F7F7F5] border border-black/15 text-xs font-semibold text-[#121214] cursor-pointer"
        >
          {!allHeadingsSame && <option value="">Mixed (custom per heading)</option>}
          {FONT_GROUPS.map((group) => (
            <optgroup key={group.category} label={group.label}>
              {FONT_OPTIONS.filter((f) => f.category === group.category).map((font) => (
                <option key={font.id} value={font.id}>
                  {font.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      {/* Per-Element-Class Font Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {TYPOGRAPHY_ELEMENT_SLOTS.map((slot) => {
          const activeFont = resolveFontOption(value[slot.key]);
          const selectId = `font-slot-${slot.key}`;
          return (
            <div
              key={slot.key}
              className="rounded-[16px] bg-white border border-black/10 p-4 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <label htmlFor={selectId} className="text-sm font-bold text-[#121214] block">
                      {slot.label}
                    </label>
                    <p className="text-[11px] text-[#52525B] leading-snug mt-0.5">
                      {slot.description}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#F0F0EC] border border-black/10 text-[#3F3F46] whitespace-nowrap shrink-0">
                    {slot.selectorBadge}
                  </span>
                </div>

                <select
                  id={selectId}
                  value={activeFont.id}
                  onChange={(e) => handleSlotChange(slot.key, e.target.value as FontOptionId)}
                  className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#F7F7F5] border border-black/15 text-sm font-medium text-[#121214] cursor-pointer focus:border-accent focus:outline-none"
                >
                  {FONT_GROUPS.map((group) => (
                    <optgroup key={group.category} label={group.label}>
                      {FONT_OPTIONS.filter((f) => f.category === group.category).map((font) => (
                        <option key={font.id} value={font.id}>
                          {font.name} — {font.categoryLabel}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {/* Per-Element Live Mini Preview */}
              <div className="rounded-[10px] bg-[#0B0F1A] border border-black/15 px-3 py-2.5 text-[#F4F8FF] overflow-hidden">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#94A3B8]">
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
