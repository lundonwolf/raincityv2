import type { SiteSettings } from '../data/scooterData';
import { isBlogRoute, type AppRoute } from '../types/routes';

export const MAX_MAINTENANCE_HEADLINE_LEN = 140;
export const MAX_MAINTENANCE_MESSAGE_LEN = 1000;
export const MAX_MAINTENANCE_RETURN_NOTE_LEN = 180;

export const DEFAULT_MAINTENANCE_HEADLINE = 'Temporarily closed for maintenance';
export const DEFAULT_MAINTENANCE_MESSAGE =
  'We are taking a short break to update our schedule and service setup. Online booking is paused until we reopen, though our blog, repair guides, and policies remain available.';

export interface ResolvedMaintenanceCopy {
  businessName: string;
  headline: string;
  message: string;
  returnNote: string;
  showContact: boolean;
  phoneDisplay: string;
  email: string;
}

export function isMaintenanceExemptRoute(route: AppRoute): boolean {
  return (
    route === '/admin' ||
    isBlogRoute(route) ||
    route === '/warranty' ||
    route === '/terms' ||
    route === '/privacy'
  );
}

export function shouldShowMaintenanceScreen(
  settings: Pick<SiteSettings, 'maintenanceMode'>,
  route: AppRoute,
  previewActive = false,
): boolean {
  if (previewActive) {
    return true;
  }
  return Boolean(settings.maintenanceMode) && !isMaintenanceExemptRoute(route);
}

export function resolveMaintenanceCopy(
  settings: Pick<
    SiteSettings,
    | 'businessName'
    | 'maintenanceHeadline'
    | 'maintenanceMessage'
    | 'maintenanceReturnNote'
    | 'maintenanceShowContact'
    | 'phoneDisplay'
    | 'email'
  >,
): ResolvedMaintenanceCopy {
  const businessName = (settings.businessName || '').trim() || 'Rain City Scooter';
  const headline =
    (settings.maintenanceHeadline || '').trim().slice(0, MAX_MAINTENANCE_HEADLINE_LEN) ||
    DEFAULT_MAINTENANCE_HEADLINE;
  const message =
    (settings.maintenanceMessage || '').trim().slice(0, MAX_MAINTENANCE_MESSAGE_LEN) ||
    DEFAULT_MAINTENANCE_MESSAGE;
  const returnNote = (settings.maintenanceReturnNote || '')
    .trim()
    .slice(0, MAX_MAINTENANCE_RETURN_NOTE_LEN);

  return {
    businessName,
    headline,
    message,
    returnNote,
    showContact: settings.maintenanceShowContact !== false,
    phoneDisplay: (settings.phoneDisplay || '').trim(),
    email: (settings.email || '').trim(),
  };
}
