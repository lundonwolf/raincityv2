import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {listServerImageAssets} from './server/serverAssets';
import {getLiveSeoRuntime} from './server/seoRuntime';
import {DEFAULT_ROBOTS_TXT, injectHeadHtmlIntoTemplate} from './src/utils/seoVerification';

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
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            try {
              const assets = listServerImageAssets(__dirname);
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
          const distDir = path.resolve(__dirname, 'dist');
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
        '@': path.resolve(__dirname, '.'),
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
