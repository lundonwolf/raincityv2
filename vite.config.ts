import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {defineConfig, loadEnv} from 'vite';
import {listServerImageAssets, listServerPdfAssets} from './server/serverAssets.ts';
import {getLiveSeoRuntime} from './server/seoRuntime.ts';
import {DEFAULT_ROBOTS_TXT, injectHeadHtmlIntoTemplate} from './src/utils/seoVerification.ts';

const ROOT_DIR = import.meta.dirname;
const SAFE_IMAGE_EXT_REGEX = /\.(?:jpg|jpeg|png|webp|gif|avif)$/i;

function getWorkshopImageFilenames(): string[] {
  const dir = path.resolve(ROOT_DIR, 'src/assets/images');
  if (!fs.existsSync(dir)) return [];
  try {
    return fs
      .readdirSync(dir)
      .filter((name) => !name.startsWith('.') && SAFE_IMAGE_EXT_REGEX.test(name))
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const mapsApiKey =
    env.VITE_GOOGLE_MAPS_API_KEY ||
    env.GOOGLE_MAPS_API_KEY ||
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    '';

  return {
    define: {
      'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(mapsApiKey),
      __BUNDLED_WORKSHOP_IMAGES__: JSON.stringify(getWorkshopImageFilenames()),
    },
    build: {
      chunkSizeWarningLimit: 700,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-firebase',
                test: /node_modules[\\/](firebase|@firebase)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-charts',
                test: /node_modules[\\/](recharts|d3-|victory-vendor)[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-motion',
                test: /node_modules[\\/](motion|framer-motion)[\\/]/,
                priority: 15,
              },
              {
                name: 'vendor-maps',
                test: /node_modules[\\/]@vis\.gl[\\/]/,
                priority: 12,
              },
              {
                name: 'vendor-icons',
                test: /node_modules[\\/]lucide-react[\\/]/,
                priority: 10,
              },
              {
                name: 'app-admin-site',
                test: /src[\\/]components[\\/](AdminSiteEditor|AdminThemeStudio|AdminTypographyPicker|AdminCodeSnippets|ServerAssetPicker)/,
                priority: 9,
              },
              {
                name: 'app-admin-blog',
                test: /src[\\/]components[\\/](AdminBlogPanel|AdminErrorCodesPanel|AdminPSettingsPanel|BlogEditorToolbar|ServerPdfPicker)/,
                priority: 9,
              },
              {
                name: 'app-admin-agent',
                test: /src[\\/](components[\\/]AdminAgentPanel|services[\\/]shopAgentClient|utils[\\/]shopAgentUtils)/,
                priority: 9,
              },
              {
                name: 'app-admin-core',
                test: /src[\\/](pages[\\/]AdminPage|components[\\/]Admin)/,
                priority: 8,
              },
              {
                name: 'app-knowledge-db',
                test: /src[\\/](pages[\\/]BlogPage|utils[\\/](errorCodeDb|pSettingsDb|blogUtils))/,
                priority: 6,
              },
            ],
          },
        },
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            try {
              const assets = listServerImageAssets(ROOT_DIR);
              fs.writeFileSync(
                path.join(distDir, 'assets-manifest.json'),
                JSON.stringify(
                  {
                    ok: true,
                    generatedAt: new Date().toISOString(),
                    assets,
                    folders: ['public/assets', 'dist/assets', 'uploads'],
                  },
                  null,
                  2,
                ),
                'utf8',
              );
              const pdfs = listServerPdfAssets(ROOT_DIR);
              fs.writeFileSync(
                path.join(distDir, 'pdfs-manifest.json'),
                JSON.stringify(
                  {
                    ok: true,
                    generatedAt: new Date().toISOString(),
                    pdfs,
                    folders: ['public/assets', 'public/pdfs', 'public/docs', 'uploads'],
                  },
                  null,
                  2,
                ),
                'utf8',
              );
            } catch {
              // Non-fatal: keep build succeeding even if manifest generation fails
            }
          }
        },
      },
      // Bakes live Firestore <head> verification tags, enabled <head> code snippets,
      // robots.txt, and ads.txt directly into dist/ so static Nginx deployments serve them
      // identically to server.ts SSR for Google AdSense, Search Console, and Analytics crawlers.
      {
        name: 'sync-live-seo-to-dist',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error) return;
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const distIndex = path.join(distDir, 'index.html');
          if (!fs.existsSync(distIndex)) return;
          try {
            const seo = await getLiveSeoRuntime();
            if (seo.headFragments.length > 0) {
              const currentHtml = fs.readFileSync(distIndex, 'utf8');
              const updatedHtml = injectHeadHtmlIntoTemplate(currentHtml, seo.headFragments);
              fs.writeFileSync(distIndex, updatedHtml, 'utf8');
            }
            const robotsBody = (seo.robotsTxt || DEFAULT_ROBOTS_TXT).trim();
            const robotsWithSitemap = /^\s*sitemap\s*:/im.test(robotsBody)
              ? `${robotsBody}\n`
              : `${robotsBody}\n\nSitemap: https://raincityscooter.com/sitemap.xml\n`;
            fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsWithSitemap, 'utf8');
            if (seo.adsTxt) {
              fs.writeFileSync(path.join(distDir, 'ads.txt'), `${seo.adsTxt.trim()}\n`, 'utf8');
            }
          } catch {
            // Keep static public/ and index.html fallback assets intact if offline during build
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
