import { getTodayDateKey } from './blogUtils';
import { STARTER_ERROR_CODES } from '../data/scooterErrorCodesCatalog';

export { STARTER_ERROR_CODES };

export type ErrorCodeSeverity = 'critical' | 'high' | 'medium' | 'low';

export type ErrorCodeSubsystem =
  | 'throttle'
  | 'brake'
  | 'motor-hall'
  | 'controller'
  | 'battery-bms'
  | 'dashboard-comm'
  | 'thermal'
  | 'charging'
  | 'other';

export type ErrorCodeStatus = 'published' | 'draft';

export type ErrorCodeVerificationStatus = 'verified' | 'unverified';

export type ErrorCodeSortKey = 'code' | 'brand' | 'severity' | 'updated';

export interface ErrorCodeRecord {
  id: string;
  code: string;
  brand: string;
  title: string;
  subsystem: ErrorCodeSubsystem;
  severity: ErrorCodeSeverity;
  models: string[];
  beepPattern: string;
  summary: string;
  symptoms: string;
  causes: string;
  fixGuide: string;
  estimatedRepair: string;
  relatedBlogSlug: string;
  status: ErrorCodeStatus;
  verificationStatus?: ErrorCodeVerificationStatus;
  updatedAtLabel: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface ErrorCodeDraftInput {
  id?: string;
  code: string;
  brand: string;
  title: string;
  subsystem: ErrorCodeSubsystem;
  severity: ErrorCodeSeverity;
  models: string[];
  beepPattern?: string;
  summary: string;
  symptoms?: string;
  causes?: string;
  fixGuide: string;
  estimatedRepair?: string;
  relatedBlogSlug?: string;
  status: ErrorCodeStatus;
  verificationStatus?: ErrorCodeVerificationStatus;
  updatedAtLabel?: string;
}

export interface ErrorCodeValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  normalized?: ErrorCodeRecord;
}

export interface ErrorCodeFilterOptions {
  brand?: string;
  subsystem?: ErrorCodeSubsystem | 'all';
  severity?: ErrorCodeSeverity | 'all';
  status?: ErrorCodeStatus | 'all';
  verification?: ErrorCodeVerificationStatus | 'all';
  query?: string;
  sortBy?: ErrorCodeSortKey;
}

export interface ErrorCodeBrandStat {
  brand: string;
  count: number;
  criticalCount: number;
}

export interface BulkParsedErrorCodeRow {
  lineNumber: number;
  draft: ErrorCodeDraftInput;
  valid: boolean;
  errors: string[];
}

export interface BulkParseResult {
  format: 'markdown-table' | 'tsv' | 'csv' | 'pipe-lines' | 'shorthand' | 'empty';
  rows: BulkParsedErrorCodeRow[];
  skippedLines: number;
}

export const ERROR_CODE_FIELD_LIMITS = {
  idMax: 80,
  codeMax: 24,
  brandMax: 60,
  titleMax: 120,
  maxModels: 12,
  modelItemMax: 60,
  beepPatternMax: 80,
  summaryMax: 300,
  symptomsMax: 500,
  causesMax: 600,
  fixGuideMax: 10000,
  estimatedRepairMax: 80,
  relatedBlogSlugMax: 80,
} as const;

export const ERROR_CODE_BRANDS: readonly string[] = [
  'Segway / Ninebot',
  'Xiaomi',
  'Apollo',
  'Dualtron / Minimotors',
  'Kaabo',
  'NIU',
  'VSETT',
  'Gotrax',
  'Hiboy',
  'InMotion',
  'FluidFreeRide',
  'EMOVE / Voro',
  'NAMI',
  'Kukirin / Kugoo',
  'Unagi',
  'Okai',
  'Joyor / Varla',
];

export const ALL_ERROR_CODE_SUBSYSTEMS: readonly ErrorCodeSubsystem[] = [
  'throttle',
  'brake',
  'motor-hall',
  'controller',
  'battery-bms',
  'dashboard-comm',
  'thermal',
  'charging',
  'other',
];

export const ALL_ERROR_CODE_SEVERITIES: readonly ErrorCodeSeverity[] = [
  'critical',
  'high',
  'medium',
  'low',
];

