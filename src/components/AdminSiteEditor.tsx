import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Ban,
  Bot,
  CalendarClock,
  Check,
  Code2,
  ExternalLink,
  Eye,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_WEEKDAYS,
  DEFAULT_SITE_SETTINGS,
  OPERATING_DAYS,
  TIME_WINDOWS,
  type OperatingDay,
  type SiteSettings,
} from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import {
  SITE_EDITOR_GROUPS,
  getSiteEditorGroupForSection,
} from '../utils/adminNavigation';
import { uploadAdminImageFile } from '../utils/adminImageUpload';
import {
  DEFAULT_BOOKING_LEAD_DAYS,
  MAX_BOOKING_LEAD_DAYS,
  expandDateRange,
  formatBookingDate,
  formatBookingDateShort,
  formatOperatingDaysSummary,
  getEarliestBookableDateKey,
  getTodayPacificDateKey,
  isValidDateKey,
  normalizeBlackoutDates,
  normalizeBookingLeadDays,
  normalizeOperatingDays,
} from '../utils/bookingDates';
import {
  DEFAULT_HERO_IMAGE_ALT,
  HERO_IMAGE_PRESETS,
  MAX_HERO_IMAGE_ALT_LEN,
  MAX_HERO_IMAGE_URL_LEN,
  sanitizeHeroImageUrl,
  validateHeroImageUrlInput,
} from '../utils/heroImage';
import {
  DEFAULT_HERO_IMAGE_SRC,
  HERO_PRESET_OPTIONS,
  resolveHeroImageSrc,
} from '../utils/heroImageAssets';
import {
  BUILT_IN_DESIGN_PRESETS,
  applyDesignPresetToState,
  applyLayoutArchitectureToDocument,
  detectMatchingDesignPresetId,
  getLayoutArchitectureMeta,
  mergeDesignPresets,
  resolveLayoutArchitectureId,
  type DesignPresetRecord,
  type LayoutArchitectureId,
} from '../utils/designPresets';
import {
  DEFAULT_THEME_CUSTOMIZATION,
  THEME_PALETTES,
  applyThemePaletteToDocument,
  normalizeThemeCustomization,
  resolveThemePalette,
  type ThemeCustomization,
  type ThemePaletteId,
} from '../utils/themePalettes';
import {
  DEFAULT_TYPOGRAPHY_SETTINGS,
  applyTypographyToDocument,
  normalizeTypographySettings,
  type TypographySettings,
} from '../utils/typographySettings';
import {
  DEFAULT_MAINTENANCE_HEADLINE,
  DEFAULT_MAINTENANCE_MESSAGE,
  MAX_MAINTENANCE_HEADLINE_LEN,
  MAX_MAINTENANCE_MESSAGE_LEN,
  MAX_MAINTENANCE_RETURN_NOTE_LEN,
} from '../utils/maintenanceMode';
import { AdminThemeStudio } from './AdminThemeStudio';
import { AdminTypographyPicker } from './AdminTypographyPicker';
import { MaintenanceScreen } from './MaintenanceScreen';
import { SafeImage } from './SafeImage';
import { ServerAssetPicker } from './ServerAssetPicker';

export type SiteEditorSection =
  | 'global'
  | 'theme'
  | 'typography'
  | 'availability'
  | 'home'
  | 'pricing'
  | 'reviews'
  | 'booking'
  | 'policies'
  | 'assistant';

interface AdminSiteEditorProps {
  settings: SiteSettings;
  saving: boolean;
  initialSection?: SiteEditorSection;
  customDesignPresets?: readonly DesignPresetRecord[];
  savingDesignPreset?: boolean;
  onSaveDesignPreset?: (input: {
    name: string;
    subtitle: string;
    draftSettings: SiteSettings;
  }) => Promise<DesignPresetRecord | null>;
  onDeleteDesignPreset?: (presetId: string) => Promise<void>;
  onSave: (nextSettings: SiteSettings) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onOpenCodeSnippets?: () => void;
}

const SECTION_TABS: {
  id: SiteEditorSection;
  label: string;
  previewRoute?: AppRoute;
  previewLabel?: string;
}[] = [
  { id: 'global', label: 'Brand & Contact', previewRoute: '/', previewLabel: 'Open Site' },
  {
    id: 'theme',
    label: `Theme & Layout (${BUILT_IN_DESIGN_PRESETS.length})`,
    previewRoute: '/',
    previewLabel: 'Preview Theme',
  },
  {
    id: 'typography',
    label: 'Fonts & Typography',
    previewRoute: '/',
    previewLabel: 'Preview Fonts',
  },
  {
    id: 'availability',
    label: 'Slots & Blackouts',
    previewRoute: '/book',
    previewLabel: 'Preview Booking',
  },
  { id: 'home', label: 'Home Page', previewRoute: '/', previewLabel: 'Preview Home' },
  {
    id: 'pricing',
    label: 'Pricing & Lists',
    previewRoute: '/pricing',
    previewLabel: 'Preview Pricing',
  },
  {
    id: 'reviews',
    label: 'Reviews & Brands',
    previewRoute: '/reviews',
    previewLabel: 'Preview Reviews',
  },
  { id: 'booking', label: 'Booking Page', previewRoute: '/book', previewLabel: 'Preview Booking' },
  { id: 'policies', label: 'Policies', previewRoute: '/warranty', previewLabel: 'Preview Policies' },
  { id: 'assistant', label: 'AI Assistant', previewRoute: '/', previewLabel: 'Test Assistant' },
];

const HOME_CARD_LABELS = [
  'Module 01 · Pricing Card',
  'Module 02 · Booking Card',
  'Module 03 · Reviews Card',
  'Module 04 · Policies Card',
];

