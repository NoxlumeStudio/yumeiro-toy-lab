/* ==========================================================================
   YUMEIRO TOY LAB — Service Worker (GitHub Pages Subdirectory Safe)
   - Scoped strictly to self.registration.scope (./)
   - Game-unique cache prefix ("yumeiro-toy-lab-") prevents cross-game collisions
   - Atomic core app shell precaching + hash-tracked official art offline cache
   - Safe update flow: never forces mid-gameplay reload (waits for SKIP_WAITING)
   - Never touches localStorage or IndexedDB save data
   ========================================================================== */

const CACHE_PREFIX = 'yumeiro-toy-lab-';

// <PWA-MANIFEST:START>
const APP_VERSION = "v3.2-459de189-cac99c";
const SHELL_HASH = "459de1890a";
const ART_HASH = "cac99c319b";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.webmanifest",
  "./asset-files.mjs",
  "./assets.mjs",
  "./audio.mjs",
  "./data.mjs",
  "./display.mjs",
  "./formal-data.mjs",
  "./game.mjs",
  "./pwa.mjs",
  "./research.mjs",
  "./ui-ornaments.mjs",
  "./ui.mjs",
  "./sim/agent-ai.mjs",
  "./sim/agent-memory.mjs",
  "./sim/agent-needs.mjs",
  "./sim/agent-personality.mjs",
  "./sim/agent-social.mjs",
  "./sim/environment-objects.mjs",
  "./sim/magic-phenomena.mjs",
  "./sim/region-ecology.mjs",
  "./sim/simulation-clock.mjs",
  "./sim/simulation-config.mjs",
  "./sim/simulation-events.mjs",
  "./sim/simulation-manager.mjs",
  "./sim/simulation-save.mjs",
  "./sim/simulation-visuals.mjs",
  "./story/data/act1-prologue-ch2.mjs",
  "./story/data/act2-ch3-ch5.mjs",
  "./story/data/act3-final-epilogue.mjs",
  "./story/data/v32-daily-events.mjs",
  "./story/data/v32-ecology-events.mjs",
  "./story/data/v32-emergent-stories.mjs",
  "./story/data/v32-friendship-bond.mjs",
  "./story/data/v32-individual-stories.mjs",
  "./story/data/v32-species-lore.mjs",
  "./story/data/v32-species-part1.mjs",
  "./story/data/v32-species-part2.mjs",
  "./story/data/v33-postgame-part1.mjs",
  "./story/data/v33-postgame-part2.mjs",
  "./story/emergent-narrator.mjs",
  "./story/life-story-director.mjs",
  "./story/memory-album.mjs",
  "./story/samples/v3.2-extensibility-samples.mjs",
  "./story/story-assets.mjs",
  "./story/story-cast.mjs",
  "./story/story-chapters.mjs",
  "./story/story-conditions.mjs",
  "./story/story-engine.mjs",
  "./story/story-registry.mjs",
  "./story/story-save.mjs",
  "./story/story-ui.mjs",
  "./story/story-validator.mjs",
  "./story/v33-journal-ui.mjs",
  "./story/v33-research-data.mjs",
  "./story/v33-research-engine.mjs",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32x32.png",
  "./icons/pwa-192x192.png",
  "./icons/pwa-512x512.png",
  "./icons/pwa-maskable-512x512.png"
];
const ART_MANIFEST = {
  "./art/final/area-0.webp": "9767f571",
  "./art/final/area-1.webp": "586d01e5",
  "./art/final/area-2.webp": "ad03c845",
  "./art/final/area-3.webp": "d2f03f74",
  "./art/final/area-4.webp": "a6561cd1",
  "./art/final/area-5.webp": "b1160bc4",
  "./art/final/celestia-echo.webp": "9f326a3b",
  "./art/final/celestia-portrait.webp": "08074d67",
  "./art/final/event-discovery.webp": "770fade2",
  "./art/final/event-dream-spring.webp": "d9f4e2a5",
  "./art/final/event-ending.webp": "75dec7eb",
  "./art/final/event-great-seal.webp": "d729502c",
  "./art/final/event-opening.webp": "c94433bb",
  "./art/final/event-workshop-gathering.webp": "9a200661",
  "./art/final/fg-book-props.webp": "a6c05a78",
  "./art/final/fg-lab-belljar.webp": "c4e8d91e",
  "./art/final/fg-lab-lantern.webp": "4e27c101",
  "./art/final/item-celestia-journal.webp": "086241cf",
  "./art/final/item-celestia-letter.webp": "83611fd0",
  "./art/final/item-memory-album.webp": "600b8c42",
  "./art/final/material-angel.webp": "aeff19b7",
  "./art/final/material-aqua.webp": "43c72d05",
  "./art/final/material-berry.webp": "8b735e94",
  "./art/final/material-chip.webp": "e1c132cf",
  "./art/final/material-cloth.webp": "e16ba503",
  "./art/final/material-cotton.webp": "7353187b",
  "./art/final/material-dew.webp": "8b9bb85d",
  "./art/final/material-dreamthread.webp": "41767d90",
  "./art/final/material-dust.webp": "f7ec392f",
  "./art/final/material-eternal.webp": "a83b0deb",
  "./art/final/material-feather.webp": "25a4cd3b",
  "./art/final/material-fluff.webp": "baa66f41",
  "./art/final/material-foam.webp": "2a3e79d1",
  "./art/final/material-gear.webp": "0768207d",
  "./art/final/material-glow.webp": "6eb31dc3",
  "./art/final/material-heart.webp": "67ef1765",
  "./art/final/material-metal.webp": "cf18cf8f",
  "./art/final/material-moon.webp": "11290dae",
  "./art/final/material-moonpearl.webp": "d3b72c82",
  "./art/final/material-pearl.webp": "fb18c51e",
  "./art/final/material-phantom.webp": "3a080d24",
  "./art/final/material-pollen.webp": "93841d1b",
  "./art/final/material-prism.webp": "e0c8681a",
  "./art/final/material-quartz.webp": "cd9f4e97",
  "./art/final/material-rain.webp": "1311e836",
  "./art/final/material-shell.webp": "2c10e78a",
  "./art/final/material-silver.webp": "6a067cda",
  "./art/final/material-star.webp": "780f309f",
  "./art/final/material-sugar.webp": "08b10f8a",
  "./art/final/material-thread.webp": "a90471e2",
  "./art/final/material-wind.webp": "fb6a6059",
  "./art/final/scene-awaken.webp": "7614b4b7",
  "./art/final/scene-book.webp": "b80ed091",
  "./art/final/scene-care.webp": "61bb0c0f",
  "./art/final/scene-contest.webp": "2ebc27b0",
  "./art/final/scene-expedition-atlas.webp": "267dab59",
  "./art/final/scene-lab-night.webp": "47c450de",
  "./art/final/scene-lab.webp": "1ea22983",
  "./art/final/scene-title.webp": "da5a8807",
  "./art/final/scene-workbench.webp": "6b7e80ef",
  "./art/final/species-arc.webp": "d7a638c7",
  "./art/final/species-ber.webp": "39d90129",
  "./art/final/species-coro.webp": "8b4303fd",
  "./art/final/species-cot.webp": "7e2ae8c2",
  "./art/final/species-cres.webp": "ae378128",
  "./art/final/species-ete.webp": "f127b671",
  "./art/final/species-fusea.webp": "dd1124ea",
  "./art/final/species-fuseb.webp": "fc61a42d",
  "./art/final/species-gem.webp": "1e2c8152",
  "./art/final/species-geme.webp": "a72a8a63",
  "./art/final/species-gran.webp": "d33ab3dd",
  "./art/final/species-lun.webp": "45e31e0e",
  "./art/final/species-mel.webp": "0f2201cd",
  "./art/final/species-mele.webp": "72e40ca1",
  "./art/final/species-mer.webp": "df79b211",
  "./art/final/species-mia.webp": "f5e0b4fd",
  "./art/final/species-miae.webp": "e2838537",
  "./art/final/species-mim.webp": "071afa12",
  "./art/final/species-mira.webp": "87ce3547",
  "./art/final/species-noa.webp": "15ee84e3",
  "./art/final/species-opal.webp": "d12aed17",
  "./art/final/species-pap.webp": "5d68e361",
  "./art/final/species-pape.webp": "610f719f",
  "./art/final/species-por.webp": "0eb2966a",
  "./art/final/species-pord.webp": "1ec3409f",
  "./art/final/species-pors.webp": "fd4a93fe",
  "./art/final/species-pri.webp": "2ef3d82f",
  "./art/final/species-reine.webp": "75a6b7df",
  "./art/final/species-ros.webp": "93f6a493",
  "./art/final/species-sod.webp": "1d5a7ec7",
  "./art/final/species-tock.webp": "760a3ca2",
  "./art/final/species-vel.webp": "4d87b8d3",
  "./art/final/titi-determined.webp": "fa5bd53c",
  "./art/final/titi-explore.webp": "329163d5",
  "./art/final/titi-gentle.webp": "ebe199c2",
  "./art/final/titi-icon.webp": "14ca6b9a",
  "./art/final/titi-smile.webp": "844bff1c",
  "./art/final/titi-surprised.webp": "91238138",
  "./art/final/titi-thoughtful.webp": "cd11f7b3",
  "./art/final/titi.webp": "77a3c4af",
  "./art/final/toy-bear.webp": "2922334c",
  "./art/final/toy-bird.webp": "a98afff6",
  "./art/final/toy-cat.webp": "78cb5b46",
  "./art/final/toy-clock.webp": "60df8dda",
  "./art/final/toy-doll.webp": "43d43e6a",
  "./art/final/toy-globe.webp": "0671c8e5",
  "./art/final/toy-mirror.webp": "c0c925e3",
  "./art/final/toy-pup.webp": "83f67b9a",
  "./art/final/toy-rabbit.webp": "724c0ce3",
  "./art/final/toy-royal.webp": "ccbf6765",
  "./art/final/toy-wand.webp": "da1fc2bf",
  "./art/final/ui-bookmark-tab.webp": "309471ee",
  "./art/final/ui-btn-circle.webp": "81593a02",
  "./art/final/ui-btn-gold.webp": "8f282f8a",
  "./art/final/ui-btn-jewel-cta.webp": "7a6aac4a",
  "./art/final/ui-btn-violet.webp": "8e2ad9a4",
  "./art/final/ui-dialog-frame.webp": "dd09f72b",
  "./art/final/ui-fx-burst.webp": "b3dc6e13",
  "./art/final/ui-fx-sparkle.webp": "da03c4fc",
  "./art/final/ui-gauge-frame.webp": "98c0565f",
  "./art/final/ui-grimoire-book.webp": "16d1f5e6",
  "./art/final/ui-hud-capsule.webp": "b4a9f1d7",
  "./art/final/ui-icon-awaken.webp": "ab67be35",
  "./art/final/ui-icon-book.webp": "2131af9d",
  "./art/final/ui-icon-craft.webp": "24a93f9d",
  "./art/final/ui-icon-evolve.webp": "c6124dd9",
  "./art/final/ui-icon-fusion.webp": "0676fcb0",
  "./art/final/ui-icon-map.webp": "06d97434",
  "./art/final/ui-icon-pets.webp": "604fae3d",
  "./art/final/ui-icon-repair.webp": "f008379f",
  "./art/final/ui-icon-story.webp": "b4094d80",
  "./art/final/ui-jewel-slot-active.webp": "16ee8f18",
  "./art/final/ui-jewel-slot.webp": "0b6bf0a5",
  "./art/final/ui-magic-circle.webp": "f8e5d7da",
  "./art/final/ui-map-node-current.webp": "d030df70",
  "./art/final/ui-map-node.webp": "8371b70d",
  "./art/final/ui-medallion-disc.webp": "ce746f8f",
  "./art/final/ui-medallion-primary.webp": "8f178002",
  "./art/final/ui-panel-ornate.webp": "36be40f2",
  "./art/final/ui-panel-parchment.webp": "5a70217b",
  "./art/final/ui-portrait-frame.webp": "d39ec3da",
  "./art/final/ui-rail-frame.webp": "17053d15",
  "./art/final/ui-ribbon-banner.webp": "e6e96df3",
  "./art/final/ui-title-arch.webp": "fd7e0288",
  "./art/final/ui-title-logo.webp": "c0fdfebd",
  "./art/final/ui-wax-seal.webp": "0ff8c216"
};
// <PWA-MANIFEST:END>

