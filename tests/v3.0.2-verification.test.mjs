/**
 * YUMEIRO TOY LAB — Ver.3.0.2 Targeted Verification Suite
 * Reproducibly verifies all 3 residual issues from the Ver.3.0.1 independent retest:
 *   - YTL-004: Persistent event referential integrity, retention tiers, lightweight archive,
 *              causal origin preservation vs spontaneous distinction, legacy broken-ref recovery,
 *              seed-3901 capacity test, 121-milestone flood, and 100-hour long-term audit.
 *   - YTL-008: Formal inclusive `sinceSimTime` filtering, boundary/invalid/omitted/legacy cases,
 *              compound filters, archive search, filter-before-limit, monotonic save/load simTime,
 *              and Story API immutability.
 *   - YTL-009: Real `ui.mjs` DOM synchronization on auto-rotation (6-pet & 10-pet rosters),
 *              departed removal, new node creation/attributes/interaction, stale greeting cleanup,
 *              observed-pet protection, manual swap, pinning, screen transitions, settings OFF/ON,
 *              save/load reload, zero listener/DOM duplication, and untouched formal `g.party`.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

import * as game from '../game.mjs';
import { species } from '../data.mjs';
import {
  SIM_VERSION,
  SIM_LIMITS,
  ROTATION_CONFIG,
} from '../sim/simulation-config.mjs';
import { SimulationManager } from '../sim/simulation-manager.mjs';
import {
  ensureSimState,
  recordEvolutionInSim,
  recordFusionBirthInSim,
} from '../sim/simulation-save.mjs';
import {
  recordPersistentEvent,
  recordCausalOriginEvent,
  auditPersistentEventIntegrity,
  CORE_MILESTONE_TYPES,
  EVENT_RETENTION_CLASSES,
} from '../sim/simulation-events.mjs';
import { MagicPhenomenonManager } from '../sim/magic-phenomena.mjs';
import { SeededRandom } from '../sim/simulation-clock.mjs';
import { recordMemory } from '../sim/agent-memory.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const WRITE_ARTIFACTS = process.env.WRITE_ARTIFACTS !== '0';

const ROSTER_6 = ['por', 'pap', 'mel', 'cot', 'ber', 'lun'];
const ROSTER_8 = ['por', 'pap', 'mel', 'cot', 'ber', 'lun', 'pri', 'ete'];
const ROSTER_10 = ['por', 'pap', 'mel', 'cot', 'ber', 'lun', 'pri', 'ete', 'mia', 'noa'];

const results = [];
const capacityRows = [];
const timeQueryRows = [];
const labSyncRows = [];

async function test(id, name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    const dt = (performance.now() - t0).toFixed(2);
    results.push({ id, name, ok: true, dt, detail: detail || '' });
    console.log(`PASS [${id}] ${name} (${dt}ms)${detail ? ' — ' + detail : ''}`);
  } catch (err) {
    const dt = (performance.now() - t0).toFixed(2);
    results.push({ id, name, ok: false, dt, detail: err?.stack || String(err) });
    console.error(`FAIL [${id}] ${name} (${dt}ms)\n`, err);
  }
}

function makeFreshAwakened(starterId = 'por') {
  const g = game.fresh();
  while (g.stage === 'opening') game.advanceOpening(g);
  game.choose(g, starterId);
  const toy = g.toys[0];
  game.repair(g, toy.uid);
  const sp = species[starterId];
  const pet = game.awaken(g, toy.uid, starterId, { ...sp.cost });
  assert.ok(pet, `starter ${starterId} should awaken`);
  ensureSimState(g);
  return g;
}

function makeRosterState(speciesList, seed = 3901) {
  const firstId = speciesList[0] || 'por';
  const starterId = ['por', 'pap', 'mel'].includes(firstId) ? firstId : 'por';
  const g = makeFreshAwakened(starterId);
  if (firstId !== starterId) {
    g.pets[0].id = firstId;
    g.pets[0].name = species[firstId].name;
    if (!g.catalog.species.includes(firstId)) g.catalog.species.push(firstId);
  }
  for (let i = 1; i < speciesList.length; i++) {
    const sid = speciesList[i];
    const sp = species[sid];
    assert.ok(sp, `unknown species id: ${sid}`);
    const uid = ++g.serial;
    g.pets.push({
      uid,
      id: sid,
      name: sp.name + (i >= 5 ? `#${i + 1}` : ''),
      bond: 10,
      xp: 0,
      bonus: [0, 0, 0, 0, 0],
      fatigue: 0,
      trips: 0,
      legacyTrips: 0,
      uses: 0,
      history: [],
    });
    if (!g.catalog.species.includes(sid)) g.catalog.species.push(sid);
    if (g.party.length < 3) g.party.push(uid);
  }
  delete g.sim;
  ensureSimState(g, seed);
  return g;
}

function petParticipant(pet, role = 'initiator') {
  return { uid: pet.uid, speciesId: pet.id, name: pet.name, role };
}

function deepClone(v) {
  return JSON.parse(JSON.stringify(v));
}

function csvEscape(v) {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function writeCsv(filePath, headers, rows) {
  const lines = [headers.map(csvEscape).join(',')];
  for (const r of rows) {
    lines.push(headers.map((h) => csvEscape(r[h])).join(','));
  }
  fs.writeFileSync(filePath, lines.join('\n') + '\n', 'utf8');
}

/* ============================================================================
   MINIATURE HTML DOM TREE FOR REAL ui.mjs VERIFICATION (YTL-009)
   ============================================================================ */
const VOID_TAGS = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source']);

function camelToDataAttr(prop) {
  return 'data-' + String(prop).replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
}
function dataAttrToCamel(attr) {
  return attr.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

function parseAttributes(attrStr) {
  const attrs = {};
  const re = /([a-zA-Z0-9_:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrStr))) {
    const key = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[key] = val
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&amp;/g, '&');
  }
  return attrs;
}

