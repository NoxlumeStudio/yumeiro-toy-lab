import {areas,species,skills} from '../data.mjs';
import {regionalResearch} from '../research.mjs';
import {isStoryAssetRegistered} from './story-assets.mjs';
import {KNOWN_CONDITION_KEYS} from './story-conditions.mjs';
import {CHAPTER_MAP} from './story-chapters.mjs';
import {RESEARCH_FIELD_MAP, RESEARCH_TASK_MAP} from './v33-research-data.mjs';

/* ==========================================================================
   STATIC SCENARIO DATA VALIDATOR (Ver.3.1 — Section 20-48 & 26-02)
   Checks:
   - Unique event IDs & valid chapter IDs
   - Valid asset IDs (official 132 + Ver.3.1 story asset catalog + $cast refs)
   - Valid formal areaId, nodeId, researchId, speciesId, skill names
   - Valid condition keys recursively
   - Valid choice targets & goto labels, no infinite unconditional loops
   - No placeholder text ("ここに会話", "TBD", "TODO", "後日制作")
   - Valid template variables (no unknown top-level namespaces)
   ========================================================================== */

const VALID_STEP_TYPES = new Set([
  'say', 'narrate', 'letter', 'journal', 'observe',
  'bg', 'portrait', 'pet', 'prop', 'fx', 'bgm', 'se',
  'wait', 'choice', 'branch', 'goto', 'setFlag', 'memoryMontage', 'end'
]);

const VALID_CAST_REFS = new Set([
  '$starter', '$starterToy', '$leader', '$helper', '$companion', '$wild', '$friendA', '$friendB',
  '$focus', '$pairA', '$pairB'
]);

const VALID_TEMPLATE_ROOTS = new Set([
  'starterId', 'starter', 'starterToy', 'leader', 'helper', 'companion',
  'partyNames', 'friendPair', 'wild', 'activePhenomenon', 'area', 'day', 'phaseName', 'petCount', 'doneCount',
  'focus', 'pair', 'emergent'
]);

const FORBIDDEN_PLACEHOLDER_PATTERNS = [
  /ここに会話/,
  /後日制作/,
  /仮テキスト/,
  /\bTODO\b/i,
  /\bTBD\b/i,
  /プレースホルダー/
];

function validateConditionObject(cond, path, errors, allEventIds) {
  if (cond === null || cond === undefined || typeof cond === 'boolean') return;
  if (typeof cond !== 'object' || Array.isArray(cond)) {
    errors.push(`${path}: condition must be an object or boolean`);
    return;
  }
  for (const [k, v] of Object.entries(cond)) {
    if (!KNOWN_CONDITION_KEYS.has(k)) {
      errors.push(`${path}: unknown condition key "${k}"`);
      continue;
    }
    if (k === 'allOf' || k === 'anyOf') {
      if (!Array.isArray(v)) {
        errors.push(`${path}.${k}: must be an array`);
      } else {
        v.forEach((sub, idx) => validateConditionObject(sub, `${path}.${k}[${idx}]`, errors, allEventIds));
      }
    } else if (k === 'not') {
      validateConditionObject(v, `${path}.not`, errors, allEventIds);
    } else if ((k === 'areaOpen' || k === 'areaDone' || k === 'areaNotDone' || k === 'visitedArea' || k === 'tripArea' || k === 'justReturnedArea' || k === 'justRestoredArea') && (!Number.isInteger(v) || v < 0 || v >= areas.length)) {
      errors.push(`${path}.${k}: invalid areaId ${v}`);
    } else if (k === 'researchHas') {
      const reg = regionalResearch[v?.areaId];
      if (!reg || !reg.required.some(r => r.id === v?.id)) {
        errors.push(`${path}.researchHas: invalid areaId/id (${v?.areaId}/${v?.id})`);
      }
      if (v?.includePending !== undefined && typeof v.includePending !== 'boolean') {
        errors.push(`${path}.researchHas.includePending: must be boolean`);
      }
    } else if (k === 'researchAllDone') {
      const areaId = typeof v === 'number' ? v : v?.areaId;
      if (!Number.isInteger(areaId) || areaId < 0 || areaId >= areas.length) {
        errors.push(`${path}.researchAllDone: invalid areaId (${areaId})`);
      }
      if (typeof v === 'object' && v !== null && v.includePending !== undefined && typeof v.includePending !== 'boolean') {
        errors.push(`${path}.researchAllDone.includePending: must be boolean`);
      }
    } else if (k === 'hasSpecies' && !Object.hasOwn(species, v)) {
      errors.push(`${path}.hasSpecies: unknown species "${v}"`);
    } else if (k === 'focusSpecies') {
      const spId = typeof v === 'string' ? v : v?.id;
      if (!spId || !Object.hasOwn(species, spId)) {
        errors.push(`${path}.focusSpecies: unknown species "${spId}"`);
      }
    } else if (k === 'simRegionState') {
      if (!v || !Number.isInteger(v.areaId) || v.areaId < 0 || v.areaId >= areas.length) {
        errors.push(`${path}.simRegionState: invalid areaId ${v?.areaId}`);
      }
    } else if ((k === 'hasSkill' || k === 'partyHasSkill') && !skills.includes(v)) {
      errors.push(`${path}.${k}: unknown skill "${v}"`);
    } else if ((k === 'storyCompleted' || k === 'storyNotCompleted') && allEventIds && !allEventIds.has(v)) {
      errors.push(`${path}.${k}: references unknown eventId "${v}"`);
    } else if (k === 'v33PostClearAreaObserved' && (!Number.isInteger(v) || v < 0 || v >= areas.length)) {
      errors.push(`${path}.${k}: invalid areaId ${v}`);
    } else if (k === 'v33ResearchCompleted' && !RESEARCH_TASK_MAP[v]) {
      errors.push(`${path}.${k}: unknown research task "${v}"`);
    }
  }
}

