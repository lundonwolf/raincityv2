import { getTodayDateKey } from './blogUtils';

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
    textClass: 'text-rose-300',
    dotClass: 'bg-rose-400',
    borderClass: 'border-rose-400/35',
    surfaceClass: 'bg-rose-500/10',
  },
  high: {
    label: 'High · Power Cut',
    shortLabel: 'High',
    riderGuidance: 'Scooter will cut motor drive or refuse to accelerate until resolved.',
    rank: 1,
    textClass: 'text-amber-300',
    dotClass: 'bg-amber-400',
    borderClass: 'border-amber-400/35',
    surfaceClass: 'bg-amber-500/10',
  },
  medium: {
    label: 'Medium · Limp Mode',
    shortLabel: 'Medium',
    riderGuidance: 'Speed or regenerative braking may be limited; diagnose soon.',
    rank: 2,
    textClass: 'text-sky-300',
    dotClass: 'bg-sky-400',
    borderClass: 'border-sky-400/30',
    surfaceClass: 'bg-sky-500/10',
  },
  low: {
    label: 'Low · Advisory',
    shortLabel: 'Low',
    riderGuidance: 'Warning condition or minor sensor check; usually quick to clear.',
    rank: 3,
    textClass: 'text-emerald-300',
    dotClass: 'bg-emerald-400',
    borderClass: 'border-emerald-400/30',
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
    query = '',
    sortBy = 'code',
  } = options;

  const q = query.trim().toLowerCase();
  const compactQ = q.replace(/\s+/g, '');
  const numericQ = compactQ.replace(/^e(?:rror)?0*/, '');

  const filtered = entries.filter((entry) => {
    if (status !== 'all' && entry.status !== status) return false;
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

export const STARTER_ERROR_CODES: ErrorCodeRecord[] = [
  // Segway / Ninebot
  {
    id: 'segway-ninebot-e10',
    code: 'E10',
    brand: 'Segway / Ninebot',
    title: 'Dashboard to Controller Communication Error',
    subsystem: 'dashboard-comm',
    severity: 'high',
    models: ['Ninebot Max G30P', 'Max G30LP', 'Max G2', 'F40 / F65', 'ES2 / ES4'],
    beepPattern: '1 long, 0 short beeps',
    summary:
      'The upper BLE dashboard lost UART serial communication with the main deck controller.',
    symptoms:
      'Red wrench flashes with code 10; scooter will not enter drive mode or power off cleanly.',
    causes:
      'Water intrusion inside the stem quick-disconnect plug, pinched stem harness cable after folding, or corroded BLE dashboard board.',
    fixGuide: [
      '### Quick Bench Checklist',
      '- [ ] Remove the 6 handlebar stem screws and pull the upper neck out carefully.',
      '- [ ] Inspect the **4-pin stem communication plug** for green corrosion or bent pins.',
      '- [ ] Dry with compressed air, apply contact cleaner, and reseat until it clicks.',
      '- [ ] If `E10` persists, swap the BLE dashboard or inspect the controller UART pins under the deck.',
      '',
      ':::tip Seattle Rain Prevention',
      'Always add a small bead of dielectric grease around the 4-pin stem plug collar and avoid riding through standing puddles with a missing silicone dash cover.',
      ':::',
    ].join('\n'),
    estimatedRepair: '30–45 min · On-site',
    relatedBlogSlug: 'ninebot-max-g30-error-codes-14-15-18-21',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'segway-ninebot-e14',
    code: 'E14',
    brand: 'Segway / Ninebot',
    title: 'Throttle Hall Sensor Out of Range',
    subsystem: 'throttle',
    severity: 'high',
    models: ['Ninebot Max G30P', 'Max G30LP', 'Max G2', 'F30 / F40', 'ES2 / ES4'],
    beepPattern: '1 long, 4 short beeps',
    summary:
      'Throttle resting voltage is outside the 0.8V–0.9V idle window during boot self-check.',
    symptoms:
      'Red flashing 14 on startup; scooter beeps continuously and refuses to accelerate.',
    causes:
      'Sticking thumb lever held slightly depressed, dislodged Hall magnet inside the throttle housing, or water inside the yellow/black 3-pin JST plug.',
    fixGuide: [
      '### Multimeter Voltage Spec',
      '| Throttle Position | Expected Signal Voltage | Fault Reading |',
      '| :--- | :--- | :--- |',
      '| Idle (Released) | `0.80V – 0.90V` | `< 0.5V` or `> 1.2V` |',
      '| Full Throttle | `3.50V – 4.10V` | Flat / No sweep |',
      '',
      '### Quick Reset & Fix Steps',
      '1. Flick the thumb throttle cleanly back to zero and hold [[Power]] to reboot.',
      '2. Inspect the 3-pin JST plug beneath the dashboard cover for moisture or backed-out pins.',
      '3. If the magnet popped out after a tip-over, replace the throttle assembly rather than gluing the Hall sensor.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: 'ninebot-max-g30-error-codes-14-15-18-21',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'segway-ninebot-e15',
    code: 'E15',
    brand: 'Segway / Ninebot',
    title: 'Brake Lever Hall Sensor Fault',
    subsystem: 'brake',
    severity: 'high',
    models: ['Ninebot Max G30P', 'Max G30LP', 'Max G2', 'F40 / F65', 'ES2 / ES4'],
    beepPattern: '1 long, 5 short beeps',
    summary:
      'The controller detects the brake lever Hall sensor stuck engaged or disconnected at startup.',
    symptoms:
      'Brake light stays illuminated solid; motor drive is locked out with flashing code 15.',
    causes:
      'Bent brake lever after a fall keeping the Hall magnet away from rest, frayed cable entering the handlebar, or moisture in the brake connector.',
    fixGuide: [
      '### Diagnostic Checklist',
      '- [ ] Check that the brake lever returns all the way forward against its stop.',
      '- [ ] Inspect the brake cable right where it exits the lever pivot for pinched insulation.',
      '- [ ] Unplug the 3-pin brake sensor connector under the dash and check for corrosion.',
      '- [ ] Replace the brake lever sensor assembly if resting voltage stays above `1.1V`.',
    ].join('\n'),
    estimatedRepair: '30–45 min · On-site',
    relatedBlogSlug: 'ninebot-max-g30-error-codes-14-15-18-21',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'segway-ninebot-e18',
    code: 'E18',
    brand: 'Segway / Ninebot',
    title: 'Motor Hall Sensor Feedback Failure',
    subsystem: 'motor-hall',
    severity: 'high',
    models: ['Ninebot Max G30P', 'Max G30LP', 'Max G2', 'F40 / F65'],
    beepPattern: '1 long, 8 short beeps',
    summary:
      'Controller lost position feedback from one or more of the three hub motor Hall sensors.',
    symptoms:
      'Rear wheel stutters, coggs loudly when trying to start, or refuses to spin with code 18.',
    causes:
      'Damaged motor axle cable near the rear dropout, melted yellow/blue/brown phase connectors heating the nearby Hall plug, or failed SS41 Hall sensor inside the stator.',
    fixGuide: [
      ':::warning Check Phase Connectors First',
      'On early Ninebot Max G30P units, **melted bullet phase connectors** frequently radiate heat and damage the 5-pin Hall sensor plug right beside them. Upgrade to MR60 connectors while the deck is open.',
      ':::',
      '',
      '```wiring',
      '5-Pin White JST -> Motor Hall Plug',
      'Red   (+5V)   Black (GND)   Yellow (Ha)   Green (Hb)   Blue (Hc)',
      '```',
      '',
      '### Bench Check',
      '1. Disconnect battery XT60, open the bottom deck, and inspect the 5-pin white Hall plug.',
      '2. Probe `Ha`, `Hb`, and `Hc` against `GND` while slowly rotating the wheel by hand — each must toggle cleanly between `0V` and `~4.8V`.',
    ].join('\n'),
    estimatedRepair: '60–90 min · On-site or bench',
    relatedBlogSlug: 'ninebot-max-g30-error-codes-14-15-18-21',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'segway-ninebot-e21',
    code: 'E21',
    brand: 'Segway / Ninebot',
    title: 'Battery BMS Communication Error',
    subsystem: 'battery-bms',
    severity: 'critical',
    models: ['Ninebot Max G30P', 'Max G30LP', 'Max G2', 'F40 / F65'],
    beepPattern: '2 long, 1 short beeps',
    summary:
      'Controller cannot communicate with the internal battery management system (BMS).',
    symptoms:
      'Scooter powers on briefly then flashes 21, battery percentage reads 0%, or scooter shuts down under load.',
    causes:
      'Unplugged 3-pin BMS data cable, water ingress inside the battery compartment, or a BMS in deep-sleep / blown fuse state.',
    fixGuide: [
      ':::danger Battery Safety',
      'Never jump or bypass a BMS showing red blinking LEDs without checking individual cell group voltages first.',
      ':::',
      '',
      '### Diagnostic Steps',
      '- [ ] Open deck and inspect the **3-pin black BMS data cable** between battery and controller.',
      '- [ ] Check the battery pack status LED (slow blue blink = normal, solid or fast red = BMS fault).',
      '- [ ] Hold the tiny BMS reset button (if equipped) or perform a 10-minute full XT60 power drain.',
      '- [ ] Measure pack voltage at the XT60 — healthy 36V pack reads `33V – 42V`.',
    ].join('\n'),
    estimatedRepair: '45–75 min · Electrical diagnosis',
    relatedBlogSlug: 'ninebot-max-g30-error-codes-14-15-18-21',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'segway-ninebot-e24',
    code: 'E24',
    brand: 'Segway / Ninebot',
    title: 'System Voltage Abnormal (Over/Under Voltage)',
    subsystem: 'battery-bms',
    severity: 'critical',
    models: ['Ninebot Max G30P', 'Max G2', 'F40 / F65', 'GT1 / GT2'],
    beepPattern: '2 long, 4 short beeps',
    summary:
      'Main bus voltage dropped below safe cutoff or spiked above maximum rating during regenerative braking.',
    symptoms:
      'Error triggers going downhill on a 100% charged battery or under heavy uphill acceleration.',
    causes:
      'Strong KERS regenerative braking on a fully charged battery, wrong voltage charger used, or failing battery cell group sagging under load.',
    fixGuide: [
      '### Steps to Clear & Verify',
      '1. Verify your charger label matches the scooter (standard 36V packs use a **42.0V** charger).',
      '2. Lower KERS / regenerative braking strength to **Weak** in the Segway app if you start rides at the top of a hill.',
      '3. If `E24` occurs on flat ground below 50% charge, run a load-sag test on the battery pack.',
    ].join('\n'),
    estimatedRepair: '45 min · Diagnosis',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'segway-ninebot-e40',
    code: 'E40',
    brand: 'Segway / Ninebot',
    title: 'Controller Over-Temperature Protection',
    subsystem: 'thermal',
    severity: 'medium',
    models: ['Ninebot Max G30P', 'Max G2', 'P100S', 'GT1'],
    beepPattern: '4 long beeps',
    summary:
      'ESC MOSFET board exceeded its safe thermal threshold and entered protection mode.',
    symptoms:
      'Noticeable power cut on steep Seattle hills (Queen Anne, Capitol Hill) followed by code 40.',
    causes:
      'Sustained steep hill climbs on under-inflated tires (low PSI doubles motor current draw), dried thermal paste under controller, or overloaded deck.',
    fixGuide: [
      '### Immediate Recovery & Prevention',
      '- [ ] Stop and let the deck cool in the shade for **15–20 minutes**.',
      '- [ ] Check tire pressure immediately — inflate G30/G2 tires to **45–50 PSI** (low pressure spikes amps dramatically).',
      '- [ ] If `E40` triggers even on cool flats, re-apply fresh thermal compound between the controller aluminum case and chassis.',
    ].join('\n'),
    estimatedRepair: '30–45 min · Thermal service',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },

  // Xiaomi
  {
    id: 'xiaomi-e10',
    code: 'E10',
    brand: 'Xiaomi',
    title: 'BLE Dashboard Communication Timeout',
    subsystem: 'dashboard-comm',
    severity: 'high',
    models: ['Xiaomi M365', 'M365 Pro', 'Pro 2', '1S', 'Essential', 'Scooter 4 Pro'],
    beepPattern: '1 long, 0 short beeps',
    summary: 'Dashboard failed to receive serial handshake from the lower deck ESC.',
    symptoms: 'Scooter beeps repeatedly and displays red 10; mode switching does not respond.',
    causes: 'Loose 4-pin stem cable, water under the dash lens, or corrupted BLE firmware flash.',
    fixGuide: [
      '### Troubleshooting Steps',
      '1. Remove the 4 stem bolts and check the 4-pin connector inside the neck tube.',
      '2. Inspect the BLE circuit board under the top plastic bezel for white water-damage residue.',
      '3. Disconnect main battery XT30 under the deck for 60 seconds to hard-reboot the ESC.',
    ].join('\n'),
    estimatedRepair: '30–45 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'xiaomi-e14',
    code: 'E14',
    brand: 'Xiaomi',
    title: 'Throttle Sensor Fault',
    subsystem: 'throttle',
    severity: 'high',
    models: ['Xiaomi M365', 'M365 Pro', 'Pro 2', '1S', 'Scooter 4 Pro'],
    beepPattern: '1 long, 4 short beeps',
    summary: 'Throttle Hall sensor signal is out of calibration or shorted.',
    symptoms: 'Code 14 flashes immediately on power-up; motor will not engage.',
    causes: 'Sticking throttle spring, broken magnet tab, or wet 3-pin dash connector.',
    fixGuide: [
      '### Quick Fix Checklist',
      '- [ ] Confirm the thumb lever snaps smoothly back to full rest.',
      '- [ ] Pry off the dashboard lens carefully and reseat the **black 3-pin throttle plug**.',
      '- [ ] Swap the thumb throttle module if resting signal reads outside `0.8V – 0.9V`.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'xiaomi-e15',
    code: 'E15',
    brand: 'Xiaomi',
    title: 'Brake Lever Sensor Fault',
    subsystem: 'brake',
    severity: 'high',
    models: ['Xiaomi M365', 'M365 Pro', 'Pro 2', '1S', 'Scooter 4 Pro'],
    beepPattern: '1 long, 5 short beeps',
    summary: 'Brake Hall sensor is reading triggered on startup or open-circuit.',
    symptoms: 'Rear taillight blinks or stays solid red; code 15 locks out motor power.',
    causes: 'Bent brake lever, slipped Hall magnet inside lever housing, or pinched cable.',
    fixGuide: [
      '### Inspection Steps',
      '1. Check lever free play and inspect the sensor cable where it enters the handlebar.',
      '2. Reseat the red/white 3-pin brake plug on the BLE board.',
      '3. Replace the brake lever assembly if the Hall sensor magnet is cracked or missing.',
    ].join('\n'),
    estimatedRepair: '30–45 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'xiaomi-e18',
    code: 'E18',
    brand: 'Xiaomi',
    title: 'Motor Hall Sensor Circuit Error',
    subsystem: 'motor-hall',
    severity: 'high',
    models: ['Xiaomi M365', 'M365 Pro', 'Pro 2', '1S'],
    beepPattern: '1 long, 8 short beeps',
    summary: 'ESC detected missing or invalid Hall pulses from the front hub motor.',
    symptoms: 'Front motor shutters violently or stays dead with code 18.',
    causes: 'Pinched motor cable exiting the front fork axle, unplugged 5-pin white JST connector on ESC, or blown Hall IC.',
    fixGuide: [
      '### Inspection & Repair',
      '- [ ] Inspect the armored cable exiting the front axle nut for cuts or rub damage.',
      '- [ ] Open the deck and reseat the 5-pin white Hall connector on the controller.',
      '- [ ] Test all 3 Hall channels (`Ha`, `Hb`, `Hc`) with a multimeter while rotating the front wheel.',
    ].join('\n'),
    estimatedRepair: '60 min · Bench / On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'xiaomi-e21',
    code: 'E21',
    brand: 'Xiaomi',
    title: 'Battery BMS Communication Failure',
    subsystem: 'battery-bms',
    severity: 'critical',
    models: ['Xiaomi M365', 'M365 Pro', 'Pro 2', '1S'],
    beepPattern: '2 long, 1 short beeps',
    summary: 'Controller cannot read cell balance or telemetry from the battery BMS.',
    symptoms: 'Scooter shows error 21 and may cut power unpredictably.',
    causes: 'Broken weld tab on battery nickel strip (very common on older M365 packs), loose 4-pin BMS plug, or water on BMS board.',
    fixGuide: [
      ':::danger Inspect Nickel Tabs Carefully',
      'M365 battery packs frequently crack spot-welds on the B- / cell balance tabs from rough pavement vibration. Do not ride until inspected.',
      ':::',
      '',
      '### Shop Check',
      '1. Check the BMS status LED through the pack window (blue = healthy, red = fault).',
      '2. Reseat the BMS communication harness at the controller.',
      '3. Measure pack balance voltages; broken nickel tabs require proper spot-welding.',
    ].join('\n'),
    estimatedRepair: '60–90 min · Electrical bench',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },

  // Apollo
  {
    id: 'apollo-e01',
    code: 'E01',
    brand: 'Apollo',
    title: 'Brake Sensor / E-Brake Triggered',
    subsystem: 'brake',
    severity: 'high',
    models: ['Apollo City 2022/2023/2024', 'Apollo Air', 'Apollo Phantom', 'Apollo Pro'],
    beepPattern: 'Display icon + E01 / F1',
    summary: 'Mechanical brake cut-off switch or dedicated regen throttle is reading active at power-on.',
    symptoms: 'Scooter powers on with E01/F1; motor will not respond to throttle input.',
    causes: 'Sticking regen thumb brake lever, misadjusted magnetic reed switch on mechanical brake lever, or moisture in the Julet handlebar plug.',
    fixGuide: [
      '### Quick Checks',
      '- [ ] Release both brake levers and flick the **left regen thumb paddle** cleanly back to rest.',
      '- [ ] Unplug the waterproof Julet brake sensor cables one at a time to isolate which lever is stuck.',
      '- [ ] Dry the Julet pins and check arrow alignment before pressing back together.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'apollo-e02',
    code: 'E02',
    brand: 'Apollo',
    title: 'Throttle Sensor Fault',
    subsystem: 'throttle',
    severity: 'high',
    models: ['Apollo City', 'Apollo Air', 'Apollo Phantom', 'Apollo Go'],
    beepPattern: 'Display E02 / F2',
    summary: 'Right-hand throttle Hall sensor is stuck out of idle range or disconnected.',
    symptoms: 'Scooter displays E02/F2 and disables acceleration.',
    causes: 'Thumb throttle sticking against handlebar grip (grip slid inward!), water in throttle plug, or faulty Hall element.',
    fixGuide: [
      '### Check Grip Clearance First',
      '1. Make sure the **rubber handlebar grip** has not slid inward and pinched the thumb throttle collar — this is the #1 cause of Apollo E02.',
      '2. Power cycle after confirming the throttle snaps freely to zero.',
      '3. Inspect the waterproof Julet connector on the stem; replace throttle if signal stays flat.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'apollo-e04',
    code: 'E04',
    brand: 'Apollo',
    title: 'Controller Over-Temperature / Thermal Cutout',
    subsystem: 'thermal',
    severity: 'medium',
    models: ['Apollo City Pro', 'Apollo Phantom', 'Apollo Air'],
    beepPattern: 'Display E04 / Temp Icon',
    summary: 'Mach1 or dual motor controller reached thermal limit and throttled output.',
    symptoms: 'Power drops sharply after sustained uphill riding or heavy regen braking.',
    causes: 'Long hill climb in Ludicrous/Sport mode, low tire PSI, or poor controller heatsink contact.',
    fixGuide: [
      '### Recovery Checklist',
      '- [ ] Allow 15 minutes of rest before resuming.',
      '- [ ] Verify tire pressure (`45–50 PSI` on City / Phantom tubeless tires).',
      '- [ ] Reduce regenerative braking level slightly in the Apollo App if overheating occurs on long descents.',
    ].join('\n'),
    estimatedRepair: '30 min · Inspection',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'apollo-e06',
    code: 'E06',
    brand: 'Apollo',
    title: 'Battery Undervoltage Protection',
    subsystem: 'battery-bms',
    severity: 'medium',
    models: ['Apollo City', 'Apollo Phantom', 'Apollo Air', 'Apollo Explore'],
    beepPattern: 'Flashing battery bar + E06',
    summary: 'Pack voltage fell below the controller low-voltage cutoff threshold.',
    symptoms: 'Scooter shuts down under throttle or flashes E06 with low battery readout.',
    causes: 'Depleted battery, cold Seattle winter voltage sag, wrong P-setting voltage configured (on QS-S4 displays), or imbalanced battery group.',
    fixGuide: [
      '### Steps to Diagnose',
      '- [ ] Charge fully with the OEM charger and verify the charger LED transitions from red to green.',
      '- [ ] On QS-S4/V2 displays, verify **P03 voltage setting** matches your battery (`48V`, `52V`, or `60V`).',
      '- [ ] If E06 appears above 40% charge, schedule a cell-balance and load-sag diagnostic.',
    ].join('\n'),
    estimatedRepair: '45 min · Battery diagnosis',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'apollo-e07',
    code: 'E07',
    brand: 'Apollo',
    title: 'Motor Phase / Hall Drive Fault',
    subsystem: 'motor-hall',
    severity: 'high',
    models: ['Apollo City', 'Apollo Phantom', 'Apollo Explore', 'Apollo Ghost'],
    beepPattern: 'Display E07 / Motor Icon',
    summary: 'Controller detected an open or shorted motor phase wire or failed Hall sensor.',
    symptoms: 'One wheel locks with heavy magnetic resistance or shudders without spinning.',
    causes: 'Disconnected/melted motor phase connector inside deck, severed motor cable at swingarm, or blown controller MOSFET.',
    fixGuide: [
      '### Quick Wheel Spin Test (Power OFF)',
      '1. Turn the scooter **OFF** and spin the wheel by hand.',
      '2. If the wheel feels **notchy or locked magnetically** while powered off, suspect a shorted controller MOSFET or pinched phase wires.',
      '3. If the wheel spins freely while off, inspect the deck motor connectors and 5-pin Hall plug.',
    ].join('\n'),
    estimatedRepair: '60–90 min · On-site / Bench',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'apollo-e08',
    code: 'E08',
    brand: 'Apollo',
    title: 'Controller / Communication Failure',
    subsystem: 'controller',
    severity: 'critical',
    models: ['Apollo City', 'Apollo Phantom', 'Apollo Ghost', 'Apollo Pro'],
    beepPattern: 'Display E08 / E10',
    summary: 'Main controller internal hardware fault or severed stem communication line.',
    symptoms: 'Display powers on but shows E08/E10 with zero motor response.',
    causes: 'Water ingress inside the deck controller bay, damaged stem communication cable, or failed controller PCB.',
    fixGuide: [
      ':::danger Do Not Force Power Cycles',
      'If the scooter was recently ridden in heavy rain or washed with a hose, keep it powered **OFF** and disconnect the battery to prevent permanent PCB electrolysis.',
      ':::',
      '',
      '### Shop Diagnostic',
      '- [ ] Inspect main stem-to-deck Julet cable for bent pins or water droplets.',
      '- [ ] Open deck to check for water entry and test controller +5V rail.',
    ].join('\n'),
    estimatedRepair: '60–90 min · Electrical repair',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },

  // Dualtron / Minimotors (EY3 / EY4)
  {
    id: 'dualtron-minimotors-e00',
    code: 'E00',
    brand: 'Dualtron / Minimotors',
    title: 'EY3 Normal Idle / Brake Cut-Off Icon Check',
    subsystem: 'brake',
    severity: 'low',
    models: ['Dualtron Eagle', 'Dualtron Victor', 'Dualtron Thunder', 'Speedway 5'],
    beepPattern: 'Red (!) brake icon on EY3',
    summary:
      'EY3 displays show 00 when healthy — if the scooter will not move with no error code, the red (!) brake cut-off sensor is active.',
    symptoms: 'Screen reads 00 with red exclamation icon lit; motors refuse to spin.',
    causes: 'Hydraulic brake reed sensor shifted slightly on the lever, stuck brake light switch, or shorted brake sensor wire.',
    fixGuide: [
      '### Quick Isolation Check',
      '1. Look for the small **(!) brake symbol** on the EY3 LCD.',
      '2. Unplug the 2-pin brake sensor wires one side at a time near the handlebar to locate the triggered switch.',
      '3. Realign the magnetic reed sensor on the hydraulic lever body until the (!) icon turns off when released.',
    ].join('\n'),
    estimatedRepair: '20–30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'dualtron-minimotors-e06',
    code: 'E06',
    brand: 'Dualtron / Minimotors',
    title: 'Undervoltage / Low Battery Cutoff',
    subsystem: 'battery-bms',
    severity: 'medium',
    models: ['Dualtron Victor', 'Dualtron Thunder 2/3', 'Dualtron Eagle', 'Dualtron Spider'],
    beepPattern: 'EY3 displays E06',
    summary: 'Battery voltage dropped below EY3 P1 voltage cutoff setting.',
    symptoms: 'Scooter cuts power under hard dual-motor acceleration and shows E06.',
    causes: 'Incorrect EY3 `P1` battery voltage setting (e.g., set to 72V on a 60V scooter), discharged battery, or high cell sag.',
    fixGuide: [
      '### Verify EY3 P-Setting',
      '| Scooter Battery Nominal | Correct EY3 P1 Value | Full Charge Voltage |',
      '| :--- | :--- | :--- |',
      '| `48V` Pack | `48` | `54.6V` |',
      '| `52V` Pack | `52` | `58.8V` |',
      '| `60V` Pack | `60` | `67.2V` |',
      '| `72V` Pack | `72` | `84.0V` |',
      '',
      '1. Hold [[Mode]] for 3 seconds to enter P-settings and verify **P1** matches your pack.',
      '2. If P1 is correct and voltage plunges under load, test battery cell balance.',
    ].join('\n'),
    estimatedRepair: '30–45 min · Diagnosis',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'dualtron-minimotors-e07',
    code: 'E07',
    brand: 'Dualtron / Minimotors',
    title: 'Motor Failure / Phase Short',
    subsystem: 'motor-hall',
    severity: 'critical',
    models: ['Dualtron Eagle', 'Dualtron Victor', 'Dualtron Thunder', 'Dualtron Ultra'],
    beepPattern: 'EY3 displays E07 + Motor icon',
    summary: 'Controller detected a phase short or open motor winding on front or rear hub.',
    symptoms: 'Loss of drive on one or both motors, heavy wheel drag, or shuddering.',
    causes: 'Melted motor bullet connectors in the deck, damaged axle cable, or blown dual-controller MOSFET stage.',
    fixGuide: [
      '### Dual-Motor Isolation Test',
      '- [ ] Switch to **Single Motor** mode to test whether the rear or front motor triggers `E07`.',
      '- [ ] Power OFF and spin both wheels by hand — stiff magnetic cogging points to a shorted controller MOSFET.',
      '- [ ] Open the deck and inspect the 3 heavy-gauge phase connectors (Blue, Green, Yellow) for heat discoloration.',
    ].join('\n'),
    estimatedRepair: '60–120 min · Bench / On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'dualtron-minimotors-e08',
    code: 'E08',
    brand: 'Dualtron / Minimotors',
    title: 'EY3 Throttle Trigger Sensor Fault',
    subsystem: 'throttle',
    severity: 'high',
    models: ['Dualtron Eagle', 'Dualtron Victor', 'Dualtron Thunder', 'Speedway'],
    beepPattern: 'EY3 displays E08',
    summary: 'Finger trigger Hall sensor inside the EY3 display unit is out of range.',
    symptoms: 'Scooter powers on with E08; finger trigger does nothing.',
    causes: 'Dislodged magnet on the finger trigger after a drop, loose ribbon/Hall solder joint inside EY3 housing.',
    fixGuide: [
      '### Inspection Steps',
      '1. Check that the finger trigger snaps back cleanly without rubbing the EY3 casing.',
      '2. Open the EY3 back cover (tiny Phillips screws) and verify the small trigger magnet is seated in its slot.',
      '3. Replace the Hall sensor or full EY3 throttle assembly if damaged.',
    ].join('\n'),
    estimatedRepair: '45 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'dualtron-minimotors-e09',
    code: 'E09',
    brand: 'Dualtron / Minimotors',
    title: 'Controller Hardware / MOSFET Failure',
    subsystem: 'controller',
    severity: 'critical',
    models: ['Dualtron Eagle', 'Dualtron Victor', 'Dualtron Thunder', 'Dualtron Storm'],
    beepPattern: 'EY3 displays E09',
    summary: 'Primary or secondary Minimotors controller reported an internal hardware fault.',
    symptoms: 'Immediate E09 on power-on or after a sudden hard brake/regen spike.',
    causes: 'Blown MOSFET from high-speed regen on full charge, water intrusion in the deck, or shorted DC-DC lighting converter pulling down the controller rail.',
    fixGuide: [
      ':::danger Disconnect Main Battery First',
      '60V and 72V Dualtron packs deliver severe arc current. Always unplug the main battery connectors and tap [[Power]] to discharge controller capacitors before working inside the deck.',
      ':::',
      '',
      '### Bench Procedure',
      '- [ ] Disconnect the 12V DC-DC lighting converter to rule out an accessory short pulling down the controller.',
      '- [ ] Test phase-to-B+ and phase-to-B- resistance across controller MOSFETs in diode mode.',
      '- [ ] Replace failed controller and seal deck perimeter with fresh silicone.',
    ].join('\n'),
    estimatedRepair: '90 min · Electrical repair',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },

  // Kaabo
  {
    id: 'kaabo-e06',
    code: 'E06',
    brand: 'Kaabo',
    title: 'Battery Undervoltage Protection',
    subsystem: 'battery-bms',
    severity: 'medium',
    models: ['Kaabo Mantis 8/10', 'Mantis King GT', 'Wolf Warrior X', 'Wolf King GT'],
    beepPattern: 'Display E06',
    summary: 'Controller read pack voltage below safe operating floor.',
    symptoms: 'Motor power drops and display shows E06 under throttle.',
    causes: 'Low charge state, wrong P-setting voltage on LT01/EY3 throttle, or weak battery pack.',
    fixGuide: [
      '### Steps to Check',
      '1. Confirm display voltage setting matches pack (`48V`, `60V`, or `72V`).',
      '2. Fully charge pack and confirm charger output voltage with a multimeter.',
      '3. If E06 repeats on a full charge, test battery discharge voltage under load.',
    ].join('\n'),
    estimatedRepair: '30–45 min · Diagnosis',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'kaabo-e07',
    code: 'E07',
    brand: 'Kaabo',
    title: 'Motor Hall / Phase Connection Fault',
    subsystem: 'motor-hall',
    severity: 'high',
    models: ['Kaabo Mantis 10', 'Mantis King GT', 'Wolf Warrior 11', 'Wolf King GT'],
    beepPattern: 'Display E07',
    summary: 'Sinewave or squarewave controller lost motor Hall or phase continuity.',
    symptoms: 'Stuttering wheel, no acceleration on one motor, and E07 code.',
    causes: 'Loose waterproof motor quick-disconnect plug near swingarm, chafed axle wiring, or damaged Hall sensor.',
    fixGuide: [
      '### Quick Isolation',
      '- [ ] Inspect the round **9-pin waterproof motor plug** near the front/rear forks — verify arrows line up and it is seated fully past the ridge.',
      '- [ ] Toggle Single/Dual motor switch to identify which wheel triggers `E07`.',
      '- [ ] Inspect deck phase leads for loose or overheated connectors.',
    ].join('\n'),
    estimatedRepair: '45–90 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'kaabo-e08',
    code: 'E08',
    brand: 'Kaabo',
    title: 'Throttle Sensor Out of Calibration',
    subsystem: 'throttle',
    severity: 'high',
    models: ['Kaabo Mantis 8/10', 'Mantis King GT', 'Wolf Warrior X'],
    beepPattern: 'Display E08',
    summary: 'Thumb or finger throttle Hall sensor signal failed startup verification.',
    symptoms: 'Scooter turns on with E08; motor will not engage.',
    causes: 'Pinched thumb throttle, dislodged magnet, or moisture in handlebar plug.',
    fixGuide: [
      '### Fix Checklist',
      '- [ ] Verify throttle lever returns smoothly with zero drag against the grip.',
      '- [ ] Reseat the 3-pin waterproof throttle connector at the handlebar.',
      '- [ ] Replace throttle sensor module if voltage does not sweep cleanly `0.8V -> 4.2V`.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },

  // Gotrax
  {
    id: 'gotrax-e1',
    code: 'E1',
    brand: 'Gotrax',
    title: 'Motor Hall / Phase Wire Fault',
    subsystem: 'motor-hall',
    severity: 'high',
    models: ['Gotrax GXL V2', 'G4', 'GMAX Ultra', 'Apex XL', 'XR Ultra'],
    beepPattern: 'Display E1',
    summary: 'Console controller detected an open motor phase or failed Hall sensor.',
    symptoms: 'Front/rear drive wheel does not respond or jerks; screen locks on E1.',
    causes: 'Loose console-to-stem pin connection (very common on GXL/XR stem-battery models) or damaged motor lead.',
    fixGuide: [
      '### Most Common Gotrax Fix',
      '1. Remove the console bolts and slide the tiller head straight up.',
      '2. Inspect the **round multi-pin console connector** and internal battery dock pins for looseness or oxidation.',
      '3. Reseat firmly and tighten the stem locking collar so vibration cannot loosen the plug.',
    ].join('\n'),
    estimatedRepair: '30–45 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'gotrax-e2',
    code: 'E2',
    brand: 'Gotrax',
    title: 'Throttle Sensor Error',
    subsystem: 'throttle',
    severity: 'high',
    models: ['Gotrax GXL V2', 'G4', 'GMAX Ultra', 'Apex XL'],
    beepPattern: 'Display E2',
    summary: 'Throttle Hall sensor signal is stuck high/low at power-up.',
    symptoms: 'Screen displays E2; throttle unresponsive.',
    causes: 'Stuck thumb paddle, moisture inside handlebar console, or broken throttle wire.',
    fixGuide: [
      '### Diagnostic Steps',
      '- [ ] Flick the throttle lever several times to ensure the spring is not binding.',
      '- [ ] Open the top console cover and reseat the 3-pin throttle wire.',
      '- [ ] Replace the Gotrax thumb throttle if E2 returns immediately after reboot.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
  {
    id: 'gotrax-e3',
    code: 'E3',
    brand: 'Gotrax',
    title: 'Brake Lever Sensor / Controller Fault',
    subsystem: 'brake',
    severity: 'high',
    models: ['Gotrax GXL V2', 'G4', 'GMAX Ultra', 'Apex XL'],
    beepPattern: 'Display E3',
    summary: 'Brake cut-off switch is reading active or shorted during boot.',
    symptoms: 'Code E3 flashes on the handlebar display; motor drive stays disabled.',
    causes: 'Brake lever not returning fully (tightened cable or bent pivot) or wet brake sensor plug.',
    fixGuide: [
      '### Quick Fix',
      '1. Push the brake lever fully forward and power cycle the scooter.',
      '2. Check that the mechanical brake cable is not frayed or snagging inside the housing.',
      '3. Inspect the 2-pin/3-pin brake sensor plug inside the console.',
    ].join('\n'),
    estimatedRepair: '30 min · On-site',
    relatedBlogSlug: '',
    status: 'published',
    updatedAtLabel: '2026-03-10',
  },
];
