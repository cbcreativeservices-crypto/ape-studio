/**
 * Grounding & Electrical Fundamentals — THE GUIDES (owner 2026-12-14: "Write
 * the guides for each just like we have done for compression, gate").
 *
 * Each lesson's guide WORDS (the Tour lines and each step's DO / NOTICE / WHY)
 * live in its data file (data/lessonNN.ts `tour` and `walkthrough`). This file
 * holds the rest of a finished guide, per lesson (kit/guideFinish.ts):
 *   • the opening card (one calm sentence, no control names);
 *   • the short forms the words use, written out;
 *   • one green "You …" line per step;
 *   • the settings a step's NOTICE counts on (`keep`: asked for only while
 *     one is off; `requires`: what must be on screen for the NOTICE to be true);
 *   • what a step's words tell the student to tap;
 *   • the ending: where to go next.
 * and `GROUNDING_WALKS`, the ONE place every page and every test gets a
 * lesson's finished guide from.
 *
 * Pure data: no React, the node tests import it.
 * Rules: docs/walkthrough/CALLOUT_RULEBOOK.md (1–74).
 */
import type { Requirement, Walk } from '../../../../features/lab/walkthrough/types';
import { finishGuide, type GuideFinish } from '../../kit/guideFinish';
import { GROUNDING_LESSONS } from '../data/index';
import { GROUNDING_SCREEN_GUIDES } from '../groundingScreenGuides';
import { GROUNDING_SCREEN_GUIDES_A } from '../groundingScreenGuidesA';
import { GROUNDING_SCREEN_GUIDES_B } from '../groundingScreenGuidesB';
import { GROUNDING_SCREEN_GUIDES_C } from '../groundingScreenGuidesC';
import type { LessonDef } from '../labTypes';
import { L02_LAYOUT, L05_LAYOUT, L09_LAYOUT, L11_LAYOUT, L12_LAYOUT, TOUR_TITLES_C, cardLessonWalk } from './cardWalk';
import { lesson01Walk } from './lesson01Walk';
import { lesson03Walk } from './lesson03Walk';
import { lesson04Walk } from './lesson04Walk';
import { lesson06Walk } from './lesson06Walk';
import { lesson07Walk } from './lesson07Walk';
import { lesson08Walk } from './lesson08Walk';
import { lesson10Walk } from './lesson10Walk';

/** Every guide ends by sending the student to the page's three questions. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
/** True on every page (some keys, such as SHORT (DEMO) and LISTEN, are not
 *  part of a step, so the end card never claims "every control"). */
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';
/** The card lessons (2, 5, 9, 11, 12): each guide opens only some of the page's cards, so its end card never
 *  claims the student has seen every part of the page (audit pass 2 again, G2-A-005). */
const FREE_PLAY_CARDS = 'You’ve done every guided step. The other cards on this page work the same way.';
/** Lesson 11 calls its cards cases. */
const FREE_PLAY_CASES = 'You’ve done every guided step. The other cases on this page work the same way.';
/** The QUICK CHECKS card leaves the Tour: the end card sends the student there. */
const DROP = ['t_checks'] as const;

// ── Lesson 1 · the loop ─────────────────────────────────────────────────────
const L01_LOOP: Requirement = {
  rule: { param: 'view', eq: 'circuit' },
  restore: 'To see the loop drawing, tap VIEW and pick CIRCUIT.',
  tap: ['key:view'],
};
const K01 = {
  closed: { rule: { param: 'switch', eq: 'closed' }, hint: 'First, tap SWITCH and pick CLOSED.' },
  r100: { rule: { param: 'resistance', eq: 100 }, hint: 'First, tap RESISTANCE and drag the slider to 100 Ω.' },
  v12: { rule: { param: 'volts', eq: 12 }, hint: 'First, tap VOLTS and drag the slider to 12.0 V.' },
} as const;

