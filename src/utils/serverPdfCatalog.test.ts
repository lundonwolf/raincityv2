import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildManualServerPdfOption,
  clampPdfEmbedHeight,
  isPdfOrDriveManualUrl,
  mergeServerPdfs,
  parsePdfDirectoryIndexHtml,
  parseSafePdfEmbed,
  parseServerPdfJsonResponse,
  sanitizeBlogPdfUrl,
  type ServerPdfOption,
} from './serverPdfCatalog';

test('sanitizeBlogPdfUrl allows safe server PDF paths and https URLs while blocking unsafe schemes and traversal', () => {
  assert.equal(sanitizeBlogPdfUrl('/assets/ninebot-g30-manual.pdf'), '/assets/ninebot-g30-manual.pdf');
  assert.equal(sanitizeBlogPdfUrl('/assets/manuals/apollo_city.PDF'), '/assets/manuals/apollo_city.PDF');
  assert.equal(sanitizeBlogPdfUrl('/pdfs/wiring-diagram.pdf'), '/pdfs/wiring-diagram.pdf');
  assert.equal(sanitizeBlogPdfUrl('/docs/torque-chart.pdf'), '/docs/torque-chart.pdf');
  assert.equal(sanitizeBlogPdfUrl('/uploads/service-sheet.pdf'), '/uploads/service-sheet.pdf');
  assert.equal(
    sanitizeBlogPdfUrl('https://service.segway.com/manuals/max-g30.pdf'),
    'https://service.segway.com/manuals/max-g30.pdf',
  );

  // Blocked cases
  assert.equal(sanitizeBlogPdfUrl('/assets/../secret.pdf'), '');
  assert.equal(sanitizeBlogPdfUrl('/assets/.hidden.pdf'), '');
  assert.equal(sanitizeBlogPdfUrl('/assets/script.html'), '');
  assert.equal(sanitizeBlogPdfUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeBlogPdfUrl('data:application/pdf;base64,JVBERi0x'), '');
  assert.equal(sanitizeBlogPdfUrl('file:///etc/passwd.pdf'), '');
  assert.equal(sanitizeBlogPdfUrl('//evil.example/doc.pdf'), '');
});

test('parseSafePdfEmbed handles local PDFs, external PDFs, Google Drive share links, and clamps height', () => {
  const local = parseSafePdfEmbed('/assets/g30-wiring-diagram.pdf');
  assert.ok(local);
  assert.equal(local.provider, 'direct');
  assert.equal(local.embedUrl, '/assets/g30-wiring-diagram.pdf#view=FitH');
  assert.equal(local.downloadUrl, '/assets/g30-wiring-diagram.pdf');
  assert.equal(local.title, 'g30 wiring diagram');
  assert.equal(local.height, 640);

  const custom = parseSafePdfEmbed('/uploads/manual.pdf', 'Apollo City Manual', 9999);
  assert.ok(custom);
  assert.equal(custom.title, 'Apollo City Manual');
  assert.equal(custom.height, 1200);
  assert.equal(clampPdfEmbedHeight(100), 320);

  const drive = parseSafePdfEmbed(
    'https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view?usp=sharing',
    'Dualtron Wiring Schematic',
    760,
  );
  assert.ok(drive);
  assert.equal(drive.provider, 'google-drive');
  assert.equal(
    drive.embedUrl,
    'https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/preview',
  );
  assert.equal(
    drive.downloadUrl,
    'https://drive.google.com/uc?export=download&id=1aBcDeFgHiJkLmNoPqRsTuVwXyZ',
  );
  assert.equal(drive.height, 760);

  assert.equal(isPdfOrDriveManualUrl('/assets/manual.pdf'), true);
  assert.equal(isPdfOrDriveManualUrl('https://drive.google.com/file/d/1aBcDeFgHiJkLmNoPqRsTuVwXyZ/view'), true);
  assert.equal(isPdfOrDriveManualUrl('https://example.com/support-page'), false);
  assert.equal(parseSafePdfEmbed('javascript:alert(1)'), null);
});

test('parseServerPdfJsonResponse rejects SPA HTML responses and keeps only safe PDFs', () => {
  const spaHtml = '<!doctype html><html><body><div id="root"></div></body></html>';
  assert.equal(parseServerPdfJsonResponse('text/html; charset=utf-8', spaHtml), null);

  const validJson = JSON.stringify({
    ok: true,
    pdfs: [
      {
        url: '/assets/g30-manual.pdf',
        name: 'g30-manual.pdf',
        folder: 'assets',
        folderLabel: '/assets',
        sizeBytes: 120400,
        updatedAtIso: '2026-12-14T10:00:00.000Z',
      },
      {
        url: '/assets/not-a-pdf.jpg',
        name: 'not-a-pdf.jpg',
        folder: 'assets',
        folderLabel: '/assets',
        sizeBytes: 500,
        updatedAtIso: '2026-12-14T10:00:00.000Z',
      },
    ],
  });
  const parsed = parseServerPdfJsonResponse('application/json', validJson);
  assert.ok(parsed);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].url, '/assets/g30-manual.pdf');
});

test('parsePdfDirectoryIndexHtml and buildManualServerPdfOption normalize paths cleanly', () => {
  const nginxHtml = `
    <html><body>
      <a href="../">../</a>
      <a href="ninebot_g2_manual.pdf">ninebot_g2_manual.pdf</a>
      <a href="hero.jpg">hero.jpg</a>
      <a href="/assets/torque-spec.pdf">torque-spec.pdf</a>
    </body></html>
  `;
  const listed = parsePdfDirectoryIndexHtml(nginxHtml, 'assets');
  assert.deepEqual(
    listed.map((p) => p.url),
    ['/assets/ninebot_g2_manual.pdf', '/assets/torque-spec.pdf'],
  );

  const manual = buildManualServerPdfOption('assets', 'public/assets/manuals/vsett-10.pdf');
  assert.equal(manual.ok, true);
  if (manual.ok) {
    assert.equal(manual.pdf.url, '/assets/manuals/vsett-10.pdf');
    assert.equal(manual.pdf.folder, 'assets');
  }

  assert.equal(buildManualServerPdfOption('assets', 'photo.jpg').ok, false);
  assert.equal(buildManualServerPdfOption('assets', '../secret.pdf').ok, false);
  assert.equal(buildManualServerPdfOption('assets', 'my file with spaces.pdf').ok, false);
});

test('mergeServerPdfs deduplicates by URL and sorts /assets ahead of /pdfs and /uploads', () => {
  const uploadPdf: ServerPdfOption = {
    url: '/uploads/customer-spec.pdf',
    name: 'customer-spec.pdf',
    folder: 'uploads',
    folderLabel: '/uploads',
    sizeBytes: 4000,
    updatedAtIso: '2026-12-14T12:00:00.000Z',
  };
  const assetPdf: ServerPdfOption = {
    url: '/assets/g30-manual.pdf',
    name: 'g30-manual.pdf',
    folder: 'assets',
    folderLabel: '/assets',
    sizeBytes: 0,
    updatedAtIso: '2026-12-14T11:00:00.000Z',
    savedManually: true,
  };
  const assetPdfWithSize: ServerPdfOption = {
    ...assetPdf,
    sizeBytes: 512000,
    savedManually: false,
  };

  const merged = mergeServerPdfs([uploadPdf, assetPdf], [assetPdfWithSize]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].url, '/assets/g30-manual.pdf');
  assert.equal(merged[0].sizeBytes, 512000);
  assert.equal(merged[0].savedManually, true);
  assert.equal(merged[1].url, '/uploads/customer-spec.pdf');
});
