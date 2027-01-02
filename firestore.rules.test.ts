import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');

function readRules(): string {
  const target = fs.existsSync(rulesPath) ? rulesPath : draftPath;
  return fs.readFileSync(target, 'utf8');
}

test('Dirty Dozen security invariants are enforced in Firestore rules', () => {
  const rules = readRules();

  // 1. Default deny safety net
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  // 2. Email spoofing protection: email_verified == true required
  assert.match(rules, /request\.auth\.token\.email_verified == true/);

  // 3. Bootstrapped admin emails present
  assert.match(rules, /ian@raincityscooter\.com/i);
  assert.match(rules, /iglenn@raincityscooter\.com/i);
  assert.match(rules, /lundonwolf@gmail\.com/i);

  // 4. PII isolation: bookings restrict existing reads to booking owner or admin; customers remain strictly admin-only
  assert.match(rules, /match \/bookings\/\{bookingId\}[\s\S]*allow get: if isValidId\(bookingId\) && \(\s*\(isVerifiedUser\(\) && resource == null\)\s*\|\| isBookingOwner\(existing\(\)\)\s*\|\| isAdmin\(\)\s*\);/);
  assert.match(rules, /match \/bookings\/\{bookingId\}[\s\S]*allow list: if isBookingOwner\(resource\.data\) \|\| isAdmin\(\);/);
  assert.match(rules, /match \/customers\/\{customerId\}[\s\S]*allow get: if isValidId\(customerId\) && isAdmin\(\);/);
  assert.match(rules, /match \/customers\/\{customerId\}[\s\S]*allow list: if isAdmin\(\);/);

  // 5. Public booking creation enforces status == 'pending' (or legacy 'new'), empty adminNotes, server timestamps
  assert.match(rules, /incoming\(\)\.status == 'pending'/);
  assert.match(rules, /incoming\(\)\.adminNotes == ''/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);

  // 6. Strict key allowlists (hasAll + hasOnly) and affectedKeys().hasOnly on updates
  assert.ok(rules.includes('data.keys().hasAll('));
  assert.ok(rules.includes('data.keys().hasOnly('));
  assert.ok(rules.includes('affectedKeys().hasOnly('));

  // 7. Path ID hardening & bounded arrays
  assert.ok(rules.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  assert.ok(rules.includes('data.serviceIds.size() <= 12'));

  // 8. Admin role table prevents self-assignment
  assert.match(rules, /match \/admins\/\{uid\}[\s\S]*allow create: if isBootstrappedAdmin\(\)/);

  // 9. Optional googlePlaceId validated cleanly on siteSettings
  assert.ok(rules.includes("'googlePlaceId'"));
  assert.ok(rules.includes("data.googlePlaceId.matches('^[a-zA-Z0-9_\\\\-]*$')"));

  // 10. Admin historical booking imports require isAdmin() and createdAt <= request.time
  assert.ok(rules.includes('incoming().createdAt is timestamp'));
  assert.ok(rules.includes('incoming().createdAt <= request.time'));

  // 11. Full-site editable CMS fields and booking confirmation tracking are validated safely
  assert.ok(rules.includes("'heroHeadline'"));
  assert.ok(rules.includes("'standupHourlyItems'"));
  assert.ok(rules.includes("'supportedBrands'"));
  assert.ok(rules.includes("'confirmationSentAt'"));
  assert.ok(rules.includes("'confirmationMessageId'"));
  assert.ok(rules.includes('function isOptionalStringList('));

  // 12. Customer userAccounts and Master-Gate booking messages enforce strict ownership & Tier-2 customer cancel/delete
  assert.match(rules, /match \/userAccounts\/\{uid\}[\s\S]*allow get: if isValidId\(uid\) && \(\(isVerifiedUser\(\) && request\.auth\.uid == uid\) \|\| isAdmin\(\)\);/);
  assert.match(rules, /match \/messages\/\{messageId\}[\s\S]*allow list: if isMessageOwner\(resource\.data\) \|\| isAdmin\(\);/);
  assert.match(rules, /match \/messages\/\{messageId\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(bookingId\) && isValidId\(messageId\) && \(\s*isAdmin\(\)\s*\|\| \(\s*isMessageOwner\(existing\(\)\)/);
  assert.ok(rules.includes('request.auth.token.email.lower()'));
  assert.ok(rules.includes("incoming().status == 'cancelled'"));
  assert.ok(rules.includes("incoming().diff(existing()).affectedKeys().hasOnly(['status', 'updatedAt'])"));
  assert.ok(rules.includes("existing().status in ['pending', 'cancelled', 'new']"));
  assert.ok(rules.includes("incoming().senderRole == 'customer'"));
  assert.ok(rules.includes("incoming().messageType == 'chat'"));

  // 13. Ongoing, Contacted, Needs Reschedule statuses and YYYY-MM-DD bookingDate format are strictly validated
  assert.ok(rules.includes("'ongoing'"));
  assert.ok(rules.includes("'contacted'"));
  assert.ok(rules.includes("'needs_reschedule'"));
  assert.ok(rules.includes("existing().status in ['pending', 'contacted', 'confirmed', 'needs_reschedule', 'new']"));
  assert.ok(rules.includes("'bookingDate'"));
  assert.ok(rules.includes("function isValidDateKey("));

  // 14. Admin-managed codeSnippets collection enforces strict schema and verified admin-only writes
  assert.ok(rules.includes('function isValidCodeSnippet('));
  assert.ok(rules.includes("'top_banner'") && rules.includes("'bottom_banner'"));
  assert.match(rules, /match \/codeSnippets\/\{snippetId\}[\s\S]*allow create: if isVerifiedUser\(\) && isValidId\(snippetId\)[\s\S]*isValidCodeSnippet\(incoming\(\)\)[\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/codeSnippets\/\{snippetId\}[\s\S]*allow update: if isVerifiedUser\(\) && isValidId\(snippetId\)[\s\S]*isValidCodeSnippet\(incoming\(\)\)[\s\S]*affectedKeys\(\)\.hasOnly\([\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/codeSnippets\/\{snippetId\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(snippetId\) && isAdmin\(\);/);

  // 15. Configurable booking availability, blackout dates, 7-day preferredDay, and expanded CMS copy are safely validated
  assert.ok(rules.includes("'Tuesday'") && rules.includes("'Wednesday'") && rules.includes("'Thursday'"));
  assert.ok(rules.includes("'operatingDays'"));
  assert.ok(rules.includes("'bookingTimeSlots'"));
  assert.ok(rules.includes("'blackoutDates'"));
  assert.ok(rules.includes("'blackoutNotice'"));
  assert.ok(rules.includes("'bookingLeadDays'"));
  assert.ok(rules.includes('data.bookingLeadDays is number && data.bookingLeadDays >= 0 && data.bookingLeadDays <= 14'));
  assert.ok(rules.includes("'aiCustomInstructions'"));
  assert.ok(rules.includes("'homeCardTitles'"));
  assert.ok(rules.includes("'warrantyCoveredItems'"));

  // 16. siteSettings is partitioned into dedicated documents with strict schemas to stay well under Firestore's 1,000-expression limit
  assert.match(rules, /match \/siteSettings\/main\b/);
  assert.match(rules, /match \/siteSettings\/availability\b/);
  assert.match(rules, /match \/siteSettings\/homePricing\b/);
  assert.match(rules, /match \/siteSettings\/reviewsPolicies\b/);
  assert.match(rules, /match \/siteSettings\/seo\b/);
  assert.match(rules, /match \/siteSettings\/typography\b/);
  assert.ok(rules.includes('function isValidSiteSettingsMain('));
  assert.ok(rules.includes('function isValidSiteSettingsAvailability('));
  assert.ok(rules.includes('function isValidSiteSettingsHomePricing('));
  assert.ok(rules.includes('function isValidSiteSettingsReviewsPolicies('));
  assert.ok(rules.includes('function isValidSiteSettingsSeo('));
  assert.ok(rules.includes('function isValidSiteSettingsTypography('));
  assert.ok(rules.includes('function isValidFontOptionId('));
  assert.ok(
    rules.includes("'headVerificationTags'") &&
      rules.includes("'robotsTxt'") &&
      rules.includes("'adsTxt'") &&
      rules.includes("'heroImageUrl'") &&
      rules.includes("'heroImageAlt'") &&
      rules.includes("'colorPalette'") &&
      rules.includes("'porcelain-slate'") &&
      rules.includes("'warm-stone'") &&
      rules.includes("'crimson-carbon'") &&
      rules.includes("'volt-cobalt'") &&
      rules.includes("'themeSchemaVersion'") &&
      rules.includes('data.themeSchemaVersion is number && data.themeSchemaVersion >= 1 && data.themeSchemaVersion <= 10') &&
      rules.includes("'h1Font'") &&
      rules.includes("'timeFont'") &&
      rules.includes('^[a-z0-9]+(-[a-z0-9]+)*$'),
  );

  // 17. Blog / Workshop Log posts isolate drafts strictly to verified admins, enforce strict schema, and lock id/createdAt
  assert.ok(rules.includes('function isValidBlogPost('));
  assert.ok(rules.includes("'repair-job'") && rules.includes("'error-codes'") && rules.includes("'manual'") && rules.includes("'guide'"));
  assert.match(rules, /match \/blogPosts\/\{postId\}[\s\S]*allow get: if isValidId\(postId\) && \(\s*\(resource != null && existing\(\)\.status == 'published'\)\s*\|\| isAdmin\(\)\s*\);/);
  assert.match(rules, /match \/blogPosts\/\{postId\}[\s\S]*allow list: if resource\.data\.status == 'published' \|\| isAdmin\(\);/);
  assert.match(rules, /match \/blogPosts\/\{postId\}[\s\S]*allow create: if isVerifiedUser\(\) && isValidId\(postId\)[\s\S]*isValidBlogPost\(incoming\(\)\)[\s\S]*incoming\(\)\.createdAt == request\.time[\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/blogPosts\/\{postId\}[\s\S]*allow update: if isVerifiedUser\(\) && isValidId\(postId\)[\s\S]*isValidBlogPost\(incoming\(\)\)[\s\S]*incoming\(\)\.id == existing\(\)\.id[\s\S]*incoming\(\)\.createdAt == existing\(\)\.createdAt[\s\S]*affectedKeys\(\)\.hasOnly\([\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/blogPosts\/\{postId\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(postId\) && isAdmin\(\);/);

  // 18. Strict un-overridable single-booking-per-timeslot lock collection & atomic booking cross-checks
  assert.ok(rules.includes('function isValidBookingSlot('));
  assert.ok(rules.includes('function buildBookingSlotId('));
  assert.ok(rules.includes('function slotDocAfterBelongsToBooking('));
  assert.ok(rules.includes('function isValidBookingSlotCreateCheck('));
  assert.ok(rules.includes('function isValidBookingSlotUpdate('));
  assert.ok(rules.includes('function isValidBookingSlotDeleteCheck('));
  assert.ok(rules.includes('function isValidBookingSlotCreate('));
  assert.ok(rules.includes('function isValidBookingSlotDelete('));
  assert.match(rules, /match \/bookingSlots\/\{slotId\}[\s\S]*allow create: if isValidId\(slotId\) && isValidBookingSlotCreate\(incoming\(\), slotId\);/);
  assert.match(rules, /match \/bookingSlots\/\{slotId\}[\s\S]*allow update: if false;/);
  assert.match(rules, /match \/bookingSlots\/\{slotId\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(slotId\) && isValidBookingSlotDelete\(existing\(\), slotId\);/);
  assert.match(rules, /function isValidBookingSlotCreate\(data, slotId\)[\s\S]*existsAfter\(bPath\)[\s\S]*bookingDataMatchesSlot\(getAfter\(bPath\)\.data, slotId\)/);
  assert.match(rules, /match \/bookings\/\{bookingId\}[\s\S]*allow create:[\s\S]*isValidDateKey\(incoming\(\)\.bookingDate\)[\s\S]*isValidBookingSlotCreateCheck\(incoming\(\), bookingId\);/);
  assert.match(rules, /match \/bookings\/\{bookingId\}[\s\S]*allow update:[\s\S]*isValidBookingSlotUpdate\(existing\(\), incoming\(\), bookingId\);/);
  assert.match(rules, /match \/bookings\/\{bookingId\}[\s\S]*allow delete:[\s\S]*isValidBookingSlotDeleteCheck\(existing\(\), bookingId\);/);

  // 19. Error Code Database isolates drafts strictly to verified admins, enforces strict schema, and locks id/createdAt
  assert.ok(rules.includes('function isValidErrorCodeEntry('));
  assert.ok(rules.includes("'motor-hall'") && rules.includes("'battery-bms'") && rules.includes("'dashboard-comm'"));
  assert.ok(rules.includes("'verificationStatus'") && rules.includes("'unverified'"));
  assert.match(rules, /match \/errorCodes\/\{codeId\}[\s\S]*allow get: if isValidId\(codeId\) && \(\s*\(resource != null && existing\(\)\.status == 'published'\)\s*\|\| isAdmin\(\)\s*\);/);
  assert.match(rules, /match \/errorCodes\/\{codeId\}[\s\S]*allow list: if resource\.data\.status == 'published' \|\| isAdmin\(\);/);
  assert.match(rules, /match \/errorCodes\/\{codeId\}[\s\S]*allow create: if isVerifiedUser\(\) && isValidId\(codeId\)[\s\S]*isValidErrorCodeEntry\(incoming\(\)\)[\s\S]*incoming\(\)\.createdAt == request\.time[\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/errorCodes\/\{codeId\}[\s\S]*allow update: if isVerifiedUser\(\) && isValidId\(codeId\)[\s\S]*isValidErrorCodeEntry\(incoming\(\)\)[\s\S]*incoming\(\)\.id == existing\(\)\.id[\s\S]*incoming\(\)\.createdAt == existing\(\)\.createdAt[\s\S]*affectedKeys\(\)\.hasOnly\([\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/errorCodes\/\{codeId\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(codeId\) && isAdmin\(\);/);

  // 20. Page View Counters enforce PII-free strict schema, views == 1 on create, +1 only public updates, and admin-only deletes
  assert.ok(rules.includes('function isValidPageView('));
  assert.match(rules, /match \/pageViews\/\{pageKey\}[\s\S]*allow get: if isValidId\(pageKey\);/);
  assert.match(rules, /match \/pageViews\/\{pageKey\}[\s\S]*allow create: if isValidId\(pageKey\)[\s\S]*isValidPageView\(incoming\(\)\)[\s\S]*incoming\(\)\.views == 1[\s\S]*incoming\(\)\.createdAt == request\.time;/);
  assert.match(rules, /match \/pageViews\/\{pageKey\}[\s\S]*allow update: if isValidId\(pageKey\)[\s\S]*isValidPageView\(incoming\(\)\)[\s\S]*incoming\(\)\.views == existing\(\)\.views \+ 1[\s\S]*\|\| isAdmin\(\)/);
  assert.match(rules, /match \/pageViews\/\{pageKey\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(pageKey\) && isAdmin\(\);/);

  // 21. Theme & Layout Preset Framework enforces all 50 palettes, all 27 layoutArchitecture values, 27 built-in ID reservations, and admin-only writes
  for (const paletteId of [
    'reframe-editorial',
    'braun-spec-paper',
    'polestar-gallery',
    'linear-obsidian',
    'nothing-glyph',
    'cowboy-nocturne',
    'cupertino-glass',
    'rivian-forest',
    'stripe-alabaster',
    'apple-titanium',
    'swiss-bauhaus',
    'jpl-mission',
    'aesop-parchment',
    'porsche-chalk',
    'vercel-carbon',
    'monocle-newsprint',
    'ios-liquid-glass',
    'skeuomorph-atelier',
    'spotify-obsidian',
    'notion-paper',
    'switch-neon',
    'airbnb-rausch',
    'leica-monochrome',
    'muji-linen',
    'arc-daylight',
    'emerald-ferry',
    'matcha-ceramic',
    'cobalt-blueprint',
    'espresso-brass',
    'fjord-midnight',
  ]) {
    assert.ok(rules.includes(`'${paletteId}'`), `Expected palette ${paletteId} in rules`);
  }
  assert.ok(rules.includes("'layoutArchitecture'") && rules.includes('function isValidLayoutArchitectureId('));
  for (const layoutId of [
    'cockpit',
    'reframe-spatial',
    'braun-spec',
    'polestar-gallery',
    'linear-os',
    'nothing-cad',
    'cowboy-noir',
    'macos-cupertino',
    'rivian-expedition',
    'stripe-ledger',
    'apple-pro',
    'swiss-poster',
    'nasa-telemetry',
    'aesop-atelier',
    'porsche-gt',
    'vercel-mono',
    'monocle-broadsheet',
    'ios-glass',
    'skeuomorph-leather',
    'spotify-encore',
    'notion-wiki',
    'switch-console',
    'airbnb-concierge',
    'leica-studio',
    'muji-calm',
    'arc-studio',
    'seattle-civic',
  ]) {
    assert.ok(rules.includes(`'${layoutId}'`), `Expected layoutArchitecture ${layoutId} in rules`);
  }
  assert.ok(rules.includes("'activeDesignPresetId'"));
  assert.ok(rules.includes('function isValidDesignPreset('));
  assert.ok(rules.includes('function isBuiltInDesignPresetId('));
  for (const builtInId of [
    'silver-cockpit',
    'reframe-hk',
    'teenage-braun',
    'polestar-showroom',
    'linear-raycast',
    'nothing-tech',
    'cowboy-urban',
    'macos-cupertino',
    'rivian-adventure',
    'stripe-fintech',
    'apple-titanium',
    'swiss-international',
    'nasa-jpl',
    'aesop-editorial',
    'porsche-motorsport',
    'vercel-geist',
    'monocle-chronicle',
    'ios-liquid-glass',
    'skeuomorphic-studio',
    'spotify-encore',
    'notion-workspace',
    'nintendo-switch',
    'airbnb-belong',
    'leica-atelier',
    'muji-zen',
    'arc-workspace',
    'seattle-ferry',
  ]) {
    assert.ok(rules.includes(`'${builtInId}'`), `Expected reserved preset ID ${builtInId} in rules`);
  }
  assert.ok(rules.includes('!isBuiltInDesignPresetId(presetId)') && rules.includes('!isBuiltInDesignPresetId(data.id)'));
  assert.match(rules, /match \/designPresets\/\{presetId\}[\s\S]*allow create: if isVerifiedUser\(\) && isValidId\(presetId\)[\s\S]*isValidDesignPreset\(incoming\(\)\)[\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/designPresets\/\{presetId\}[\s\S]*allow update: if isVerifiedUser\(\) && isValidId\(presetId\)[\s\S]*isValidDesignPreset\(incoming\(\)\)[\s\S]*incoming\(\)\.id == existing\(\)\.id[\s\S]*affectedKeys\(\)\.hasOnly\([\s\S]*isAdmin\(\);/);
  assert.match(rules, /match \/designPresets\/\{presetId\}[\s\S]*allow delete: if isVerifiedUser\(\) && isValidId\(presetId\)[\s\S]*isAdmin\(\);/);

  // 22. Maintenance mode temporary closure fields are optional and validated on siteSettings/main
  for (const field of [
    'maintenanceMode',
    'maintenanceHeadline',
    'maintenanceMessage',
    'maintenanceReturnNote',
    'maintenanceShowContact',
  ]) {
    assert.ok(rules.includes(`'${field}'`), `Expected ${field} in firestore.rules`);
  }

  // Ensure no validator or booking update rule approaches Firestore's 1,000-expression runtime ceiling
  for (const m of rules.matchAll(/function (isValid[A-Za-z0-9_]+)\([\s\S]*?^\s{4}\}/gm)) {
    const body = m[0];
    const ops = (body.match(/&&|\|\||==|<=|>=|<|>|\bin\b|\bis\b|!/g) || []).length;
    const dots = (body.match(/\./g) || []).length;
    const calls = (body.match(/[a-zA-Z0-9_]+\(/g) || []).length;
    const lits = (body.match(/'[^']*'|\b\d+\b/g) || []).length;
    const roughExpressions = ops + dots + calls * 10 + lits;
    assert.ok(
      roughExpressions < 650,
      `Validator ${m[1]} has ~${roughExpressions} rough expressions, risking Firestore's 1,000-expression limit`,
    );
  }

  // Verify bookings allow update uses let-bound slot helper instead of repeating buildBookingSlotId/hasActiveBookingSlot inline
  const bookingsUpdateMatch = rules.match(/match \/bookings\/\{bookingId\}[\s\S]*?(allow update:[\s\S]*?;)/);
  assert.ok(bookingsUpdateMatch, 'bookings allow update block must exist');
  assert.equal(
    (bookingsUpdateMatch[1].match(/buildBookingSlotId\(/g) || []).length,
    0,
    'bookings allow update must delegate slot ID checks to let-bound isValidBookingSlotUpdate',
  );
  assert.equal(
    (bookingsUpdateMatch[1].match(/hasActiveBookingSlot\(/g) || []).length,
    0,
    'bookings allow update must delegate active slot checks to let-bound isValidBookingSlotUpdate',
  );
});



