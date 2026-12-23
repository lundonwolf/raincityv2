export interface SeoVerificationSettings {
  headVerificationTags: string;
  robotsTxt: string;
  adsTxt: string;
}

export const DEFAULT_ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /account
Disallow: /api/

User-agent: Mediapartners-Google
Allow: /

User-agent: Googlebot
Allow: /`;

export const DEFAULT_SEO_VERIFICATION_SETTINGS: SeoVerificationSettings = {
  headVerificationTags: '',
  robotsTxt: DEFAULT_ROBOTS_TXT,
  adsTxt: '',
};

export const HEAD_VERIFICATION_PRESETS: {
  id: string;
  label: string;
  snippet: string;
}[] = [
  {
    id: 'adsense-meta',
    label: 'AdSense Meta Tag',
    snippet: '<meta name="google-adsense-account" content="ca-pub-XXXXXXXXXXXXXXXX" />',
  },
  {
    id: 'adsense-script',
    label: 'AdSense <head> Script',
    snippet:
      '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>',
  },
  {
    id: 'google-search-console',
    label: 'Google Search Console',
    snippet: '<meta name="google-site-verification" content="YOUR_VERIFICATION_CODE" />',
  },
  {
    id: 'bing-webmaster',
    label: 'Bing Webmaster',
    snippet: '<meta name="msvalidate.01" content="YOUR_BING_VERIFICATION_CODE" />',
  },
];

export const ROBOTS_TXT_PRESETS: {
  id: string;
  label: string;
  content: string;
}[] = [
  {
    id: 'standard-adsense',
    label: 'Standard + AdSense Ready',
    content: DEFAULT_ROBOTS_TXT,
  },
  {
    id: 'allow-all',
    label: 'Allow All Pages',
    content: `User-agent: *
Allow: /`,
  },
  {
    id: 'disallow-all',
    label: 'Block Indexing (Maintenance)',
    content: `User-agent: *