export const ERROR_CODE_SUBSYSTEM_META: Record<
  ErrorCodeSubsystem,
  { label: string; shortLabel: string }
> = {
  throttle: { label: 'Throttle Sensor', shortLabel: 'Throttle' },
  brake: { label: 'Brake / E-Brake', shortLabel: 'Brake' },
  'motor-hall': { label: 'Motor & Hall Sensors', shortLabel: 'Motor / Hall' },
  controller: { label: 'Controller / ESC', shortLabel: 'Controller' },
  'battery-bms': { label: 'Battery & BMS', shortLabel: 'Battery / BMS' },
  'dashboard-comm': { label: 'Dashboard & Comm', shortLabel: 'Dash / Comm' },
  thermal: { label: 'Thermal / Overheat', shortLabel: 'Thermal' },
  charging: { label: 'Charging Circuit', shortLabel: 'Charging' },
  other: { label: 'General / Other', shortLabel: 'General' },
};

export const ERROR_CODE_SEVERITY_META: Record<
  ErrorCodeSeverity,
  {
    label: string;
    shortLabel: string;
    riderGuidance: string;
    rank: number;
    textClass: string;
    dotClass: string;
    borderClass: string;
    surfaceClass: string;
  }
> = {
  critical: {
    label: 'Critical · Do Not Ride',
    shortLabel: 'Critical',
    riderGuidance: 'Stop riding immediately and disconnect charger before inspection.',
    rank: 0,
    textClass: 'text-rose-800 dark:text-rose-300',
    dotClass: 'bg-rose-600 dark:bg-rose-400',
    borderClass: 'border-rose-600/30 dark:border-rose-400/35',
    surfaceClass: 'bg-rose-500/10',
  },
  high: {
    label: 'High · Power Cut',
    shortLabel: 'High',
    riderGuidance: 'Scooter will cut motor drive or refuse to accelerate until resolved.',
    rank: 1,
    textClass: 'text-amber-800 dark:text-amber-300',
    dotClass: 'bg-amber-600 dark:bg-amber-400',
    borderClass: 'border-amber-600/30 dark:border-amber-400/35',
    surfaceClass: 'bg-amber-500/10',
  },
  medium: {
    label: 'Medium · Limp Mode',
    shortLabel: 'Medium',
    riderGuidance: 'Speed or regenerative braking may be limited; diagnose soon.',
    rank: 2,
    textClass: 'text-sky-800 dark:text-sky-300',
    dotClass: 'bg-sky-600 dark:bg-sky-400',
    borderClass: 'border-sky-600/30 dark:border-sky-400/30',
    surfaceClass: 'bg-sky-500/10',
  },
  low: {
    label: 'Low · Advisory',
    shortLabel: 'Low',
    riderGuidance: 'Warning condition or minor sensor check; usually quick to clear.',
    rank: 3,
    textClass: 'text-emerald-800 dark:text-emerald-300',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    borderClass: 'border-emerald-600/30 dark:border-emerald-400/30',
    surfaceClass: 'bg-emerald-500/10',
  },
};

export interface ErrorCodeGuideSnippet {
  id: string;
  label: string;
  description: string;
  snippet: string;
}

