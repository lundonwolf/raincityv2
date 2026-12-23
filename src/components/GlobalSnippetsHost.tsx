import { useEffect } from 'react';
import type { CodeSnippetRecord } from '../data/scooterData';
import type { AppRoute } from '../types/routes';
import {
  getEnabledSnippetsForPlacement,
  isBlockedSnippetAttr,
  isSafeSnippetUrl,
} from '../utils/codeSnippets';
import { normalizeHtmlTagSpacing } from '../utils/seoVerification';

function sanitizeClonedElement(el: Element): void {
  for (const attr of Array.from(el.attributes)) {
    if (isBlockedSnippetAttr(attr.name, attr.value)) {
      el.removeAttribute(attr.name);
    }
  }
  for (const child of Array.from(el.children)) {
    sanitizeClonedElement(child);
  }
}

interface GlobalSnippetsHostProps {
  snippets: CodeSnippetRecord[];
  headVerificationTags?: string;
  currentRoute: AppRoute;
}

function isSameScriptAlreadyLoaded(_target: HTMLElement, src: string): boolean {
  try {
    const resolved = new URL(src, window.location.origin).href;
    const existingScripts = Array.from(document.querySelectorAll('script[src]'));
    return existingScripts.some((el) => {
      const raw = el.getAttribute('src');
      if (!raw) return false;
      try {
        return new URL(raw, window.location.origin).href === resolved;
      } catch {
        return raw === src;
      }
    });
  } catch {
    return false;
  }
}

function isSameMetaAlreadyPresent(target: HTMLElement, el: Element): boolean {
  if (el.tagName.toUpperCase() !== 'META') return false;
  const name = el.getAttribute('name')?.trim().toLowerCase();
  const property = el.getAttribute('property')?.trim().toLowerCase();
  const content = el.getAttribute('content') ?? '';
  if (!name && !property) return false;

  const existingMetas = Array.from(target.querySelectorAll('meta'));
  return existingMetas.some((existing) => {
    const existingContent = existing.getAttribute('content') ?? '';
    if (existingContent !== content) return false;
    if (name && existing.getAttribute('name')?.trim().toLowerCase() === name) {
      return true;
    }
    if (property && existing.getAttribute('property')?.trim().toLowerCase() === property) {
      return true;
    }
    return false;
  });
}

function removeSsrHeadNonScriptNodes(keepAdSenseMeta: boolean): void {
  const head = document.head;
  let insideBlock = false;
  const toRemove: Node[] = [];

  for (const child of Array.from(head.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      const text = child.textContent?.trim();
      if (text === 'rcs-ssr-head-start') {
        insideBlock = true;
        continue;
      }
      if (text === 'rcs-ssr-head-end') {
        insideBlock = false;
        continue;
      }
    }
    if (insideBlock && child.nodeType === Node.ELEMENT_NODE) {
      const el = child as Element;
      const tag = el.tagName.toUpperCase();
      // Keep SSR <script> elements in place so external scripts (e.g., adsbygoogle.js) do not execute twice
      if (tag === 'SCRIPT') continue;
      if (
        keepAdSenseMeta &&
        tag === 'META' &&
        el.getAttribute('name')?.trim().toLowerCase() === 'google-adsense-account'
      ) {
        continue;
      }
      toRemove.push(child);
    }
  }

  for (const node of toRemove) {
    node.parentNode?.removeChild(node);
  }
}

function mountNodesIntoTarget(
  target: HTMLElement,
  snippets: CodeSnippetRecord[],
  markerAttr: string,
): () => void {
  const appended: Node[] = [];
  const parser = new DOMParser();

  for (const snippet of snippets) {
    const parsedDoc = parser.parseFromString(normalizeHtmlTagSpacing(snippet.code), 'text/html');
    const nodes = [
      ...Array.from(parsedDoc.head.childNodes),
      ...Array.from(parsedDoc.body.childNodes),
    ];

    for (const node of nodes) {
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const el = node as Element;
      const tag = el.tagName.toUpperCase();

      if (tag === 'SCRIPT') {
        const scriptEl = document.createElement('script');
        let valid = true;
        for (const attr of Array.from(el.attributes)) {
          const lower = attr.name.toLowerCase();
          if (lower === 'src') {
            if (!isSafeSnippetUrl(attr.value)) {
              valid = false;
              break;
            }
            scriptEl.src = attr.value;
          } else if (lower === 'async') {
            scriptEl.async = true;
          } else if (lower === 'defer') {
            scriptEl.defer = true;
          } else if (!lower.startsWith('on')) {
            scriptEl.setAttribute(attr.name, attr.value);
          }
        }
        if (!valid) continue;
        if (scriptEl.src && isSameScriptAlreadyLoaded(target, scriptEl.src)) {
          continue;
        }
        if (el.textContent && !scriptEl.src) {
          scriptEl.textContent = el.textContent;
        }
        scriptEl.setAttribute(markerAttr, snippet.id);
        target.appendChild(scriptEl);
        appended.push(scriptEl);
      } else {
        const cloned = document.importNode(el, true) as Element;
        sanitizeClonedElement(cloned);
        if (isSameMetaAlreadyPresent(target, cloned)) {
          continue;
        }
        cloned.setAttribute(markerAttr, snippet.id);
        target.appendChild(cloned);
        appended.push(cloned);
      }
    }
  }

  return () => {
    for (const node of appended) {
      node.parentNode?.removeChild(node);
    }
  };
}

/**
 * Mounts site-wide <head> verification tags, <head> snippets, and body-end snippets on all public routes.
 * Automatically pauses inside /admin so a faulty third-party snippet can never lock out the admin console.
 */
export function GlobalSnippetsHost({
  snippets,
  headVerificationTags = '',
  currentRoute,
}: GlobalSnippetsHostProps) {
  const isAdminRoute = currentRoute === '/admin';
  const trimmedVerification = headVerificationTags.trim();
  const verificationSnippet: CodeSnippetRecord[] =
    !isAdminRoute && trimmedVerification.length > 0
      ? [
          {
            id: 'seo-head-verification',
            name: 'Site Verification Tags',
            placement: 'head',
            code: trimmedVerification,
            enabled: true,
            sortOrder: -1,
            updatedAtIso: '',
          },
        ]
      : [];

  const headSnippets = isAdminRoute
    ? []
    : [...verificationSnippet, ...getEnabledSnippetsForPlacement(snippets, 'head')];
  const bodySnippets = isAdminRoute ? [] : getEnabledSnippetsForPlacement(snippets, 'body_end');

  const headKey = headSnippets.map((s) => `${s.id}:${s.code}`).join('|');
  const bodyKey = bodySnippets.map((s) => `${s.id}:${s.code}`).join('|');

  useEffect(() => {
    if (isAdminRoute) {
      removeSsrHeadNonScriptNodes(false);
      return;
    }
    if (headSnippets.length === 0) return;
    const hasExplicitAdSenseMeta = headSnippets.some((s) =>
      /name\s*=\s*['"]google-adsense-account['"]/i.test(s.code),
    );
    removeSsrHeadNonScriptNodes(!hasExplicitAdSenseMeta);
    return mountNodesIntoTarget(document.head, headSnippets, 'data-rcs-head-snippet');
  }, [headKey, isAdminRoute]);

  useEffect(() => {
    if (bodySnippets.length === 0) return;
    return mountNodesIntoTarget(document.body, bodySnippets, 'data-rcs-body-snippet');
  }, [bodyKey]);

  return null;
}
