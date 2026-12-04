import { sanitizeHeroImageUrl } from './heroImage';

export type BlogCategory = 'repair-job' | 'error-codes' | 'manual' | 'guide';
export type BlogPostStatus = 'published' | 'draft';

export interface BlogPostRecord {
  id: string;
  slug: string;
  title: string;
  category: BlogCategory;
  summary: string;
  content: string;
  scooterModels: string[];
  errorCodes: string[];
  tags: string[];
  coverImageUrl: string;
  coverImageAlt: string;
  manualUrl: string;
  manualLabel: string;
  readTimeMinutes: number;
  status: BlogPostStatus;
  featured: boolean;
  authorName: string;
  publishedAt: string; // YYYY-MM-DD
  createdAtIso?: string;
  updatedAtIso?: string;
}

export type BlogCoverPresetId =
  | 'preset:electrical'
  | 'preset:battery'
  | 'preset:tire'
  | 'preset:brake'
  | 'preset:overhaul'
  | 'preset:mobility'
  | 'preset:van'
  | 'preset:studio';

export interface BlogCoverPresetMeta {
  id: BlogCoverPresetId;
  label: string;
  caption: string;
  defaultAlt: string;
}

export const BLOG_COVER_PRESETS: readonly BlogCoverPresetMeta[] = [
  {
    id: 'preset:electrical',
    label: 'Electrical Bench',
    caption: 'Controller & wiring diagnostics',
    defaultAlt: 'Electric scooter controller, multimeter leads, and wiring harness on a repair bench',
  },
  {
    id: 'preset:battery',
    label: 'Battery & BMS',
    caption: 'Pack voltage & charging diagnostics',
    defaultAlt: 'Electric scooter lithium battery pack undergoing voltage and BMS diagnostic testing',
  },
  {
    id: 'preset:tire',
    label: 'Tire & Tube',
    caption: 'Tubeless & split-rim wheel service',
    defaultAlt: 'Electric scooter wheel hub and tubeless tire mounting service on a dark workbench',
  },
  {
    id: 'preset:brake',
    label: 'Hub & Brake Rotor',
    caption: 'Disc caliper & slotted rotor detail',
    defaultAlt: 'Electric scooter hub motor wheel, slotted brake rotor, and caliper close-up',
  },
  {
    id: 'preset:overhaul',
    label: 'Full Overhaul',
    caption: 'Stem, bearings & chassis rebuild',
    defaultAlt: 'Electric scooter undergoing comprehensive tune-up and mechanical overhaul',
  },
  {
    id: 'preset:mobility',
    label: 'Mobility Scooter',
    caption: '4-wheel medical & mobility units',
    defaultAlt: 'Four-wheel mobility scooter prepared for electrical and drivetrain inspection',
  },
  {
    id: 'preset:van',
    label: 'Mobile Van',
    caption: 'On-site Seattle service rig',
    defaultAlt: 'Rain City Scooter mobile repair workshop van in Seattle',
  },
  {
    id: 'preset:studio',
    label: 'Seattle Studio',
    caption: 'Commuter electric scooter silhouette',
    defaultAlt: 'Matte black commuter electric scooter in a dark concrete Seattle studio',
  },
] as const;

const VALID_BLOG_COVER_PRESETS = new Set<string>(BLOG_COVER_PRESETS.map((p) => p.id));

export const BLOG_CATEGORY_META: Record<
  BlogCategory,
  { label: string; shortLabel: string; description: string }
> = {
  'repair-job': {
    label: 'Repair Jobs',
    shortLabel: 'Repair Jobs',
    description: 'Real mobile and bench repair write-ups from around Seattle.',
  },
  'error-codes': {
    label: 'Error Codes',
    shortLabel: 'Error Codes',
    description: 'Dash fault codes, beep sequences, root causes, and diagnostic steps.',
  },
  manual: {
    label: 'Manuals & Specs',
    shortLabel: 'Manuals',
    description: 'Service manuals, tire PSI charts, torque specs, and wiring references.',
  },
  guide: {
    label: 'Rider Guides',
    shortLabel: 'Guides',
    description: 'Wet-weather care, battery health, and commuter maintenance checklists.',
  },
};

