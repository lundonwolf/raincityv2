import {
  P_SETTINGS_CATALOG,
  type PSettingItem,
  type PSettingModelProfile,
  type PSettingRiskLevel,
} from '../data/pSettingsCatalog';

export { P_SETTINGS_CATALOG };
export type { PSettingItem, PSettingModelProfile, PSettingRiskLevel };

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
    textClass: 'text-emerald-300',
    bgClass: 'bg-emerald-500/10',
    borderClass: 'border-emerald-400/25',
  },
  caution: {
    label: 'Adjust With Care',
    shortLabel: 'Caution',
    textClass: 'text-amber-300',
    bgClass: 'bg-amber-500/10',
    borderClass: 'border-amber-400/25',
  },
  advanced: {
    label: 'Factory / Tech Spec Only',
    shortLabel: 'Tech Spec',
    textClass: 'text-rose-300',
    bgClass: 'bg-rose-500/10',
    borderClass: 'border-rose-400/25',
  },
};

export interface PSettingsFilterOptions {
  brand?: string;
  query?: string;
}

export interface PSettingsBrandStat {
  brand: string;
  profileCount: number;
  settingCount: number;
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

export function filterPSettingsProfiles(
  profiles: readonly PSettingModelProfile[] = P_SETTINGS_CATALOG,
  options: PSettingsFilterOptions = {},
): PSettingModelProfile[] {
  const { brand = 'all', query = '' } = options;
  const q = query.trim().toLowerCase();

  return profiles.filter((profile) => {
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
