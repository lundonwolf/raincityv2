import dotenv from 'dotenv';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  attachLiveVoiceWebSocket,
  parseChatRequestBody,
  streamScooterChat,
} from './server/geminiAssistant';
import { resolveSafeOrigin, SlidingWindowRateLimiter } from './server/securityGuards';
import { getLiveSeoRuntime, invalidateSeoRuntimeCache } from './server/seoRuntime';
import { formatGeminiErrorMessage } from './src/utils/assistantUtils';
import { injectBootstrapIntoHtml } from './src/utils/bootstrapState';
import { detectImageMagicType, MAX_HERO_UPLOAD_BYTES } from './src/utils/heroImage';
import { applyRouteSeoToHtml, buildSitemapXml } from './src/utils/seoMetadata';
import {
  DEFAULT_ROBOTS_TXT,
  injectHeadHtmlIntoTemplate,
  isAdminRequestPath,
} from './src/utils/seoVerification';

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.production' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ADMIN_ALLOWLIST = new Set(['lundonwolf@gmail.com']);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const SAFE_UPLOAD_FILENAME_REGEX = /^hero-[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/;

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

interface MockMailDeliveryRecord {
  messageId: string;
  provider: string;
  status: 'sent';
  bookingId: string;
  referenceId: string;
  toEmail: string;
  riderName: string;
  subject: string;
  textBody: string;
  sentByEmail: string;
  acceptedAt: string;
}

const mockMailOutbox: MockMailDeliveryRecord[] = [];
const MAX_OUTBOX_ITEMS = 100;

const chatRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 60_000,
});

const adminApiRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 60,
  windowMs: 60_000,
});

