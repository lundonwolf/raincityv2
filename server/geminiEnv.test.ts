import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  cleanCandidateApiKey,
  loadAndResolveGeminiEnv,
  parseDotenvContentSafe,
} from './geminiEnv.ts';

test('loadAndResolveGeminiEnv lets .env.production override placeholder GEMINI_API_KEY in .env', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-env-test-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, '.env'),
      'GEMINI_API_KEY="MY_GEMINI_API_KEY"\nAPP_URL="https://raincityscooter.com"\n',
      'utf8',
    );
    fs.writeFileSync(
      path.join(tmpDir, '.env.production'),
      '\uFEFFGEMINI_API_KEY="AIzaSyRealProductionKey123456789"\r\n',
      'utf8',
    );

    const fakeEnv: NodeJS.ProcessEnv = {};
    const resolved = loadAndResolveGeminiEnv({
      rootDirs: [tmpDir],
      targetEnv: fakeEnv,
    });

    assert.equal(resolved, 'AIzaSyRealProductionKey123456789');
    assert.equal(fakeEnv.GEMINI_API_KEY, 'AIzaSyRealProductionKey123456789');
    assert.equal(fakeEnv.APP_URL, 'https://raincityscooter.com');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('loadAndResolveGeminiEnv resolves VITE_GEMINI_API_KEY or GOOGLE_API_KEY from .env.production onto server GEMINI_API_KEY', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rcs-env-alias-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, '.env.production'),
      'export VITE_GEMINI_API_KEY="AIzaSyVitePrefixedProdKey987654"\n',
      'utf8',
    );

    const fakeEnv: NodeJS.ProcessEnv = {};
    const resolved = loadAndResolveGeminiEnv({
      rootDirs: [tmpDir],
      targetEnv: fakeEnv,
    });

    assert.equal(resolved, 'AIzaSyVitePrefixedProdKey987654');
    assert.equal(fakeEnv.GEMINI_API_KEY, 'AIzaSyVitePrefixedProdKey987654');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('cleanCandidateApiKey rejects placeholders and parseDotenvContentSafe strips UTF-8 BOM', () => {
  assert.equal(cleanCandidateApiKey('MY_GEMINI_API_KEY'), '');
  assert.equal(cleanCandidateApiKey('"YOUR_API_KEY"'), '');
  assert.equal(cleanCandidateApiKey('  "AIzaSyValidKey12345"  '), 'AIzaSyValidKey12345');

  const parsed = parseDotenvContentSafe('\uFEFFexport GEMINI_API_KEY="AIzaSyBomKey12345"\n');
  assert.equal(parsed.GEMINI_API_KEY, 'AIzaSyBomKey12345');
});
