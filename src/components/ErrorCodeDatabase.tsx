import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  Clock,
  Copy,
  Cpu,
  Eye,
  FlaskConical,
  RotateCcw,
  Search,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { SiteSettings } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import { formatBlogDate, type BlogPostRecord } from '../utils/blogUtils';
import {
  ALL_ERROR_CODE_SEVERITIES,
  ALL_ERROR_CODE_SUBSYSTEMS,
  ERROR_CODE_SEVERITY_META,
  ERROR_CODE_SUBSYSTEM_META,
  filterErrorCodes,
  getErrorCodeBrandStats,
  getErrorCodeVerificationStatus,
  type ErrorCodeRecord,
  type ErrorCodeSeverity,
  type ErrorCodeSortKey,
  type ErrorCodeSubsystem,
  type ErrorCodeVerificationStatus,
} from '../utils/errorCodeDb';
import { formatViewCountLabel, formatVisitorCountLabel } from '../utils/pageViews';
import { BlogArticleBody } from './BlogArticleBody';

interface ErrorCodeDatabaseProps {
  codes: ErrorCodeRecord[];
  posts: BlogPostRecord[];
  settings: SiteSettings;
  initialQuery?: string;
  pageViewStats?: { views: number; uniqueVisitors: number } | null;
  onNavigate: (route: AppRoute) => void;
}

