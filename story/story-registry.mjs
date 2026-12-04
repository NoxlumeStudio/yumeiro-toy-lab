import {ACT1_EVENTS} from './data/act1-prologue-ch2.mjs';
import {ACT2_EVENTS} from './data/act2-ch3-ch5.mjs';
import {ACT3_EVENTS} from './data/act3-final-epilogue.mjs';
import {StoryEngine} from './story-engine.mjs';

/* ==========================================================================
   MAIN STORY REGISTRY (Ver.3.1 — 56 Complete Events across 8 Chapters)
   - Developer sample events in `./samples/` are intentionally NOT registered
     here so they never appear in formal gameplay.
   ========================================================================== */

export const MAIN_STORY_EVENTS = Object.freeze([
  ...ACT1_EVENTS,
  ...ACT2_EVENTS,
  ...ACT3_EVENTS
]);

export function createMainStoryEngine(options = {}) {
  const engine = new StoryEngine(options);
  engine.registerEvents(MAIN_STORY_EVENTS);
  return engine;
}
