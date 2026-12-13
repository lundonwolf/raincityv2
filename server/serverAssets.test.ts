import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  getImageContentTypeFromPath,
  isSafeAssetRelativePath,
  listServerImageAssets,
  resolveSafeFileInDirectory,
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

test('listServerImageAssets discovers photos dropped in public/assets, dist/assets, and uploads while ignoring non-images', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-assets-test-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'public', 'assets', 'shop'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'dist', 'assets'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'uploads'), { recursive: true });

    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'front-hero.jpg'), Buffer.from('jpgdata'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'shop', 'bench.webp'), Buffer.from('webpdata'));
    fs.writeFileSync(path.join(tmpRoot, 'public', 'assets', 'evil.svg'), Buffer.from('<svg/>'));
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
    assert.ok(!urls.some((u) => u.endsWith('.svg') || u.endsWith('.js')));
    assert.ok(!urls.includes('/assets/hero_photo-AbCd1234.jpg'), 'Vite hashed copies in dist/assets should be skipped');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('resolveSafeFileInDirectory confines reads strictly inside base directory and maps content types', () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-resolve-test-'));
  try {
    const assetsDir = path.join(tmpRoot, 'public', 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    const imgPath = path.join(assetsDir, 'scooter.png');
    fs.writeFileSync(imgPath, Buffer.from('png'));
    fs.writeFileSync(path.join(tmpRoot, 'outside.png'), Buffer.from('secret'));

    const found = resolveSafeFileInDirectory(assetsDir, 'scooter.png');
    assert.ok(found && found.endsWith('scooter.png'));
    assert.equal(resolveSafeFileInDirectory(assetsDir, '../../outside.png'), null);
    assert.equal(getImageContentTypeFromPath('scooter.png'), 'image/png');
    assert.equal(getImageContentTypeFromPath('scooter.jpg'), 'image/jpeg');
    assert.equal(getImageContentTypeFromPath('scooter.svg'), null);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
