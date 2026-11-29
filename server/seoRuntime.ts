import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_ROBOTS_TXT,
  sanitizeHeadHtmlForSsr,
  sanitizeRobotsTxt,
} from '../src/utils/seoVerification';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseConfigSubset {
  projectId?: string;
  firestoreDatabaseId?: string;
}

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
}

interface FirestoreRestDocument {
  fields?: Record<string, FirestoreRestValue>;
}

interface FirestoreRestListResponse {
  documents?: FirestoreRestDocument[];
}

export interface LiveSeoRuntimeData {
  robotsTxt: string;
  headFragments: string[];
  fetchedAtMs: number;
}

const CACHE_TTL_MS = 30_000;
const FETCH_TIMEOUT_MS = 2_500;

let cachedRuntime: LiveSeoRuntimeData | null = null;
let inflightFetch: Promise<LiveSeoRuntimeData> | null = null;

function readFirestoreProjectConfig(): { projectId: string; databaseId: string } | null {
  try {
    const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseConfigSubset;
    const projectId = typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
    const databaseId =
      typeof parsed.firestoreDatabaseId === 'string' && parsed.firestoreDatabaseId.trim()
        ? parsed.firestoreDatabaseId.trim()
        : '(default)';
    if (!projectId) return null;
    return { projectId, databaseId };
  } catch {
    return null;
  }
}

function readStringField(fields: Record<string, FirestoreRestValue> | undefined, key: string): string {
  const val = fields?.[key]?.stringValue;
  return typeof val === 'string' ? val : '';
}

function readBoolField(
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback: boolean,
): boolean {
  const val = fields?.[key]?.booleanValue;
  return typeof val === 'boolean' ? val : fallback;
}

function readNumberField(
  fields: Record<string, FirestoreRestValue> | undefined,
  key: string,
  fallback: number,
): number {
  const field = fields?.[key];
  if (!field) return fallback;
  if (typeof field.doubleValue === 'number' && Number.isFinite(field.doubleValue)) {
    return field.doubleValue;
  }
  if (typeof field.integerValue === 'string') {
    const parsed = Number(field.integerValue);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function loadFreshSeoRuntime(): Promise<LiveSeoRuntimeData> {
  const fallback: LiveSeoRuntimeData = {
    robotsTxt: DEFAULT_ROBOTS_TXT,
    headFragments: [],
    fetchedAtMs: Date.now(),
  };

  const config = readFirestoreProjectConfig();
  if (!config) return fallback;

  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    config.projectId,
  )}/databases/${encodeURIComponent(config.databaseId)}/documents`;

  const [seoDoc, snippetsList] = await Promise.all([
    fetchJsonWithTimeout<FirestoreRestDocument>(`${baseUrl}/siteSettings/seo`),
    fetchJsonWithTimeout<FirestoreRestListResponse>(`${baseUrl}/codeSnippets?pageSize=100`),
  ]);

  const rawRobots = readStringField(seoDoc?.fields, 'robotsTxt');
  const cleanRobots = sanitizeRobotsTxt(rawRobots);
  const robotsTxt = cleanRobots.length > 0 ? cleanRobots : DEFAULT_ROBOTS_TXT;

  const headFragments: string[] = [];

  const dedicatedHeadTags = sanitizeHeadHtmlForSsr(
    readStringField(seoDoc?.fields, 'headVerificationTags'),
    5000,
  );
  if (dedicatedHeadTags) {
    headFragments.push(dedicatedHeadTags);
  }

  const headSnippetItems = (snippetsList?.documents ?? [])
    .map((doc) => {
      const f = doc.fields;
      return {
        placement: readStringField(f, 'placement'),
        enabled: readBoolField(f, 'enabled', true),
        code: readStringField(f, 'code'),
        sortOrder: readNumberField(f, 'sortOrder', 1),
        name: readStringField(f, 'name'),
      };
    })
    .filter((item) => item.enabled && item.placement === 'head' && item.code.trim().length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

  for (const item of headSnippetItems) {
    const safe = sanitizeHeadHtmlForSsr(item.code, 10000);
    if (safe) {
      headFragments.push(safe);
    }
  }

  return {
    robotsTxt,
    headFragments,
    fetchedAtMs: Date.now(),
  };
}

export async function getLiveSeoRuntime(): Promise<LiveSeoRuntimeData> {
  const now = Date.now();
  if (cachedRuntime && now - cachedRuntime.fetchedAtMs < CACHE_TTL_MS) {
    return cachedRuntime;
  }

  if (!inflightFetch) {
    inflightFetch = loadFreshSeoRuntime()
      .then((data) => {
        cachedRuntime = data;
        return data;
      })
      .finally(() => {
        inflightFetch = null;
      });
  }

  return inflightFetch;
}

export function invalidateSeoRuntimeCache(): void {
  cachedRuntime = null;
}