function parseInlineStyle(styleStr = '') {
  const map = new Map();
  for (const part of String(styleStr).split(';')) {
    const idx = part.indexOf(':');
    if (idx < 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map.set(k, v);
  }
  return map;
}

class MiniElement {
  constructor(tagName = 'div', attrs = {}) {
    this.tagName = String(tagName).toUpperCase();
    this.attributes = {};
    this.children = [];
    this.parentNode = null;
    this._text = '';
    this.hidden = false;
    this.open = false;
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.files = [];
    this.scrollTop = 0;
    this.clientWidth = 1280;
    this.clientHeight = 720;
    this._styleMap = new Map();
    this._listeners = new Map();

    this.style = {
      setProperty: (k, v) => {
        this._styleMap.set(String(k), String(v));
      },
      getPropertyValue: (k) => this._styleMap.get(String(k)) ?? '',
      removeProperty: (k) => {
        this._styleMap.delete(String(k));
      },
    };

    const self = this;
    this.dataset = new Proxy(
      {},
      {
        get(_, prop) {
          if (typeof prop !== 'string') return undefined;
          const attr = camelToDataAttr(prop);
          return Object.hasOwn(self.attributes, attr) ? self.attributes[attr] : undefined;
        },
        set(_, prop, val) {
          if (typeof prop === 'string') {
            self.attributes[camelToDataAttr(prop)] = String(val);
          }
          return true;
        },
        deleteProperty(_, prop) {
          if (typeof prop === 'string') {
            delete self.attributes[camelToDataAttr(prop)];
          }
          return true;
        },
        ownKeys() {
          return Object.keys(self.attributes)
            .filter((k) => k.startsWith('data-'))
            .map(dataAttrToCamel);
        },
        getOwnPropertyDescriptor(_, prop) {
          const attr = camelToDataAttr(prop);
          if (!Object.hasOwn(self.attributes, attr)) return undefined;
          return { enumerable: true, configurable: true, value: self.attributes[attr] };
        },
      }
    );

    this.classList = {
      _tokens: () => String(self.attributes.class || '').trim().split(/\s+/).filter(Boolean),
      contains: (c) => self.classList._tokens().includes(c),
      add: (...cs) => {
        const set = new Set(self.classList._tokens());
        for (const c of cs) if (c) set.add(c);
        self.attributes.class = [...set].join(' ');
      },
      remove: (...cs) => {
        const drop = new Set(cs);
        self.attributes.class = self.classList._tokens().filter((c) => !drop.has(c)).join(' ');
      },
      toggle: (c, force) => {
        const has = self.classList.contains(c);
        const next = typeof force === 'boolean' ? force : !has;
        if (next) self.classList.add(c);
        else self.classList.remove(c);
        return next;
      },
    };

    for (const [k, v] of Object.entries(attrs)) {
      this.setAttribute(k, v);
    }
  }

  get id() { return this.attributes.id || ''; }
  set id(v) { this.attributes.id = String(v); }
  get className() { return this.attributes.class || ''; }
  set className(v) { this.attributes.class = String(v); }
  get parentElement() { return this.parentNode; }
  get firstElementChild() { return this.children[0] || null; }

  get textContent() {
    if (!this.children.length) return this._text;
    return this._text + this.children.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this.children = [];
    this._text = String(v ?? '');
  }

  get innerHTML() {
    return this._rawHtml || this.textContent;
  }
  set innerHTML(html) {
    this._rawHtml = String(html ?? '');
    this.children = [];
    this._text = '';
    parseHtmlInto(this, this._rawHtml);
  }

  setAttribute(k, v) {
    const key = String(k).toLowerCase();
    this.attributes[key] = String(v);
    if (key === 'style') {
      this._styleMap = parseInlineStyle(v);
    } else if (key === 'disabled') {
      this.disabled = true;
    } else if (key === 'hidden') {
      this.hidden = true;
    } else if (key === 'checked') {
      this.checked = true;
    } else if (key === 'value') {
      this.value = String(v);
    }
  }
  getAttribute(k) {
    const key = String(k).toLowerCase();
    return Object.hasOwn(this.attributes, key) ? this.attributes[key] : null;
  }
  hasAttribute(k) {
    return Object.hasOwn(this.attributes, String(k).toLowerCase());
  }
  removeAttribute(k) {
    const key = String(k).toLowerCase();
    delete this.attributes[key];
    if (key === 'disabled') this.disabled = false;
    if (key === 'hidden') this.hidden = false;
  }

  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) child.remove();
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  remove() {
    if (!this.parentNode) return;
    const idx = this.parentNode.children.indexOf(this);
    if (idx >= 0) this.parentNode.children.splice(idx, 1);
    this.parentNode = null;
  }
  after(sibling) {
    if (!this.parentNode || !sibling) return;
    if (sibling.parentNode) sibling.remove();
    const idx = this.parentNode.children.indexOf(this);
    sibling.parentNode = this.parentNode;
    this.parentNode.children.splice(idx + 1, 0, sibling);
  }
  contains(node) {
    let cur = node;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  matches(selector) {
    return matchesSimpleCompound(this, selector);
  }
  closest(selector) {
    let cur = this;
    while (cur) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelectorAll(selector) {
    const parts = String(selector).trim().split(',').map((s) => s.trim()).filter(Boolean);
    const out = [];
    const seen = new Set();
    const walk = (node) => {
      for (const child of node.children) {
        for (const p of parts) {
          if (matchesDescendantSelector(child, p, this) && !seen.has(child)) {
            seen.add(child);
            out.push(child);
          }
        }
        walk(child);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
  addEventListener(evt, fn) {
    if (!this._listeners.has(evt)) this._listeners.set(evt, []);
    this._listeners.get(evt).push(fn);
  }
  removeEventListener(evt, fn) {
    const list = this._listeners.get(evt);
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }
  showModal() { this.open = true; }
  close() { this.open = false; }
  focus() {}
  click() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; }
  getContext() { return null; }
}

function matchesSimpleCompound(el, compound) {
  let rest = compound.trim();
  if (!rest) return false;
  const tagM = rest.match(/^([a-zA-Z][a-zA-Z0-9-]*)/);
  if (tagM) {
    if (el.tagName !== tagM[1].toUpperCase()) return false;
    rest = rest.slice(tagM[0].length);
  }
  const tokenRe = /#([a-zA-Z0-9_-]+)|\.([a-zA-Z0-9_-]+)|\[([a-zA-Z0-9_:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;
  let consumed = 0;
  let m;
  while ((m = tokenRe.exec(rest))) {
    consumed += m[0].length;
    if (m[1]) {
      if (el.id !== m[1]) return false;
    } else if (m[2]) {
      if (!el.classList.contains(m[2])) return false;
    } else if (m[3]) {
      const attrName = m[3].toLowerCase();
      if (!Object.hasOwn(el.attributes, attrName)) return false;
      const expected = m[4] ?? m[5] ?? m[6];
      if (expected !== undefined && el.attributes[attrName] !== expected) return false;
    }
  }
  return consumed === rest.length;
}

function matchesDescendantSelector(el, selector, rootBoundary) {
  const parts = selector.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return false;
  if (!matchesSimpleCompound(el, parts[parts.length - 1])) return false;
  if (parts.length === 1) return true;
  let idx = parts.length - 2;
  let cur = el.parentNode;
  while (cur && cur !== rootBoundary && idx >= 0) {
    if (matchesSimpleCompound(cur, parts[idx])) idx--;
    cur = cur.parentNode;
  }
  return idx < 0;
}

function parseHtmlInto(parent, html) {
  const stack = [parent];
  const tokenRe = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)((?:\s+[^<>]*?)?)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = tokenRe.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[1]) {
      const closeTag = m[1].toUpperCase();
      for (let i = stack.length - 1; i >= 1; i--) {
        if (stack[i].tagName === closeTag) {
          stack.length = i;
          break;
        }
      }
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      const attrs = m[3] ? parseAttributes(m[3]) : {};
      const el = new MiniElement(tag, attrs);
      top.appendChild(el);
      if (!m[4] && !VOID_TAGS.has(tag)) {
        stack.push(el);
      }
    } else if (m[5]) {
      const txt = m[5]
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&');
      top._text += txt;
    }
  }
}

function createMiniBrowserEnv() {
  const storageMap = new Map();
  const body = new MiniElement('body');
  const app = new MiniElement('div', { id: 'app' });
  const dialog = new MiniElement('dialog', { id: 'dialog' });
  const toastEl = new MiniElement('div', { id: 'toast' });
  const importEl = new MiniElement('input', { id: 'import' });
  const viewport = new MiniElement('div', { id: 'game-viewport' });
  const rotate = new MiniElement('div', { id: 'rotate' });
  body.appendChild(viewport);
  viewport.appendChild(app);
  body.appendChild(dialog);
  body.appendChild(toastEl);
  body.appendChild(importEl);
  body.appendChild(rotate);

  const docListeners = new Map();
  const winListeners = new Map();

  const fakeDoc = {
    body,
    documentElement: new MiniElement('html'),
    activeElement: null,
    getElementById(id) {
      return body.querySelector('#' + id);
    },
    createElement(tag) {
      return new MiniElement(tag);
    },
    querySelector(sel) {
      if (sel === '.stage-viewport') return viewport;
      return body.querySelector(sel);
    },
    querySelectorAll(sel) {
      return body.querySelectorAll(sel);
    },
    addEventListener(evt, fn) {
      if (!docListeners.has(evt)) docListeners.set(evt, []);
      docListeners.get(evt).push(fn);
    },
    removeEventListener(evt, fn) {
      const list = docListeners.get(evt);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchClickOn(el) {
      const list = docListeners.get('click') || [];
      const evt = { target: el, preventDefault() {} };
      for (const fn of list) fn(evt);
    },
    dispatchChangeOn(el) {
      const list = docListeners.get('change') || [];
      const evt = { target: el, preventDefault() {} };
      for (const fn of list) fn(evt);
    },
  };

  const fakeWin = {
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k),
    },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener(evt, fn) {
      if (!winListeners.has(evt)) winListeners.set(evt, []);
      winListeners.get(evt).push(fn);
    },
    removeEventListener(evt, fn) {
      const list = winListeners.get(evt);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchWindowEvent(evt, payload) {
      const list = winListeners.get(evt) || [];
      for (const fn of list) fn(payload);
    },
    dispatchEvent() {},
    setTimeout,
    clearTimeout,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  };

  const prevGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    localStorage: globalThis.localStorage,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    ResizeObserver: globalThis.ResizeObserver,
  };

  return {
    storageMap,
    app,
    dialog,
    toastEl,
    doc: fakeDoc,
    win: fakeWin,
    install() {
      globalThis.window = fakeWin;
      globalThis.document = fakeDoc;
      globalThis.localStorage = fakeWin.localStorage;
      globalThis.requestAnimationFrame = fakeWin.requestAnimationFrame;
      globalThis.cancelAnimationFrame = fakeWin.cancelAnimationFrame;
      globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    },
    restore() {
      globalThis.window = prevGlobals.window;
      globalThis.document = prevGlobals.document;
      globalThis.localStorage = prevGlobals.localStorage;
      globalThis.requestAnimationFrame = prevGlobals.requestAnimationFrame;
      globalThis.cancelAnimationFrame = prevGlobals.cancelAnimationFrame;
      globalThis.ResizeObserver = prevGlobals.ResizeObserver;
    },
  };
}

/* ============================================================================
   T01 — YTL-004: Seed 3901 Capacity Test + 140 Normal Events Flood
   ============================================================================ */
