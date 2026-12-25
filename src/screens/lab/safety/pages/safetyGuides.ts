/**
 * Professional Audio Safety — THE GUIDES (owner 2026-12-14: "Write the guides
 * for each just like we have done for compression, gate").
 *
 * Each lesson's guide WORDS (the Tour lines and each step's DO / NOTICE / WHY)
 * live in its data file (data/lessonNN.ts `tour` and `walkthrough`). This file
 * holds the rest of a finished guide, per lesson (kit/guideFinish.ts):
 *   • the opening card (one calm sentence, no control names);
 *   • the short forms the words use, written out;
 *   • one green "You …" line per step;
 *   • the settings a step's NOTICE counts on (`keep`: asked for only while
 *     one is off);
 *   • what a step's words tell the student to tap;
 *   • the ending: where to go next.
 * and `SAFETY_WALKS`, the ONE place every page and every test gets a lesson's
 * finished guide from.
 *
 * Pure data: no React, the node tests import it.
 * Rules: docs/walkthrough/CALLOUT_RULEBOOK.md (1–74).
 */
import type { DoneRule, Walk } from '../../../../features/lab/walkthrough/types';
import { finishGuide, type GuideFinish } from '../../kit/guideFinish';
import { SAFETY_LESSONS } from '../data/index';
import type { SafetyLessonDef } from '../labTypes';
import { SAFETY_SCREEN_GUIDES_A } from '../safetyScreenGuidesA';
import { SAFETY_SCREEN_GUIDES_B } from '../safetyScreenGuidesB';
import { SAFETY_SCREEN_GUIDES_C } from '../safetyScreenGuidesC';
import { SAFETY_SCREEN_GUIDES_D } from '../safetyScreenGuidesD';
import { B09_LAYOUT, B10_LAYOUT, B11_LAYOUT, B12_LAYOUT, B13_LAYOUT, B14_LAYOUT, TOUR_TITLES_B, bLessonWalk } from './bWalk';
import { lesson02Walk, lesson07Walk } from './groupCWalk';
import { inspectorWalk } from './InspectorWalk';
import { SA01_LAYOUT, SA03_LAYOUT, SA04_LAYOUT, SA05_LAYOUT, SA06_LAYOUT, SA08_LAYOUT, TOUR_TITLES_SA, safetyCardWalk } from './safetyCardWalkA';

/** How many questions a lesson's QUICK CHECKS hold, in words. */
const COUNT_WORD: Readonly<Record<number, string>> = { 3: 'three', 4: 'four' };
const lessonOf = (num: number): SafetyLessonDef => SAFETY_LESSONS.find((l) => l.num === num) as SafetyLessonDef;
const checksOf = (num: number): string => COUNT_WORD[lessonOf(num).checks.length] ?? String(lessonOf(num).checks.length);

/** A simulator lesson ends at its questions. */
const endSim = (num: number) => `Next: the QUICK CHECKS have ${checksOf(num)} questions on what you learned.`;
/** A card lesson also counts its cards, so the end card names both. */
const endCards = (num: number) => `Next: answer every card, then the QUICK CHECKS: ${checksOf(num)} questions on what you learned.`;
/** Lesson 15 counts its practice cards, its questions and two guided inspections. */
const END_INSPECTOR = 'Next: answer the practice cards and the QUICK CHECKS, then pass the two required inspections: Recording Studio, and Touring Load-In and Load-Out.';

/** True on every page (the guide does not answer every card or use every key). */
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';
/** The QUICK CHECKS card leaves the Tour: the end card sends the student there. */
const DROP = ['t_checks'] as const;

// ── Lesson 1 · the shared response ──────────────────────────────────────────
const S01: GuideFinish = {
  walkIntro: {
    learn: 'How to respond to a hazard: seven steps that every lesson in this lab uses.',
    next: 'You’ll read the steps, then decide what to do about three hazards in a rehearsal room.',
  },
  endNext: endCards(1),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    decide_cable_aisle: { doneLine: 'You picked the reroute along the wall.' },
    decide_case_exit: { doneLine: 'You had the case moved clear of the exit.' },
    decide_overhead: { doneLine: 'You held the work under the fixture.' },
  },
};

