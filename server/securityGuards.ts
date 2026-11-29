export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Bounded in-memory sliding-window rate limiter keyed by client IP.
 */
export class SlidingWindowRateLimiter {
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;
  private readonly buckets = new Map<string, number[]>();

  constructor(options: { maxRequests: number; windowMs: number; maxKeys?: number }) {
    this.maxRequests = options.maxRequests;
    this.windowMs = options.windowMs;
    this.maxKeys = options.maxKeys ?? 5000;
  }

  check(key: string, nowMs: number = Date.now()): RateLimitResult {
    const cutoff = nowMs - this.windowMs;
    const existing = this.buckets.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      this.buckets.set(key, recent);
      const oldest = recent[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - nowMs) / 1000));
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    recent.push(nowMs);
    this.buckets.set(key, recent);

    // Prevent unbounded memory growth under distributed traffic
    if (this.buckets.size > this.maxKeys) {
      for (const [bucketKey, timestamps] of this.buckets.entries()) {
        if (timestamps.length === 0 || timestamps[timestamps.length - 1] <= cutoff) {
          this.buckets.delete(bucketKey);
        }
        if (this.buckets.size <= this.maxKeys) break;
      }
      if (this.buckets.size > this.maxKeys) {
        const firstKey = this.buckets.keys().next().value;
        if (firstKey !== undefined) {
          this.buckets.delete(firstKey);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }
}

const SAFE_HOST_REGEX = /^[a-zA-Z0-9.-]+(?::\d{1,5})?$/;

/**
 * Resolves a safe public origin URL for canonical tags and sitemap.xml,
 * defending against Host header injection.
 */
export function resolveSafeOrigin(
  hostHeader: string | undefined,
  forwardedProto: string | undefined,
  appUrlEnv?: string,
): string {
  const cleanAppUrl = (appUrlEnv ?? '').trim();
  if (cleanAppUrl && /^https?:\/\//i.test(cleanAppUrl)) {
    try {
      const parsed = new URL(cleanAppUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall through to validated Host header
    }
  }

  const rawHost = (hostHeader ?? '').split(',')[0].trim();
  if (rawHost && SAFE_HOST_REGEX.test(rawHost) && !rawHost.includes('..')) {
    const protoToken = (forwardedProto ?? '').split(',')[0].trim().toLowerCase();
    const isLocal =
      rawHost.startsWith('localhost') ||
      rawHost.startsWith('127.0.0.1') ||
      rawHost.startsWith('0.0.0.0');
    const scheme =
      protoToken === 'http' || protoToken === 'https'
        ? protoToken
        : isLocal
          ? 'http'
          : 'https';
    return `${scheme}://${rawHost}`;
  }

  return 'https://raincityscooter.com';
}

/**
 * Validates WebSocket Origin headers to prevent Cross-Site WebSocket Hijacking (CSWSH)
 * on the /api/live voice endpoint.
 */
export function isAllowedWebSocketOrigin(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  forwardedHostHeader?: string,
  appUrlEnv?: string,
): boolean {
  // Non-browser clients without an Origin header are permitted only when no Origin is sent;
  // browsers always attach Origin on WebSocket upgrades.
  if (!originHeader || !originHeader.trim()) {
    return true;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(originHeader.trim());
  } catch {
    return false;
  }

  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    return false;
  }

  const originHost = parsedOrigin.host.toLowerCase();
  const originHostname = parsedOrigin.hostname.toLowerCase();

  const allowedHosts = new Set<string>();
  const addCandidateHost = (candidate: string | undefined) => {
    const clean = (candidate ?? '').split(',')[0].trim().toLowerCase();
    if (clean && SAFE_HOST_REGEX.test(clean)) {
      allowedHosts.add(clean);
    }
  };

  addCandidateHost(hostHeader);
  addCandidateHost(forwardedHostHeader);

  const cleanAppUrl = (appUrlEnv ?? '').trim();
  if (cleanAppUrl && /^https?:\/\//i.test(cleanAppUrl)) {
    try {
      allowedHosts.add(new URL(cleanAppUrl).host.toLowerCase());
    } catch {
      // Ignore malformed APP_URL
    }
  }

  if (allowedHosts.has(originHost)) {
    return true;
  }

  // Allow localhost development variations on port 3000
  if (
    (originHostname === 'localhost' || originHostname === '127.0.0.1') &&
    (hostHeader?.toLowerCase().startsWith('localhost') ||
      hostHeader?.toLowerCase().startsWith('127.0.0.1'))
  ) {
    return true;
  }

  return false;
}