export const ERROR_CODE_GUIDE_SNIPPETS: readonly ErrorCodeGuideSnippet[] = [
  {
    id: 'diag-checklist',
    label: '+ Diagnostic Checklist',
    description: 'Interactive step-by-step checkoff list for riders & techs',
    snippet: [
      '### Quick Bench Checklist',
      '- [ ] Power off scooter and inspect stem & deck plugs for moisture',
      '- [ ] Unplug and reseat the affected sensor connector firmly',
      '- [ ] Power on and check whether the error clears at idle',
      '- [ ] Road-test gently at low speed before full load',
    ].join('\n'),
  },
  {
    id: 'multimeter-table',
    label: '+ Multimeter Table',
    description: 'Voltage & resistance spec table',
    snippet: [
      '### Multimeter Test Values',
      '| Test Point | Healthy Spec | Fault Reading |',
      '| :--- | :--- | :--- |',
      '| Sensor Supply (+5V to GND) | 4.8V – 5.2V DC | 0V or < 4.2V |',
      '| Signal Wire at Rest | 0.8V – 0.9V DC | 0V or > 4.2V |',
      '| Signal Wire Full Travel | 3.4V – 4.2V DC | No change |',
    ].join('\n'),
  },
  {
    id: 'reset-combo',
    label: '+ Reset Combo',
    description: 'Button sequence with keycap formatting',
    snippet: [
      '### Dashboard Reset Sequence',
      '1. Power scooter **OFF** completely.',
      '2. Press and hold [[Brake Lever]] + [[Throttle]] simultaneously.',
      '3. Press and hold [[Power]] for 5 seconds until the dash beeps twice.',
      '4. Release all controls and reboot normally.',
    ].join('\n'),
  },
  {
    id: 'pinout-block',
    label: '+ Wiring Pinout',
    description: 'Monospace pinout block with copy button',
    snippet: [
      '```wiring',
      'Red   (+5V)   -> Sensor Supply Rail',
      'Black (GND)   -> Common Ground',
      'Green (SIG)   -> Analog Hall Signal (0.8V - 4.2V)',
      '```',
    ].join('\n'),
  },
  {
    id: 'collapsible-fix',
    label: '+ Collapsible Shop Fix',
    description: 'Expandable deep-dive repair procedure',
    snippet: [
      ':::details Technician Tear-Down & Replacement Steps',
      '1. Disconnect main XT60 battery pack before unplugging controller leads.',
      '2. Remove defective sensor harness and clean pins with electronics contact cleaner.',
      '3. Route replacement lead with slack at the folding hinge and seal grommet.',
      ':::',
    ].join('\n'),
  },
  {
    id: 'safety-warning',
    label: '+ Safety Warning',
    description: 'High-voltage / lithium battery alert callout',
    snippet: [
      ':::danger Battery & Controller Safety',
      'Do **not** keep retrying the throttle or plugging in the charger when a short-circuit or BMS fault is active. Unplug the main battery lead first.',
      ':::',
    ].join('\n'),
  },
];

export function isErrorCodeSubsystem(value: unknown): value is ErrorCodeSubsystem {
  return typeof value === 'string' && (ALL_ERROR_CODE_SUBSYSTEMS as readonly string[]).includes(value);
}

export function isErrorCodeSeverity(value: unknown): value is ErrorCodeSeverity {
  return typeof value === 'string' && (ALL_ERROR_CODE_SEVERITIES as readonly string[]).includes(value);
}

export function getErrorCodeVerificationStatus(
  entry: Pick<ErrorCodeRecord, 'verificationStatus'>,
): ErrorCodeVerificationStatus {
  return entry.verificationStatus === 'unverified' ? 'unverified' : 'verified';
}

export function normalizeErrorCodeLabel(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').slice(0, ERROR_CODE_FIELD_LIMITS.codeMax);
}

export function slugifyErrorCodePart(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildErrorCodeId(brand: string, code: string): string {
  const brandSlug = slugifyErrorCodePart(brand).slice(0, 42) || 'scooter';
  const codeSlug = slugifyErrorCodePart(code).slice(0, 24) || 'code';
  const combined = `${brandSlug}-${codeSlug}`.slice(0, ERROR_CODE_FIELD_LIMITS.idMax);
  return combined.replace(/-+$/g, '') || 'scooter-code';
}

export function sanitizeRelatedBlogSlug(raw: string | undefined): string {
  const cleaned = (raw ?? '').trim().toLowerCase().replace(/^\/blog\//, '').replace(/^\/+|\/+$/g, '');
  if (!cleaned) return '';
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)) return '';
  return cleaned.slice(0, ERROR_CODE_FIELD_LIMITS.relatedBlogSlugMax);
}

export function extractNumericCodeWeight(code: string): { prefix: string; num: number; raw: string } {
  const clean = code.trim().toUpperCase();
  const match = /^([A-Z]*)\s*0*(\d+)(.*)$/.exec(clean);
  if (match) {
    return {
      prefix: match[1] || '',
      num: Number.parseInt(match[2], 10),
      raw: clean,
    };
  }
  return {
    prefix: clean,
    num: Number.MAX_SAFE_INTEGER,
    raw: clean,
  };
}

