import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_SETTINGS } from '../data/scooterData';
import {
  DEFAULT_MAINTENANCE_HEADLINE,
  DEFAULT_MAINTENANCE_MESSAGE,
  MAX_MAINTENANCE_HEADLINE_LEN,
  MAX_MAINTENANCE_MESSAGE_LEN,
  MAX_MAINTENANCE_RETURN_NOTE_LEN,
  isMaintenanceExemptRoute,
  resolveMaintenanceCopy,
  shouldShowMaintenanceScreen,
} from './maintenanceMode';

test('isMaintenanceExemptRoute allows /admin, all /blog routes, and policies only', () => {
  assert.equal(isMaintenanceExemptRoute('/admin'), true);
  assert.equal(isMaintenanceExemptRoute('/blog'), true);
  assert.equal(isMaintenanceExemptRoute('/blog/error-codes'), true);
  assert.equal(isMaintenanceExemptRoute('/blog/p-settings'), true);
  assert.equal(isMaintenanceExemptRoute('/blog/disassembly-guides'), true);
  assert.equal(isMaintenanceExemptRoute('/blog/custom-post-slug'), true);
  assert.equal(isMaintenanceExemptRoute('/warranty'), true);
  assert.equal(isMaintenanceExemptRoute('/terms'), true);
  assert.equal(isMaintenanceExemptRoute('/privacy'), true);

  assert.equal(isMaintenanceExemptRoute('/'), false);
  assert.equal(isMaintenanceExemptRoute('/pricing'), false);
  assert.equal(isMaintenanceExemptRoute('/book'), false);
  assert.equal(isMaintenanceExemptRoute('/reviews'), false);
  assert.equal(isMaintenanceExemptRoute('/account'), false);
});

test('shouldShowMaintenanceScreen gates non-exempt routes when enabled and respects previewActive', () => {
  const openSettings = { maintenanceMode: false };
  const closedSettings = { maintenanceMode: true };

  // When off, every route stays open
  assert.equal(shouldShowMaintenanceScreen(openSettings, '/'), false);
  assert.equal(shouldShowMaintenanceScreen(openSettings, '/pricing'), false);
  assert.equal(shouldShowMaintenanceScreen(openSettings, '/book'), false);
  assert.equal(shouldShowMaintenanceScreen(openSettings, '/blog'), false);
  assert.equal(shouldShowMaintenanceScreen(openSettings, '/admin'), false);

  // Preview mode always overrides
  assert.equal(shouldShowMaintenanceScreen(openSettings, '/admin', true), true);

  // When on, main/transactional routes lock to MaintenanceScreen
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/'), true);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/pricing'), true);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/book'), true);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/reviews'), true);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/account'), true);

  // Blog, policies, and /admin remain accessible
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/admin'), false);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/blog'), false);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/blog/error-codes'), false);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/blog/disassembly-guides'), false);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/warranty'), false);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/terms'), false);
  assert.equal(shouldShowMaintenanceScreen(closedSettings, '/privacy'), false);
});

test('resolveMaintenanceCopy trims, bounds lengths, and falls back to defaults', () => {
  const fallback = resolveMaintenanceCopy({
    ...DEFAULT_SITE_SETTINGS,
    businessName: '   ',
    maintenanceHeadline: '   ',
    maintenanceMessage: '',
    maintenanceReturnNote: '  ',
    maintenanceShowContact: false,
    phoneDisplay: ' (206) 555-0100 ',
    email: ' team@example.com ',
  });

  assert.equal(fallback.businessName, 'Rain City Scooter');
  assert.equal(fallback.headline, DEFAULT_MAINTENANCE_HEADLINE);
  assert.equal(fallback.message, DEFAULT_MAINTENANCE_MESSAGE);
  assert.equal(fallback.returnNote, '');
  assert.equal(fallback.showContact, false);
  assert.equal(fallback.phoneDisplay, '(206) 555-0100');
  assert.equal(fallback.email, 'team@example.com');

  const bounded = resolveMaintenanceCopy({
    ...DEFAULT_SITE_SETTINGS,
    maintenanceHeadline: 'H'.repeat(MAX_MAINTENANCE_HEADLINE_LEN + 25),
    maintenanceMessage: 'M'.repeat(MAX_MAINTENANCE_MESSAGE_LEN + 50),
    maintenanceReturnNote: 'R'.repeat(MAX_MAINTENANCE_RETURN_NOTE_LEN + 30),
    maintenanceShowContact: true,
  });

  assert.equal(bounded.headline.length, MAX_MAINTENANCE_HEADLINE_LEN);
  assert.equal(bounded.message.length, MAX_MAINTENANCE_MESSAGE_LEN);
  assert.equal(bounded.returnNote.length, MAX_MAINTENANCE_RETURN_NOTE_LEN);
  assert.equal(bounded.showContact, true);
});
