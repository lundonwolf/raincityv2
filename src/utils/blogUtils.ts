import { sanitizeHeroImageUrl } from './heroImage.ts';
import { parseSafePdfEmbed, sanitizeBlogPdfUrl } from './serverPdfCatalog.ts';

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
  return sanitizeBlogPdfUrl(raw);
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
    errors.manualUrl =
      'Manual or PDF link must be a valid https:// URL or server PDF path (/assets/..., /pdfs/..., /uploads/...).';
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

export function sanitizeBlogLinkHref(raw: unknown): { href: string; external: boolean } | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;

  // Relative in-app route (e.g. /book, /pricing, /blog/foo)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('..')) {
    return { href: trimmed, external: false };
  }

  // Same-page heading anchor
  if (/^#[a-z0-9-]+$/i.test(trimmed)) {
    return { href: trimmed, external: false };
  }

  // mailto: or tel:
  if (/^(mailto:[^\s@]+@[^\s@]+\.[^\s@]+|tel:[+0-9().\-\s]{5,25})$/i.test(trimmed)) {
    return { href: trimmed, external: false };
  }

  const externalUrl = sanitizeExternalManualUrl(trimmed);
  if (externalUrl) {
    return { href: externalUrl, external: true };
  }
  return null;
}

export function parseSafeVideoEmbedUrl(
  rawUrl: string,
): { embedUrl: string; provider: 'youtube' | 'vimeo' } | null {
  const safe = sanitizeExternalManualUrl(rawUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      let videoId = parsed.searchParams.get('v') || '';
      if (!videoId && parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (!videoId && parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
      if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return {
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          provider: 'youtube',
        };
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\/+/, '').split('/')[0] || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
        return {
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          provider: 'youtube',
        };
      }
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/\/(?:video\/)?(\d{6,12})(?:$|\/)/);
      if (match?.[1]) {
        return {
          embedUrl: `https://player.vimeo.com/video/${match[1]}`,
          provider: 'vimeo',
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export type BlogCalloutVariant = 'quote' | 'note' | 'tip' | 'warning' | 'danger';
export type TableColumnAlignment = 'left' | 'center' | 'right';

export interface BlogImageItem {
  src: string;
  alt: string;
  caption: string;
}

export interface BlogChecklistItem {
  checked: boolean;
  text: string;
}

export interface BlogSpecItem {
  label: string;
  value: string;
}

// Safe structured block parser for post content (zero HTML injection / zero dangerouslySetInnerHTML)
export type BlogContentBlock =
  | { type: 'h2'; id: string; text: string }
  | { type: 'h3'; id: string; text: string }
  | { type: 'h4'; id: string; text: string }
  | { type: 'toc' }
  | { type: 'hr' }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'checklist'; items: BlogChecklistItem[] }
  | {
      type: 'callout';
      variant: BlogCalloutVariant;
      title?: string;
      text: string;
      blocks: BlogContentBlock[];
    }
  | { type: 'codeblock'; language?: string; lines: string[] }
  | {
      type: 'table';
      headers: string[];
      alignments: TableColumnAlignment[];
      rows: string[][];
    }
  | {
      type: 'details';
      summary: string;
      defaultOpen: boolean;
      blocks: BlogContentBlock[];
    }
  | { type: 'image'; src: string; alt: string; caption: string }
  | { type: 'gallery'; columns: 2 | 3; items: BlogImageItem[] }
  | { type: 'columns'; left: BlogContentBlock[]; right: BlogContentBlock[] }
  | { type: 'specs'; items: BlogSpecItem[] }
  | { type: 'video'; embedUrl: string; provider: 'youtube' | 'vimeo'; caption: string }
  | {
      type: 'pdf';
      url: string;
      embedUrl: string;
      downloadUrl: string;
      title: string;
      height: number;
      provider: 'direct' | 'google-drive';
      sourceLabel: string;
    }
  | { type: 'button'; label: string; href: string; external: boolean };

const SINGLE_IMAGE_LINE_REGEX = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;
const TABLE_DIVIDER_CELL_REGEX = /^:?-{3,}:?$/;
const CONTAINER_OPEN_REGEX =
  /^:::(details(?:\[open\])?|gallery(?:\[[23]\])?|columns|specs|note|tip|warning|danger)(?:\s+(.*))?$/i;

function parseImageLine(trimmed: string): BlogImageItem | null {
  const match = trimmed.match(SINGLE_IMAGE_LINE_REGEX);
  if (!match) return null;
  const alt = match[1].trim();
  const safeSrc = sanitizeBlogCoverImageUrl(match[2].trim());
  if (!safeSrc) return null;
  const caption = (match[3] || '').trim();
  return { src: safeSrc, alt: alt || caption || 'Workshop photo', caption };
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim());
}

function parseTableAlignments(dividerLine: string): TableColumnAlignment[] | null {
  if (!dividerLine.includes('|') && !dividerLine.includes('-')) return null;
  const cells = splitTableRow(dividerLine);
  if (cells.length < 2) return null;
  const alignments: TableColumnAlignment[] = [];
  for (const cell of cells) {
    if (!TABLE_DIVIDER_CELL_REGEX.test(cell)) return null;
    if (cell.startsWith(':') && cell.endsWith(':')) {
      alignments.push('center');
    } else if (cell.endsWith(':')) {
      alignments.push('right');
    } else {
      alignments.push('left');
    }
  }
  return alignments;
}

function collectContainerBody(
  lines: string[],
  startIndex: number,
): { bodyLines: string[]; nextIndex: number } {
  const bodyLines: string[] = [];
  let depth = 1;
  let i = startIndex;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (CONTAINER_OPEN_REGEX.test(trimmed)) {
      depth += 1;
      bodyLines.push(lines[i]);
      i += 1;
      continue;
    }
    if (trimmed === ':::') {
      depth -= 1;
      if (depth === 0) {
        return { bodyLines, nextIndex: i + 1 };
      }
      bodyLines.push(lines[i]);
      i += 1;
      continue;
    }
    bodyLines.push(lines[i]);
    i += 1;
  }

  return { bodyLines, nextIndex: i };
}

