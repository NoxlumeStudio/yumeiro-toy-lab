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
import {StoryEngine} from './story-engine.mjs';

/* ==========================================================================
   STORY REGISTRY (Ver.3.1 Main Story: 56 Events + Ver.3.2 Life Stories: 258 Events)
   - Developer sample events in `./samples/` are intentionally NOT registered
     here so they never appear in formal gameplay.
   - `MAIN_STORY_EVENTS` remains strictly the 56-event 8-chapter main story.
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

export const ALL_STORY_EVENTS = Object.freeze([
  ...MAIN_STORY_EVENTS,
  ...LIFE_STORY_EVENTS
]);

export function createMainStoryEngine(options = {}) {
  const engine = new StoryEngine(options);
  engine.registerEvents(ALL_STORY_EVENTS);
  return engine;
}