await test('T01', 'YTL-004: Seed 3901 + 140 normal event flood preserves causeEventId & important memory targets', async () => {
  const g = makeRosterState(ROSTER_6, 3901);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3901);

  // Record a low-importance causal origin event (like pe_30d_2 in independent retest)
  const causeEv = recordPersistentEvent(
    g.sim.events,
    {
      type: 'social:milestone',
      simTime: 12.0,
      day: 1,
      phase: 0,
      participants: [petParticipant(g.pets[0], 'initiator'), petParticipant(g.pets[1], 'partner')],
      importance: 2,
      summary: 'ポルルとパピュロンが工房で追いかけっこをした',
      chainId: 'chain_seed3901',
    },
    g.sim.seed,
    g
  );
  assert.ok(causeEv?.eventId, 'cause event should be recorded');

  // Record a higher-importance child event referencing causeEv.eventId (like pe_30d_3)
  const childEv = recordPersistentEvent(
    g.sim.events,
    {
      type: 'phenomenon:lab',
      simTime: 18.0,
      day: 1,
      phase: 0,
      participants: [petParticipant(g.pets[0], 'initiator'), petParticipant(g.pets[1], 'partner')],
      causeEventId: causeEv.eventId,
      causeKind: 'persistent_event',
      chainId: 'chain_seed3901',
      importance: 4,
      summary: '追いかけっこの余韻から星屑の共鳴が広がった',
    },
    g.sim.seed,
    g
  );
  assert.ok(childEv?.eventId, 'child event should be recorded');

  // Attach important memory referencing BOTH causeEv and childEv
  const petRec = g.sim.pets[String(g.pets[0].uid)];
  recordMemory(petRec.memory, {
    kind: 'phenomenon',
    day: 1,
    phase: 0,
    partnerUid: g.pets[1].uid,
    eventId: causeEv.eventId,
    summary: 'ポルルが追いかけっこのきっかけを覚えている',
    important: true,
    importance: 4,
  });
  recordMemory(petRec.memory, {
    kind: 'phenomenon',
    day: 1,
    phase: 0,
    partnerUid: g.pets[1].uid,
    eventId: childEv.eventId,
    summary: '星屑の共鳴が強く心に残った',
    important: true,
    importance: 5,
  });

  // Inject 140 normal emergent events (independent retest capacity stress!)
  for (let i = 0; i < 140; i++) {
    recordPersistentEvent(
      g.sim.events,
      {
        type: i % 2 === 0 ? 'phenomenon:lab' : 'social:milestone',
        simTime: 25 + i * 3,
        day: 1 + Math.floor(i / 20),
        phase: i % 3,
        participants: [petParticipant(g.pets[i % g.pets.length], 'initiator')],
        importance: (i % 2) + 2, // 2 or 3
        summary: `通常イベント#${i + 1}`,
      },
      g.sim.seed,
      g
    );
  }

  const storyApi = sim.story;
  assert.ok(g.sim.events.items.length <= SIM_LIMITS.maxPersistentEvents, `active cap <= ${SIM_LIMITS.maxPersistentEvents}`);
  assert.ok(g.sim.events.archive.length <= SIM_LIMITS.maxArchivedEvents, `archive cap <= ${SIM_LIMITS.maxArchivedEvents}`);

  // Both causeEv and childEv MUST resolve cleanly!
  const resolvedCause = storyApi.resolvePersistentEvent(causeEv.eventId);
  const resolvedChild = storyApi.resolvePersistentEvent(childEv.eventId);
  assert.equal(resolvedCause.found, true, 'low-priority referenced cause event must remain resolvable');
  assert.equal(resolvedChild.found, true, 'important child event must remain resolvable');
  assert.equal(resolvedCause.event.eventId, causeEv.eventId, 'eventId must never be mutated or reassigned');
  assert.equal(resolvedChild.event.causeEventId, causeEv.eventId, 'causeEventId link must remain intact');

  // Causal chain must resolve [cause, child]
  const chain = storyApi.getEventCausalChain(childEv.eventId);
  assert.equal(chain.length, 2, 'causal chain should contain both cause and child');
  assert.equal(chain[0].eventId, causeEv.eventId);
  assert.equal(chain[1].eventId, childEv.eventId);

  const audit = storyApi.getEventIntegrityReport();
  assert.equal(audit.totalBrokenRefsCount, 0, 'zero broken references after 140 normal event flood');

  capacityRows.push({
    scenario: 'T01_seed3901_140_normal_flood',
    activeEvents: g.sim.events.items.length,
    archivedEvents: g.sim.events.archive.length,
    totalBrokenRefs: audit.totalBrokenRefsCount,
    brokenMemoryRefs: audit.brokenMemoryRefsCount,
    brokenCausalRefs: audit.brokenCausalRefsCount,
    unrecoverableLegacy: audit.legacyUnrecoverableCount,
    saveBytes: Buffer.byteLength(JSON.stringify(g), 'utf8'),
    result: 'PASS',
  });

  return `active=${g.sim.events.items.length}/${SIM_LIMITS.maxPersistentEvents}, archive=${g.sim.events.archive.length}, causeStatus=${resolvedCause.status}, brokenRefs=${audit.totalBrokenRefsCount}`;
});

/* ============================================================================
   T02 — YTL-004: 121+ Equal-Priority Milestone Flood Preserves Core Milestones
   ============================================================================ */
await test('T02', 'YTL-004: 250 equal-priority (importance=5) event flood never drops core milestones', async () => {
  const g = makeRosterState(ROSTER_6, 3902);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3902);

  // Record all 5 core milestone types
  const milestones = [
    recordPersistentEvent(g.sim.events, { type: 'pet:awakened', simTime: 1, day: 1, phase: 0, participants: [petParticipant(g.pets[0])], importance: 5, summary: '最初の覚醒' }, g.sim.seed, g),
    recordPersistentEvent(g.sim.events, { type: 'pet:evolved', simTime: 10, day: 2, phase: 1, participants: [petParticipant(g.pets[0])], importance: 5, summary: '初進化' }, g.sim.seed, g),
    recordPersistentEvent(g.sim.events, { type: 'pet:fused', simTime: 20, day: 3, phase: 2, participants: [petParticipant(g.pets[2]), petParticipant(g.pets[0], 'partner'), petParticipant(g.pets[1], 'partner')], importance: 5, summary: '夢融合' }, g.sim.seed, g),
    recordPersistentEvent(g.sim.events, { type: 'region:first_visit', simTime: 30, day: 4, phase: 0, areaId: 0, participants: [petParticipant(g.pets[0])], importance: 5, summary: 'こんぺいとうの森初訪問' }, g.sim.seed, g),
    recordPersistentEvent(g.sim.events, { type: 'region:restored', simTime: 40, day: 5, phase: 1, areaId: 0, participants: [petParticipant(g.pets[0])], importance: 5, summary: 'こんぺいとうの森正式修復' }, g.sim.seed, g),
  ];

  // Flood 125 equal-priority importance:5 emergent events
  for (let i = 0; i < 125; i++) {
    recordPersistentEvent(
      g.sim.events,
      {
        type: i % 2 === 0 ? 'phenomenon:region' : 'region:skill_reaction',
        simTime: 100 + i * 5,
        day: 6 + Math.floor(i / 10),
        phase: i % 3,
        areaId: i % 6,
        participants: [petParticipant(g.pets[i % g.pets.length])],
        importance: 5,
        summary: `等優先度イベント#${i + 1}`,
      },
      g.sim.seed,
      g
    );
  }

  // Flood 125 MORE importance:5 contest milestones to verify archive transitions too
  for (let i = 0; i < 125; i++) {
    recordPersistentEvent(
      g.sim.events,
      {
        type: 'contest:won',
        simTime: 900 + i * 5,
        day: 20 + Math.floor(i / 10),
        phase: i % 3,
        participants: [petParticipant(g.pets[i % g.pets.length])],
        importance: 5,
        summary: `コンテスト入賞#${i + 1}`,
      },
      g.sim.seed,
      g
    );
  }

  const storyApi = sim.story;
  assert.ok(g.sim.events.items.length <= SIM_LIMITS.maxPersistentEvents);
  assert.ok(g.sim.events.archive.length <= SIM_LIMITS.maxArchivedEvents);

  for (const m of milestones) {
    assert.ok(CORE_MILESTONE_TYPES.has(m.type));
    const res = storyApi.resolvePersistentEvent(m.eventId);
    assert.equal(res.found, true, `Core milestone ${m.type} (${m.eventId}) must NEVER be lost`);
    assert.equal(res.event.eventId, m.eventId);
    assert.equal(res.event.type, m.type);
    assert.equal(res.event.simTime, m.simTime);
    assert.equal(res.event.retentionClass, EVENT_RETENTION_CLASSES.CORE_MILESTONE);
  }

  const audit = storyApi.getEventIntegrityReport();
  assert.equal(audit.totalBrokenRefsCount, 0);

  capacityRows.push({
    scenario: 'T02_250_equal_priority_milestone_flood',
    activeEvents: g.sim.events.items.length,
    archivedEvents: g.sim.events.archive.length,
    totalBrokenRefs: audit.totalBrokenRefsCount,
    brokenMemoryRefs: audit.brokenMemoryRefsCount,
    brokenCausalRefs: audit.brokenCausalRefsCount,
    unrecoverableLegacy: audit.legacyUnrecoverableCount,
    saveBytes: Buffer.byteLength(JSON.stringify(g), 'utf8'),
    result: 'PASS',
  });

  return `all 5 core milestones preserved after 250 importance=5 events, active=${g.sim.events.length ?? g.sim.events.items.length}, archive=${g.sim.events.archive.length}`;
});

/* ============================================================================
   T03 — YTL-004: Causal Origin Preservation vs Spontaneous Phenomena
   ============================================================================ */