export function compareErrorCodeLabels(a: string, b: string): number {
  const wa = extractNumericCodeWeight(a);
  const wb = extractNumericCodeWeight(b);
  if (wa.prefix !== wb.prefix) {
    return wa.prefix.localeCompare(wb.prefix);
  }
  if (wa.num !== wb.num) {
    return wa.num - wb.num;
  }
  return wa.raw.localeCompare(wb.raw);
}

export function sortErrorCodes(
  entries: readonly ErrorCodeRecord[],
  sortBy: ErrorCodeSortKey = 'code',
): ErrorCodeRecord[] {
  return [...entries].sort((a, b) => {
    if (sortBy === 'brand') {
      const brandCmp = a.brand.localeCompare(b.brand);
      if (brandCmp !== 0) return brandCmp;
      return compareErrorCodeLabels(a.code, b.code);
    }
    if (sortBy === 'severity') {
      const rankDiff =
        ERROR_CODE_SEVERITY_META[a.severity].rank - ERROR_CODE_SEVERITY_META[b.severity].rank;
      if (rankDiff !== 0) return rankDiff;
      const brandCmp = a.brand.localeCompare(b.brand);
      if (brandCmp !== 0) return brandCmp;
      return compareErrorCodeLabels(a.code, b.code);
    }
    if (sortBy === 'updated') {
      const dateCmp = b.updatedAtLabel.localeCompare(a.updatedAtLabel);
      if (dateCmp !== 0) return dateCmp;
      return compareErrorCodeLabels(a.code, b.code);
    }
    // Default: natural numeric code order, then brand
    const codeCmp = compareErrorCodeLabels(a.code, b.code);
    if (codeCmp !== 0) return codeCmp;
    return a.brand.localeCompare(b.brand);
  });
}