export function ErrorCodeDatabase({
  codes,
  posts,
  settings,
  initialQuery = '',
  pageViewStats = null,
  onNavigate,
}: ErrorCodeDatabaseProps) {
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedSubsystem, setSelectedSubsystem] = useState<ErrorCodeSubsystem | 'all'>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<ErrorCodeSeverity | 'all'>('all');
  const [selectedVerification, setSelectedVerification] = useState<
    ErrorCodeVerificationStatus | 'all'
  >('all');
  const [sortBy, setSortBy] = useState<ErrorCodeSortKey>('code');
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCodeId, setSelectedCodeId] = useState<string>('');
  const [copiedId, setCopiedId] = useState('');
  const directoryRef = useRef<HTMLDivElement | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setSearchQuery(initialQuery);
      setSelectedBrand('all');
      setSelectedSubsystem('all');
      setSelectedSeverity('all');
      setSelectedVerification('all');
    }
  }, [initialQuery]);

  const publishedCodes = useMemo(
    () => codes.filter((c) => c.status === 'published'),
    [codes],
  );

  const verifiedCount = useMemo(
    () => publishedCodes.filter((c) => getErrorCodeVerificationStatus(c) === 'verified').length,
    [publishedCodes],
  );

  const unverifiedCount = useMemo(
    () => publishedCodes.filter((c) => getErrorCodeVerificationStatus(c) === 'unverified').length,
    [publishedCodes],
  );

  const verificationScopedCodes = useMemo(
    () =>
      selectedVerification === 'all'
        ? publishedCodes
        : publishedCodes.filter(
            (c) => getErrorCodeVerificationStatus(c) === selectedVerification,
          ),
    [publishedCodes, selectedVerification],
  );

  const brandStats = useMemo(
    () => getErrorCodeBrandStats(verificationScopedCodes),
    [verificationScopedCodes],
  );

  const filteredCodes = useMemo(
    () =>
      filterErrorCodes(publishedCodes, {
        brand: selectedBrand,
        subsystem: selectedSubsystem,
        severity: selectedSeverity,
        verification: selectedVerification,
        status: 'published',
        query: searchQuery,
        sortBy,
      }),
    [
      publishedCodes,
      selectedBrand,
      selectedSubsystem,
      selectedSeverity,
      selectedVerification,
      searchQuery,
      sortBy,
    ],
  );

  // Keep selected code synchronized with current filtered list
  const activeCode = useMemo(() => {
    if (filteredCodes.length === 0) return null;
    const match = filteredCodes.find((c) => c.id === selectedCodeId);
    return match ?? filteredCodes[0];
  }, [filteredCodes, selectedCodeId]);

  const relatedPost = useMemo(() => {
    if (!activeCode) return null;
    if (activeCode.relatedBlogSlug) {
      const direct = posts.find(
        (p) =>
          p.status === 'published' &&
          (p.slug === activeCode.relatedBlogSlug || p.id === activeCode.relatedBlogSlug),
      );
      if (direct) return direct;
    }
    const cleanCode = activeCode.code.trim().toLowerCase();
    return (
      posts.find(
        (p) =>
          p.status === 'published' &&
          p.errorCodes.some((ec) => ec.trim().toLowerCase() === cleanCode),
      ) ?? null
    );
  }, [activeCode, posts]);

  const hasActiveFilters =
    selectedBrand !== 'all' ||
    selectedSubsystem !== 'all' ||
    selectedSeverity !== 'all' ||
    selectedVerification !== 'all' ||
    searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setSelectedBrand('all');
    setSelectedSubsystem('all');
    setSelectedSeverity('all');
    setSelectedVerification('all');
    setSearchQuery('');
    setSortBy('code');
  };

  const handleSelectRow = (entry: ErrorCodeRecord) => {
    setSelectedCodeId(entry.id);
    if (window.innerWidth < 1024 && inspectorRef.current) {
      inspectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleCopySummary = async (entry: ErrorCodeRecord) => {
    const severityLabel = ERROR_CODE_SEVERITY_META[entry.severity].label;
    const text = [
      `${entry.brand} ${entry.code} — ${entry.title}`,
      `Severity: ${severityLabel}`,
      entry.models.length > 0 ? `Models: ${entry.models.join(', ')}` : '',
      entry.beepPattern ? `Beep / Display: ${entry.beepPattern}` : '',
      `Summary: ${entry.summary}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(entry.id);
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
    <div className="space-y-5 sm:space-y-6" data-testid="error-code-database">
      {/* Verification Source Switcher: All vs Official Verified vs Unverified / Community-Reported */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter by code verification source"
          className="inline-flex flex-wrap sm:flex-nowrap items-center gap-1.5 p-1 rounded-xl bg-canvas-elevated border border-[#E2EEFF]/12"
        >
          <button
            type="button"
            aria-pressed={selectedVerification === 'all'}
            onClick={() => {
              setSelectedVerification('all');
              setSelectedBrand('all');
            }}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
              selectedVerification === 'all'
                ? 'bg-accent text-white'
                : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            All Codes ({publishedCodes.length})
          </button>
          <button
            type="button"
            aria-pressed={selectedVerification === 'verified'}
            onClick={() => {
              setSelectedVerification('verified');
              setSelectedBrand('all');
            }}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
              selectedVerification === 'verified'
                ? 'bg-accent text-white'
                : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Official Manual ({verifiedCount})
          </button>
          <button
            type="button"
            aria-pressed={selectedVerification === 'unverified'}
            onClick={() => {
              setSelectedVerification('unverified');
              setSelectedBrand('all');
            }}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
              selectedVerification === 'unverified'
                ? 'bg-amber-500 text-[#090B10]'
                : 'text-amber-300/90 hover:text-amber-200 hover:bg-amber-500/10'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            Unverified / Community ({unverifiedCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#94A3B8] tabular-nums">
          <span>
            {brandStats.length} brands · {verifiedCount} verified · {unverifiedCount} community-reported
          </span>
          {pageViewStats && pageViewStats.views > 0 && (
            <span
              data-testid="error-codes-view-count"
              className="inline-flex items-center gap-1.5 text-[#CBD5E1]"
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
        </div>
      </div>

      {/* Unverified Section Explanatory Banner */}
      {selectedVerification === 'unverified' && (
        <div className="rounded-2xl bg-amber-500/[0.08] border border-amber-400/25 px-4 sm:px-5 py-3.5 flex items-start gap-3">
          <FlaskConical className="w-4 h-4 text-amber-300 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1 text-xs sm:text-sm text-[#E2E8F0]">
            <div className="font-semibold text-amber-200">
              Unverified &amp; Community-Reported Codes (Not in Factory Manuals)
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">
              These codes do not appear in official manufacturer manuals, but riders and repair
              benches regularly encounter them on displays due to firmware updates, aftermarket
              parts, or undocumented controller protection modes. Use these steps as a starting point
              and verify hardware safely before replacing parts.
            </p>
          </div>
        </div>
      )}

      {/* Search + Filters Bar */}
      <div className="rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="lg:col-span-5 relative">
            <label htmlFor="error-code-search" className="sr-only">
              Search by error code number, brand, scooter model, or symptom
            </label>
            <Search
              className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="error-code-search"
              type="text"
              role="searchbox"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search code (E14, 07, 21), brand, model, or symptom..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl bg-[#070B12] border border-[#E2EEFF]/14 text-sm text-[#EEF4FF] placeholder:text-[#64748B] focus:outline-none focus:border-accent transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear error code search"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Subsystem, Severity, Sort Dropdowns */}
          <div className="lg:col-span-7 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            <label className="sr-only" htmlFor="error-code-subsystem-filter">
              Filter by scooter subsystem
            </label>
            <select
              id="error-code-subsystem-filter"
              value={selectedSubsystem}
              onChange={(e) => setSelectedSubsystem(e.target.value as ErrorCodeSubsystem | 'all')}
              className="flex-1 min-w-[140px] min-h-[44px] px-3 rounded-xl bg-[#070B12] border border-[#E2EEFF]/14 text-xs sm:text-sm text-[#E2E8F0] focus:outline-none focus:border-accent cursor-pointer"
            >
              <option value="all">All Subsystems</option>
              {ALL_ERROR_CODE_SUBSYSTEMS.map((sub) => (
                <option key={sub} value={sub}>
                  {ERROR_CODE_SUBSYSTEM_META[sub].label}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="error-code-severity-filter">
              Filter by severity
            </label>
            <select
              id="error-code-severity-filter"
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value as ErrorCodeSeverity | 'all')}
              className="flex-1 min-w-[130px] min-h-[44px] px-3 rounded-xl bg-[#070B12] border border-[#E2EEFF]/14 text-xs sm:text-sm text-[#E2E8F0] focus:outline-none focus:border-accent cursor-pointer"
            >
              <option value="all">All Severities</option>
              {ALL_ERROR_CODE_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {ERROR_CODE_SEVERITY_META[sev].label}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="error-code-sort">
              Sort error codes
            </label>
            <select
              id="error-code-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ErrorCodeSortKey)}
              className="flex-1 min-w-[130px] min-h-[44px] px-3 rounded-xl bg-[#070B12] border border-[#E2EEFF]/14 text-xs sm:text-sm text-[#E2E8F0] focus:outline-none focus:border-accent cursor-pointer"
            >
              <option value="code">Sort: Code #</option>
              <option value="brand">Sort: Brand A–Z</option>
              <option value="severity">Sort: Severity</option>
              <option value="updated">Sort: Updated</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#E2EEFF]/14 hover:bg-white/[0.06] text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Brand Quick-Jump Tabs (horizontally scrollable on phones, wrapped on desktop) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[#E2EEFF]/10">
          <div
            role="group"
            aria-label="Filter error codes by scooter brand"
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
              All Brands ({verificationScopedCodes.length})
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
                {stat.brand} ({stat.count})
              </button>
            ))}
          </div>

          <div className="font-mono text-xs text-[#94A3B8] tabular-nums whitespace-nowrap shrink-0">
            Showing {filteredCodes.length} of {verificationScopedCodes.length}{' '}
            {verificationScopedCodes.length === 1 ? 'code' : 'codes'}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredCodes.length === 0 || !activeCode ? (
        <div className="rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 p-10 text-center space-y-4">
          <Cpu className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-[#F8FAFC]">No matching error codes</h2>
            <p className="text-sm text-[#94A3B8] max-w-md mx-auto">
              No fault codes matched{' '}
              {searchQuery.trim() ? `"${searchQuery.trim()}"` : 'the active filters'}. Try searching
              just the digits (like <span className="font-mono text-accent-soft">14</span> or{' '}
              <span className="font-mono text-accent-soft">07</span>) or clear filters.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Reset All Filters
            </button>
            <a
              href="/book"
              onClick={(e) => handleNavLink(e, '/book')}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#E2EEFF]/14 hover:bg-white/[0.06] text-xs font-semibold text-[#EEF4FF] inline-flex items-center gap-1.5"
            >
              Book On-Site Diagnosis
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : (
        /* Master-Detail Split View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Directory List (5 cols) */}
          <div
            ref={directoryRef}
            className="lg:col-span-5 rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#E2EEFF]/10 bg-white/[0.02] flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#94A3B8]">
                CODE DIRECTORY
              </span>
              <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                Tap any code to inspect
              </span>
            </div>

            <ul
              role="listbox"
              aria-label="Scooter error codes"
              className="divide-y divide-[#E2EEFF]/8 max-h-[420px] lg:max-h-[680px] overflow-y-auto"
            >
              {filteredCodes.map((entry) => {
                const isSelected = entry.id === activeCode.id;
                const sevMeta = ERROR_CODE_SEVERITY_META[entry.severity];
                const subMeta = ERROR_CODE_SUBSYSTEM_META[entry.subsystem];
                const isUnverified = getErrorCodeVerificationStatus(entry) === 'unverified';
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelectRow(entry)}
                      className={`w-full px-4 py-3.5 text-left flex items-start gap-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                        isSelected
                          ? 'bg-accent/[0.13] text-white'
                          : 'hover:bg-white/[0.03] text-[#CBD5E1]'
                      }`}
                    >
                      <div className="w-16 shrink-0 pt-0.5">
                        <span
                          className={`font-mono text-base font-bold tabular-nums tracking-tight ${
                            isSelected ? 'text-accent-soft' : 'text-[#F8FAFC]'
                          }`}
                        >
                          {entry.code}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-semibold text-[#F8FAFC] leading-snug line-clamp-1">
                            {entry.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#94A3B8]">
                          <span className="text-[#CBD5E1]">{entry.brand}</span>
                          <span aria-hidden="true">·</span>
                          <span>{subMeta.shortLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`inline-flex items-center gap-1.5 ${sevMeta.textClass}`}>
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${sevMeta.dotClass}`}
                              aria-hidden="true"
                            />
                            {sevMeta.shortLabel}
                          </span>
                          {isUnverified && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300 font-semibold">Unverified</span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Right Diagnostic Inspector Panel (7 cols) */}
          <div
            ref={inspectorRef}
            className="lg:col-span-7 lg:sticky lg:top-24 rounded-2xl bg-canvas-elevated border border-[#E2EEFF]/12 overflow-hidden scroll-mt-20"
          >
            {(() => {
              const sevMeta = ERROR_CODE_SEVERITY_META[activeCode.severity];
              const subMeta = ERROR_CODE_SUBSYSTEM_META[activeCode.subsystem];
              const isUnverified = getErrorCodeVerificationStatus(activeCode) === 'unverified';
              return (
                <>
                  {/* Inspector Header */}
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
                        Back to Code List
                      </button>
                      <span className="font-mono text-[11px] text-[#94A3B8]">
                        {activeCode.brand}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#94A3B8]">
                          <span className="text-accent-soft font-semibold">{activeCode.brand}</span>
                          <span aria-hidden="true">·</span>
                          <span>{subMeta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${sevMeta.textClass}`}>
                            <span
                              className={`w-2 h-2 rounded-full ${sevMeta.dotClass}`}
                              aria-hidden="true"
                            />
                            {sevMeta.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          {isUnverified ? (
                            <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                              <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
                              Unverified / Community-Reported
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                              Official Manual Verified
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-baseline gap-3">
                          <span className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-accent-soft tabular-nums">
                            {activeCode.code}
                          </span>
                          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F8FAFC] leading-snug text-balance">
                            {activeCode.title}
                          </h2>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopySummary(activeCode)}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2EEFF]/14 hover:bg-white/[0.06] text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                      >
                        {copiedId === activeCode.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            Copy Code
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-sm sm:text-[15px] text-[#CBD5E1] leading-relaxed">
                      {activeCode.summary}
                    </p>

                    {/* Rider Safety Strip (explicit text guidance paired with semantic color) */}
                    <div
                      className={`rounded-xl border px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm ${sevMeta.surfaceClass} ${sevMeta.borderClass}`}
                    >
                      <AlertTriangle
                        className={`w-4 h-4 mt-0.5 shrink-0 ${sevMeta.textClass}`}
                        aria-hidden="true"
                      />
                      <div className="text-[#E2E8F0]">
                        <span className={`font-semibold ${sevMeta.textClass}`}>
                          {sevMeta.label}:
                        </span>{' '}
                        {sevMeta.riderGuidance}
                      </div>
                    </div>

                    {/* Structured Key Specs Row (Unboxed clean metadata grid) */}
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E2EEFF]/10 text-xs">
                      <div className="space-y-1">
                        <dt className="font-mono text-[11px] text-[#94A3B8]">
                          Applicable Models
                        </dt>
                        <dd className="text-[#EEF4FF] leading-relaxed">
                          {activeCode.models.length > 0
                            ? activeCode.models.join(' · ')
                            : 'General brand lineup'}
                        </dd>
                      </div>

                      <div className="space-y-1">
                        <dt className="font-mono text-[11px] text-[#94A3B8] inline-flex items-center gap-1.5">
                          <Volume2 className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                          Beep / Display Signal
                        </dt>
                        <dd className="font-mono text-[#EEF4FF] tabular-nums">
                          {activeCode.beepPattern || 'Dashboard code display'}
                        </dd>
                      </div>

                      <div className="space-y-1">
                        <dt className="font-mono text-[11px] text-[#94A3B8] inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                          Typical Repair Window
                        </dt>
                        <dd className="text-[#EEF4FF] tabular-nums">
                          {activeCode.estimatedRepair || '30–60 min · Mobile diagnosis'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* Symptoms & Causes */}
                  {(activeCode.symptoms || activeCode.causes) && (
                    <div className="px-5 sm:px-7 py-5 border-b border-[#E2EEFF]/10 bg-white/[0.015] grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                      {activeCode.symptoms && (
                        <div className="space-y-1.5">
                          <h3 className="font-mono text-[11px] font-semibold text-accent-soft">
                            WHAT YOU&apos;LL NOTICE
                          </h3>
                          <p className="text-[#CBD5E1] leading-relaxed">{activeCode.symptoms}</p>
                        </div>
                      )}
                      {activeCode.causes && (
                        <div className="space-y-1.5">
                          <h3 className="font-mono text-[11px] font-semibold text-accent-soft">
                            MOST COMMON CAUSES
                          </h3>
                          <p className="text-[#CBD5E1] leading-relaxed">{activeCode.causes}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Rich Formatted Diagnostic & Fix Guide */}
                  <div className="p-5 sm:p-7 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#94A3B8]">
                        DIAGNOSTIC &amp; REPAIR GUIDE
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        Updated {formatBlogDate(activeCode.updatedAtLabel)}
                      </span>
                    </div>

                    <BlogArticleBody content={activeCode.fixGuide} onNavigate={onNavigate} />
                  </div>

                  {/* Action Footer */}
                  <div className="px-5 sm:px-7 py-4 border-t border-[#E2EEFF]/10 bg-[#070B12]/60 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#94A3B8]">
                      Still seeing <span className="font-mono text-[#EEF4FF]">{activeCode.code}</span>?{' '}
                      {settings.businessName} can diagnose on-site across Seattle.
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      {relatedPost && (
                        <a
                          href={`/blog/${relatedPost.slug}`}
                          onClick={(e) => handleNavLink(e, `/blog/${relatedPost.slug}`)}
                          className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2EEFF]/14 hover:bg-white/[0.06] text-xs font-semibold text-[#EEF4FF] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                          Full Article
                        </a>
                      )}
                      <a
                        href="/book"
                        onClick={(e) => handleNavLink(e, '/book')}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        Book Mobile Diagnosis
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
