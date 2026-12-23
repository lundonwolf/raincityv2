import type { CodeSnippetPlacement, CodeSnippetRecord } from '../data/scooterData';

export interface SnippetPlacementMeta {
  id: CodeSnippetPlacement;
  label: string;
  shortBadge: string;
  description: string;
  examples: string;
}

export const CODE_SNIPPET_PLACEMENTS: SnippetPlacementMeta[] = [
  {
    id: 'top_banner',
    label: 'Top of Site · Banner / AdSense Slot',
    shortBadge: 'TOP BANNER',
    description:
      'Renders centered directly below the top navigation bar on all public pages (automatically hidden inside /admin). Ideal for Google AdSense horizontal display ads.',
    examples: 'Google AdSense top banner unit, horizontal display ad',
  },
  {
    id: 'bottom_banner',
    label: 'Bottom of Site · Banner / AdSense Slot',
    shortBadge: 'BOTTOM BANNER',
    description:
      'Renders centered directly above the site footer on all public pages (automatically hidden inside /admin). Ideal for Google AdSense bottom display ads.',
    examples: 'Google AdSense bottom banner unit, horizontal display ad',
  },
  {
    id: 'reviews_section',
    label: 'Reviews Page · Live Reviews Box',
    shortBadge: 'REVIEWS PAGE',
    description:
      'Renders directly inside the Reviews section on /reviews (floating review badges are automatically docked neatly inside the box).',
    examples: 'Trustindex, Elfsight, EmbedSocial, or Google reviews embed',
  },
  {
    id: 'head',
    label: 'Site-Wide <head> (AdSense, Analytics & Meta)',
    shortBadge: 'GLOBAL <HEAD>',
    description:
      'Injected into the page <head> on all public pages (automatically paused inside /admin for safety).',
    examples: 'Google AdSense verification script, Google Analytics (GA4), Search Console meta tag',
  },
  {
    id: 'body_end',
    label: 'Site-Wide Body / Floating Widget',
    shortBadge: 'GLOBAL FOOTER',
    description:
      'Mounted across all public pages (automatically paused inside /admin for safety). Ideal for floating widgets or chat bubbles.',
    examples: 'Live chat widget, floating Trustindex badge, call tracking script',
  },
  {
    id: 'home_section',
    label: 'Home Page · Custom Embed Section',
    shortBadge: 'HOME PAGE',
    description:
      'Renders cleanly in a dedicated section on the Home page below the Seattle studio showcase.',
    examples: 'Reviews slider, promo video iframe, Instagram feed, announcement embed',
  },
  {
    id: 'booking_section',
    label: 'Booking Page · Below Form Embed',
    shortBadge: 'BOOKING PAGE',
    description: 'Renders cleanly on /book below the booking console.',
    examples: 'Trust badge, scheduling helper widget, financing/warranty embed',
  },
];

export const SNIPPET_STARTER_TEMPLATES: {
  id: string;
  label: string;
  name: string;
  placement: CodeSnippetPlacement;
  code: string;
}[] = [
  {
    id: 'adsense-top',
    label: 'AdSense Top Banner',
    name: 'Google AdSense · Top Banner',
    placement: 'top_banner',
    code: `<!-- Replace ca-pub-XXXXXXXXXXXXXXXX and 1234567890 with your AdSense unit code -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
<ins class="adsbygoogle"
     style="display:block"
     data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
     data-ad-slot="1234567890"
     data-ad-format="horizontal"
     data-full-width-responsive="true"></ins>
<script>
     (adsbygoogle = window.adsbygoogle || []).push({});
</script>`,
  },
  {
    id: 'adsense-bottom',
    label: 'AdSense Bottom Banner',
    name: 'Google AdSense · Bottom Banner',
    placement: 'bottom_banner',
    code: `<!-- Replace ca-pub-XXXXXXXXXXXXXXXX and 1234567890 with your AdSense unit code -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
<ins class="adsbygoogle"
     style="display:block"
     data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
     data-ad-slot="1234567890"
     data-ad-format="horizontal"
     data-full-width-responsive="true"></ins>
<script>
     (adsbygoogle = window.adsbygoogle || []).push({});
</script>`,
  },
  {
    id: 'adsense-head',
    label: 'AdSense <head> Tag',
    name: 'Google AdSense Verification Script',
    placement: 'head',
    code: `<!-- Replace ca-pub-XXXXXXXXXXXXXXXX with your AdSense Publisher ID -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>`,
  },
  {
    id: 'search-console-meta',
    label: 'Search Console <meta>',
    name: 'Google Search Console Verification',
    placement: 'head',
    code: '<meta name="google-site-verification" content="YOUR_VERIFICATION_CODE" />',
  },
  {
    id: 'trustindex',
    label: 'Trustindex Reviews',
    name: 'Google Reviews Widget (Trustindex)',
    placement: 'reviews_section',
    code: "<script defer async src='https://cdn.trustindex.io/loader.js?630546f86466713ee556f97ca06'></script>",
  },
  {
    id: 'ga4',
    label: 'Google Analytics (GA4)',
    name: 'Google Analytics 4',
    placement: 'head',
    code: `<!-- Replace G-XXXXXXXXXX with your GA4 Measurement ID -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>`,
  },
  {
    id: 'custom-embed',
    label: 'Custom Widget / HTML',
    name: 'Custom Site Widget',
    placement: 'home_section',
    code: '<div class="text-sm text-center py-2">Paste your third-party widget HTML or &lt;script&gt; embed here.</div>',
  },
];

