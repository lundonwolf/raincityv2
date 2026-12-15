import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getImageContentTypeFromPath,
  getStaticAssetContentTypeFromPath,
  isSafeAssetRelativePath,
  isSafePdfRelativePath,
  listServerImageAssets,
  listServerPdfAssets,
  resolveSafeFileInDirectory,
  resolveSafePdfInDirectory,
} from './serverAssets';

test('isSafeAssetRelativePath accepts safe image subpaths and blocks traversal, dotfiles, and SVG/HTML', () => {
  assert.equal(isSafeAssetRelativePath('my-scooter.jpg'), true);
  assert.equal(isSafeAssetRelativePath('photos/hero_01.webp'), true);
  assert.equal(isSafeAssetRelativePath('aistudio/image_123.png'), true);
  assert.equal(isSafeAssetRelativePath('../secret.jpg'), false);
  assert.equal(isSafeAssetRelativePath('photos/../../etc/passwd.jpg'), false);
  assert.equal(isSafeAssetRelativePath('.hidden.jpg'), false);
  assert.equal(isSafeAssetRelativePath('vector.svg'), false);
  assert.equal(isSafeAssetRelativePath('index.html'), false);
  assert.equal(isSafeAssetRelativePath('script.js'), false);
});

test('isSafePdfRelativePath accepts safe PDF subpaths and blocks traversal or non-PDF files', () => {
  assert.equal(isSafePdfRelativePath('ninebot-g30-manual.pdf'), true);
  assert.equal(isSafePdfRelativePath('manuals/apollo_city_2026.PDF'), true);
  assert.equal(isSafePdfRelativePath('../secret.pdf'), false);
  assert.equal(isSafePdfRelativePath('.hidden.pdf'), false);
  assert.equal(isSafePdfRelativePath('photo.jpg'), false);
  assert.equal(isSafePdfRelativePath('script.html'), false);
});

test('listServerImageAssets discovers photos dropped in public/assets, dist/assets, and uploads while ignoring non-images', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-assets-test-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'public', 'assets', 'shop'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'dist', 'assets'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'uploads'), { recursive: true });

    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'front-hero.jpg'), Buffer.from('jpgdata'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'shop', 'bench.webp'), Buffer.from('webpdata'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'evil.svg'), Buffer.from('<svg/>'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'manual.pdf'), Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpRoot, 'dist', 'assets', 'dropped-in-dist.png'), Buffer.from('pngdata'));
    fs.writeFileSync(path.join(tmpRoot, 'dist', 'assets', 'index-AbCd1234.js'), Buffer.from('js'));
    fs.writeFileSync(path.join(tmpRoot, 'dist', 'assets', 'hero_photo-AbCd1234.jpg'), Buffer.from('hashed'));
    fs.writeFileSync(path.join(tmpRoot, 'uploads', 'custom-upload.jpeg'), Buffer.from('jpegdata'));

    const assets = listServerImageAssets(tmpRoot);
    const urls = assets.map((a) => a.url);

    assert.ok(urls.includes('/assets/front-hero.jpg'));
    assert.ok(urls.includes('/assets/shop/bench.webp'));
    assert.ok(urls.includes('/assets/dropped-in-dist.png'));
    assert.ok(urls.includes('/uploads/custom-upload.jpeg'));
    assert.ok(!urls.some((u) => u.endsWith('.svg') || u.endsWith('.js') || u.endsWith('.pdf')));
    assert.ok(!urls.includes('/assets/hero_photo-AbCd1234.jpg'), 'Vite hashed copies in dist/assets should be skipped');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('listServerPdfAssets discovers PDFs across public/assets, public/pdfs, public/docs, and uploads', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-pdfs-test-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'public', 'assets', 'manuals'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'public', 'pdfs'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'public', 'docs'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'uploads'), { recursive: true });

    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'manuals', 'g30-wiring.pdf'), Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'photo.jpg'), Buffer.from('jpg'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'pdfs', 'apollo-torque.pdf'), Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'docs', 'bms-pinout.pdf'), Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpRoot, 'uploads', 'custom-guide.pdf'), Buffer.from('%PDF-1.4'));

    const pdfs = listServerPdfAssets(tmpRoot);
    const urls = pdfs.map((p) => p.url);

    assert.deepEqual(urls, [
      '/assets/manuals/g30-wiring.pdf',
      '/pdfs/apollo-torque.pdf',
      '/docs/bms-pinout.pdf',
      '/uploads/custom-guide.pdf',
    ]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('resolveSafeFileInDirectory and resolveSafePdfInDirectory confine reads strictly inside base directory', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-resolve-test-'));
  try {
    const assetsDir = path.join(tmpRoot, 'public', 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    const imgPath = path.join(assetsDir, 'scooter.png');
    const pdfPath = path.join(assetsDir, 'service-manual.pdf');
    fs.writeFileSync(imgPath, Buffer.from('png'));
    fs.writeFileSync(pdfPath, Buffer.from('%PDF-1.4'));
    fs.writeFileSync(path.join(tmpRoot, 'outside.png'), Buffer.from('secret'));
    fs.writeFileSync(path.join(tmpRoot, 'outside.pdf'), Buffer.from('%PDF-1.4'));

    const found = resolveSafeFileInDirectory(assetsDir, 'scooter.png');
    assert.ok(found && found.endsWith('scooter.png'));
    assert.equal(resolveSafeFileInDirectory(assetsDir, '../../outside.png'), null);

    const foundPdf = resolveSafePdfInDirectory(assetsDir, 'service-manual.pdf');
    assert.ok(foundPdf && foundPdf.endsWith('service-manual.pdf'));
    assert.equal(resolveSafePdfInDirectory(assetsDir, '../../outside.pdf'), null);
    assert.equal(resolveSafePdfInDirectory(assetsDir, 'scooter.png'), null);

    assert.equal(getImageContentTypeFromPath('scooter.png'), 'image/png');
    assert.equal(getImageContentTypeFromPath('scooter.jpg'), 'image/jpeg');
    assert.equal(getImageContentTypeFromPath('scooter.svg'), null);
    assert.equal(getStaticAssetContentTypeFromPath('service-manual.pdf'), 'application/pdf');
    assert.equal(getStaticAssetContentTypeFromPath('scooter.webp'), 'image/webp');
    assert.equal(getStaticAssetContentTypeFromPath('index.html'), null);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
