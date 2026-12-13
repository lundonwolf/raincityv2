import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Database,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Search,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import {
  deletePSettingProfile,
  savePSettingProfile,
  seedStarterPSettingsToFirestore,
} from '../services/firestoreService';
import type { AppRoute } from '../types/routes';
import { getTodayDateKey, parseCommaList } from '../utils/blogUtils';
import {
  ALL_P_SETTING_RISKS,
  P_SETTING_RISK_META,
  STARTER_P_SETTINGS,
  filterPSettingsProfiles,
  getPSettingsBrandStats,
  getTotalPSettingCodeCount,
  mergePSettingsCatalog,
  suggestNextPSettingCode,
  validatePSettingDraft,
  type PSettingItem,
  type PSettingRecord,
  type PSettingRiskLevel,
  type PSettingStatus,
} from '../utils/pSettingsDb';

interface AdminPSettingsPanelProps {
  profiles: PSettingRecord[];
  onFeedback: (message: string) => void;
  onError: (message: string) => void;
  onNavigate: (route: AppRoute) => void;
}

interface EditablePSettingRow extends PSettingItem {
  rowKey: string;
}

interface ProfileEditorState {
  isNew: boolean;
  isFromStarter: boolean;
  id: string;
  brand: string;
  modelFamily: string;
  displayType: string;
  modelsRaw: string;
  summary: string;
  status: PSettingStatus;
  updatedAtLabel: string;
  keyCombo: string;
  pinCode: string;
  entryStepsText: string;
  navigationStepsText: string;
  saveExitStepsText: string;
  safetyWarning: string;
  settings: EditablePSettingRow[];
}

let rowSeq = 1;
function makeRowKey(): string {
  rowSeq += 1;
  return `pset-row-${rowSeq}`;
}

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function createBlankEditor(): ProfileEditorState {
  return {
    isNew: true,
    isFromStarter: false,
    id: '',
    brand: '',
    modelFamily: '',
    displayType: '',
    modelsRaw: '',
    summary: '',
    status: 'published',
    updatedAtLabel: getTodayDateKey(),
    keyCombo: 'Hold Power + Mode for 3 seconds',
    pinCode: '',
    entryStepsText: 'Power on the scooter normally\nHold Power + Mode until P00 appears on the display',
    navigationStepsText:
      'Tap Power or Mode to step through P-Codes\nTap + / - to adjust the value',
    saveExitStepsText: 'Hold Power + Mode for 3 seconds or wait 10 seconds to save and exit',
    safetyWarning:
      'Record factory values before editing voltage, tire diameter, or magnet pole counts.',
    settings: [
      {
        rowKey: makeRowKey(),
        code: 'P00',
        name: 'Wheel Diameter',
        range: '8.0 – 12.0 in',
        defaultValue: '10.0',
        meaning: 'Calibrates speedometer and odometer to the installed tire diameter.',
        risk: 'caution',
        note: '',
      },
    ],
  };
}

function createEditorFromRecord(
  record: PSettingRecord,
  options: { isNew?: boolean; isFromStarter?: boolean } = {},
): ProfileEditorState {
  return {
    isNew: options.isNew ?? false,
    isFromStarter: options.isFromStarter ?? false,
    id: options.isNew ? '' : record.id,
    brand: record.brand,
    modelFamily: options.isNew ? `${record.modelFamily} (Copy)` : record.modelFamily,
    displayType: record.displayType,
    modelsRaw: record.models.join(', '),
    summary: record.summary,
    status: record.status,
    updatedAtLabel: getTodayDateKey(),
    keyCombo: record.activationProcedure.keyCombo,
    pinCode: record.activationProcedure.pinCode ?? '',
    entryStepsText: record.activationProcedure.entrySteps.join('\n'),
    navigationStepsText: record.activationProcedure.navigationSteps.join('\n'),
    saveExitStepsText: record.activationProcedure.saveExitSteps.join('\n'),
    safetyWarning: record.activationProcedure.safetyWarning,
    settings: record.settings.map((item) => ({
      ...item,
      note: item.note ?? '',
      rowKey: makeRowKey(),
    })),
  };
}