function isBlockBoundaryLine(lines: string[], idx: number): boolean {
  const trimmed = lines[idx]?.trim() ?? '';
  if (!trimmed) return true;
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('> ') ||
    trimmed === '>' ||
    trimmed.startsWith('```') ||
    trimmed.startsWith(':::') ||
    /^\[toc\]$/i.test(trimmed) ||
    /^(-{3,}|\*{3,}|_{3,})$/.test(trimmed) ||
    /^[-*]\s+\[[ xX]\]\s+/.test(trimmed) ||
    /^[-*]\s+/.test(trimmed) ||
    /^\d+\.\s+/.test(trimmed) ||
    SINGLE_IMAGE_LINE_REGEX.test(trimmed)
  ) {
    return true;
  }
  // Check if a Markdown pipe table starts at this line
  if (
    trimmed.includes('|') &&
    idx + 1 < lines.length &&
    parseTableAlignments(lines[idx + 1].trim()) !== null
  ) {
    return true;
  }
  return false;
}

function makeHeadingId(text: string, usedIds: Map<string, number>): string {
  const plain = text.replace(/[*_`~+=\[\]()^]/g, '');
  const base = slugifyBlogTitle(plain) || 'section';
  const count = usedIds.get(base) ?? 0;
  usedIds.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

export function parseBlogBlocks(
  markdown: string,
  depth = 0,
  usedHeadingIds: Map<string, number> = new Map(),
): BlogContentBlock[] {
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

    // Table of Contents token ([toc])
    if (/^\[toc\]$/i.test(trimmed)) {
      blocks.push({ type: 'toc' });
      i += 1;
      continue;
    }

    // Horizontal divider (---, ***, ___)
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Single-line :::video URL | Caption :::
    const inlineVideoMatch = trimmed.match(/^:::video\s+(.+?)\s*:::\s*$/i);
    if (inlineVideoMatch) {
      const [rawUrl, ...captionParts] = inlineVideoMatch[1].split('|');
      const parsedVideo = parseSafeVideoEmbedUrl(rawUrl.trim());
      if (parsedVideo) {
        blocks.push({
          type: 'video',
          embedUrl: parsedVideo.embedUrl,
          provider: parsedVideo.provider,
          caption: captionParts.join('|').trim(),
        });
      }
      i += 1;
      continue;
    }

    // Single-line :::pdf URL | Optional Title | Optional Height :::
    const inlinePdfMatch = trimmed.match(/^:::pdf\s+(.+?)\s*:::\s*$/i);
    if (inlinePdfMatch) {
      const parts = inlinePdfMatch[1].split('|').map((part) => part.trim());
      const rawUrl = parts[0] || '';
      let rawTitle = '';
      let rawHeight: string | undefined;

      if (parts.length >= 3 && /^\d{3,4}(?:px)?$/i.test(parts[parts.length - 1])) {
        rawHeight = parts[parts.length - 1];
        rawTitle = parts.slice(1, -1).join(' | ').trim();
      } else if (parts.length === 2 && /^\d{3,4}(?:px)?$/i.test(parts[1])) {
        rawHeight = parts[1];
      } else if (parts.length >= 2) {
        rawTitle = parts.slice(1).join(' | ').trim();
      }

      const parsedPdf = parseSafePdfEmbed(rawUrl, rawTitle, rawHeight);
      if (parsedPdf) {
        blocks.push({
          type: 'pdf',
          ...parsedPdf,
        });
      }
      i += 1;
      continue;
    }

    // Single-line :::button [Label](url) :::
    const inlineButtonMatch = trimmed.match(/^:::button\s+\[([^\]]+)\]\(([^)\s]+)\)\s*:::\s*$/i);
    if (inlineButtonMatch) {
      const safeLink = sanitizeBlogLinkHref(inlineButtonMatch[2]);
      if (safeLink) {
        blocks.push({
          type: 'button',
          label: inlineButtonMatch[1].trim(),
          href: safeLink.href,
          external: safeLink.external,
        });
      }
      i += 1;
      continue;
    }

    // Multi-line container blocks (:::details, :::gallery, :::columns, :::specs, :::note/tip/warning/danger)
    const containerMatch = trimmed.match(CONTAINER_OPEN_REGEX);
    if (containerMatch && depth < 3) {
      const directiveRaw = containerMatch[1].toLowerCase();
      const headerArg = (containerMatch[2] || '').trim();
      const { bodyLines, nextIndex } = collectContainerBody(lines, i + 1);
      i = nextIndex;

      if (directiveRaw.startsWith('details')) {
        const defaultOpen = directiveRaw === 'details[open]';
        const nestedBlocks = parseBlogBlocks(bodyLines.join('\n'), depth + 1, usedHeadingIds);
        blocks.push({
          type: 'details',
          summary: headerArg || 'Expand section',
          defaultOpen,
          blocks: nestedBlocks,
        });
        continue;
      }

      if (directiveRaw.startsWith('gallery')) {
        const columns: 2 | 3 = directiveRaw === 'gallery[2]' ? 2 : 3;
        const items: BlogImageItem[] = [];
        for (const line of bodyLines) {
          const parsedImg = parseImageLine(line.trim());
          if (parsedImg) items.push(parsedImg);
        }
        if (items.length > 0) {
          blocks.push({ type: 'gallery', columns, items });
        }
        continue;
      }

      if (directiveRaw === 'columns') {
        const splitIdx = bodyLines.findIndex((line) => line.trim() === '|||');
        const leftRaw = splitIdx >= 0 ? bodyLines.slice(0, splitIdx).join('\n') : bodyLines.join('\n');
        const rightRaw = splitIdx >= 0 ? bodyLines.slice(splitIdx + 1).join('\n') : '';
        const left = parseBlogBlocks(leftRaw, depth + 1, usedHeadingIds);
        const right = parseBlogBlocks(rightRaw, depth + 1, usedHeadingIds);
        if (left.length > 0 || right.length > 0) {
          blocks.push({ type: 'columns', left, right });
        }
        continue;
      }

      if (directiveRaw === 'specs') {
        const items: BlogSpecItem[] = [];
        for (const line of bodyLines) {
          const clean = line.trim();
          if (!clean) continue;
          const sepIdx = clean.indexOf('::');
          if (sepIdx > 0) {
            const label = clean.slice(0, sepIdx).trim();
            const value = clean.slice(sepIdx + 2).trim();
            if (label && value) {
              items.push({ label, value });
            }
          }
        }
        if (items.length > 0) {
          blocks.push({ type: 'specs', items });
        }
        continue;
      }

      if (
        directiveRaw === 'note' ||
        directiveRaw === 'tip' ||
        directiveRaw === 'warning' ||
        directiveRaw === 'danger'
      ) {
        const nestedBlocks = parseBlogBlocks(bodyLines.join('\n'), depth + 1, usedHeadingIds);
        blocks.push({
          type: 'callout',
          variant: directiveRaw,
          title: headerArg || undefined,
          text: bodyLines.join(' ').trim(),
          blocks: nestedBlocks,
        });
        continue;
      }
    }

    // Fenced code block ```language
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || undefined;
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // skip closing fence
      if (codeLines.length > 0) {
        blocks.push({ type: 'codeblock', language, lines: codeLines });
      }
      continue;
    }

    // Standalone image with optional caption (![Alt](url "Caption"))
    const singleImage = parseImageLine(trimmed);
    if (singleImage) {
      blocks.push({
        type: 'image',
        src: singleImage.src,
        alt: singleImage.alt,
        caption: singleImage.caption,
      });
      i += 1;
      continue;
    }

    // Markdown pipe table (Header row + Alignment divider + 1+ body rows)
    if (trimmed.includes('|') && i + 1 < lines.length) {
      const alignments = parseTableAlignments(lines[i + 1].trim());
      if (alignments) {
        const headers = splitTableRow(trimmed);
        const colCount = Math.max(headers.length, alignments.length);
        const normalizedHeaders = Array.from({ length: colCount }, (_, idx) => headers[idx] ?? '');
        const normalizedAlignments: TableColumnAlignment[] = Array.from(
          { length: colCount },
          (_, idx) => alignments[idx] ?? 'left',
        );
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length) {
          const rowTrimmed = lines[i].trim();
          if (!rowTrimmed || !rowTrimmed.includes('|') || rowTrimmed.startsWith(':::')) break;
          const cells = splitTableRow(rowTrimmed);
          rows.push(Array.from({ length: colCount }, (_, idx) => cells[idx] ?? ''));
          i += 1;
        }
        blocks.push({
          type: 'table',
          headers: normalizedHeaders,
          alignments: normalizedAlignments,
          rows,
        });
        continue;
      }
    }

    // Headings (####, ###, ##, #)
    if (trimmed.startsWith('#### ')) {
      const text = trimmed.slice(5).trim();
      blocks.push({ type: 'h4', id: makeHeadingId(text, usedHeadingIds), text });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      const text = trimmed.slice(4).trim();
      blocks.push({ type: 'h3', id: makeHeadingId(text, usedHeadingIds), text });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      const text = trimmed.slice(3).trim();
      blocks.push({ type: 'h2', id: makeHeadingId(text, usedHeadingIds), text });
      i += 1;
      continue;
    }
    if (trimmed.startsWith('# ')) {
      const text = trimmed.slice(2).trim();
      blocks.push({ type: 'h2', id: makeHeadingId(text, usedHeadingIds), text });
      i += 1;
      continue;
    }

    // Callout / blockquote (> ...)
    if (trimmed.startsWith('> ') || trimmed === '>') {
      const calloutLines: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith('> ') || lines[i].trim() === '>')) {
        calloutLines.push(lines[i].trim().replace(/^>\s?/, '').trim());
        i += 1;
      }
      const joined = calloutLines.filter(Boolean).join(' ');
      blocks.push({
        type: 'callout',
        variant: 'quote',
        text: joined,
        blocks: joined ? [{ type: 'paragraph', text: joined }] : [],
      });
      continue;
    }

    // Interactive checklist (- [ ] or - [x])
    if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
      const items: BlogChecklistItem[] = [];
      while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
        const match = lines[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
        if (match) {
          items.push({
            checked: match[1].toLowerCase() === 'x',
            text: match[2].trim(),
          });
        }
        i += 1;
      }
      blocks.push({ type: 'checklist', items });
      continue;
    }

    // Unordered list (- or *)
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (
        i < lines.length &&
        /^[-*]\s+/.test(lines[i].trim()) &&
        !/^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())
      ) {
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
    while (i < lines.length && !isBlockBoundaryLine(lines, i)) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    } else {
      // Unclosed or stray delimiter line fallback so parser always advances
      blocks.push({ type: 'paragraph', text: trimmed });
      i += 1;
    }
  }

  return blocks;
}

