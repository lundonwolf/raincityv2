import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildManualServerAssetOption,
  mergeServerAssets,
  parseDirectoryIndexHtml,
  parseServerAssetJsonResponse,
  type ServerAssetOption,
} from './serverAssetCatalog';

test('parseServerAssetJsonResponse rejects SPA HTML 200 responses and accepts valid JSON catalogs', () => {
  const spaHtml = '<!doctype html><html lang="en"><body><div id="root"></div></body></html>';
  assert.equal(parseServerAssetJsonResponse('text/html; charset=utf-8', spaHtml), null);
  assert.equal(parseServerAssetJsonResponse(null, spaHtml), null);
  assert.equal(parseServerAssetJsonResponse('application/json', '{"ok":false,"error":"nope"}'), null);

  const validJson = JSON.stringify({
    ok: true,
    assets: [
      {
        url: '/assets/hero-custom.jpg',
        name: 'hero-custom.jpg',
        folder: 'assets',
        folderLabel: '/assets',
        sizeBytes: 12345,
        updatedAtIso: '2026-12-13T10:00:00.000Z',
      },
      {
        url: '/assets/../secret.jpg',
        name: 'secret.jpg',
        folder: 'assets',
        folderLabel: '/assets',
        sizeBytes: 100,
        updatedAtIso: '2026-12-13T10:00:00.000Z',
      },
    ],
  });
  const parsed = parseServerAssetJsonResponse('application/json; charset=utf-8', validJson);
  assert.ok(parsed);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].url, '/assets/hero-custom.jpg');
});

test('parseDirectoryIndexHtml parses Nginx autoindex links while ignoring SPA HTML, SVGs, and Vite hashes', () => {
  const spaHtml = '<!doctype html><html><body><div id="root"></div><a href="hero.jpg">x</a></body></html>';
  assert.deepEqual(parseDirectoryIndexHtml(spaHtml, 'assets'), []);

  const nginxIndex = `
    <html><head><title>Index of /assets/</title></head><body>
    <a href="../">../</a>
    <a href="shop-van.jpg">shop-van.jpg</a>
    <a href="index-B3k9Lm2a.jpg">index-B3k9Lm2a.jpg</a>
    <a href="vector.svg">vector.svg</a>
    <a href="https://evil.example/a.jpg">evil</a>
    <a href="/assets/battery_pack.webp">battery_pack.webp</a>
    </body></html>
  `;
  const found = parseDirectoryIndexHtml(nginxIndex, 'assets');
  assert.deepEqual(
    found.map((item) => item.url),
    ['/assets/shop-van.jpg', '/assets/battery_pack.webp'],
  );
});

test('buildManualServerAssetOption normalizes folder prefixes and blocks traversal or invalid names', () => {
  const fromBare = buildManualServerAssetOption('assets', 'segway-gt2.jpg');
  assert.equal(fromBare.ok, true);
  if (fromBare.ok) {
    assert.equal(fromBare.asset.url, '/assets/segway-gt2.jpg');
    assert.equal(fromBare.asset.name, 'segway-gt2.jpg');
  }

  const fromPublicPath = buildManualServerAssetOption('assets', 'public/assets/jobs/brake.png');
  assert.equal(fromPublicPath.ok, true);
  if (fromPublicPath.ok) {
    assert.equal(fromPublicPath.asset.url, '/assets/jobs/brake.png');
    assert.equal(fromPublicPath.asset.folder, 'assets');
  }

  const fromUploadsPath = buildManualServerAssetOption('assets', '/uploads/customer_job.webp');
  assert.equal(fromUploadsPath.ok, true);
  if (fromUploadsPath.ok) {
    assert.equal(fromUploadsPath.asset.url, '/uploads/customer_job.webp');
    assert.equal(fromUploadsPath.asset.folder, 'uploads');
  }

  assert.equal(buildManualServerAssetOption('assets', '../secret.jpg').ok, false);
  assert.equal(buildManualServerAssetOption('assets', 'script.svg').ok, false);
  assert.equal(buildManualServerAssetOption('assets', 'my photo with spaces.jpg').ok, false);
});

test('mergeServerAssets deduplicates by URL and sorts custom /assets before Built-in', () => {
  const builtIn: ServerAssetOption = {
    url: '/src/assets/images/hero_scooter_cockpit_1795691529007.jpg',
    name: 'hero_scooter_cockpit_1795691529007.jpg',
    folder: 'workshop',
    folderLabel: 'Built-in',
    sizeBytes: 5000,
    updatedAtIso: '2026-12-13T12:00:00.000Z',
  };
  const custom: ServerAssetOption = {
    url: '/assets/my-van.jpg',
    name: 'my-van.jpg',
    folder: 'assets',
    folderLabel: '/assets',
    sizeBytes: 0,
    updatedAtIso: '2026-12-13T09:00:00.000Z',
    savedManually: true,
  };
  const customWithSize: ServerAssetOption = {
    ...custom,
    sizeBytes: 42000,
    savedManually: false,
  };

  const merged = mergeServerAssets([builtIn, custom], [customWithSize]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].url, '/assets/my-van.jpg');
  assert.equal(merged[0].sizeBytes, 42000);
  assert.equal(merged[0].savedManually, true);
  assert.equal(merged[1].folder, 'workshop');
});
