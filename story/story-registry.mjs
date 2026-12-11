import {ACT1_EVENTS} from './data/act1-prologue-ch2.mjs';
import {ACT2_EVENTS} from './data/act2-ch3-ch5.mjs';
import {ACT3_EVENTS} from './data/act3-final-epilogue.mjs';
import {V32_SPECIES_EVENTS_PART1} from './data/v32-species-part1.mjs';
import {V32_SPECIES_EVENTS_PART2} from './data/v32-species-part2.mjs';
import {V32_INDIVIDUAL_EVENTS} from './data/v32-individual-stories.mjs';
import {V32_FRIENDSHIP_EVENTS} from './data/v32-friendship-bond.mjs';
import {V32_DAILY_EVENTS} from './data/v32-daily-events.mjs';
import {V32_ECOLOGY_EVENTS} from './data/v32-ecology-events.mjs';
import {V32_EMERGENT_EVENTS} from './data/v32-emergent-stories.mjs';
import {V33_POSTGAME_EVENTS_PART1} from './data/v33-postgame-part1.mjs';
import {V33_POSTGAME_EVENTS_PART2} from './data/v33-postgame-part2.mjs';
import {StoryEngine} from './story-engine.mjs';

/* ==========================================================================
   STORY REGISTRY
   - Ver.3.1 Main Story: 56 Events
   - Ver.3.2 Life Stories: 258 Events
   - Ver.3.3 Post-Game Stories: 20 Events
   - Total Formal Events: 334 Events
   - Developer sample events in `./samples/` are intentionally NOT registered
     here so they never appear in formal gameplay.
   ========================================================================== */

export const MAIN_STORY_EVENTS = Object.freeze([
  ...ACT1_EVENTS,
  ...ACT2_EVENTS,
  ...ACT3_EVENTS
]);

export const LIFE_STORY_EVENTS = Object.freeze([
  ...V32_SPECIES_EVENTS_PART1,
  ...V32_SPECIES_EVENTS_PART2,
  ...V32_INDIVIDUAL_EVENTS,
  ...V32_FRIENDSHIP_EVENTS,
  ...V32_DAILY_EVENTS,
  ...V32_ECOLOGY_EVENTS,
  ...V32_EMERGENT_EVENTS
]);

export const POSTGAME_STORY_EVENTS = Object.freeze([
  ...V33_POSTGAME_EVENTS_PART1,
  ...V33_POSTGAME_EVENTS_PART2
]);

export const ALL_STORY_EVENTS = Object.freeze([
  ...MAIN_STORY_EVENTS,
  ...LIFE_STORY_EVENTS,
  ...POSTGAME_STORY_EVENTS
]);

export function createMainStoryEngine(options = {}) {
  const engine = new StoryEngine(options);
  engine.registerEvents(ALL_STORY_EVENTS);
  return engine;
}