export const ALL_BLOG_CATEGORIES: readonly BlogCategory[] = [
  'repair-job',
  'error-codes',
  'manual',
  'guide',
] as const;

// Limits synchronized verbatim with firebase-blueprint.json and firestore.rules
export const BLOG_FIELD_LIMITS = {
  idMin: 2,
  idMax: 80,
  slugMin: 2,
  slugMax: 80,
  titleMin: 3,
  titleMax: 140,
  summaryMin: 10,
  summaryMax: 360,
  contentMin: 10,
  contentMax: 15000,
  maxModels: 12,
  maxModelLen: 80,
  maxErrorCodes: 20,
  maxErrorCodeLen: 40,
  maxTags: 12,
  maxTagLen: 40,
  coverImageUrlMax: 500,
  coverImageAltMax: 200,
  manualUrlMax: 500,
  manualLabelMax: 100,
  authorNameMin: 2,
  authorNameMax: 80,
} as const;

export const BLOG_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const BLOG_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isBlogCategory(val: unknown): val is BlogCategory {
  return val === 'repair-job' || val === 'error-codes' || val === 'manual' || val === 'guide';
}

export function isBlogCoverPresetId(val: string): val is BlogCoverPresetId {
  return VALID_BLOG_COVER_PRESETS.has(val);
}

export function slugifyBlogTitle(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, BLOG_FIELD_LIMITS.slugMax)
    .replace(/-+$/g, '');
  return slug;
}

export function sanitizeBlogCoverImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > BLOG_FIELD_LIMITS.coverImageUrlMax) {
    return '';
  }
  if (isBlogCoverPresetId(trimmed)) {
    return trimmed;
  }
  return sanitizeHeroImageUrl(trimmed);
}

export function sanitizeExternalManualUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > BLOG_FIELD_LIMITS.manualUrlMax) {
    return '';
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.href.slice(0, BLOG_FIELD_LIMITS.manualUrlMax);
  } catch {
    return '';
  }
}

export function estimateBlogReadTime(content: string): number {
  const words = content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.round(words / 200);
  return Math.max(1, Math.min(60, minutes));
}

export function parseCommaList(raw: string, maxItems: number, maxItemLen: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[\n,]+/)) {
    const clean = part.trim().slice(0, maxItemLen);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= maxItems) break;
  }
  return result;
}

export function formatBlogDate(dateKey: string): string {
  if (!BLOG_DATE_REGEX.test(dateKey)) return dateKey;
  const [year, month, day] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface BlogDraftInput {
  id?: string;
  slug: string;
  title: string;
  category: BlogCategory;
  summary: string;
  content: string;
  scooterModels: string[];
  errorCodes: string[];
  tags: string[];
  coverImageUrl: string;
  coverImageAlt: string;
  manualUrl: string;
  manualLabel: string;
  status: BlogPostStatus;
  featured: boolean;
  authorName: string;
  publishedAt: string;
}

export interface BlogValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  normalized?: Omit<BlogPostRecord, 'createdAtIso' | 'updatedAtIso'>;
}