Disallow: /`,
  },
];

export const ADS_TXT_PRESETS: {
  id: string;
  label: string;
  content: string;
}[] = [
  {
    id: 'google-adsense',
    label: 'Google AdSense Line',
    content: 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0',
  },
];

export const MAX_HEAD_VERIFICATION_LENGTH = 5000;
export const MAX_ROBOTS_TXT_LENGTH = 4000;
export const MAX_ADS_TXT_LENGTH = 4000;

export function sanitizeRobotsTxt(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Strip null bytes and ASCII control characters except tab and newline
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, MAX_ROBOTS_TXT_LENGTH);
}

export function sanitizeAdsTxt(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, MAX_ADS_TXT_LENGTH);
}

export interface AdsTxtValidationResult {
  valid: boolean;
  error?: string;
  warnings: string[];
}

export function validateAdsTxt(raw: string): AdsTxtValidationResult {
  const warnings: string[] = [];
  if (raw.length > MAX_ADS_TXT_LENGTH) {
    return {
      valid: false,
      error: `ads.txt must be ${MAX_ADS_TXT_LENGTH.toLocaleString()} characters or fewer.`,
      warnings,
    };
  }

  const normalized = sanitizeAdsTxt(raw);
  if (!normalized) {
    return { valid: true, warnings };
  }

  const lines = normalized.split('\n');
  let sawCaPubPrefix = false;
  let sawPlaceholderPub = false;
  let sawMalformedLine = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    // Strip inline comments
    const codePart = line.split('#')[0].trim();
    if (!codePart) continue;
    // Allow variable lines such as CONTACT=... or SUBDOMAIN=...
    if (/^(?:contact|subdomain|ownerdomain|managerdomain)\s*=/i.test(codePart)) {
      continue;
    }

    const fields = codePart.split(',').map((part) => part.trim());
    if (
      fields.length < 3 ||
      fields.length > 4 ||
      !fields[0] ||
      !fields[1] ||
      !/^(?:DIRECT|RESELLER)$/i.test(fields[2])
    ) {
      sawMalformedLine = true;
    }

    if (/^ca-pub-/i.test(fields[1] ?? '')) {
      sawCaPubPrefix = true;
    }
    if (/^pub-0{8,}$/i.test(fields[1] ?? '') || /pub-x{6,}/i.test(fields[1] ?? '')) {
      sawPlaceholderPub = true;
    }
  }

  if (sawCaPubPrefix) {
    warnings.push(
      'In ads.txt, use "pub-XXXXXXXXXXXXXXXX" (without the "ca-" prefix) for your Google AdSense Publisher ID.',
    );
  }
  if (sawPlaceholderPub) {
    warnings.push(
      'Replace the placeholder Publisher ID (pub-0000000000000000) with your real Google AdSense Publisher ID.',
    );
  }
  if (sawMalformedLine) {
    warnings.push(
      'One or more lines do not match standard ads.txt format: domain, publisher-id, DIRECT|RESELLER, certification-id.',
    );
  }

  return { valid: true, warnings };
}

export interface RobotsValidationResult {
  valid: boolean;
  error?: string;
  warnings: string[];
}

export function validateRobotsTxt(raw: string): RobotsValidationResult {
  const warnings: string[] = [];
  if (raw.length > MAX_ROBOTS_TXT_LENGTH) {
    return {
      valid: false,
      error: `robots.txt must be ${MAX_ROBOTS_TXT_LENGTH.toLocaleString()} characters or fewer.`,
      warnings,
    };
  }

  const normalized = sanitizeRobotsTxt(raw);
  if (!normalized) {
    return { valid: true, warnings };
  }

  const lines = normalized.split('\n').map((l) => l.trim());
  const hasUserAgent = lines.some((l) => /^user-agent\s*:/i.test(l));
  if (!hasUserAgent) {
    warnings.push('No "User-agent:" directive detected. Crawlers expect at least one User-agent line.');
  }

  const blocksAll = /(?:^|\n)user-agent\s*:\s*\*[\s\S]*?(?:^|\n)disallow\s*:\s*\/\s*(?:\n|$)/i.test(
    normalized,
  );
  const allowsAdSense = /user-agent\s*:\s*mediapartners-google/i.test(normalized);
  if (blocksAll && !allowsAdSense) {
    warnings.push(
      'Your rules contain "Disallow: /" for all crawlers without allowing Mediapartners-Google, which can block Google AdSense verification.',
    );
  }

  return { valid: true, warnings };
}

export interface HeadVerificationValidationResult {
  valid: boolean;
  error?: string;
}

export function validateHeadVerificationInput(raw: string): HeadVerificationValidationResult {
  const trimmed = raw.trim();
  if (trimmed.length > MAX_HEAD_VERIFICATION_LENGTH) {
    return {
      valid: false,
      error: `Head verification tags must be ${MAX_HEAD_VERIFICATION_LENGTH.toLocaleString()} characters or fewer.`,
    };
  }
  if (!trimmed) {
    return { valid: true };
  }
  if (/(?:href|src)\s*=\s*['"]?\s*(?:javascript|vbscript):/i.test(trimmed)) {
    return {
      valid: false,
      error: 'Blocked unsafe javascript: or vbscript: URL inside verification tags.',
    };
  }
  if (/<\/?(?:head|body|html)\b/i.test(trimmed)) {
    return {
      valid: false,
      error: 'Do not include <html>, <head>, or <body> wrapper tags — paste only the <meta>, <link>, or <script> tags.',
    };
  }
  return { valid: true };
}

/**
 * Repairs missing whitespace between quoted HTML attribute values and the next attribute name
 * (for example `src="...ca-pub-123"crossorigin="anonymous"` -> `src="...ca-pub-123" crossorigin="anonymous"`),
 * which otherwise causes HTML5 parse errors and failed Google AdSense / Search Console detection.
 */
export function normalizeHtmlTagSpacing(rawHtml: string): string {
  return rawHtml.replace(
    /<([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g,
    (_full, tagName: string, attrs: string) => {
      const fixedAttrs = attrs.replace(
        /([a-zA-Z_:@][a-zA-Z0-9_.:@-]*\s*=\s*(?:"[^"]*"|'[^']*'))(?=[a-zA-Z_:@-])/g,
        '$1 ',
      );
      return `<${tagName}${fixedAttrs}>`;
    },
  );
}

export function sanitizeHeadHtmlForSsr(rawHtml: string, maxLen: number = 10000): string {
  const cleaned = normalizeHtmlTagSpacing(
    rawHtml
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/<\/?(?:head|body|html)\b[^>]*>/gi, '')
      .trim(),
  ).slice(0, maxLen);

  if (!cleaned) return '';
  if (/(?:href|src)\s*=\s*['"]?\s*(?:javascript|vbscript):/i.test(cleaned)) {
    return '';
  }
  return cleaned;
}

export function isAdminRequestPath(pathname: string): boolean {
  const normalized = pathname.split('?')[0].replace(/\/+$/, '') || '/';
  return normalized === '/admin' || normalized.startsWith('/admin/');
}

const SSR_HEAD_START = '<!-- rcs-ssr-head-start -->';
const SSR_HEAD_END = '<!-- rcs-ssr-head-end -->';

export function injectHeadHtmlIntoTemplate(html: string, rawHeadFragments: string[]): string {
  const seen = new Set<string>();
  const seenScriptSrcs = new Set<string>();
  const safeFragments: string[] = [];

  for (const fragment of rawHeadFragments) {
    const clean = sanitizeHeadHtmlForSsr(fragment);
    if (!clean) continue;

    // Strip duplicate adsbygoogle.js loader <script> tags across separate head fragments
    const dedupedFragment = clean
      .replace(
        /<script\b[^>]*\bsrc\s*=\s*(['"])([^'"]*pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js[^'"]*)\1[^>]*>\s*<\/script>/gi,
        (match, _quote: string, src: string) => {
          const normalizedSrc = src.trim().toLowerCase();
          if (seenScriptSrcs.has(normalizedSrc)) {
            return '';
          }
          seenScriptSrcs.add(normalizedSrc);
          return match;
        },
      )
      .trim();

    if (!dedupedFragment) continue;
    const dedupeKey = dedupedFragment.replace(/\s+/g, ' ');
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    safeFragments.push(dedupedFragment);
  }

  // Strip any previously injected block to keep injection idempotent
  const startIdx = html.indexOf(SSR_HEAD_START);
  const endIdx = html.indexOf(SSR_HEAD_END);
  let baseHtml = html;
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    baseHtml = `${html.slice(0, startIdx)}${html.slice(endIdx + SSR_HEAD_END.length)}`;
  }

  if (safeFragments.length === 0) {
    return baseHtml;
  }

  const headCloseMatch = /<\/head>/i.exec(baseHtml);
  if (!headCloseMatch || headCloseMatch.index === undefined) {
    return baseHtml;
  }

  const block = `\n    ${SSR_HEAD_START}\n    ${safeFragments.join('\n    ')}\n    ${SSR_HEAD_END}\n  `;
  return `${baseHtml.slice(0, headCloseMatch.index)}${block}${baseHtml.slice(headCloseMatch.index)}`;
}
