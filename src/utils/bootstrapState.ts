import {
  DEFAULT_SITE_SETTINGS,
  SCOOTER_SERVICES,
  type ScooterService,
  type SiteSettings,
} from '../data/scooterData';
import { safeJsonLdSerialize } from './seoMetadata';
import {
  getThemePaletteCssVariables,
  resolveThemePalette,
  resolveThemePaletteId,
} from './themePalettes';
import {
  getExtraGoogleFontsUrlForTypography,
  getTypographyCssVariables,
  normalizeTypographySettings,
} from './typographySettings';

export const BOOTSTRAP_SCRIPT_ID = 'rcs-bootstrap-data';
export const SSR_PALETTE_STYLE_ID = 'rcs-ssr-palette';
export const SSR_TYPOGRAPHY_STYLE_ID = 'rcs-ssr-typography';
export const STORAGE_KEY_SITE_CACHE = 'rain_city_scooter_site_cache_v1';

const BOOTSTRAP_START_MARKER = '<!-- rcs-bootstrap-start -->';
const BOOTSTRAP_END_MARKER = '<!-- rcs-bootstrap-end -->';

export interface SiteBootstrapPayload {
  siteSettings: SiteSettings;
  services: ScooterService[];
  fromFirestore: boolean;
}

export function buildSsrPaletteStyleTag(colorPalette: unknown): string {
  const palette = resolveThemePalette(colorPalette);
  const vars = getThemePaletteCssVariables(palette.id);
  const declarations = Object.entries(vars)
    .map(([prop, val]) => `${prop}:${val}`)
    .join(';');
  // Higher specificity (:root[data-palette="..."]) guarantees SSR palette beats :root defaults in bundled CSS
  return `<style id="${SSR_PALETTE_STYLE_ID}">:root[data-palette="${palette.id}"]{${declarations};}</style>`;
}

export function buildSsrTypographyTags(typography: unknown): string[] {
  const normalized = normalizeTypographySettings(typography);
  const vars = getTypographyCssVariables(normalized);
  const declarations = Object.entries(vars)
    .map(([prop, val]) => `${prop}:${val}`)
    .join(';');
  const tags: string[] = [
    `<style id="${SSR_TYPOGRAPHY_STYLE_ID}">:root[data-palette]{${declarations};}</style>`,
  ];
  const extraFontsUrl = getExtraGoogleFontsUrlForTypography(normalized);
  if (extraFontsUrl) {
    tags.push(`<link id="rcs-dynamic-google-fonts" rel="stylesheet" href="${extraFontsUrl}" />`);
  }
  return tags;
}

export function injectBootstrapIntoHtml(html: string, payload: SiteBootstrapPayload): string {
  const palette = resolveThemePalette(payload.siteSettings.colorPalette);
  const typography = normalizeTypographySettings(payload.siteSettings.typography);
  let out = html;

  // Strip any previous bootstrap block so injection stays idempotent
  const startIdx = out.indexOf(BOOTSTRAP_START_MARKER);
  const endIdx = out.indexOf(BOOTSTRAP_END_MARKER);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    out = `${out.slice(0, startIdx)}${out.slice(endIdx + BOOTSTRAP_END_MARKER.length)}`;
  }

  // Stamp data-palette directly on <html> so CSS variables resolve before any JS executes
  out = out.replace(/<html\b([^>]*)>/i, (_match, attrs: string) => {
    if (/\bdata-palette="[^"]*"/i.test(attrs)) {
      return `<html${attrs.replace(/\bdata-palette="[^"]*"/i, `data-palette="${palette.id}"`)}>`;
    }
    return `<html${attrs} data-palette="${palette.id}">`;
  });

  // Sync browser chrome theme-color with active palette canvas
  out = out.replace(
    /<meta\s+name="theme-color"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="theme-color" content="${palette.canvas}" />`,
  );

  const safePayload: SiteBootstrapPayload = {
    siteSettings: {
      ...DEFAULT_SITE_SETTINGS,
      ...payload.siteSettings,
      colorPalette: palette.id,
      typography,
    },
    services: payload.services.length > 0 ? payload.services : SCOOTER_SERVICES,
    fromFirestore: Boolean(payload.fromFirestore),
  };

  const styleTag = buildSsrPaletteStyleTag(palette.id);
  const typographyTags = buildSsrTypographyTags(typography);
  const dataScriptTag = `<script id="${BOOTSTRAP_SCRIPT_ID}" type="application/json">${safeJsonLdSerialize(
    safePayload,
  )}</script>`;
  const block = [
    BOOTSTRAP_START_MARKER,
    styleTag,
    ...typographyTags,
    dataScriptTag,
    BOOTSTRAP_END_MARKER,
  ].join('\n    ');

  const headCloseMatch = /<\/head>/i.exec(out);
  if (!headCloseMatch || headCloseMatch.index === undefined) {
    return out;
  }

  return `${out.slice(0, headCloseMatch.index)}\n    ${block}\n  ${out.slice(headCloseMatch.index)}`;
}

function isValidServiceRecord(value: unknown): value is ScooterService {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    r.id.length > 0 &&
    typeof r.title === 'string' &&
    r.title.length > 0 &&
    typeof r.price === 'number' &&
    Number.isFinite(r.price)
  );
}

export function parseBootstrapPayload(raw: unknown): SiteBootstrapPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const rawSettings = record.siteSettings;
  if (!rawSettings || typeof rawSettings !== 'object') return null;

  const mergedSettings: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...(rawSettings as Partial<SiteSettings>),
    colorPalette: resolveThemePaletteId((rawSettings as Record<string, unknown>).colorPalette),
    typography: normalizeTypographySettings((rawSettings as Record<string, unknown>).typography),
  };

  const rawServices = Array.isArray(record.services)
    ? record.services.filter(isValidServiceRecord)
    : [];

  return {
    siteSettings: mergedSettings,
    services: rawServices.length > 0 ? rawServices : SCOOTER_SERVICES,
    fromFirestore: record.fromFirestore === true,
  };
}

function readLocalSiteCache(): SiteBootstrapPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SITE_CACHE);
    if (!raw) return null;
    return parseBootstrapPayload(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function writeClientSiteCache(siteSettings: SiteSettings, services: ScooterService[]): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: SiteBootstrapPayload = {
      siteSettings,
      services,
      fromFirestore: true,
    };
    window.localStorage.setItem(STORAGE_KEY_SITE_CACHE, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function readInitialBootstrapData(): {
  siteSettings: SiteSettings;
  services: ScooterService[];
} {
  let ssrPayload: SiteBootstrapPayload | null = null;

  if (typeof document !== 'undefined') {
    const el = document.getElementById(BOOTSTRAP_SCRIPT_ID);
    if (el?.textContent) {
      try {
        ssrPayload = parseBootstrapPayload(JSON.parse(el.textContent));
      } catch {
        ssrPayload = null;
      }
    }
  }

  // Prefer live SSR data fetched directly from Firestore on the server
  if (ssrPayload?.fromFirestore) {
    return {
      siteSettings: ssrPayload.siteSettings,
      services: ssrPayload.services,
    };
  }

  // Fallback to locally cached live Firestore snapshot if server SSR timed out/offline
  const cached = readLocalSiteCache();
  if (cached) {
    return {
      siteSettings: cached.siteSettings,
      services: cached.services,
    };
  }

  if (ssrPayload) {
    return {
      siteSettings: ssrPayload.siteSettings,
      services: ssrPayload.services,
    };
  }

  return {
    siteSettings: DEFAULT_SITE_SETTINGS,
    services: SCOOTER_SERVICES,
  };
}
