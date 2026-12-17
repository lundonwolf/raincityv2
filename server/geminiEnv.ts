import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

const PLACEHOLDER_VALUES = new Set([
  '',
  'my_gemini_api_key',
  'your_gemini_api_key',
  'your_api_key',
  'your_api_key_here',
  'your_actual_api_key_here',
  'insert_gemini_api_key_here',
  'replace_me',
  'changeme',
  'todo',
  'none',
  'null',
  'undefined',
]);

const PRIMARY_KEY_NAMES = [
  'GEMINI_API_KEY',
  'GOOGLE_GENAI_API_KEY',
  'GOOGLE_API_KEY',
  'VITE_GEMINI_API_KEY',
] as const;

export function cleanCandidateApiKey(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  if (!trimmed || trimmed.length < 12) return '';
  if (PLACEHOLDER_VALUES.has(trimmed.toLowerCase())) return '';
  return trimmed;
}

export function parseDotenvContentSafe(content: string): Record<string, string> {
  // Strip UTF-8 BOM if saved by Windows Notepad or web file editors (e.g. aaPanel File Manager)
  const withoutBom = content.replace(/^\uFEFF/, '');
  // Normalize leading `export KEY=VALUE` lines before passing to dotenv.parse
  const normalized = withoutBom.replace(/^\s*export\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/gm, '$1=');
  return dotenv.parse(normalized);
}

export function extractGeminiKeyFromMap(envMap: Record<string, string | undefined>): string {
  for (const name of PRIMARY_KEY_NAMES) {
    const cleaned = cleanCandidateApiKey(envMap[name]);
    if (cleaned) return cleaned;
  }
  // Only accept generic API_KEY if it matches Google API key prefix (AIza...)
  const genericCandidate = cleanCandidateApiKey(envMap.API_KEY);
  if (genericCandidate.startsWith('AIza')) {
    return genericCandidate;
  }
  return '';
}

/**
 * Loads `.env`, `.env.local`, `.env.production`, and `.env.production.local` from the given
 * root directories (e.g. `__dirname` and `process.cwd()`), ensuring placeholder values in `.env`
 * never block a real key in `.env.production`, and resolves `GEMINI_API_KEY` across common aliases.
 */
export function loadAndResolveGeminiEnv(options: {
  rootDirs: string[];
  targetEnv?: NodeJS.ProcessEnv;
}): string {
  const targetEnv = options.targetEnv ?? process.env;
  const uniqueDirs = Array.from(
    new Set(options.rootDirs.map((d) => path.resolve(d))),
  );

  // Check if an explicit valid key was already injected directly into the process environment
  const preExistingRuntimeKey = extractGeminiKeyFromMap(targetEnv);

  const fileOrder = ['.env', '.env.local', '.env.production', '.env.production.local'];
  const mergedFromFiles: Record<string, string> = {};

  for (const dir of uniqueDirs) {
    for (const filename of fileOrder) {
      const fullPath = path.join(dir, filename);
      try {
        if (!fs.existsSync(fullPath)) continue;
        const raw = fs.readFileSync(fullPath, 'utf8');
        const parsed = parseDotenvContentSafe(raw);
        for (const [key, val] of Object.entries(parsed)) {
          const trimmedVal = val.trim();
          if (!trimmedVal) continue;
          // Never overwrite a valid non-placeholder value with a placeholder value
          if (
            (PRIMARY_KEY_NAMES as readonly string[]).includes(key) ||
            key === 'API_KEY'
          ) {
            const cleanNew = cleanCandidateApiKey(trimmedVal);
            if (!cleanNew) continue;
            mergedFromFiles[key] = cleanNew;
          } else {
            mergedFromFiles[key] = trimmedVal;
          }
        }
      } catch {
        // Ignore unreadable optional env files
      }
    }
  }

  // Copy non-secret / general env vars into targetEnv only if not already set in runtime env
  for (const [key, val] of Object.entries(mergedFromFiles)) {
    if (key === 'NODE_ENV') continue;
    const current = targetEnv[key];
    if (current === undefined || current.trim() === '' || PLACEHOLDER_VALUES.has(current.trim().toLowerCase())) {
      targetEnv[key] = val;
    }
  }

  // Prefer pre-existing non-placeholder runtime env key (e.g. Cloud Run / AI Studio injected secret),
  // otherwise use the highest-priority valid key from `.env.production` / `.env` files.
  const fileKey = extractGeminiKeyFromMap(mergedFromFiles);
  const resolvedKey = preExistingRuntimeKey || fileKey;

  if (resolvedKey) {
    targetEnv.GEMINI_API_KEY = resolvedKey;
  }

  return resolvedKey;
}
