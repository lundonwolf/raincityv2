import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_SETTINGS } from '../data/scooterData';
import {
  clampFiniteNumber,
  mergeSiteSettingsDocs,
  partitionSiteSettingsForFirestore,
  stripLegacyTravelFeeText,
  trimRequiredStr,
} from './siteSettingsStorage';

test('partitionSiteSettingsForFirestore covers every SiteSettings key exactly once with no overlap', () => {
  const partitioned = partitionSiteSettingsForFirestore(DEFAULT_SITE_SETTINGS);
  const THEME_FLAT_KEYS = new Set([
    'themeAccentOverride',
    'themeEcoOverride',
    'themeSurfaceContrast',
    'themeCornerRadius',
    'themeGlowIntensity',
    'themeSchemaVersion',
  ]);
  const mainLogicalKeys = Object.keys(partitioned.main).filter((k) => !THEME_FLAT_KEYS.has(k));
  const allPartitionKeys = [
    ...mainLogicalKeys,
    'themeCustomization',
    ...Object.keys(partitioned.availability),
    ...Object.keys(partitioned.homePricing),
    ...Object.keys(partitioned.reviewsPolicies),
    'typography',
  ];

  const uniqueKeys = new Set(allPartitionKeys);
  assert.equal(uniqueKeys.size, allPartitionKeys.length, 'No duplicate keys across partitions');

  const expectedKeys = Object.keys(DEFAULT_SITE_SETTINGS).sort();
  assert.deepEqual([...uniqueKeys].sort(), expectedKeys);
  assert.equal(partitioned.typography.timeFont, 'jetbrains-mono');
  assert.equal(partitioned.typography.h1Font, 'outfit');
  assert.equal(partitioned.main.themeSurfaceContrast, 'balanced');
  assert.equal(partitioned.main.themeCornerRadius, 'balanced');
  assert.equal(partitioned.main.themeGlowIntensity, 'off');
  assert.equal(partitioned.main.themeSchemaVersion, 2);
});

test('partitionSiteSettingsForFirestore enforces required minLengths and preserves numeric 0', () => {
  const partitioned = partitionSiteSettingsForFirestore({
    ...DEFAULT_SITE_SETTINGS,
    businessName: '  ',
    tagline: 'hi',
    phoneDisplay: '123',
    email: 'a@b',
    hoursShort: 'TBD',
    dispatchPolicyNote: 'No',
    hourlyRate: 0,
    warrantyDays: 0,
    googlePlaceId: 'ChIJ-z3T_XkQkFQRHDocmda248A!@#',
    colorPalette: 'invalid-palette' as unknown as typeof DEFAULT_SITE_SETTINGS.colorPalette,
    blackoutDates: ['2026-12-25', 'invalid-date', '2026-12-24'],
    bookingLeadDays: 0,
  });

  assert.equal(partitioned.main.businessName, DEFAULT_SITE_SETTINGS.businessName);
  assert.equal(partitioned.main.tagline, DEFAULT_SITE_SETTINGS.tagline);
  assert.equal(partitioned.main.phoneDisplay, DEFAULT_SITE_SETTINGS.phoneDisplay);
  assert.equal(partitioned.main.email, DEFAULT_SITE_SETTINGS.email);
  assert.equal(partitioned.main.hoursShort, DEFAULT_SITE_SETTINGS.hoursShort);
  assert.equal(partitioned.main.dispatchPolicyNote, DEFAULT_SITE_SETTINGS.dispatchPolicyNote);
  assert.equal(partitioned.main.hourlyRate, 0);
  assert.equal(partitioned.main.warrantyDays, 0);
  assert.equal(partitioned.main.googlePlaceId, 'ChIJ-z3T_XkQkFQRHDocmda248A');
  assert.equal(partitioned.main.colorPalette, 'porcelain-slate');
  assert.deepEqual(partitioned.availability.blackoutDates, ['2026-12-24', '2026-12-25']);
  assert.equal(partitioned.availability.bookingLeadDays, 0);
});