export function validateBlogPostDraft(input: BlogDraftInput): BlogValidationResult {
  const errors: Record<string, string> = {};

  const title = input.title.trim();
  if (title.length < BLOG_FIELD_LIMITS.titleMin) {
    errors.title = `Title must be at least ${BLOG_FIELD_LIMITS.titleMin} characters.`;
  } else if (title.length > BLOG_FIELD_LIMITS.titleMax) {
    errors.title = `Title must be ${BLOG_FIELD_LIMITS.titleMax} characters or fewer.`;
  }

  const rawSlug = input.slug.trim() ? slugifyBlogTitle(input.slug) : slugifyBlogTitle(title);
  if (rawSlug.length < BLOG_FIELD_LIMITS.slugMin || !BLOG_SLUG_REGEX.test(rawSlug)) {
    errors.slug = 'URL slug must contain at least 2 letters or numbers (e.g. ninebot-e14-fix).';
  }

  const summary = input.summary.trim();
  if (summary.length < BLOG_FIELD_LIMITS.summaryMin) {
    errors.summary = `Summary must be at least ${BLOG_FIELD_LIMITS.summaryMin} characters.`;
  } else if (summary.length > BLOG_FIELD_LIMITS.summaryMax) {
    errors.summary = `Summary must be ${BLOG_FIELD_LIMITS.summaryMax} characters or fewer.`;
  }

  const content = input.content.trim();
  if (content.length < BLOG_FIELD_LIMITS.contentMin) {
    errors.content = `Post body must be at least ${BLOG_FIELD_LIMITS.contentMin} characters.`;
  } else if (content.length > BLOG_FIELD_LIMITS.contentMax) {
    errors.content = `Post body must be ${BLOG_FIELD_LIMITS.contentMax.toLocaleString()} characters or fewer.`;
  }

  const rawManualUrl = input.manualUrl.trim();
  const manualUrl = rawManualUrl ? sanitizeExternalManualUrl(rawManualUrl) : '';
  if (rawManualUrl && !manualUrl) {
    errors.manualUrl = 'Manual or reference link must start with https:// or http://.';
  }

  const rawCoverUrl = input.coverImageUrl.trim();
  const coverImageUrl = rawCoverUrl ? sanitizeBlogCoverImageUrl(rawCoverUrl) : '';
  if (rawCoverUrl && !coverImageUrl) {
    errors.coverImageUrl =
      'Cover image must be a valid https:// URL, uploaded photo, or built-in preset.';
  }

  const publishedAt = input.publishedAt.trim();
  if (!BLOG_DATE_REGEX.test(publishedAt)) {
    errors.publishedAt = 'Publish date must use YYYY-MM-DD format.';
  }

  const authorName = (input.authorName.trim() || 'Rain City Scooter').slice(
    0,
    BLOG_FIELD_LIMITS.authorNameMax,
  );
  if (authorName.length < BLOG_FIELD_LIMITS.authorNameMin) {
    errors.authorName = 'Author name must be at least 2 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const cleanId = (input.id?.trim() || rawSlug)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, BLOG_FIELD_LIMITS.idMax);

  const normalized: Omit<BlogPostRecord, 'createdAtIso' | 'updatedAtIso'> = {
    id: cleanId.length >= 2 ? cleanId : rawSlug,
    slug: rawSlug,
    title: title.slice(0, BLOG_FIELD_LIMITS.titleMax),
    category: isBlogCategory(input.category) ? input.category : 'repair-job',
    summary: summary.slice(0, BLOG_FIELD_LIMITS.summaryMax),
    content: content.slice(0, BLOG_FIELD_LIMITS.contentMax),
    scooterModels: input.scooterModels
      .map((m) => m.trim().slice(0, BLOG_FIELD_LIMITS.maxModelLen))
      .filter(Boolean)
      .slice(0, BLOG_FIELD_LIMITS.maxModels),
    errorCodes: input.errorCodes
      .map((c) => c.trim().slice(0, BLOG_FIELD_LIMITS.maxErrorCodeLen))
      .filter(Boolean)
      .slice(0, BLOG_FIELD_LIMITS.maxErrorCodes),
    tags: input.tags
      .map((t) => t.trim().slice(0, BLOG_FIELD_LIMITS.maxTagLen))
      .filter(Boolean)
      .slice(0, BLOG_FIELD_LIMITS.maxTags),
    coverImageUrl,
    coverImageAlt: input.coverImageAlt.trim().slice(0, BLOG_FIELD_LIMITS.coverImageAltMax),
    manualUrl,
    manualLabel: input.manualLabel.trim().slice(0, BLOG_FIELD_LIMITS.manualLabelMax),
    readTimeMinutes: estimateBlogReadTime(content),
    status: input.status === 'draft' ? 'draft' : 'published',
    featured: Boolean(input.featured),
    authorName,
    publishedAt,
  };

  return { valid: true, errors: {}, normalized };
}

export function sortBlogPosts(posts: BlogPostRecord[]): BlogPostRecord[] {
  return [...posts].sort((a, b) => {
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    const dateCompare = b.publishedAt.localeCompare(a.publishedAt);
    if (dateCompare !== 0) return dateCompare;
    return a.title.localeCompare(b.title);
  });
}

export function filterBlogPosts(
  posts: BlogPostRecord[],
  options: {
    category?: BlogCategory | 'all';
    query?: string;
    status?: BlogPostStatus | 'all';
  },
): BlogPostRecord[] {
  const category = options.category ?? 'all';
  const status = options.status ?? 'all';
  const q = (options.query ?? '').trim().toLowerCase();

  return sortBlogPosts(
    posts.filter((post) => {
      if (status !== 'all' && post.status !== status) return false;
      if (category !== 'all' && post.category !== category) return false;
      if (!q) return true;

      const haystack = [
        post.title,
        post.summary,
        post.content,
        post.category,
        BLOG_CATEGORY_META[post.category].label,
        ...post.scooterModels,
        ...post.errorCodes,
        ...post.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    }),
  );
}

// Safe structured block parser for post content (zero HTML injection / zero dangerouslySetInnerHTML)
export type BlogContentBlock =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'callout'; text: string }
  | { type: 'codeblock'; lines: string[] };

export function parseBlogBlocks(markdown: string): BlogContentBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: BlogContentBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block ```
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      if (codeLines.length > 0) {
        blocks.push({ type: 'codeblock', lines: codeLines });
      }
      continue;
    }

    // Headings (## or ###)
    if (trimmed.startsWith('### ')) {
      blocks.push({ type: 'h3', text: trimmed.slice(4).trim() });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(3).trim() });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      blocks.push({ type: 'h2', text: trimmed.slice(2).trim() });
      i += 1;
      continue;
    }

    // Callout / blockquote (> ...)
    if (trimmed.startsWith('> ')) {
      const calloutLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        calloutLines.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'callout', text: calloutLines.join(' ') });
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Regular paragraph (merge consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

export type InlineTextToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'code'; value: string };

export function parseInlineTokens(text: string): InlineTextToken[] {
  const tokens: InlineTextToken[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }

  return tokens;
}

export const BLOG_TEMPLATES: Record<
  Exclude<BlogCategory, 'guide'>,
  { label: string; summary: string; content: string }
> = {
  'repair-job': {
    label: 'Repair Job Template',
    summary: 'Symptom, on-site diagnosis, parts replaced, and post-repair test notes.',
    content: `## Reported Symptom
Describe what the rider experienced (noise, power cutoff, flat tire, loose stem, or brake rub).

## On-Site Diagnosis
- Inspected wheel alignment, tire bead, and fastener torque
- Tested voltage under load and checked connector continuity
- Verified controller and hall sensor readings

## Work Completed
1. Removed worn hardware and cleaned mounting surfaces
2. Installed replacement components and applied medium threadlocker
3. Torqued axle nuts and performed a full hill-test and brake check

> Shop Note: Always re-check tire pressure (PSI) and folding latch tension after the first 50 miles.`,
  },
  'error-codes': {
    label: 'Error Code Template',
    summary: 'Quick-reference fault code meanings, beep patterns, and step-by-step troubleshooting.',
    content: `## Common Fault Codes
- \`E10\` — Dashboard-to-controller communication timeout (check stem harness plug)
- \`E14\` — Throttle hall sensor out of range (inspect magnet alignment and 5V feed)
- \`E15\` — Brake lever hall sensor stuck active (check lever return spring and sensor wire)
- \`E18\` — Motor hall sensor fault (test 5-pin hall connector at controller)

## First Steps Before Replacing Parts
1. Power off the scooter and unplug the main stem communication cable for 30 seconds
2. Inspect pins for Seattle rain corrosion or bent contacts
3. Check for pinched cables near the folding neck before ordering a new dashboard

> Safety Check: Disconnect the battery XT60/XT30 lead before probing controller MOSFETs or phase wires.`,
  },
  manual: {
    label: 'Manual & Specs Template',
    summary: 'Key torque values, tire pressures, fuse ratings, and official service manual link.',
    content: `## Quick Reference Specs
- **Front / Rear Tire Pressure**: 45–50 PSI (check weekly for Seattle hills)
- **Stem Folding Pinch Bolts**: 8–10 Nm with blue threadlocker
- **Motor Axle Nuts**: 25–30 Nm (verify torque washer orientation)
- **Brake Rotor Bolts**: 4–5 Nm in a star pattern

## Wiring & Connector Notes
\`\`\`
Red / Black (XT60)   -> Main Battery Pack (36V / 48V / 52V)
Yellow / Green / Blue -> 3-Phase Motor Leads
5-Pin White JST      -> Motor Hall Sensors (+5V, GND, Ha, Hb, Hc)
\`\`\`

> Always verify your exact scooter revision (Gen 1 vs Gen 2 controller) before flashing firmware or swapping parts.`,
  },
};

