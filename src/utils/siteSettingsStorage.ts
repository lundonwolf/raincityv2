import {
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
} from '../data/scooterData';
import {
  normalizeBlackoutDates,
  normalizeBookingLeadDays,
  normalizeOperatingDays,
} from './bookingDates';
import { MAX_HERO_IMAGE_ALT_LEN, sanitizeHeroImageUrl } from './heroImage';
import {
  DEFAULT_DESIGN_PRESET_ID,
  resolveDefaultPresetIdForPalette,
  resolveLayoutArchitectureId,
  sanitizeDesignPresetId,
  type LayoutArchitectureId,
} from './designPresets';
import {
  DEFAULT_THEME_CUSTOMIZATION,
  DEFAULT_THEME_PALETTE_ID,
  isLightThemePaletteId,
  normalizeThemeCustomization,
  resolveThemePaletteId,
  type ThemeCornerRadius,
  type ThemeGlowIntensity,
  type ThemePaletteId,
  type ThemeSurfaceContrast,
} from './themePalettes';
import {
  normalizeTypographySettings,
  type TypographySettings,
} from './typographySettings';

export const SITE_SETTINGS_DOC_IDS = [
  'main',
  'availability',
  'homePricing',
  'reviewsPolicies',
  'typography',
] as const;

export type SiteSettingsDocId = (typeof SITE_SETTINGS_DOC_IDS)[number];

export interface SiteSettingsMainPayload {
  businessName: string;
  tagline: string;
  phoneDisplay: string;
  email: string;
  hoursShort: string;
  hourlyRate: number;
  dispatchPolicyNote: string;
  warrantyDays: number;
  announcement: string;
  maintenanceMode: boolean;
  maintenanceHeadline: string;
  maintenanceMessage: string;
  maintenanceReturnNote: string;
  maintenanceShowContact: boolean;
  googlePlaceId: string;
  footerNote: string;
  layoutArchitecture: LayoutArchitectureId;
  activeDesignPresetId: string;
  colorPalette: ThemePaletteId;
  themeAccentOverride: string;
  themeEcoOverride: string;
  themeSurfaceContrast: ThemeSurfaceContrast;
  themeCornerRadius: ThemeCornerRadius;
  themeGlowIntensity: ThemeGlowIntensity;
  themeSchemaVersion: number;
}

export interface SiteSettingsAvailabilityPayload {
  bookingHeadline: string;
  bookingIntro: string;
  bookingSubmitLabel: string;
  bookingNoUpfrontNote: string;
  operatingDays: SiteSettings['operatingDays'];
  bookingTimeSlots: string[];
  blackoutDates: string[];
  blackoutNotice: string;
  bookingLeadDays: number;
  aiCustomInstructions: string;
}

export interface SiteSettingsHomePricingPayload {
  heroEyebrow: string;
  heroHeadline: string;
  heroSubcopy: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  homeCardTitles: string[];
  homeCardDescriptions: string[];
  homeCardCtas: string[];
  studioKicker: string;
  studioHeadline: string;
  heroImageUrl: string;
  heroImageAlt: string;
  pricingEyebrow: string;
  pricingHeadline: string;
  pricingIntro: string;
  standupHourlyItems: string[];
  mobilityHourlyItems: string[];
  estimateRules: string[];
}

export interface SiteSettingsReviewsPoliciesPayload {
  reviewsEyebrow: string;
  reviewsHeadline: string;
  reviewsIntro: string;
  reviewsWidgetKicker: string;
  reviewsWidgetHeading: string;
  supportedBrands: string[];
  policyEffectiveDate: string;
  warrantyHighlightNote: string;
  warrantyCoveredItems: string[];
  warrantyExcludedItems: string[];
  warrantyPartsNote: string;
  warrantyBatteriesNote: string;
  termsScopeNote: string;
  privacyIntroNote: string;
}

export type SiteSettingsTypographyPayload = TypographySettings;

