import { useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  Eye,
  KeyRound,
  RotateCcw,
  Search,
  Sliders,
  Terminal,
  X,
} from 'lucide-react';
import type { SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import {
  P_SETTINGS_CATALOG,
  P_SETTING_RISK_META,
  filterModelPSettingItems,
  filterPSettingsProfiles,
  getPSettingsBrandStats,
  getTotalPSettingCodeCount,
  type PSettingModelProfile,
} from '../utils/pSettingsDb';

import { formatViewCountLabel, formatVisitorCountLabel } from '../utils/pageViews';

interface PSettingsDatabaseProps {
  profiles?: readonly PSettingModelProfile[];
  settings: SiteSettings;
  pageViewStats?: { views: number; uniqueVisitors: number } | null;
  onNavigate: (route: AppRoute) => void;
}

export function PSettingsDatabase({
  profiles,
  settings,
  pageViewStats = null,
  onNavigate,
}: PSettingsDatabaseProps) {
  const catalog = profiles && profiles.length > 0 ? profiles : P_SETTINGS_CATALOG;
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inModelFilter, setInModelFilter] = useState<string>('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(catalog[0]?.id ?? '');
  const [copiedId, setCopiedId] = useState<string>('');
  const directoryRef = useRef<HTMLDivElement | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  const brandStats = useMemo(() => getPSettingsBrandStats(catalog), [catalog]);
  const totalPCodeCount = useMemo(() => getTotalPSettingCodeCount(catalog), [catalog]);

  const filteredProfiles = useMemo(
    () =>
      filterPSettingsProfiles(catalog, {
        brand: selectedBrand,
        query: searchQuery,
      }),
    [catalog, selectedBrand, searchQuery],
  );

  const activeProfile = useMemo(() => {
    if (filteredProfiles.length === 0) return null;
    const match = filteredProfiles.find((p) => p.id === selectedProfileId);
    return match ?? filteredProfiles[0];
  }, [filteredProfiles, selectedProfileId]);

  const visibleSettings = useMemo(() => {
    if (!activeProfile) return [];
    return filterModelPSettingItems(activeProfile.settings, inModelFilter);
  }, [activeProfile, inModelFilter]);

  const hasFilters = selectedBrand !== 'all' || searchQuery.trim().length > 0;

  const handleReset = () => {
    setSelectedBrand('all');
    setSearchQuery('');
    setInModelFilter('');
  };

  const handleSelectProfile = (profile: PSettingModelProfile) => {
    setSelectedProfileId(profile.id);
    setInModelFilter('');
    if (window.innerWidth < 1024 && inspectorRef.current) {
      inspectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopyCheatSheet = async (profile: PSettingModelProfile) => {
    const lines = [
      `${profile.modelFamily} — P-Settings Guide`,
      `Display: ${profile.displayType}`,
      `Models: ${profile.models.join(', ')}`,
      `Activation: ${profile.activationProcedure.keyCombo}`,
      profile.activationProcedure.pinCode ? `PIN: ${profile.activationProcedure.pinCode}` : '',
      '',
      ...profile.settings.map(
        (s) => `${s.code} (${s.name}): ${s.meaning} [Range: ${s.range} | Default: ${s.defaultValue}]`,
      ),
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedId(profile.id);
      window.setTimeout(() => setCopiedId(''), 2200);
    } catch {
      // Clipboard restricted in iframe
    }
  };

  const handleNavLink = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <div className="space-y-5 sm:space-y-6" data-testid="p-settings-database">
      {/* Search + Brand Filter Bar */}
      <div className="rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="p-settings-search" className="sr-only">
              Search by scooter model, display type, or P-code
            </label>
            <Search
              className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="p-settings-search"
              type="text"
              role="searchbox"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search model (VSETT 10+, Dualtron EY3, Kukirin G4, P09, regen, cruise)..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-[#070B12] border border-[#E2EEFF]/14 text-sm text-[#EEF4FF] placeholder:text-[#64748B] focus:outline-none focus:border-accent transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear P-settings search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <span className="font-mono text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
              {catalog.length} model platforms · {totalPCodeCount} P-settings
            </span>
            {pageViewStats && pageViewStats.views > 0 && (
              <span
                data-testid="p-settings-view-count"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-[#CBD5E1] tabular-nums whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                {formatViewCountLabel(pageViewStats.views)}
                {pageViewStats.uniqueVisitors > 0 && (
                  <span className="text-[#94A3B8]">
                    · {formatVisitorCountLabel(pageViewStats.uniqueVisitors)}
                  </span>
                )}
              </span>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[40px] px-3 rounded-xl border border-[#E2EEFF]/14 hover:bg-white/[0.06] text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Brand Filter Tabs (horizontally scrollable on mobile) */}
        <div className="pt-3 border-t border-[#E2EEFF]/10">
          <div
            role="group"
            aria-label="Filter P-settings by scooter brand"
            className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible pb-1.5 sm:pb-0 -mx-1 px-1"
          >
            <button
              type="button"
              aria-pressed={selectedBrand === 'all'}
              onClick={() => setSelectedBrand('all')}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                selectedBrand === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-[#070B12] border border-[#E2EEFF]/12 text-[#94A3B8] hover:text-[#EEF4FF] hover:border-[#E2EEFF]/25'
              }`}
            >
              All Models ({catalog.length})
            </button>
            {brandStats.map((stat) => (
              <button
                key={stat.brand}
                type="button"
                aria-pressed={selectedBrand === stat.brand}
                onClick={() => setSelectedBrand(stat.brand)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                  selectedBrand === stat.brand
                    ? 'bg-accent text-white'
                    : 'bg-[#070B12] border border-[#E2EEFF]/12 text-[#94A3B8] hover:text-[#EEF4FF] hover:border-[#E2EEFF]/25'
                }`}
              >
                {stat.brand} ({stat.profileCount})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredProfiles.length === 0 || !activeProfile ? (
        <div className="rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 p-10 text-center space-y-4">
          <Sliders className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">No matching P-settings platform</h2>
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
              Try searching your display type (like <span className="font-mono text-accent-soft">QS-S4</span> or{' '}
              <span className="font-mono text-accent-soft">EY3</span>) or reset filters.
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
          >
            Show All Platforms
          </button>
        </div>
      ) : (
        /* Master-Detail Split View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Model Platform Directory (4 cols) */}
          <div
            ref={directoryRef}
            className="lg:col-span-4 rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#E2EEFF]/10 bg-white/[0.02] flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#94A3B8]">
                SELECT MODEL / DISPLAY
              </span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                {filteredProfiles.length} shown
              </span>
            </div>

            <ul
              role="listbox"
              aria-label="Scooter P-settings platforms"
              className="divide-y divide-[#E2EEFF]/8 max-h-[380px] lg:max-h-[720px] overflow-y-auto"
            >
              {filteredProfiles.map((profile) => {
                const isSelected = profile.id === activeProfile.id;
                return (
                  <li key={profile.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectProfile(profile)}
                      className={`w-full px-4 py-3.5 text-left space-y-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                        isSelected
                          ? 'bg-accent/[0.14] text-white'
                          : 'hover:bg-white/[0.03] text-[#CBD5E1]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span className={isSelected ? 'text-accent-soft font-semibold' : 'text-[#94A3B8]'}>
                          {profile.brand}
                        </span>
                        <span className="text-[#64748B] tabular-nums shrink-0">
                          {profile.settings.length} settings
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#F8FAFC] leading-snug">
                        {profile.modelFamily}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] line-clamp-1">
                        {profile.models.join(' · ')}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right Model-Specific P-Settings Inspector (8 cols) */}
          <div
            ref={inspectorRef}
            className="lg:col-span-8 rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 overflow-hidden scroll-mt-20"
          >
            {/* Model Header */}
            <div className="p-5 sm:p-7 border-b border-[#E2EEFF]/10 space-y-4">
              <div className="flex items-center justify-between gap-2 lg:hidden pb-2 border-b border-[#E2EEFF]/10">
                <button
                  type="button"
                  onClick={() =>
                    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#E2EEFF]/14 text-xs font-medium text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  Switch Scooter Model
                </button>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  {activeProfile.brand}
                </span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#94A3B8]">
                    <span className="text-accent-soft font-semibold">{activeProfile.brand}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeProfile.displayType}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F8FAFC] leading-snug">
                    {activeProfile.modelFamily}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyCheatSheet(activeProfile)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2EEFF]/14 hover:bg-white/[0.06] text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  {copiedId === activeProfile.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      Copied Guide
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Sheet
                    </>
                  )}
                </button>
              </div>

              <p className="text-sm text-[#CBD5E1] leading-relaxed">{activeProfile.summary}</p>

              <div className="text-xs text-[#94A3B8]">
                <span className="font-mono text-[11px] text-[#64748B] mr-2">COMPATIBLE MODELS:</span>
                <span className="text-[#EEF4FF]">{activeProfile.models.join(' · ')}</span>
              </div>
            </div>

            {/* STEP 1: ACTIVATION PROCEDURE (Always rendered BEFORE the P-Code List) */}
            <div
              className="p-5 sm:p-7 border-b border-[#E2EEFF]/12 bg-accent/[0.045] space-y-4"
              data-testid="p-settings-activation-procedure"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                  <h3 className="font-mono text-xs sm:text-sm font-semibold tracking-wide text-[#F8FAFC] uppercase">
                    Step 1 — How to Activate P-Mode on This Model
                  </h3>
                </div>
                {activeProfile.activationProcedure.pinCode && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-200 bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 rounded-md">
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    PIN: {activeProfile.activationProcedure.pinCode}
                  </span>
                )}
              </div>

              {/* Key Combo Highlight */}
              <div className="rounded-xl bg-[#070B12] border border-accent/30 px-4 py-3 font-mono text-xs sm:text-sm text-accent-soft font-semibold">
                {activeProfile.activationProcedure.keyCombo}
              </div>

              {/* Entry / Navigate / Save Steps */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                <div className="space-y-2 rounded-xl bg-[#070B12]/70 border border-[#E2EEFF]/10 p-3.5">
                  <div className="font-mono text-[11px] font-semibold text-accent-soft">
                    1. ENTER P-MODE
                  </div>
                  <ol className="space-y-1.5 text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                    {activeProfile.activationProcedure.entrySteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="space-y-2 rounded-xl bg-[#070B12]/70 border border-[#E2EEFF]/10 p-3.5">
                  <div className="font-mono text-[11px] font-semibold text-accent-soft">
                    2. NAVIGATE &amp; EDIT
                  </div>
                  <ol className="space-y-1.5 text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                    {activeProfile.activationProcedure.navigationSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="space-y-2 rounded-xl bg-[#070B12]/70 border border-[#E2EEFF]/10 p-3.5">
                  <div className="font-mono text-[11px] font-semibold text-accent-soft">
                    3. SAVE &amp; EXIT
                  </div>
                  <ol className="space-y-1.5 text-[#CBD5E1] list-decimal list-inside leading-relaxed">
                    {activeProfile.activationProcedure.saveExitSteps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Safety Warning */}
              <div className="rounded-xl bg-amber-500/[0.08] border border-amber-400/25 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-[#E2E8F0] leading-relaxed">
                  <span className="font-semibold text-amber-200">Technician Note: </span>
                  {activeProfile.activationProcedure.safetyWarning}
                </p>
              </div>
            </div>

            {/* STEP 2: MODEL-SPECIFIC P-CODES LIST & WHAT THEY MEAN/DO */}
            <div className="p-5 sm:p-7 space-y-4" data-testid="p-settings-code-list">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h3 className="font-mono text-xs sm:text-sm font-semibold tracking-wide text-[#F8FAFC] uppercase">
                  Step 2 — P-Codes &amp; What Each Setting Does ({visibleSettings.length})
                </h3>

                <div className="relative w-full sm:w-64">
                  <Search
                    className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={inModelFilter}
                    onChange={(e) => setInModelFilter(e.target.value)}
                    placeholder="Filter P-codes (e.g. P09, brake)..."
                    aria-label="Filter P-codes for this scooter model"
                    className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg bg-[#070B12] border border-[#E2EEFF]/14 text-xs text-[#EEF4FF] placeholder:text-[#64748B] focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {visibleSettings.length === 0 ? (
                <div className="rounded-xl border border-[#E2EEFF]/10 bg-[#070B12]/60 p-6 text-center text-xs text-[#94A3B8]">
                  No P-codes in {activeProfile.modelFamily} matched &ldquo;{inModelFilter}&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-[#E2EEFF]/10 rounded-xl border border-[#E2EEFF]/10 bg-[#070B12]/50 overflow-hidden">
                  {visibleSettings.map((item) => {
                    const riskMeta = P_SETTING_RISK_META[item.risk];
                    return (
                      <div
                        key={item.code}
                        className="p-4 sm:px-5 space-y-2 hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <span className="font-mono text-base sm:text-lg font-bold text-accent-soft tabular-nums">
                              {item.code}
                            </span>
                            <h4 className="text-sm sm:text-[15px] font-semibold text-[#F8FAFC]">
                              {item.name}
                            </h4>
                          </div>

                          <span
                            className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border ${riskMeta.bgClass} ${riskMeta.borderClass} ${riskMeta.textClass}`}
                          >
                            {riskMeta.shortLabel}
                          </span>
                        </div>

                        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                          {item.meaning}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#94A3B8] pt-0.5">
                          <span>
                            RANGE: <span className="text-[#EEF4FF]">{item.range}</span>
                          </span>
                          <span>
                            DEFAULT: <span className="text-[#EEF4FF]">{item.defaultValue}</span>
                          </span>
                        </div>

                        {item.note && (
                          <p className="text-xs text-amber-200/90 leading-relaxed pt-1 border-t border-white/[0.06]">
                            Note: {item.note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Action Footer */}
            <div className="px-5 sm:px-7 py-4 border-t border-[#E2EEFF]/10 bg-[#070B12]/60 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#94A3B8]">
                Unsure about voltage cutoff or regen tuning? {settings.businessName} can dial in
                your controller safely on-site.
              </div>
              <a
                href="/book"
                onClick={(e) => handleNavLink(e, '/book')}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                Book Tuning / Inspection
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