export type InlineTextToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string; children: InlineTextToken[] }
  | { type: 'italic'; value: string; children: InlineTextToken[] }
  | { type: 'underline'; value: string; children: InlineTextToken[] }
  | { type: 'strike'; value: string; children: InlineTextToken[] }
  | { type: 'highlight'; value: string; children: InlineTextToken[] }
  | { type: 'code'; value: string }
  | { type: 'kbd'; value: string }
  | { type: 'sup'; value: string }
  | { type: 'sub'; value: string }
  | { type: 'link'; label: string; href: string; external: boolean; children: InlineTextToken[] };

// Priority order ensures longer delimiters (**, ++, ~~, ==, [[) match before single-char (*, ~, ^)
const INLINE_TOKEN_REGEX =
  /(`[^`\n]+`|\[\[[^\]\n]+\]\]|\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+?)\*\*|\+\+([^+\n]+?)\+\+|~~([^~\n]+?)~~|==([^=\n]+?)==|\*(?!\s)([^*\n]+?)(?<!\s)\*|\^([^\s^\n]+)\^|~([^\s~\n]+)~)/g;

export function parseInlineTokens(text: string, depth = 0): InlineTextToken[] {
  if (!text) return [];
  if (depth >= 4) {
    return [{ type: 'text', value: text }];
  }

  const tokens: InlineTextToken[] = [];
  const regex = new RegExp(INLINE_TOKEN_REGEX.source, 'g');
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }

    const raw = match[0];

    if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('[[') && raw.endsWith(']]')) {
      tokens.push({ type: 'kbd', value: raw.slice(2, -2).trim() });
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const safeLink = sanitizeBlogLinkHref(match[3]);
      if (safeLink) {
        tokens.push({
          type: 'link',
          label,
          href: safeLink.href,
          external: safeLink.external,
          children: parseInlineTokens(label, depth + 1),
        });
      } else {
        tokens.push({ type: 'text', value: label });
      }
    } else if (match[4] !== undefined) {
      tokens.push({
        type: 'bold',
        value: match[4],
        children: parseInlineTokens(match[4], depth + 1),
      });
    } else if (match[5] !== undefined) {
      tokens.push({
        type: 'underline',
        value: match[5],
        children: parseInlineTokens(match[5], depth + 1),
      });
    } else if (match[6] !== undefined) {
      tokens.push({
        type: 'strike',
        value: match[6],
        children: parseInlineTokens(match[6], depth + 1),
      });
    } else if (match[7] !== undefined) {
      tokens.push({
        type: 'highlight',
        value: match[7],
        children: parseInlineTokens(match[7], depth + 1),
      });
    } else if (match[8] !== undefined) {
      tokens.push({
        type: 'italic',
        value: match[8],
        children: parseInlineTokens(match[8], depth + 1),
      });
    } else if (match[9] !== undefined) {
      tokens.push({ type: 'sup', value: match[9] });
    } else if (match[10] !== undefined) {
      tokens.push({ type: 'sub', value: match[10] });
    } else {
      tokens.push({ type: 'text', value: raw });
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
    summary: 'Symptom, on-site diagnosis, specs strip, photo gallery, and post-repair checklist.',
    content: `:::specs
