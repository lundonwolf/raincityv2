import {
  P_SETTINGS_CATALOG,
  type PSettingActivationProcedure,
  type PSettingItem,
  type PSettingModelProfile,
  type PSettingRiskLevel,
} from '../data/pSettingsCatalog.ts';

export { P_SETTINGS_CATALOG };
export type {
  PSettingActivationProcedure,
  PSettingItem,
  PSettingModelProfile,
  PSettingRiskLevel,
};

export type PSettingStatus = 'published' | 'draft';

export interface PSettingRecord extends PSettingModelProfile {
  status: PSettingStatus;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface PSettingDraftInput {
  id?: string;
  brand: string;
  modelFamily: string;
  displayType: string;
  models: string[];
  summary: string;
  activationProcedure: PSettingActivationProcedure;
  settings: PSettingItem[];
  status: PSettingStatus;
  updatedAtLabel?: string;
}

export const ALL_P_SETTING_RISKS: readonly PSettingRiskLevel[] = ['safe', 'caution', 'advanced'];

export const P_SETTING_FIELD_LIMITS = {
  idMax: 80,
  brandMin: 2,
  brandMax: 60,
  modelFamilyMin: 2,
  modelFamilyMax: 100,
  displayTypeMin: 2,
  displayTypeMax: 100,
  modelsMaxCount: 24,
  modelItemMax: 60,
  summaryMin: 8,
  summaryMax: 400,
  keyComboMin: 2,
  keyComboMax: 140,
  pinCodeMax: 40,
  stepsMaxCount: 12,
  stepItemMax: 220,
  safetyWarningMax: 400,
  settingsMinCount: 1,
  settingsMaxCount: 40,
  settingCodeMax: 24,
  settingNameMax: 100,
  settingRangeMax: 140,
  settingDefaultMax: 100,
  settingMeaningMax: 400,
  settingNoteMax: 300,
  updatedAtLabelMax: 40,
} as const;

export const STARTER_P_SETTINGS: readonly PSettingRecord[] = P_SETTINGS_CATALOG.map((profile) => ({
  ...profile,
  models: [...profile.models],
  activationProcedure: {
    ...profile.activationProcedure,
    entrySteps: [...profile.activationProcedure.entrySteps],
    navigationSteps: [...profile.activationProcedure.navigationSteps],
    saveExitSteps: [...profile.activationProcedure.saveExitSteps],
  },
  settings: profile.settings.map((item) => ({ ...item })),
  status: 'published',
}));

export interface PSettingRiskMeta {
  label: string;
  shortLabel: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
}

export const P_SETTING_RISK_META: Record<PSettingRiskLevel, PSettingRiskMeta> = {
  safe: {
    label: 'Safe Rider Preference',
    shortLabel: 'Safe',
    textClass: 'text-emerald-800 dark:text-emerald-300',
    bgClass: 'bg-emerald-500/10',
    borderClass: 'border-emerald-600/25 dark:border-emerald-400/25',
  },
  caution: {
    label: 'Adjust With Care',
    shortLabel: 'Caution',
    textClass: 'text-amber-800 dark:text-amber-300',
    bgClass: 'bg-amber-500/10',
    borderClass: 'border-amber-600/25 dark:border-amber-400/25',
  },
  advanced: {
    label: 'Factory / Tech Spec Only',
    shortLabel: 'Tech Spec',
    textClass: 'text-rose-800 dark:text-rose-300',
    bgClass: 'bg-rose-500/10',
    borderClass: 'border-rose-600/25 dark:border-rose-400/25',
  },
};

export interface PSettingsFilterOptions {
  brand?: string;
  query?: string;
  status?: PSettingStatus | 'all';
}

export interface PSettingsBrandStat {
  brand: string;
  profileCount: number;
  settingCount: number;
}

export function isPSettingRiskLevel(value: unknown): value is PSettingRiskLevel {
  return value === 'safe' || value === 'caution' || value === 'advanced';
}

export function slugifyPSettingId(brand: string, modelFamily: string): string {
  const raw = `${brand}-${modelFamily}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, P_SETTING_FIELD_LIMITS.idMax);
  return raw.length >= 2 ? raw : 'p-setting-profile';
}

export function sanitizePSettingId(rawId: string | undefined, brand: string, modelFamily: string): string {
  const cleaned = (rawId ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, P_SETTING_FIELD_LIMITS.idMax);
  if (cleaned.length >= 2) return cleaned;
  return slugifyPSettingId(brand, modelFamily);
}

export function suggestNextPSettingCode(settings: readonly PSettingItem[]): string {
  let maxNum = -1;
  for (const item of settings) {
    const m = /^P0*(\d+)$/i.exec(item.code.trim());
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  const next = maxNum + 1;
  return `P${String(next).padStart(2, '0')}`;
}

export function sortPSettingProfiles<T extends PSettingModelProfile>(profiles: readonly T[]): T[] {
  return [...profiles].sort((a, b) => {
    const brandCmp = a.brand.localeCompare(b.brand, undefined, { sensitivity: 'base' });
    if (brandCmp !== 0) return brandCmp;
    return a.modelFamily.localeCompare(b.modelFamily, undefined, { sensitivity: 'base' });
  });
}

/**
 * Merges Firestore P-Setting profiles over the built-in starter catalog.
 * Firestore profiles override built-in profiles with the same `id`, and new Firestore profiles are appended.
 */
export function mergePSettingsCatalog(
  firestoreProfiles: readonly PSettingRecord[],
  starters: readonly PSettingRecord[] = STARTER_P_SETTINGS,
  options: { publishedOnly?: boolean } = {},
): PSettingRecord[] {
  const publishedOnly = options.publishedOnly ?? true;
  const byId = new Map<string, PSettingRecord>();
  for (const starter of starters) {
    byId.set(starter.id, starter);
  }
  for (const profile of firestoreProfiles) {
    byId.set(profile.id, profile);
  }
  const merged = Array.from(byId.values()).filter((p) =>
    publishedOnly ? p.status === 'published' : true,
  );
  return sortPSettingProfiles(merged);
}

function cleanStringList(items: readonly string[], maxCount: number, maxLen: number): string[] {
  return items
    .map((s) => String(s ?? '').trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxCount);
}

export function validatePSettingDraft(draft: PSettingDraftInput): {
  valid: boolean;
  errors: Record<string, string>;
  normalized?: PSettingRecord;
} {
  const errors: Record<string, string> = {};

  const brand = (draft.brand ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.brandMax);
  if (brand.length < P_SETTING_FIELD_LIMITS.brandMin) {
    errors.brand = `Brand must be at least ${P_SETTING_FIELD_LIMITS.brandMin} characters.`;
  }

  const modelFamily = (draft.modelFamily ?? '')
    .trim()
    .slice(0, P_SETTING_FIELD_LIMITS.modelFamilyMax);
  if (modelFamily.length < P_SETTING_FIELD_LIMITS.modelFamilyMin) {
    errors.modelFamily = `Model family must be at least ${P_SETTING_FIELD_LIMITS.modelFamilyMin} characters.`;
  }

  const displayType = (draft.displayType ?? '')
    .trim()
    .slice(0, P_SETTING_FIELD_LIMITS.displayTypeMax);
  if (displayType.length < P_SETTING_FIELD_LIMITS.displayTypeMin) {
    errors.displayType = `Display type must be at least ${P_SETTING_FIELD_LIMITS.displayTypeMin} characters.`;
  }

  const summary = (draft.summary ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.summaryMax);
  if (summary.length < P_SETTING_FIELD_LIMITS.summaryMin) {
    errors.summary = `Summary must be at least ${P_SETTING_FIELD_LIMITS.summaryMin} characters.`;
  }

  const models = cleanStringList(
    Array.isArray(draft.models) ? draft.models : [],
    P_SETTING_FIELD_LIMITS.modelsMaxCount,
    P_SETTING_FIELD_LIMITS.modelItemMax,
  );

  const proc = draft.activationProcedure ?? {
    keyCombo: '',
    entrySteps: [],
    navigationSteps: [],
    saveExitSteps: [],
    safetyWarning: '',
  };

  const keyCombo = (proc.keyCombo ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.keyComboMax);
  if (keyCombo.length < P_SETTING_FIELD_LIMITS.keyComboMin) {
    errors.keyCombo = 'Activation key combination is required.';
  }

  const pinCode = (proc.pinCode ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.pinCodeMax);
  const entrySteps = cleanStringList(
    Array.isArray(proc.entrySteps) ? proc.entrySteps : [],
    P_SETTING_FIELD_LIMITS.stepsMaxCount,
    P_SETTING_FIELD_LIMITS.stepItemMax,
  );
  if (entrySteps.length === 0) {
    errors.entrySteps = 'Add at least one step for entering the P-Settings menu.';
  }

  const navigationSteps = cleanStringList(
    Array.isArray(proc.navigationSteps) ? proc.navigationSteps : [],
    P_SETTING_FIELD_LIMITS.stepsMaxCount,
    P_SETTING_FIELD_LIMITS.stepItemMax,
  );
  const saveExitSteps = cleanStringList(
    Array.isArray(proc.saveExitSteps) ? proc.saveExitSteps : [],
    P_SETTING_FIELD_LIMITS.stepsMaxCount,
    P_SETTING_FIELD_LIMITS.stepItemMax,
  );
  const safetyWarning = (proc.safetyWarning ?? '')
    .trim()
    .slice(0, P_SETTING_FIELD_LIMITS.safetyWarningMax);

  const rawSettings = Array.isArray(draft.settings) ? draft.settings : [];
  const normalizedSettings: PSettingItem[] = [];
  for (let i = 0; i < Math.min(rawSettings.length, P_SETTING_FIELD_LIMITS.settingsMaxCount); i += 1) {
    const item = rawSettings[i];
    const code = String(item?.code ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.settingCodeMax);
    const name = String(item?.name ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.settingNameMax);
    const range = String(item?.range ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.settingRangeMax);
    const defaultValue = String(item?.defaultValue ?? '')
      .trim()
      .slice(0, P_SETTING_FIELD_LIMITS.settingDefaultMax);
    const meaning = String(item?.meaning ?? '')
      .trim()
      .slice(0, P_SETTING_FIELD_LIMITS.settingMeaningMax);
    const note = String(item?.note ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.settingNoteMax);
    const risk: PSettingRiskLevel = isPSettingRiskLevel(item?.risk) ? item.risk : 'caution';

    if (!code && !name && !meaning) {
      continue;
    }
    if (!code || !name || !meaning) {
      errors.settings = `P-Code row #${i + 1} needs a Code (e.g. P01), Name, and Meaning.`;
      break;
    }
    const cleanItem: PSettingItem = {
      code,
      name,
      range: range || 'Varies by model',
      defaultValue: defaultValue || 'Factory default',
      meaning,
      risk,
    };
    if (note) {
      cleanItem.note = note;
    }
    normalizedSettings.push(cleanItem);
  }

  if (!errors.settings && normalizedSettings.length < P_SETTING_FIELD_LIMITS.settingsMinCount) {
    errors.settings = 'Add at least one P-Code setting row (e.g. P00 or P01).';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const id = sanitizePSettingId(draft.id, brand, modelFamily);
  const status: PSettingStatus = draft.status === 'draft' ? 'draft' : 'published';
  const todayLabel = new Date().toISOString().slice(0, 10);
  const updatedAtLabel =
    (draft.updatedAtLabel ?? '').trim().slice(0, P_SETTING_FIELD_LIMITS.updatedAtLabelMax) ||
    todayLabel;

  const activationProcedure: PSettingActivationProcedure = {
    keyCombo,
    entrySteps,
    navigationSteps: navigationSteps.length > 0 ? navigationSteps : ['Use +/- buttons to adjust value'],
    saveExitSteps: saveExitSteps.length > 0 ? saveExitSteps : ['Hold Mode or wait 10 seconds to save'],
    safetyWarning:
      safetyWarning || 'Record factory defaults before changing voltage, wheel, or magnet parameters.',
  };
  if (pinCode) {
    activationProcedure.pinCode = pinCode;
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      id,
      brand,
      modelFamily,
      displayType,
      models: models.length > 0 ? models : [modelFamily],
      summary,
      updatedAtLabel,
      activationProcedure,
      settings: normalizedSettings,
      status,
    },
  };
}