function readFirebaseApiKey(): string {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
  } catch {
    return '';
  }
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyAdminIdToken(authHeader: string | undefined): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (idToken.length < 20 || idToken.length > 4096) {
    return null;
  }

  const apiKey = readFirebaseApiKey();
  if (!apiKey) {
    return null;
  }

  try {
    const response = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };

    const user = payload.users?.[0];
    if (!user?.localId || !user.email || user.emailVerified !== true) {
      return null;
    }

    if (!ADMIN_ALLOWLIST.has(user.email.toLowerCase())) {
      // Also honor additional verified admins listed in Firestore /admins/{uid}
      const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
      let hasAdminDoc = false;
      try {
        const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
          projectId?: string;
          firestoreDatabaseId?: string;
        };
        const projectId = cfg.projectId?.trim();
        const databaseId = cfg.firestoreDatabaseId?.trim() || '(default)';
        if (projectId) {
          const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/admins/${encodeURIComponent(user.localId)}`;
          const adminCheckRes = await fetch(adminDocUrl, {
            headers: { Authorization: `Bearer ${idToken}` },
          });
          hasAdminDoc = adminCheckRes.ok;
        }
      } catch {
        hasAdminDoc = false;
      }

      if (!hasAdminDoc) {
        return null;
      }
    }

    return {
      uid: user.localId,
      email: user.email,
      emailVerified: true,
    };
  } catch {
    return null;
  }
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getRequestClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  if (Array.isArray(xff) && xff[0]) {
    return xff[0].split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function getSafeRequestOrigin(req: Request): string {
  const hostHeader = Array.isArray(req.headers['x-forwarded-host'])
    ? req.headers['x-forwarded-host'][0]
    : req.headers['x-forwarded-host'] || req.headers.host;
  const protoHeader = Array.isArray(req.headers['x-forwarded-proto'])
    ? req.headers['x-forwarded-proto'][0]
    : req.headers['x-forwarded-proto'];
  return resolveSafeOrigin(hostHeader, protoHeader, process.env.APP_URL);
}

function formatRobotsWithSitemap(robotsTxt: string, origin: string): string {
  const trimmed = (robotsTxt || DEFAULT_ROBOTS_TXT).trim();
  if (/^\s*sitemap\s*:/im.test(trimmed)) {
    return `${trimmed}\n`;
  }
  return `${trimmed}\n\nSitemap: ${origin.replace(/\/+$/, '')}/sitemap.xml\n`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  // Baseline HTTP security headers (omit X-Frame-Options to remain compatible with preview iframes)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)',
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mailProvider: 'mock-mail-service' });
  });

  // Safe static serving for admin-uploaded landing page photos
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = typeof req.params.filename === 'string' ? req.params.filename : '';
    const match = SAFE_UPLOAD_FILENAME_REGEX.exec(filename);
    if (!match) {
      res.status(404).end();
      return;
    }
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(`${UPLOADS_DIR}${path.sep}`)) {
      res.status(403).end();
      return;
    }
    if (!fs.existsSync(targetPath)) {
      res.status(404).end();
      return;
    }
    const ext = match[1].toLowerCase();
    const contentType =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.sendFile(targetPath);
  });

  // Protected Admin API: Upload a custom landing page photo (JPEG, PNG, or WebP up to 5 MB)
  app.post(
    '/api/admin/upload-hero-image',
    express.raw({
      type: ['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'],
      limit: MAX_HERO_UPLOAD_BYTES,
    }),
    async (req: Request, res: Response) => {
      const limit = adminApiRateLimiter.check(getRequestClientIp(req));
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSeconds));
        res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
        return;
      }

      const adminUser = await verifyAdminIdToken(req.headers.authorization);
      if (!adminUser) {
        res.status(401).json({
          ok: false,
          error: 'Verified admin authentication is required to upload photos.',
        });
        return;
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({
          ok: false,
          error: 'Please upload a valid JPG, PNG, or WebP image (max 5 MB).',
        });
        return;
      }

      const detected = detectImageMagicType(new Uint8Array(req.body));
      if (!detected) {
        res.status(400).json({
          ok: false,
          error: 'Unsupported file format. Only genuine JPG, PNG, and WebP images are allowed.',
        });
        return;
      }

      try {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        const filename = `hero-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${detected.ext}`;
        const destPath = path.resolve(UPLOADS_DIR, filename);
        fs.writeFileSync(destPath, req.body);
        res.status(200).json({
          ok: true,
          url: `/uploads/${filename}`,
          mimeType: detected.mime,
          bytes: req.body.length,
        });
      } catch (err) {
        console.error('Failed to save uploaded hero image:', err);
        res.status(500).json({
          ok: false,
          error: 'Could not save the uploaded image on the server. Check uploads/ folder permissions.',
        });
      }
    },
  );

  // Dynamic robots.txt backed by admin-editable siteSettings/seo with safe default fallback + sitemap pointer
  app.get('/robots.txt', async (req: Request, res: Response) => {
    const origin = getSafeRequestOrigin(req);
    try {
      const seo = await getLiveSeoRuntime();
      const body = formatRobotsWithSitemap(seo.robotsTxt || DEFAULT_ROBOTS_TXT, origin);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.status(200).send(body);
    } catch {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.status(200).send(formatRobotsWithSitemap(DEFAULT_ROBOTS_TXT, origin));
    }
  });

  // Dynamic XML Sitemap listing all indexable public routes + published blog posts (excludes /admin and /account)
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const origin = getSafeRequestOrigin(req);
    try {
      const seo = await getLiveSeoRuntime();
      const xml = buildSitemapXml(origin, undefined, seo.publishedBlogPosts);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).send(xml);
    } catch {
      const xml = buildSitemapXml(origin);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).send(xml);
    }
  });

  // Dynamic ads.txt backed by admin-editable siteSettings/seo with static dist/public fallback
  app.get('/ads.txt', async (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const readStaticAdsTxt = (): string => {
      for (const candidate of [
        path.resolve(__dirname, 'dist', 'ads.txt'),
        path.resolve(__dirname, 'public', 'ads.txt'),
      ]) {
        try {
          if (fs.existsSync(candidate)) {
            const content = fs.readFileSync(candidate, 'utf8').trim();
            if (content) return content;
          }
        } catch {
          // ignore read error and try next fallback
        }
      }
      return '';
    };

    try {
      const seo = await getLiveSeoRuntime();
      const body = (seo.adsTxt || '').trim() || readStaticAdsTxt();
      if (!body) {
        res.setHeader('Cache-Control', 'no-cache');
        res.status(404).send('# ads.txt is not configured yet. Add your AdSense line in /admin -> Snippets & SEO.\n');
        return;
      }
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.status(200).send(`${body}\n`);
    } catch {
      const fallback = readStaticAdsTxt();
      if (fallback) {
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.status(200).send(`${fallback}\n`);
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.status(404).send('# ads.txt is not configured yet.\n');
    }
  });

  // Protected Admin API: Immediately refresh server-side robots.txt, ads.txt, settings, and <head> cache
  app.post('/api/seo-cache/refresh', async (req: Request, res: Response) => {
    const limit = adminApiRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const adminUser = await verifyAdminIdToken(req.headers.authorization);
    if (!adminUser) {
      res.status(401).json({ ok: false, error: 'Verified admin authentication required.' });
      return;
    }
    invalidateSeoRuntimeCache();
    res.status(200).json({ ok: true });
  });

  // Assistant capabilities metadata
  app.get('/api/assistant/status', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      chatModels: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
      liveModel: 'gemini-3.8-live',
    });
  });

  // Multi-turn Gemini Chatbot (Server-Sent Events streaming, rate-limited per IP)
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const limit = chatRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: 'You are sending messages too quickly. Please wait a few seconds and try again.',
      });
      return;
    }

    const parsed = parseChatRequestBody(req.body);
    if (parsed.messages.length === 0) {
      res.status(400).json({ ok: false, error: 'Please enter a message to start chatting.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientDisconnected = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!clientDisconnected && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      await streamScooterChat(parsed, (delta) => {
        writeEvent({ delta });
      });
      writeEvent({ done: true, model: parsed.model });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      writeEvent({ error: formatGeminiErrorMessage(rawMessage) });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Protected Admin API: Trigger confirmation email via mock mail service
  app.post('/api/send-confirmation', async (req: Request, res: Response) => {
    const limit = adminApiRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const adminUser = await verifyAdminIdToken(req.headers.authorization);
    if (!adminUser) {
      res.status(401).json({
        ok: false,
        error: 'Verified admin authentication is required to send confirmation emails.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const bookingId = cleanString(body.bookingId, 128);
    const referenceId = cleanString(body.referenceId, 32);
    const toEmail = cleanString(body.toEmail, 120);
    const riderName = cleanString(body.riderName, 100);
    const subject = cleanString(body.subject, 180);
    const textBody = cleanString(body.textBody, 4000);

    if (!bookingId || !/^[a-zA-Z0-9_-]+$/.test(bookingId)) {
      res.status(400).json({ ok: false, error: 'Valid bookingId is required.' });
      return;
    }
    if (!referenceId || !isValidEmail(toEmail) || !subject || !textBody) {
      res.status(400).json({
        ok: false,
        error: 'Valid referenceId, recipient email, subject, and message body are required.',
      });
      return;
    }

    const messageId = `mock-rcs-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const acceptedAt = new Date().toISOString();

    const record: MockMailDeliveryRecord = {
      messageId,
      provider: 'mock-mail-service',
      status: 'sent',
      bookingId,
      referenceId,
      toEmail,
      riderName: riderName || 'Customer',
      subject,
      textBody,
      sentByEmail: adminUser.email,
      acceptedAt,
    };

    mockMailOutbox.unshift(record);
    if (mockMailOutbox.length > MAX_OUTBOX_ITEMS) {
      mockMailOutbox.length = MAX_OUTBOX_ITEMS;
    }

    console.info(
      `[MockMailService] Accepted confirmation email ${messageId} -> ${toEmail} (${referenceId})`,
    );

    res.status(200).json({
      ok: true,
      provider: record.provider,
      status: record.status,
      messageId: record.messageId,
      acceptedAt: record.acceptedAt,
      to: record.toEmail,
      subject: record.subject,
    });
  });

  // Protected Admin API: Inspect recent mock mail deliveries
  app.get('/api/mail-outbox', async (req: Request, res: Response) => {
    const limit = adminApiRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const adminUser = await verifyAdminIdToken(req.headers.authorization);
    if (!adminUser) {
      res.status(401).json({ ok: false, error: 'Verified admin authentication required.' });
      return;
    }

    res.status(200).json({
      ok: true,
      provider: 'mock-mail-service',
      items: mockMailOutbox.slice(0, 25),
    });
  });

  const httpServer = http.createServer(app);
  attachLiveVoiceWebSocket(httpServer);

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next) => {
      if (
        req.path.startsWith('/api/') ||
        req.path.startsWith('/assets/') ||
        /\.[a-zA-Z0-9]{1,8}$/.test(req.path)
      ) {
        next();
        return;
      }
      try {
        const templatePath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(templatePath, 'utf8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        const origin = getSafeRequestOrigin(req);
        const seo = await getLiveSeoRuntime();
        html = applyRouteSeoToHtml(
          html,
          req.path,
          origin,
          seo.siteSettings,
          seo.services,
          seo.publishedBlogPosts,
        );
        html = injectBootstrapIntoHtml(html, {
          siteSettings: seo.siteSettings,
          services: seo.services,
          fromFirestore: seo.fromFirestore,
        });
        html = injectHeadHtmlIntoTemplate(
          html,
          isAdminRequestPath(req.path) ? [] : seo.headFragments,
        );
        res
          .status(200)
          .set({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
          })
          .send(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'API endpoint not found.' });
        return;
      }
      if (req.path.startsWith('/assets/') || /\.[a-zA-Z0-9]{1,8}$/.test(req.path)) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }
      const indexPath = path.join(distDir, 'index.html');
      try {
        let html = fs.readFileSync(indexPath, 'utf8');
        const origin = getSafeRequestOrigin(req);
        const seo = await getLiveSeoRuntime();
        html = applyRouteSeoToHtml(
          html,
          req.path,
          origin,
          seo.siteSettings,
          seo.services,
          seo.publishedBlogPosts,
        );
        html = injectBootstrapIntoHtml(html, {
          siteSettings: seo.siteSettings,
          services: seo.services,
          fromFirestore: seo.fromFirestore,
        });
        html = injectHeadHtmlIntoTemplate(
          html,
          isAdminRequestPath(req.path) ? [] : seo.headFragments,
        );
        res
          .status(200)
          .set({
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
          })
          .send(html);
      } catch {
        res.sendFile(indexPath);
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.info(`Rain City Scooter server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