Scooter Model :: Segway Ninebot Max G30P
Service Location :: Seattle (Mobile Van)
Turnaround :: 45 min on-site
Warranty :: 90-Day Workmanship
:::

## Reported Symptom
Describe what the rider experienced (*noise, power cutoff, flat tire, loose stem, or brake rub*).

## Before & After Summary
:::columns
### Before Service
- Worn hardware or loose electrical connector
- Failing load test on hills
|||
### After Service
- Installed genuine replacement parts with **blue threadlocker**
- Passed full brake & hill-climb verification
:::

## Job Photo Gallery
:::gallery[2]
![Diagnostic bench check](preset:electrical "Initial electrical & connector check")
![Finished wheel and brake alignment](preset:brake "Torqued and road-tested")
:::

## Post-Repair Verification Checklist
- [x] Inspected wheel alignment, tire bead, and fastener torque
- [x] Tested voltage under load and verified connector continuity
- [x] Completed full hill-test and brake modulation check

:::tip Shop Follow-Up
Re-check cold tire pressure (**45–50 PSI**) and folding latch tension after the first 50 miles.
:::`,
  },
  'error-codes': {
    label: 'Error Code Template',
    summary: 'Lookup table of fault codes, button combos, collapsible fix guides, and safety warnings.',
    content: `[toc]