export function filterErrorCodes(
  entries: readonly ErrorCodeRecord[],
  options: ErrorCodeFilterOptions = {},
): ErrorCodeRecord[] {
  const {
    brand = 'all',
    subsystem = 'all',
    severity = 'all',
    status = 'all',
    verification = 'all',
    query = '',
    sortBy = 'code',
  } = options;

  const q = query.trim().toLowerCase();
  const compactQ = q.replace(/\s+/g, '');
  const numericQ = compactQ.replace(/^e(?:rror)?0*/, '');

  const filtered = entries.filter((entry) => {
    if (status !== 'all' && entry.status !== status) return false;
    if (verification !== 'all' && getErrorCodeVerificationStatus(entry) !== verification) return false;
    if (brand !== 'all' && entry.brand.toLowerCase() !== brand.toLowerCase()) return false;
    if (subsystem !== 'all' && entry.subsystem !== subsystem) return false;
    if (severity !== 'all' && entry.severity !== severity) return false;

    if (!q) return true;

    const codeLower = entry.code.toLowerCase();
    const compactCode = codeLower.replace(/\s+/g, '');
    const numericCode = compactCode.replace(/^e(?:rror)?0*/, '');

    if (
      compactCode.includes(compactQ) ||
      (numericQ.length > 0 && /^\d+$/.test(numericQ) && numericCode === numericQ)
    ) {
      return true;
    }

    const haystack = [
      entry.code,
      entry.brand,
      entry.title,
      entry.summary,
      entry.symptoms,
      entry.causes,
      entry.beepPattern,
      entry.fixGuide,
      ERROR_CODE_SUBSYSTEM_META[entry.subsystem].label,
      ERROR_CODE_SEVERITY_META[entry.severity].label,
      ...entry.models,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(q);
  });

  return sortErrorCodes(filtered, sortBy);
}

export function getErrorCodeBrandStats(entries: readonly ErrorCodeRecord[]): ErrorCodeBrandStat[] {
  const map = new Map<string, ErrorCodeBrandStat>();
  for (const entry of entries) {
    const existing = map.get(entry.brand);
    if (existing) {
      existing.count += 1;
      if (entry.severity === 'critical') existing.criticalCount += 1;
    } else {
      map.set(entry.brand, {
        brand: entry.brand,
        count: 1,
        criticalCount: entry.severity === 'critical' ? 1 : 0,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.brand.localeCompare(b.brand);
  });
}

export function inferErrorCodeSubsystem(text: string): ErrorCodeSubsystem {
  const t = text.toLowerCase();
  if (/\b(throttle|accelerator|thumb|finger lever)\b/.test(t)) return 'throttle';
  if (/\b(brake|e-brake|ebrake|regen|lever switch|brake hall)\b/.test(t)) return 'brake';
  if (/\b(hall|motor|phase|stator|wheel sensor|rotor)\b/.test(t)) return 'motor-hall';
  if (/\b(charg\w*|adapter|charge port)\b/.test(t)) return 'charging';
  if (/\b(bms|battery|cell|undervoltage|overvoltage|pack|low voltage|voltage)\b/.test(t)) return 'battery-bms';
  if (/\b(temp|thermal|overheat|hot|cooling|ntc)\b/.test(t)) return 'thermal';
  if (/\b(comm|uart|ble|bluetooth|dashboard|display|instrument|tx|rx|serial)\b/.test(t)) {
    return 'dashboard-comm';
  }
  if (/\b(controller|esc|mosfet|ecu|board|mainboard|short|overcurrent|current)\b/.test(t)) {
    return 'controller';
  }
  return 'other';
}

export function inferErrorCodeSeverity(text: string, subsystem?: ErrorCodeSubsystem): ErrorCodeSeverity {
  const t = text.toLowerCase();
  if (/\b(critical|do not ride|fire|short circuit|mosfet|overvoltage|bms|dead cell|battery fault|blown)\b/.test(t)) {
    return 'critical';
  }
  if (/\b(overheat|thermal|temp|limp|warning|reduced|throttl(?:ed|ing))\b/.test(t)) {
    return 'medium';
  }
  if (/\b(advisory|low|minor|calibration|password|lock|kickstand)\b/.test(t)) {
    return 'low';
  }
  if (subsystem === 'battery-bms' || subsystem === 'controller') return 'critical';
  if (subsystem === 'thermal' || subsystem === 'charging') return 'medium';
  return 'high';
}

export function validateErrorCodeDraft(input: ErrorCodeDraftInput): ErrorCodeValidationResult {
  const errors: Record<string, string> = {};

  const code = normalizeErrorCodeLabel(input.code || '');
  const brand = (input.brand || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.brandMax);
  const title = (input.title || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.titleMax);
  const subsystem = isErrorCodeSubsystem(input.subsystem) ? input.subsystem : 'other';
  const severity = isErrorCodeSeverity(input.severity) ? input.severity : 'high';
  const status: ErrorCodeStatus = input.status === 'draft' ? 'draft' : 'published';
  const verificationStatus: ErrorCodeVerificationStatus =
    input.verificationStatus === 'unverified' ? 'unverified' : 'verified';
  const beepPattern = (input.beepPattern || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.beepPatternMax);
  const summary = (input.summary || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.summaryMax);
  const symptoms = (input.symptoms || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.symptomsMax);
  const causes = (input.causes || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.causesMax);
  const fixGuide = (input.fixGuide || '').trim().slice(0, ERROR_CODE_FIELD_LIMITS.fixGuideMax);
  const estimatedRepair = (input.estimatedRepair || '')
    .trim()
    .slice(0, ERROR_CODE_FIELD_LIMITS.estimatedRepairMax);
  const relatedBlogSlug = sanitizeRelatedBlogSlug(input.relatedBlogSlug);
  const updatedAtLabel =
    input.updatedAtLabel && /^\d{4}-\d{2}-\d{2}$/.test(input.updatedAtLabel.trim())
      ? input.updatedAtLabel.trim()
      : getTodayDateKey();

  const models = (input.models || [])
    .map((m) => m.trim().slice(0, ERROR_CODE_FIELD_LIMITS.modelItemMax))
    .filter(Boolean)
    .filter((m, idx, arr) => arr.findIndex((x) => x.toLowerCase() === m.toLowerCase()) === idx)
    .slice(0, ERROR_CODE_FIELD_LIMITS.maxModels);

  if (code.length < 1) {
    errors.code = 'Enter an error code (for example E14, E07, or 21).';
  }
  if (brand.length < 2) {
    errors.brand = 'Enter a scooter brand (at least 2 characters).';
  }
  if (title.length < 3) {
    errors.title = 'Enter a short fault title (at least 3 characters).';
  }
  if (summary.length < 8) {
    errors.summary = 'Enter a brief summary (at least 8 characters).';
  }
  if (fixGuide.length < 10) {
    errors.fixGuide = 'Enter diagnostic steps or repair guidance (at least 10 characters).';
  }

  const rawId = (input.id || '').trim();
  const id =
    rawId.length >= 2 &&
    rawId.length <= ERROR_CODE_FIELD_LIMITS.idMax &&
    /^[a-zA-Z0-9_-]+$/.test(rawId)
      ? rawId
      : buildErrorCodeId(brand, code);

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      id,
      code,
      brand,
      title,
      subsystem,
      severity,
      models,
      beepPattern,
      summary,
      symptoms,
      causes,
      fixGuide,
      estimatedRepair,
      relatedBlogSlug,
      status,
      verificationStatus,
      updatedAtLabel,
    },
  };
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function splitMarkdownTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isMarkdownDividerLine(line: string): boolean {
  const stripped = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  if (!stripped.includes('-')) return false;
  return stripped.split('|').every((part) => /^:?-+:?$/.test(part.trim()));
}

function parseSubsystemCell(raw: string, fallbackText: string): ErrorCodeSubsystem {
  const clean = raw.trim().toLowerCase();
  if (isErrorCodeSubsystem(clean)) return clean;
  if (clean) {
    const inferred = inferErrorCodeSubsystem(clean);
    if (inferred !== 'other') return inferred;
  }
  return inferErrorCodeSubsystem(fallbackText);
}

function parseSeverityCell(
  raw: string,
  fallbackText: string,
  subsystem: ErrorCodeSubsystem,
): ErrorCodeSeverity {
  const clean = raw.trim().toLowerCase();
  if (isErrorCodeSeverity(clean)) return clean;
  if (clean.includes('crit') || clean.includes('stop') || clean.includes('danger')) return 'critical';
  if (clean.includes('high') || clean.includes('cut')) return 'high';
  if (clean.includes('med') || clean.includes('warn') || clean.includes('limp')) return 'medium';
  if (clean.includes('low') || clean.includes('info') || clean.includes('advis')) return 'low';
  return inferErrorCodeSeverity(fallbackText, subsystem);
}

export function buildFormattedFixGuideFromFields(options: {
  code: string;
  title: string;
  cause?: string;
  fix?: string;
  severity: ErrorCodeSeverity;
}): string {
  const parts: string[] = [];
  if (options.severity === 'critical') {
    parts.push(
      ':::danger Safety First\nStop riding immediately and disconnect the charger before opening the deck or testing live battery leads.\n:::',
    );
  }
  if (options.cause?.trim()) {
    parts.push(`### Likely Root Cause\n${options.cause.trim()}`);
  }
  if (options.fix?.trim()) {
    const steps = options.fix
      .split(/\s*;\s*|\s*->\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (steps.length > 1) {
      parts.push(`### Recommended Fix\n${steps.map((step) => `- [ ] ${step}`).join('\n')}`);
    } else {
      parts.push(`### Recommended Fix\n- [ ] ${options.fix.trim()}`);
    }
  } else {
    parts.push(
      `### Recommended Fix\n- [ ] Inspect harness connectors related to \`${options.code}\` (${options.title}) for moisture or loose pins.\n- [ ] Reboot scooter and verify sensor voltage before road testing.`,
    );
  }
  return parts.join('\n\n');
}

export function parseBulkErrorCodesInput(
  rawText: string,
  defaults: {
    brand: string;
    models: string[];
    status?: ErrorCodeStatus;
  },
): BulkParseResult {
  const rawLines = rawText.replace(/\r\n/g, '\n').split('\n');
  const nonEmptyEntries = rawLines
    .map((line, index) => ({ line: line.trim(), lineNumber: index + 1 }))
    .filter((entry) => entry.line.length > 0);

  if (nonEmptyEntries.length === 0) {
    return { format: 'empty', rows: [], skippedLines: 0 };
  }

  const first = nonEmptyEntries[0].line;
  let format: BulkParseResult['format'] = 'shorthand';
  if (
    nonEmptyEntries.length >= 2 &&
    first.includes('|') &&
    isMarkdownDividerLine(nonEmptyEntries[1].line)
  ) {
    format = 'markdown-table';
  } else if (first.includes('\t')) {
    format = 'tsv';
  } else if (first.includes('|')) {
    format = 'pipe-lines';
  } else if (first.includes(',')) {
    format = 'csv';
  }

  const defaultBrand = defaults.brand.trim() || 'Segway / Ninebot';
  const defaultModels = defaults.models.filter(Boolean);
  const defaultStatus: ErrorCodeStatus = defaults.status ?? 'published';

  // Detect optional header row for markdown-table, tsv, csv, or pipe-lines
  const colIndex = {
    code: 0,
    title: 1,
    cause: 2,
    fix: 3,
    subsystem: -1,
    severity: -1,
    beep: -1,
    models: -1,
    brand: -1,
  };

  let startIdx = 0;
  let skippedLines = 0;

  if (format === 'markdown-table' || format === 'tsv' || format === 'csv' || format === 'pipe-lines') {
    const firstCells =
      format === 'markdown-table' || format === 'pipe-lines'
        ? splitMarkdownTableRow(first)
        : format === 'tsv'
          ? first.split('\t').map((c) => c.trim())
          : splitCsvLine(first);

    const lowerCells = firstCells.map((c) => c.toLowerCase());
    const looksLikeHeader =
      format === 'markdown-table' ||
      lowerCells.some((c) => /^(error\s*)?code$/.test(c)) ||
      (lowerCells.some((c) => c.includes('title') || c.includes('fault') || c.includes('meaning')) &&
        lowerCells.some((c) => c.includes('fix') || c.includes('cause') || c.includes('solution')));

    if (looksLikeHeader) {
      colIndex.code = -1;
      colIndex.title = -1;
      colIndex.cause = -1;
      colIndex.fix = -1;
      lowerCells.forEach((header, idx) => {
        if (colIndex.code === -1 && /(^|\s)code$/.test(header)) colIndex.code = idx;
        else if (colIndex.brand === -1 && header.includes('brand')) colIndex.brand = idx;
        else if (
          colIndex.title === -1 &&
          (header.includes('title') ||
            header.includes('meaning') ||
            header.includes('fault') ||
            header.includes('name') ||
            header.includes('description'))
        ) {
          colIndex.title = idx;
        } else if (
          colIndex.cause === -1 &&
          (header.includes('cause') || header.includes('symptom') || header.includes('reason'))
        ) {
          colIndex.cause = idx;
        } else if (
          colIndex.fix === -1 &&
          (header.includes('fix') ||
            header.includes('solution') ||
            header.includes('repair') ||
            header.includes('action') ||
            header.includes('guide'))
        ) {
          colIndex.fix = idx;
        } else if (
          colIndex.subsystem === -1 &&
          (header.includes('subsystem') || header.includes('system') || header.includes('category'))
        ) {
          colIndex.subsystem = idx;
        } else if (colIndex.severity === -1 && (header.includes('severity') || header.includes('level'))) {
          colIndex.severity = idx;
        } else if (colIndex.beep === -1 && (header.includes('beep') || header.includes('flash') || header.includes('blink'))) {
          colIndex.beep = idx;
        } else if (colIndex.models === -1 && header.includes('model')) {
          colIndex.models = idx;
        }
      });

      if (colIndex.code === -1) colIndex.code = 0;
      if (colIndex.title === -1) colIndex.title = 1;
      startIdx = format === 'markdown-table' ? 2 : 1;
      skippedLines += startIdx;
    }
  }

  const rows: BulkParsedErrorCodeRow[] = [];

  for (let i = startIdx; i < nonEmptyEntries.length; i += 1) {
    const { line, lineNumber } = nonEmptyEntries[i];
    if (isMarkdownDividerLine(line)) {
      skippedLines += 1;
      continue;
    }

    let code = '';
    let brand = defaultBrand;
    let title = '';
    let cause = '';
    let fix = '';
    let subsystemRaw = '';
    let severityRaw = '';
    let beepPattern = '';
    let rowModels = defaultModels;

    if (format === 'shorthand') {
      // Supports "E14: Throttle Fault - Recalibrate or swap throttle" or "E14 - Throttle Fault"
      const colonMatch = /^([A-Za-z0-9#/_-]{1,20})\s*[:\-–—]\s*(.+)$/.exec(line);
      if (!colonMatch) {
        skippedLines += 1;
        continue;
      }
      code = colonMatch[1].replace(/^`|`$/g, '').trim();
      const rest = colonMatch[2].trim();
      const splitParts = rest.split(/\s+[—–-]\s+|\s*\|\s*/);
      title = (splitParts[0] || '').trim();
      if (splitParts.length >= 3) {
        cause = splitParts[1].trim();
        fix = splitParts.slice(2).join(' — ').trim();
      } else if (splitParts.length === 2) {
        fix = splitParts[1].trim();
      }
    } else {
      const cells =
        format === 'markdown-table' || format === 'pipe-lines'
          ? splitMarkdownTableRow(line)
          : format === 'tsv'
            ? line.split('\t').map((c) => c.trim())
            : splitCsvLine(line);

      const getCell = (idx: number) =>
        idx >= 0 && idx < cells.length ? cells[idx].replace(/^`|`$/g, '').trim() : '';

      code = getCell(colIndex.code);
      title = getCell(colIndex.title);
      cause = getCell(colIndex.cause);
      fix = getCell(colIndex.fix);
      if (colIndex.brand >= 0 && getCell(colIndex.brand)) brand = getCell(colIndex.brand);
      if (colIndex.subsystem >= 0) subsystemRaw = getCell(colIndex.subsystem);
      if (colIndex.severity >= 0) severityRaw = getCell(colIndex.severity);
      if (colIndex.beep >= 0) beepPattern = getCell(colIndex.beep);
      if (colIndex.models >= 0 && getCell(colIndex.models)) {
        rowModels = getCell(colIndex.models)
          .split(/[,;/]/)
          .map((m) => m.trim())
          .filter(Boolean);
      }
      // For un-headed 5-column pipe/TSV lines: Code | Title | Cause | Fix | Beep
      if (startIdx === 0 && cells.length >= 5 && !beepPattern) {
        beepPattern = cells[4].replace(/^`|`$/g, '').trim();
      }
    }

    const combinedText = `${title} ${cause} ${fix}`;
    const subsystem = parseSubsystemCell(subsystemRaw, combinedText);
    const severity = parseSeverityCell(severityRaw, combinedText, subsystem);

    const summaryBase = cause
      ? `${title}. ${cause}`
      : fix
        ? `${title}. ${fix}`
        : `${brand} fault code ${code}: ${title}.`;
    const summary = summaryBase.trim().slice(0, ERROR_CODE_FIELD_LIMITS.summaryMax);

    const fixGuide = buildFormattedFixGuideFromFields({
      code: code || 'CODE',
      title: title || 'Fault Code',
      cause,
      fix,
      severity,
    });

    const draft: ErrorCodeDraftInput = {
      id: buildErrorCodeId(brand, code),
      code: normalizeErrorCodeLabel(code),
      brand,
      title,
      subsystem,
      severity,
      models: rowModels,
      beepPattern,
      summary,
      symptoms: '',
      causes: cause,
      fixGuide,
      estimatedRepair: '',
      relatedBlogSlug: '',
      status: defaultStatus,
      updatedAtLabel: getTodayDateKey(),
    };

    const validation = validateErrorCodeDraft(draft);
    rows.push({
      lineNumber,
      draft: validation.normalized ?? draft,
      valid: validation.valid,
      errors: Object.values(validation.errors),
    });
  }

  return { format, rows, skippedLines };
}

/**
 * Merges live Firestore error codes with the built-in verified catalog so newly added
 * manufacturer codes are immediately searchable while any admin-edited Firestore record
 * always takes precedence on matching ID.
 */
export function mergeErrorCodeCatalog(
  firestoreCodes: readonly ErrorCodeRecord[],
  builtInCatalog: readonly ErrorCodeRecord[] = STARTER_ERROR_CODES,
): ErrorCodeRecord[] {
  const byId = new Map<string, ErrorCodeRecord>();
  for (const entry of builtInCatalog) {
    byId.set(entry.id, entry);
  }
  for (const entry of firestoreCodes) {
    byId.set(entry.id, entry);
  }
  return sortErrorCodes(Array.from(byId.values()), 'code');
}