const G01: GuideFinish = {
  walkIntro: {
    learn: 'How voltage, current and resistance work together in one simple loop.',
    next: 'You’ll change the voltage and the resistance yourself and watch the current.',
  },
  abbreviations: {
    V: 'voltage',
    I: 'current',
    R: 'resistance',
    P: 'power',
    Ω: 'ohms',
    A: 'amperes',
    W: 'watts',
    mA: 'milliamperes',
    AC: 'alternating current',
    DC: 'direct current',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  tour: {
    t_circuit: { requires: [L01_LOOP] },
    t_key: { requires: [] },
    t_faders: { requires: [] },
    t_keys: { requires: [] },
    // The traces are on screen only in the AC / DC view: this card lights the readouts alone.
    t_readouts: { anchor: 'readouts', requires: [] },
  },
  steps: {
    close_switch: { doneLine: 'You closed the switch.', tapTargets: ['key:switch'], requires: [L01_LOOP] },
    set_100_ohms: { doneLine: 'You set RESISTANCE to 100 Ω.', keep: [K01.closed], tapTargets: ['lane:resistance'], requires: [] },
    set_6v: { doneLine: 'You set VOLTS to 6.0 V.', keep: [K01.closed, K01.r100], tapTargets: ['lane:volts'], requires: [] },
    set_12v: { doneLine: 'You set VOLTS to 12.0 V.', keep: [K01.closed, K01.r100], tapTargets: ['lane:volts'], requires: [] },
    open_switch: { doneLine: 'You opened the switch.', keep: [K01.v12], tapTargets: ['key:switch'], requires: [L01_LOOP] },
    view_ac_dc: { doneLine: 'You changed the drawing to the AC and DC traces.', tapTargets: ['key:view'], requires: [] },
  },
};

// ── Lesson 2 · sources and ratings (cards) ──────────────────────────────────
const G02: GuideFinish = {
  walkIntro: {
    learn: 'How to read a rating label and tell whether a power supply fits a device.',
    next: 'You’ll check example devices and see the reason behind each answer.',
  },
  abbreviations: {
    L: 'line',
    N: 'neutral',
    PE: 'protective earth',
    DC: 'direct current',
    AC: 'alternating current',
    V: 'voltage',
    Hz: 'hertz',
    A: 'amperes',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY_CARDS,
  dropTour: DROP,
  steps: {
    read_label: { doneLine: 'You accepted the supply for the mixer.' },
    decide_amp120: { doneLine: 'You rejected the 230 V supply.' },
    pick_dc12_supply: { doneLine: 'You picked Supply B.' },
    decide_no_pe: { doneLine: 'You took the amplifier out of service.' },
  },
};

// ── Lesson 3 · two circuits ─────────────────────────────────────────────────
const K03 = {
  onA: { rule: { param: 'circuit', eq: 'A' }, hint: 'First, tap CIRCUIT and pick A.' },
  verified: { rule: { param: 'upstream', eq: 'verified' }, hint: 'First, tap UPSTREAM and pick VERIFIED.' },
  strip20: { rule: { param: 'strip_b', eq: 20 }, hint: 'First, tap B STRIP and pick 20 A DISTRIBUTION.' },
} as const;

const G03: GuideFinish = {
  walkIntro: {
    learn: 'How the loads on one circuit add up, and what sets the limit.',
    next: 'You’ll place equipment on two circuits and watch each total change.',
  },
  abbreviations: { A: 'amperes' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    place_all_on_a: { doneLine: 'You put all six cards on Circuit A.', keep: [K03.verified, K03.onA], tapTargets: ['key:cards'] },
    split_circuits: {
      doneLine: 'You moved SUBWOOFER and LIGHTING to Circuit B.',
      keep: [K03.verified, K03.strip20],
      tapTargets: ['key:circuit', 'key:cards'],
    },
    set_strip_15: { doneLine: 'You changed the Circuit B strip to 15 A.', keep: [K03.verified], tapTargets: ['key:strip_b'] },
    set_upstream_unknown: { doneLine: 'You set UPSTREAM to UNKNOWN.', tapTargets: ['key:upstream'] },
  },
};

// ── Lesson 4 · grounding paths ──────────────────────────────────────────────
const G04: GuideFinish = {
  walkIntro: {
    learn: 'Where current flows in normal use, and where it flows when something fails.',
    next: 'You’ll switch between four cases and follow the arrows in each one.',
  },
  abbreviations: { L: 'line', N: 'neutral', PE: 'protective earth' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    case_normal: { doneLine: 'You picked NORMAL.' },
    case_fault_pe: { doneLine: 'You picked FAULT (PE INTACT).' },
    case_pe_missing: { doneLine: 'You picked PE MISSING.' },
    case_class2: { doneLine: 'You picked CLASS II.' },
  },
};

// ── Lesson 5 · faults and protection (cards) ────────────────────────────────
const G05: GuideFinish = {
  walkIntro: {
    learn: 'How to inspect power equipment, and what each protection device watches for.',
    next: 'You’ll judge practice examples and see the reason behind each answer.',
  },
  abbreviations: {
    L: 'line',
    N: 'neutral',
    PE: 'protective earth',
    GFCI: 'ground-fault circuit interrupter',
    RCD: 'residual-current device',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY_CARDS,
  dropTour: DROP,
  steps: {
    verdict_crushed: { doneLine: 'You took the crushed cord out of service.' },
    escalate_exposed: { doneLine: 'You picked ESCALATE for the strip with exposed conductors.' },
    verdict_class2: { doneLine: 'You picked KEEP for the double-insulated appliance.' },
    match_line_neutral: { doneLine: 'You picked the breaker or fuse.' },
  },
};

// ── Lesson 6 · balanced lines ───────────────────────────────────────────────
const K06 = {
  mismatch0: { rule: { param: 'mismatch', eq: 0 }, hint: 'First, tap MISMATCH and drag the slider to 0 %.' },
  differential: { rule: { param: 'source', eq: 'differential' }, hint: 'First, tap SOURCE and pick DIFFERENTIAL.' },
  noise100: { rule: { param: 'noise', eq: 100 }, hint: 'First, tap NOISE and drag the slider up to 100 %.' },
} as const;

const G06: GuideFinish = {
  walkIntro: {
    learn: 'How a balanced line keeps noise out of the sound.',
    next: 'You’ll add noise yourself and see what reaches the output.',
  },
  abbreviations: { TRS: 'tip, ring, sleeve', DI: 'direct injection' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  tour: { t_picker: { tapTargets: ['key:job'] } },
  steps: {
    noise_100: { doneLine: 'You raised NOISE to 100 %.', keep: [K06.differential, K06.mismatch0], tapTargets: ['lane:noise'] },
    mismatch_5: { doneLine: 'You set MISMATCH to 5 %.', keep: [K06.differential, K06.noise100], tapTargets: ['lane:mismatch'] },
    source_impedance_balanced: {
      doneLine: 'You picked the IMPEDANCE-BALANCED source.',
      // The NOTICE ("the output trace is still clean") is true only with MISMATCH back at 0 %.
      done: { all: [{ param: 'mismatch', eq: 0 }, { param: 'source', eq: 'impedance_balanced' }] },
      keep: [K06.noise100],
      tapTargets: ['lane:mismatch', 'key:source'],
      anchor: ['lane:mismatch', 'key:source', 'ge.06.traces', 'ge.06.output'],
    },
    pick_guitar_cable: { doneLine: 'You picked the cable for the passive guitar.' },
  },
};

// ── Lesson 7 · shields and phantom power ────────────────────────────────────
const G07: GuideFinish = {
  walkIntro: {
    learn: 'How a cable shield is connected, and how phantom power reaches a microphone.',
    next: 'You’ll compare the setups one at a time and see what changes in each.',
  },
  abbreviations: { PE: 'protective earth', DC: 'direct current' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    tap_a_standard: { doneLine: 'You picked setup A, the standard.' },
    tap_b_one_end: { doneLine: 'You picked setup B, the exception.' },
    tap_c_transformer: { doneLine: 'You picked setup C, the transformer.' },
    tap_phantom_powered: { doneLine: 'You picked the phantom view with the mic powered.' },
    tap_phantom_pin1_open: { doneLine: 'You picked the phantom view with pin 1 open.' },
  },
};

// ── Lesson 8 · ground loops ─────────────────────────────────────────────────
const L08_ARROWS: Requirement = {
  rule: { param: 'paths', eq: 'on' },
  restore: 'To see the arrows along the loop path, tap SHOW PATHS to turn it on.',
  tap: ['key:paths'],
};

const G08: GuideFinish = {
  walkIntro: {
    learn: 'What a ground loop is, when it causes hum, and what fixes the hum.',
    next: 'You’ll try five setups and watch how much noise each one makes.',
  },
  abbreviations: { PE: 'protective earth' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    tap_healthy: { doneLine: 'You picked the healthy balanced system.', requires: [L08_ARROWS] },
    tap_susceptible: { doneLine: 'You picked the susceptible system.', requires: [] },
    tap_isolator: { doneLine: 'You picked the line-level isolator.', requires: [] },
    tap_second_path: { doneLine: 'You picked the second signal path.', requires: [] },
    tap_radio: { doneLine: 'You picked radio interference.', requires: [] },
  },
};

// ── Lesson 9 · cable routing (cards on a stage plan) ────────────────────────
const G09: GuideFinish = {
  walkIntro: {
    learn: 'How the route of a cable decides how much hum and buzz it picks up.',
    next: 'You’ll compare routes across a stage and see the reason for each risk.',
  },
  abbreviations: { DI: 'direct injection' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY_CARDS,
  dropTour: DROP,
  steps: {
    tap_route_a: { doneLine: 'You opened Route A.' },
    tap_route_c: { doneLine: 'You opened Route C.' },
    tap_route_d: { doneLine: 'You opened Route D.' },
    open_balance: { doneLine: 'You opened “A long line from the stage”.' },
    open_no_route: { doneLine: 'You opened “No allowed route”.' },
  },
};

// ── Lesson 10 · hum and buzz ────────────────────────────────────────────────
const K10 = {
  noisy: { rule: { param: 'ab', eq: 'b' }, hint: 'First, tap A / B and pick “B · noisy”.' },
  region60: { rule: { param: 'region', eq: 60 }, hint: 'First, tap REGION and pick “60 Hz (US)”.' },
  region50: { rule: { param: 'region', eq: 50 }, hint: 'First, tap REGION and pick “50 Hz”.' },
  hum: { rule: { param: 'sound', eq: 'mains_hum' }, hint: 'First, tap SOUND and pick “Power-line hum”.' },
} as const;

const G10: GuideFinish = {
  walkIntro: {
    learn: 'How to tell hum, buzz and other noises apart by their sound and their picture.',
    next: 'You’ll pick each noise and see what makes it different.',
  },
  abbreviations: { Hz: 'hertz', AC: 'alternating current' },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  dropTour: DROP,
  steps: {
    pick_power_line_hum: { doneLine: 'You picked “Power-line hum”.', keep: [K10.region60, K10.noisy] },
    region_50: { doneLine: 'You changed REGION to 50 Hz.', keep: [K10.hum, K10.noisy] },
    listen_b: {
      doneLine: 'You compared A, the clean program, with B.',
      // Read on the spectrum, so the step works with the sound off.
      done: { seq: [{ param: 'ab', eq: 'a' }, { param: 'ab', eq: 'b' }] },
      keep: [K10.hum, K10.region50],
      tapTargets: ['key:ab'],
      anchor: ['key:ab', 'ge.10.spectrum'],
    },
    pick_buzz: { doneLine: 'You picked “Buzz”.', keep: [K10.noisy] },
    compare_ripple: {
      doneLine: 'You picked “Ripple”.',
      keep: [K10.region50, K10.noisy],
      tapTargets: ['key:sound'],
      anchor: ['key:sound', 'ge.10.spectrum'],
    },
    pick_room_hum: { doneLine: 'You picked “Transformer hum in the room”.', keep: [K10.noisy] },
  },
};

// ── Lesson 11 · troubleshooting (cases) ─────────────────────────────────────
const G11: GuideFinish = {
  walkIntro: {
    learn: 'How to find the cause of a noise one step at a time, with a hazard check first.',
    next: 'You’ll open practice cases and choose the first step for each one.',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY_CASES,
  dropTour: DROP,
  steps: {
    open_laptop_case: { doneLine: 'You opened the laptop case.' },
    open_shock_case: { doneLine: 'You opened the shock report case.' },
  },
};

// ── Lesson 12 · the whole job (cards) ───────────────────────────────────────
const G12: GuideFinish = {
  walkIntro: {
    learn: 'How electrical habits fit into a whole job, from setting up to switching off.',
    next: 'You’ll go through a job and choose the response that protects people first.',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY_CARDS,
  dropTour: DROP,
  steps: {
    open_power_plan: { doneLine: 'You opened the power plan card.' },
    open_emergency: { doneLine: 'You opened the emergency card.' },
    open_report: { doneLine: 'You opened the report card.' },
  },
};

/** The finish of each lesson's guide, by lesson number. */
export const GROUNDING_GUIDE: Readonly<Record<number, GuideFinish>> = {
  1: G01,
  2: G02,
  3: G03,
  4: G04,
  5: G05,
  6: G06,
  7: G07,
  8: G08,
  9: G09,
  10: G10,
  11: G11,
  12: G12,
};

const lessonOf = (num: number): LessonDef => GROUNDING_LESSONS.find((l) => l.num === num) as LessonDef;
const A = GROUNDING_SCREEN_GUIDES_A;
const B = GROUNDING_SCREEN_GUIDES_B;
const C = GROUNDING_SCREEN_GUIDES_C;

/** Each lesson's guide before its finish (the builder's walk from the lesson data). */
export const GROUNDING_BARE_WALKS: Readonly<Record<number, Walk>> = {
  1: lesson01Walk(lessonOf(1), GROUNDING_SCREEN_GUIDES.l01_electricity?.intro),
  2: cardLessonWalk(lessonOf(2), L02_LAYOUT, TOUR_TITLES_C[2], C.l02_sources_ratings?.intro),
  3: lesson03Walk(lessonOf(3), A.l03_distribution?.intro),
  4: lesson04Walk(lessonOf(4), A.l04_grounding_paths?.intro),
  5: cardLessonWalk(lessonOf(5), L05_LAYOUT, TOUR_TITLES_C[5], C.l05_faults_protection?.intro),
  6: lesson06Walk(lessonOf(6), A.l06_balanced?.intro),
  7: lesson07Walk(lessonOf(7), B.l07_shields_phantom?.intro),
  8: lesson08Walk(lessonOf(8), B.l08_ground_loops?.intro),
  9: cardLessonWalk(lessonOf(9), L09_LAYOUT, TOUR_TITLES_C[9], C.l09_routing?.intro),
  10: lesson10Walk(lessonOf(10), B.l10_hum_buzz?.intro),
  11: cardLessonWalk(lessonOf(11), L11_LAYOUT, TOUR_TITLES_C[11], C.l11_troubleshooting?.intro),
  12: cardLessonWalk(lessonOf(12), L12_LAYOUT, TOUR_TITLES_C[12], C.l12_safe_operation?.intro),
};

/** THE GUIDES: every page shows its lesson's entry; every test reads the same one. */
export const GROUNDING_WALKS: Readonly<Record<number, Walk>> = Object.fromEntries(
  Object.entries(GROUNDING_BARE_WALKS).map(([n, w]) => [Number(n), finishGuide(w, GROUNDING_GUIDE[Number(n)])]),
);