// ── Lesson 2 · the exposure planner ─────────────────────────────────────────
type Keep = { rule: DoneRule; hint: string };
const K02: Record<'fresh' | 'one' | 'three' | 'showPeak', Keep> = {
  /** One LOAD-IN segment at 85 dBA: REMOVE ALL then LOAD-IN gets there from any day. */
  fresh: {
    rule: { all: [{ param: 'segments', eq: 1 }, { param: 'level', eq: 85 }] },
    hint: 'First, tap SEGMENTS and tap REMOVE ALL. Then add LOAD-IN.',
  },
  one: { rule: { param: 'segments', eq: 1 }, hint: 'First, tap SEGMENTS and tap REMOVE ALL. Then add LOAD-IN.' },
  three: { rule: { param: 'segments', eq: 3 }, hint: 'First, tap SEGMENTS and tap REMOVE ALL. Then add LOAD-IN, SOUNDCHECK and SHOW PEAK.' },
  showPeak: { rule: { param: 'selected', eq: 'SHOW PEAK' }, hint: 'First, tap SEGMENTS and select SHOW PEAK.' },
};

const S02: GuideFinish = {
  walkIntro: {
    learn: 'How loud sound adds up over a workday, and why a little more level costs a lot of time.',
    next: 'You’ll build a workday piece by piece and watch the daily dose grow.',
  },
  abbreviations: { dBA: 'A-weighted decibels', dB: 'decibels', h: 'hours', min: 'minutes' },
  endNext: endSim(2),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    set_85_8h: {
      doneLine: 'You set 85 dBA for 8 hours.',
      keep: [K02.fresh],
      tapTargets: ['lane:duration'],
      anchor: ['lane:duration', 'sa.02.meter'],
    },
    raise_to_88: {
      doneLine: 'You set 88 dBA for 2 hours.',
      keep: [K02.one],
      tapTargets: ['lane:duration', 'lane:level'],
      anchor: ['lane:duration', 'lane:level', 'sa.02.meter', 'readouts'],
    },
    build_example_day: {
      doneLine: 'You built a day of three segments.',
      // No kept setting: REMOVE ALL, then the three presets, gives the example day from any state (S2-005).
      tapTargets: ['key:segments'],
      anchor: ['key:segments', 'sa.02.timeline', 'sa.02.meter'],
    },
    reduce_last: {
      doneLine: 'You lowered SHOW PEAK to 91 dBA.',
      // Both totals are in the NOTICE, so both levels are part of the step.
      done: { seq: [{ state: 'state', eq: 'example_reduced' }, { state: 'state', eq: 'example_lower' }] },
      keep: [K02.three, K02.showPeak],
      tapTargets: ['lane:level'],
    },
    add_break: { doneLine: 'You added a quiet break.', tapTargets: ['key:break'], anchor: ['key:break', 'sa.02.timeline', 'sa.02.meter'] },
    mark_unmeasured: {
      doneLine: 'You marked LOAD-IN as UNMEASURED.',
      // The NOTICE is about LOAD-IN, so the step counts on LOAD-IN only.
      done: { all: [{ param: 'selected', eq: 'LOAD-IN' }, { param: 'measured', eq: 'unmeasured' }] },
      tapTargets: ['key:segments', 'key:measured'],
      anchor: ['key:segments', 'key:measured', 'sa.02.meter', 'readouts'],
    },
  },
};

// ── Lessons 3–6, 8 · stack cards ────────────────────────────────────────────
const S03: GuideFinish = {
  walkIntro: {
    learn: 'How to protect the people who listen: performers on monitors, and the audience.',
    next: 'You’ll decide what to do at four moments of a soundcheck.',
  },
  abbreviations: { IEM: 'in-ear monitor' },
  endNext: endCards(3),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    set_start: { doneLine: 'You muted the path and turned it down first.' },
    verify_signal: {
      doneLine: 'You checked the signal with nobody listening.',
      // The NOTICE's LISTENER tag (NOT WEARING) is set by card 1, “Starting condition”: it is true only once that
      // card is right (S2-015). Since B8 (2026-12-15) each tag follows its own card, in any order.
      keep: [{ rule: { param: 's03_card_start', eq: 'a_mute_down' }, hint: 'First, answer the card “Starting condition”.' }],
    },
    handle_spike: { doneLine: 'You muted first, then looked for the cause.' },
    audience_case: { doneLine: 'You picked the answer with several controls.' },
  },
};