const VALID_PLACEMENTS = new Set<CodeSnippetPlacement>(
  CODE_SNIPPET_PLACEMENTS.map((p) => p.id),
);

export function isValidSnippetPlacement(value: unknown): value is CodeSnippetPlacement {
  return typeof value === 'string' && VALID_PLACEMENTS.has(value as CodeSnippetPlacement);
}

export function getPlacementMeta(placement: CodeSnippetPlacement): SnippetPlacementMeta {
  return (
    CODE_SNIPPET_PLACEMENTS.find((p) => p.id === placement) ?? CODE_SNIPPET_PLACEMENTS[0]
  );
}

export function generateSnippetId(name: string, now: number = Date.now()): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  const suffix = String(now).slice(-5);
  const base = slug.length >= 2 ? slug : 'snippet';
  return `${base}-${suffix}`.slice(0, 64);
}

export function isSafeSnippetUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  // Allow root-relative or protocol-relative URLs
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  const normalized = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const SNIPPET_URL_ATTRS = new Set(['href', 'src', 'action', 'formaction', 'xlink:href']);

/**
 * Returns true if an HTML attribute on a non-script cloned snippet element should be stripped.
 * Blocks inline event handlers (on*), iframe srcdoc injection, and unsafe URL schemes.
 */
export function isBlockedSnippetAttr(attrName: string, attrValue: string): boolean {
  const lower = attrName.trim().toLowerCase();
  if (!lower) return true;
  if (lower.startsWith('on')) return true;
  if (lower === 'srcdoc') return true;
  if (SNIPPET_URL_ATTRS.has(lower) && !isSafeSnippetUrl(attrValue)) {
    return true;
  }
  return false;
}

export interface SnippetValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    placement?: string;
    code?: string;
  };
}

export function validateCodeSnippetInput(input: {
  name: string;
  placement: string;
  code: string;
}): SnippetValidationResult {
  const errors: SnippetValidationResult['errors'] = {};
  const trimmedName = input.name.trim();
  const trimmedCode = input.code.trim();

  if (trimmedName.length < 2) {
    errors.name = 'Give this snippet a clear name (at least 2 characters).';
  } else if (trimmedName.length > 100) {
    errors.name = 'Snippet name must be 100 characters or fewer.';
  }

  if (!isValidSnippetPlacement(input.placement)) {
    errors.placement = 'Choose a valid placement on your site.';
  }

  if (trimmedCode.length === 0) {
    errors.code = 'Paste the embed or script code snippet before saving.';
  } else if (trimmedCode.length > 10000) {
    errors.code = 'Code snippet must be 10,000 characters or fewer.';
  } else if (
    /(?:href|src|action|formaction|xlink:href)\s*=\s*['"]?\s*(?:javascript|vbscript):/i.test(
      trimmedCode,
    )
  ) {
    errors.code = 'Blocked unsafe javascript: or vbscript: URL inside snippet attributes.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function getEnabledSnippetsForPlacement(
  snippets: CodeSnippetRecord[],
  placement: CodeSnippetPlacement,
): CodeSnippetRecord[] {
  return snippets
    .filter((s) => s.enabled && s.placement === placement && s.code.trim().length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function getSnippetCodePreview(code: string, maxLen: number = 110): string {
  const collapsed = code.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= maxLen) return collapsed;
  return `${collapsed.slice(0, maxLen - 1)}…`;
}

export function isAdSensePushScript(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  return /\badsbygoogle\s*(?:=\s*window\.adsbygoogle\s*\|\|\s*\[\s*\])?\s*\)\s*\.push\s*\(|\badsbygoogle\.push\s*\(/i.test(
    trimmed,
  );
}

export function hasAdSenseSlotWidth(metrics: {
  slotWidth: number;
  containerWidth: number;
  display: string;
  isConnected: boolean;
  hasStatus: boolean;
}): boolean {
  if (!metrics.isConnected || metrics.hasStatus) return false;
  if (metrics.display.trim().toLowerCase() === 'none') return false;
  const effectiveWidth = Math.max(
    Number.isFinite(metrics.slotWidth) ? metrics.slotWidth : 0,
    Number.isFinite(metrics.containerWidth) ? metrics.containerWidth : 0,
  );
  return effectiveWidth > 0;
}