const SHELL_CACHE = `${CACHE_PREFIX}shell-${SHELL_HASH}`;
const ART_CACHE = `${CACHE_PREFIX}art-v1`;
const FONT_CACHE = `${CACHE_PREFIX}fonts-v1`;
const ART_META_KEY = './__yumeiro_art_meta__.json';

function resolveScopedUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

const CORE_URL_SET = new Set(CORE_ASSETS.map(resolveScopedUrl));
const ART_URL_TO_HASH = new Map(
  Object.entries(ART_MANIFEST).map(([rel, hash]) => [resolveScopedUrl(rel), hash]),
);

let artPrecachePromise = null;

async function readArtMeta(cache) {
  try {
    const res = await cache.match(resolveScopedUrl(ART_META_KEY));
    if (!res) return {};
    const data = await res.json();
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

async function writeArtMeta(cache, meta) {
  try {
    const body = JSON.stringify(meta);
    await cache.put(
      resolveScopedUrl(ART_META_KEY),
      new Response(body, {
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      }),
    );
  } catch {
    // Quota or transient write failure should never crash the SW
  }
}

async function broadcast(message) {
  try {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: false });
    for (const client of list) {
      client.postMessage(message);
    }
  } catch {
    // Ignore broadcast failures
  }
}

async function fetchFreshForPrecache(url) {
  const req = new Request(url, { cache: 'reload', credentials: 'same-origin' });
  const res = await fetch(req);
  if (!res || !res.ok) {
    throw new Error(`Precache failed (${res ? res.status : 'network'}): ${url}`);
  }
  return res;
}

