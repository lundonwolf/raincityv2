import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  FONT_CATEGORIES,
  FONT_OPTIONS,
  resolveFontOption,
  type FontCategory,
  type FontOptionId,
} from '../utils/typographySettings';

interface FontDropdownProps {
  id: string;
  ariaLabel: string;
  value: FontOptionId | '';
  placeholderLabel?: string;
  samplePreview?: string;
  compact?: boolean;
  align?: 'left' | 'right';
  onChange: (fontId: FontOptionId) => void;
}

export function FontDropdown({
  id,
  ariaLabel,
  value,
  placeholderLabel = 'Select a font…',
  samplePreview = 'Abc 123',
  compact = false,
  align = 'left',
  onChange,
}: FontDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FontCategory | 'all'>('all');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selectedFont = value ? resolveFontOption(value) : null;

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FONT_OPTIONS.filter((font) => {
      if (categoryFilter !== 'all' && font.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        font.name.toLowerCase().includes(q) ||
        font.categoryLabel.toLowerCase().includes(q) ||
        font.vibe.toLowerCase().includes(q)
      );
    });
  }, [search, categoryFilter]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      const activeIdx = filteredFonts.findIndex((f) => f.id === value);
      setHighlightedIndex(activeIdx >= 0 ? activeIdx : 0);
      window.requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    } else {
      setSearch('');
      setCategoryFilter('all');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setHighlightedIndex(0);
  }, [search, categoryFilter]);

  const handleSelect = (fontId: FontOptionId) => {
    onChange(fontId);
    setOpen(false);
  };

  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredFonts.length > 0 ? Math.min(prev + 1, filteredFonts.length - 1) : 0,
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = filteredFonts[highlightedIndex];
      if (target) {
        handleSelect(target.id);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={`${id}-listbox`}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full rounded-[10px] bg-[#F7F7F5] border transition-colors text-left flex items-center justify-between gap-2 cursor-pointer ${
          open
            ? 'border-accent ring-2 ring-accent/20 bg-white'
            : 'border-black/15 hover:border-black/30 hover:bg-white'
        } ${compact ? 'min-h-[38px] px-3 py-1.5' : 'min-h-[44px] px-3 py-2'}`}
      >
        <div className="min-w-0 flex-1 flex items-center gap-2">
          {selectedFont ? (
            <>
              <span
                className="text-sm sm:text-[15px] font-semibold text-[#121214] truncate"
                style={{ fontFamily: selectedFont.cssFamily }}
              >
                {selectedFont.name}
              </span>
              <span className="hidden sm:inline-block font-mono text-[9px] uppercase tracking-[0.08em] px-1.5 py-0.5 rounded bg-black/[0.06] text-[#52525B] shrink-0">
                {FONT_CATEGORIES.find((c) => c.id === selectedFont.category)?.shortLabel}
              </span>
            </>
          ) : (
            <span className="text-xs font-semibold text-[#52525B] truncate">
              {placeholderLabel}
            </span>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-[#52525B] shrink-0 transition-transform ${
            open ? 'rotate-180 text-accent' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label={`${ariaLabel} options`}
          className={`absolute mt-1.5 z-50 rounded-[14px] bg-[#0B0F1A] border border-white/18 shadow-[0_24px_60px_rgba(0,0,0,0.68)] overflow-hidden text-[#EEF4FF] ${
            align === 'right'
              ? 'left-0 right-0 sm:left-auto sm:w-[360px]'
              : 'left-0 right-0'
          }`}
        >
          {/* Search Input */}
          <div className="p-2.5 border-b border-white/10 space-y-2 bg-[#070A12]">
            <div className="relative flex items-center">
              <Search
                className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={`Search ${FONT_OPTIONS.length} fonts (e.g. Orbitron, Pixel, Bebas)...`}
                className="w-full min-h-[34px] pl-8 pr-8 rounded-[8px] bg-white/[0.06] border border-white/12 text-xs text-[#F4F8FF] placeholder:text-[#64748B] focus:outline-none focus:border-accent"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear font search"
                  onClick={() => setSearch('')}
                  className="absolute right-2 text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2 py-1 rounded-md font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-accent text-white'
                    : 'bg-white/[0.06] text-[#94A3B8] hover:text-white hover:bg-white/[0.1]'
                }`}
              >
                All ({FONT_OPTIONS.length})
              </button>
              {FONT_CATEGORIES.map((cat) => {
                const count = FONT_OPTIONS.filter((f) => f.category === cat.id).length;
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2 py-1 rounded-md font-mono text-[10px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-accent text-white'
                        : 'bg-white/[0.06] text-[#94A3B8] hover:text-white hover:bg-white/[0.1]'
                    }`}
                  >
                    {cat.shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Font Options — Each Previewed in Its Own Real Typeface */}
          <div
            ref={listRef}
            className="max-h-[300px] overflow-y-auto divide-y divide-white/[0.05] overscroll-contain"
          >
            {filteredFonts.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-[#94A3B8]">
                No fonts match &ldquo;{search}&rdquo;. Try another name or clear the filter.
              </div>
            ) : (
              filteredFonts.map((font, idx) => {
                const isSelected = font.id === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <button
                    key={font.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleSelect(font.id)}
                    className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-accent/20 text-white'
                        : isHighlighted
                          ? 'bg-white/[0.08] text-white'
                          : 'text-[#E2E8F0] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-[16px] leading-snug font-medium text-[#F8FAFC] truncate"
                          style={{ fontFamily: font.cssFamily }}
                        >
                          {font.name}
                        </span>
                        {isSelected && (
                          <Check
                            className="w-3.5 h-3.5 text-accent-soft shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="font-mono text-[10px] text-[#94A3B8] truncate mt-0.5">
                        {font.categoryLabel} · {font.vibe}
                      </div>
                    </div>

                    {/* Live Specimen Preview in the Same Font */}
                    <span
                      className="text-sm font-medium text-[#CBD5E1] bg-white/[0.05] border border-white/10 rounded-md px-2 py-1 whitespace-nowrap shrink-0 tabular-nums"
                      style={{ fontFamily: font.cssFamily }}
                    >
                      {samplePreview}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