await test('T03', 'YTL-004: Short-term action origin persisted cleanly via MagicPhenomenonManager; spontaneous stays causeEventId=null', async () => {
  const g = makeRosterState(['por', 'pap', 'mel'], 3903);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3903);
  sim.syncContext(g, 'lab', null);
  const pm = new MagicPhenomenonManager();
  const petsByUid = new Map(g.pets.map((p) => [p.uid, p]));

  // Position all 3 agents close together so emergent phenomenon reliably includes >= 2 agents
  sim.agents.forEach((a, i) => { a.x = 460 + i * 24; a.y = 350; });

  // Case A: Real short-term action (`co_rest`) triggers memorable lab phenomenon (no pre-existing persistent cause)
  let spawnedPh = null;
  const rng = new SeededRandom(777);
  // Ensure rng passes trigger roll cleanly by trying deterministic steps until phenomenon spawns
  for (let attempt = 0; attempt < 40 && !spawnedPh; attempt++) {
    const t = 100 + attempt * 60;
    pm.lastLabPhenomenonAt = -999;
    pm.lastMemorableLabAt = -999;
    pm.cooldowns.clear();
    const shortTermEvent = {
      id: `ev_short_${attempt}`,
      type: 'social:completed',
      source: 'social',
      agents: [sim.agents[0].uid, sim.agents[1].uid],
      simTime: t,
      chainId: `ch_corest_${attempt}`,
      chainDepth: 0,
      causeEventId: null,
      payload: {
        kind: 'rest',
        actionType: 'co_rest',
        uidA: sim.agents[0].uid,
        uidB: sim.agents[1].uid,
        x: 470,
        y: 350,
        objectId: 'cushion_nest',
      },
    };
    spawnedPh = pm.maybeTriggerFromLabEvent(
      shortTermEvent,
      sim.agents,
      t,
      rng,
      sim.eventBus,
      g,
      sim.socialGraph,
      petsByUid,
      () => {}
    );
  }
  assert.ok(spawnedPh, 'real co_rest short-term event should trigger an emergent lab phenomenon');

  const labPhenEvents = sim.story.queryPersistentEvents({ type: 'phenomenon:lab' });
  assert.ok(labPhenEvents.length >= 1, 'memorable lab phenomenon must be recorded persistently');
  const evA = labPhenEvents[labPhenEvents.length - 1];
  assert.ok(evA.causeEventId, 'action-triggered phenomenon must link to persisted causal origin');
  assert.equal(evA.causeKind, 'action_origin');

  const originRes = sim.story.resolvePersistentEvent(evA.causeEventId);
  assert.equal(originRes.found, true, 'causal origin event must resolve cleanly');
  assert.equal(originRes.status, 'archived');
  assert.equal(originRes.event.type, 'causal:action_origin');
  assert.equal(originRes.event.isArchived, true, 'compact action origin lives in archive without bloating active ledger');
  assert.equal(originRes.event.retentionClass, EVENT_RETENTION_CLASSES.CAUSAL_ORIGIN);

  const chainA = sim.story.getEventCausalChain(evA.eventId);
  assert.equal(chainA.length, 2, 'causal chain resolves [origin, phenomenon]');
  assert.equal(chainA[0].eventId, evA.causeEventId);
  assert.equal(chainA[1].eventId, evA.eventId);

  // Case B: Spontaneous phenomenon (no causeEventId, no action trigger) -> MUST stay causeEventId: null
  const evB = recordPersistentEvent(
    g.sim.events,
    {
      type: 'phenomenon:lab',
      simTime: 500,
      day: 1,
      phase: 1,
      scope: 'lab',
      participants: [petParticipant(g.pets[0])],
      causeEventId: null,
      causeKind: 'spontaneous',
      importance: 3,
      summary: '工房に静かな星明かりが自然発生した',
    },
    g.sim.seed,
    g
  );
  assert.ok(evB?.eventId);
  assert.equal(evB.causeEventId, null, 'spontaneous phenomenon must NEVER fabricate a causeEventId');
  assert.equal(evB.causeKind, 'spontaneous');

  const audit = sim.story.getEventIntegrityReport();
  assert.equal(audit.totalBrokenRefsCount, 0);

  return `actionOrigin=${evA.causeEventId} (chainLen=${chainA.length}), spontaneousCause=${evB.causeEventId} (${evB.causeKind})`;
});

/* ============================================================================
   T04 — YTL-004: Legacy Ver.3.0.1 Broken-Ref Save Migration & Zero Fabrication
   ============================================================================ */
await test('T04', 'YTL-004: Legacy Ver.3.0.1 broken refs safely recovered from facts or marked missing_legacy_history (0 fabrication)', async () => {
  const legacySave = makeRosterState(['por', 'pap', 'mel'], 3904);
  legacySave.sim.simVersion = 2;
  delete legacySave.sim.simTime;
  delete legacySave.sim.events.archive;
  delete legacySave.sim.events.metrics;

  // 1) Melchel-like memory referencing vanished event `pe_2bd_1270` WITH factual summary/day/phase
  const melUid = legacySave.pets[2].uid;
  legacySave.sim.pets[String(melUid)].memory.important.push({
    kind: 'phenomenon',
    day: 42,
    phase: 2,
    otherUid: legacySave.pets[0].uid,
    otherName: legacySave.pets[0].name,
    phenomenonId: 'lab_starlight',
    eventId: 'pe_2bd_1270',
    importance: 4,
  });

  // 2) Persistent event `pe_30d_3` whose causeEventId points to pruned `pe_30d_2` (which also has a memory)
  const porUid = legacySave.pets[0].uid;
  legacySave.sim.pets[String(porUid)].memory.important.push({
    kind: 'first_friend',
    day: 3,
    phase: 1,
    otherUid: legacySave.pets[1].uid,
    otherName: legacySave.pets[1].name,
    eventId: 'pe_30d_2',
    importance: 4,
  });
  legacySave.sim.events.items.push({
    eventId: 'pe_30d_3',
    type: 'phenomenon:lab',
    simTime: 240,
    day: 3,
    phase: 1,
    areaId: null,
    participants: [petParticipant(legacySave.pets[0]), petParticipant(legacySave.pets[1], 'partner')],
    skills: ['発光', '飛行'],
    tags: ['lab_starlight'],
    causeEventId: 'pe_30d_2',
    relatedEventIds: [],
    chainId: 'chain_30d',
    importance: 4,
    summary: '星明かりの共鳴が灯った',
  });

  // 3) Persistent event `pe_orphan_99` referencing completely vanished `pe_vanished_404` (ZERO facts anywhere)
  legacySave.sim.events.items.push({
    eventId: 'pe_orphan_99',
    type: 'phenomenon:lab',
    simTime: 300,
    day: 4,
    phase: 0,
    areaId: null,
    participants: [petParticipant(legacySave.pets[0])],
    skills: ['発光'],
    tags: [],
    causeEventId: 'pe_vanished_404',
    relatedEventIds: [],
    chainId: null,
    importance: 3,
    summary: '旧版で原因履歴が消失した現象',
  });

  if (WRITE_ARTIFACTS) {
    fs.mkdirSync(path.join(ROOT, 'tests/fixtures'), { recursive: true });
    fs.writeFileSync(
      path.join(ROOT, 'tests/fixtures/v3.0.2-legacy-broken-refs-save.json'),
      JSON.stringify(legacySave, null, 2) + '\n',
      'utf8'
    );
  }

  const memCountBefore =
    legacySave.sim.pets[String(melUid)].memory.important.length +
    legacySave.sim.pets[String(porUid)].memory.important.length;

  // Migrate via ensureSimState + save/load round-trip
  const migrated = game.decode(JSON.stringify(legacySave));
  ensureSimState(migrated);
  const sim = new SimulationManager();
  sim.bindGameState(migrated);
  const storyApi = sim.story;

  // Formal progress & existing memories MUST NEVER be deleted
  const memCountAfter =
    migrated.sim.pets[String(melUid)].memory.important.length +
    migrated.sim.pets[String(porUid)].memory.important.length;
  assert.equal(memCountAfter, memCountBefore, 'existing memories must never be deleted on migration');
  assert.equal(migrated.sim.simVersion, SIM_VERSION);
  assert.ok(migrated.sim.simTime >= 300, 'migrated monotonic simTime must be >= max existing event simTime (300)');

  // pe_2bd_1270 & pe_30d_2 reconstructed ONLY from save facts (simTime MUST be null — NEVER fabricated!)
  const recMel = storyApi.resolvePersistentEvent('pe_2bd_1270');
  assert.equal(recMel.found, true);
  assert.equal(recMel.status, 'recovered_legacy');
  assert.equal(recMel.event.recordKind, 'recovered_summary');
  assert.equal(recMel.event.isArchived, true);
  assert.equal(recMel.event.simTime, null, 'recovered legacy event must NOT fabricate simTime');
  assert.equal(recMel.event.day, 42);

  const recCause = storyApi.resolvePersistentEvent('pe_30d_2');
  assert.equal(recCause.found, true);
  assert.equal(recCause.status, 'recovered_legacy');
  assert.equal(recCause.event.recordKind, 'recovered_summary');
  assert.equal(recCause.event.simTime, null);

  // pe_vanished_404 MUST NOT be fabricated -> status = missing_legacy_history
  const vanished = storyApi.resolvePersistentEvent('pe_vanished_404');
  assert.equal(vanished.found, false);
  assert.equal(vanished.status, 'missing_legacy_history', 'unrecoverable legacy ID must not be fabricated');
  assert.equal(vanished.event, null);
  assert.equal(vanished.recordKind, 'unrecoverable_legacy');

  // Integrity audit must distinguish unrecoverable legacy from new broken refs
  const audit = storyApi.getEventIntegrityReport();
  assert.equal(audit.brokenMemoryRefsCount, 0, 'all memory refs resolved');
  assert.equal(audit.totalBrokenRefsCount, 0, 'zero new broken references');
  assert.ok(audit.metrics.unrecoverableLegacyIds.includes('pe_vanished_404'), 'unrecoverable legacy ID tracked transparently');
  assert.equal(audit.legacyUnrecoverableCount, 1);

  // Re-running migration must be idempotent
  ensureSimState(migrated);
  const audit2 = storyApi.getEventIntegrityReport();
  assert.equal(audit2.totalBrokenRefsCount, 0);
  assert.equal(audit2.legacyUnrecoverableCount, 1);

  capacityRows.push({
    scenario: 'T04_legacy_v301_broken_ref_migration',
    activeEvents: migrated.sim.events.items.length,
    archivedEvents: migrated.sim.events.archive.length,
    totalBrokenRefs: audit2.totalBrokenRefsCount,
    brokenMemoryRefs: audit2.brokenMemoryRefsCount,
    brokenCausalRefs: audit2.brokenCausalRefsCount,
    unrecoverableLegacy: audit2.legacyUnrecoverableCount,
    saveBytes: Buffer.byteLength(JSON.stringify(migrated), 'utf8'),
    result: 'PASS',
  });

  return `recovered=2 (simTime=null), unrecoverableLegacy=1 (pe_vanished_404), newBrokenRefs=0, migratedSimTime=${migrated.sim.simTime}`;
});

