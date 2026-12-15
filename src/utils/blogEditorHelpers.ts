import { DEFAULT_PDF_EMBED_HEIGHT, clampPdfEmbedHeight } from './serverPdfCatalog';

export interface SelectionEditResult {
  nextValue: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Wraps the current text selection with prefix/suffix markers (e.g. **, *, ++, ~~, ==, `, [[ / ]]),
 * or inserts a placeholder wrapped in the markers when nothing is selected.
 * If the selection is already wrapped with the exact prefix/suffix, toggles them off cleanly.
 */
export function wrapSelectionWithMarkers(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  prefix: string,
  suffix: string,
  placeholder: string,
): SelectionEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));
  const selected = value.slice(start, end);

  // Toggle off if the outer surrounding characters already match prefix + suffix
  const before = value.slice(Math.max(0, start - prefix.length), start);
  const after = value.slice(end, end + suffix.length);
  if (selected.length > 0 && before === prefix && after === suffix) {
    const nextValue =
      value.slice(0, start - prefix.length) + selected + value.slice(end + suffix.length);
    return {
      nextValue,
      selectionStart: start - prefix.length,
      selectionEnd: end - prefix.length,
    };
  }

  // Toggle off if the selection itself starts with prefix and ends with suffix
  if (
    selected.length > prefix.length + suffix.length &&
    selected.startsWith(prefix) &&
    selected.endsWith(suffix)
  ) {
    const unwrapped = selected.slice(prefix.length, selected.length - suffix.length);
    const nextValue = value.slice(0, start) + unwrapped + value.slice(end);
    return {
      nextValue,
      selectionStart: start,
      selectionEnd: start + unwrapped.length,
    };
  }

  const inner = selected || placeholder;
  const inserted = `${prefix}${inner}${suffix}`;
  const nextValue = value.slice(0, start) + inserted + value.slice(end);
  return {
    nextValue,
    selectionStart: start + prefix.length,
    selectionEnd: start + prefix.length + inner.length,
  };
}

/**
 * Inserts a multi-line block snippet at the cursor with clean blank-line separation.
 */
export function insertBlockSnippet(
  value: string,
  selectionStart: number,
  selectionEnd: number,
  snippet: string,
): SelectionEditResult {
  const start = Math.max(0, Math.min(selectionStart, value.length));
  const end = Math.max(start, Math.min(selectionEnd, value.length));
  const before = value.slice(0, start);
  const after = value.slice(end);

  const needsLeadingBreak = before.length > 0 && !before.endsWith('\n\n');
  const leading =
    before.length === 0
      ? ''
      : before.endsWith('\n\n')
        ? ''
        : before.endsWith('\n')
          ? '\n'
          : '\n\n';

  const trailing =
    after.length === 0
      ? '\n'
      : after.startsWith('\n\n')
        ? ''
        : after.startsWith('\n')
          ? '\n'
          : '\n\n';

  const trimmedSnippet = snippet.trim();
  const inserted = `${needsLeadingBreak ? leading : ''}${trimmedSnippet}${trailing}`;
  const nextValue = before + inserted + after;
  const cursor = before.length + inserted.length;
  return {
    nextValue,
    selectionStart: cursor,
    selectionEnd: cursor,
  };
}

/**
 * Generates a clean Markdown pipe table with header row, alignment divider, and body rows.
 */
export function buildMarkdownTable(
  columns: number,
  rows: number,
  preset?: 'blank' | 'error-codes' | 'torque-specs' | 'parts-cost',
): string {
  if (preset === 'error-codes') {
    return [
      '| Error Code | Component | Likely Cause | Typical Fix |',
      '| :--- | :--- | :--- | :--- |',
      '| `E10` | Dashboard / Comm | Loose 4-pin stem plug or water ingress | Dry & reseat stem harness |',
      '| `E14` | Throttle | Hall sensor out of range or stuck magnet | Realign or swap throttle |',
      '| `E15` | Brake Lever | Electronic brake hall sensor stuck active | Adjust lever return spring |',
    ].join('\n');
  }

  if (preset === 'torque-specs') {
    return [
      '| Fastener | Spec | Threadlocker | Notes |',
      '| :--- | ---: | :---: | :--- |',
      '| Stem Clamp Bolts | 6–8 Nm | Blue 242 | Tighten in X-pattern |',
      '| Brake Rotor Screws | 4–5 Nm | Blue 242 | Star torque sequence |',
      '| Motor Axle Nuts | 28–35 Nm | None | Verify torque washers |',
    ].join('\n');
  }

  if (preset === 'parts-cost') {
    return [
      '| Item / Labor | Qty | Spec / Part | Est. Cost |',
      '| :--- | :---: | :--- | ---: |',
      '| 10×2.75" Tubeless Tire | 1 | Self-healing tread | $45 |',
      '| Mobile Tire Swap Labor | 1 | On-site Seattle | $65 |',
      '| **Total** | — | **Zero travel fee** | **$110** |',
    ].join('\n');
  }

  const colCount = Math.max(2, Math.min(6, Math.round(columns)));
  const rowCount = Math.max(1, Math.min(10, Math.round(rows)));

  const header = `| ${Array.from({ length: colCount }, (_, idx) => `Column ${idx + 1}`).join(' | ')} |`;
  const divider = `| ${Array.from({ length: colCount }, () => ':---').join(' | ')} |`;
  const body = Array.from({ length: rowCount }, (_, rIdx) => {
    const cells = Array.from({ length: colCount }, (_, cIdx) => `Value ${rIdx + 1}.${cIdx + 1}`);
    return `| ${cells.join(' | ')} |`;
  });

  return [header, divider, ...body].join('\n');
}

export interface GalleryDraftItem {
  url: string;
  alt: string;
  caption: string;
}

/**
 * Generates a :::gallery[cols] block from an array of photo items.
 */
export function buildGalleryMarkdown(items: GalleryDraftItem[], columns: 2 | 3 = 3): string {
  const validItems = items
    .map((item) => ({
      url: item.url.trim(),
      alt: (item.alt.trim() || 'Workshop repair photo').replace(/[\[\]\n]/g, ''),
      caption: item.caption.trim().replace(/["\n]/g, "'"),
    }))
    .filter((item) => item.url.length > 0);

  if (validItems.length === 0) return '';

  const lines = validItems.map((item) =>
    item.caption
      ? `![${item.alt}](${item.url} "${item.caption}")`
      : `![${item.alt}](${item.url})`,
  );

  return `:::gallery[${columns}]\n${lines.join('\n')}\n:::`;
}

/**
 * Generates a single-line :::pdf URL | Title | Height ::: embed directive.
 */
export function buildPdfEmbedMarkdown(
  url: string,
  title?: string,
  height?: number,
): string {
  const cleanUrl = url.trim().replace(/\s+/g, '');
  if (!cleanUrl) return '';

  const cleanTitle = (title || '')
    .replace(/[\r\n|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const normalizedHeight = height !== undefined ? clampPdfEmbedHeight(height) : DEFAULT_PDF_EMBED_HEIGHT;
  const includeHeight = height !== undefined && normalizedHeight !== DEFAULT_PDF_EMBED_HEIGHT;

  if (cleanTitle && includeHeight) {
    return `:::pdf ${cleanUrl} | ${cleanTitle} | ${normalizedHeight} :::`;
  }
  if (cleanTitle) {
    return `:::pdf ${cleanUrl} | ${cleanTitle} :::`;
  }
  if (includeHeight) {
    return `:::pdf ${cleanUrl} | ${normalizedHeight} :::`;
  }
  return `:::pdf ${cleanUrl} :::`;
}