export interface PartitionedSiteSettings {
  main: SiteSettingsMainPayload;
  availability: SiteSettingsAvailabilityPayload;
  homePricing: SiteSettingsHomePricingPayload;
  reviewsPolicies: SiteSettingsReviewsPoliciesPayload;
  typography: SiteSettingsTypographyPayload;
}

export function trimStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function trimRequiredStr(
  value: string | undefined | null,
  minLen: number,
  maxLen: number,
  fallback: string,
): string {
  const cleaned = trimStr(typeof value === 'string' ? value : '', maxLen);
  if (cleaned.length < minLen) {
    return trimStr(fallback, maxLen);
  }
  return cleaned;
}

export function clampFiniteNumber(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, parsed));
}

function readOptionalString(val: unknown, fallback: string): string {
  return typeof val === 'string' ? val : fallback;
}

function readOptionalNonEmptyString(val: unknown, fallback: string): string {
  return typeof val === 'string' && val.trim().length > 0 ? val : fallback;
}

function sanitizeStringList(
  val: unknown,
  maxItems: number,
  maxItemLen: number,
  fallback: string[],
  allowEmpty = false,
): string[] {
  if (!Array.isArray(val)) return [...fallback];
  const cleaned = val
    .map((item) => trimStr(String(item ?? ''), maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
  if (cleaned.length === 0 && !allowEmpty) return [...fallback];
  return cleaned;
}

function sanitizeFixedLengthList(
  val: unknown,
  length: number,
  maxItemLen: number,
  fallback: string[],
): string[] {
  const source = Array.isArray(val) ? val : [];
  return Array.from({ length }, (_, idx) => {
    const candidate = trimStr(String(source[idx] ?? ''), maxItemLen);
    return candidate || fallback[idx] || '';
  });
}

function pickField(
  primary: Record<string, unknown> | null | undefined,
  legacyMain: Record<string, unknown> | null | undefined,
  key: string,
): unknown {
  if (primary && key in primary && primary[key] !== undefined) {
    return primary[key];
  }
  if (legacyMain && key in legacyMain && legacyMain[key] !== undefined) {
    return legacyMain[key];
  }
  return undefined;
}

export function partitionSiteSettingsForFirestore(
  settings: SiteSettings,
): PartitionedSiteSettings {
  const cleanPlaceId = (settings.googlePlaceId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 128);

  return {
    main: {
      businessName: trimRequiredStr(
        settings.businessName,
        2,
        80,
        DEFAULT_SITE_SETTINGS.businessName,
      ),
      tagline: trimRequiredStr(settings.tagline, 4, 180, DEFAULT_SITE_SETTINGS.tagline),
      phoneDisplay: trimRequiredStr(
        settings.phoneDisplay,
        7,
        32,
        DEFAULT_SITE_SETTINGS.phoneDisplay,
      ),
      email: trimRequiredStr(settings.email, 5, 120, DEFAULT_SITE_SETTINGS.email),
      hoursShort: trimRequiredStr(settings.hoursShort, 4, 100, DEFAULT_SITE_SETTINGS.hoursShort),
      hourlyRate: clampFiniteNumber(settings.hourlyRate, 0, 500, DEFAULT_SITE_SETTINGS.hourlyRate),
      dispatchPolicyNote: trimRequiredStr(
        settings.dispatchPolicyNote,
        4,
        240,
        DEFAULT_SITE_SETTINGS.dispatchPolicyNote,
      ),
      warrantyDays: clampFiniteNumber(
        settings.warrantyDays,
        0,
        365,
        DEFAULT_SITE_SETTINGS.warrantyDays,
      ),
      announcement: trimStr(settings.announcement || '', 240),
      maintenanceMode: Boolean(settings.maintenanceMode),
      maintenanceHeadline: trimStr(settings.maintenanceHeadline || '', 140),
      maintenanceMessage: trimStr(settings.maintenanceMessage || '', 1000),
      maintenanceReturnNote: trimStr(settings.maintenanceReturnNote || '', 180),
      maintenanceShowContact: settings.maintenanceShowContact !== false,
      googlePlaceId: cleanPlaceId,
      footerNote: trimStr(settings.footerNote || '', 240),
      layoutArchitecture: resolveLayoutArchitectureId(
        settings.layoutArchitecture,
        settings.colorPalette,
      ),
      activeDesignPresetId: sanitizeDesignPresetId(
        settings.activeDesignPresetId,
        DEFAULT_DESIGN_PRESET_ID,
      ),
      colorPalette: resolveThemePaletteId(settings.colorPalette),
      themeAccentOverride: normalizeThemeCustomization(settings.themeCustomization).accentOverride,
      themeEcoOverride: normalizeThemeCustomization(settings.themeCustomization).ecoOverride,
      themeSurfaceContrast: normalizeThemeCustomization(settings.themeCustomization).surfaceContrast,
      themeCornerRadius: normalizeThemeCustomization(settings.themeCustomization).cornerRadius,
      themeGlowIntensity: normalizeThemeCustomization(settings.themeCustomization).glowIntensity,
      themeSchemaVersion: 2,
    },
    availability: {
      bookingHeadline: trimRequiredStr(
        settings.bookingHeadline,
        1,
        140,
        DEFAULT_SITE_SETTINGS.bookingHeadline,
      ),
      bookingIntro: trimRequiredStr(
        settings.bookingIntro,
        1,
        360,
        DEFAULT_SITE_SETTINGS.bookingIntro,
      ),
      bookingSubmitLabel: trimRequiredStr(
        settings.bookingSubmitLabel,
        1,
        60,
        DEFAULT_SITE_SETTINGS.bookingSubmitLabel,
      ),
      bookingNoUpfrontNote: trimRequiredStr(
        settings.bookingNoUpfrontNote,
        1,
        240,
        DEFAULT_SITE_SETTINGS.bookingNoUpfrontNote,
      ),
      operatingDays: normalizeOperatingDays(settings.operatingDays),
      bookingTimeSlots: sanitizeStringList(
        settings.bookingTimeSlots,
        12,
        40,
        DEFAULT_SITE_SETTINGS.bookingTimeSlots,
      ),
      blackoutDates: normalizeBlackoutDates(settings.blackoutDates),
      blackoutNotice: trimRequiredStr(
        settings.blackoutNotice,
        1,
        200,
        DEFAULT_SITE_SETTINGS.blackoutNotice,
      ),
      bookingLeadDays: normalizeBookingLeadDays(
        settings.bookingLeadDays,
        DEFAULT_SITE_SETTINGS.bookingLeadDays,
      ),
      aiCustomInstructions: trimStr(settings.aiCustomInstructions || '', 1500),
    },
    homePricing: {
      heroEyebrow: trimRequiredStr(
        settings.heroEyebrow,
        1,
        80,
        DEFAULT_SITE_SETTINGS.heroEyebrow,
      ),
      heroHeadline: trimRequiredStr(
        settings.heroHeadline,
        1,
        160,
        DEFAULT_SITE_SETTINGS.heroHeadline,
      ),
      heroSubcopy: trimRequiredStr(
        settings.heroSubcopy,
        1,
        360,
        DEFAULT_SITE_SETTINGS.heroSubcopy,
      ),
      heroPrimaryCta: trimRequiredStr(
        settings.heroPrimaryCta,
        1,
        50,
        DEFAULT_SITE_SETTINGS.heroPrimaryCta,
      ),
      heroSecondaryCta: trimRequiredStr(
        settings.heroSecondaryCta,
        1,
        50,
        DEFAULT_SITE_SETTINGS.heroSecondaryCta,
      ),
      homeCardTitles: sanitizeFixedLengthList(
        settings.homeCardTitles,
        4,
        60,
        DEFAULT_SITE_SETTINGS.homeCardTitles,
      ),
      homeCardDescriptions: sanitizeFixedLengthList(
        settings.homeCardDescriptions,
        4,
        200,
        DEFAULT_SITE_SETTINGS.homeCardDescriptions,
      ),
      homeCardCtas: sanitizeFixedLengthList(
        settings.homeCardCtas,
        4,
        40,
        DEFAULT_SITE_SETTINGS.homeCardCtas,
      ),
      studioKicker: trimRequiredStr(
        settings.studioKicker,
        1,
        80,
        DEFAULT_SITE_SETTINGS.studioKicker,
      ),
      studioHeadline: trimRequiredStr(
        settings.studioHeadline,
        1,
        160,
        DEFAULT_SITE_SETTINGS.studioHeadline,
      ),
      heroImageUrl: sanitizeHeroImageUrl(settings.heroImageUrl),
      heroImageAlt: trimRequiredStr(
        settings.heroImageAlt,
        1,
        MAX_HERO_IMAGE_ALT_LEN,
        DEFAULT_SITE_SETTINGS.heroImageAlt,
      ),
      pricingEyebrow: trimRequiredStr(
        settings.pricingEyebrow,
        1,
        100,
        DEFAULT_SITE_SETTINGS.pricingEyebrow,
      ),
      pricingHeadline: trimRequiredStr(
        settings.pricingHeadline,
        1,
        140,
        DEFAULT_SITE_SETTINGS.pricingHeadline,
      ),
      pricingIntro: trimRequiredStr(
        settings.pricingIntro,
        1,
        360,
        DEFAULT_SITE_SETTINGS.pricingIntro,
      ),
      standupHourlyItems: sanitizeStringList(
        settings.standupHourlyItems,
        16,
        160,
        DEFAULT_SITE_SETTINGS.standupHourlyItems,
      ),
      mobilityHourlyItems: sanitizeStringList(
        settings.mobilityHourlyItems,
        16,
        160,
        DEFAULT_SITE_SETTINGS.mobilityHourlyItems,
      ),
      estimateRules: sanitizeStringList(
        settings.estimateRules,
        16,
        240,
        DEFAULT_SITE_SETTINGS.estimateRules,
      ),
    },
    reviewsPolicies: {
      reviewsEyebrow: trimRequiredStr(
        settings.reviewsEyebrow,
        1,
        100,
        DEFAULT_SITE_SETTINGS.reviewsEyebrow,
      ),
      reviewsHeadline: trimRequiredStr(
        settings.reviewsHeadline,
        1,
        140,
        DEFAULT_SITE_SETTINGS.reviewsHeadline,
      ),
      reviewsIntro: trimRequiredStr(
        settings.reviewsIntro,
        1,
        360,
        DEFAULT_SITE_SETTINGS.reviewsIntro,
      ),
      reviewsWidgetKicker: trimRequiredStr(
        settings.reviewsWidgetKicker,
        1,
        80,
        DEFAULT_SITE_SETTINGS.reviewsWidgetKicker,
      ),
      reviewsWidgetHeading: trimRequiredStr(
        settings.reviewsWidgetHeading,
        1,
        120,
        DEFAULT_SITE_SETTINGS.reviewsWidgetHeading,
      ),
      supportedBrands: sanitizeStringList(
        settings.supportedBrands,
        30,
        60,
        DEFAULT_SITE_SETTINGS.supportedBrands,
      ),
      policyEffectiveDate: trimRequiredStr(
        settings.policyEffectiveDate,
        1,
        60,
        DEFAULT_SITE_SETTINGS.policyEffectiveDate,
      ),
      warrantyHighlightNote: trimRequiredStr(
        settings.warrantyHighlightNote,
        1,
        600,
        DEFAULT_SITE_SETTINGS.warrantyHighlightNote,
      ),
      warrantyCoveredItems: sanitizeStringList(
        settings.warrantyCoveredItems,
        12,
        180,
        DEFAULT_SITE_SETTINGS.warrantyCoveredItems,
      ),
      warrantyExcludedItems: sanitizeStringList(
        settings.warrantyExcludedItems,
        12,
        180,
        DEFAULT_SITE_SETTINGS.warrantyExcludedItems,
      ),
      warrantyPartsNote: trimRequiredStr(
        settings.warrantyPartsNote,
        1,
        600,
        DEFAULT_SITE_SETTINGS.warrantyPartsNote,
      ),
      warrantyBatteriesNote: trimRequiredStr(
        settings.warrantyBatteriesNote,
        1,
        600,
        DEFAULT_SITE_SETTINGS.warrantyBatteriesNote,
      ),
      termsScopeNote: trimRequiredStr(
        settings.termsScopeNote,
        1,
        600,
        DEFAULT_SITE_SETTINGS.termsScopeNote,
      ),
      privacyIntroNote: trimRequiredStr(
        settings.privacyIntroNote,
        1,
        600,
        DEFAULT_SITE_SETTINGS.privacyIntroNote,
      ),
    },
    typography: normalizeTypographySettings(settings.typography),
  };
}

export function stripLegacyTravelFeeText(text: string): string {
  const cleaned = text
    // Trailing clauses first: "; no dispatch or travel fees.", "—with zero travel or dispatch fees.", "· Zero Travel Charges", "with $0 travel fees."
    .replace(
      /\s*([;·—–-]+\s*(?:with\s+)?|\bwith\s+)(?:no|zero|\$0(?:\.00)?)\s+(?:seattle\s+|doorstep\s+|mobile\s+)?(?:dispatch|travel)(?:\s*(?:\/|or|&)\s*(?:dispatch|travel))?\s*(?:fees?|charges?)(\.?)/gi,
      (_match, sep: string, period: string) =>
        period && !sep.trim().startsWith('·') ? '.' : '',
    )
    // Whole sentences like "There are no dispatch or travel fees." or "No dispatch or travel fees."
    .replace(
      /(?:^|\s*)(?:there\s+are\s+)?(?:no|zero|\$0(?:\.00)?)\s+(?:seattle\s+|doorstep\s+|mobile\s+)?(?:dispatch|travel)(?:\s*(?:\/|or|&)\s*(?:dispatch|travel))?\s*(?:fees?|charges?)\.?/gi,
      '',
    )
    .replace(/\s*;\s*\./g, '.')
    .replace(/\s*;\s*$/g, '.')
    .replace(/\s*[·—–-]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (cleaned === '.' || cleaned === ',' || cleaned === ';' || cleaned === '·') {
    return '';
  }
  return cleaned;
}

export function mergeSiteSettingsDocs(docs: {
  main?: Record<string, unknown> | null;
  availability?: Record<string, unknown> | null;
  homePricing?: Record<string, unknown> | null;
  reviewsPolicies?: Record<string, unknown> | null;
  typography?: Record<string, unknown> | null;
}): SiteSettings {
  const m = docs.main ?? null;
  const a = docs.availability ?? null;
  const hp = docs.homePricing ?? null;
  const rp = docs.reviewsPolicies ?? null;
  const ty = docs.typography ?? null;

  const operatingDaysRaw = pickField(a, m, 'operatingDays');
  const blackoutDatesRaw = pickField(a, m, 'blackoutDates');

  return {
    businessName: readOptionalNonEmptyString(
      m?.businessName,
      DEFAULT_SITE_SETTINGS.businessName,
    ),
    tagline: readOptionalNonEmptyString(m?.tagline, DEFAULT_SITE_SETTINGS.tagline),
    phoneDisplay: readOptionalNonEmptyString(
      m?.phoneDisplay,
      DEFAULT_SITE_SETTINGS.phoneDisplay,
    ),
    email: readOptionalNonEmptyString(m?.email, DEFAULT_SITE_SETTINGS.email),
    hoursShort: readOptionalNonEmptyString(m?.hoursShort, DEFAULT_SITE_SETTINGS.hoursShort),
    hourlyRate:
      typeof m?.hourlyRate === 'number' ? m.hourlyRate : DEFAULT_SITE_SETTINGS.hourlyRate,
    dispatchPolicyNote: (() => {
      const cleaned = stripLegacyTravelFeeText(
        readOptionalNonEmptyString(
          m?.dispatchPolicyNote,
          DEFAULT_SITE_SETTINGS.dispatchPolicyNote,
        ),
      );
      return cleaned || DEFAULT_SITE_SETTINGS.dispatchPolicyNote;
    })(),
    warrantyDays:
      typeof m?.warrantyDays === 'number' ? m.warrantyDays : DEFAULT_SITE_SETTINGS.warrantyDays,
    announcement: readOptionalString(m?.announcement, ''),
    maintenanceMode: Boolean(m?.maintenanceMode),
    maintenanceHeadline: readOptionalString(
      m?.maintenanceHeadline,
      DEFAULT_SITE_SETTINGS.maintenanceHeadline,
    ),
    maintenanceMessage: readOptionalString(
      m?.maintenanceMessage,
      DEFAULT_SITE_SETTINGS.maintenanceMessage,
    ),
    maintenanceReturnNote: readOptionalString(m?.maintenanceReturnNote, ''),
    maintenanceShowContact:
      typeof m?.maintenanceShowContact === 'boolean'
        ? m.maintenanceShowContact
        : DEFAULT_SITE_SETTINGS.maintenanceShowContact,
    googlePlaceId: readOptionalString(m?.googlePlaceId, ''),
    footerNote: readOptionalString(m?.footerNote, ''),
    layoutArchitecture:
      m?.themeSchemaVersion === 2 || isLightThemePaletteId(m?.colorPalette)
        ? resolveLayoutArchitectureId(m?.layoutArchitecture, m?.colorPalette)
        : DEFAULT_SITE_SETTINGS.layoutArchitecture,
    activeDesignPresetId:
      m?.themeSchemaVersion === 2 || isLightThemePaletteId(m?.colorPalette)
        ? sanitizeDesignPresetId(
            m?.activeDesignPresetId,
            resolveDefaultPresetIdForPalette(m?.colorPalette),
          )
        : DEFAULT_DESIGN_PRESET_ID,
    colorPalette:
      m?.themeSchemaVersion === 2 || isLightThemePaletteId(m?.colorPalette)
        ? resolveThemePaletteId(m?.colorPalette)
        : DEFAULT_THEME_PALETTE_ID,
    themeCustomization:
      m?.themeSchemaVersion === 2 || isLightThemePaletteId(m?.colorPalette)
        ? normalizeThemeCustomization({
            accentOverride: m?.themeAccentOverride,
            ecoOverride: m?.themeEcoOverride,
            surfaceContrast: m?.themeSurfaceContrast,
            cornerRadius: m?.themeCornerRadius,
            glowIntensity: m?.themeGlowIntensity,
          })
        : { ...DEFAULT_THEME_CUSTOMIZATION },
    typography:
      m?.themeSchemaVersion !== 2 &&
      ty?.h1Font === 'oxanium' &&
      ty?.timeFont === 'doto' &&
      ty?.brandFont === 'doto'
        ? normalizeTypographySettings(null)
        : normalizeTypographySettings(ty),

    heroEyebrow: readOptionalNonEmptyString(
      pickField(hp, m, 'heroEyebrow'),
      DEFAULT_SITE_SETTINGS.heroEyebrow,
    ),
    heroHeadline: readOptionalNonEmptyString(
      pickField(hp, m, 'heroHeadline'),
      DEFAULT_SITE_SETTINGS.heroHeadline,
    ),
    heroSubcopy:
      stripLegacyTravelFeeText(
        readOptionalNonEmptyString(
          pickField(hp, m, 'heroSubcopy'),
          DEFAULT_SITE_SETTINGS.heroSubcopy,
        ),
      ) || DEFAULT_SITE_SETTINGS.heroSubcopy,
    heroPrimaryCta: readOptionalNonEmptyString(
      pickField(hp, m, 'heroPrimaryCta'),
      DEFAULT_SITE_SETTINGS.heroPrimaryCta,
    ),
    heroSecondaryCta: readOptionalNonEmptyString(
      pickField(hp, m, 'heroSecondaryCta'),
      DEFAULT_SITE_SETTINGS.heroSecondaryCta,
    ),
    homeCardTitles: sanitizeFixedLengthList(
      pickField(hp, m, 'homeCardTitles'),
      4,
      60,
      DEFAULT_SITE_SETTINGS.homeCardTitles,
    ),
    homeCardDescriptions: sanitizeFixedLengthList(
      pickField(hp, m, 'homeCardDescriptions'),
      4,
      200,
      DEFAULT_SITE_SETTINGS.homeCardDescriptions,
    ).map((desc, idx) => stripLegacyTravelFeeText(desc) || DEFAULT_SITE_SETTINGS.homeCardDescriptions[idx]),
    homeCardCtas: sanitizeFixedLengthList(
      pickField(hp, m, 'homeCardCtas'),
      4,
      40,
      DEFAULT_SITE_SETTINGS.homeCardCtas,
    ),
    studioKicker: readOptionalNonEmptyString(
      pickField(hp, m, 'studioKicker'),
      DEFAULT_SITE_SETTINGS.studioKicker,
    ),
    studioHeadline: readOptionalNonEmptyString(
      pickField(hp, m, 'studioHeadline'),
      DEFAULT_SITE_SETTINGS.studioHeadline,
    ),
    heroImageUrl: sanitizeHeroImageUrl(pickField(hp, m, 'heroImageUrl')),
    heroImageAlt: readOptionalNonEmptyString(
      pickField(hp, m, 'heroImageAlt'),
      DEFAULT_SITE_SETTINGS.heroImageAlt,
    ),
    pricingEyebrow:
      stripLegacyTravelFeeText(
        readOptionalNonEmptyString(
          pickField(hp, m, 'pricingEyebrow'),
          DEFAULT_SITE_SETTINGS.pricingEyebrow,
        ),
      ) || DEFAULT_SITE_SETTINGS.pricingEyebrow,
    pricingHeadline: readOptionalNonEmptyString(
      pickField(hp, m, 'pricingHeadline'),
      DEFAULT_SITE_SETTINGS.pricingHeadline,
    ),
    pricingIntro:
      stripLegacyTravelFeeText(
        readOptionalNonEmptyString(
          pickField(hp, m, 'pricingIntro'),
          DEFAULT_SITE_SETTINGS.pricingIntro,
        ),
      ) || DEFAULT_SITE_SETTINGS.pricingIntro,
    standupHourlyItems: sanitizeStringList(
      pickField(hp, m, 'standupHourlyItems'),
      16,
      160,
      DEFAULT_SITE_SETTINGS.standupHourlyItems,
    ),
    mobilityHourlyItems: sanitizeStringList(
      pickField(hp, m, 'mobilityHourlyItems'),
      16,
      160,
      DEFAULT_SITE_SETTINGS.mobilityHourlyItems,
    ),
    estimateRules: (() => {
      const cleaned = sanitizeStringList(
        pickField(hp, m, 'estimateRules'),
        16,
        240,
        DEFAULT_SITE_SETTINGS.estimateRules,
      )
        .map((rule) => stripLegacyTravelFeeText(rule))
        .filter((rule) => rule.length > 0);
      return cleaned.length > 0 ? cleaned : DEFAULT_SITE_SETTINGS.estimateRules;
    })(),

    reviewsEyebrow: readOptionalNonEmptyString(
      pickField(rp, m, 'reviewsEyebrow'),
      DEFAULT_SITE_SETTINGS.reviewsEyebrow,
    ),
    reviewsHeadline: readOptionalNonEmptyString(
      pickField(rp, m, 'reviewsHeadline'),
      DEFAULT_SITE_SETTINGS.reviewsHeadline,
    ),
    reviewsIntro: readOptionalNonEmptyString(
      pickField(rp, m, 'reviewsIntro'),
      DEFAULT_SITE_SETTINGS.reviewsIntro,
    ),
    reviewsWidgetKicker: readOptionalNonEmptyString(
      pickField(rp, m, 'reviewsWidgetKicker'),
      DEFAULT_SITE_SETTINGS.reviewsWidgetKicker,
    ),
    reviewsWidgetHeading: readOptionalNonEmptyString(
      pickField(rp, m, 'reviewsWidgetHeading'),
      DEFAULT_SITE_SETTINGS.reviewsWidgetHeading,
    ),
    supportedBrands: sanitizeStringList(
      pickField(rp, m, 'supportedBrands'),
      30,
      60,
      DEFAULT_SITE_SETTINGS.supportedBrands,
    ),
    policyEffectiveDate: readOptionalNonEmptyString(
      pickField(rp, m, 'policyEffectiveDate'),
      DEFAULT_SITE_SETTINGS.policyEffectiveDate,
    ),
    warrantyHighlightNote: readOptionalNonEmptyString(
      pickField(rp, m, 'warrantyHighlightNote'),
      DEFAULT_SITE_SETTINGS.warrantyHighlightNote,
    ),
    warrantyCoveredItems: sanitizeStringList(
      pickField(rp, m, 'warrantyCoveredItems'),
      12,
      180,
      DEFAULT_SITE_SETTINGS.warrantyCoveredItems,
    ),
    warrantyExcludedItems: sanitizeStringList(
      pickField(rp, m, 'warrantyExcludedItems'),
      12,
      180,
      DEFAULT_SITE_SETTINGS.warrantyExcludedItems,
    ),
    warrantyPartsNote: readOptionalNonEmptyString(
      pickField(rp, m, 'warrantyPartsNote'),
      DEFAULT_SITE_SETTINGS.warrantyPartsNote,
    ),
    warrantyBatteriesNote: readOptionalNonEmptyString(
      pickField(rp, m, 'warrantyBatteriesNote'),
      DEFAULT_SITE_SETTINGS.warrantyBatteriesNote,
    ),
    termsScopeNote: readOptionalNonEmptyString(
      pickField(rp, m, 'termsScopeNote'),
      DEFAULT_SITE_SETTINGS.termsScopeNote,
    ),
    privacyIntroNote: readOptionalNonEmptyString(
      pickField(rp, m, 'privacyIntroNote'),
      DEFAULT_SITE_SETTINGS.privacyIntroNote,
    ),

    bookingHeadline: readOptionalNonEmptyString(
      pickField(a, m, 'bookingHeadline'),
      DEFAULT_SITE_SETTINGS.bookingHeadline,
    ),
    bookingIntro: readOptionalNonEmptyString(
      pickField(a, m, 'bookingIntro'),
      DEFAULT_SITE_SETTINGS.bookingIntro,
    ),
    bookingSubmitLabel: readOptionalNonEmptyString(
      pickField(a, m, 'bookingSubmitLabel'),
      DEFAULT_SITE_SETTINGS.bookingSubmitLabel,
    ),
    bookingNoUpfrontNote: readOptionalNonEmptyString(
      pickField(a, m, 'bookingNoUpfrontNote'),
      DEFAULT_SITE_SETTINGS.bookingNoUpfrontNote,
    ),
    operatingDays: Array.isArray(operatingDaysRaw)
      ? normalizeOperatingDays(operatingDaysRaw.map(String))
      : [...DEFAULT_SITE_SETTINGS.operatingDays],
    bookingTimeSlots: sanitizeStringList(
      pickField(a, m, 'bookingTimeSlots'),
      12,
      40,
      DEFAULT_SITE_SETTINGS.bookingTimeSlots,
    ),
    blackoutDates: normalizeBlackoutDates(
      Array.isArray(blackoutDatesRaw) ? blackoutDatesRaw.map(String) : [],
    ),
    blackoutNotice: readOptionalNonEmptyString(
      pickField(a, m, 'blackoutNotice'),
      DEFAULT_SITE_SETTINGS.blackoutNotice,
    ),
    bookingLeadDays: normalizeBookingLeadDays(
      pickField(a, m, 'bookingLeadDays'),
      DEFAULT_SITE_SETTINGS.bookingLeadDays,
    ),
    aiCustomInstructions: readOptionalString(pickField(a, m, 'aiCustomInstructions'), ''),
  };
}