export function getPSettingsBrandStats(
  profiles: readonly PSettingModelProfile[] = P_SETTINGS_CATALOG,
): PSettingsBrandStat[] {
  const map = new Map<string, PSettingsBrandStat>();
  for (const profile of profiles) {
    const existing = map.get(profile.brand);
    if (existing) {
      existing.profileCount += 1;
      existing.settingCount += profile.settings.length;
    } else {
      map.set(profile.brand, {
        brand: profile.brand,
        profileCount: 1,
        settingCount: profile.settings.length,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.brand.localeCompare(b.brand));
}

export function filterPSettingsProfiles<T extends PSettingModelProfile>(
  profiles: readonly T[] = P_SETTINGS_CATALOG as unknown as readonly T[],
  options: PSettingsFilterOptions = {},
): T[] {
  const { brand = 'all', query = '', status = 'all' } = options;
  const q = query.trim().toLowerCase();

  return profiles.filter((profile) => {
    if (status !== 'all' && 'status' in profile) {
      const recStatus = (profile as unknown as PSettingRecord).status;
      if (recStatus !== status) return false;
    }
    if (brand !== 'all' && profile.brand.toLowerCase() !== brand.toLowerCase()) {
      return false;
    }
    if (!q) return true;

    const haystack = [
      profile.brand,
      profile.modelFamily,
      profile.displayType,
      profile.summary,
      profile.activationProcedure.keyCombo,
      profile.activationProcedure.pinCode ?? '',
      ...profile.models,
      ...profile.settings.flatMap((s) => [s.code, s.name, s.meaning, s.defaultValue, s.note ?? '']),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });
}

export function filterModelPSettingItems(
  settings: readonly PSettingItem[],
  query: string,
): PSettingItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...settings];
  return settings.filter((item) => {
    const haystack = [
      item.code,
      item.name,
      item.range,
      item.defaultValue,
      item.meaning,
      item.note ?? '',
      P_SETTING_RISK_META[item.risk].label,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function getTotalPSettingCodeCount(
  profiles: readonly PSettingModelProfile[] = P_SETTINGS_CATALOG,
): number {
  return profiles.reduce((sum, p) => sum + p.settings.length, 0);
}