export function AdminPSettingsPanel({
  profiles,
  onFeedback,
  onError,
  onNavigate,
}: AdminPSettingsPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | PSettingStatus>('all');
  const [editor, setEditor] = useState<ProfileEditorState | null>(null);
  const [codeFilterInEditor, setCodeFilterInEditor] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const firestoreIdSet = useMemo(() => new Set(profiles.map((p) => p.id)), [profiles]);

  // Show Firestore profiles merged with built-in starters so every platform is immediately visible & editable
  const combinedProfiles = useMemo(
    () => mergePSettingsCatalog(profiles, STARTER_P_SETTINGS, { publishedOnly: false }),
    [profiles],
  );

  const unimportedStarterCount = useMemo(
    () => STARTER_P_SETTINGS.filter((s) => !firestoreIdSet.has(s.id)).length,
    [firestoreIdSet],
  );

  const brandStats = useMemo(
    () => getPSettingsBrandStats(combinedProfiles),
    [combinedProfiles],
  );

  const filteredProfiles = useMemo(
    () =>
      filterPSettingsProfiles(combinedProfiles, {
        brand: selectedBrand,
        query: searchQuery,
        status: selectedStatus,
      }),
    [combinedProfiles, selectedBrand, searchQuery, selectedStatus],
  );

  const totalCodeCount = useMemo(
    () => getTotalPSettingCodeCount(combinedProfiles),
    [combinedProfiles],
  );

  const publishedCount = combinedProfiles.filter((p) => p.status === 'published').length;
  const draftCount = combinedProfiles.filter((p) => p.status === 'draft').length;

  const openNewProfile = () => {
    setValidationErrors({});
    setCodeFilterInEditor('');
    setEditor(createBlankEditor());
  };

  const openEditProfile = (record: PSettingRecord) => {
    setValidationErrors({});
    setCodeFilterInEditor('');
    setEditor(
      createEditorFromRecord(record, {
        isNew: false,
        isFromStarter: !firestoreIdSet.has(record.id),
      }),
    );
  };

  const openDuplicateProfile = (record: PSettingRecord) => {
    setValidationErrors({});
    setCodeFilterInEditor('');
    setEditor(createEditorFromRecord(record, { isNew: true, isFromStarter: false }));
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    try {
      const count = await seedStarterPSettingsToFirestore();
      if (count > 0) {
        onFeedback(`Imported ${count} built-in P-Settings platform${count === 1 ? '' : 's'} into Firestore.`);
      } else {
        onFeedback('All built-in P-Settings platforms are already saved in Firestore.');
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not import starter P-Settings.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveEditor = async (e: FormEvent) => {
    e.preventDefault();
    if (!editor) return;

    const draft = {
      id: editor.isNew ? undefined : editor.id,
      brand: editor.brand,
      modelFamily: editor.modelFamily,
      displayType: editor.displayType,
      models: parseCommaList(editor.modelsRaw, 24, 60),
      summary: editor.summary,
      status: editor.status,
      updatedAtLabel: editor.updatedAtLabel || getTodayDateKey(),
      activationProcedure: {
        keyCombo: editor.keyCombo,
        pinCode: editor.pinCode.trim() || undefined,
        entrySteps: linesToArray(editor.entryStepsText),
        navigationSteps: linesToArray(editor.navigationStepsText),
        saveExitSteps: linesToArray(editor.saveExitStepsText),
        safetyWarning: editor.safetyWarning,
      },
      settings: editor.settings.map(({ rowKey: _rk, ...rest }) => rest),
    };

    const check = validatePSettingDraft(draft);
    if (!check.valid) {
      setValidationErrors(check.errors);
      onError(Object.values(check.errors)[0] || 'Please fix the highlighted fields.');
      return;
    }

    setValidationErrors({});
    setSaving(true);
    try {
      const saved = await savePSettingProfile(draft);
      onFeedback(
        `Saved ${saved.brand} · ${saved.modelFamily} (${saved.settings.length} P-Codes) to Firestore.`,
      );
      setEditor(null);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not save P-Settings profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (record: PSettingRecord) => {
    setBusyId(record.id);
    const nextStatus: PSettingStatus = record.status === 'published' ? 'draft' : 'published';
    try {
      await savePSettingProfile({
        ...record,
        status: nextStatus,
        updatedAtLabel: getTodayDateKey(),
      });
      onFeedback(
        `${record.brand} · ${record.modelFamily} marked as ${nextStatus === 'published' ? 'Published' : 'Draft'}.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not update profile status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteProfile = async (record: PSettingRecord) => {
    setBusyId(record.id);
    try {
      await deletePSettingProfile(record.id);
      setConfirmDeleteId(null);
      if (editor && editor.id === record.id) {
        setEditor(null);
      }
      const isBuiltIn = STARTER_P_SETTINGS.some((s) => s.id === record.id);
      onFeedback(
        isBuiltIn
          ? `Reset ${record.brand} · ${record.modelFamily} back to built-in starter defaults.`
          : `Deleted ${record.brand} · ${record.modelFamily} from Firestore.`,
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not delete P-Settings profile.');
    } finally {
      setBusyId(null);
    }
  };

  // Row mutations inside editor
  const updateSettingRow = (rowKey: string, patch: Partial<PSettingItem>) => {
    setEditor((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        settings: prev.settings.map((row) =>
          row.rowKey === rowKey ? { ...row, ...patch } : row,
        ),
      };
    });
  };

  const addSettingRow = () => {
    setEditor((prev) => {
      if (!prev) return prev;
      if (prev.settings.length >= 40) return prev;
      const nextCode = suggestNextPSettingCode(prev.settings);
      return {
        ...prev,
        settings: [
          ...prev.settings,
          {
            rowKey: makeRowKey(),
            code: nextCode,
            name: '',
            range: '',
            defaultValue: '',
            meaning: '',
            risk: 'caution',
            note: '',
          },
        ],
      };
    });
  };

  const removeSettingRow = (rowKey: string) => {
    setEditor((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        settings: prev.settings.filter((row) => row.rowKey !== rowKey),
      };
    });
  };

  const moveSettingRow = (index: number, delta: -1 | 1) => {
    setEditor((prev) => {
      if (!prev) return prev;
      const target = index + delta;
      if (target < 0 || target >= prev.settings.length) return prev;
      const next = [...prev.settings];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, settings: next };
    });
  };

  const visibleEditorRows = useMemo(() => {
    if (!editor) return [];
    const q = codeFilterInEditor.trim().toLowerCase();
    return editor.settings
      .map((row, index) => ({ row, index }))
      .filter(({ row }) => {
        if (!q) return true;
        return `${row.code} ${row.name} ${row.meaning} ${row.defaultValue} ${row.note ?? ''}`
          .toLowerCase()
          .includes(q);
      });
  }, [editor, codeFilterInEditor]);

  return (
    <div className="space-y-6" data-testid="admin-psettings-panel">
      {/* Header Bar */}
      <div className="rounded-[18px] bg-[#131316] border border-white/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
            P-SETTINGS (P-CODES) DATABASE · {combinedProfiles.length} PLATFORMS · {totalCodeCount}{' '}
            P-CODES · {publishedCount} PUBLISHED · {draftCount} DRAFTS
          </p>
          <h2 className="text-xl font-semibold text-[#F4F4F0]">
            Scooter P-Settings &amp; Display Parameter Editor
          </h2>
          <p className="text-xs text-[#94A3B8] max-w-2xl leading-relaxed">
            Edit any built-in scooter display profile or create new ones. Add, edit, reorder, or
            remove individual P-Codes (P00–P20), update activation key combos &amp; PINs, and
            publish changes live to <span className="font-mono text-[#E2E8F0]">/blog/p-settings</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {unimportedStarterCount > 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Import {unimportedStarterCount} Built-In Platforms
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/blog/p-settings')}
            className="min-h-[40px] px-3.5 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            View Public P-Settings
          </button>
          <button
            type="button"
            onClick={openNewProfile}
            className="min-h-[40px] px-4 py-2 rounded-[10px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New P-Setting Platform
          </button>
        </div>
      </div>

      {/* Profile Composer / Editor */}
      {editor && (
        <form
          onSubmit={handleSaveEditor}
          className="rounded-[20px] bg-[#131316] border border-accent/35 p-5 sm:p-7 space-y-6"
          data-testid="admin-psettings-editor-form"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <p className="font-mono text-[11px] text-accent-soft uppercase tracking-wider">
                {editor.isNew
                  ? 'NEW P-SETTINGS PLATFORM'
                  : editor.isFromStarter
                    ? `EDITING BUILT-IN PROFILE (${editor.id}) · SAVING CREATES LIVE FIRESTORE OVERRIDE`
                    : `EDITING FIRESTORE PROFILE · ${editor.id}`}
              </p>
              <h3 className="text-lg font-semibold text-[#F4F4F0]">
                {editor.brand.trim() || 'Brand'} — {editor.modelFamily.trim() || 'Model Family'}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditor(null);
                  setValidationErrors({});
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[38px] px-4 py-1.5 rounded-[10px] bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {saving ? 'Saving...' : 'Save P-Settings Profile'}
              </button>
            </div>
          </div>

          {Object.keys(validationErrors).length > 0 && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-400/35 px-4 py-3 text-xs text-rose-200 space-y-1">
              {Object.values(validationErrors).map((msg, idx) => (
                <div key={idx}>• {msg}</div>
              ))}
            </div>
          )}

          {/* Platform Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="ps-brand" className="text-xs font-semibold text-[#E2E8F0]">
                Brand *
              </label>
              <input
                id="ps-brand"
                type="text"
                value={editor.brand}
                onChange={(e) => setEditor({ ...editor, brand: e.target.value })}
                placeholder="e.g. Dualtron, Kaabo, VSETT"
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#0B0C10] border border-white/15 text-sm text-[#F4F4F0]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ps-family" className="text-xs font-semibold text-[#E2E8F0]">
                Model Family *
              </label>
              <input
                id="ps-family"
                type="text"
                value={editor.modelFamily}
                onChange={(e) => setEditor({ ...editor, modelFamily: e.target.value })}
                placeholder="e.g. EY3 Trigger Display (Classic)"
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#0B0C10] border border-white/15 text-sm text-[#F4F4F0]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ps-display" className="text-xs font-semibold text-[#E2E8F0]">
                Display / Controller Type *
              </label>
              <input
                id="ps-display"
                type="text"
                value={editor.displayType}
                onChange={(e) => setEditor({ ...editor, displayType: e.target.value })}
                placeholder="e.g. Minimotors EY3 Green/White LCD"
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#0B0C10] border border-white/15 text-sm text-[#F4F4F0]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ps-status" className="text-xs font-semibold text-[#E2E8F0]">
                Visibility Status
              </label>
              <select
                id="ps-status"
                value={editor.status}
                onChange={(e) =>
                  setEditor({ ...editor, status: e.target.value as PSettingStatus })
                }
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#0B0C10] border border-white/15 text-sm text-[#F4F4F0]"
              >
                <option value="published">Published (Live on Site)</option>
                <option value="draft">Draft (Admin Only)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="ps-models" className="text-xs font-semibold text-[#E2E8F0]">
                Compatible Models (comma-separated)
              </label>
              <input
                id="ps-models"
                type="text"
                value={editor.modelsRaw}
                onChange={(e) => setEditor({ ...editor, modelsRaw: e.target.value })}
                placeholder="Dualtron Thunder, Dualtron Victor, Dualtron Eagle"
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#0B0C10] border border-white/15 text-sm text-[#F4F4F0]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="ps-summary" className="text-xs font-semibold text-[#E2E8F0]">
                Platform Summary *
              </label>
              <input
                id="ps-summary"
                type="text"
                value={editor.summary}
                onChange={(e) => setEditor({ ...editor, summary: e.target.value })}
                placeholder="Short technical overview of this controller/display family"
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#0B0C10] border border-white/15 text-sm text-[#F4F4F0]"
              />
            </div>
          </div>

          {/* Activation Procedure */}
          <div className="rounded-[16px] bg-[#0B0C10] border border-white/10 p-4 sm:p-5 space-y-4">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-soft">
              HOW TO ENTER P-SETTINGS MENU (ACTIVATION PROCEDURE)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="ps-keycombo" className="text-xs font-semibold text-[#E2E8F0]">
                  Key Combination *
                </label>
                <input
                  id="ps-keycombo"
                  type="text"
                  value={editor.keyCombo}
                  onChange={(e) => setEditor({ ...editor, keyCombo: e.target.value })}
                  placeholder="e.g. Hold MODE for 2–3 seconds"
                  className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#131316] border border-white/15 text-sm text-[#F4F4F0]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ps-pin" className="text-xs font-semibold text-[#E2E8F0]">
                  Default PIN / Passcode (optional)
                </label>
                <input
                  id="ps-pin"
                  type="text"
                  value={editor.pinCode}
                  onChange={(e) => setEditor({ ...editor, pinCode: e.target.value })}
                  placeholder="e.g. 1500 or 2020 (leave blank if none)"
                  className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#131316] border border-white/15 text-sm font-mono text-[#F4F4F0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label htmlFor="ps-entry" className="text-xs font-semibold text-[#E2E8F0]">
                  Entry Steps (1 step per line) *
                </label>
                <textarea
                  id="ps-entry"
                  rows={4}
                  value={editor.entryStepsText}
                  onChange={(e) => setEditor({ ...editor, entryStepsText: e.target.value })}
                  className="w-full p-3 rounded-[10px] bg-[#131316] border border-white/15 text-xs text-[#F4F4F0] leading-relaxed"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ps-nav" className="text-xs font-semibold text-[#E2E8F0]">
                  Navigation Steps (1 step per line)
                </label>
                <textarea
                  id="ps-nav"
                  rows={4}
                  value={editor.navigationStepsText}
                  onChange={(e) => setEditor({ ...editor, navigationStepsText: e.target.value })}
                  className="w-full p-3 rounded-[10px] bg-[#131316] border border-white/15 text-xs text-[#F4F4F0] leading-relaxed"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ps-exit" className="text-xs font-semibold text-[#E2E8F0]">
                  Save &amp; Exit Steps (1 step per line)
                </label>
                <textarea
                  id="ps-exit"
                  rows={4}
                  value={editor.saveExitStepsText}
                  onChange={(e) => setEditor({ ...editor, saveExitStepsText: e.target.value })}
                  className="w-full p-3 rounded-[10px] bg-[#131316] border border-white/15 text-xs text-[#F4F4F0] leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="ps-warning" className="text-xs font-semibold text-[#E2E8F0]">
                Safety / Tech Warning Banner
              </label>
              <input
                id="ps-warning"
                type="text"
                value={editor.safetyWarning}
                onChange={(e) => setEditor({ ...editor, safetyWarning: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] bg-[#131316] border border-white/15 text-sm text-[#F4F4F0]"
              />
            </div>
          </div>

          {/* Interactive P-Codes List Editor */}
          <div className="rounded-[16px] bg-[#0B0C10] border border-white/10 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-soft">
                  INDIVIDUAL P-CODES ({editor.settings.length} / 40)
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Add, edit, reorder, or remove any P-Code entry for this platform.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={codeFilterInEditor}
                    onChange={(e) => setCodeFilterInEditor(e.target.value)}
                    placeholder="Filter P-codes..."
                    aria-label="Filter P-codes inside editor"
                    className="min-h-[34px] pl-8 pr-3 rounded-lg bg-[#131316] border border-white/12 text-xs text-[#F4F4F0] placeholder:text-[#64748B] w-44"
                  />
                </div>
                <button
                  type="button"
                  onClick={addSettingRow}
                  disabled={editor.settings.length >= 40}
                  className="min-h-[34px] px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add P-Code Row
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {visibleEditorRows.map(({ row, index }) => {
                const riskMeta = P_SETTING_RISK_META[row.risk];
                return (
                  <div
                    key={row.rowKey}
                    className="rounded-[12px] bg-[#131316] border border-white/10 p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white bg-white/10 px-2 py-0.5 rounded">
                          {row.code || `#${index + 1}`}
                        </span>
                        <span
                          className={`font-mono text-[10px] px-2 py-0.5 rounded border ${riskMeta.bgClass} ${riskMeta.borderClass} ${riskMeta.textClass}`}
                        >
                          {riskMeta.shortLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSettingRow(index, -1)}
                          disabled={index === 0}
                          title="Move up"
                          aria-label={`Move ${row.code || 'row'} up`}
                          className="p-1.5 rounded-md border border-white/10 hover:bg-white/10 disabled:opacity-30 text-[#CBD5E1] cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSettingRow(index, 1)}
                          disabled={index === editor.settings.length - 1}
                          title="Move down"
                          aria-label={`Move ${row.code || 'row'} down`}
                          className="p-1.5 rounded-md border border-white/10 hover:bg-white/10 disabled:opacity-30 text-[#CBD5E1] cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSettingRow(row.rowKey)}
                          disabled={editor.settings.length <= 1}
                          title="Delete P-Code row"
                          aria-label={`Delete ${row.code || 'row'}`}
                          className="p-1.5 rounded-md border border-rose-400/25 hover:bg-rose-500/20 disabled:opacity-30 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          CODE *
                        </label>
                        <input
                          type="text"
                          value={row.code}
                          onChange={(e) => updateSettingRow(row.rowKey, { code: e.target.value })}
                          placeholder="P01"
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs font-mono text-[#F4F4F0]"
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          SETTING NAME *
                        </label>
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => updateSettingRow(row.rowKey, { name: e.target.value })}
                          placeholder="e.g. Backlight Brightness"
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          RANGE
                        </label>
                        <input
                          type="text"
                          value={row.range}
                          onChange={(e) => updateSettingRow(row.rowKey, { range: e.target.value })}
                          placeholder="0 – 100%"
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          FACTORY DEFAULT
                        </label>
                        <input
                          type="text"
                          value={row.defaultValue}
                          onChange={(e) =>
                            updateSettingRow(row.rowKey, { defaultValue: e.target.value })
                          }
                          placeholder="3"
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
                      <div className="lg:col-span-6">
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          WHAT IT DOES (MEANING) *
                        </label>
                        <input
                          type="text"
                          value={row.meaning}
                          onChange={(e) =>
                            updateSettingRow(row.rowKey, { meaning: e.target.value })
                          }
                          placeholder="Explain what changing this parameter does..."
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
                        />
                      </div>

                      <div className="lg:col-span-4">
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          TECHNICIAN NOTE (OPTIONAL)
                        </label>
                        <input
                          type="text"
                          value={row.note ?? ''}
                          onChange={(e) => updateSettingRow(row.rowKey, { note: e.target.value })}
                          placeholder="Shop tip or warning..."
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
                        />
                      </div>

                      <div className="lg:col-span-2">
                        <label className="block text-[10px] font-mono text-[#94A3B8] mb-1">
                          RISK LEVEL
                        </label>
                        <select
                          value={row.risk}
                          onChange={(e) =>
                            updateSettingRow(row.rowKey, {
                              risk: e.target.value as PSettingRiskLevel,
                            })
                          }
                          className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
                        >
                          {ALL_P_SETTING_RISKS.map((r) => (
                            <option key={r} value={r}>
                              {P_SETTING_RISK_META[r].shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={addSettingRow}
                disabled={editor.settings.length >= 40}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 disabled:opacity-50 text-xs font-semibold text-[#F4F4F0] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Another P-Code
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setEditor(null);
                setValidationErrors({});
              }}
              className="min-h-[40px] px-4 py-2 rounded-[10px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 py-2 rounded-[10px] bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              {saving ? 'Saving to Firestore...' : 'Save P-Settings Profile'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Brand Filters */}
      <div className="rounded-[16px] bg-[#131316] border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedBrand('all')}
            className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              selectedBrand === 'all'
                ? 'bg-[#F4F4F0] text-[#121214]'
                : 'bg-white/5 text-[#A1A1AA] hover:text-white'
            }`}
          >
            All Brands ({combinedProfiles.length})
          </button>
          {brandStats.map((stat) => (
            <button
              key={stat.brand}
              type="button"
              onClick={() => setSelectedBrand(stat.brand)}
              className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                selectedBrand === stat.brand
                  ? 'bg-[#F4F4F0] text-[#121214]'
                  : 'bg-white/5 text-[#A1A1AA] hover:text-white'
              }`}
            >
              {stat.brand} ({stat.profileCount})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter P-Setting profiles by status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as 'all' | PSettingStatus)}
            className="min-h-[36px] px-3 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0]"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published Only</option>
            <option value="draft">Drafts Only</option>
          </select>

          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brand, model, P-code..."
              aria-label="Search P-Settings platforms"
              className="w-full min-h-[36px] pl-9 pr-3 rounded-lg bg-[#0B0C10] border border-white/12 text-xs text-[#F4F4F0] placeholder:text-[#64748B]"
            />
          </div>
        </div>
      </div>

      {/* Platform Cards List */}
      <div className="space-y-3">
        {filteredProfiles.length === 0 ? (
          <div className="rounded-[16px] bg-[#131316] border border-white/10 p-8 text-center space-y-2">
            <Sliders className="w-7 h-7 text-[#64748B] mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#F4F4F0]">No matching P-Settings platforms</p>
            <p className="text-xs text-[#94A3B8]">
              Clear your search filter or click &ldquo;New P-Setting Platform&rdquo; to create one.
            </p>
          </div>
        ) : (
          filteredProfiles.map((profile) => {
            const isSavedInFirestore = firestoreIdSet.has(profile.id);
            const isBuiltIn = STARTER_P_SETTINGS.some((s) => s.id === profile.id);
            const isBusy = busyId === profile.id;

            return (
              <div
                key={profile.id}
                className="rounded-[16px] bg-[#131316] border border-white/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-[#F4F4F0]">
                      {profile.brand}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                        profile.status === 'published'
                          ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-300'
                          : 'bg-amber-500/12 border-amber-400/30 text-amber-300'
                      }`}
                    >
                      {profile.status}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                        isSavedInFirestore
                          ? 'bg-sky-500/10 border-sky-400/25 text-sky-300'
                          : 'bg-white/5 border-white/10 text-[#94A3B8]'
                      }`}
                    >
                      <Database className="w-3 h-3" aria-hidden="true" />
                      {isSavedInFirestore ? 'Saved in Firestore' : 'Built-In Default'}
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8] tabular-nums">
                      {profile.settings.length} P-Codes
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-[#F4F4F0]">
                    {profile.modelFamily}{' '}
                    <span className="text-xs font-normal text-[#94A3B8]">
                      · {profile.displayType}
                    </span>
                  </h3>
                  <p className="text-xs text-[#94A3B8] line-clamp-2">{profile.summary}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#71717A]">
                    <span>Entry: {profile.activationProcedure.keyCombo}</span>
                    {profile.activationProcedure.pinCode && (
                      <span className="text-amber-300">
                        PIN: {profile.activationProcedure.pinCode}
                      </span>
                    )}
                    <span>
                      Codes:{' '}
                      {profile.settings
                        .slice(0, 6)
                        .map((s) => s.code)
                        .join(', ')}
                      {profile.settings.length > 6 ? ` +${profile.settings.length - 6}` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditProfile(profile)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-[9px] bg-[#F4F4F0] hover:bg-white text-[#121214] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit P-Codes
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleStatus(profile)}
                    className="min-h-[36px] px-3 py-1.5 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#E2E8F0] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {profile.status === 'published' ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Hide (Draft)
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Publish
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openDuplicateProfile(profile)}
                    title="Duplicate platform as new"
                    className="min-h-[36px] px-3 py-1.5 rounded-[9px] border border-white/15 hover:bg-white/10 text-xs font-semibold text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Clone
                  </button>

                  {isSavedInFirestore &&
                    (confirmDeleteId === profile.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteProfile(profile)}
                          className="min-h-[36px] px-3 py-1.5 rounded-[9px] bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          {isBuiltIn ? 'Confirm Reset' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-[9px] border border-white/15 text-xs text-[#CBD5E1] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(profile.id)}
                        title={
                          isBuiltIn
                            ? 'Remove custom override and revert to built-in default'
                            : 'Delete platform from Firestore'
                        }
                        className="min-h-[36px] px-2.5 py-1.5 rounded-[9px] border border-rose-400/25 hover:bg-rose-500/15 text-xs font-semibold text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {isBuiltIn ? 'Reset' : 'Delete'}
                      </button>
                    ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