async function precacheCoreShell() {
  const cache = await caches.open(SHELL_CACHE);
  const existingKeys = new Set((await cache.keys()).map((req) => req.url));
  const pending = CORE_ASSETS.map(resolveScopedUrl).filter((url) => !existingKeys.has(url));

  // Fetch in bounded batches so mobile networks stay stable and atomic
  const BATCH_SIZE = 6;
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const slice = pending.slice(i, i + BATCH_SIZE);
    await Promise.all(
      slice.map(async (url) => {
        const res = await fetchFreshForPrecache(url);
        await cache.put(url, res);
      }),
    );
  }
}

async function pruneStaleArtEntries() {
  const cache = await caches.open(ART_CACHE);
  const meta = await readArtMeta(cache);
  let changed = false;

  const keys = await cache.keys();
  const metaUrl = resolveScopedUrl(ART_META_KEY);
  for (const req of keys) {
    if (req.url === metaUrl) continue;
    const expectedHash = ART_URL_TO_HASH.get(req.url);
    const storedHash = meta[req.url];
    if (!expectedHash || (storedHash && storedHash !== expectedHash)) {
      await cache.delete(req);
      delete meta[req.url];
      changed = true;
    }
  }

  // Also clear meta entries for URLs no longer in manifest
  for (const url of Object.keys(meta)) {
    if (!ART_URL_TO_HASH.has(url)) {
      delete meta[url];
      changed = true;
    }
  }

  if (changed) {
    await writeArtMeta(cache, meta);
  }
}