function validateAssetRef(ref, path, errors) {
  if (!ref) return;
  if (VALID_CAST_REFS.has(ref)) return;
  if (!isStoryAssetRegistered(ref)) {
    errors.push(`${path}: unregistered asset "${ref}"`);
  }
}

function validateTextTemplate(text, path, errors) {
  if (typeof text !== 'string') return;
  for (const pat of FORBIDDEN_PLACEHOLDER_PATTERNS) {
    if (pat.test(text)) {
      errors.push(`${path}: contains forbidden placeholder pattern ${pat}`);
    }
  }
  const matches = text.matchAll(/\{\{([a-zA-Z0-9_.]+)\}\}/g);
  for (const m of matches) {
    const root = m[1].split('.')[0];
    if (!VALID_TEMPLATE_ROOTS.has(root)) {
      errors.push(`${path}: unknown template variable "{{${m[1]}}}"`);
    }
  }
}

export function validateStoryEvents(events) {
  const errors = [];
  const warnings = [];
  const seenIds = new Set();
  const allEventIds = new Set(events.map(e => e?.id).filter(Boolean));

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const prefix = `event[${i}](${ev?.id ?? 'no-id'})`;

    if (!ev || typeof ev !== 'object') {
      errors.push(`${prefix}: event must be an object`);
      continue;
    }
    if (!ev.id || typeof ev.id !== 'string') {
      errors.push(`${prefix}: missing string id`);
    } else if (seenIds.has(ev.id)) {
      errors.push(`${prefix}: duplicate event id "${ev.id}"`);
    } else {
      seenIds.add(ev.id);
    }

    if (!ev.title || typeof ev.title !== 'string') errors.push(`${prefix}: missing title`);
    if (!ev.chapterId || !CHAPTER_MAP[ev.chapterId]) {
      if (!ev.developerSampleOnly) {
        errors.push(`${prefix}: invalid chapterId "${ev.chapterId}"`);
      }
    }
    if (ev.areaId !== null && ev.areaId !== undefined) {
      if (!Number.isInteger(ev.areaId) || ev.areaId < 0 || ev.areaId >= areas.length) {
        errors.push(`${prefix}: invalid areaId ${ev.areaId}`);
      } else if (ev.nodeId && !Object.hasOwn(areas[ev.areaId].nodes, ev.nodeId)) {
        errors.push(`${prefix}: invalid nodeId "${ev.nodeId}" for area ${ev.areaId}`);
      }
    }
    if (ev.defaultBg) validateAssetRef(ev.defaultBg, `${prefix}.defaultBg`, errors);
    if (Array.isArray(ev.requires)) {
      for (const reqId of ev.requires) {
        if (!allEventIds.has(reqId)) errors.push(`${prefix}.requires: unknown eventId "${reqId}"`);
      }
    }
    if (ev.chainNext && !allEventIds.has(ev.chainNext)) {
      errors.push(`${prefix}.chainNext: unknown eventId "${ev.chainNext}"`);
    }

    validateConditionObject(ev.conditions, `${prefix}.conditions`, errors, allEventIds);

    if (!Array.isArray(ev.steps) || ev.steps.length === 0) {
      errors.push(`${prefix}: steps must be a non-empty array`);
      continue;
    }

    const labels = new Set();
    for (const s of ev.steps) {
      if (s?.id) labels.add(s.id);
      if (s?.label) labels.add(s.label);
    }

    const stepIdSeen = new Set();
    let presentableCount = 0;

    for (let j = 0; j < ev.steps.length; j++) {
      const s = ev.steps[j];
      const sp = `${prefix}.steps[${j}](${s?.id ?? 'anon'})`;
      if (!s || !VALID_STEP_TYPES.has(s.type)) {
        errors.push(`${sp}: invalid step type "${s?.type}"`);
        continue;
      }
      if (s.id) {
        if (stepIdSeen.has(s.id)) errors.push(`${sp}: duplicate step id "${s.id}"`);
        stepIdSeen.add(s.id);
      }

      if (s.when) validateConditionObject(s.when, `${sp}.when`, errors, allEventIds);
      if (s.bg) validateAssetRef(s.bg, `${sp}.bg`, errors);
      if (s.asset && ['bg', 'portrait', 'pet', 'prop'].includes(s.type)) {
        validateAssetRef(s.asset, `${sp}.asset`, errors);
      }
      if (s.portrait) validateAssetRef(s.portrait, `${sp}.portrait`, errors);
      if (s.portraitRight) validateAssetRef(s.portraitRight, `${sp}.portraitRight`, errors);
      if (s.pet) validateAssetRef(s.pet, `${sp}.pet`, errors);
      if (s.prop) validateAssetRef(s.prop, `${sp}.prop`, errors);

      if (['say', 'narrate', 'letter', 'journal', 'observe'].includes(s.type)) {
        presentableCount++;
        if (typeof s.text !== 'string' || !s.text.trim()) {
          errors.push(`${sp}: missing dialogue text`);
        } else {
          validateTextTemplate(s.text, `${sp}.text`, errors);
        }
        if (s.speaker) validateTextTemplate(s.speaker, `${sp}.speaker`, errors);
        if (s.title) validateTextTemplate(s.title, `${sp}.title`, errors);
      } else if (s.type === 'memoryMontage') {
        presentableCount++;
      } else if (s.type === 'choice') {
        presentableCount++;
        if (!Array.isArray(s.options) || s.options.length < 2) {
          errors.push(`${sp}: choice step must have at least 2 options`);
        } else {
          for (const opt of s.options) {
            if (!opt.id || !opt.label) errors.push(`${sp}: choice option missing id or label`);
            validateTextTemplate(opt.label, `${sp}.option(${opt.id}).label`, errors);
            if (opt.when) validateConditionObject(opt.when, `${sp}.option(${opt.id}).when`, errors, allEventIds);
            if (opt.goto && !labels.has(opt.goto)) {
              errors.push(`${sp}: choice option "${opt.id}" jumps to unknown label "${opt.goto}"`);
            }
          }
        }
      } else if (s.type === 'goto') {
        if (!s.target || !labels.has(s.target)) {
          errors.push(`${sp}: goto target "${s.target}" not found`);
        } else {
          const targetIdx = ev.steps.findIndex(x => x.id === s.target || x.label === s.target);
          if (targetIdx <= j && !s.when) {
            errors.push(`${sp}: unconditional backward goto to "${s.target}" risks infinite loop`);
          }
        }
      } else if (s.type === 'branch') {
        for (const c of (s.cases ?? [])) {
          validateConditionObject(c.when, `${sp}.case.when`, errors, allEventIds);
          if (!c.goto || !labels.has(c.goto)) {
            errors.push(`${sp}: branch goto "${c.goto}" not found`);
          }
        }
        if (s.elseGoto && !labels.has(s.elseGoto)) {
          errors.push(`${sp}: branch elseGoto "${s.elseGoto}" not found`);
        }
      }
    }

    if (presentableCount === 0) {
      errors.push(`${prefix}: event has zero presentable steps`);
    }
  }

  return {
    ok: errors.length === 0,
    totalEvents: events.length,
    errors,
    warnings
  };
}