export const STARTER_BLOG_POSTS: BlogPostRecord[] = [
  {
    id: 'segway-ninebot-max-error-codes-e10-e14-e15-e18',
    slug: 'segway-ninebot-max-error-codes-e10-e14-e15-e18',
    title: 'Segway Ninebot Max G30 & G2 Error Codes (E10, E14, E15, E18, E21) — Diagnosis & Fixes',
    category: 'error-codes',
    summary:
      'Red wrench flashing on your Ninebot Max dashboard? Use this shop reference to decode the most common Ninebot error codes, moisture triggers, and what actually fixes them.',
    content: `## Most Common Ninebot Max Fault Codes
Seattle rain and pothole vibration trigger a handful of repeat fault codes on the Ninebot Max G30P, G30LP, and Max G2. Here is what each code means on our diagnostic bench:

- \`E10\` — **Dashboard / Controller Comm Error**: Loose or corroded 4-pin waterproof plug inside the stem neck, or a moisture-damaged BLE dashboard.
- \`E14\` — **Throttle Hall Sensor Fault**: The thumb throttle magnet or return spring is out of calibration, or water crept into the handlebar plug.
- \`E15\` — **Brake Lever Hall Sensor Fault**: The electronic brake lever sensor is reading permanently engaged (very common after a minor tip-over).
- \`E18\` — **Motor Hall Sensor Abnormal**: Either a melted phase connector shorting nearby wires or a damaged 5-pin motor hall plug on the controller.
- \`E21\` — **Battery BMS Communication Fault**: Broken data wire between the BMS and controller, or a BMS locked out after water ingress.

## Quick Checks You Can Try First
1. **Inspect the throttle and brake return**: Flick both levers firmly and make sure neither sticks even 1 mm off resting position before powering on.
2. **Check the stem neck connector**: Remove the 6 handlebar screws, unplug the 4-pin harness, check for green oxidation, dry thoroughly, and reseat firmly.
3. **Never force-ride on E18**: Continuing to power-cycle a scooter with melted phase connectors can take out the controller MOSFETs too.

## Bench Upgrade We Recommend on G30 Units
\`\`\`
Factory bullet connectors  -> Known to overheat on steep Seattle hills
Shop fix                   -> Upgrade to genuine MR60 / MT60 high-current phase plugs
\`\`\`

> Need hands-on electrical diagnostics? We test hall sensors, phase continuity, and BMS communication right at your doorstep with our $45 electrical diagnosis.`,
    scooterModels: ['Segway Ninebot Max G30P', 'Ninebot Max G30LP', 'Ninebot Max G2'],
    errorCodes: ['E10', 'E14', 'E15', 'E18', 'E21'],
    tags: ['Segway', 'Ninebot', 'Electrical', 'Hall Sensor', 'Error Codes'],
    coverImageUrl: 'preset:electrical',
    coverImageAlt: 'Electric scooter controller and diagnostic wiring harness on a repair bench',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 3,
    status: 'published',
    featured: true,
    authorName: 'Rain City Scooter',
    publishedAt: '2026-12-02',
  },
  {
    id: 'apollo-city-rear-tubeless-tire-brake-job-log',
    slug: 'apollo-city-rear-tubeless-tire-brake-job-log',
    title: 'Job Log: Apollo City Rear Tubeless Tire Swap & Brake Calibration in Capitol Hill',
    category: 'repair-job',
    summary:
      'A commuter picked up a construction nail on Broadway. Here is how we swapped the self-healing rear tubeless tire, cleaned the drum/disc hardware, and checked axle torque on-site.',
    content: `## Reported Symptom
The rider lost rear air pressure overnight after riding through construction debris near Capitol Hill. Re-inflating showed air bubbling straight through the center tread, and the rear brake had begun dragging slightly.

## On-Site Inspection & Tear-Down
- Disconnected the rear motor quick-disconnect cleanly so the wheel could come off the swingarm without stressing the axle cable
- Checked the rim flange for bends — rim was true, meaning a fresh tubeless tire would seal cleanly without needing a tube conversion
- Cleaned dried old sealant from the bead seat with isopropyl alcohol before mounting the new 10x2.75 tubeless tire

## Reassembly & Road Test
1. Seated both tire beads evenly using our portable high-volume inflator and verified zero valve-stem leaks in soapy water
2. Set cold pressure to **48 PSI** (the sweet spot for wet Seattle pavement and pinch protection)
3. Re-centered the brake hardware, applied blue threadlocker to axle and caliper bolts, and ran a full downhill braking check

> Turnaround Time: Completed on-site in 55 minutes with zero travel fee — the rider rode straight to work the next morning.`,
    scooterModels: ['Apollo City', 'Apollo City Pro', 'Apollo Phantom'],
    errorCodes: [],
    tags: ['Job Log', 'Tubeless Tire', 'Capitol Hill', 'Brakes'],
    coverImageUrl: 'preset:tire',
    coverImageAlt: 'Electric scooter tubeless tire and hub motor wheel service on a workbench',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 2,
    status: 'published',
    featured: false,
    authorName: 'Rain City Scooter',
    publishedAt: '2026-11-28',
  },
  {
    id: 'commuter-scooter-torque-psi-service-reference',
    slug: 'commuter-scooter-torque-psi-service-reference',
    title: 'Commuter Scooter Reference Manual: Tire PSI, Bolt Torque & Maintenance Intervals',
    category: 'manual',
    summary:
      'Shop reference sheet covering recommended tire pressures, stem and axle bolt torque specs, and 300-mile maintenance checkpoints for popular Seattle commuter scooters.',
    content: `## Recommended Tire Pressure (Cold PSI)
Under-inflated tires are the #1 cause of pinch flats and premature sidewall cracking on Seattle streets. Check pressure every 1–2 weeks:

- **8.5" Pneumatic Tube Tires (Xiaomi M365 / Hiboy / Gotrax)**: 45–50 PSI
- **10" Tubeless Commuter Tires (Ninebot Max G30 / G2 / NIU KQi3)**: 45–50 PSI
- **10"–11" High-Power Dual-Motor Scooters (Apollo / Kaabo / VSETT)**: 45–55 PSI (match sidewall rating)

## Critical Fastener Torque Specs
\`\`\`
Handlebar / Stem Clamp Bolts   -> 6 - 8 Nm (tighten evenly in X pattern)
Brake Caliper Mounting Bolts   -> 6 - 8 Nm
6-Bolt Disc Rotor Screws       -> 4 - 5 Nm (blue threadlocker)
Motor Axle Nuts (M12 / M14)    -> 28 - 35 Nm (confirm anti-rotation washers)
\`\`\`

## Every 300 Miles (or After Heavy Rain)
1. Inspect folding latch pin play and stem headset bearings for knocking under front braking
2. Measure brake pad thickness — replace pads before they wear down to 1 mm of friction material
3. Wipe down charging port rubber gasket and confirm the deck seal screws are snug

> Always consult your model's factory owner manual for warranty-specific fastener torque limits before servicing suspension or lithium battery enclosures.`,
    scooterModels: ['Segway Ninebot Max', 'Xiaomi M365', 'NIU KQi3', 'Hiboy S2', 'VSETT 10+'],
    errorCodes: [],
    tags: ['Manual', 'Torque Specs', 'Tire PSI', 'Maintenance'],
    coverImageUrl: 'preset:brake',
    coverImageAlt: 'Close-up of electric scooter hub motor wheel, slotted disc rotor, and brake caliper',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 3,
    status: 'published',
    featured: false,
    authorName: 'Rain City Scooter',
    publishedAt: '2026-11-20',
  },
  {
    id: 'seattle-rain-waterproofing-battery-care-guide',
    slug: 'seattle-rain-waterproofing-battery-care-guide',
    title: 'Riding Through Seattle Rain: Protecting Your Battery, Bearings & Display',
    category: 'guide',
    summary:
      'Practical habits from hundreds of wet-weather repairs in Seattle — how to keep water out of your deck, prevent rusty hub bearings, and charge your lithium pack safely.',
    content: `## Why "Water-Resistant" Still Fails in Pacific Northwest Rain
Even scooters rated IPX5 or IP54 pull moisture past aging silicone seals when ridden through deep puddles or parked outside overnight. Most water-damage failures we diagnose aren't dramatic splashes — they are slow capillary leaks around cable grommets and dashboard bezels.

## Four Habits That Save Hundreds in Repairs
- **Let the scooter warm up before charging**: Never plug in a cold, soaked battery right after a 40°F ride. Dry the port, let the pack sit indoors for 30 minutes, then charge.
- **Avoid standing puddles deeper than the rim**: Hub motor bearings sit right at axle height; submerged bearings wash out grease and start grinding within days.
- **Keep the scooter upright while drying**: Tipping a wet scooter upside down to inspect a tire lets trapped deck water run straight onto the controller PCB.
- **Check your charging port cover**: A torn $4 rubber flap is one of the most common causes of corroded charge ports and blown BMS fuses.

## Warning Signs of Early Moisture Intrusion
1. Condensation or fog inside the LCD speedometer glass
2. Random power button presses, ghost beeps, or intermittent headlight flicker
3. A grinding rumble when spinning either wheel by hand

> If your scooter got caught in a downpour and starts acting erratic, power it off and do NOT plug in the charger — book an electrical inspection before corrosion spreads.`,
    scooterModels: ['All Commuter Electric Scooters', 'Dual-Motor Scooters', 'Mobility Scooters'],
    errorCodes: ['E10', 'E21'],
    tags: ['Seattle Rain', 'Waterproofing', 'Battery Care', 'Bearings'],
    coverImageUrl: 'preset:battery',
    coverImageAlt: 'Electric scooter lithium battery pack undergoing safety and voltage inspection',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 3,
    status: 'published',
    featured: false,
    authorName: 'Rain City Scooter',
    publishedAt: '2026-11-12',
  },
];