function linesToList(text: string, maxItems: number, maxLen: number): string[] {
  return text
    .split('\n')
    .map((line) => line.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function AdminSiteEditor({
  settings,
  saving,
  initialSection,
  customDesignPresets = [],
  savingDesignPreset = false,
  onSaveDesignPreset,
  onDeleteDesignPreset,
  onSave,
  onNavigate,
  onOpenCodeSnippets,
}: AdminSiteEditorProps) {
  const [section, setSection] = useState<SiteEditorSection>(initialSection ?? 'global');
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [standupText, setStandupText] = useState(settings.standupHourlyItems.join('\n'));
  const [mobilityText, setMobilityText] = useState(settings.mobilityHourlyItems.join('\n'));
  const [rulesText, setRulesText] = useState(settings.estimateRules.join('\n'));
  const [brandsText, setBrandsText] = useState(settings.supportedBrands.join('\n'));
  const [warrantyCoveredText, setWarrantyCoveredText] = useState(
    settings.warrantyCoveredItems.join('\n'),
  );
  const [warrantyExcludedText, setWarrantyExcludedText] = useState(
    settings.warrantyExcludedItems.join('\n'),
  );

  // Availability builder local controls
  const [newSlotInput, setNewSlotInput] = useState('');
  const [singleBlackoutDate, setSingleBlackoutDate] = useState('');
  const [rangeStartDate, setRangeStartDate] = useState('');
  const [rangeEndDate, setRangeEndDate] = useState('');
  const [availabilityMessage, setAvailabilityMessage] = useState('');

  // Landing page photo upload local controls
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingHeroImage, setUploadingHeroImage] = useState(false);
  const [showHeroServerAssets, setShowHeroServerAssets] = useState(true);
  const [heroImageFeedback, setHeroImageFeedback] = useState<{
    tone: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [previewingMaintenance, setPreviewingMaintenance] = useState(false);

  const todayDateKey = getTodayPacificDateKey();

  useEffect(() => {
    if (initialSection) {
      setSection(initialSection);
    }
  }, [initialSection]);

  const savedLayoutRef = useRef<LayoutArchitectureId>(
    resolveLayoutArchitectureId(settings.layoutArchitecture, settings.colorPalette),
  );
  const savedPaletteRef = useRef<ThemePaletteId>(settings.colorPalette);
  const savedThemeCustomRef = useRef<ThemeCustomization>(
    normalizeThemeCustomization(settings.themeCustomization),
  );
  const savedTypographyRef = useRef<TypographySettings>(
    normalizeTypographySettings(settings.typography),
  );

  useEffect(() => {
    savedLayoutRef.current = resolveLayoutArchitectureId(
      settings.layoutArchitecture,
      settings.colorPalette,
    );
    savedPaletteRef.current = settings.colorPalette;
    savedThemeCustomRef.current = normalizeThemeCustomization(settings.themeCustomization);
    savedTypographyRef.current = normalizeTypographySettings(settings.typography);
    setDraft(settings);
    setStandupText(settings.standupHourlyItems.join('\n'));
    setMobilityText(settings.mobilityHourlyItems.join('\n'));
    setRulesText(settings.estimateRules.join('\n'));
    setBrandsText(settings.supportedBrands.join('\n'));
    setWarrantyCoveredText(settings.warrantyCoveredItems.join('\n'));
    setWarrantyExcludedText(settings.warrantyExcludedItems.join('\n'));
  }, [settings]);

  // Live-preview the selected layout architecture, palette, custom theme controls & element typography across the document while editing
  useEffect(() => {
    applyLayoutArchitectureToDocument(draft.layoutArchitecture, draft.colorPalette);
    applyThemePaletteToDocument(draft.colorPalette, draft.themeCustomization);
  }, [draft.layoutArchitecture, draft.colorPalette, draft.themeCustomization]);

  useEffect(() => {
    applyTypographyToDocument(draft.typography);
  }, [draft.typography]);

  // Restore saved layout, palette, theme controls & typography if the admin leaves the editor without publishing
  useEffect(() => {
    return () => {
      applyLayoutArchitectureToDocument(savedLayoutRef.current, savedPaletteRef.current);
      applyThemePaletteToDocument(savedPaletteRef.current, savedThemeCustomRef.current);
      applyTypographyToDocument(savedTypographyRef.current);
    };
  }, []);

  const buildPayload = (): SiteSettings => {
    const normalizedTheme = normalizeThemeCustomization(draft.themeCustomization);
    const normalizedTypo = normalizeTypographySettings(draft.typography);
    const normalizedLayout = resolveLayoutArchitectureId(
      draft.layoutArchitecture,
      draft.colorPalette,
    );
    const allPresets = mergeDesignPresets(customDesignPresets);
    const matchedPresetId = detectMatchingDesignPresetId(
      {
        layoutArchitecture: normalizedLayout,
        activeDesignPresetId: draft.activeDesignPresetId,
        colorPalette: draft.colorPalette,
        themeCustomization: normalizedTheme,
        typography: normalizedTypo,
      },
      allPresets,
    );
    return {
      ...draft,
      layoutArchitecture: normalizedLayout,
      activeDesignPresetId: matchedPresetId,
      themeCustomization: normalizedTheme,
      typography: normalizedTypo,
      operatingDays: normalizeOperatingDays(draft.operatingDays),
    bookingTimeSlots: draft.bookingTimeSlots
      .map((s) => s.trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, 12),
    blackoutDates: normalizeBlackoutDates(draft.blackoutDates),
    bookingLeadDays: normalizeBookingLeadDays(
      draft.bookingLeadDays,
      DEFAULT_BOOKING_LEAD_DAYS,
    ),
    standupHourlyItems: linesToList(standupText, 16, 160),
    mobilityHourlyItems: linesToList(mobilityText, 16, 160),
    estimateRules: linesToList(rulesText, 16, 240),
    supportedBrands: linesToList(brandsText, 30, 60),
      warrantyCoveredItems: linesToList(warrantyCoveredText, 12, 180),
      warrantyExcludedItems: linesToList(warrantyExcludedText, 12, 180),
    };
  };

  const hasUnsavedChanges = JSON.stringify(buildPayload()) !== JSON.stringify(settings);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = buildPayload();
    const urlCheck = validateHeroImageUrlInput(draft.heroImageUrl);
    if (!urlCheck.valid) {
      setSection('home');
      setHeroImageFeedback({
        tone: 'error',
        message: urlCheck.error ?? 'Please enter a valid image URL.',
      });
      return;
    }
    if (payload.bookingTimeSlots.length === 0) {
      setSection('availability');
      setAvailabilityMessage('Add at least one booking arrival time slot before publishing.');
      return;
    }
    setAvailabilityMessage('');
    setHeroImageFeedback(null);
    await onSave(payload);
  };

  const handleHeroFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setUploadingHeroImage(true);
    setHeroImageFeedback(null);
    try {
      const uploaded = await uploadAdminImageFile(file);
      setDraft((prev) => ({
        ...prev,
        heroImageUrl: uploaded.url,
      }));
      setHeroImageFeedback({
        tone: 'ok',
        message:
          'Photo uploaded! Preview it below, then click "Publish All Site Changes" to make it live.',
      });
    } catch (err) {
      setHeroImageFeedback({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Could not upload photo.',
      });
    } finally {
      inputEl.value = '';
      setUploadingHeroImage(false);
    }
  };

  const handleSelectHeroPreset = (presetId: string, presetAlt: string) => {
    const isDefaultAlt =
      !draft.heroImageAlt.trim() ||
      draft.heroImageAlt === DEFAULT_HERO_IMAGE_ALT ||
      HERO_IMAGE_PRESETS.some((p) => p.defaultAlt === draft.heroImageAlt);
    setDraft((prev) => ({
      ...prev,
      heroImageUrl: presetId === 'preset:studio' ? '' : presetId,
      heroImageAlt: isDefaultAlt ? presetAlt : prev.heroImageAlt,
    }));
    setHeroImageFeedback(null);
  };

  // Operating days helpers
  const toggleOperatingDay = (day: OperatingDay) => {
    setDraft((prev) => {
      const exists = prev.operatingDays.includes(day);
      const next = exists
        ? prev.operatingDays.filter((d) => d !== day)
        : normalizeOperatingDays([...prev.operatingDays, day]);
      return { ...prev, operatingDays: next };
    });
  };

  // Time slot helpers
  const handleAddSlot = () => {
    const clean = newSlotInput.trim().slice(0, 40);
    if (!clean) return;
    if (draft.bookingTimeSlots.length >= 12) {
      setAvailabilityMessage('You can configure up to 12 arrival time slots.');
      return;
    }
    if (draft.bookingTimeSlots.includes(clean)) {
      setAvailabilityMessage('That time slot is already in the list.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      bookingTimeSlots: [...prev.bookingTimeSlots, clean],
    }));
    setNewSlotInput('');
    setAvailabilityMessage('');
  };

  const handleUpdateSlot = (index: number, value: string) => {
    setDraft((prev) => {
      const next = [...prev.bookingTimeSlots];
      next[index] = value.slice(0, 40);
      return { ...prev, bookingTimeSlots: next };
    });
  };

  const handleMoveSlot = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.bookingTimeSlots.length) return prev;
      const next = [...prev.bookingTimeSlots];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, bookingTimeSlots: next };
    });
  };

  const handleRemoveSlot = (index: number) => {
    setDraft((prev) => {
      if (prev.bookingTimeSlots.length <= 1) {
        setAvailabilityMessage('Keep at least one arrival time slot available for bookings.');
        return prev;
      }
      setAvailabilityMessage('');
      return {
        ...prev,
        bookingTimeSlots: prev.bookingTimeSlots.filter((_, idx) => idx !== index),
      };
    });
  };

  // Blackout date helpers
  const handleAddSingleBlackout = () => {
    if (!isValidDateKey(singleBlackoutDate)) {
      setAvailabilityMessage('Pick a valid calendar date to block.');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      blackoutDates: normalizeBlackoutDates([...prev.blackoutDates, singleBlackoutDate]),
    }));
    setSingleBlackoutDate('');
    setAvailabilityMessage('');
  };

  const handleAddBlackoutRange = () => {
    if (!isValidDateKey(rangeStartDate) || !isValidDateKey(rangeEndDate)) {
      setAvailabilityMessage('Pick both a start date and end date for a blackout range.');
      return;
    }
    if (rangeEndDate < rangeStartDate) {
      setAvailabilityMessage('End date must be on or after the start date.');
      return;
    }
    const expanded = expandDateRange(rangeStartDate, rangeEndDate, 31);
    setDraft((prev) => ({
      ...prev,
      blackoutDates: normalizeBlackoutDates([...prev.blackoutDates, ...expanded]),
    }));
    setRangeStartDate('');
    setRangeEndDate('');
    setAvailabilityMessage(`Added ${expanded.length} blackout date${expanded.length === 1 ? '' : 's'}. Click "Publish All Site Changes" to save.`);
  };

  const handleRemoveBlackout = (dateKey: string) => {
    setDraft((prev) => ({
      ...prev,
      blackoutDates: prev.blackoutDates.filter((d) => d !== dateKey),
    }));
  };

  const handleClearPastBlackouts = () => {
    setDraft((prev) => ({
      ...prev,
      blackoutDates: prev.blackoutDates.filter((d) => d >= todayDateKey),
    }));
  };

  // Home card helpers
  const updateHomeCardField = (
    field: 'homeCardTitles' | 'homeCardDescriptions' | 'homeCardCtas',
    idx: number,
    value: string,
  ) => {
    setDraft((prev) => {
      const next = [...prev[field]];
      next[idx] = value;
      return { ...prev, [field]: next };
    });
  };

  const handleResetSection = () => {
    setAvailabilityMessage('');
    if (section === 'global') {
      setDraft((prev) => ({
        ...prev,
        businessName: DEFAULT_SITE_SETTINGS.businessName,
        tagline: DEFAULT_SITE_SETTINGS.tagline,
        phoneDisplay: DEFAULT_SITE_SETTINGS.phoneDisplay,
        email: DEFAULT_SITE_SETTINGS.email,
        hoursShort: DEFAULT_SITE_SETTINGS.hoursShort,
        hourlyRate: DEFAULT_SITE_SETTINGS.hourlyRate,
        dispatchPolicyNote: DEFAULT_SITE_SETTINGS.dispatchPolicyNote,
        warrantyDays: DEFAULT_SITE_SETTINGS.warrantyDays,
        announcement: DEFAULT_SITE_SETTINGS.announcement,
        maintenanceMode: DEFAULT_SITE_SETTINGS.maintenanceMode,
        maintenanceHeadline: DEFAULT_SITE_SETTINGS.maintenanceHeadline,
        maintenanceMessage: DEFAULT_SITE_SETTINGS.maintenanceMessage,
        maintenanceReturnNote: DEFAULT_SITE_SETTINGS.maintenanceReturnNote,
        maintenanceShowContact: DEFAULT_SITE_SETTINGS.maintenanceShowContact,
        footerNote: DEFAULT_SITE_SETTINGS.footerNote,
        colorPalette: DEFAULT_SITE_SETTINGS.colorPalette,
        themeCustomization: { ...DEFAULT_THEME_CUSTOMIZATION },
      }));
      return;
    }
    if (section === 'theme') {
      setDraft((prev) => ({
        ...prev,
        layoutArchitecture: DEFAULT_SITE_SETTINGS.layoutArchitecture,
        activeDesignPresetId: DEFAULT_SITE_SETTINGS.activeDesignPresetId,
        colorPalette: DEFAULT_SITE_SETTINGS.colorPalette,
        themeCustomization: { ...DEFAULT_THEME_CUSTOMIZATION },
      }));
      return;
    }
    if (section === 'typography') {
      setDraft((prev) => ({
        ...prev,
        typography: { ...DEFAULT_TYPOGRAPHY_SETTINGS },
      }));
      return;
    }
    if (section === 'availability') {
      setDraft((prev) => ({
        ...prev,
        operatingDays: [...OPERATING_DAYS],
        bookingTimeSlots: [...TIME_WINDOWS],
        blackoutDates: [],
        blackoutNotice: DEFAULT_SITE_SETTINGS.blackoutNotice,
        bookingLeadDays: DEFAULT_SITE_SETTINGS.bookingLeadDays,
      }));
      return;
    }
    if (section === 'home') {
      setHeroImageFeedback(null);
      setDraft((prev) => ({
        ...prev,
        heroEyebrow: DEFAULT_SITE_SETTINGS.heroEyebrow,
        heroHeadline: DEFAULT_SITE_SETTINGS.heroHeadline,
        heroSubcopy: DEFAULT_SITE_SETTINGS.heroSubcopy,
        heroPrimaryCta: DEFAULT_SITE_SETTINGS.heroPrimaryCta,
        heroSecondaryCta: DEFAULT_SITE_SETTINGS.heroSecondaryCta,
        homeCardTitles: [...DEFAULT_SITE_SETTINGS.homeCardTitles],
        homeCardDescriptions: [...DEFAULT_SITE_SETTINGS.homeCardDescriptions],
        homeCardCtas: [...DEFAULT_SITE_SETTINGS.homeCardCtas],
        studioKicker: DEFAULT_SITE_SETTINGS.studioKicker,
        studioHeadline: DEFAULT_SITE_SETTINGS.studioHeadline,
        heroImageUrl: DEFAULT_SITE_SETTINGS.heroImageUrl,
        heroImageAlt: DEFAULT_SITE_SETTINGS.heroImageAlt,
      }));
      return;
    }
    if (section === 'pricing') {
      setDraft((prev) => ({
        ...prev,
        pricingEyebrow: DEFAULT_SITE_SETTINGS.pricingEyebrow,
        pricingHeadline: DEFAULT_SITE_SETTINGS.pricingHeadline,
        pricingIntro: DEFAULT_SITE_SETTINGS.pricingIntro,
      }));
      setStandupText(DEFAULT_SITE_SETTINGS.standupHourlyItems.join('\n'));
      setMobilityText(DEFAULT_SITE_SETTINGS.mobilityHourlyItems.join('\n'));
      setRulesText(DEFAULT_SITE_SETTINGS.estimateRules.join('\n'));
      return;
    }
    if (section === 'reviews') {
      setDraft((prev) => ({
        ...prev,
        reviewsEyebrow: DEFAULT_SITE_SETTINGS.reviewsEyebrow,
        reviewsHeadline: DEFAULT_SITE_SETTINGS.reviewsHeadline,
        reviewsIntro: DEFAULT_SITE_SETTINGS.reviewsIntro,
        reviewsWidgetKicker: DEFAULT_SITE_SETTINGS.reviewsWidgetKicker,
        reviewsWidgetHeading: DEFAULT_SITE_SETTINGS.reviewsWidgetHeading,
      }));
      setBrandsText(DEFAULT_SITE_SETTINGS.supportedBrands.join('\n'));
      return;
    }
    if (section === 'booking') {
      setDraft((prev) => ({
        ...prev,
        bookingHeadline: DEFAULT_SITE_SETTINGS.bookingHeadline,
        bookingIntro: DEFAULT_SITE_SETTINGS.bookingIntro,
        bookingSubmitLabel: DEFAULT_SITE_SETTINGS.bookingSubmitLabel,
        bookingNoUpfrontNote: DEFAULT_SITE_SETTINGS.bookingNoUpfrontNote,
      }));
      return;
    }
    if (section === 'policies') {
      setDraft((prev) => ({
        ...prev,
        policyEffectiveDate: DEFAULT_SITE_SETTINGS.policyEffectiveDate,
        warrantyHighlightNote: DEFAULT_SITE_SETTINGS.warrantyHighlightNote,
        warrantyPartsNote: DEFAULT_SITE_SETTINGS.warrantyPartsNote,
        warrantyBatteriesNote: DEFAULT_SITE_SETTINGS.warrantyBatteriesNote,
        termsScopeNote: DEFAULT_SITE_SETTINGS.termsScopeNote,
        privacyIntroNote: DEFAULT_SITE_SETTINGS.privacyIntroNote,
      }));
      setWarrantyCoveredText(DEFAULT_SITE_SETTINGS.warrantyCoveredItems.join('\n'));
      setWarrantyExcludedText(DEFAULT_SITE_SETTINGS.warrantyExcludedItems.join('\n'));
      return;
    }
    if (section === 'assistant') {
      setDraft((prev) => ({
        ...prev,
        aiCustomInstructions: '',
      }));
    }
  };

  const activeMeta = SECTION_TABS.find((t) => t.id === section) ?? SECTION_TABS[0];
  const pastBlackoutCount = draft.blackoutDates.filter((d) => d < todayDateKey).length;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-[22px] cockpit-panel text-ink p-6 sm:p-8 space-y-6"
    >
      {/* Editor Header + Publish Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span>Website Editor</span>
            <span aria-hidden="true">·</span>
            <span className={hasUnsavedChanges ? 'text-accent-soft font-semibold' : 'text-ink-muted'}>
              {hasUnsavedChanges ? 'Unsaved changes' : 'All changes live'}
            </span>
          </div>
          <h2 className="text-xl font-semibold text-ink">Pages, Theme &amp; Availability</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeMeta.previewRoute && (
            <button
              type="button"
              onClick={() => onNavigate(activeMeta.previewRoute as AppRoute)}
              className="min-h-[40px] px-3.5 py-2 rounded-[10px] os-glass-control text-xs font-semibold text-ink inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              {activeMeta.previewLabel}
            </button>
          )}
          <button
            type="button"
            onClick={handleResetSection}
            className="min-h-[40px] px-3.5 py-2 rounded-[10px] os-glass-control text-xs font-semibold text-ink-secondary inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Section
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 py-2 rounded-[10px] os-cta-glow disabled:opacity-60 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {saving ? 'Publishing...' : 'Publish All Site Changes'}
          </button>
        </div>
      </div>

      {/* 4 Clean Top-Level Editor Menus */}
      {(() => {
        const activeGroup = getSiteEditorGroupForSection(section);
        return (
          <div className="space-y-3">
            <div
              role="tablist"
              aria-label="Site editor categories"
              className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-[12px] surface-inset"
            >
              {SITE_EDITOR_GROUPS.map((group) => {
                const isGroupActive = activeGroup.id === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={isGroupActive}
                    onClick={() => {
                      if (!isGroupActive) {
                        setSection(group.defaultSection);
                      }
                    }}
                    className={`min-h-[38px] px-4 py-1.5 rounded-[9px] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isGroupActive
                        ? 'os-glass-control-active text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {group.label}
                  </button>
                );
              })}
            </div>

            {activeGroup.sections.length > 1 && (
              <div
                role="tablist"
                aria-label={`${activeGroup.label} sections`}
                className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line pb-2.5"
              >
                {activeGroup.sections.map((item) => {
                  const isItemActive = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isItemActive}
                      onClick={() => setSection(item.id)}
                      className={`pb-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        isItemActive
                          ? 'border-accent text-ink'
                          : 'border-transparent text-ink-muted hover:text-ink'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* SECTION 1: BRAND & CONTACT */}
      {section === 'global' && (
        <div className="space-y-6">
          {/* Temporary Closure / Maintenance Mode Control */}
          <div
            data-testid="admin-maintenance-panel"
            className={`rounded-[16px] border p-5 sm:p-6 space-y-5 transition-colors ${
              draft.maintenanceMode
                ? 'bg-amber-500/10 border-amber-500/45'
                : 'bg-surface-raised border-line'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-xl">
                <h3 className="text-base font-semibold text-ink">
                  Temporary Closure (Maintenance Mode)
                </h3>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  When turned on, visitors see your message below on the main site and cannot book
                  online or access pricing, reviews, or accounts. Your Blog &amp; Guides, Policies
                  (Warranty, Terms, Privacy), and Admin Console (/admin) remain accessible.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  data-testid="admin-maintenance-preview-btn"
                  onClick={() => setPreviewingMaintenance(true)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold text-ink inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  Preview Closed Page
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(draft.maintenanceMode)}
                  data-testid="admin-maintenance-toggle"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, maintenanceMode: !prev.maintenanceMode }))
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-2.5 border transition-colors whitespace-nowrap cursor-pointer ${
                    draft.maintenanceMode
                      ? 'bg-amber-600 text-white border-amber-600 hover:bg-amber-700'
                      : 'os-glass-control text-ink border-line'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-7 h-4 rounded-full relative transition-colors ${
                      draft.maintenanceMode ? 'bg-white/30' : 'bg-ink/20'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                        draft.maintenanceMode ? 'translate-x-3.5' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                  <span>{draft.maintenanceMode ? 'Site Closed' : 'Site Open'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1 border-t border-line">
              <div className="space-y-1">
                <label htmlFor="set-maintenance-headline" className="text-xs font-semibold">
                  Closed Page Headline
                </label>
                <input
                  id="set-maintenance-headline"
                  type="text"
                  maxLength={MAX_MAINTENANCE_HEADLINE_LEN}
                  value={draft.maintenanceHeadline}
                  onChange={(e) => setDraft({ ...draft, maintenanceHeadline: e.target.value })}
                  placeholder={DEFAULT_MAINTENANCE_HEADLINE}
                  className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="set-maintenance-return" className="text-xs font-semibold">
                  Expected Return Note (Optional)
                </label>
                <input
                  id="set-maintenance-return"
                  type="text"
                  maxLength={MAX_MAINTENANCE_RETURN_NOTE_LEN}
                  value={draft.maintenanceReturnNote}
                  onChange={(e) => setDraft({ ...draft, maintenanceReturnNote: e.target.value })}
                  placeholder="e.g. Reopening Monday, Jan 12 at 10:00 AM"
                  className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="set-maintenance-message" className="text-xs font-semibold">
                Message for Customers
              </label>
              <textarea
                id="set-maintenance-message"
                rows={4}
                maxLength={MAX_MAINTENANCE_MESSAGE_LEN}
                value={draft.maintenanceMessage}
                onChange={(e) => setDraft({ ...draft, maintenanceMessage: e.target.value })}
                placeholder={DEFAULT_MAINTENANCE_MESSAGE}
                className="w-full p-3 rounded-[10px] input-inset text-sm leading-relaxed"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-secondary cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.maintenanceShowContact !== false}
                    onChange={(e) =>
                      setDraft({ ...draft, maintenanceShowContact: e.target.checked })
                    }
                    className="w-4 h-4 accent-[var(--cockpit-accent)]"
                  />
                  <span>Show phone number &amp; email on the closed page</span>
                </label>
                <span className="font-mono tabular-nums">
                  {draft.maintenanceMessage.length}/{MAX_MAINTENANCE_MESSAGE_LEN}
                </span>
              </div>
            </div>

            {draft.maintenanceMode !== settings.maintenanceMode && (
              <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                Unsaved change — click &ldquo;Publish All Site Changes&rdquo; above to{' '}
                {draft.maintenanceMode ? 'close the site' : 'reopen the site'}.
              </p>
            )}
          </div>

          {/* Quick Theme & Palette Status Strip */}
          <div className="rounded-[16px] bg-surface-raised border border-line p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-[12px] border border-line flex items-center justify-center shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${resolveThemePalette(draft.colorPalette).bezelTop} 0%, ${resolveThemePalette(draft.colorPalette).canvas} 100%)`,
                }}
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/40"
                  style={{
                    backgroundColor:
                      draft.themeCustomization?.accentOverride ||
                      resolveThemePalette(draft.colorPalette).accent,
                  }}
                />
              </div>
              <div>
                <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  ACTIVE THEME &amp; LAYOUT
                </div>
                <div className="text-sm font-semibold text-ink">
                  {resolveThemePalette(draft.colorPalette).name} ·{' '}
                  {getLayoutArchitectureMeta(draft.layoutArchitecture).name}
                  {draft.themeCustomization?.accentOverride
                    ? ` · Custom Accent ${draft.themeCustomization.accentOverride}`
                    : ''}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSection('theme')}
              className="min-h-[38px] px-4 py-2 rounded-[10px] os-glass-control text-ink text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" aria-hidden="true" />
              Open Theme &amp; Layout Studio ({BUILT_IN_DESIGN_PRESETS.length} Presets +{' '}
              {THEME_PALETTES.length} Palettes)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="set-name" className="text-xs font-semibold">
                Business Name
              </label>
              <input
                id="set-name"
                type="text"
                value={draft.businessName}
                onChange={(e) => setDraft({ ...draft, businessName: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-phone" className="text-xs font-semibold">
                Phone Display
              </label>
              <input
                id="set-phone"
                type="text"
                value={draft.phoneDisplay}
                onChange={(e) => setDraft({ ...draft, phoneDisplay: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-email" className="text-xs font-semibold">
                Contact Email
              </label>
              <input
                id="set-email"
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-hours" className="text-xs font-semibold">
                Operating Hours Display Text
              </label>
              <input
                id="set-hours"
                type="text"
                value={draft.hoursShort}
                onChange={(e) => setDraft({ ...draft, hoursShort: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-rate" className="text-xs font-semibold">
                General Hourly Labor Rate ($)
              </label>
              <input
                id="set-rate"
                type="number"
                min={0}
                max={500}
                value={draft.hourlyRate}
                onChange={(e) => setDraft({ ...draft, hourlyRate: Number(e.target.value) })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-warranty" className="text-xs font-semibold">
                Workmanship Warranty (Days)
              </label>
              <input
                id="set-warranty"
                type="number"
                min={0}
                max={365}
                value={draft.warrantyDays}
                onChange={(e) => setDraft({ ...draft, warrantyDays: Number(e.target.value) })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="set-tagline" className="text-xs font-semibold">
                Brand Tagline
              </label>
              <input
                id="set-tagline"
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-dispatch" className="text-xs font-semibold">
                Pricing / Policy Note
              </label>
              <input
                id="set-dispatch"
                type="text"
                value={draft.dispatchPolicyNote}
                onChange={(e) => setDraft({ ...draft, dispatchPolicyNote: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="set-announcement" className="text-xs font-semibold">
                Top Sitewide Announcement Banner (Leave blank to hide)
              </label>
              <input
                id="set-announcement"
                type="text"
                value={draft.announcement}
                onChange={(e) => setDraft({ ...draft, announcement: e.target.value })}
                placeholder="e.g. Booking winter tune-ups across Seattle."
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="set-footer-note" className="text-xs font-semibold">
                Custom Footer Blurb (Optional — defaults to tagline + hours)
              </label>
              <input
                id="set-footer-note"
                type="text"
                value={draft.footerNote}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                placeholder="Leave blank to use tagline and operating hours automatically"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 1A: THEME & LAYOUT PRESET STUDIO */}
      {section === 'theme' && (
        <AdminThemeStudio
          layoutArchitecture={resolveLayoutArchitectureId(
            draft.layoutArchitecture,
            draft.colorPalette,
          )}
          activeDesignPresetId={draft.activeDesignPresetId}
          colorPalette={draft.colorPalette}
          themeCustomization={normalizeThemeCustomization(draft.themeCustomization)}
          typography={normalizeTypographySettings(draft.typography)}
          customPresets={customDesignPresets}
          savingPreset={savingDesignPreset}
          onApplyPreset={(preset) =>
            setDraft((prev) => applyDesignPresetToState(prev, preset))
          }
          onChangeLayoutArchitecture={(nextLayout) =>
            setDraft((prev) => ({
              ...prev,
              layoutArchitecture: nextLayout,
              activeDesignPresetId: 'custom',
            }))
          }
          onChangePalette={(nextPalette) =>
            setDraft((prev) => ({
              ...prev,
              colorPalette: nextPalette,
              activeDesignPresetId: 'custom',
            }))
          }
          onChangeCustomization={(nextCustom) =>
            setDraft((prev) => ({
              ...prev,
              themeCustomization: nextCustom,
              activeDesignPresetId: 'custom',
            }))
          }
          onSaveCustomPreset={
            onSaveDesignPreset
              ? async ({ name, subtitle }) => {
                  const created = await onSaveDesignPreset({
                    name,
                    subtitle,
                    draftSettings: draft,
                  });
                  if (created) {
                    setDraft((prev) => applyDesignPresetToState(prev, created));
                  }
                }
              : undefined
          }
          onDeleteCustomPreset={onDeleteDesignPreset}
        />
      )}

      {/* SECTION 1B: ELEMENT FONTS & TYPOGRAPHY */}
      {section === 'typography' && (
        <AdminTypographyPicker
          value={normalizeTypographySettings(draft.typography)}
          businessName={draft.businessName}
          onChange={(nextTypography) =>
            setDraft((prev) => ({
              ...prev,
              typography: nextTypography,
            }))
          }
        />
      )}

      {/* SECTION 2: BOOKING SLOTS, OPERATING DAYS & BLACKOUT DATES */}
      {section === 'availability' && (
        <div className="space-y-6">
          {availabilityMessage && (
            <p
              role="status"
              className="rounded-[12px] bg-accent/15 border border-accent/40 px-4 py-2.5 text-xs font-medium text-accent-soft"
            >
              {availabilityMessage}
            </p>
          )}

          {/* 1. Open Operating Days */}
          <div className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  1. WEEKLY OPERATING DAYS
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  Choose which days of the week customers can book online. Currently:{' '}
                  <strong className="text-ink">
                    {formatOperatingDaysSummary(draft.operatingDays)}
                  </strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, operatingDays: [...OPERATING_DAYS] }))
                  }
                  className="min-h-[30px] px-2.5 rounded-[8px] os-glass-control text-[11px] font-semibold text-ink cursor-pointer"
                >
                  Mon, Fri–Sun
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      operatingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                    }))
                  }
                  className="min-h-[30px] px-2.5 rounded-[8px] os-glass-control text-[11px] font-semibold text-ink cursor-pointer"
                >
                  Mon–Fri
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, operatingDays: [...ALL_WEEKDAYS] }))
                  }
                  className="min-h-[30px] px-2.5 rounded-[8px] os-glass-control text-[11px] font-semibold text-ink cursor-pointer"
                >
                  All 7 Days
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {ALL_WEEKDAYS.map((day) => {
                const isOpen = draft.operatingDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={isOpen}
                    onClick={() => toggleOperatingDay(day)}
                    className={`min-h-[52px] px-3 py-2 rounded-[12px] border text-left transition-colors cursor-pointer ${
                      isOpen
                        ? 'os-glass-control-active text-ink border-accent/50'
                        : 'surface-inset text-ink-muted border-line hover:text-ink'
                    }`}
                  >
                    <div className="text-xs font-semibold">{day.slice(0, 3)}</div>
                    <div
                      className={`font-mono text-[10px] mt-0.5 ${
                        isOpen ? 'text-accent-soft' : 'text-ink-muted'
                      }`}
                    >
                      {isOpen ? 'OPEN' : 'CLOSED'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Available Booking Arrival Time Slots */}
          <div className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] font-semibold text-ink-muted">
                  2. AVAILABLE BOOKING TIME SLOTS ({draft.bookingTimeSlots.length}/12)
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  Customers choose one of these arrival windows when booking. Edit, reorder, remove,
                  or add custom slots.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, bookingTimeSlots: [...TIME_WINDOWS] }))
                }
                className="min-h-[32px] px-3 rounded-[8px] os-glass-control text-[11px] font-semibold text-ink-secondary cursor-pointer"
              >
                Restore Default 3 Slots
              </button>
            </div>

            <div className="space-y-2">
              {draft.bookingTimeSlots.map((slot, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-ink-muted w-6 text-right tabular-nums">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    maxLength={40}
                    aria-label={`Time slot ${index + 1}`}
                    value={slot}
                    onChange={(e) => handleUpdateSlot(index, e.target.value)}
                    className="flex-1 min-h-[40px] px-3 rounded-[10px] input-inset text-sm text-ink"
                  />
                  <button
                    type="button"
                    aria-label={`Move slot ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => handleMoveSlot(index, -1)}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[10px] os-glass-control text-ink-secondary disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move slot ${index + 1} down`}
                    disabled={index === draft.bookingTimeSlots.length - 1}
                    onClick={() => handleMoveSlot(index, 1)}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[10px] os-glass-control text-ink-secondary disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove time slot ${slot}`}
                    onClick={() => handleRemoveSlot(index)}
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-[10px] os-glass-control text-ink-secondary hover:text-accent-soft cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <input
                type="text"
                maxLength={40}
                value={newSlotInput}
                onChange={(e) => setNewSlotInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSlot();
                  }
                }}
                placeholder="Add new slot, e.g. 5:00 PM – 7:00 PM or 9:00 AM – 11:00 AM"
                className="flex-1 min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="min-h-[40px] px-4 rounded-[10px] os-glass-control text-ink text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Add Time Slot
              </button>
            </div>
          </div>

          {/* 3. Blackout Dates (Holidays, Vacations, Blocked Days) */}
          <div className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
                  <Ban className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  3. BLACKOUT DATES ({draft.blackoutDates.length}/90)
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  Block specific dates or multi-day vacations. Blocked dates are automatically
                  removed from quick-pick buttons and rejected if manually selected.
                </p>
              </div>
              {pastBlackoutCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearPastBlackouts}
                  className="min-h-[32px] px-3 rounded-[8px] os-glass-control text-[11px] font-semibold text-ink-secondary cursor-pointer"
                >
                  Clear {pastBlackoutCount} Past Date{pastBlackoutCount === 1 ? '' : 's'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Single Date */}
              <div className="rounded-[12px] surface-inset p-3.5 space-y-2">
                <label htmlFor="add-blackout-single" className="block text-xs font-semibold text-ink">
                  Block a Single Date
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="add-blackout-single"
                    type="date"
                    min={todayDateKey}
                    value={singleBlackoutDate}
                    onChange={(e) => setSingleBlackoutDate(e.target.value)}
                    className="flex-1 min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddSingleBlackout}
                    className="min-h-[40px] px-3.5 rounded-[10px] os-glass-control text-ink text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Block Date
                  </button>
                </div>
              </div>

              {/* Date Range */}
              <div className="rounded-[12px] surface-inset p-3.5 space-y-2">
                <span className="block text-xs font-semibold text-ink">
                  Block a Date Range (Vacation / Time Off)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    aria-label="Blackout range start date"
                    type="date"
                    min={todayDateKey}
                    value={rangeStartDate}
                    onChange={(e) => setRangeStartDate(e.target.value)}
                    className="flex-1 min-w-[130px] min-h-[40px] px-2.5 rounded-[10px] input-inset text-xs"
                  />
                  <span className="text-xs text-ink-muted">to</span>
                  <input
                    aria-label="Blackout range end date"
                    type="date"
                    min={rangeStartDate || todayDateKey}
                    value={rangeEndDate}
                    onChange={(e) => setRangeEndDate(e.target.value)}
                    className="flex-1 min-w-[130px] min-h-[40px] px-2.5 rounded-[10px] input-inset text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddBlackoutRange}
                    className="min-h-[40px] px-3.5 rounded-[10px] os-cta-glow text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Block Range
                  </button>
                </div>
              </div>
            </div>

            {/* Active Blackout Chips */}
            {draft.blackoutDates.length === 0 ? (
              <p className="text-xs text-ink-muted py-2">
                No blackout dates set. All selected weekly operating days are open for bookings.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {draft.blackoutDates.map((dateKey) => {
                  const isPast = dateKey < todayDateKey;
                  return (
                    <span
                      key={dateKey}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-xs font-mono ${
                        isPast
                          ? 'surface-inset text-ink-muted line-through'
                          : 'bg-accent/15 border-accent/40 text-accent-soft font-semibold'
                      }`}
                    >
                      <span>
                        {formatBookingDateShort(dateKey)} ({dateKey})
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove blackout date ${dateKey}`}
                        onClick={() => handleRemoveBlackout(dateKey)}
                        className="hover:text-ink cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="space-y-1 pt-2 border-t border-line">
              <label htmlFor="edit-blackout-notice" className="text-xs font-semibold text-ink">
                Message Shown When a Customer Picks a Blackout Date
              </label>
              <input
                id="edit-blackout-notice"
                type="text"
                maxLength={200}
                value={draft.blackoutNotice}
                onChange={(e) => setDraft({ ...draft, blackoutNotice: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          {/* 4. Advance Booking Notice Window (Lead Time) */}
          {(() => {
            const safeLeadDays = normalizeBookingLeadDays(
              draft.bookingLeadDays,
              DEFAULT_BOOKING_LEAD_DAYS,
            );
            const previewEarliestKey = getEarliestBookableDateKey(new Date(), safeLeadDays);
            return (
              <div className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                      4. ADVANCE BOOKING NOTICE WINDOW (LEAD TIME)
                    </div>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Block upcoming days automatically so you have time to confirm bookings and
                      prepare parts. Admin manual edits are never restricted.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { days: 0, label: 'Same-day (0d)' },
                      { days: 1, label: '1 day' },
                      { days: 2, label: '2 days' },
                      { days: 3, label: '3 days' },
                      { days: 5, label: '5 days' },
                      { days: 7, label: '7 days' },
                    ].map((preset) => {
                      const active = safeLeadDays === preset.days;
                      return (
                        <button
                          key={preset.days}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, bookingLeadDays: preset.days }))
                          }
                          className={`min-h-[30px] px-2.5 rounded-[8px] text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'os-glass-control-active text-ink'
                              : 'os-glass-control text-ink-secondary hover:text-ink'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 items-center">
                  <div className="space-y-1">
                    <label htmlFor="edit-booking-lead-days" className="block text-xs font-semibold text-ink">
                      Blocked Lead Window (0–{MAX_BOOKING_LEAD_DAYS} days)
                    </label>
                    <input
                      id="edit-booking-lead-days"
                      type="number"
                      min={0}
                      max={MAX_BOOKING_LEAD_DAYS}
                      step={1}
                      value={safeLeadDays}
                      onChange={(e) => {
                        const nextVal = normalizeBookingLeadDays(e.target.value, 0);
                        setDraft((prev) => ({ ...prev, bookingLeadDays: nextVal }));
                      }}
                      className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm font-mono tabular-nums"
                    />
                  </div>

                  <div className="rounded-[12px] surface-inset px-4 py-3 text-xs text-ink-secondary leading-relaxed">
                    {safeLeadDays === 0 ? (
                      <span>
                        <strong className="text-ink">Same-day booking enabled:</strong>{' '}
                        Customers can book starting today ({formatBookingDate(previewEarliestKey)}).
                      </span>
                    ) : (
                      <span>
                        <strong className="text-ink">
                          {safeLeadDays}-day no-booking window active:
                        </strong>{' '}
                        {safeLeadDays === 1
                          ? 'Today is blocked.'
                          : safeLeadDays === 2
                            ? 'Today and tomorrow are blocked.'
                            : `Today and the next ${safeLeadDays - 1} days are blocked.`}{' '}
                        Earliest calendar date customers can select:{' '}
                        <strong className="text-ink">
                          {formatBookingDate(previewEarliestKey)}
                        </strong>
                        .
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SECTION 3: HOME PAGE */}
      {section === 'home' && (
        <div className="space-y-5">
          {/* Landing Page Hero Picture Manager */}
          <div className="rounded-[16px] bg-surface-raised border border-line p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
                  LANDING PAGE HERO PICTURE
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  Pick a photo directly from your server&apos;s assets folder, upload from your
                  device, paste any image link, or choose a built-in preset below.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowHeroServerAssets((prev) => !prev)}
                  aria-expanded={showHeroServerAssets}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    showHeroServerAssets
                      ? 'os-cta-glow'
                      : 'os-glass-control text-ink'
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  {showHeroServerAssets ? 'Hide Server Assets' : 'Browse Server Assets'}
                </button>
                <input
                  ref={heroFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleHeroFileSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingHeroImage}
                  onClick={() => heroFileInputRef.current?.click()}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-[10px] os-glass-control disabled:opacity-60 text-ink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  {uploadingHeroImage ? 'Uploading...' : 'Upload Photo'}
                </button>
                {draft.heroImageUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      handleSelectHeroPreset('preset:studio', DEFAULT_HERO_IMAGE_ALT)
                    }
                    className="min-h-[36px] px-3 py-1.5 rounded-[10px] os-glass-control text-xs font-semibold text-ink-secondary cursor-pointer"
                  >
                    Use Default Photo
                  </button>
                )}
              </div>
            </div>

            {heroImageFeedback && (
              <p
                role={heroImageFeedback.tone === 'error' ? 'alert' : 'status'}
                className={`rounded-[10px] px-3.5 py-2 text-xs font-medium border ${
                  heroImageFeedback.tone === 'error'
                    ? 'bg-accent/15 border-accent/40 text-accent-soft'
                    : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-200'
                }`}
              >
                {heroImageFeedback.message}
              </p>
            )}

            {/* Live 16:9 Preview matching HomePage */}
            <div className="relative rounded-[16px] overflow-hidden border border-black/12 bg-[#111114] aspect-[16/9] max-h-[280px] w-full">
              <SafeImage
                src={resolveHeroImageSrc(draft.heroImageUrl)}
                fallbackSrc={DEFAULT_HERO_IMAGE_SRC}
                alt={draft.heroImageAlt || DEFAULT_SITE_SETTINGS.heroImageAlt}
                fallbackTitle="Landing Page Preview"
                loading="eager"
                className="w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#09090B]/85 via-[#09090B]/20 to-transparent"
                aria-hidden="true"
              />
              <div className="absolute bottom-0 inset-x-0 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] text-[#D4D4D8]">
                    {draft.studioKicker.toUpperCase()} · {draft.dispatchPolicyNote.toUpperCase()}
                  </div>
                  <p className="text-sm sm:text-base font-semibold leading-snug">
                    {draft.studioHeadline}
                  </p>
                </div>
                <span className="font-mono text-[10px] text-[#E4E4E7] shrink-0">
                  LIVE PREVIEW
                </span>
              </div>
            </div>

            {/* Server Assets Folder Picker */}
            {showHeroServerAssets && (
              <ServerAssetPicker
                theme="light"
                selectedUrl={draft.heroImageUrl}
                actionHint="Click any photo to use it as the landing page hero"
                onSelect={(asset) => {
                  const cleanLabel = asset.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
                  setDraft((prev) => ({
                    ...prev,
                    heroImageUrl: asset.url,
                    heroImageAlt: prev.heroImageAlt.trim()
                      ? prev.heroImageAlt
                      : cleanLabel || DEFAULT_HERO_IMAGE_ALT,
                  }));
                  setHeroImageFeedback({
                    tone: 'ok',
                    message: `Selected "${asset.name}" from ${asset.folderLabel}. Click "Publish All Site Changes" to make it live.`,
                  });
                }}
              />
            )}

            {/* Built-in Presets */}
            <div className="space-y-2">
              <div className="font-mono text-[10px] font-semibold text-ink-muted">
                QUICK BUILT-IN PHOTO PRESETS
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {HERO_PRESET_OPTIONS.map((preset) => {
                  const cleanCurrent = sanitizeHeroImageUrl(draft.heroImageUrl);
                  const isSelected =
                    (preset.id === 'preset:studio' &&
                      (cleanCurrent === '' || cleanCurrent === 'preset:studio')) ||
                    cleanCurrent === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectHeroPreset(preset.id, preset.defaultAlt)}
                      className={`group rounded-[12px] overflow-hidden border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-accent ring-2 ring-accent/25 bg-accent/10'
                          : 'border-line hover:border-accent/50 surface-inset'
                      }`}
                    >
                      <div className="relative h-20 w-full bg-[#111114] overflow-hidden">
                        <img
                          src={preset.previewSrc}
                          alt={preset.label}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        />
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <div className="px-2.5 py-2">
                        <div className="text-xs font-semibold text-ink leading-tight">
                          {preset.label}
                        </div>
                        <div className="text-[11px] text-ink-muted leading-tight mt-0.5">
                          {preset.caption}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom URL & Alt Text */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="edit-hero-image-url"
                  className="text-xs font-semibold inline-flex items-center gap-1.5 text-ink"
                >
                  <Link2 className="w-3.5 h-3.5 text-ink-muted" aria-hidden="true" />
                  Custom Image URL (Optional — leave blank for default)
                </label>
                <input
                  id="edit-hero-image-url"
                  type="text"
                  maxLength={MAX_HERO_IMAGE_URL_LEN}
                  value={draft.heroImageUrl}
                  onChange={(e) => {
                    setDraft({ ...draft, heroImageUrl: e.target.value });
                    if (heroImageFeedback?.tone === 'error') {
                      setHeroImageFeedback(null);
                    }
                  }}
                  placeholder="https://example.com/my-scooter-photo.jpg or /assets/my-photo.jpg"
                  className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-xs font-mono"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="edit-hero-image-alt" className="text-xs font-semibold text-ink">
                  Image Description (Alt Text for SEO &amp; Accessibility)
                </label>
                <input
                  id="edit-hero-image-alt"
                  type="text"
                  maxLength={MAX_HERO_IMAGE_ALT_LEN}
                  value={draft.heroImageAlt}
                  onChange={(e) => setDraft({ ...draft, heroImageAlt: e.target.value })}
                  placeholder="Describe what appears in your landing page photo"
                  className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-hero-eyebrow" className="text-xs font-semibold">
                Hero Eyebrow Label
              </label>
              <input
                id="edit-hero-eyebrow"
                type="text"
                maxLength={80}
                value={draft.heroEyebrow}
                onChange={(e) => setDraft({ ...draft, heroEyebrow: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-studio-kicker" className="text-xs font-semibold">
                Hero Banner Kicker (Above Studio Photo Headline)
              </label>
              <input
                id="edit-studio-kicker"
                type="text"
                maxLength={80}
                value={draft.studioKicker}
                onChange={(e) => setDraft({ ...draft, studioKicker: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-hero-headline" className="text-xs font-semibold">
              Main Hero Headline
            </label>
            <input
              id="edit-hero-headline"
              type="text"
              maxLength={160}
              value={draft.heroHeadline}
              onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
              className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-hero-subcopy" className="text-xs font-semibold">
              Hero Intro Paragraph
            </label>
            <textarea
              id="edit-hero-subcopy"
              rows={3}
              maxLength={360}
              value={draft.heroSubcopy}
              onChange={(e) => setDraft({ ...draft, heroSubcopy: e.target.value })}
              className="w-full p-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-hero-cta-primary" className="text-xs font-semibold">
                Hero Primary Button Text
              </label>
              <input
                id="edit-hero-cta-primary"
                type="text"
                maxLength={50}
                value={draft.heroPrimaryCta}
                onChange={(e) => setDraft({ ...draft, heroPrimaryCta: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-hero-cta-secondary" className="text-xs font-semibold">
                Hero Secondary Button Text
              </label>
              <input
                id="edit-hero-cta-secondary"
                type="text"
                maxLength={50}
                value={draft.heroSecondaryCta}
                onChange={(e) => setDraft({ ...draft, heroSecondaryCta: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-studio-headline" className="text-xs font-semibold">
              Studio Banner Headline
            </label>
            <input
              id="edit-studio-headline"
              type="text"
              maxLength={160}
              value={draft.studioHeadline}
              onChange={(e) => setDraft({ ...draft, studioHeadline: e.target.value })}
              className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          {/* Editable 4 Launchpad Module Cards */}
          <div className="space-y-3 pt-2 border-t border-line">
            <div className="font-mono text-[11px] font-semibold text-ink-muted">
              HOME PAGE FEATURE MODULE CARDS (BOTTOM 4 CARDS)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {HOME_CARD_LABELS.map((label, idx) => (
                <div
                  key={label}
                  className="rounded-[14px] bg-surface-raised border border-line p-4 space-y-2.5"
                >
                  <div className="font-mono text-[11px] font-semibold text-ink-muted">{label}</div>
                  <input
                    type="text"
                    maxLength={60}
                    aria-label={`${label} title`}
                    value={draft.homeCardTitles[idx] ?? ''}
                    onChange={(e) => updateHomeCardField('homeCardTitles', idx, e.target.value)}
                    placeholder="Card Title"
                    className="w-full min-h-[38px] px-3 rounded-[8px] input-inset text-sm font-medium"
                  />
                  <textarea
                    rows={2}
                    maxLength={200}
                    aria-label={`${label} description`}
                    value={draft.homeCardDescriptions[idx] ?? ''}
                    onChange={(e) =>
                      updateHomeCardField('homeCardDescriptions', idx, e.target.value)
                    }
                    placeholder="Card description"
                    className="w-full p-2.5 rounded-[8px] input-inset text-xs leading-relaxed"
                  />
                  <input
                    type="text"
                    maxLength={40}
                    aria-label={`${label} button label`}
                    value={draft.homeCardCtas[idx] ?? ''}
                    onChange={(e) => updateHomeCardField('homeCardCtas', idx, e.target.value)}
                    placeholder="Link CTA label"
                    className="w-full min-h-[36px] px-3 rounded-[8px] input-inset text-xs font-semibold"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: PRICING & LABOR LISTS */}
      {section === 'pricing' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-pricing-eyebrow" className="text-xs font-semibold">
                Pricing Page Eyebrow
              </label>
              <input
                id="edit-pricing-eyebrow"
                type="text"
                maxLength={100}
                value={draft.pricingEyebrow}
                onChange={(e) => setDraft({ ...draft, pricingEyebrow: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-pricing-headline" className="text-xs font-semibold">
                Pricing Page Headline
              </label>
              <input
                id="edit-pricing-headline"
                type="text"
                maxLength={140}
                value={draft.pricingHeadline}
                onChange={(e) => setDraft({ ...draft, pricingHeadline: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-pricing-intro" className="text-xs font-semibold">
              Pricing Intro Paragraph
            </label>
            <textarea
              id="edit-pricing-intro"
              rows={2}
              maxLength={360}
              value={draft.pricingIntro}
              onChange={(e) => setDraft({ ...draft, pricingIntro: e.target.value })}
              className="w-full p-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-standup-items" className="text-xs font-semibold">
                Stand-Up E-Scooter Hourly Labor Items (One per line)
              </label>
              <textarea
                id="edit-standup-items"
                rows={7}
                value={standupText}
                onChange={(e) => setStandupText(e.target.value)}
                className="w-full p-3 rounded-[10px] input-inset text-xs font-mono leading-relaxed"
              />
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="edit-mobility-items" className="text-xs font-semibold">
                  Mobility Scooter Hourly Labor Items (One per line)
                </label>
                <textarea
                  id="edit-mobility-items"
                  rows={4}
                  value={mobilityText}
                  onChange={(e) => setMobilityText(e.target.value)}
                  className="w-full p-3 rounded-[10px] input-inset text-xs font-mono leading-relaxed"
                />
              </div>
              <p className="text-xs text-ink-muted">
                Edit individual service cards, prices, and packages directly in the{' '}
                <strong>Pricing &amp; Service Catalog</strong> section right below this editor.
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-estimate-rules" className="text-xs font-semibold">
              “How Estimates Work” Bullet Rules (One per line)
            </label>
            <textarea
              id="edit-estimate-rules"
              rows={6}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              className="w-full p-3 rounded-[10px] input-inset text-xs font-mono leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* SECTION 5: REVIEWS & BRANDS */}
      {section === 'reviews' && (
        <div className="space-y-4">
          {onOpenCodeSnippets && (
            <div className="rounded-[14px] bg-surface-raised border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="font-mono text-[11px] font-semibold text-ink-muted">
                  LIVE GOOGLE REVIEWS EMBED SCRIPT
                </div>
                <p className="text-xs text-ink-secondary leading-relaxed">
                  Swap your Trustindex reviews code snippet or add other widgets anytime in the{' '}
                  <strong className="text-ink">Code Snippets</strong> tab.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCodeSnippets}
                className="min-h-[38px] px-3.5 py-2 rounded-[10px] os-glass-control text-ink text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                Edit Reviews Code Snippet
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-reviews-eyebrow" className="text-xs font-semibold">
                Reviews Page Eyebrow
              </label>
              <input
                id="edit-reviews-eyebrow"
                type="text"
                maxLength={100}
                value={draft.reviewsEyebrow}
                onChange={(e) => setDraft({ ...draft, reviewsEyebrow: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-reviews-headline" className="text-xs font-semibold">
                Reviews Page Headline
              </label>
              <input
                id="edit-reviews-headline"
                type="text"
                maxLength={140}
                value={draft.reviewsHeadline}
                onChange={(e) => setDraft({ ...draft, reviewsHeadline: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-reviews-widget-kicker" className="text-xs font-semibold">
                Live Reviews Box Kicker
              </label>
              <input
                id="edit-reviews-widget-kicker"
                type="text"
                maxLength={80}
                value={draft.reviewsWidgetKicker}
                onChange={(e) => setDraft({ ...draft, reviewsWidgetKicker: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-reviews-widget-heading" className="text-xs font-semibold">
                Live Reviews Box Heading
              </label>
              <input
                id="edit-reviews-widget-heading"
                type="text"
                maxLength={120}
                value={draft.reviewsWidgetHeading}
                onChange={(e) => setDraft({ ...draft, reviewsWidgetHeading: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-reviews-intro" className="text-xs font-semibold">
                Reviews Intro Text
              </label>
              <textarea
                id="edit-reviews-intro"
                rows={3}
                maxLength={360}
                value={draft.reviewsIntro}
                onChange={(e) => setDraft({ ...draft, reviewsIntro: e.target.value })}
                className="w-full p-3 rounded-[10px] input-inset text-sm"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="set-google-place-id" className="text-xs font-semibold">
                  Google Business Profile Place ID (Optional)
                </label>
                <a
                  href="https://developers.google.com/maps/documentation/javascript/examples/places-placeid-finder?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-semibold text-accent-soft hover:underline inline-flex items-center gap-1"
                >
                  Find Place ID
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
              <input
                id="set-google-place-id"
                type="text"
                value={draft.googlePlaceId}
                onChange={(e) => setDraft({ ...draft, googlePlaceId: e.target.value })}
                placeholder="Optional ChIJ... ID"
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-supported-brands" className="text-xs font-semibold">
              Supported Scooter Makes / Brands (One per line, max 30)
            </label>
            <textarea
              id="edit-supported-brands"
              rows={6}
              value={brandsText}
              onChange={(e) => setBrandsText(e.target.value)}
              className="w-full p-3 rounded-[10px] input-inset text-xs font-mono leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* SECTION 6: BOOKING PAGE COPY */}
      {section === 'booking' && (
        <div className="space-y-4">
          <div className="rounded-[14px] bg-surface-raised border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="font-mono text-[11px] font-semibold text-ink-muted">
                OPEN DAYS, ARRIVAL SLOTS &amp; BLACKOUT DATES
              </div>
              <p className="text-xs text-ink-secondary">
                Currently open <strong className="text-ink">{formatOperatingDaysSummary(draft.operatingDays)}</strong> ·{' '}
                <strong className="text-ink">{draft.bookingTimeSlots.length}</strong> arrival slots ·{' '}
                <strong className="text-ink">
                  {normalizeBookingLeadDays(draft.bookingLeadDays, DEFAULT_BOOKING_LEAD_DAYS)}d
                </strong>{' '}
                advance notice · <strong className="text-ink">{draft.blackoutDates.length}</strong> blackout dates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSection('availability')}
              className="min-h-[38px] px-3.5 py-2 rounded-[10px] os-glass-control text-ink text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
              Edit Slots &amp; Blackouts
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-booking-headline" className="text-xs font-semibold">
              Booking Page Headline
            </label>
            <input
              id="edit-booking-headline"
              type="text"
              maxLength={140}
              value={draft.bookingHeadline}
              onChange={(e) => setDraft({ ...draft, bookingHeadline: e.target.value })}
              className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-booking-intro" className="text-xs font-semibold">
              Booking Page Intro Text
            </label>
            <textarea
              id="edit-booking-intro"
              rows={3}
              maxLength={360}
              value={draft.bookingIntro}
              onChange={(e) => setDraft({ ...draft, bookingIntro: e.target.value })}
              className="w-full p-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-booking-submit" className="text-xs font-semibold">
                Submit Button Label
              </label>
              <input
                id="edit-booking-submit"
                type="text"
                maxLength={60}
                value={draft.bookingSubmitLabel}
                onChange={(e) => setDraft({ ...draft, bookingSubmitLabel: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-booking-note" className="text-xs font-semibold">
                Below-Button Confirmation Note
              </label>
              <input
                id="edit-booking-note"
                type="text"
                maxLength={240}
                value={draft.bookingNoUpfrontNote}
                onChange={(e) => setDraft({ ...draft, bookingNoUpfrontNote: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION 7: POLICIES */}
      {section === 'policies' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 w-full sm:w-72">
              <label htmlFor="edit-policy-date" className="text-xs font-semibold">
                Policy Effective Date
              </label>
              <input
                id="edit-policy-date"
                type="text"
                maxLength={60}
                value={draft.policyEffectiveDate}
                onChange={(e) => setDraft({ ...draft, policyEffectiveDate: e.target.value })}
                className="w-full min-h-[40px] px-3 rounded-[10px] input-inset text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/warranty')}
                className="min-h-[36px] px-3 py-1.5 rounded-[10px] os-glass-control text-ink text-xs font-semibold cursor-pointer"
              >
                Open Warranty
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/terms')}
                className="min-h-[36px] px-3 py-1.5 rounded-[10px] os-glass-control text-ink text-xs font-semibold cursor-pointer"
              >
                Open Terms
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="min-h-[36px] px-3 py-1.5 rounded-[10px] os-glass-control text-ink text-xs font-semibold cursor-pointer"
              >
                Open Privacy
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-warranty-note" className="text-xs font-semibold">
              Warranty Page — Main Coverage Statement
            </label>
            <textarea
              id="edit-warranty-note"
              rows={3}
              maxLength={600}
              value={draft.warrantyHighlightNote}
              onChange={(e) => setDraft({ ...draft, warrantyHighlightNote: e.target.value })}
              className="w-full p-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-warranty-covered" className="text-xs font-semibold">
                Warranty — Covered Workmanship Items (One per line)
              </label>
              <textarea
                id="edit-warranty-covered"
                rows={4}
                value={warrantyCoveredText}
                onChange={(e) => setWarrantyCoveredText(e.target.value)}
                className="w-full p-3 rounded-[10px] input-inset text-xs font-mono leading-relaxed"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-warranty-excluded" className="text-xs font-semibold">
                Warranty — What Is Not Covered (One per line)
              </label>
              <textarea
                id="edit-warranty-excluded"
                rows={4}
                value={warrantyExcludedText}
                onChange={(e) => setWarrantyExcludedText(e.target.value)}
                className="w-full p-3 rounded-[10px] input-inset text-xs font-mono leading-relaxed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="edit-warranty-parts" className="text-xs font-semibold">
                Warranty — Parts &amp; Customer-Supplied Parts Note
              </label>
              <textarea
                id="edit-warranty-parts"
                rows={3}
                maxLength={600}
                value={draft.warrantyPartsNote}
                onChange={(e) => setDraft({ ...draft, warrantyPartsNote: e.target.value })}
                className="w-full p-3 rounded-[10px] input-inset text-sm"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-warranty-batteries" className="text-xs font-semibold">
                Warranty — Batteries &amp; Special-Order Returns Note
              </label>
              <textarea
                id="edit-warranty-batteries"
                rows={3}
                maxLength={600}
                value={draft.warrantyBatteriesNote}
                onChange={(e) => setDraft({ ...draft, warrantyBatteriesNote: e.target.value })}
                className="w-full p-3 rounded-[10px] input-inset text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-terms-note" className="text-xs font-semibold">
              Terms of Service — Section 1 (Mobile Service Scope &amp; Safety)
            </label>
            <textarea
              id="edit-terms-note"
              rows={3}
              maxLength={600}
              value={draft.termsScopeNote}
              onChange={(e) => setDraft({ ...draft, termsScopeNote: e.target.value })}
              className="w-full p-3 rounded-[10px] input-inset text-sm"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-privacy-note" className="text-xs font-semibold">
              Privacy Policy — Section 1 Intro
            </label>
            <textarea
              id="edit-privacy-note"
              rows={2}
              maxLength={600}
              value={draft.privacyIntroNote}
              onChange={(e) => setDraft({ ...draft, privacyIntroNote: e.target.value })}
              className="w-full p-3 rounded-[10px] input-inset text-sm"
            />
          </div>
        </div>
      )}

      {/* SECTION 8: AI ASSISTANT KNOWLEDGE */}
      {section === 'assistant' && (
        <div className="space-y-4">
          <div className="rounded-[14px] bg-surface-raised border border-line p-4 space-y-2">
            <div className="font-mono text-[11px] font-semibold text-ink-muted flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5 text-accent-soft" aria-hidden="true" />
              AUTOMATIC LIVE SYNC TO CHAT &amp; VOICE ASSISTANT
            </div>
            <p className="text-xs text-ink-secondary leading-relaxed">
              Your AI chat and voice assistant automatically reads your live pricing catalog, hourly
              rate (<strong className="text-ink">${draft.hourlyRate}/hr</strong>), warranty ({draft.warrantyDays} days),
              open days (<strong className="text-ink">{formatOperatingDaysSummary(draft.operatingDays)}</strong>),
              arrival slots (<strong className="text-ink">{draft.bookingTimeSlots.length}</strong>),{' '}
              <strong className="text-ink">
                {normalizeBookingLeadDays(draft.bookingLeadDays, DEFAULT_BOOKING_LEAD_DAYS)}-day
              </strong>{' '}
              advance notice window, and upcoming blackout dates (
              <strong className="text-ink">{draft.blackoutDates.filter((d) => d >= todayDateKey).length}</strong>).
            </p>
          </div>

          <div className="space-y-1">
            <label htmlFor="edit-ai-custom" className="text-xs font-semibold">
              Custom AI Assistant Notes, Seasonal Announcements &amp; Extra FAQs (Optional, max
              1,500 chars)
            </label>
            <textarea
              id="edit-ai-custom"
              rows={7}
              maxLength={1500}
              value={draft.aiCustomInstructions}
              onChange={(e) => setDraft({ ...draft, aiCustomInstructions: e.target.value })}
              placeholder="Example: We currently have Segway Max G2 10x2.5 tubeless tires in stock for same-visit swaps. We do not repair gas mopeds or e-bikes. For parking garages without clearance, we meet riders on the street level."
              className="w-full p-3.5 rounded-[10px] input-inset text-sm leading-relaxed"
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted">
              <span>Applies to both Text Chat and Live Voice conversations immediately on publish.</span>
              <span className="tabular-nums">{draft.aiCustomInstructions.length}/1500</span>
            </div>
          </div>
        </div>
      )}

      {previewingMaintenance && (
        <MaintenanceScreen
          settings={draft}
          previewMode
          onExitPreview={() => setPreviewingMaintenance(false)}
        />
      )}
    </form>
  );
}
