#!/usr/bin/env node
/**
 * YUMEIRO TOY LAB — Automated PWA Asset Manifest & Service Worker Sync
 *
 * Scans all runtime core files (HTML, CSS, manifest, ES modules, icons)
 * and official WebP artwork (art/final/*.webp), computes deterministic
 * SHA-256 content hashes, writes `pwa-version.json`, and updates the
 * embedded manifest block inside `sw.js`.
 *
 * Run via: `npm run pwa:sync` (also invoked automatically by `npm run build`).
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const APP_ID = 'yumeiro-toy-lab';
const RELEASE_LINE = 'v3.2';

const SW_PATH = path.join(ROOT, 'sw.js');
const VERSION_PATH = path.join(ROOT, 'pwa-version.json');

const START_MARKER = '// <PWA-MANIFEST:START>';
const END_MARKER = '// <PWA-MANIFEST:END>';

function sha256File(absPath) {
  const buf = fs.readFileSync(absPath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function collectFilesRecursive(dirRel, extFilter) {
  const absDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(absDir)) return [];
  const results = [];
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const rel = path.posix.join(dirRel, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(rel, extFilter));
    } else if (entry.isFile() && extFilter(entry.name)) {
      results.push(`./${rel}`);
    }
  }
  return results.sort();
}

function collectRootRuntimeModules() {
  const entries = fs.readdirSync(ROOT, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.mjs'))
    .map((entry) => `./${entry.name}`)
    .sort();
}

export function syncPwaManifest({ quiet = false } = {}) {
  const coreAssets = [
    './',
    './index.html',
    './style.css',
    './manifest.webmanifest',
    ...collectRootRuntimeModules(),
    ...collectFilesRecursive('sim', (name) => name.endsWith('.mjs')),
    ...collectFilesRecursive('story', (name) => name.endsWith('.mjs')),
    ...collectFilesRecursive('icons', (name) => name.endsWith('.png')),
  ];

  // Deduplicate while preserving deterministic order
  const uniqueCore = [...new Set(coreAssets)];

  const shellHasher = crypto.createHash('sha256');
  for (const rel of uniqueCore) {
    if (rel === './') continue;
    const abs = path.join(ROOT, rel.slice(2));
    if (!fs.existsSync(abs)) {
      throw new Error(`Missing core PWA asset: ${rel}`);
    }
    shellHasher.update(rel);
    shellHasher.update(':');
    shellHasher.update(sha256File(abs));
    shellHasher.update('\n');
  }
  const shellHash = shellHasher.digest('hex').slice(0, 10);

  const artFiles = collectFilesRecursive('art/final', (name) => name.endsWith('.webp'));
  const artManifest = {};
  const artHasher = crypto.createHash('sha256');
  for (const rel of artFiles) {
    const abs = path.join(ROOT, rel.slice(2));
    const fileHash = sha256File(abs).slice(0, 8);
    artManifest[rel] = fileHash;
    artHasher.update(rel);
    artHasher.update(':');
    artHasher.update(fileHash);
    artHasher.update('\n');
  }
  const artHash = artHasher.digest('hex').slice(0, 10);

  const appVersion = `${RELEASE_LINE}-${shellHash.slice(0, 8)}-${artHash.slice(0, 6)}`;

  const swSource = fs.readFileSync(SW_PATH, 'utf8');
  const startIdx = swSource.indexOf(START_MARKER);
  const endIdx = swSource.indexOf(END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error('Could not find PWA-MANIFEST markers in sw.js');
  }

  const generatedBlock = [
    START_MARKER,
    `const APP_VERSION = ${JSON.stringify(appVersion)};`,
    `const SHELL_HASH = ${JSON.stringify(shellHash)};`,
    `const ART_HASH = ${JSON.stringify(artHash)};`,
    `const CORE_ASSETS = ${JSON.stringify(uniqueCore, null, 2)};`,
    `const ART_MANIFEST = ${JSON.stringify(artManifest, null, 2)};`,
    END_MARKER,
  ].join('\n');

  const nextSwSource =
    swSource.slice(0, startIdx) +
    generatedBlock +
    swSource.slice(endIdx + END_MARKER.length);

  fs.writeFileSync(SW_PATH, nextSwSource, 'utf8');

  const versionJson = {
    appId: APP_ID,
    releaseLine: RELEASE_LINE,
    version: appVersion,
    shellHash,
    artHash,
    coreCount: uniqueCore.length,
    artCount: artFiles.length,
  };
  fs.writeFileSync(VERSION_PATH, `${JSON.stringify(versionJson, null, 2)}\n`, 'utf8');

  if (!quiet) {
    console.log(
      `[pwa:sync] ${appVersion} | core: ${uniqueCore.length} files (${shellHash}) | art: ${artFiles.length} files (${artHash})`,
    );
  }
  return versionJson;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  syncPwaManifest();
}