/* ============================================================================
   T05 — YTL-004: 100-Hour Long-Term Simulation Referential Integrity & Save/Load
   ============================================================================ */
await test('T05', 'YTL-004: 100-hour (360,000s) long-term simulation & save/load round-trip has 0 broken references', async () => {
  const g = makeRosterState(ROSTER_6, 3901);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3901);
  sim.syncContext(g, 'lab', null);

  // Record core milestones at start
  const coreAwaken = recordPersistentEvent(
    g.sim.events,
    { type: 'pet:awakened', simTime: 1, day: 1, phase: 0, participants: [petParticipant(g.pets[0])], importance: 5, summary: '最初の覚醒' },
    g.sim.seed,
    g
  );
  const coreFirstVisit = recordPersistentEvent(
    g.sim.events,
    { type: 'region:first_visit', simTime: 120, day: 1, phase: 1, areaId: 0, participants: [petParticipant(g.pets[0])], importance: 5, summary: '森へ初訪問' },
    g.sim.seed,
    g
  );

  // Step real SimulationManager across 100 logical hours (360,000s) using dt=5.0s (72,000 real ticks)
  const checkpoints = [3600, 36000, 90000, 180000, 360000]; // 1h, 10h, 25h, 50h, 100h
  let cpIdx = 0;
  const dt = 5.0;
  const totalSteps = 72000;
  for (let step = 1; step <= totalSteps; step++) {
    sim.stepSimulation(1, dt);
    const t = sim.clock.elapsedSec;
    if (step === 10000) {
      recordPersistentEvent(
        g.sim.events,
        { type: 'region:restored', simTime: t, day: 12, phase: 0, areaId: 0, participants: [petParticipant(g.pets[0]), petParticipant(g.pets[1], 'partner')], importance: 5, summary: 'こんぺいとうの森修復' },
        g.sim.seed,
        g
      );
    }
    if (cpIdx < checkpoints.length && t >= checkpoints[cpIdx]) {
      const hours = Math.round(checkpoints[cpIdx] / 3600);
      const audit = auditPersistentEventIntegrity(g);
      assert.equal(audit.totalBrokenRefsCount, 0, `0 broken refs at ${hours}h`);
      assert.ok(g.sim.events.items.length <= SIM_LIMITS.maxPersistentEvents, `active <= 120 at ${hours}h`);
      assert.ok(g.sim.events.archive.length <= SIM_LIMITS.maxArchivedEvents, `archive <= 320 at ${hours}h`);
      capacityRows.push({
        scenario: `T05_100h_seed3901_${hours}h`,
        activeEvents: g.sim.events.items.length,
        archivedEvents: g.sim.events.archive.length,
        totalBrokenRefs: audit.totalBrokenRefsCount,
        brokenMemoryRefs: audit.brokenMemoryRefsCount,
        brokenCausalRefs: audit.brokenCausalRefsCount,
        unrecoverableLegacy: audit.legacyUnrecoverableCount,
        saveBytes: Buffer.byteLength(JSON.stringify(g), 'utf8'),
        result: 'PASS',
      });
      cpIdx++;
    }
  }

  sim.flushSave();
  const serialized = JSON.stringify(g);
  const saveBytes = Buffer.byteLength(serialized, 'utf8');
  assert.ok(saveBytes <= 320 * 1024, `100h UTF-8 saveBytes (${saveBytes}) must remain well within 320KB bounded budget (<7% of 5MB localStorage)`);

  // Save/load round-trip into brand new SimulationManager
  const reloaded = game.decode(serialized);
  ensureSimState(reloaded);
  const sim2 = new SimulationManager();
  sim2.bindGameState(reloaded);
  const storyApi = sim2.story;

  const finalAudit = storyApi.getEventIntegrityReport();
  assert.equal(finalAudit.totalBrokenRefsCount, 0, '0 broken refs after 100h + save/load round-trip');
  assert.equal(storyApi.resolvePersistentEvent(coreAwaken.eventId).found, true, 'pet:awakened survived 100h');
  assert.equal(storyApi.resolvePersistentEvent(coreFirstVisit.eventId).found, true, 'region:first_visit survived 100h');
  assert.ok(storyApi.getCurrentSimTime() >= 360000, 'monotonic simTime persisted across 100h save/load');

  capacityRows.push({
    scenario: 'T05_100h_seed3901_after_flush_reload',
    activeEvents: reloaded.sim.events.items.length,
    archivedEvents: reloaded.sim.events.archive.length,
    totalBrokenRefs: finalAudit.totalBrokenRefsCount,
    brokenMemoryRefs: finalAudit.brokenMemoryRefsCount,
    brokenCausalRefs: finalAudit.brokenCausalRefsCount,
    unrecoverableLegacy: finalAudit.legacyUnrecoverableCount,
    saveBytes,
    result: 'PASS',
  });

  if (WRITE_ARTIFACTS) {
    fs.mkdirSync(path.join(ROOT, 'tests/fixtures'), { recursive: true });
    fs.writeFileSync(
      path.join(ROOT, 'tests/fixtures/v3.0.2-verified-story-save.json'),
      JSON.stringify(reloaded, null, 2) + '\n',
      'utf8'
    );
  }

  return `100h (360,000s) complete: active=${reloaded.sim.events.items.length}, archive=${reloaded.sim.events.archive.length}, saveBytes=${saveBytes}B, brokenRefs=0`;
});

/* ============================================================================
   T06 — YTL-008: Core `sinceSimTime` Specification & Boundary Matrix
   ============================================================================ */
