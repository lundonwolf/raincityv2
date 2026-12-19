import heroScooterImg from '../assets/images/hero_scooter_cockpit_1795691529007.jpg';
import mobileWorkshopVanImg from '../assets/images/mobile_workshop_van_1795691531234.jpg';
import scooterHubBrakeImg from '../assets/images/scooter_hub_brake_detail_1795691530712.jpg';
import {
  HERO_IMAGE_PRESETS,
  sanitizeHeroImageUrl,
  type HeroImagePresetId,
  type HeroImagePresetMeta,
} from './heroImage';

export const HERO_PRESET_ASSET_MAP: Record<HeroImagePresetId, string> = {
  'preset:studio': heroScooterImg,
  'preset:van': mobileWorkshopVanImg,
  'preset:brake': scooterHubBrakeImg,
};

export interface HeroPresetOption extends HeroImagePresetMeta {
  previewSrc: string;
}

export const HERO_PRESET_OPTIONS: HeroPresetOption[] = HERO_IMAGE_PRESETS.map((preset) => ({
  ...preset,
  previewSrc: HERO_PRESET_ASSET_MAP[preset.id],
}));

export const DEFAULT_HERO_IMAGE_SRC = heroScooterImg;

/**
 * Resolves a stored SiteSettings.heroImageUrl value into a renderable browser image src,
 * safely falling back to the default bundled Seattle Studio Scooter photo.
 */
export function resolveHeroImageSrc(heroImageUrl: string | undefined | null): string {
  const clean = sanitizeHeroImageUrl(heroImageUrl ?? '');
  if (!clean) {
    return DEFAULT_HERO_IMAGE_SRC;
  }
  if (clean in HERO_PRESET_ASSET_MAP) {
    return HERO_PRESET_ASSET_MAP[clean as HeroImagePresetId];
  }
  if (clean.startsWith('/src/assets/images/')) {
    if (clean.includes('mobile_workshop_van')) return mobileWorkshopVanImg;
    if (clean.includes('scooter_hub_brake_detail')) return scooterHubBrakeImg;
    return DEFAULT_HERO_IMAGE_SRC;
  }
  return clean;
}