## Fault Code Lookup Table
| Code | System | Root Cause | Typical Fix |
| :--- | :--- | :--- | :--- |
| \`E10\` | Dashboard Comm | Loose 4-pin stem harness plug | Dry & reseat pins |
| \`E14\` | Throttle | Hall sensor / magnet drift | Realign or swap throttle |
| \`E15\` | Brake Lever | Electronic brake hall stuck active | Inspect return spring |
| \`E18\` | Motor Hall | Melted phase plugs or 5-pin JST | Upgrade plugs & re-test |

## Collapsible Bench Diagnostics
:::details Step-by-step E14 throttle hall sensor test
1. Power off and hold [[Power + Throttle + Brake]] for 3 seconds to confirm dash reset.
2. Probe the 3-pin throttle lead: **+5V** supply, ` + '`GND`' + `, and **0.8V–4.2V** linear signal sweep.
3. Replace the thumb throttle if voltage stays stuck at \`0V\` or \`5V\`.
:::

:::danger High-Voltage Safety
Always disconnect the main battery **XT60 / XT30** lead before probing controller MOSFETs or phase wires.
:::`,
  },
  manual: {
    label: 'Manual & Specs Template',
    summary: 'Structured torque table, tire PSI matrix, wiring pinout block, and maintenance checklist.',
    content: `[toc]

## Fastener Torque & Tire PSI Table
| Component | Recommended Spec | Threadlocker | Interval |
| :--- | ---: | :---: | :--- |
| Front & Rear Tire PSI | 45–50 PSI | — | Every 2 weeks |
| Stem Folding Pinch Bolts | 8–10 Nm | Blue 242 | Every 300 mi |
| Brake Rotor Screws | 4–5 Nm | Blue 242 | On pad swap |
| Motor Axle Nuts | 28–35 Nm | None | Every tire change |

## Wiring & Connector Pinout
\`\`\`wiring
Red / Black (XT60)    -> Main Battery Pack (36V / 48V / 52V)
Yellow / Green / Blue -> 3-Phase Motor Leads
5-Pin White JST       -> Motor Hall Sensors (+5V, GND, Ha, Hb, Hc)
\`\`\`

## 300-Mile Service Checklist
- [ ] Check cold tire pressure with a digital gauge
- [ ] Inspect folding stem latch pin for play
- [ ] Measure brake pad thickness (> 1.5 mm remaining)

:::note Revision Check
Always verify your scooter's controller revision (**Gen 1** vs **Gen 2**) before flashing firmware or ordering parts.
:::`,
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
    content: `[toc]

## Ninebot Max Error Code Lookup Table
Seattle rain and pothole vibration trigger a handful of repeat fault codes on the **Ninebot Max G30P**, **G30LP**, and **Max G2**. Use the table below to match your flashing dashboard number to its root cause:

| Code | Subsystem | Common Cause | Shop Fix |
| :--- | :--- | :--- | :--- |
| \`E10\` | Dashboard / Controller | Corroded 4-pin stem harness or wet BLE board | Dry, clean & reseat plug |
| \`E14\` | Throttle Sensor | Sticking magnet or wet handlebar plug | Recalibrate or swap throttle |
| \`E15\` | Brake Lever Sensor | Electronic brake hall reading permanently on | Adjust lever spring / sensor |
| \`E18\` | Motor Hall Sensor | ==Melted phase bullet plugs== or loose 5-pin JST | Upgrade to MR60 connectors |
| \`E21\` | Battery BMS Comm | Broken BMS data wire or water-locked pack | Inspect deck harness & BMS |

## Quick Rider Checks Before Booking
Try a soft controller reset by holding [[Throttle]] + [[Brake]] + [[Power]] for 3 seconds until the dash beeps twice, then run through these checks:

- [ ] Flick both the thumb throttle and brake lever firmly — neither should stick even *1 mm* off rest
- [ ] Inspect the charging port flap and lower stem rubber grommet for standing rainwater
- [ ] Spin the rear wheel by hand with power **off** — heavy magnetic resistance points straight to a shorted phase wire

## Detailed Troubleshooting Guides (Click to Expand)
:::details[open] Fixing E14 (Throttle) & E15 (Brake Lever)
Both \`E14\` and \`E15\` are triggered when the controller sees a resting hall voltage outside the expected \`0.7V–1.0V\` window at startup.

1. Remove the 6 M3 handlebar bolts and gently lift the stem head.
2. Unplug the 3-pin yellow/black throttle or brake connector and inspect for green oxidation.
3. ++Dry both halves thoroughly++ with contact cleaner and re-test before ordering a replacement lever.
:::

:::details Diagnosing E18 (Melted Phase Connectors on G30)
Early Ninebot Max G30 scooters shipped with push-on **bullet phase connectors** that oxidize and overheat on steep Seattle hills (Capitol Hill, Queen Anne, First Hill).

\`\`\`pinout
Yellow / Brown / Blue  -> 3-Phase Motor Leads (upgrade to MR60)
5-Pin White JST        -> Motor Hall Array (+5V, GND, Ha, Hb, Hc)
\`\`\`

~~Do not keep power-cycling the scooter~~ once \`E18\` appears — running shorted phase wires can blow the controller's internal MOSFETs in seconds.
:::

:::details Decoding E21 (Battery BMS Communication Loss)
\`E21\` means the ESC cannot read serial packets from the internal 36V battery pack. Check the slim 3-wire BMS data plug inside the deck for vibration fatigue or white moisture residue near the XT60 harness.
:::

## Factory Plugs vs. Rain City MR60 Upgrade
:::columns
### Factory Bullet Connectors
- High contact resistance once oxidized by rain
- Prone to melting insulation under 20A+ hill climbs
- Causes repeat \`E18\` errors and blown controllers
|||
### Genuine MR60 / MT60 Upgrade
- Soldered gold-plated 3-pin high-current plug
- Heat-shrunk strain relief resists wet-weather vibration
- Standard shop upgrade on every G30 electrical overhaul
:::

:::danger Battery & Controller Safety Warning
Never pry open a lithium deck enclosure with metal tools or probe controller MOSFETs while the main **XT60** battery lead is still connected.
:::

:::button [Book $45 On-Site Electrical Diagnosis](/book) :::`,
    scooterModels: ['Segway Ninebot Max G30P', 'Ninebot Max G30LP', 'Ninebot Max G2'],
    errorCodes: ['E10', 'E14', 'E15', 'E18', 'E21'],
    tags: ['Segway', 'Ninebot', 'Electrical', 'Hall Sensor', 'Error Codes'],
    coverImageUrl: 'preset:electrical',
    coverImageAlt: 'Electric scooter controller and diagnostic wiring harness on a repair bench',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 4,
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
    content: `:::specs
Scooter :: Apollo City (Rear Hub)
Tire Spec :: 10 × 2.75" Self-Healing Tubeless
Cold Pressure :: 48 PSI
Turnaround :: 55 min on-site (Capitol Hill)
:::

## Reported Symptom
The rider lost rear air pressure overnight after riding through construction debris near Broadway in Capitol Hill. Soapy-water inspection showed air bubbling straight through the center tread, and the rear brake had begun dragging slightly on every wheel rotation.

## Job Photo Walkthrough
Click any photo below to open the full-screen workbench viewer:

:::gallery[3]
![Tubeless tire bead prep on workbench](preset:tire "Cleaning dried sealant from the rim bead seat before mounting")
![Rear hub rotor and caliper alignment](preset:brake "Re-centering rear brake hardware and checking rotor runout")
![Mobile repair van setup in Seattle](preset:van "Completed curb-side right outside the rider's apartment")
:::

## On-Site Tear-Down & Reassembly
1. Unplugged the rear motor quick-disconnect cleanly so the wheel could come off the swingarm without stressing the axle cable.
2. Verified the rim flange was true — ==zero bends== meant a fresh tubeless tire would seal cleanly without needing a tube conversion.
3. Scrubbed old dried sealant from the bead shelf with isopropyl alcohol, mounted the new **10×2.75" tubeless tire**, and seated both beads with our portable high-volume inflator.
4. Set cold pressure to **48 PSI**, applied *medium blue threadlocker* to axle hardware, and calibrated the rear brake lever pull.

## Post-Repair Bench Checklist
- [x] Soapy-water leak test passed around bead & valve stem
- [x] Axle nuts torqued to **30 Nm** with anti-rotation washers seated
- [x] Rear brake calibrated with zero rotor rub
- [x] Hill-climb & downhill braking test completed

:::details Parts & Torque Specs Used on This Job
| Item | Spec / Measurement | Notes |
| :--- | ---: | :--- |
| Rear Tubeless Tire | 10 × 2.75" | Pre-gelled puncture layer |
| Cold Tire Pressure | 48 PSI | Ideal for wet Seattle hills |
| Rear Axle Nuts | 30 Nm | Verified torque washer alignment |
| Caliper Bolts | 7 Nm | Blue Loctite 242 applied |
:::

:::tip Rider Takeaway
Completed on-site in **55 minutes** with zero travel fee — the rider commuted to work the very next morning. Check your tubeless tire PSI every 2 weeks to prevent bead unseating on potholes.
:::`,
    scooterModels: ['Apollo City', 'Apollo City Pro', 'Apollo Phantom'],
    errorCodes: [],
    tags: ['Job Log', 'Tubeless Tire', 'Capitol Hill', 'Brakes'],
    coverImageUrl: 'preset:tire',
    coverImageAlt: 'Electric scooter tubeless tire and hub motor wheel service on a workbench',
    manualUrl: '',
    manualLabel: '',
    readTimeMinutes: 3,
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
    content: `[toc]

## Recommended Cold Tire Pressure (PSI)
Under-inflated tires are the **#1 cause of pinch flats** and sidewall cracking on Seattle streets. Measure pressure cold every 1–2 weeks:

| Scooter Class | Tire Type | Cold PSI | Check Interval |
| :--- | :--- | ---: | :--- |
| Xiaomi M365 / Hiboy / Gotrax | 8.5" Tube | 45–50 PSI | Weekly |
| Ninebot Max G30 / G2 / NIU KQi3 | 10" Tubeless | 45–50 PSI | Every 2 weeks |
| Apollo / Kaabo / VSETT Dual-Motor | 10"–11" High-Load | 45–55 PSI | Weekly |

## Critical Fastener Torque Table
| Fastener Location | Torque Spec | Threadlocker | Pattern / Notes |
| :--- | ---: | :---: | :--- |
| Handlebar / Stem Clamp Bolts | 6–8 Nm | Blue 242 | Tighten evenly in X-pattern |
| Brake Caliper Mounting Bolts | 6–8 Nm | Blue 242 | Hold lever squeezed to center |
| 6-Bolt Disc Rotor Screws | 4–5 Nm | Blue 242 | Star torque sequence |
| Motor Axle Nuts (M12 / M14) | 28–35 Nm | None | ++Confirm anti-rotation washers++ |

## Standard Commuter Wiring Reference
\`\`\`wiring
Red / Black (XT60)     -> Main Battery Pack (36V / 48V / 52V)
Yellow / Green / Blue  -> 3-Phase Hub Motor Leads
5-Pin White JST        -> Motor Hall Sensors (+5V, GND, Ha, Hb, Hc)
4-Pin Waterproof Plug  -> Stem Dashboard Serial Bus (TX / RX / +5V / GND)
\`\`\`

## Interactive 300-Mile Maintenance Checklist
Check off each item as you service your scooter at home:

- [ ] Verify front & rear cold tire pressure matches the chart above
- [ ] Check folding latch pin play and stem headset bearings for knocking under front braking
- [ ] Measure brake pad material — replace pads before friction layer drops below **1.5 mm**
- [ ] Wipe charging port gasket dry and verify bottom deck seal screws are snug

:::warning Factory Revision Note
Always confirm your model's exact revision (*Gen 1 vs. Gen 2 motor or controller*) before servicing suspension pivots or lithium battery enclosures.
:::

:::button [View Full Repair Pricing Menu](/pricing) :::`,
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
Even scooters rated **IPX5** or **IP54** pull moisture past aging silicone seals when ridden through standing puddles or left outside overnight. Most water failures we diagnose aren't dramatic splashes — they are *slow capillary leaks* around cable grommets and dashboard bezels.

## Post-Rain Rider Checklist
- [ ] Wipe down the charging port and confirm the rubber flap seals flush
- [ ] Let a cold, rain-soaked lithium pack warm indoors for **30 minutes** before plugging in
- [ ] Keep the scooter **upright** while drying — never flip it upside down onto the handlebars
- [ ] Spin both wheels by hand once a week to listen for early bearing grit

## Wet-Weather Inspection Gallery
:::gallery[2]
![Lithium battery safety test](preset:battery "Inspecting deck seals & BMS voltage after heavy Seattle rain")
![Full chassis bearing overhaul](preset:overhaul "Replacing washed-out hub and headset bearings")
:::

## What to Do If Your Scooter Gets Caught in a Downpour
:::details Emergency Drying Steps (Before Corrosion Starts)
1. **Power off immediately** and do ++not++ plug in the charger.
2. Blot moisture off the dashboard bezel, throttle seam, and brake levers with a microfiber towel.
3. Park upright in a warm, ventilated room for 24 hours.
4. If the scooter flashes \`E10\`, \`E21\`, or powers on by itself, book a deck-open inspection before corrosion bridges controller traces.
:::

:::warning Watch for Early Moisture Symptoms
Condensation under the LCD glass, phantom beeps, headlight flicker, or a grinding rumble when spinning either wheel by hand mean moisture has already entered a sealed cavity.
:::`,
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

