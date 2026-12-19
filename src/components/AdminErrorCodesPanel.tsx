import { useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Check,
  Columns2,
  CopyPlus,
  Cpu,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import {
  deleteErrorCodeEntry,
  saveErrorCodeEntriesBulk,
  saveErrorCodeEntry,
  seedStarterErrorCodesToFirestore,
} from '../services/firestoreService';
import type { AppRoute } from '../types/routes';
import { uploadAdminImageFile } from '../utils/adminImageUpload';
import { insertBlockSnippet, wrapSelectionWithMarkers } from '../utils/blogEditorHelpers';
import {
  getTodayDateKey,
  parseCommaList,
  type BlogPostRecord,
} from '../utils/blogUtils';
import {
  ALL_ERROR_CODE_SEVERITIES,
  ALL_ERROR_CODE_SUBSYSTEMS,
  ERROR_CODE_BRANDS,
  ERROR_CODE_FIELD_LIMITS,
  ERROR_CODE_GUIDE_SNIPPETS,
  ERROR_CODE_SEVERITY_META,
  ERROR_CODE_SUBSYSTEM_META,
  STARTER_ERROR_CODES,
  buildErrorCodeId,
  buildFormattedFixGuideFromFields,
  filterErrorCodes,
  getErrorCodeBrandStats,
  getErrorCodeVerificationStatus,
  inferErrorCodeSeverity,
  inferErrorCodeSubsystem,
  parseBulkErrorCodesInput,
  validateErrorCodeDraft,
  type ErrorCodeDraftInput,
  type ErrorCodeRecord,
  type ErrorCodeSeverity,
  type ErrorCodeStatus,
  type ErrorCodeSubsystem,
  type ErrorCodeVerificationStatus,
} from '../utils/errorCodeDb';
import { BlogArticleBody } from './BlogArticleBody';
import { BlogEditorToolbar } from './BlogEditorToolbar';

interface AdminErrorCodesPanelProps {
  codes: ErrorCodeRecord[];
  posts: BlogPostRecord[];
  onFeedback: (message: string) => void;
  onError: (message: string) => void;
  onNavigate: (route: AppRoute) => void;
}

type StudioMode = 'none' | 'single' | 'grid' | 'paste';

interface SingleEditorState {
  isNew: boolean;
  id: string;
  code: string;
  brand: string;
  title: string;
  subsystem: ErrorCodeSubsystem;
  severity: ErrorCodeSeverity;
  modelsRaw: string;
  beepPattern: string;
  summary: string;
  symptoms: string;
  causes: string;
  fixGuide: string;
  estimatedRepair: string;
  relatedBlogSlug: string;
  status: ErrorCodeStatus;
  verificationStatus: ErrorCodeVerificationStatus;
  updatedAtLabel: string;
}

interface QuickGridRow {
  rowId: string;
  code: string;
  title: string;
  subsystem: ErrorCodeSubsystem;
  severity: ErrorCodeSeverity;
  beepPattern: string;
  cause: string;
  fix: string;
}

function createBlankSingleEditor(keepBrand = 'Segway / Ninebot', keepModelsRaw = ''): SingleEditorState {
  return {
    isNew: true,
    id: '',
    code: '',
    brand: keepBrand,
    title: '',
    subsystem: 'throttle',
    severity: 'high',
    modelsRaw: keepModelsRaw,
    beepPattern: '',
    summary: '',
    symptoms: '',
    causes: '',
    fixGuide: [
      '### Quick Bench Checklist',
      '- [ ] Power off scooter and inspect sensor connectors for moisture or loose pins',
      '- [ ] Reseat plug firmly and power cycle',
      '- [ ] Verify signal voltage with multimeter before road-testing',
    ].join('\n'),
    estimatedRepair: '30–45 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    verificationStatus: 'verified',
    updatedAtLabel: getTodayDateKey(),
  };
}

function createEditorFromRecord(entry: ErrorCodeRecord): SingleEditorState {
  return {
    isNew: false,
    id: entry.id,
    code: entry.code,
    brand: entry.brand,
    title: entry.title,
    subsystem: entry.subsystem,
    severity: entry.severity,
    modelsRaw: entry.models.join(', '),
    beepPattern: entry.beepPattern,
    summary: entry.summary,
    symptoms: entry.symptoms,
    causes: entry.causes,
    fixGuide: entry.fixGuide,
    estimatedRepair: entry.estimatedRepair,
    relatedBlogSlug: entry.relatedBlogSlug,
    status: entry.status,
    verificationStatus: getErrorCodeVerificationStatus(entry),
    updatedAtLabel: entry.updatedAtLabel,
  };
}

function createEmptyGridRow(index: number): QuickGridRow {
  return {
    rowId: `grid-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    code: '',
    title: '',
    subsystem: 'other',
    severity: 'high',
    beepPattern: '',
    cause: '',
    fix: '',
  };
}

const SAMPLE_PASTE_TABLE = [
  '| Code | Title | Cause | Fix | Beep Pattern |',
  '| :--- | :--- | :--- | :--- | :--- |',
  '| E01 | Brake Sensor Triggered | Bent lever or shifted magnet | Realign magnetic reed switch; check lever return | 1 short beep |',
  '| E02 | Throttle Hall Fault | Grip rubbing thumb paddle | Slide grip outward; reseat 3-pin throttle plug | 2 short beeps |',
  '| E07 | Motor Hall Sensor Error | Loose 9-pin motor plug | Reseat waterproof motor connector; test Hall voltages | Motor icon |',
].join('\n');

export function AdminErrorCodesPanel({
  codes,
  posts,
  onFeedback,
  onError,
  onNavigate,
}: AdminErrorCodesPanelProps) {
  const [studioMode, setStudioMode] = useState<StudioMode>('none');
  const [singleEditor, setSingleEditor] = useState<SingleEditorState>(() =>
    createBlankSingleEditor(),
  );
  const [guideView, setGuideView] = useState<'write' | 'split' | 'preview'>('split');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // List filters
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<ErrorCodeStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Spreadsheet Grid state
  const [gridBrand, setGridBrand] = useState('Segway / Ninebot');
  const [gridModelsRaw, setGridModelsRaw] = useState('');
  const [gridStatus, setGridStatus] = useState<ErrorCodeStatus>('published');
  const [gridRows, setGridRows] = useState<QuickGridRow[]>(() => [
    createEmptyGridRow(1),
    createEmptyGridRow(2),
    createEmptyGridRow(3),
  ]);

  // Smart Paste state
  const [pasteBrand, setPasteBrand] = useState('NIU');
  const [pasteModelsRaw, setPasteModelsRaw] = useState('KQi3 Pro, KQi2 Pro');
  const [pasteStatus, setPasteStatus] = useState<ErrorCodeStatus>('published');
  const [pasteRaw, setPasteRaw] = useState('');
  const [pasteOverrides, setPasteOverrides] = useState<
    Record<number, { subsystem?: ErrorCodeSubsystem; severity?: ErrorCodeSeverity }>
  >({});

  const guideTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const publishedCount = useMemo(
    () => codes.filter((c) => c.status === 'published').length,
    [codes],
  );
  const draftCount = codes.length - publishedCount;
  const brandStats = useMemo(() => getErrorCodeBrandStats(codes), [codes]);
  const missingStarterCount = useMemo(() => {
    const existingIds = new Set(codes.map((c) => c.id));
    return STARTER_ERROR_CODES.filter((entry) => !existingIds.has(entry.id)).length;
  }, [codes]);

  const filteredCodes = useMemo(
    () =>
      filterErrorCodes(codes, {
        brand: brandFilter,
        status: statusFilter,
        query: searchQuery,
        sortBy: 'brand',
      }),
    [codes, brandFilter, statusFilter, searchQuery],
  );

  const parsedPaste = useMemo(
    () =>
      parseBulkErrorCodesInput(pasteRaw, {
        brand: pasteBrand,
        models: parseCommaList(pasteModelsRaw, ERROR_CODE_FIELD_LIMITS.maxModels, ERROR_CODE_FIELD_LIMITS.modelItemMax),
        status: pasteStatus,
      }),
    [pasteRaw, pasteBrand, pasteModelsRaw, pasteStatus],
  );

  const effectivePasteRows = useMemo(
    () =>
      parsedPaste.rows.map((row, idx) => {
        const override = pasteOverrides[idx];
        if (!override) return row;
        const updatedDraft: ErrorCodeDraftInput = {
          ...row.draft,
          subsystem: override.subsystem ?? row.draft.subsystem,
          severity: override.severity ?? row.draft.severity,
        };
        const validation = validateErrorCodeDraft(updatedDraft);
        return {
          ...row,
          draft: validation.normalized ?? updatedDraft,
          valid: validation.valid,
          errors: Object.values(validation.errors),
        };
      }),
    [parsedPaste.rows, pasteOverrides],
  );

  const validPasteCount = useMemo(
    () => effectivePasteRows.filter((r) => r.valid).length,
    [effectivePasteRows],
  );

  const openSingleNew = (keepBrand?: string, keepModels?: string) => {
    setFieldErrors({});
    setSingleEditor(
      createBlankSingleEditor(keepBrand ?? 'Segway / Ninebot', keepModels ?? ''),
    );
    setStudioMode('single');
  };

  const openSingleEdit = (entry: ErrorCodeRecord) => {
    setFieldErrors({});
    setSingleEditor(createEditorFromRecord(entry));
    setStudioMode('single');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadInlinePhoto = async (file: File): Promise<string | null> => {
    onError('');
    try {
      const uploaded = await uploadAdminImageFile(file);
      return uploaded.url;
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not upload photo.');
      return null;
    }
  };

  const handleWrapInline = (prefix: string, suffix: string, placeholder: string) => {
    const textarea = guideTextareaRef.current;
    const start = textarea?.selectionStart ?? singleEditor.fixGuide.length;
    const end = textarea?.selectionEnd ?? singleEditor.fixGuide.length;
    const result = wrapSelectionWithMarkers(
      singleEditor.fixGuide,
      start,
      end,
      prefix,
      suffix,
      placeholder,
    );
    setSingleEditor((prev) => ({ ...prev, fixGuide: result.nextValue }));
    window.requestAnimationFrame(() => {
      if (!guideTextareaRef.current) return;
      guideTextareaRef.current.focus();
      guideTextareaRef.current.setSelectionRange(result.selectionStart, result.selectionEnd);
    });
  };

  const handleInsertBlock = (snippet: string) => {
    const textarea = guideTextareaRef.current;
    const start = textarea?.selectionStart ?? singleEditor.fixGuide.length;
    const end = textarea?.selectionEnd ?? singleEditor.fixGuide.length;
    const result = insertBlockSnippet(singleEditor.fixGuide, start, end, snippet);
    setSingleEditor((prev) => ({ ...prev, fixGuide: result.nextValue }));
    window.requestAnimationFrame(() => {
      if (!guideTextareaRef.current) return;
      guideTextareaRef.current.focus();
      guideTextareaRef.current.setSelectionRange(result.selectionStart, result.selectionEnd);
    });
  };

  const handleGuideKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      handleWrapInline('**', '**', 'bold text');
    } else if (key === 'i') {
      event.preventDefault();
      handleWrapInline('*', '*', 'italic text');
    } else if (key === 'u') {
      event.preventDefault();
      handleWrapInline('++', '++', 'underlined text');
    }
  };

  const handleSaveSingle = async (
    event: FormEvent,
    options?: { overrideStatus?: ErrorCodeStatus; addAnother?: boolean },
  ) => {
    event.preventDefault();
    setFieldErrors({});
    onError('');

    const draft: ErrorCodeDraftInput = {
      id: singleEditor.isNew ? undefined : singleEditor.id,
      code: singleEditor.code,
      brand: singleEditor.brand,
      title: singleEditor.title,
      subsystem: singleEditor.subsystem,
      severity: singleEditor.severity,
      models: parseCommaList(
        singleEditor.modelsRaw,
        ERROR_CODE_FIELD_LIMITS.maxModels,
        ERROR_CODE_FIELD_LIMITS.modelItemMax,
      ),
      beepPattern: singleEditor.beepPattern,
      summary: singleEditor.summary,
      symptoms: singleEditor.symptoms,
      causes: singleEditor.causes,
      fixGuide: singleEditor.fixGuide,
      estimatedRepair: singleEditor.estimatedRepair,
      relatedBlogSlug: singleEditor.relatedBlogSlug,
      status: options?.overrideStatus ?? singleEditor.status,
      verificationStatus: singleEditor.verificationStatus,
      updatedAtLabel: getTodayDateKey(),
    };

    const validation = validateErrorCodeDraft(draft);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      onError(Object.values(validation.errors)[0] || 'Please fix the highlighted fields.');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveErrorCodeEntry(draft);
      onFeedback(
        saved.status === 'published'
          ? `Saved ${saved.brand} ${saved.code} live to the Error Code Database.`
          : `Saved ${saved.brand} ${saved.code} as a private draft.`,
      );
      if (options?.addAnother) {
        openSingleNew(singleEditor.brand, singleEditor.modelsRaw);
      } else {
        setStudioMode('none');
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not save error code.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGridRows = async () => {
    onError('');
    const nonEmpty = gridRows.filter((r) => r.code.trim() || r.title.trim());
    if (nonEmpty.length === 0) {
      onError('Enter at least one error code row before saving.');
      return;
    }
    const cleanBrand = gridBrand.trim();
    if (cleanBrand.length < 2) {
      onError('Enter a scooter brand at the top of the quick grid.');
      return;
    }

    const models = parseCommaList(
      gridModelsRaw,
      ERROR_CODE_FIELD_LIMITS.maxModels,
      ERROR_CODE_FIELD_LIMITS.modelItemMax,
    );

    const drafts: ErrorCodeDraftInput[] = [];
    for (let i = 0; i < nonEmpty.length; i += 1) {
      const row = nonEmpty[i];
      const combined = `${row.title} ${row.cause} ${row.fix}`;
      const subsystem =
        row.subsystem !== 'other' ? row.subsystem : inferErrorCodeSubsystem(combined);
      const summary = (
        row.cause.trim()
          ? `${row.title.trim()}. ${row.cause.trim()}`
          : row.fix.trim()
            ? `${row.title.trim()}. ${row.fix.trim()}`
            : `${cleanBrand} fault code ${row.code.trim()}: ${row.title.trim()}.`
      ).slice(0, ERROR_CODE_FIELD_LIMITS.summaryMax);

      const draft: ErrorCodeDraftInput = {
        id: buildErrorCodeId(cleanBrand, row.code),
        code: row.code,
        brand: cleanBrand,
        title: row.title,
        subsystem,
        severity: row.severity,
        models,
        beepPattern: row.beepPattern,
        summary,
        symptoms: '',
        causes: row.cause,
        fixGuide: buildFormattedFixGuideFromFields({
          code: row.code.trim() || 'CODE',
          title: row.title.trim() || 'Fault Code',
          cause: row.cause,
          fix: row.fix,
          severity: row.severity,
        }),
        estimatedRepair: '30–60 min · On-site',
        relatedBlogSlug: '',
        status: gridStatus,
        updatedAtLabel: getTodayDateKey(),
      };

      const check = validateErrorCodeDraft(draft);
      if (!check.valid) {
        onError(
          `Row ${i + 1} (${row.code || 'missing code'}): ${Object.values(check.errors)[0]}`,
        );
        return;
      }
      drafts.push(draft);
    }

    setSaving(true);
    try {
      const result = await saveErrorCodeEntriesBulk(drafts);
      onFeedback(
        `Saved ${result.saved} ${cleanBrand} error code${result.saved === 1 ? '' : 's'} into the database${result.failed > 0 ? ` (${result.failed} skipped)` : ''}.`,
      );
      setGridRows([createEmptyGridRow(1), createEmptyGridRow(2), createEmptyGridRow(3)]);
      setStudioMode('none');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Bulk grid save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportParsedPaste = async () => {
    onError('');
    const validDrafts = effectivePasteRows.filter((r) => r.valid).map((r) => r.draft);
    if (validDrafts.length === 0) {
      onError('No valid error code rows found in the pasted text.');
      return;
    }

    setSaving(true);
    try {
      const result = await saveErrorCodeEntriesBulk(validDrafts);
      onFeedback(
        `Imported ${result.saved} formatted error code${result.saved === 1 ? '' : 's'} into Firestore${result.failed > 0 ? ` (${result.failed} failed)` : ''}.`,
      );
      setPasteRaw('');
      setPasteOverrides({});
      setStudioMode('none');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not import pasted codes.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (entry: ErrorCodeRecord) => {
    setTogglingId(entry.id);
    onError('');
    try {
      const nextStatus: ErrorCodeStatus = entry.status === 'published' ? 'draft' : 'published';
      await saveErrorCodeEntry({
        ...entry,
        status: nextStatus,
      });
      onFeedback(
        nextStatus === 'published'
          ? `Published ${entry.brand} ${entry.code}.`
          : `Moved ${entry.brand} ${entry.code} to Drafts.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteEntry = async (entry: ErrorCodeRecord) => {
    setDeletingId(entry.id);
    onError('');
    try {
      await deleteErrorCodeEntry(entry.id);
      setConfirmDeleteId(null);
      if (studioMode === 'single' && singleEditor.id === entry.id) {
        setStudioMode('none');
      }
      onFeedback(`Deleted ${entry.brand} ${entry.code}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not delete error code.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    onError('');
    try {
      const created = await seedStarterErrorCodesToFirestore();
      onFeedback(
        created > 0
          ? `Imported ${created} starter scooter error codes into Firestore. You can now edit or expand every entry.`
          : 'All starter error codes are already in Firestore.',
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not import starter error codes.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <datalist id="error-code-brand-presets">
        {ERROR_CODE_BRANDS.map((brand) => (
          <option key={brand} value={brand} />
        ))}
      </datalist>

      {/* Action Header */}
      <div className="rounded-[18px] cockpit-panel p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-ink-muted tabular-nums">
            ERROR CODE DATABASE · {publishedCount} PUBLISHED · {draftCount} DRAFTS
          </p>
          <h2 className="text-xl font-semibold text-ink">
            Scooter Error Code Library &amp; Fast Entry Studio
          </h2>
          <p className="text-xs text-ink-muted max-w-2xl">
            Add codes one at a time with full rich formatting (tables, checklists, keycaps, wiring
            pinouts), enter a brand chart in the Quick Spreadsheet Grid, or paste tables straight
            from Excel, Google Sheets, or service manuals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {missingStarterCount > 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {codes.length === 0
                ? `Import ${STARTER_ERROR_CODES.length} Starter Codes`
                : `Sync ${missingStarterCount} New Catalog Codes`}
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/blog/error-codes')}
            className="min-h-[40px] px-3.5 py-2 rounded-[10px] os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            View Public DB
          </button>

          <button
            type="button"
            onClick={() => setStudioMode(studioMode === 'grid' ? 'none' : 'grid')}
            className={`min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              studioMode === 'grid'
                ? 'os-glass-control-active text-ink'
                : 'os-glass-control'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            Quick Grid Entry
          </button>

          <button
            type="button"
            onClick={() => setStudioMode(studioMode === 'paste' ? 'none' : 'paste')}
            className={`min-h-[40px] px-3.5 py-2 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              studioMode === 'paste'
                ? 'os-glass-control-active text-ink'
                : 'os-glass-control'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            Paste Table / CSV
          </button>

          <button
            type="button"
            onClick={() => openSingleNew()}
            className="min-h-[40px] px-4 py-2 rounded-[10px] os-cta-glow text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Error Code
          </button>
        </div>
      </div>

      {/* MODE A: Single Rich Error Code Studio */}
      {studioMode === 'single' && (
        <form
          onSubmit={(e) => handleSaveSingle(e)}
          className="rounded-[18px] cockpit-panel p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
            <div>
              <p className="font-mono text-[11px] text-accent-soft">
                {singleEditor.isNew ? 'NEW ERROR CODE ENTRY' : `EDITING · ${singleEditor.id}`}
              </p>
              <h3 className="text-lg font-semibold text-ink">
                {singleEditor.code && singleEditor.title
                  ? `${singleEditor.brand} ${singleEditor.code} — ${singleEditor.title}`
                  : 'Structured Error Code Editor'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setStudioMode('none')}
              className="min-h-[36px] px-3 py-1.5 rounded-lg os-glass-control text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Close
            </button>
          </div>

          {/* Core Identity Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Scooter Brand *</label>
              <input
                type="text"
                list="error-code-brand-presets"
                value={singleEditor.brand}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, brand: e.target.value }))
                }
                maxLength={ERROR_CODE_FIELD_LIMITS.brandMax}
                placeholder="e.g. Segway / Ninebot"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg input-inset text-sm text-ink focus:outline-none focus:border-accent"
              />
              {fieldErrors.brand && <p className="text-xs text-rose-500 dark:text-rose-400">{fieldErrors.brand}</p>}
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Error Code *</label>
              <input
                type="text"
                value={singleEditor.code}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, code: e.target.value }))
                }
                maxLength={ERROR_CODE_FIELD_LIMITS.codeMax}
                placeholder="E14"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg input-inset font-mono text-sm font-bold text-accent-soft focus:outline-none focus:border-accent"
              />
              {fieldErrors.code && <p className="text-xs text-rose-500 dark:text-rose-400">{fieldErrors.code}</p>}
            </div>

            <div className="md:col-span-7 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Short Fault Title *</label>
              <input
                type="text"
                value={singleEditor.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setSingleEditor((prev) => ({
                    ...prev,
                    title: nextTitle,
                    subsystem:
                      prev.isNew && prev.title.length < 3
                        ? inferErrorCodeSubsystem(nextTitle)
                        : prev.subsystem,
                  }));
                }}
                maxLength={ERROR_CODE_FIELD_LIMITS.titleMax}
                placeholder="e.g. Throttle Hall Sensor Out of Range"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg input-inset text-sm text-ink focus:outline-none focus:border-accent"
              />
              {fieldErrors.title && <p className="text-xs text-rose-500 dark:text-rose-400">{fieldErrors.title}</p>}
            </div>
          </div>

          {/* Classification Row */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Subsystem</label>
              <select
                value={singleEditor.subsystem}
                onChange={(e) =>
                  setSingleEditor((prev) => ({
                    ...prev,
                    subsystem: e.target.value as ErrorCodeSubsystem,
                  }))
                }
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              >
                {ALL_ERROR_CODE_SUBSYSTEMS.map((sub) => (
                  <option key={sub} value={sub}>
                    {ERROR_CODE_SUBSYSTEM_META[sub].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Severity Level</label>
              <select
                value={singleEditor.severity}
                onChange={(e) =>
                  setSingleEditor((prev) => ({
                    ...prev,
                    severity: e.target.value as ErrorCodeSeverity,
                  }))
                }
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              >
                {ALL_ERROR_CODE_SEVERITIES.map((sev) => (
                  <option key={sev} value={sev}>
                    {ERROR_CODE_SEVERITY_META[sev].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Beep / Blink Pattern <span className="text-ink-muted">(optional)</span>
              </label>
              <input
                type="text"
                value={singleEditor.beepPattern}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, beepPattern: e.target.value }))
                }
                maxLength={ERROR_CODE_FIELD_LIMITS.beepPatternMax}
                placeholder="e.g. 1 long, 4 short beeps"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset font-mono text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Est. Repair Time <span className="text-ink-muted">(optional)</span>
              </label>
              <input
                type="text"
                value={singleEditor.estimatedRepair}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, estimatedRepair: e.target.value }))
                }
                maxLength={ERROR_CODE_FIELD_LIMITS.estimatedRepairMax}
                placeholder="e.g. 30–45 min · On-site"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Models, Verification Source & Related Post */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-5 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Applicable Scooter Models (comma-separated)
              </label>
              <input
                type="text"
                value={singleEditor.modelsRaw}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, modelsRaw: e.target.value }))
                }
                placeholder="Ninebot Max G30P, Max G30LP, Max G2, F40"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">Verification Source</label>
              <select
                value={singleEditor.verificationStatus}
                onChange={(e) =>
                  setSingleEditor((prev) => ({
                    ...prev,
                    verificationStatus: e.target.value as ErrorCodeVerificationStatus,
                  }))
                }
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              >
                <option value="verified">Official Manual (Verified)</option>
                <option value="unverified">Unverified / Community-Reported</option>
              </select>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Link Related Blog Article <span className="text-ink-muted">(optional)</span>
              </label>
              <select
                value={singleEditor.relatedBlogSlug}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, relatedBlogSlug: e.target.value }))
                }
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              >
                <option value="">None</option>
                {posts.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Summary, Symptoms, Causes */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-secondary">
                Quick Plain-English Summary * ({singleEditor.summary.length}/
                {ERROR_CODE_FIELD_LIMITS.summaryMax})
              </label>
              <input
                type="text"
                value={singleEditor.summary}
                onChange={(e) =>
                  setSingleEditor((prev) => ({ ...prev, summary: e.target.value }))
                }
                maxLength={ERROR_CODE_FIELD_LIMITS.summaryMax}
                placeholder="One crisp sentence explaining what this fault code means."
                className="w-full min-h-[42px] px-3.5 py-2 rounded-lg input-inset text-sm text-ink focus:outline-none focus:border-accent"
              />
              {fieldErrors.summary && (
                <p className="text-xs text-rose-500 dark:text-rose-400">{fieldErrors.summary}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Rider Symptoms <span className="text-ink-muted">(optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={singleEditor.symptoms}
                  onChange={(e) =>
                    setSingleEditor((prev) => ({ ...prev, symptoms: e.target.value }))
                  }
                  maxLength={ERROR_CODE_FIELD_LIMITS.symptomsMax}
                  placeholder="What the rider sees or feels (beeps, brake light solid, wheel cogging)..."
                  className="w-full px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-ink-secondary">
                  Most Common Causes <span className="text-ink-muted">(optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={singleEditor.causes}
                  onChange={(e) =>
                    setSingleEditor((prev) => ({ ...prev, causes: e.target.value }))
                  }
                  maxLength={ERROR_CODE_FIELD_LIMITS.causesMax}
                  placeholder="Wet stem plug, slipped Hall magnet, low tire PSI, blown MOSFET..."
                  className="w-full px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          {/* Rich Diagnostic & Repair Guide Editor with Full Formatting Toolbar + Error-Code Quick Snippets */}
          <div className="space-y-2.5 pt-2 border-t border-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <label className="text-xs font-semibold text-ink">
                  Diagnostic Steps &amp; Repair Guide * (Full Rich Formatting Supported)
                </label>
                <p className="text-[11px] text-ink-muted">
                  Supports tables, checklists, bold/italic/underline, collapsible sections, keycap
                  reset combos, wiring pinouts, callouts, and photos.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-lg surface-inset">
                {(
                  [
                    ['write', 'Write', Edit3],
                    ['split', 'Split', Columns2],
                    ['preview', 'Preview', Eye],
                  ] as const
                ).map(([mode, label, Icon]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setGuideView(mode)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      guideView === mode
                        ? 'os-glass-control-active text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* 1-Click Error-Code Quick Format Helpers */}
            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl surface-inset">
              <span className="font-mono text-[10px] text-accent-soft px-1.5 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                ERROR CODE FORMATTERS:
              </span>
              {ERROR_CODE_GUIDE_SNIPPETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  title={item.description}
                  onClick={() => handleInsertBlock(item.snippet)}
                  className="min-h-[30px] px-2.5 py-1 rounded-md os-glass-control hover:border-accent/60 hover:bg-accent/15 text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {guideView !== 'preview' && (
              <BlogEditorToolbar
                onWrapInline={handleWrapInline}
                onInsertBlock={handleInsertBlock}
                onUploadImageFile={handleUploadInlinePhoto}
              />
            )}

            <div
              className={
                guideView === 'split'
                  ? 'grid grid-cols-1 xl:grid-cols-2 gap-4 items-start'
                  : 'space-y-3'
              }
            >
              {guideView !== 'preview' && (
                <div className="space-y-1">
                  <textarea
                    ref={guideTextareaRef}
                    rows={12}
                    value={singleEditor.fixGuide}
                    onKeyDown={handleGuideKeyDown}
                    onChange={(e) =>
                      setSingleEditor((prev) => ({ ...prev, fixGuide: e.target.value }))
                    }
                    maxLength={ERROR_CODE_FIELD_LIMITS.fixGuideMax}
                    placeholder="Write step-by-step checks, multimeter tables, reset button combos, or collapsible technician procedures..."
                    className="w-full px-4 py-3 rounded-xl input-inset font-mono text-xs leading-relaxed text-ink focus:outline-none focus:border-accent"
                  />
                  {fieldErrors.fixGuide && (
                    <p className="text-xs text-rose-500 dark:text-rose-400">{fieldErrors.fixGuide}</p>
                  )}
                </div>
              )}

              {guideView !== 'write' && (
                <div className="rounded-xl surface-inset p-4 sm:p-5 min-h-[290px] max-h-[480px] overflow-y-auto">
                  <div className="font-mono text-[10px] text-ink-muted pb-2 mb-3 border-b border-line">
                    LIVE DIAGNOSTIC GUIDE PREVIEW
                  </div>
                  <BlogArticleBody content={singleEditor.fixGuide} />
                </div>
              )}
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
            <div className="font-mono text-[11px] text-ink-muted">
              Document ID:{' '}
              <span className="text-ink-secondary">
                {singleEditor.isNew
                  ? buildErrorCodeId(singleEditor.brand, singleEditor.code)
                  : singleEditor.id}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={(e) => handleSaveSingle(e, { overrideStatus: 'draft' })}
                className="min-h-[42px] px-4 py-2 rounded-lg os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                Save Draft
              </button>

              {singleEditor.isNew && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) =>
                    handleSaveSingle(e, { overrideStatus: 'published', addAnother: true })
                  }
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-accent/60 bg-accent/15 hover:bg-accent/25 text-ink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  Save &amp; Add Another ({singleEditor.brand || 'Brand'})
                </button>
              )}

              <button
                type="submit"
                disabled={saving}
                onClick={() =>
                  setSingleEditor((prev) => ({ ...prev, status: 'published' }))
                }
                className="min-h-[42px] px-5 py-2 rounded-lg os-cta-glow text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4" aria-hidden="true" />
                )}
                {singleEditor.isNew ? 'Publish Code' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* MODE B: Quick Spreadsheet Grid Entry */}
      {studioMode === 'grid' && (
        <div className="rounded-[18px] cockpit-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
            <div>
              <p className="font-mono text-[11px] text-accent-soft">FAST MULTI-ROW ENTRY</p>
              <h3 className="text-lg font-semibold text-ink">
                Quick Error Code Spreadsheet Grid
              </h3>
              <p className="text-xs text-ink-muted">
                Set the brand &amp; models once, type codes row-by-row, and we auto-format every
                diagnostic guide with checklists and safety alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStudioMode('none')}
              className="min-h-[36px] px-3 py-1.5 rounded-lg os-glass-control text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 space-y-1">
              <label className="text-xs font-medium text-ink-secondary">Brand for All Rows *</label>
              <input
                type="text"
                list="error-code-brand-presets"
                value={gridBrand}
                onChange={(e) => setGridBrand(e.target.value)}
                placeholder="e.g. VSETT"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
            <div className="md:col-span-6 space-y-1">
              <label className="text-xs font-medium text-ink-secondary">
                Affected Models (comma-separated)
              </label>
              <input
                type="text"
                value={gridModelsRaw}
                onChange={(e) => setGridModelsRaw(e.target.value)}
                placeholder="VSETT 8, VSETT 9+, VSETT 10+"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-medium text-ink-secondary">Save As</label>
              <select
                value={gridStatus}
                onChange={(e) => setGridStatus(e.target.value as ErrorCodeStatus)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl surface-inset">
            <table className="w-full min-w-[820px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-raised/60 font-mono text-[11px] text-ink-muted text-left">
                  <th className="p-2.5 w-24">Code *</th>
                  <th className="p-2.5 w-48">Fault Title *</th>
                  <th className="p-2.5 w-36">Subsystem</th>
                  <th className="p-2.5 w-32">Severity</th>
                  <th className="p-2.5 w-32">Beep / Icon</th>
                  <th className="p-2.5">Likely Cause</th>
                  <th className="p-2.5">Recommended Fix (use ; for checklist steps)</th>
                  <th className="p-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {gridRows.map((row, idx) => (
                  <tr key={row.rowId}>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.code}
                        onChange={(e) =>
                          setGridRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, code: e.target.value } : r)),
                          )
                        }
                        placeholder="E07"
                        className="w-full min-h-[34px] px-2 rounded input-inset font-mono font-bold text-accent-soft focus:outline-none focus:border-accent"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => {
                          const nextTitle = e.target.value;
                          setGridRows((prev) =>
                            prev.map((r, i) => {
                              if (i !== idx) return r;
                              const sub = inferErrorCodeSubsystem(nextTitle);
                              return {
                                ...r,
                                title: nextTitle,
                                subsystem: sub !== 'other' ? sub : r.subsystem,
                                severity: inferErrorCodeSeverity(nextTitle, sub),
                              };
                            }),
                          );
                        }}
                        placeholder="Motor Hall Sensor Fault"
                        className="w-full min-h-[34px] px-2 rounded input-inset text-ink focus:outline-none focus:border-accent"
                      />
                    </td>
                    <td className="p-2">
                      <select
                        value={row.subsystem}
                        onChange={(e) =>
                          setGridRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, subsystem: e.target.value as ErrorCodeSubsystem }
                                : r,
                            ),
                          )
                        }
                        className="w-full min-h-[34px] px-1.5 rounded input-inset text-ink"
                      >
                        {ALL_ERROR_CODE_SUBSYSTEMS.map((sub) => (
                          <option key={sub} value={sub}>
                            {ERROR_CODE_SUBSYSTEM_META[sub].shortLabel}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <select
                        value={row.severity}
                        onChange={(e) =>
                          setGridRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? { ...r, severity: e.target.value as ErrorCodeSeverity }
                                : r,
                            ),
                          )
                        }
                        className="w-full min-h-[34px] px-1.5 rounded input-inset text-ink"
                      >
                        {ALL_ERROR_CODE_SEVERITIES.map((sev) => (
                          <option key={sev} value={sev}>
                            {ERROR_CODE_SEVERITY_META[sev].shortLabel}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.beepPattern}
                        onChange={(e) =>
                          setGridRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, beepPattern: e.target.value } : r,
                            ),
                          )
                        }
                        placeholder="1 long, 4 short"
                        className="w-full min-h-[34px] px-2 rounded input-inset font-mono text-ink focus:outline-none focus:border-accent"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.cause}
                        onChange={(e) =>
                          setGridRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, cause: e.target.value } : r)),
                          )
                        }
                        placeholder="Loose motor plug or wet wire"
                        className="w-full min-h-[34px] px-2 rounded input-inset text-ink focus:outline-none focus:border-accent"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={row.fix}
                        onChange={(e) =>
                          setGridRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, fix: e.target.value } : r)),
                          )
                        }
                        placeholder="Inspect plug; test Hall pins; reseat"
                        className="w-full min-h-[34px] px-2 rounded input-inset text-ink focus:outline-none focus:border-accent"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        aria-label={`Remove row ${idx + 1}`}
                        onClick={() =>
                          setGridRows((prev) =>
                            prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev,
                          )
                        }
                        className="min-w-[30px] min-h-[30px] rounded hover:bg-rose-500/20 text-ink-muted hover:text-rose-500 dark:hover:text-rose-300 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                setGridRows((prev) => [...prev, createEmptyGridRow(prev.length + 1)])
              }
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Row
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveGridRows}
              className="min-h-[42px] px-5 py-2 rounded-lg os-cta-glow text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              Save Grid Codes to Database
            </button>
          </div>
        </div>
      )}

      {/* MODE C: Smart Paste / Table & CSV Importer */}
      {studioMode === 'paste' && (
        <div className="rounded-[18px] cockpit-panel p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
            <div>
              <p className="font-mono text-[11px] text-accent-soft">SMART TABLE &amp; SPREADSHEET IMPORTER</p>
              <h3 className="text-lg font-semibold text-ink">
                Paste Markdown Table, Excel / Google Sheets, CSV, or Quick Lines
              </h3>
              <p className="text-xs text-ink-muted">
                Paste a whole manufacturer code chart and we automatically parse columns, detect
                subsystem &amp; severity, and format interactive diagnostic checklists.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPasteRaw(SAMPLE_PASTE_TABLE);
                  setPasteOverrides({});
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg os-glass-control text-xs font-semibold cursor-pointer"
              >
                Load Sample Table
              </button>
              <button
                type="button"
                onClick={() => setStudioMode('none')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg os-glass-control text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Close
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 space-y-1">
              <label className="text-xs font-medium text-ink-secondary">Default Brand *</label>
              <input
                type="text"
                list="error-code-brand-presets"
                value={pasteBrand}
                onChange={(e) => setPasteBrand(e.target.value)}
                placeholder="e.g. NIU"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
            <div className="md:col-span-6 space-y-1">
              <label className="text-xs font-medium text-ink-secondary">
                Default Models (comma-separated)
              </label>
              <input
                type="text"
                value={pasteModelsRaw}
                onChange={(e) => setPasteModelsRaw(e.target.value)}
                placeholder="KQi3 Pro, KQi3 Max, KQi2 Pro"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink focus:outline-none focus:border-accent"
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-medium text-ink-secondary">Import As</label>
              <select
                value={pasteStatus}
                onChange={(e) => setPasteStatus(e.target.value as ErrorCodeStatus)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg input-inset text-xs text-ink"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink-muted">
              <span>
                Accepted formats: Markdown table, Excel/Sheets paste (TSV), CSV,{' '}
                <span className="text-ink-secondary">Code | Title | Cause | Fix</span>, or{' '}
                <span className="text-ink-secondary">E14: Title - Fix</span>
              </span>
              {parsedPaste.format !== 'empty' && (
                <span className="text-accent-soft uppercase">
                  Detected: {parsedPaste.format} · {validPasteCount} ready
                </span>
              )}
            </div>
            <textarea
              rows={7}
              value={pasteRaw}
              onChange={(e) => {
                setPasteRaw(e.target.value);
                setPasteOverrides({});
              }}
              placeholder={
                'Paste rows here, e.g.:\nE14 | Throttle Hall Fault | Sticking magnet | Check stem plug; replace throttle | 1 long, 4 short\nE15 | Brake Sensor Fault | Bent lever | Realign brake lever sensor | 1 long, 5 short'
              }
              className="w-full px-3.5 py-3 rounded-xl input-inset font-mono text-xs leading-relaxed text-ink focus:outline-none focus:border-accent"
            />
          </div>

          {effectivePasteRows.length > 0 && (
            <div className="space-y-2.5">
              <div className="font-mono text-[11px] text-ink-muted">
                LIVE PARSED PREVIEW ({validPasteCount} valid of {effectivePasteRows.length} rows)
              </div>
              <div className="overflow-x-auto rounded-xl surface-inset max-h-72 overflow-y-auto">
                <table className="w-full min-w-[680px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-line bg-surface-raised/60 font-mono text-[11px] text-ink-muted text-left">
                      <th className="p-2.5">Code</th>
                      <th className="p-2.5">Title &amp; Summary</th>
                      <th className="p-2.5">Subsystem</th>
                      <th className="p-2.5">Severity</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {effectivePasteRows.map((row, idx) => (
                      <tr key={`${row.lineNumber}-${idx}`}>
                        <td className="p-2.5 font-mono font-bold text-accent-soft whitespace-nowrap">
                          {row.draft.code || '—'}
                        </td>
                        <td className="p-2.5">
                          <div className="font-semibold text-ink">{row.draft.title || '—'}</div>
                          <div className="text-[11px] text-ink-muted line-clamp-1">
                            {row.draft.summary}
                          </div>
                        </td>
                        <td className="p-2.5">
                          <select
                            aria-label={`Subsystem for ${row.draft.code}`}
                            value={row.draft.subsystem}
                            onChange={(e) =>
                              setPasteOverrides((prev) => ({
                                ...prev,
                                [idx]: {
                                  ...prev[idx],
                                  subsystem: e.target.value as ErrorCodeSubsystem,
                                },
                              }))
                            }
                            className="min-h-[30px] px-2 rounded input-inset text-[11px] text-ink"
                          >
                            {ALL_ERROR_CODE_SUBSYSTEMS.map((sub) => (
                              <option key={sub} value={sub}>
                                {ERROR_CODE_SUBSYSTEM_META[sub].shortLabel}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2.5">
                          <select
                            aria-label={`Severity for ${row.draft.code}`}
                            value={row.draft.severity}
                            onChange={(e) =>
                              setPasteOverrides((prev) => ({
                                ...prev,
                                [idx]: {
                                  ...prev[idx],
                                  severity: e.target.value as ErrorCodeSeverity,
                                },
                              }))
                            }
                            className="min-h-[30px] px-2 rounded input-inset text-[11px] text-ink"
                          >
                            {ALL_ERROR_CODE_SEVERITIES.map((sev) => (
                              <option key={sev} value={sev}>
                                {ERROR_CODE_SEVERITY_META[sev].shortLabel}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2.5 font-mono text-[11px]">
                          {row.valid ? (
                            <span className="text-emerald-600 dark:text-emerald-300">Ready</span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-300">{row.errors[0]}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving || validPasteCount === 0}
              onClick={handleImportParsedPaste}
              className="min-h-[42px] px-5 py-2 rounded-lg os-cta-glow text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-4 h-4" aria-hidden="true" />
              )}
              Import {validPasteCount} Valid {validPasteCount === 1 ? 'Code' : 'Codes'}
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter error codes by status"
            className="flex items-center gap-1 p-1 rounded-xl surface-inset"
          >
            {(
              [
                ['all', `All (${codes.length})`],
                ['published', `Published (${publishedCount})`],
                ['draft', `Drafts (${draftCount})`],
              ] as const
            ).map(([status, label]) => (
              <button
                key={status}
                type="button"
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer tabular-nums ${
                  statusFilter === status
                    ? 'os-glass-control-active text-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter error codes by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl input-inset text-xs font-medium text-ink focus:outline-none focus:border-accent"
          >
            <option value="all">All Brands</option>
            {brandStats.map((stat) => (
              <option key={stat.brand} value={stat.brand}>
                {stat.brand} ({stat.count})
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search E14, brand, model..."
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl input-inset text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Stored Codes List */}
      {codes.length === 0 ? (
        <div className="rounded-[18px] cockpit-panel p-8 text-center space-y-4">
          <Cpu className="w-8 h-8 text-ink-muted mx-auto" aria-hidden="true" />
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-ink">
              No custom error codes in Firestore yet
            </h3>
            <p className="text-xs text-ink-muted max-w-lg mx-auto leading-relaxed">
              The public Error Code Database currently serves {STARTER_ERROR_CODES.length} built-in
              starter codes across Segway/Ninebot, Xiaomi, Apollo, Dualtron, Kaabo, and Gotrax.
              Import them into Firestore to customize them, or start adding your own codes above.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="min-h-[40px] px-4 py-2 rounded-lg os-cta-glow text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Import {STARTER_ERROR_CODES.length} Starter Codes
            </button>
            <button
              type="button"
              onClick={() => openSingleNew()}
              className="min-h-[40px] px-4 py-2 rounded-lg os-glass-control text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Custom Code
            </button>
          </div>
        </div>
      ) : filteredCodes.length === 0 ? (
        <div className="rounded-[18px] cockpit-panel p-8 text-center text-xs text-ink-muted">
          No error codes match the active filter.
        </div>
      ) : (
        <div className="rounded-[18px] cockpit-panel overflow-hidden divide-y divide-line">
          {filteredCodes.map((entry) => {
            const sevMeta = ERROR_CODE_SEVERITY_META[entry.severity];
            const subMeta = ERROR_CODE_SUBSYSTEM_META[entry.subsystem];
            const isToggling = togglingId === entry.id;
            const isDeleting = deletingId === entry.id;

            return (
              <div
                key={entry.id}
                className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-surface-raised/50 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-16 shrink-0 pt-0.5">
                    <span className="font-mono text-base font-bold text-accent-soft tabular-nums">
                      {entry.code}
                    </span>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-ink-muted">
                      <span className="text-ink font-semibold">{entry.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span>{subMeta.shortLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className={sevMeta.textClass}>{sevMeta.shortLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          entry.status === 'published'
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-amber-700 dark:text-amber-300'
                        }
                      >
                        {entry.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      {getErrorCodeVerificationStatus(entry) === 'unverified' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 dark:text-amber-300 font-semibold">Unverified</span>
                        </>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-ink truncate">
                      {entry.title}
                    </h4>
                    <p className="text-xs text-ink-muted line-clamp-1">{entry.summary}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openSingleEdit(entry)}
                    className="min-h-[34px] px-3 py-1 rounded-lg os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  <button
                    type="button"
                    disabled={isToggling}
                    onClick={() => handleToggleStatus(entry)}
                    className="min-h-[34px] px-3 py-1 rounded-lg os-glass-control text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {isToggling ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {entry.status === 'published' ? 'Unpublish' : 'Publish'}
                  </button>

                  {confirmDeleteId === entry.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDeleteEntry(entry)}
                        className="min-h-[34px] px-3 py-1 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isDeleting ? 'Deleting...' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg os-glass-control text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${entry.brand} ${entry.code}`}
                      onClick={() => setConfirmDeleteId(entry.id)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-line hover:border-rose-500/50 hover:text-rose-600 dark:hover:text-rose-300 text-xs text-ink-muted inline-flex items-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