const S04: GuideFinish = {
  walkIntro: {
    learn: 'When protective equipment helps, and why other controls come before it.',
    next: 'You’ll match the controls and the protection to four tasks.',
  },
  abbreviations: { PPE: 'personal protective equipment' },
  endNext: endCards(4),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    prepare_drums: { doneLine: 'You put the task controls before the earplugs.' },
    decide_zone: { doneLine: 'You stayed out of the exclusion zone.' },
    decide_dust: { doneLine: 'You held the work for a qualified assessment.' },
    cut_tie: { doneLine: 'You picked the flush cutter and eye protection.' },
  },
};

const S05: GuideFinish = {
  walkIntro: {
    learn: 'How to plan a lift or a move before anyone picks anything up.',
    next: 'You’ll plan four moves, from an awkward case to a load too heavy for the crew.',
  },
  endNext: endCards(5),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    plan_console: { doneLine: 'You planned a cart or a two-person carry.' },
    plan_transport: { doneLine: 'You held the move and asked the crew lead.' },
    team_lift: { doneLine: 'You picked one leader to call the lift.' },
    refuse_solo: { doneLine: 'You refused the solo lift and asked for help.' },
  },
};

const S06: GuideFinish = {
  walkIntro: {
    learn: 'How to keep exits, aisles and step-free routes clear for every person.',
    next: 'You’ll fix four problems on a venue plan and check each fix.',
  },
  endNext: endCards(6),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    clear_exit: { doneLine: 'You cleared the exit before anyone came in.' },
    reroute_aisle: { doneLine: 'You moved the cable out of the aisle.' },
    reject_exit_route: { doneLine: 'You rejected the reroute through the exit.' },
    guard_panel: { doneLine: 'You stopped foot traffic and guarded the panel.' },
    // The page reports the view (`view`) on every BEFORE / AFTER tap. A student already on AFTER taps BEFORE, then AFTER.
    compare_views: {
      doneLine: 'You compared BEFORE and AFTER.',
      done: { seq: [{ param: 'view', eq: 'after' }, { param: 'view', eq: 'before' }, { param: 'view', eq: 'after' }] },
      tapTargets: ['sa.06.before_after'],
    },
  },
};

// ── Lesson 7 · the stability model ──────────────────────────────────────────
const K07: Record<'base' | 'model' | 'none', Keep> = {
  base: { rule: { param: 'half_width', eq: 0.4 }, hint: 'First, tap BASE HALF-WIDTH b and drag the slider to 0.4 m.' },
  model: { rule: { param: 'scene', eq: 'model' }, hint: 'First, tap SCENE and pick MODEL.' },
  none: { rule: { param: 'condition', eq: 'none' }, hint: 'First, tap CONDITION and pick NONE.' },
};

const S07: GuideFinish = {
  walkIntro: {
    learn: 'Why objects tip over, and why a real stand or stack needs more than a simple model.',
    next: 'You’ll move an object’s center of mass sideways and watch whether it stays over the base.',
  },
  abbreviations: { m: 'meters' },
  endNext: endSim(7),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    set_inside: { doneLine: 'You set OFFSET x to 0.1 m.', keep: [K07.model, K07.none, K07.base], tapTargets: ['lane:offset'] },
    set_threshold: { doneLine: 'You set OFFSET x to 0.4 m.', keep: [K07.model, K07.none, K07.base], tapTargets: ['lane:offset'] },
    set_outside: { doneLine: 'You set OFFSET x to 0.5 m.', keep: [K07.model, K07.none, K07.base], tapTargets: ['lane:offset'] },
    add_unknown_rating: {
      doneLine: 'You added an unknown rating.',
      // The NOTICE says the line is inside the base, so the offset is part of the step.
      done: { all: [{ param: 'offset', eq: 0.1 }, { state: 'state', eq: 'cond_unknown_rating' }] },
      keep: [K07.model, K07.base],
      // The drawing first: the card keeps off the model its NOTICE reads (phone walk 2026-12-14).
      anchor: ['sa.07.model', 'lane:offset', 'key:condition', 'sa.07.hold', 'readouts'],
    },
    respond_public: {
      doneLine: 'You restricted the area and asked for correction.',
      done: { all: [{ param: 'scene', eq: 'public' }, { param: 'response', eq: 'restrict' }] },
    },
  },
};