await test('T06', 'YTL-008: sinceSimTime exact repro (3s & 9s with sinceSimTime=6), boundaries, omitted, invalid & legacy null', async () => {
  const g = makeRosterState(['por', 'pap', 'mel'], 3906);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3906);

  const ev3 = recordPersistentEvent(g.sim.events, {
    type: 'phenomenon:lab', simTime: 3, day: 1, phase: 0, participants: [petParticipant(g.pets[0])], importance: 3, summary: '3秒の現象',
  }, g.sim.seed, g);
  const ev9 = recordPersistentEvent(g.sim.events, {
    type: 'phenomenon:lab', simTime: 9, day: 1, phase: 0, participants: [petParticipant(g.pets[0])], importance: 3, summary: '9秒の現象',
  }, g.sim.seed, g);
  // Add a legacy archive record with simTime: null
  g.sim.events.archive.push({
    eventId: 'pe_legacy_null_ts',
    type: 'phenomenon:lab',
    simTime: null,
    day: 1,
    phase: 0,
    areaId: null,
    participants: [petParticipant(g.pets[0])],
    skills: [],
    tags: [],
    causeEventId: null,
    causeKind: 'spontaneous',
    relatedEventIds: [],
    chainId: null,
    importance: 3,
    summary: '時刻不明の旧イベント',
    retentionClass: EVENT_RETENTION_CLASSES.REFERENCED,
    recordKind: 'recovered_summary',
    isArchived: true,
    archivedAtSimTime: null,
  });

  const storyApi = sim.story;

  const cases = [
    { label: 'repro_since_6', filter: { type: 'phenomenon:lab', sinceSimTime: 6 }, expectedIds: [ev9.eventId] },
    { label: 'exact_boundary_3', filter: { type: 'phenomenon:lab', sinceSimTime: 3 }, expectedIds: [ev3.eventId, ev9.eventId] },
    { label: 'exact_boundary_9', filter: { type: 'phenomenon:lab', sinceSimTime: 9 }, expectedIds: [ev9.eventId] },
    { label: 'above_max_9.01', filter: { type: 'phenomenon:lab', sinceSimTime: 9.01 }, expectedIds: [] },
    { label: 'zero_excludes_legacy_null', filter: { type: 'phenomenon:lab', sinceSimTime: 0 }, expectedIds: [ev3.eventId, ev9.eventId] },
    { label: 'omitted_includes_legacy_null', filter: { type: 'phenomenon:lab' }, expectedIds: [ev3.eventId, ev9.eventId, 'pe_legacy_null_ts'] },
    { label: 'explicit_null_omitted', filter: { type: 'phenomenon:lab', sinceSimTime: null }, expectedIds: [ev3.eventId, ev9.eventId, 'pe_legacy_null_ts'] },
    { label: 'invalid_NaN', filter: { type: 'phenomenon:lab', sinceSimTime: Number.NaN }, expectedIds: [] },
    { label: 'invalid_Infinity', filter: { type: 'phenomenon:lab', sinceSimTime: Number.POSITIVE_INFINITY }, expectedIds: [] },
    { label: 'invalid_string', filter: { type: 'phenomenon:lab', sinceSimTime: '6' }, expectedIds: [] },
    { label: 'untilSimTime_5', filter: { type: 'phenomenon:lab', untilSimTime: 5 }, expectedIds: [ev3.eventId] },
    { label: 'window_3_to_6', filter: { type: 'phenomenon:lab', sinceSimTime: 3, untilSimTime: 6 }, expectedIds: [ev3.eventId] },
  ];

  for (const c of cases) {
    const actual = storyApi.queryPersistentEvents(c.filter);
    const actualIds = actual.map((e) => e.eventId).sort();
    const expectedSorted = [...c.expectedIds].sort();
    assert.deepEqual(actualIds, expectedSorted, `case ${c.label}: expected ${JSON.stringify(expectedSorted)}, got ${JSON.stringify(actualIds)}`);
    timeQueryRows.push({
      caseId: c.label,
      filter: JSON.stringify(c.filter),
      expectedCount: expectedSorted.length,
      actualCount: actualIds.length,
      matchedIds: actualIds.join(';'),
      result: 'PASS',
    });
  }

  assert.equal(storyApi.evaluateStoryCondition({ persistentEvent: { type: 'phenomenon:lab', sinceSimTime: 6, minCount: 1 } }), true);
  assert.equal(storyApi.evaluateStoryCondition({ persistentEvent: { type: 'phenomenon:lab', sinceSimTime: 6, minCount: 2 } }), false);
  assert.equal(storyApi.evaluateStoryCondition({ persistentEvent: { type: 'phenomenon:lab', sinceSimTime: 10, minCount: 1 } }), false);
  assert.equal(storyApi.evaluateStoryCondition({ persistentEvent: { type: 'phenomenon:lab', sinceSimTime: Number.NaN, minCount: 1 } }), false);

  return `${cases.length} time-query matrix cases + 4 StoryCondition checks passed`;
});

/* ============================================================================
   T07 — YTL-008: Compound Filters, Archive Search, Filter-Before-Limit, Immutability
   ============================================================================ */
await test('T07', 'YTL-008: Compound filters, includeArchived, filter-before-limit, consumedEventIds & zero mutation (YTL-002)', async () => {
  const g = makeRosterState(['por', 'pap', 'mel', 'cot'], 3907);
  const sim = new SimulationManager();
  sim.bindGameState(g, 3907);
  const porUid = g.pets[0].uid;
  const papUid = g.pets[1].uid;

  const oldEv1 = recordPersistentEvent(g.sim.events, {
    type: 'region:skill_reaction', simTime: 10, day: 1, phase: 0, areaId: 0,
    participants: [petParticipant(g.pets[0])], skills: ['発光'],
    chainId: 'chain_alpha', importance: 4, summary: '古い森のイベント1',
  }, g.sim.seed, g);
  const oldEv2 = recordPersistentEvent(g.sim.events, {
    type: 'region:skill_reaction', simTime: 20, day: 1, phase: 1, areaId: 0,
    participants: [petParticipant(g.pets[0])], skills: ['発光'],
    chainId: 'chain_alpha', importance: 4, summary: '古い森のイベント2',
  }, g.sim.seed, g);
  const targetEv = recordPersistentEvent(g.sim.events, {
    type: 'region:skill_reaction', simTime: 80, day: 2, phase: 0, areaId: 0,
    participants: [petParticipant(g.pets[0]), petParticipant(g.pets[1], 'partner')],
    skills: ['発光', '飛行'],
    chainId: 'chain_beta', importance: 4, summary: '新しい森のイベント',
  }, g.sim.seed, g);

  const archOrigin = recordCausalOriginEvent(g.sim.events, {
    simTime: 75, day: 2, phase: 0, areaId: 0,
    participants: [petParticipant(g.pets[0])],
    actionType: 'inspect_object',
    summary: 'アーカイブ原点',
  }, g.sim.seed, g);

  const storyApi = sim.story;
  const snapshotBefore = deepClone(g);

  // Filter-before-limit: limit=1 with sinceSimTime=50 MUST still find targetEv!
  const limited = storyApi.queryPersistentEvents({
    type: 'region:skill_reaction',
    areaId: 0,
    petUid: papUid,
    skill: '飛行',
    minImportance: 4,
    chainId: 'chain_beta',
    sinceSimTime: 50,
    limit: 1,
  });
  assert.equal(limited.length, 1);
  assert.equal(limited[0].eventId, targetEv.eventId);

  // includeArchived: true vs false
  const withArch = storyApi.queryPersistentEvents({ type: 'causal:action_origin', sinceSimTime: 70, includeArchived: true });
  assert.equal(withArch.length, 1);
  assert.equal(withArch[0].eventId, archOrigin.eventId);
  assert.equal(withArch[0].isArchived, true);
  assert.equal(withArch[0].recordKind, 'archive_summary');

  const withoutArch = storyApi.queryPersistentEvents({ type: 'causal:action_origin', sinceSimTime: 70, includeArchived: false });
  assert.equal(withoutArch.length, 0);

  // evaluateStoryCondition with consumedEventIds + sinceSimTime
  assert.equal(
    storyApi.evaluateStoryCondition(
      { requireUnconsumedEvent: true, persistentEvent: { type: 'region:skill_reaction', sinceSimTime: 5, minCount: 1 } },
      { consumedEventIds: [oldEv1.eventId, oldEv2.eventId] }
    ),
    true
  );
  assert.equal(
    storyApi.evaluateStoryCondition(
      { requireUnconsumedEvent: true, persistentEvent: { type: 'region:skill_reaction', sinceSimTime: 5, minCount: 1 } },
      { consumedEventIds: [oldEv1.eventId, oldEv2.eventId, targetEv.eventId] }
    ),
    false
  );

  // Immutability check (YTL-002)
  assert.equal(Object.isFrozen(limited), true);
  assert.equal(Object.isFrozen(limited[0]), true);
  assert.deepEqual(g, snapshotBefore, 'query/evaluateStoryCondition must never mutate game state');

  timeQueryRows.push({
    caseId: 'compound_filter_before_limit',
    filter: 'type+area+petUid+skill+minImportance+chainId+sinceSimTime=50+limit=1',
    expectedCount: 1,
    actualCount: limited.length,
    matchedIds: limited.map((e) => e.eventId).join(';'),
    result: 'PASS',
  });
  timeQueryRows.push({
    caseId: 'archive_inclusion_toggle',
    filter: 'includeArchived=true vs false',
    expectedCount: 1,
    actualCount: withArch.length,
    matchedIds: withArch.map((e) => e.eventId).join(';'),
    result: 'PASS',
  });

  return `filter-before-limit=OK, archiveToggle=(1 vs 0), consumedEventIds=OK, stateImmutable=OK`;
});

/* ============================================================================
   T08 — YTL-008: Monotonic simTime Across Save/Load & Screen Transitions
   ============================================================================ */
