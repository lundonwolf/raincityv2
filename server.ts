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
import {
  verifyFirebaseAdminRequest,
  type AdminVerificationResult,
} from './server/firebaseTokenAuth';
import { ChunkedUploadStore } from './server/chunkedImageUpload';
import { loadAndResolveGeminiEnv } from './server/geminiEnv';
import {
  getImageContentTypeFromPath,
  getStaticAssetContentTypeFromPath,
  listServerImageAssets,
  listServerPdfAssets,
  resolveSafeFileInDirectory,
  resolveSafePdfInDirectory,
} from './server/serverAssets';
import { resolveSafeOrigin, SlidingWindowRateLimiter } from './server/securityGuards';
import { getLiveSeoRuntime, invalidateSeoRuntimeCache } from './server/seoRuntime';
import { parseShopAgentRequestBody, runShopAgentTurn } from './server/shopAgent';
import { formatGeminiErrorMessage } from './src/utils/assistantUtils';
import { injectBootstrapIntoHtml } from './src/utils/bootstrapState';
import { detectImageMagicType, MAX_HERO_UPLOAD_BYTES } from './src/utils/heroImage';
import { applyRouteSeoToHtml, buildSitemapXml } from './src/utils/seoMetadata';
import {
  DEFAULT_ROBOTS_TXT,
  injectHeadHtmlIntoTemplate,
  isAdminRequestPath,
} from './src/utils/seoVerification';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

loadAndResolveGeminiEnv({ rootDirs: [__dirname, process.cwd()] });

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ADMIN_ALLOWLIST = new Set([
  'ian@raincityscooter.com',
  'iglenn@raincityscooter.com',
  'lundonwolf@gmail.com',
]);
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
}

const chatRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 20,
  windowMs: 60_000,
});

const adminApiRateLimiter = new SlidingWindowRateLimiter({
  maxRequests: 180,
  windowMs: 60_000,
});

const chunkedUploadStore = new ChunkedUploadStore();

function readFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function verifyAdminRequest(
  req: Request,
  bodyToken?: unknown,
): Promise<AdminVerificationResult> {
  const cfg = readFirebaseAppletConfig();
  return verifyFirebaseAdminRequest(req.headers, {
    projectId: typeof cfg.projectId === 'string' ? cfg.projectId : '',
    apiKey: typeof cfg.apiKey === 'string' ? cfg.apiKey : '',
    databaseId: typeof cfg.firestoreDatabaseId === 'string' ? cfg.firestoreDatabaseId : '(default)',
    adminAllowlist: ADMIN_ALLOWLIST,
    bodyToken,
  });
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

  // Protected Admin API: Upload a custom site or blog photo (JPEG, PNG, or WebP up to 5 MB).
  // Mounted BEFORE the global 64kb JSON parser so proxy-safe JSON base64 uploads (up to 10 MB encoded)
  // AND raw binary image uploads are both supported cleanly.
  const uploadJsonParser = express.json({ limit: '10mb' });
  const uploadRawParser = express.raw({
    type: ['image/*', 'application/octet-stream'],
    limit: MAX_HERO_UPLOAD_BYTES,
  });

  app.post(
    '/api/admin/upload-hero-image',
    (req: Request, res: Response, next: NextFunction) => {
      const contentType = (req.headers['content-type'] || '').toLowerCase();
      const parser = contentType.includes('application/json') ? uploadJsonParser : uploadRawParser;
      parser(req, res, (err: unknown) => {
        if (err) {
          const status =
            typeof err === 'object' && err !== null && 'status' in err && Number((err as { status?: unknown }).status) === 413
              ? 413
              : 400;
          res.status(status).json({
            ok: false,
            code: status === 413 ? 'too_large' : 'invalid_payload',
            error:
              status === 413
                ? 'Photo is too large (max 5 MB). Please choose a smaller image.'
                : 'Could not read the uploaded image payload. Please try again.',
          });
          return;
        }
        next();
      });
    },
    async (req: Request, res: Response) => {
      const limit = adminApiRateLimiter.check(getRequestClientIp(req));
      if (!limit.allowed) {
        res.setHeader('Retry-After', String(limit.retryAfterSeconds));
        res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
        return;
      }

      const isJsonBody =
        req.body !== null &&
        typeof req.body === 'object' &&
        !Buffer.isBuffer(req.body);
      const bodyToken = isJsonBody ? (req.body as { idToken?: unknown }).idToken : undefined;

      const authResult = await verifyAdminRequest(req, bodyToken);
      if (!authResult.ok) {
        res.status(authResult.status).json({
          ok: false,
          code: authResult.code,
          error: authResult.error,
        });
        return;
      }

      let imageBuffer: Buffer | null = null;
      if (Buffer.isBuffer(req.body)) {
        imageBuffer = req.body;
      } else if (isJsonBody) {
        const jsonBody = req.body as {
          imageBase64?: unknown;
          uploadId?: unknown;
          chunkIndex?: unknown;
          totalChunks?: unknown;
          chunkBase64?: unknown;
        };

        if (typeof jsonBody.uploadId === 'string' && typeof jsonBody.chunkBase64 === 'string') {
          const cleanedChunk = jsonBody.chunkBase64.trim();
          const chunkBuffer = cleanedChunk ? Buffer.from(cleanedChunk, 'base64') : Buffer.alloc(0);
          const chunkResult = chunkedUploadStore.addChunk({
            ownerUid: authResult.user.uid,
            uploadId: jsonBody.uploadId.trim(),
            chunkIndex: Number(jsonBody.chunkIndex),
            totalChunks: Number(jsonBody.totalChunks),
            chunkBuffer,
          });
          if (!chunkResult.ok) {
            res.status(chunkResult.status).json({
              ok: false,
              code: chunkResult.code,
              error: chunkResult.error,
            });
            return;
          }
          if (!chunkResult.complete) {
            res.status(200).json({
              ok: true,
              partial: true,
              receivedCount: chunkResult.receivedCount,
              totalChunks: chunkResult.totalChunks,
            });
            return;
          }
          imageBuffer = chunkResult.buffer;
        } else if (typeof jsonBody.imageBase64 === 'string' && jsonBody.imageBase64.trim().length > 0) {
          const cleaned = jsonBody.imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
          imageBuffer = Buffer.from(cleaned, 'base64');
        }
      }

      if (!imageBuffer || imageBuffer.length === 0) {
        res.status(400).json({
          ok: false,
          code: 'empty_image',
          error: 'No image data was received by the server. Please select the photo again.',
        });
        return;
      }

      if (imageBuffer.length > MAX_HERO_UPLOAD_BYTES) {
        res.status(413).json({
          ok: false,
          code: 'too_large',
          error: 'Image file must be 5 MB or smaller.',
        });
        return;
      }

      const detected = detectImageMagicType(new Uint8Array(imageBuffer));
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
        fs.writeFileSync(destPath, imageBuffer);
        res.status(200).json({
          ok: true,
          url: `/uploads/${filename}`,
          mimeType: detected.mime,
          bytes: imageBuffer.length,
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

  app.use('/api/admin/agent', express.json({ limit: '192kb' }));
  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, mailProvider: 'gmail-oauth' });
  });

  // Live server asset image listing (scans public/assets, dist/assets, uploads, and src/assets/images)
  const handleServerAssetsManifest = (req: Request, res: Response) => {
    const limit = adminApiRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }
    const assets = listServerImageAssets(__dirname);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      assets,
      folders: ['public/assets', 'dist/assets', 'uploads'],
    });
  };
  app.get('/api/server-assets', handleServerAssetsManifest);
  app.get('/assets-manifest.json', handleServerAssetsManifest);

  // Live server PDF listing (scans public/assets, dist/assets, public/pdfs, public/docs, and uploads)
  const handleServerPdfsManifest = (req: Request, res: Response) => {
    const limit = adminApiRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }
    const pdfs = listServerPdfAssets(__dirname);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ok: true,
      pdfs,
      folders: ['public/assets', 'public/pdfs', 'public/docs', 'uploads'],
    });
  };
  app.get('/api/server-pdfs', handleServerPdfsManifest);
  app.get('/pdfs-manifest.json', handleServerPdfsManifest);

  const isViteModuleQuery = (req: Request): boolean => {
    const dest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
    if (dest === 'script' || dest === 'worker' || dest === 'sharedworker') {
      return true;
    }
    return (
      'import' in req.query ||
      'url' in req.query ||
      'raw' in req.query ||
      'inline' in req.query
    );
  };

  // Safe static serving for images and PDFs dropped into public/assets/ or dist/assets/ on the server
  app.use('/assets', (req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || isViteModuleQuery(req)) {
      next();
      return;
    }
    let rawSubpath = '';
    try {
      rawSubpath = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    } catch {
      res.status(400).end();
      return;
    }
    const contentType = getStaticAssetContentTypeFromPath(rawSubpath);
    if (!contentType) {
      // Let Vite / dist static middleware handle JS/CSS/font bundles
      next();
      return;
    }

    const publicAssetsDir = path.resolve(__dirname, 'public', 'assets');
    const distAssetsDir = path.resolve(__dirname, 'dist', 'assets');
    const isPdf = contentType === 'application/pdf';
    const resolved = isPdf
      ? resolveSafePdfInDirectory(publicAssetsDir, rawSubpath) ||
        resolveSafePdfInDirectory(distAssetsDir, rawSubpath)
      : resolveSafeFileInDirectory(publicAssetsDir, rawSubpath) ||
        resolveSafeFileInDirectory(distAssetsDir, rawSubpath);

    if (!resolved) {
      next();
      return;
    }

    res.setHeader('Content-Type', contentType);
    if (isPdf) {
      const safeDownloadName = path.basename(resolved).replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Disposition', `inline; filename="${safeDownloadName}"`);
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolved);
  });

  // Safe static serving for PDFs placed in public/pdfs/ or public/docs/ (or dist equivalents)
  for (const pdfFolder of ['pdfs', 'docs'] as const) {
    app.use(`/${pdfFolder}`, (req: Request, res: Response, next: NextFunction) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || isViteModuleQuery(req)) {
        next();
        return;
      }
      let rawSubpath = '';
      try {
        rawSubpath = decodeURIComponent(req.path || '').replace(/^\/+/, '');
      } catch {
        res.status(400).end();
        return;
      }
      if (getStaticAssetContentTypeFromPath(rawSubpath) !== 'application/pdf') {
        next();
        return;
      }
      const publicDir = path.resolve(__dirname, 'public', pdfFolder);
      const distDirPath = path.resolve(__dirname, 'dist', pdfFolder);
      const resolved =
        resolveSafePdfInDirectory(publicDir, rawSubpath) ||
        resolveSafePdfInDirectory(distDirPath, rawSubpath);
      if (!resolved) {
        next();
        return;
      }
      const safeDownloadName = path.basename(resolved).replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${safeDownloadName}"`);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(resolved);
    });
  }

  // Safe static serving for built-in workshop images in production (when Vite middleware is not active)
  app.use('/src/assets/images', (req: Request, res: Response, next: NextFunction) => {
    if ((req.method !== 'GET' && req.method !== 'HEAD') || isViteModuleQuery(req)) {
      next();
      return;
    }
    let rawSubpath = '';
    try {
      rawSubpath = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    } catch {
      res.status(400).end();
      return;
    }
    const contentType = getImageContentTypeFromPath(rawSubpath);
    if (!contentType) {
      next();
      return;
    }
    const workshopImagesDir = path.resolve(__dirname, 'src', 'assets', 'images');
    const resolved = resolveSafeFileInDirectory(workshopImagesDir, rawSubpath);
    if (!resolved) {
      next();
      return;
    }
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  // Safe static serving for admin-uploaded or server-dropped photos and PDFs inside uploads/ (supports subfolders)
  app.use('/uploads', (req: Request, res: Response) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(405).end();
      return;
    }
    let rawSubpath = '';
    try {
      rawSubpath = decodeURIComponent(req.path || '').replace(/^\/+/, '');
    } catch {
      res.status(400).end();
      return;
    }
    const contentType = getStaticAssetContentTypeFromPath(rawSubpath);
    if (!contentType) {
      res.status(404).end();
      return;
    }
    const isPdf = contentType === 'application/pdf';
    const targetPath = isPdf
      ? resolveSafePdfInDirectory(UPLOADS_DIR, rawSubpath)
      : resolveSafeFileInDirectory(UPLOADS_DIR, rawSubpath);
    if (!targetPath) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', contentType);
    if (isPdf) {
      const safeDownloadName = path.basename(targetPath).replace(/[^a-zA-Z0-9._-]/g, '_');
      res.setHeader('Content-Disposition', `inline; filename="${safeDownloadName}"`);
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(targetPath);
  });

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

    const bodyToken =
      req.body && typeof req.body === 'object'
        ? (req.body as { idToken?: unknown }).idToken
        : undefined;
    const authResult = await verifyAdminRequest(req, bodyToken);
    if (!authResult.ok) {
      res.status(authResult.status).json({
        ok: false,
        code: authResult.code,
        error: authResult.error,
      });
      return;
    }
    invalidateSeoRuntimeCache();
    res.status(200).json({ ok: true });
  });

  // Protected Admin Shop Agent: Researches & publishes scooter user manuals/guides and manages active customer bookings/jobs
  app.post('/api/admin/agent', async (req: Request, res: Response) => {
    const limit = adminApiRateLimiter.check(getRequestClientIp(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const bodyToken =
      req.body && typeof req.body === 'object'
        ? (req.body as { idToken?: unknown }).idToken
        : undefined;
    const authResult = await verifyAdminRequest(req, bodyToken);
    if (!authResult.ok) {
      res.status(authResult.status).json({
        ok: false,
        code: authResult.code,
        error: authResult.error,
      });
      return;
    }

    const parsed = parseShopAgentRequestBody(req.body);
    if (!parsed.prompt && !parsed.continuation) {
      res.status(400).json({
        ok: false,
        error: 'Enter an instruction or scooter model for the Shop Agent.',
      });
      return;
    }

    try {
      const serverPdfs = listServerPdfAssets(__dirname);
      let businessName = 'Rain City Scooter';
      try {
        const seo = await getLiveSeoRuntime();
        if (seo.siteSettings.businessName?.trim()) {
          businessName = seo.siteSettings.businessName.trim();
        }
      } catch {
        // Use default businessName if runtime cache is cold
      }

      const agentResponse = await runShopAgentTurn({
        request: parsed,
        businessName,
        serverPdfs,
      });

      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({
        ...agentResponse,
        serverPdfs,
      });
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      res.status(502).json({
        ok: false,
        error: formatGeminiErrorMessage(rawMessage),
      });
    }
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