const S08: GuideFinish = {
  walkIntro: {
    learn: 'How people, vehicles and heavy cases share a loading dock without meeting.',
    next: 'You’ll decide what to do at four points on the route from the stage door to the truck.',
  },
  endNext: endCards(8),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    stop_caster: { doneLine: 'You stopped the move and reported the caster.' },
    choose_lane: { doneLine: 'You picked the pedestrian lane.' },
    ramp_position: { doneLine: 'You helped from the side of the case.' },
    runaway: { doneLine: 'You got clear and warned the people ahead.' },
  },
};

// ── Lessons 9–14 · open a card ──────────────────────────────────────────────
const S09: GuideFinish = {
  walkIntro: {
    learn: 'When work at height can go ahead, and when it must stop.',
    next: 'You’ll open three scenes and the task card, and read what lets the work go ahead or makes it stop.',
  },
  endNext: endCards(9),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_approved: { doneLine: 'You opened the approved equipment scene.' },
    open_ladder: { doneLine: 'You opened the cracked ladder scene.' },
    open_array: { doneLine: 'You opened the loudspeaker array scene.' },
    open_task: { doneLine: 'You opened the task card.' },
  },
};

const S10: GuideFinish = {
  walkIntro: {
    learn: 'How to respond to electrical and fire hazards around audio equipment.',
    next: 'You’ll open four items and read which response fits each one.',
  },
  endNext: endCards(10),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_class2: { doneLine: 'You opened the two-pin supply card.' },
    open_missing_pe: { doneLine: 'You opened the missing ground pin card.' },
    open_smoke: { doneLine: 'You opened the amp rack smoke card.' },
    open_lockout: { doneLine: 'You opened the locked switch card.' },
  },
};

const S11: GuideFinish = {
  walkIntro: {
    learn: 'How posture, reach and tiredness lead to injury over a long working day.',
    next: 'You’ll open four cards, two at a desk and two on a long shift.',
  },
  endNext: endCards(11),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_display: { doneLine: 'You opened the low display card.' },
    open_reach: { doneLine: 'You opened the long reach card.' },
    open_shift: { doneLine: 'You opened the sixteen-hour day card.' },
    open_driver: { doneLine: 'You opened the drive home card.' },
  },
};

const S12: GuideFinish = {
  walkIntro: {
    learn: 'How weather changes an outdoor show, and who decides when work stops.',
    next: 'You’ll step through one festival day, from the morning forecast to the all-clear.',
  },
  endNext: endCards(12),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_forecast: { doneLine: 'You opened the 8:00 a.m. card.' },
    open_heatstroke: { doneLine: 'You opened the 1:45 p.m. card.' },
    open_thunder: { doneLine: 'You opened the 3:40 p.m. card.' },
    open_thunder_again: { doneLine: 'You opened the 4:10 p.m. card.' },
    open_clearing: { doneLine: 'You opened the 4:45 p.m. card.' },
  },
};

const S13: GuideFinish = {
  walkIntro: {
    learn: 'How to speak up about a hazard clearly, and stay respectful.',
    next: 'You’ll open four requests and read which reply works.',
  },
  endNext: endCards(13),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_console: { doneLine: 'You opened the manager’s request.' },
    open_insist: { doneLine: 'You opened “The manager insists”.' },
    open_loop: { doneLine: 'You opened the coworker’s question.' },
    open_near_miss: { doneLine: 'You opened the near miss card.' },
  },
};

const S14: GuideFinish = {
  walkIntro: {
    learn: 'What to find before work starts, and what to do first in an emergency.',
    next: 'You’ll find the exits and the first-aid equipment on a map, then open two emergency cards.',
  },
  abbreviations: { AED: 'automated external defibrillator' },
  endNext: endCards(14),
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_exits: { doneLine: 'You opened the exits card.' },
    open_aed: { doneLine: 'You opened the first-aid equipment card.' },
    open_energized: { doneLine: 'You opened the energized equipment card.' },
    open_crowd: { doneLine: 'You opened the crowd distress card.' },
  },
};