test('mergeSiteSettingsDocs preserves legacy fields on siteSettings/main before migration', () => {
  const legacyMain = {
    businessName: 'Rain City Scooter',
    googlePlaceId: 'ChIJ-z3T_XkQkFQRHDocmda248A',
    pricingEyebrow: 'Service Menu - Invoiced After The Job Is Complete',
    pricingHeadline: 'No hidden fees or surprises',
    heroSubcopy: 'Custom hero copy from legacy main doc.',
    hourlyRate: 50,
  };

  const merged = mergeSiteSettingsDocs({
    main: legacyMain,
    availability: null,
    homePricing: null,
    reviewsPolicies: null,
  });

  assert.equal(merged.googlePlaceId, 'ChIJ-z3T_XkQkFQRHDocmda248A');
  assert.equal(merged.pricingEyebrow, 'Service Menu - Invoiced After The Job Is Complete');
  assert.equal(merged.pricingHeadline, 'No hidden fees or surprises');
  assert.equal(merged.heroSubcopy, 'Custom hero copy from legacy main doc.');
  assert.equal(merged.hourlyRate, 50);
  assert.equal(merged.colorPalette, 'porcelain-slate');
  assert.deepEqual(merged.operatingDays, DEFAULT_SITE_SETTINGS.operatingDays);
  assert.deepEqual(merged.blackoutDates, []);
  assert.equal(merged.bookingLeadDays, 3);
});

test('mergeSiteSettingsDocs prefers split sub-documents over legacy fields on main', () => {
  const merged = mergeSiteSettingsDocs({
    main: {
      pricingHeadline: 'Old Legacy Headline',
      bookingHeadline: 'Old Legacy Booking Headline',
    },
    homePricing: {
      pricingHeadline: 'Updated Split Pricing Headline',
    },
    availability: {
      bookingHeadline: 'Updated Split Booking Headline',
      operatingDays: ['Monday', 'Wednesday', 'Friday'],
      bookingTimeSlots: ['9:00 AM – 11:00 AM', '1:00 PM – 3:00 PM'],
      blackoutDates: ['2026-12-25'],
      bookingLeadDays: 5,
    },
    reviewsPolicies: {
      reviewsHeadline: 'Updated Reviews Headline',
    },
    typography: {
      h1Font: 'orbitron',
      timeFont: 'share-tech-mono',
      paragraphFont: 'manrope',
    },
  });

  assert.equal(merged.pricingHeadline, 'Updated Split Pricing Headline');
  assert.equal(merged.bookingHeadline, 'Updated Split Booking Headline');
  assert.deepEqual(merged.operatingDays, ['Monday', 'Wednesday', 'Friday']);
  assert.deepEqual(merged.bookingTimeSlots, ['9:00 AM – 11:00 AM', '1:00 PM – 3:00 PM']);
  assert.deepEqual(merged.blackoutDates, ['2026-12-25']);
  assert.equal(merged.bookingLeadDays, 5);
  assert.equal(merged.reviewsHeadline, 'Updated Reviews Headline');
  assert.equal(merged.typography.h1Font, 'orbitron');
  assert.equal(merged.typography.timeFont, 'share-tech-mono');
  assert.equal(merged.typography.paragraphFont, 'manrope');
  assert.equal(merged.typography.h2Font, 'outfit');
});

test('trimRequiredStr and clampFiniteNumber handle edge values safely', () => {
  assert.equal(trimRequiredStr('  ok  ', 2, 10, 'Fallback'), 'ok');
  assert.equal(trimRequiredStr('  x  ', 2, 10, 'Fallback'), 'Fallback');
  assert.equal(clampFiniteNumber(0, 0, 500, 45), 0);
  assert.equal(clampFiniteNumber(-10, 0, 500, 45), 0);
  assert.equal(clampFiniteNumber(999, 0, 500, 45), 500);
  assert.equal(clampFiniteNumber(Number.NaN, 0, 500, 45), 45);
});

test('stripLegacyTravelFeeText removes legacy no-travel-fee copy cleanly', () => {
  assert.equal(stripLegacyTravelFeeText('No dispatch or travel fees.'), '');
  assert.equal(stripLegacyTravelFeeText('There are no dispatch or travel fees.'), '');
  assert.equal(
    stripLegacyTravelFeeText('Parts and applicable tax are extra; no dispatch or travel fees.'),
    'Parts and applicable tax are extra.',
  );
  assert.equal(
    stripLegacyTravelFeeText('Straightforward Labor Menu · Zero Travel Charges'),
    'Straightforward Labor Menu',
  );
  assert.equal(
    stripLegacyTravelFeeText('General labor is $45/hour—with zero travel or dispatch fees.'),
    'General labor is $45/hour.',
  );
  assert.equal(
    stripLegacyTravelFeeText('Booking winter tune-ups across Seattle.'),
    'Booking winter tune-ups across Seattle.',
  );
});