async function getArtCacheProgress() {
  const total = ART_URL_TO_HASH.size;
  if (total === 0) return { cached: 0, total: 0, ready: true };
  try {
    const cache = await caches.open(ART_CACHE);
    const meta = await readArtMeta(cache);
    let cached = 0;
    for (const [url, expectedHash] of ART_URL_TO_HASH.entries()) {
      if (meta[url] === expectedHash) {
        cached += 1;
      }
    }
    return { cached, total, ready: cached >= total };
  } catch {
    return { cached: 0, total, ready: false };
  }
}

async function warmArtCache() {
  if (artPrecachePromise) return artPrecachePromise;
  artPrecachePromise = (async () => {
    const total = ART_URL_TO_HASH.size;
    if (total === 0) {
      await broadcast({ type: 'ART_CACHE_PROGRESS', cached: 0, total: 0, ready: true, version: APP_VERSION });
      return { cached: 0, total: 0, ready: true };
    }

    const cache = await caches.open(ART_CACHE);
    const meta = await readArtMeta(cache);
    const missing = [];
    let cached = 0;

    for (const [url, expectedHash] of ART_URL_TO_HASH.entries()) {
      if (meta[url] === expectedHash && (await cache.match(url))) {
        cached += 1;
      } else {
        missing.push([url, expectedHash]);
      }
    }

    if (missing.length === 0) {
      await broadcast({ type: 'ART_CACHE_PROGRESS', cached, total, ready: true, version: APP_VERSION });
      return { cached, total, ready: true };
    }

    await broadcast({ type: 'ART_CACHE_PROGRESS', cached, total, ready: false, version: APP_VERSION });

    const BATCH_SIZE = 4;
    let consecutiveFailures = 0;
    for (let i = 0; i < missing.length; i += BATCH_SIZE) {
      const batch = missing.slice(i, i + BATCH_SIZE);
      let batchFailed = 0;
      await Promise.all(
        batch.map(async ([url, expectedHash]) => {
          try {
            const res = await fetch(new Request(url, { cache: 'no-cache', credentials: 'same-origin' }));
            if (!res || !res.ok) {
              batchFailed += 1;
              return;
            }
            await cache.put(url, res);
            meta[url] = expectedHash;
            cached += 1;
          } catch {
            batchFailed += 1;
          }
        }),
      );

      await writeArtMeta(cache, meta);
      await broadcast({
        type: 'ART_CACHE_PROGRESS',
        cached,
        total,
        ready: cached >= total,
        version: APP_VERSION,
      });

      if (batchFailed === batch.length) {
        consecutiveFailures += 1;
        // Stop politely if device went offline or storage quota is full
        if (consecutiveFailures >= 2) break;
      } else {
        consecutiveFailures = 0;
      }
    }

    return { cached, total, ready: cached >= total };
  })().finally(() => {
    artPrecachePromise = null;
  });

  return artPrecachePromise;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheCoreShell());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const allowed = new Set([SHELL_CACHE, ART_CACHE, FONT_CACHE]);
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && !allowed.has(key))
          .map((key) => caches.delete(key)),
      );
      await pruneStaleArtEntries();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type === 'PRECACHE_ART') {
    event.waitUntil(warmArtCache());
    return;
  }

  if (data.type === 'GET_STATUS') {
    event.waitUntil(
      (async () => {
        const progress = await getArtCacheProgress();
        const payload = {
          type: 'SW_STATUS',
          version: APP_VERSION,
          shellHash: SHELL_HASH,
          artHash: ART_HASH,
          artCached: progress.cached,
          artTotal: progress.total,
          ready: progress.ready,
        };
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage(payload);
        } else if (event.source && typeof event.source.postMessage === 'function') {
          event.source.postMessage(payload);
        } else {
          await broadcast(payload);
        }
      })(),
    );
  }
});