await test('T08', 'YTL-008: Logical simTime stays monotonic across screen transitions, save/load, evolve & fuse', async () => {
  const g = makeRosterState(['por', 'pap', 'mel'], 3908);
  const sim1 = new SimulationManager();
  sim1.bindGameState(g, 3908);
  sim1.syncContext(g, 'lab', null);

  sim1.stepSimulation(450, 0.1); // 45.0s
  const tBefore = sim1.story.getCurrentSimTime();
  assert.ok(tBefore >= 44.9 && tBefore <= 45.2, `expected ~45s, got ${tBefore}`);

  const evBefore = recordPersistentEvent(g.sim.events, {
    type: 'phenomenon:lab', simTime: tBefore, day: 1, phase: 0, participants: [petParticipant(g.pets[0])], importance: 3, summary: 'リロード前イベント',
  }, g.sim.seed, g);

  // Screen transition lab -> pets -> lab (flushes save)
  sim1.syncContext(g, 'pets', null);
  sim1.syncContext(g, 'lab', null);
  sim1.stepSimulation(50, 0.1); // +5s => 50.0s
  sim1.flushSave();

  // Save/load into a brand new SimulationManager
  const reloaded = game.decode(JSON.stringify(g));
  ensureSimState(reloaded);
  const sim2 = new SimulationManager();
  sim2.bindGameState(reloaded);
  sim2.syncContext(reloaded, 'lab', null);

  const tAfterReload = sim2.story.getCurrentSimTime();
  assert.ok(tAfterReload >= 49.9, `simTime must NOT reset to 0 after reload (got ${tAfterReload})`);

  sim2.stepSimulation(150, 0.1); // +15s => 65.0s
  const tLater = sim2.story.getCurrentSimTime();
  assert.ok(tLater >= 64.9);

  // Verify evolution/fusion helpers record monotonic simTime (not 0)
  recordEvolutionInSim(reloaded, reloaded.pets[0], tLater);
  const evoEvs = sim2.story.queryPersistentEvents({ type: 'pet:evolved', sinceSimTime: 60 });
  assert.equal(evoEvs.length, 1, 'pet:evolved must carry monotonic simTime >= 60');

  recordFusionBirthInSim(reloaded, reloaded.pets[2], reloaded.pets[0], reloaded.pets[1], sim2.rng, tLater + 2);
  const fuseEvs = sim2.story.queryPersistentEvents({ type: 'pet:fused', sinceSimTime: 66 });
  assert.equal(fuseEvs.length, 1, 'pet:fused must carry monotonic simTime >= 66');

  // Old event at 45s must NOT match sinceSimTime: 55
  const afterReloadOnly = sim2.story.queryPersistentEvents({ sinceSimTime: 55 });
  assert.equal(afterReloadOnly.some((e) => e.eventId === evBefore.eventId), false, 'pre-reload event (45s) excluded by sinceSimTime=55');
  assert.equal(afterReloadOnly.some((e) => e.type === 'pet:evolved'), true);

  timeQueryRows.push({
    caseId: 'monotonic_reload_simTime',
    filter: 'tBefore=45 -> reload(50) -> +15(65), sinceSimTime=55',
    expectedCount: afterReloadOnly.length,
    actualCount: afterReloadOnly.length,
    matchedIds: afterReloadOnly.map((e) => e.eventId).join(';'),
    result: 'PASS',
  });

  return `tBefore=${tBefore.toFixed(1)}s -> reload=${tAfterReload.toFixed(1)}s -> later=${tLater.toFixed(1)}s, evolve/fuse monotonic=OK`;
});

/* ============================================================================
   T09 — YTL-009: Real ui.mjs Auto-Rotation DOM Sync (6-Pet & 10-Pet Rosters)
   ============================================================================ */
await test('T09', 'YTL-009: Real ui.mjs synchronizes .workshop-actors DOM on auto-rotation for 6-pet & 10-pet rosters', async () => {
  const scenarios = [
    { name: 'roster_6_pets', speciesList: ROSTER_6, seed: 3909 },
    { name: 'roster_10_pets', speciesList: ROSTER_10, seed: 3910 },
  ];

  const summaries = [];
  for (const sc of scenarios) {
    const env = createMiniBrowserEnv();
    env.install();
    try {
      const gInit = makeRosterState(sc.speciesList, sc.seed);
      const originalParty = [...gInit.party];
      env.storageMap.set(game.SAVE, JSON.stringify(gInit));
      env.storageMap.set(game.SAVE + '-settings', JSON.stringify({
        music: 0, sfx: 0, mute: true, reduce: false,
        simEnabled: true, simAudio: false, envIntensity: 'normal', particleDensity: 'normal', debugPanel: false,
      }));

      const modUrl = new URL(`../ui.mjs?ytl009=${sc.name}_${Date.now()}`, import.meta.url);
      await import(modUrl.href);
      const sim = env.win.__yumeiroSim;
      assert.ok(sim, 'window.__yumeiroSim should be exposed by ui.mjs');

      // Click "continue" on title screen -> enters lab
      const continueBtn = env.app.querySelector('[data-act="continue"]');
      assert.ok(continueBtn, 'continue button must exist on title screen');
      env.doc.dispatchClickOn(continueBtn);

      const getDomActorNodes = () => env.app.querySelectorAll('.workshop-actors [data-sim-uid]');
      const getDomUids = () => getDomActorNodes().map((n) => Number(n.getAttribute('data-sim-uid')));
      const getInternalUids = () => sim.getLabResidents().map((a) => a.uid);

      const beforeInternal = getInternalUids();
      const beforeDom = getDomUids();
      assert.equal(beforeInternal.length, SIM_LIMITS.maxLabAgents, `${sc.name}: 5 internal residents`);
      assert.deepEqual([...beforeDom].sort((a, b) => a - b), [...beforeInternal].sort((a, b) => a - b), `${sc.name}: initial DOM matches internal`);
      assert.equal(new Set(beforeDom).size, beforeDom.length, 'no duplicate DOM nodes initially');

      // Step simulation past autoRotateIntervalSec until automatic rotation fires!
      let rotated = false;
      for (let i = 0; i < 400; i++) {
        sim.stepSimulation(10, 0.25);
        const nowInternal = getInternalUids();
        if (JSON.stringify(nowInternal) !== JSON.stringify(beforeInternal)) {
          rotated = true;
          break;
        }
      }
      assert.equal(rotated, true, `${sc.name}: automatic rotation must trigger during workshop idle`);

      const afterInternal = getInternalUids();
      const afterDom = getDomUids();
      const departedUids = beforeInternal.filter((u) => !afterInternal.includes(u));
      const enteredUids = afterInternal.filter((u) => !beforeInternal.includes(u));
      assert.ok(departedUids.length >= 1 && enteredUids.length >= 1, 'at least one pet rotated out & one rotated in');

      // Core YTL-009 assertions (WITHOUT calling full render()!)
      assert.deepEqual([...afterDom].sort((a, b) => a - b), [...afterInternal].sort((a, b) => a - b), `${sc.name}: DOM UIDs must match internal UIDs 1-to-1 immediately after auto-rotation`);
      assert.equal(new Set(afterDom).size, afterDom.length, `${sc.name}: zero duplicate DOM nodes`);

      for (const outUid of departedUids) {
        assert.equal(env.app.querySelector(`.workshop-actors [data-sim-uid="${outUid}"]`), null, `departed UID ${outUid} removed from DOM`);
      }

      for (const inUid of enteredUids) {
        const node = env.app.querySelector(`.workshop-actors [data-sim-uid="${inUid}"]`);
        assert.ok(node, `new resident UID ${inUid} must exist in DOM`);
        assert.equal(node.getAttribute('data-act'), 'greetLabPet', 'new node has greetLabPet action');
        assert.equal(node.getAttribute('data-arg'), String(inUid), 'new node has matching data-arg');
        assert.ok(node.querySelector('img')?.getAttribute('src')?.includes('species-'), 'new node renders species art img');
        assert.ok(node.querySelector('.actor-shadow'), 'new node has shadow');
        assert.ok(node.querySelector('.actor-nameplate'), 'new node has nameplate');
        assert.ok(node.querySelector('.sim-emotion-badge'), 'new node has emotion badge');
        // syncLabDOMNow must have populated live coordinates & FSM attributes immediately!
        assert.ok(node.style.getPropertyValue('--actor-x').endsWith('%'), 'new node has live --actor-x');
        assert.ok(node.style.getPropertyValue('--actor-y').endsWith('%'), 'new node has live --actor-y');
        assert.ok(node.dataset.fsm, 'new node has live data-fsm');
        assert.ok(node.dataset.action, 'new node has live data-action');

        // Click the newly inserted DOM node -> must greet the NEW resident!
        env.doc.dispatchClickOn(node);
        const whisper = env.app.querySelector('.ws-whisper');
        const detailBtn = env.app.querySelector('.ws-sim-detail-btn');
        const petObj = sim.gameState.pets.find((p) => p.uid === inUid);
        assert.ok(whisper?.textContent.includes(petObj.name), `clicking new node UID ${inUid} greets ${petObj.name}`);
        assert.equal(detailBtn?.getAttribute('data-arg'), String(inUid), 'detail button points to new resident UID');
      }

      // Bench count label updated
      const rotBtn = env.app.querySelector('.ws-rotate-btn');
      const expectedBench = sc.speciesList.length - SIM_LIMITS.maxLabAgents;
      assert.ok(rotBtn?.textContent.includes(`控え${expectedBench}体`), `bench count updated to ${expectedBench}`);

      // Formal g.party MUST remain 100% untouched!
      assert.deepEqual(sim.gameState.party, originalParty, `${sc.name}: formal g.party untouched`);

      labSyncRows.push({
        scenario: sc.name,
        rosterSize: sc.speciesList.length,
        beforeUids: beforeInternal.join(';'),
        afterInternalUids: afterInternal.join(';'),
        afterDomUids: afterDom.join(';'),
        departedRemoved: departedUids.join(';'),
        enteredRendered: enteredUids.join(';'),
        duplicateNodes: afterDom.length - new Set(afterDom).size,
        partyUntouched: true,
        result: 'PASS',
      });
      summaries.push(`${sc.name}(${departedUids}->${enteredUids})`);
    } finally {
      env.restore();
    }
  }

  return summaries.join(', ');
});

