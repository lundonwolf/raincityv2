import { useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Eye,
  Lightbulb,
  RotateCcw,
  Search,
  ShieldAlert,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import {
  ALL_DISASSEMBLY_COMPONENTS,
  ALL_DISASSEMBLY_DIFFICULTIES,
  DISASSEMBLY_COMPONENT_META,
  DISASSEMBLY_DIFFICULTY_META,
  DISASSEMBLY_GUIDES_CATALOG,
  filterDisassemblyGuides,
  formatDisassemblyGuidePlainText,
  getDisassemblyBrandStats,
  getDisassemblyDifficultyCounts,
  getDisassemblyTotalStepCount,
  type DisassemblyComponentCategory,
  type DisassemblyDifficulty,
  type DisassemblyGuideRecord,
} from '../utils/disassemblyGuides';
import { formatViewCountLabel, formatVisitorCountLabel } from '../utils/pageViews';

interface DisassemblyGuideDatabaseProps {
  guides?: readonly DisassemblyGuideRecord[];
  settings: SiteSettings;
  pageViewStats?: { views: number; uniqueVisitors: number } | null;
  onNavigate: (route: AppRoute) => void;
}

export function DisassemblyGuideDatabase({
  guides,
  settings,
  pageViewStats = null,
  onNavigate,
}: DisassemblyGuideDatabaseProps) {
  const catalog = guides && guides.length > 0 ? guides : DISASSEMBLY_GUIDES_CATALOG;
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DisassemblyDifficulty | 'all'>('all');
  const [selectedComponent, setSelectedComponent] = useState<DisassemblyComponentCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGuideId, setSelectedGuideId] = useState<string>(catalog[0]?.id ?? '');
  const [activeSubsystemId, setActiveSubsystemId] = useState<string>('all');
  const [checkedToolsByGuide, setCheckedToolsByGuide] = useState<Record<string, Record<string, boolean>>>({});
  const [copiedId, setCopiedId] = useState('');
  const directoryRef = useRef<HTMLDivElement | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  const brandStats = useMemo(() => getDisassemblyBrandStats(catalog), [catalog]);
  const difficultyCounts = useMemo(() => getDisassemblyDifficultyCounts(catalog), [catalog]);
  const totalStepCount = useMemo(() => getDisassemblyTotalStepCount(catalog), [catalog]);

  const filteredGuides = useMemo(
    () =>
      filterDisassemblyGuides(catalog, {
        brand: selectedBrand,
        difficulty: selectedDifficulty,
        component: selectedComponent,
        query: searchQuery,
      }),
    [catalog, selectedBrand, selectedDifficulty, selectedComponent, searchQuery],
  );

  const activeGuide = useMemo(() => {
    if (filteredGuides.length === 0) return null;
    return filteredGuides.find((g) => g.id === selectedGuideId) ?? filteredGuides[0];
  }, [filteredGuides, selectedGuideId]);

  const visibleSubsystems = useMemo(() => {
    if (!activeGuide) return [];
    if (activeSubsystemId === 'all') return activeGuide.subsystems;
    const match = activeGuide.subsystems.filter((sub) => sub.id === activeSubsystemId);
    return match.length > 0 ? match : activeGuide.subsystems;
  }, [activeGuide, activeSubsystemId]);

  const activeGuideToolChecks = activeGuide ? checkedToolsByGuide[activeGuide.id] ?? {} : {};
  const checkedToolCount = activeGuide
    ? activeGuide.tools.filter((tool) => Boolean(activeGuideToolChecks[tool])).length
    : 0;

  const hasFilters =
    selectedBrand !== 'all' ||
    selectedDifficulty !== 'all' ||
    selectedComponent !== 'all' ||
    searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setSelectedBrand('all');
    setSelectedDifficulty('all');
    setSelectedComponent('all');
    setSearchQuery('');
  };

  const handleSelectGuide = (guide: DisassemblyGuideRecord) => {
    setSelectedGuideId(guide.id);
    setActiveSubsystemId('all');
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && inspectorRef.current) {
      inspectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleToggleTool = (guideId: string, toolLabel: string) => {
    setCheckedToolsByGuide((prev) => {
      const current = prev[guideId] ?? {};
      return {
        ...prev,
        [guideId]: {
          ...current,
          [toolLabel]: !current[toolLabel],
        },
      };
    });
  };

  const handleClearGuideTools = (guideId: string) => {
    setCheckedToolsByGuide((prev) => ({
      ...prev,
      [guideId]: {},
    }));
  };

  const handleCopyGuide = async (guide: DisassemblyGuideRecord) => {
    const plainText = formatDisassemblyGuidePlainText(guide);
    try {
      await navigator.clipboard.writeText(plainText);
      setCopiedId(guide.id);
      window.setTimeout(() => setCopiedId(''), 2200);
    } catch {
      // Clipboard blocked in restricted iframe contexts
    }
  };

  const handleNavLink = (event: MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    event.preventDefault();
    onNavigate(route);
  };

  return (
    <div className="space-y-5 sm:space-y-6" data-testid="disassembly-guides-database">
      {/* Search & Multi-Facet Filter Bar */}
      <div className="os-glass rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <label htmlFor="disassembly-search" className="sr-only">
              Search disassembly guides by scooter model, brand, part, or tool
            </label>
            <Search
              className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="disassembly-search"
              type="text"
              role="searchbox"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search model, part, or tool (Ninebot G30, split-rim, T15 Torx, controller)..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl input-inset text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear disassembly guide search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <span className="font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
              {catalog.length} platforms · {totalStepCount} steps
            </span>
            {pageViewStats && pageViewStats.views > 0 && (
              <span
                data-testid="disassembly-guides-view-count"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                {formatViewCountLabel(pageViewStats.views)}
                {pageViewStats.uniqueVisitors > 0 && (
                  <span className="text-ink-muted">
                    · {formatVisitorCountLabel(pageViewStats.uniqueVisitors)}
                  </span>
                )}
              </span>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="os-glass-control min-h-[40px] px-3 rounded-xl text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Brand Filter Track */}
        <div className="pt-3 border-t border-line space-y-3">
          <div
            role="group"
            aria-label="Filter disassembly guides by scooter brand"
            className="surface-inset p-1.5 rounded-xl flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto sm:overflow-visible"
          >
            <button
              type="button"
              aria-pressed={selectedBrand === 'all'}
              onClick={() => setSelectedBrand('all')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                selectedBrand === 'all'
                  ? 'bg-accent text-white shadow-xs'
                  : 'bg-surface-card border border-line text-ink-secondary hover:text-ink hover:border-line-strong'
              }`}
            >
              All Brands ({catalog.length})
            </button>
            {brandStats.map((stat) => (
              <button
                key={stat.brand}
                type="button"
                aria-pressed={selectedBrand === stat.brand}
                onClick={() => setSelectedBrand(stat.brand)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums transition-colors cursor-pointer ${
                  selectedBrand === stat.brand
                    ? 'bg-accent text-white shadow-xs'
                    : 'bg-surface-card border border-line text-ink-secondary hover:text-ink hover:border-line-strong'
                }`}
              >
                {stat.brand} ({stat.guideCount})
              </button>
            ))}
          </div>

          {/* Secondary Filter Row: Difficulty & Subsystem */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter disassembly guides by difficulty"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="font-mono text-[11px] text-ink-muted mr-1 uppercase">
                Difficulty:
              </span>
              <button
                type="button"
                aria-pressed={selectedDifficulty === 'all'}
                onClick={() => setSelectedDifficulty('all')}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors tabular-nums ${
                  selectedDifficulty === 'all'
                    ? 'bg-surface-card border border-accent text-ink'
                    : 'text-ink-muted hover:text-ink border border-transparent'
                }`}
              >
                All ({difficultyCounts.all})
              </button>
              {ALL_DISASSEMBLY_DIFFICULTIES.map((diff) => (
                <button
                  key={diff}
                  type="button"
                  aria-pressed={selectedDifficulty === diff}
                  onClick={() => setSelectedDifficulty(diff)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors tabular-nums ${
                    selectedDifficulty === diff
                      ? 'bg-surface-card border border-accent text-ink'
                      : 'text-ink-muted hover:text-ink border border-transparent'
                  }`}
                >
                  {DISASSEMBLY_DIFFICULTY_META[diff].label} ({difficultyCounts[diff]})
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="disassembly-component-filter"
                className="font-mono text-[11px] text-ink-muted uppercase whitespace-nowrap"
              >
                Assembly:
              </label>
              <select
                id="disassembly-component-filter"
                value={selectedComponent}
                onChange={(e) =>
                  setSelectedComponent(e.target.value as DisassemblyComponentCategory | 'all')
                }
                className="min-h-[36px] px-3 py-1 rounded-lg input-inset text-xs font-medium text-ink cursor-pointer"
              >
                <option value="all">All Sub-Assemblies</option>
                {ALL_DISASSEMBLY_COMPONENTS.map((comp) => (
                  <option key={comp} value={comp}>
                    {DISASSEMBLY_COMPONENT_META[comp].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredGuides.length === 0 || !activeGuide ? (
        <div className="rounded-2xl surface-inset p-10 text-center space-y-4">
          <Wrench className="w-8 h-8 text-ink-muted mx-auto" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-ink">No matching disassembly guide</h2>
            <p className="text-sm text-ink-secondary max-w-md mx-auto">
              Try searching for a model like{' '}
              <span className="font-mono text-accent-soft">Ninebot Max</span>,{' '}
              <span className="font-mono text-accent-soft">M365</span>, or a procedure like{' '}
              <span className="font-mono text-accent-soft">split-rim</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer"
          >
            Show All Guides
          </button>
        </div>
      ) : (
        /* Master-Detail Split Layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Directory (4 cols) */}
          <div
            ref={directoryRef}
            className="lg:col-span-4 rounded-2xl surface-inset overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-line bg-surface-card/70 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-ink-muted">
                SELECT SCOOTER PLATFORM
              </span>
              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                {filteredGuides.length} shown
              </span>
            </div>

            <ul
              role="listbox"
              aria-label="Scooter disassembly guides"
              className="divide-y divide-line max-h-[380px] lg:max-h-[760px] overflow-y-auto"
            >
              {filteredGuides.map((guide) => {
                const isSelected = guide.id === activeGuide.id;
                const diffMeta = DISASSEMBLY_DIFFICULTY_META[guide.difficulty];
                return (
                  <li key={guide.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectGuide(guide)}
                      className={`w-full px-4 py-3.5 text-left space-y-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                        isSelected
                          ? 'bg-surface-card text-ink shadow-xs'
                          : 'hover:bg-surface-card/60 text-ink-secondary'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                        <span
                          className={
                            isSelected ? 'text-accent-soft font-semibold' : 'text-ink-muted'
                          }
                        >
                          {guide.brand}
                        </span>
                        <span className="text-ink-muted tabular-nums shrink-0">
                          {guide.voltageClass} · ~{guide.estimatedMinutes}m
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-ink leading-snug">
                        {guide.modelFamily}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                        <span className="line-clamp-1">{guide.subsystems.length} sections</span>
                        <span className="font-mono uppercase tracking-wide shrink-0">
                          {diffMeta.label}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right Elevated Guide Inspector (8 cols) */}
          <div
            ref={inspectorRef}
            className="lg:col-span-8 rounded-2xl os-glass overflow-hidden scroll-mt-20"
          >
            {/* Guide Header */}
            <div className="p-5 sm:p-7 border-b border-line space-y-4">
              <div className="flex items-center justify-between gap-2 lg:hidden pb-2 border-b border-line">
                <button
                  type="button"
                  onClick={() =>
                    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="os-glass-control min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  Switch Scooter Model
                </button>
                <span className="font-mono text-[11px] text-ink-muted">{activeGuide.brand}</span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="text-accent-soft font-semibold">{activeGuide.brand}</span>
                    <span aria-hidden="true" className="text-ink-muted">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <Zap className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      {activeGuide.voltageClass}
                    </span>
                    <span aria-hidden="true" className="text-ink-muted">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />~{activeGuide.estimatedMinutes} min
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        DISASSEMBLY_DIFFICULTY_META[activeGuide.difficulty].badgeClass
                      }`}
                    >
                      {DISASSEMBLY_DIFFICULTY_META[activeGuide.difficulty].label}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-ink leading-snug">
                    {activeGuide.modelFamily}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyGuide(activeGuide)}
                  className="os-glass-control min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium text-ink inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  {copiedId === activeGuide.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      Copied Guide
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy Guide
                    </>
                  )}
                </button>
              </div>

              <p className="text-sm text-ink-secondary leading-relaxed">{activeGuide.summary}</p>

              <div className="text-xs text-ink-muted">
                <span className="font-mono text-[11px] mr-2">MODELS COVERED:</span>
                <span className="text-ink">{activeGuide.models.join(' · ')}</span>
              </div>

              {/* Mandatory Safety Callout */}
              <div
                className="rounded-xl bg-amber-500/[0.08] border border-amber-500/35 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm"
                data-testid="disassembly-safety-warning"
              >
                <ShieldAlert
                  className="w-4 h-4 text-amber-700 dark:text-amber-300 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <p className="text-ink-secondary leading-relaxed">
                  <span className="font-semibold text-amber-900 dark:text-amber-200">
                    Safety First:{' '}
                  </span>
                  {activeGuide.safetyWarning}
                </p>
              </div>
            </div>

            {/* Interactive Tool Checklist */}
            <div className="p-5 sm:p-7 border-b border-line surface-inset space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                  <h3 className="font-mono text-xs sm:text-sm font-semibold tracking-wide text-ink uppercase">
                    Tools Required
                  </h3>
                </div>
                <div className="flex items-center gap-3 text-xs font-mono text-ink-muted tabular-nums">
                  <span>
                    {checkedToolCount} / {activeGuide.tools.length} ready
                  </span>
                  {checkedToolCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClearGuideTools(activeGuide.id)}
                      className="text-accent-soft hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeGuide.tools.map((tool) => {
                  const isChecked = Boolean(activeGuideToolChecks[tool]);
                  return (
                    <li key={tool}>
                      <label
                        className={`flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs sm:text-sm border transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-accent/10 border-accent/40 text-ink line-through decoration-ink-muted/60'
                            : 'bg-surface-card border-line text-ink-secondary hover:border-line-strong hover:text-ink'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleTool(activeGuide.id, tool)}
                          className="mt-0.5 accent-accent shrink-0 cursor-pointer"
                        />
                        <span className="leading-snug">{tool}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Subsystem Section Selector & Steps */}
            <div className="p-5 sm:p-7 space-y-6 scroll-mt-24" data-testid="disassembly-steps-list">
              <div className="space-y-3">
                <h3 className="font-mono text-xs sm:text-sm font-semibold tracking-wide text-ink uppercase">
                  Step-by-Step Teardown Procedures
                </h3>
                <div
                  role="tablist"
                  aria-label="Teardown sub-assemblies"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeSubsystemId === 'all'}
                    onClick={() => setActiveSubsystemId('all')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      activeSubsystemId === 'all'
                        ? 'bg-accent text-white shadow-xs'
                        : 'bg-surface-card border border-line text-ink-secondary hover:text-ink'
                    }`}
                  >
                    All Sections ({activeGuide.subsystems.length})
                  </button>
                  {activeGuide.subsystems.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      role="tab"
                      aria-selected={activeSubsystemId === sub.id}
                      onClick={() => setActiveSubsystemId(sub.id)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        activeSubsystemId === sub.id
                          ? 'bg-accent text-white shadow-xs'
                          : 'bg-surface-card border border-line text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {sub.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                {visibleSubsystems.map((section) => (
                  <section
                    key={section.id}
                    aria-labelledby={`sub-${section.id}`}
                    className="rounded-xl surface-inset p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                      <div className="space-y-0.5">
                        <div className="font-mono text-[11px] text-accent-soft uppercase tracking-wide">
                          {DISASSEMBLY_COMPONENT_META[section.component].label}
                        </div>
                        <h4
                          id={`sub-${section.id}`}
                          className="text-base sm:text-lg font-semibold text-ink"
                        >
                          {section.title}
                        </h4>
                      </div>
                      <span className="font-mono text-xs text-ink-muted tabular-nums shrink-0">
                        Est. {section.durationLabel}
                      </span>
                    </div>

                    <ol className="space-y-3.5">
                      {section.steps.map((step, idx) => (
                        <li
                          key={`${section.id}-step-${idx}`}
                          className="flex items-start gap-3 rounded-xl bg-surface-card border border-line p-3.5 sm:p-4"
                        >
                          <span className="w-6 h-6 rounded-md bg-accent/15 text-accent-soft font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="text-sm font-semibold text-ink leading-snug">
                              {step.title}
                            </div>
                            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                              {step.detail}
                            </p>
                            {step.tip && (
                              <div className="pt-1 flex items-start gap-2 text-xs text-ink-secondary">
                                <Lightbulb
                                  className="w-3.5 h-3.5 text-accent-soft mt-0.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  <strong className="text-ink">Tip:</strong> {step.tip}
                                </span>
                              </div>
                            )}
                            {step.caution && (
                              <div className="pt-1 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                                <AlertTriangle
                                  className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 mt-0.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  <strong>Caution:</strong> {step.caution}
                                </span>
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            </div>

            {/* Reassembly Checklist & Common Pitfalls */}
            <div className="p-5 sm:p-7 border-t border-line grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-accent-soft" aria-hidden="true" />
                  <h3 className="font-mono text-xs font-semibold tracking-wide text-ink uppercase">
                    Reassembly &amp; Torque Checks
                  </h3>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-ink-secondary">
                  {activeGuide.reassemblyChecklist.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <Check
                        className="w-4 h-4 text-accent-soft mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <div className="inline-flex items-center gap-2">
                  <AlertTriangle
                    className="w-4 h-4 text-amber-700 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <h3 className="font-mono text-xs font-semibold tracking-wide text-ink uppercase">
                    Common Pitfalls to Avoid
                  </h3>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-ink-secondary">
                  {activeGuide.commonPitfalls.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-amber-600/80 dark:bg-amber-400/80 mt-2 shrink-0"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Sources & Bottom Repair CTA */}
            <div className="px-5 sm:px-7 py-5 border-t border-line surface-inset space-y-4">
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] font-semibold text-ink-muted uppercase tracking-wide">
                  Research Sources · Updated {activeGuide.updatedAtLabel}
                </div>
                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                  {activeGuide.sources.map((src) => (
                    <li key={src.label}>
                      <span className="text-ink-secondary font-medium">{src.label}</span>
                      <span> — {src.note}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-ink-secondary">
                  Prefer a mobile technician to open the deck, press a solid tire, or bleed hydraulic brakes?{' '}
                  {settings.businessName} handles it on-site across Seattle.
                </p>
                <a
                  href="/book"
                  onClick={(e) => handleNavLink(e, '/book')}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  Book Mobile Repair
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