// ── Lesson 15 · the inspector ───────────────────────────────────────────────
const S15: GuideFinish = {
  walkIntro: {
    learn: 'How a full safety inspection runs, from the first look to the debrief.',
    next: 'You’ll read the workflow, open two practice cards and choose a site to inspect.',
  },
  endNext: END_INSPECTOR,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    open_inspected: { doneLine: 'You opened “Inspected is not corrected”.', tapTargets: ['sa.15.card_inspected.entry'] },
    open_pending: { doneLine: 'You opened “Pending qualified confirmation”.', tapTargets: ['sa.15.card_pending.entry'] },
    choose_site: { doneLine: 'You picked a site.', tapTargets: ['sa.15.sites'] },
  },
};

/** Each lesson's finish, by lesson number. */
export const SAFETY_GUIDE: Readonly<Record<number, GuideFinish>> = {
  1: S01,
  2: S02,
  3: S03,
  4: S04,
  5: S05,
  6: S06,
  7: S07,
  8: S08,
  9: S09,
  10: S10,
  11: S11,
  12: S12,
  13: S13,
  14: S14,
  15: S15,
};

const A = SAFETY_SCREEN_GUIDES_A;
const B = SAFETY_SCREEN_GUIDES_B;
const C = SAFETY_SCREEN_GUIDES_C;
const D = SAFETY_SCREEN_GUIDES_D;

/** Each lesson's guide before its finish (the builder's walk from the lesson data). */
export const SAFETY_BARE_WALKS: Readonly<Record<number, Walk>> = {
  1: safetyCardWalk(lessonOf(1), SA01_LAYOUT, TOUR_TITLES_SA[1], A.s01_culture_risk?.intro),
  2: lesson02Walk(lessonOf(2), C.s02_hearing?.intro),
  3: safetyCardWalk(lessonOf(3), SA03_LAYOUT, TOUR_TITLES_SA[3], A.s03_monitors_audience?.intro),
  4: safetyCardWalk(lessonOf(4), SA04_LAYOUT, TOUR_TITLES_SA[4], A.s04_ppe_tools?.intro),
  5: safetyCardWalk(lessonOf(5), SA05_LAYOUT, TOUR_TITLES_SA[5], A.s05_lifting?.intro),
  6: safetyCardWalk(lessonOf(6), SA06_LAYOUT, TOUR_TITLES_SA[6], A.s06_slips_trips?.intro),
  7: lesson07Walk(lessonOf(7), C.s07_stability?.intro),
  8: safetyCardWalk(lessonOf(8), SA08_LAYOUT, TOUR_TITLES_SA[8], A.s08_docks_transport?.intro),
  9: bLessonWalk(lessonOf(9), B09_LAYOUT, TOUR_TITLES_B[9], B.s09_heights_rigging?.intro),
  10: bLessonWalk(lessonOf(10), B10_LAYOUT, TOUR_TITLES_B[10], B.s10_electrical_fire?.intro),
  11: bLessonWalk(lessonOf(11), B11_LAYOUT, TOUR_TITLES_B[11], B.s11_ergonomics?.intro),
  12: bLessonWalk(lessonOf(12), B12_LAYOUT, TOUR_TITLES_B[12], B.s12_outdoor?.intro),
  13: bLessonWalk(lessonOf(13), B13_LAYOUT, TOUR_TITLES_B[13], B.s13_communication?.intro),
  14: bLessonWalk(lessonOf(14), B14_LAYOUT, TOUR_TITLES_B[14], B.s14_emergency?.intro),
  15: inspectorWalk(lessonOf(15), D.s15_inspector?.intro),
};

/** THE GUIDES: every page shows its lesson's entry; every test reads the same one. */
export const SAFETY_WALKS: Readonly<Record<number, Walk>> = Object.fromEntries(
  Object.entries(SAFETY_BARE_WALKS).map(([n, w]) => [Number(n), finishGuide(w, SAFETY_GUIDE[Number(n)])]),
);