/* ============================================================================
   T10 — YTL-009: Protection, Stale Greeting Clear, Manual/Pin/Nav/Settings/Reload & Listener Cap
   ============================================================================ */
await test('T10', 'YTL-009: Observed protection, stale greeting clear, manual swap, pin, nav/settings/reload & 0 listener leaks', async () => {
  const env = createMiniBrowserEnv();
  env.install();
  try {
    const gInit = makeRosterState(ROSTER_8, 3911);
    const originalParty = [...gInit.party];
    env.storageMap.set(game.SAVE, JSON.stringify(gInit));
    env.storageMap.set(game.SAVE + '-settings', JSON.stringify({
      music: 0, sfx: 0, mute: true, reduce: false,
      simEnabled: true, simAudio: false, envIntensity: 'normal', particleDensity: 'normal', debugPanel: false,
    }));

    const modUrl = new URL(`../ui.mjs?ytl009_lifecycle=${Date.now()}`, import.meta.url);
    await import(modUrl.href);
    const sim = env.win.__yumeiroSim;

    // Enter lab
    env.doc.dispatchClickOn(env.app.querySelector('[data-act="continue"]'));
    const countRotListeners = () => (sim.eventBus.listeners.get('lab:residents_rotated')?.size ?? 0);
    assert.equal(countRotListeners(), 1, 'exactly 1 lab:residents_rotated listener bound');

    const getDomUids = () => env.app.querySelectorAll('.workshop-actors [data-sim-uid]').map((n) => Number(n.getAttribute('data-sim-uid')));
    const getInternalUids = () => sim.getLabResidents().map((a) => a.uid);

    // 1. Greet rotatable resident (non-party slot) -> protected during playerInteractGraceSec
    const partySet = new Set(sim.gameState.party);
    const rotatable = sim.getLabResidents().find((a) => !partySet.has(a.uid));
    assert.ok(rotatable, 'should have non-party rotatable resident');
    const targetNode = env.app.querySelector(`.workshop-actors [data-sim-uid="${rotatable.uid}"]`);
    env.doc.dispatchClickOn(targetNode);
    assert.equal(env.app.querySelector('.ws-sim-detail-btn')?.getAttribute('data-arg'), String(rotatable.uid));

    // Attempt auto-rotation while target is actively observed -> MUST NOT rotate target out!
    const rotDuringGrace = sim.rotateLabResidents({ count: 2, forceSafe: false, reason: 'auto' });
    assert.equal(rotDuringGrace.outUids.includes(rotatable.uid), false, 'observed/recently-greeted pet is protected from auto-rotation');

    // 2. Advance past playerInteractGraceSec and clear observed lock -> rotate target out -> stale labInteraction MUST clear!
    sim.setObservedLabPet(null);
    sim.clock.elapsedSec += ROTATION_CONFIG.playerInteractGraceSec + 5;
    let rotatedOut = false;
    for (let k = 0; k < 6; k++) {
      const r = sim.rotateLabResidents({ count: 1, forceSafe: true, reason: 'auto' });
      if (r.outUids.includes(rotatable.uid)) { rotatedOut = true; break; }
    }
    assert.equal(rotatedOut, true, 'previously greeted pet can rotate out cleanly after grace expires');
    assert.equal(env.app.querySelector('.ws-sim-detail-btn'), null, 'stale greeting action row cleared when greeted pet rotated out');
    assert.ok(env.app.querySelector('.ws-whisper')?.textContent.includes('ティティ'), 'whisper reverted cleanly to Titi');

    // 3. Manual swap button (`rotateLab`)
    const rotBtn = env.app.querySelector('[data-act="rotateLab"]');
    assert.ok(rotBtn, 'manual rotate button exists');
    env.doc.dispatchClickOn(rotBtn);
    assert.deepEqual([...getDomUids()].sort((a, b) => a - b), [...getInternalUids()].sort((a, b) => a - b), 'manual swap keeps 1-to-1 DOM parity');

    // 4. Pinning a bench pet (togglePinLabPet)
    const activeSet = new Set(getInternalUids());
    const benchPet = sim.gameState.pets.find((p) => !activeSet.has(p.uid));
    assert.ok(benchPet, 'should have a bench pet');
    const pinRes = sim.togglePinLabPet(benchPet.uid);
    assert.equal(pinRes.ok, true);
    assert.equal(pinRes.pinned, true);
    assert.ok(getDomUids().includes(benchPet.uid), 'pinned bench pet appears immediately in workshop DOM');
    assert.deepEqual([...getDomUids()].sort((a, b) => a - b), [...getInternalUids()].sort((a, b) => a - b), 'pin keeps 1-to-1 DOM parity');
    sim.togglePinLabPet(benchPet.uid);

    // 5. Screen transitions (lab -> pets -> lab × 3 cycles)
    for (let c = 0; c < 3; c++) {
      env.doc.dispatchClickOn(env.app.querySelector('[data-act="nav"][data-arg="pets"]'));
      env.doc.dispatchClickOn(env.app.querySelector('[data-act="nav"][data-arg="lab"]'));
      assert.deepEqual([...getDomUids()].sort((a, b) => a - b), [...getInternalUids()].sort((a, b) => a - b), `screen return cycle ${c + 1} keeps 1-to-1 DOM parity`);
      assert.equal(new Set(getDomUids()).size, getDomUids().length, 'zero duplicate DOM nodes after screen return');
    }

    // 6. Settings simEnabled OFF -> ON
    env.doc.dispatchClickOn(env.app.querySelector('[data-act="settings"]'));
    const simToggle = env.dialog.querySelector('#simEnabled');
    assert.ok(simToggle, '#simEnabled checkbox exists in settings');
    simToggle.checked = false;
    env.doc.dispatchChangeOn(simToggle);
    assert.equal(sim.settings.simEnabled, false);
    simToggle.checked = true;
    env.doc.dispatchChangeOn(simToggle);
    assert.equal(sim.settings.simEnabled, true);
    env.doc.dispatchClickOn(env.dialog.querySelector('[data-act="close"]'));
    assert.deepEqual([...getDomUids()].sort((a, b) => a - b), [...getInternalUids()].sort((a, b) => a - b), 'simEnabled OFF->ON preserves 1-to-1 DOM parity');

    // 7. Storage reload (`reloadIfChanged`)
    const reloadedSave = deepClone(sim.gameState);
    reloadedSave.rp += 1;
    env.storageMap.set(game.SAVE, JSON.stringify(reloadedSave));
    env.win.dispatchWindowEvent('storage', { key: game.SAVE });
    assert.deepEqual([...getDomUids()].sort((a, b) => a - b), [...getInternalUids()].sort((a, b) => a - b), 'storage reload preserves 1-to-1 DOM parity');

    // Listener count MUST STILL BE 1 (zero leak!) & formal g.party untouched!
    assert.equal(countRotListeners(), 1, 'listener count stays strictly 1 across all transitions & reloads');
    assert.deepEqual(sim.gameState.party, originalParty, 'formal g.party remains untouched across all lifecycle tests');

    labSyncRows.push({
      scenario: 'lifecycle_protect_manual_pin_nav_settings_reload',
      rosterSize: 8,
      beforeUids: '8-pet-roster',
      afterInternalUids: getInternalUids().join(';'),
      afterDomUids: getDomUids().join(';'),
      departedRemoved: String(rotatable.uid),
      enteredRendered: String(benchPet.uid),
      duplicateNodes: getDomUids().length - new Set(getDomUids()).size,
      partyUntouched: true,
      result: 'PASS',
    });

    return `protected=OK, staleClear=OK, manualSwap=OK, pin=OK, navCycles=3, simToggle=OK, reload=OK, listeners=${countRotListeners()}`;
  } finally {
    env.restore();
  }
});

/* ============================================================================
   WRITE VERIFICATION ARTIFACT CSVs & PRINT SUMMARY
   ============================================================================ */
if (WRITE_ARTIFACTS) {
  writeCsv(
    path.join(ROOT, 'yumeiro-v3.0.2-event-capacity-metrics.csv'),
    ['scenario', 'activeEvents', 'archivedEvents', 'totalBrokenRefs', 'brokenMemoryRefs', 'brokenCausalRefs', 'unrecoverableLegacy', 'saveBytes', 'result'],
    capacityRows
  );
  writeCsv(
    path.join(ROOT, 'yumeiro-v3.0.2-time-query-results.csv'),
    ['caseId', 'filter', 'expectedCount', 'actualCount', 'matchedIds', 'result'],
    timeQueryRows
  );
  writeCsv(
    path.join(ROOT, 'yumeiro-v3.0.2-lab-sync-results.csv'),
    ['scenario', 'rosterSize', 'beforeUids', 'afterInternalUids', 'afterDomUids', 'departedRemoved', 'enteredRendered', 'duplicateNodes', 'partyUntouched', 'result'],
    labSyncRows
  );
}

const passed = results.filter((r) => r.ok).length;
const failed = results.filter((r) => !r.ok).length;
console.log('====================================================================');
console.log(`VER.3.0.2 TARGETED VERIFICATION SUMMARY: ${passed}/${results.length} PASSED, ${failed} FAILED`);
console.log('====================================================================');
if (failed > 0) process.exit(1);
