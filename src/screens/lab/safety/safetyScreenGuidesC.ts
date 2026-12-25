/**
 * Pro Audio Safety Lab — "explain this screen" content for page group C
 * (Lesson 2, the Daily Sound Exposure Planner; Lesson 7, the static stability
 * model). Screen Guide standard (owner 2026-10-31; intro card D52). Keyed by
 * SafetyLessonId (labTypes.ts).
 *
 * Every line was written against the pages' own code (pages/SafetyLesson02Page,
 * SafetyLesson07Page and their art/c_* drawings) and data: the names are the
 * on-screen names, and every TRY THIS number is what the engines give and the
 * readouts print. test/screenGuide_safetyC_20261201.test.ts pins the shape,
 * the budgets, the names and the numbers.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", no build notes, nothing called "safe" as a verdict, no
 * standards or authority names; "recommended" only in the model's own name.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';
import type { SafetyLessonId } from './labTypes';

export const SAFETY_SCREEN_GUIDES_C: Partial<Record<SafetyLessonId, ScreenGuide>> = {
  // ── Lesson 2 · Hearing conservation and cumulative exposure ──────────────
  s02_hearing: {
    intro: {
      learning: 'How level and time add up to a daily sound dose, why every extra 3 dB halves the time allowed, and why you add the shares but never average levels.',
      start: 'Slide DURATION to 8 h: LOAD-IN at 85 dBA reads 100% on TOTAL. Then set it back to 2 h, tap SEGMENTS, and add SOUNDCHECK and SHOW PEAK: 125%.',
    },
    seeing: [
      'A shift timeline: one column per segment, in order, then a TOTAL column. Under each column: its name, its level in dBA, its duration and its share. The KEY names every part.',
      'Each bar runs from the running total before its segment to the running total after it. The dashed line is 100% of the recommended daily dose.',
      'The banner names the model and its limit: it is not a legal compliance meter.',
    ],
    control: [
      'SEGMENTS: tap a segment to select it, add one (LOAD-IN, SOUNDCHECK, REHEARSAL, SHOW PEAK, LOAD-OUT, AWAY FROM WORK) or remove one.',
      'LEVEL (80–110 dBA) and DURATION (0 min to 12 h) set the selected segment.',
      'DISTANCE: NEAR, MID or FAR sets an example level. QUIET BREAK adds a break after the selected segment.',
      'MEASURED: KNOWN or UNMEASURED for the selected segment.',
      'Below the lesson text: four QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'Each 3 dB up halves the time allowed: 85 dBA allows 8 h, 88 dBA 4 h, 94 dBA 1 h, 100 dBA 15 min. ALLOWED shows it for the selected segment.',
      'A QUIET BREAK sits below the model’s range: it adds no dose, and it never erases dose already taken.',
      'UNMEASURED marks the TOTAL as PARTIAL: unknown time is never counted as zero.',
    ],
    teaches: [
      'Dose depends on level and time together, across the whole day, including time away from work.',
      'Shares are added; decibels are never averaged like ordinary numbers.',
      'A total below 100% never means harmless. Control the sound first, then add hearing protection as needed.',
    ],
    tryThis: [
      'With only LOAD-IN on the timeline, set it to 88 dBA for 2 h: TOTAL reads 50%. Add SHOW PEAK and set it to 94 dBA for 30 min: 100%.',
      'Build LOAD-IN 85 dBA for 2 h, SOUNDCHECK 91 dBA for 1 h and SHOW PEAK 97 dBA for 15 min: 125%. Lower SHOW PEAK to 91 dBA: 87.5%.',
      'Set one segment to 90 dBA for 1 h: SELECTED reads 39.7%, and ALLOWED reads 2 h 31 min.',
    ],
  },

  // ── Lesson 7 · Stability, falling equipment and crushing hazards ─────────
  s07_stability: {
    intro: {
      learning: 'How the center of mass and the support base decide whether an object tips in an ideal model, and why real conditions mean HOLD whatever the model shows.',
      start: 'Slide OFFSET to 0.1 m: PROJECTION reads INSIDE. Then slide it to 0.4 m for THRESHOLD and 0.5 m for OUTSIDE, where a dashed outline shows that the object would tip.',
    },
    seeing: [
      'A side view on one scale: a base plate with both edges marked, a post, an arm and a heavy load. The dot is the combined center of mass. The KEY names each part.',
      'The dashed line drops straight down from the dot (gravity only). Under the floor: b and x in meters.',
      'The left label reads INSIDE, THRESHOLD or OUTSIDE; the right, CONDITION: NONE or HOLD. OUTSIDE adds a dashed outline tipping over the PIVOT EDGE.',
    ],
    control: [
      'BASE HALF-WIDTH b (0.1–0.8 m) and OFFSET x (0–0.8 m) are sliders.',
      'CONDITION: NONE, UNKNOWN RATING, POOR FOOTING, WIND, IMPACT or HEIGHT CHANGE.',
      'SCENE: MODEL (the side view), APPROVED PAIRING, STACKED ON CASE, LEG BLOCKED, UNBRAKED RACK or PUBLIC NEARBY. RESPONSE is your own choice for a scene.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'With b at 0.4 m: x at 0.1 m reads INSIDE, 0.4 m THRESHOLD, 0.5 m OUTSIDE. At THRESHOLD and at OUTSIDE, STATUS reads HOLD.',
      'Any CONDITION turns STATUS to HOLD, even while PROJECTION reads INSIDE.',
      'Picking RESTRICT AREA AND GET CORRECTION draws the RESTRICTED AREA, and the drawing reads PENDING QUALIFIED CORRECTION.',
    ],
    teaches: [
      'An object stays upright only while its combined center of mass stays over its support.',
      'Standing upright now is not the same as stable or approved: an unknown rating or poor footing means HOLD.',
      'Never catch falling equipment: clear people, keep the area restricted and notify the responsible staff.',
    ],
    tryThis: [
      'Set b to 0.4 m and OFFSET to 0.5 m: PROJECTION reads OUTSIDE and STATUS reads HOLD. Widen b to 0.6 m: INSIDE again, and STATUS no longer reads HOLD.',
      'Set OFFSET to 0.1 m and CONDITION to WIND: STATUS reads HOLD while PROJECTION still reads INSIDE.',
      'Open SCENE, pick PUBLIC NEARBY, then pick RESTRICT AREA AND GET CORRECTION under RESPONSE. The drawing reads PENDING QUALIFIED CORRECTION.',
    ],
  },
};