function isBypassNetworkOnly(urlObj) {
  const path = urlObj.pathname;
  return path.endsWith('/sw.js') || path.endsWith('/pwa-version.json');
}

function isGoogleFontHost(hostname) {
  return hostname === 'fonts.googleapis.com' || hostname === 'fonts.gstatic.com';
}

async function handleFontRequest(request) {
  const cache = await caches.open(FONT_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res && (res.ok || res.type === 'opaque')) {
      cache.put(request, res.clone()).catch(() => {});
    }
    return res;
  } catch {
    return new Response('', { status: 204 });
  }
}

async function handleNavigationRequest(request) {
  const shell = await caches.open(SHELL_CACHE);
  const indexUrl = resolveScopedUrl('./index.html');
  const rootUrl = resolveScopedUrl('./');

  const cachedIndex = (await shell.match(indexUrl)) || (await shell.match(rootUrl));
  if (cachedIndex) return cachedIndex;

  try {
    const net = await fetch(request);
    if (net && net.ok) {
      shell.put(indexUrl, net.clone()).catch(() => {});
    }
    return net;
  } catch {
    return new Response('オフラインのため読み込めませんでした。オンライン時に一度開いてください。', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function handleArtRequest(request, normalizedUrl) {
  const cache = await caches.open(ART_CACHE);
  const cached = await cache.match(normalizedUrl);
  if (cached) return cached;

  try {
    const res = await fetch(request);
    if (res && res.ok) {
      const clone = res.clone();
      const expectedHash = ART_URL_TO_HASH.get(normalizedUrl);
      cache
        .put(normalizedUrl, clone)
        .then(async () => {
          if (expectedHash) {
            const meta = await readArtMeta(cache);
            meta[normalizedUrl] = expectedHash;
            await writeArtMeta(cache, meta);
          }
        })
        .catch(() => {});
    }
    return res;
  } catch {
    return new Response('', { status: 503, statusText: 'Offline Asset Unavailable' });
  }
}

async function handleCoreRequest(request, normalizedUrl) {
  const shell = await caches.open(SHELL_CACHE);
  const cached = await shell.match(normalizedUrl);
  if (cached) return cached;

  try {
    const res = await fetch(request);
    if (res && res.ok) {
      shell.put(normalizedUrl, res.clone()).catch(() => {});
    }
    return res;
  } catch {
    return new Response('', { status: 503, statusText: 'Offline Resource Unavailable' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const urlObj = new URL(request.url);

  if (isGoogleFontHost(urlObj.hostname)) {
    event.respondWith(handleFontRequest(request));
    return;
  }

  // Strictly limit interception to this game's own scope (safe for multi-game GitHub Pages domains)
  if (!request.url.startsWith(self.registration.scope)) {
    return;
  }

  if (isBypassNetworkOnly(urlObj)) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-store' })).catch(
        () => new Response(JSON.stringify({ offline: true }), { status: 503, headers: { 'Content-Type': 'application/json' } }),
      ),
    );
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request));
    return;
  }

  // Normalize away query/hash when matching precached static game files
  const normalizedUrl = `${urlObj.origin}${urlObj.pathname}`;

  if (ART_URL_TO_HASH.has(normalizedUrl) || urlObj.pathname.includes('/art/final/')) {
    event.respondWith(handleArtRequest(request, normalizedUrl));
    return;
  }

  if (CORE_URL_SET.has(normalizedUrl)) {
    event.respondWith(handleCoreRequest(request, normalizedUrl));
  }
});
