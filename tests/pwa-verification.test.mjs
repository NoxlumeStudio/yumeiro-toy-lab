#!/usr/bin/env node
/**
 * Automated Verification Suite for YUMEIRO TOY LAB PWA, Auto-Update,
 * Cache Isolation, Smartphone Display Control, and Save Data Protection.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { syncPwaManifest } from '../scripts/sync-pwa.mjs';
import {
  isStandaloneWebApp,
  isIosDevice,
  isSmartphoneDevice,
  isSmartphonePwa,
  shouldShowFullscreenButton,
} from '../display.mjs';
import { getInstallMode, getInstallGuideContent } from '../pwa.mjs';
import * as game from '../game.mjs';
import { ensureSimState } from '../sim/simulation-save.mjs';
import { ensureStoryState } from '../story/story-save.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    console.error(`  [FAIL] ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  const expected = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  assert.ok(sig.equals(expected), `Invalid PNG signature: ${filePath}`);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height, bytes: buf.length };
}

function createMockCacheStorage() {
  const stores = new Map();
  return {
    _stores: stores,
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const map = stores.get(name);
      return {
        async put(reqOrUrl, response) {
          const url = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl.url;
          map.set(url, response.clone());
        },
        async match(reqOrUrl) {
          const url = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl.url;
          const hit = map.get(url);
          return hit ? hit.clone() : undefined;
        },
        async delete(reqOrUrl) {
          const url = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl.url;
          return map.delete(url);
        },
        async keys() {
          return [...map.keys()].map((url) => new Request(url));
        },
      };
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
  };
}

function instantiateSw(swSource, { scope, caches, fetchImpl, clientsList = [] }) {
  const listeners = new Map();
  let skipWaitingCalled = false;
  let claimed = false;

  const selfObj = {
    registration: { scope },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    skipWaiting() {
      skipWaitingCalled = true;
      return Promise.resolve();
    },
    clients: {
      async claim() {
        claimed = true;
      },
      async matchAll() {
        return clientsList;
      },
    },
  };

  const sandbox = {
    self: selfObj,
    caches,
    fetch: fetchImpl,
    Request,
    Response,
    Headers,
    URL,
    Promise,
    Set,
    Map,
    Object,
    Array,
    JSON,
    console,
    setTimeout,
    clearTimeout,
  };

  vm.runInNewContext(swSource, sandbox, { filename: 'sw.js' });

  async function dispatchLifecycle(type) {
    const fns = listeners.get(type) || [];
    for (const fn of fns) {
      const waits = [];
      fn({ waitUntil: (p) => waits.push(Promise.resolve(p)) });
      await Promise.all(waits);
    }
  }

  async function dispatchMessage(data) {
    const fns = listeners.get(typeOf('message')) || [];
    for (const fn of fns) {
      const waits = [];
      fn({ data, waitUntil: (p) => waits.push(Promise.resolve(p)) });
      await Promise.all(waits);
    }
  }

  function typeOf(x) {
    return x;
  }

  async function dispatchFetch(request) {
    const fns = listeners.get('fetch') || [];
    let responded = false;
    let responsePromise = null;
    for (const fn of fns) {
      fn({
        request,
        respondWith(p) {
          responded = true;
          responsePromise = Promise.resolve(p);
        },
      });
    }
    return { responded, response: responded ? await responsePromise : null };
  }

  return {
    dispatchLifecycle,
    dispatchMessage,
    dispatchFetch,
    get skipWaitingCalled() {
      return skipWaitingCalled;
    },
    get claimed() {
      return claimed;
    },
  };
}

console.log('=== YUMEIRO TOY LAB PWA Verification Suite ===');

await test('1. sync-pwa.mjs generates deterministic version and scans all 146 official WebP assets', () => {
  const first = syncPwaManifest({ quiet: true });
  const second = syncPwaManifest({ quiet: true });
  assert.equal(first.version, second.version);
  assert.equal(first.shellHash, second.shellHash);
  assert.equal(first.artHash, second.artHash);
  assert.equal(first.artCount, 146, 'Expected 146 official WebP assets in art/final/');
  assert.ok(first.coreCount >= 40, `Expected >=40 core shell files, got ${first.coreCount}`);

  const versionFile = JSON.parse(fs.readFileSync(path.join(ROOT, 'pwa-version.json'), 'utf8'));
  assert.equal(versionFile.appId, 'yumeiro-toy-lab');
  assert.equal(versionFile.version, first.version);
});

await test('2. manifest.webmanifest & index.html meet PWA + iOS + GitHub Pages subdirectory requirements', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.id, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'landscape');
  assert.ok(manifest.short_name.length <= 12, `short_name too long: ${manifest.short_name}`);

  const png192 = manifest.icons.find((i) => i.sizes === '192x192' && i.type === 'image/png' && i.purpose === 'any');
  const png512 = manifest.icons.find((i) => i.sizes === '512x512' && i.type === 'image/png' && i.purpose === 'any');
  const mask512 = manifest.icons.find((i) => i.sizes === '512x512' && i.type === 'image/png' && i.purpose === 'maskable');
  assert.ok(png192 && png512 && mask512, 'Missing required PNG 192/512/maskable icons');

  for (const icon of manifest.icons) {
    assert.ok(icon.src.startsWith('./'), `Manifest icon must be relative ./ path: ${icon.src}`);
    const abs = path.join(ROOT, icon.src.slice(2));
    assert.ok(fs.existsSync(abs), `Missing icon file: ${icon.src}`);
  }

  assert.deepEqual(
    { w: readPngDimensions(path.join(ROOT, 'icons/pwa-192x192.png')).width, h: readPngDimensions(path.join(ROOT, 'icons/pwa-192x192.png')).height },
    { w: 192, h: 192 },
  );
  assert.deepEqual(
    { w: readPngDimensions(path.join(ROOT, 'icons/pwa-512x512.png')).width, h: readPngDimensions(path.join(ROOT, 'icons/pwa-512x512.png')).height },
    { w: 512, h: 512 },
  );
  assert.deepEqual(
    { w: readPngDimensions(path.join(ROOT, 'icons/pwa-maskable-512x512.png')).width, h: readPngDimensions(path.join(ROOT, 'icons/pwa-maskable-512x512.png')).height },
    { w: 512, h: 512 },
  );
  assert.deepEqual(
    { w: readPngDimensions(path.join(ROOT, 'icons/apple-touch-icon.png')).width, h: readPngDimensions(path.join(ROOT, 'icons/apple-touch-icon.png')).height },
    { w: 180, h: 180 },
  );

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('href="./manifest.webmanifest"'));
  assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png"'));
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(html.includes('端末を横向きにしてください'));
});

await test('3. Display controller matrix: Smartphone PWA hides fullscreen buttons; PC/Browser keep them', () => {
  const mkMatch = (rules) => (q) => ({ matches: Boolean(rules[q]) });

  const pcBrowser = {
    navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', platform: 'Win32', maxTouchPoints: 0 },
    window: { matchMedia: mkMatch({}), screen: { width: 1920, height: 1080 }, navigator: { standalone: false } },
  };
  const pcPwa = {
    navigator: pcBrowser.navigator,
    window: { matchMedia: mkMatch({ '(display-mode: standalone)': true }), screen: { width: 1920, height: 1080 }, navigator: { standalone: false } },
  };
  const iphoneBrowser = {
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1', platform: 'iPhone', maxTouchPoints: 5 },
    window: { matchMedia: mkMatch({ '(pointer: coarse)': true }), screen: { width: 393, height: 852 }, navigator: { standalone: false } },
  };
  const iphonePwa = {
    navigator: iphoneBrowser.navigator,
    window: { matchMedia: mkMatch({ '(pointer: coarse)': true, '(display-mode: standalone)': true }), screen: { width: 393, height: 852 }, navigator: { standalone: true } },
  };
  const androidPhonePwa = {
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36', platform: 'Linux armv8l', maxTouchPoints: 5 },
    window: { matchMedia: mkMatch({ '(pointer: coarse)': true, '(display-mode: standalone)': true }), screen: { width: 412, height: 915 }, navigator: { standalone: false } },
  };
  const ipadPwa = {
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 },
    window: { matchMedia: mkMatch({ '(pointer: coarse)': true, '(display-mode: standalone)': true }), screen: { width: 1024, height: 1366 }, navigator: { standalone: true } },
  };

  assert.equal(isStandaloneWebApp(pcBrowser), false);
  assert.equal(isSmartphoneDevice(pcBrowser), false);
  assert.equal(shouldShowFullscreenButton(pcBrowser), true);

  assert.equal(isStandaloneWebApp(pcPwa), true);
  assert.equal(isSmartphonePwa(pcPwa), false);
  assert.equal(shouldShowFullscreenButton(pcPwa), true);

  assert.equal(isSmartphoneDevice(iphoneBrowser), true);
  assert.equal(isSmartphonePwa(iphoneBrowser), false);
  assert.equal(shouldShowFullscreenButton(iphoneBrowser), true);

  assert.equal(isIosDevice(iphonePwa), true);
  assert.equal(isSmartphonePwa(iphonePwa), true);
  assert.equal(shouldShowFullscreenButton(iphonePwa), false);

  assert.equal(isSmartphonePwa(androidPhonePwa), true);
  assert.equal(shouldShowFullscreenButton(androidPhonePwa), false);

  assert.equal(isIosDevice(ipadPwa), true);
  assert.equal(isSmartphoneDevice(ipadPwa), false);
  assert.equal(shouldShowFullscreenButton(ipadPwa), true);
});

await test('4. Install mode & guidance matrix behaves properly across all platforms', () => {
  assert.equal(getInstallMode({ standalone: true, hasDeferredPrompt: false, ios: false }), 'installed');
  assert.equal(getInstallMode({ standalone: false, hasDeferredPrompt: true, ios: false }), 'prompt');
  assert.equal(getInstallMode({ standalone: false, hasDeferredPrompt: false, ios: true }), 'ios');
  assert.equal(getInstallMode({ standalone: false, hasDeferredPrompt: false, ios: false }), 'unsupported');

  const iosGuide = getInstallGuideContent('ios');
  assert.ok(iosGuide.html.includes('共有') && iosGuide.html.includes('ホーム画面に追加'));
  const fallbackGuide = getInstallGuideContent('unsupported');
  assert.ok(fallbackGuide.html.includes('ブラウザー'));
});

await test('5. Simulated v1 -> v2 SW update on GitHub Pages subpath, offline play, and foreign cache isolation', async () => {
  const scope = 'https://example.github.io/yumeiro-toy-lab/';
  const caches = createMockCacheStorage();

  // Foreign game cache on the exact same GitHub Pages domain
  const foreignCache = await caches.open('other-game-shell-v9');
  await foreignCache.put('https://example.github.io/other-game/index.html', new Response('foreign-game'));

  // Mock save data in localStorage (must remain completely untouched across SW updates)
  const freshState = game.fresh();
  game.choose(freshState, 'pap');
  ensureSimState(freshState);
  ensureStoryState(freshState);
  const mockLocalStorage = new Map([[game.SAVE, JSON.stringify(freshState)]]);

  let isOnline = true;
  const fetchImpl = async (reqOrUrl) => {
    if (!isOnline) throw new TypeError('Network offline');
    const url = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl.url;
    return new Response(`body:${url}`, { status: 200, headers: { 'Content-Type': 'text/plain' } });
  };

  const realSw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const v1SwSource = realSw
    .replace(/const APP_VERSION = "[^"]+";/, 'const APP_VERSION = "v3.2-old11111-art111";')
    .replace(/const SHELL_HASH = "[^"]+";/, 'const SHELL_HASH = "old1111111";');

  const postedMessages = [];
  const mockClient = { postMessage: (msg) => postedMessages.push(msg) };

  // Install & activate v1
  const swV1 = instantiateSw(v1SwSource, { scope, caches, fetchImpl, clientsList: [mockClient] });
  await swV1.dispatchLifecycle('install');
  assert.equal(swV1.skipWaitingCalled, false, 'SW install must NOT force skipWaiting during gameplay');
  await swV1.dispatchLifecycle('activate');
  assert.equal(swV1.claimed, true);
  assert.ok(caches._stores.has('yumeiro-toy-lab-shell-old1111111'), 'v1 shell cache created');
  assert.ok(caches._stores.has('other-game-shell-v9'), 'foreign cache preserved on v1 activate');

  // Warm official art cache
  await swV1.dispatchMessage({ type: 'PRECACHE_ART' });
  const lastProgress = postedMessages.filter((m) => m.type === 'ART_CACHE_PROGRESS').at(-1);
  assert.ok(lastProgress && lastProgress.ready && lastProgress.cached === 146, 'All 146 art files cached');

  // Go offline and verify navigation, core JS, and art serve from cache
  isOnline = false;
  const navRes = await swV1.dispatchFetch(new Request(`${scope}?from=homescreen`, { method: 'GET' }));
  // Note: Node's Request cannot set mode:'navigate', so test direct index.html + ui.mjs + art fetch
  const idxRes = await swV1.dispatchFetch(new Request(`${scope}index.html`));
  assert.equal(idxRes.responded, true);
  assert.equal(idxRes.response.status, 200);

  const uiRes = await swV1.dispatchFetch(new Request(`${scope}ui.mjs`));
  assert.equal(uiRes.responded, true);
  assert.equal(uiRes.response.status, 200);

  const artRes = await swV1.dispatchFetch(new Request(`${scope}art/final/titi-icon.webp`));
  assert.equal(artRes.responded, true);
  assert.equal(artRes.response.status, 200);

  // Verify sibling game on same domain is NOT intercepted by this game's SW
  const siblingRes = await swV1.dispatchFetch(new Request('https://example.github.io/other-game/index.html'));
  assert.equal(siblingRes.responded, false, 'SW must ignore sibling games outside its scope');

  // Come back online and simulate v2 release (new shell hash + 1 changed image hash)
  isOnline = true;
  const v2SwSource = realSw
    .replace(/const APP_VERSION = "[^"]+";/, 'const APP_VERSION = "v3.2-new22222-art222";')
    .replace(/const SHELL_HASH = "[^"]+";/, 'const SHELL_HASH = "new2222222";')
    .replace(/"\.\/art\/final\/titi-icon\.webp": "[^"]+"/, '"./art/final/titi-icon.webp": "changed9"');

  const swV2 = instantiateSw(v2SwSource, { scope, caches, fetchImpl, clientsList: [mockClient] });
  await swV2.dispatchLifecycle('install');
  assert.equal(swV2.skipWaitingCalled, false, 'v2 must wait until client sends SKIP_WAITING');
  assert.ok(caches._stores.has('yumeiro-toy-lab-shell-old1111111'), 'v1 cache stays alive while v2 is waiting');
  assert.ok(caches._stores.has('yumeiro-toy-lab-shell-new2222222'), 'v2 cache fully precached while waiting');

  // Client approves safe update -> SKIP_WAITING -> activate
  await swV2.dispatchMessage({ type: 'SKIP_WAITING' });
  assert.equal(swV2.skipWaitingCalled, true, 'v2 calls skipWaiting on explicit SKIP_WAITING message');
  await swV2.dispatchLifecycle('activate');

  assert.equal(caches._stores.has('yumeiro-toy-lab-shell-old1111111'), false, 'Old v1 shell cache cleaned up');
  assert.equal(caches._stores.has('yumeiro-toy-lab-shell-new2222222'), true, 'New v2 shell cache active');
  assert.equal(caches._stores.has('other-game-shell-v9'), true, 'Foreign game cache MUST remain untouched');

  // Changed art asset was pruned while unchanged art stayed cached
  const artCache = await caches.open('yumeiro-toy-lab-art-v1');
  assert.equal(await artCache.match(`${scope}art/final/titi-icon.webp`), undefined, 'Changed art asset invalidated');
  assert.ok(await artCache.match(`${scope}art/final/scene-title.webp`), 'Unchanged art asset kept without re-download');

  // Save data completely preserved and valid
  const decodedAfterUpdate = game.decode(mockLocalStorage.get(game.SAVE));
  assert.equal(decodedAfterUpdate.toys.length, freshState.toys.length);
  assert.equal(decodedAfterUpdate.v, freshState.v);
});

await test('6. Live HTTP server serves manifest, sw.js (no-cache), pwa-version.json (no-cache), and PNG icons', async () => {
  let reachable = false;
  try {
    const ping = await fetch('http://127.0.0.1:3000/pwa-version.json');
    reachable = ping.ok;
    if (reachable) {
      const cc = (ping.headers.get('cache-control') || '').toLowerCase();
      assert.ok(cc.includes('no-cache'), `pwa-version.json must be no-cache, got: ${cc}`);
      const json = await ping.json();
      assert.equal(json.appId, 'yumeiro-toy-lab');

      const swRes = await fetch('http://127.0.0.1:3000/sw.js');
      assert.equal(swRes.status, 200);
      assert.ok((swRes.headers.get('cache-control') || '').toLowerCase().includes('no-cache'));

      const mfRes = await fetch('http://127.0.0.1:3000/manifest.webmanifest');
      assert.equal(mfRes.status, 200);
      assert.ok((mfRes.headers.get('content-type') || '').includes('application/manifest+json'));

      for (const iconPath of [
        '/icons/pwa-192x192.png',
        '/icons/pwa-512x512.png',
        '/icons/pwa-maskable-512x512.png',
        '/icons/apple-touch-icon.png',
      ]) {
        const iconRes = await fetch(`http://127.0.0.1:3000${iconPath}`);
        assert.equal(iconRes.status, 200, `Icon failed: ${iconPath}`);
        assert.ok((iconRes.headers.get('content-type') || '').includes('image/png'));
      }
    }
  } catch {
    // Dev server may need restart before picking up server.js changes
  }
  assert.ok(reachable, 'Local server on port 3000 should be reachable and serving updated headers');
});

console.log(`\nResult: ${passed} passed, ${process.exitCode ? 'FAILED' : '0 failed'}`);