export function validateResearchTasks(tasks, allEventIds = null) {
  const errors = [];
  const ids = new Set();
  const byId = new Map();

  for (const t of (tasks || [])) {
    if (!t?.id) {
      errors.push('research task missing id');
      continue;
    }
    if (ids.has(t.id)) errors.push(`duplicate research task id "${t.id}"`);
    ids.add(t.id);
    byId.set(t.id, t);
    if (!RESEARCH_FIELD_MAP[t.fieldId]) {
      errors.push(`task(${t.id}): invalid fieldId "${t.fieldId}"`);
    }
    if (!['basic', 'applied', 'synthesis'].includes(t.tier)) {
      errors.push(`task(${t.id}): invalid tier "${t.tier}"`);
    }
    for (const evId of (t.relatedEventIds || [])) {
      if (allEventIds && !allEventIds.has(evId)) {
        errors.push(`task(${t.id}): relatedEventId "${evId}" not found`);
      }
    }
  }

  // Acyclic prerequisite DAG verification
  const visitState = new Map(); // 0=unvisited, 1=visiting, 2=visited
  const checkCycle = (id, stack = []) => {
    const st = visitState.get(id) || 0;
    if (st === 1) {
      errors.push(`circular research prerequisite detected: ${[...stack, id].join(' -> ')}`);
      return;
    }
    if (st === 2) return;
    visitState.set(id, 1);
    const t = byId.get(id);
    for (const pre of (t?.prerequisites || [])) {
      if (!byId.has(pre)) {
        errors.push(`task(${id}): unknown prerequisite "${pre}"`);
      } else {
        checkCycle(pre, [...stack, id]);
      }
    }
    visitState.set(id, 2);
  };
  for (const id of ids) checkCycle(id, []);

  return {
    ok: errors.length === 0,
    totalTasks: byId.size,
    errors
  };
}
