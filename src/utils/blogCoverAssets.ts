import heroCockpitPhoto from '../assets/images/hero_scooter_cockpit_1795691529007.jpg';
import mobileVanPhoto from '../assets/images/mobile_workshop_van_1795691531234.jpg';
import hubBrakePhoto from '../assets/images/scooter_hub_brake_detail_1795691530712.jpg';
import electricalPhoto from '../assets/images/service_electrical_diagnosis_1795988047967.jpg';
import batteryPhoto from '../assets/images/service_electronics_battery_1795988049996.jpg';
import tirePhoto from '../assets/images/service_tire_tube_labor_1795988049272.jpg';
import overhaulPhoto from '../assets/images/service_comprehensive_overhaul_1795988048200.jpg';
import mobilityPhoto from '../assets/images/service_mobility_scooter_1795988049280.jpg';
import {
  BLOG_COVER_PRESETS,
  isBlogCoverPresetId,
  sanitizeBlogCoverImageUrl,
  type BlogCoverPresetId,
} from './blogUtils';

export const BLOG_COVER_PRESET_SRC: Record<BlogCoverPresetId, string> = {
  'preset:electrical': electricalPhoto,
  'preset:battery': batteryPhoto,
  'preset:tire': tirePhoto,
  'preset:brake': hubBrakePhoto,
  'preset:overhaul': overhaulPhoto,
  'preset:mobility': mobilityPhoto,
  'preset:van': mobileVanPhoto,
  'preset:studio': heroCockpitPhoto,
};

export function resolveBlogCoverImage(
  coverImageUrl: string | undefined,
  coverImageAlt: string | undefined,
  fallbackTitle: string,
): { src: string; alt: string } {
  const clean = sanitizeBlogCoverImageUrl(coverImageUrl ?? '');
  const altFallback = coverImageAlt?.trim() || fallbackTitle;

  if (!clean) {
    return {
      src: electricalPhoto,
      alt: altFallback,
    };
  }

  if (isBlogCoverPresetId(clean)) {
    const presetMeta = BLOG_COVER_PRESETS.find((p) => p.id === clean);
    return {
      src: BLOG_COVER_PRESET_SRC[clean],
      alt: coverImageAlt?.trim() || presetMeta?.defaultAlt || fallbackTitle,
    };
  }

  if (clean.startsWith('/src/assets/images/')) {
    if (clean.includes('battery')) return { src: batteryPhoto, alt: altFallback };
    if (clean.includes('tire')) return { src: tirePhoto, alt: altFallback };
    if (clean.includes('brake')) return { src: hubBrakePhoto, alt: altFallback };
    if (clean.includes('overhaul')) return { src: overhaulPhoto, alt: altFallback };
    if (clean.includes('mobility')) return { src: mobilityPhoto, alt: altFallback };
    if (clean.includes('van')) return { src: mobileVanPhoto, alt: altFallback };
    if (clean.includes('cockpit')) return { src: heroCockpitPhoto, alt: altFallback };
    return { src: electricalPhoto, alt: altFallback };
  }

  return {
    src: clean,
    alt: altFallback,
  };
}
