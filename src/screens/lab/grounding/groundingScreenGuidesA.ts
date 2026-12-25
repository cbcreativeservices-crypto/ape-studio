/**
 * Grounding & Electrical Fundamentals — "explain this screen" content for
 * page group A (Lessons 3, 4, 6; Screen Guide standard, owner 2026-10-31;
 * intro card D52, 2026-11-08). Keyed by LessonId (labTypes.ts). The pilot's
 * Lesson 1 guide stays in groundingScreenGuides.ts.
 *
 * Every line was written against the page's own code (pages/Lesson03Page,
 * Lesson04Page, Lesson06Page and their art/ scenes) and data: the names are
 * the on-screen names (dock labels, option labels, readout keys, drawing
 * words), and every TRY THIS number is what the engines give and the
 * readouts print. test/screenGuide_groundingA_20261129.test.ts pins the
 * shape, the budgets, the names and the numbers.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, no current-through-a-person numbers.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';
import type { LessonId } from './labTypes';

export const GROUNDING_SCREEN_GUIDES_A: Partial<Record<LessonId, ScreenGuide>> = {
  // ── Lesson 3 · Loads and power distribution ──────────────────────────────
  l03_distribution: {
    intro: {
      learning: 'How a circuit’s total current compares with the weakest rating in its path, why loads already on the circuit count, and why unknown loads mean NOT VERIFIED.',
      start: 'Tap EQUIPMENT and tap all six cards: they go on Circuit A. METER A reads 20.7 A against 15 A: EXCEEDS. Then share the load with Circuit B.',
    },
    seeing: [
      'Two virtual 120 V branch circuits, A above and B below. Each runs from its BREAKER through a rated FEED to a STRIP, with the equipment cards on it. The KEY names every part.',
      'Circuit A also carries an EXISTING 2 A load, plugged in somewhere else on the same circuit.',
      'METER A and METER B compare each total with the weakest rating in its path. The ratings that set the limit have an amber ring around them.',
    ],
    control: [
      'EQUIPMENT: six fictional cards with their nameplate current. Tap a card to put it on the circuit shown on the CIRCUIT control (A or B); the card is also selected. UNPLUG with the selected card’s name (for example UNPLUG SUBWOOFER) unplugs that card, and UNPLUG ALL unplugs every card.',
      'CIRCUIT: A or B, the circuit the next card you tap goes on. Picking A or B does not move any card.',
      'B STRIP: 20 A DISTRIBUTION or 15 A STRIP on Circuit B.',
      'UPSTREAM: VERIFIED or UNKNOWN. It sets whether every other load on the circuit is known.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'A total is the cards plus the existing load. At or under the limit it reads WITHIN THE STATED RATINGS; over it, EXCEEDS.',
      'The 15 A STRIP lowers Circuit B’s limit from 20 A to 15 A, although its breaker stays 20 A.',
      'UNKNOWN replaces both totals with NOT VERIFIED: a total missing some loads would be a guess.',
    ],
    teaches: [
      'An outlet is not a circuit, and every load on a circuit counts, including ones you did not plug in.',
      'The weakest rating in the path sets the limit: the breaker, the feed or the strip.',
      'The meters compare numbers. They never certify a setup.',
    ],
    tryThis: [
      'Put all six cards on Circuit A: METER A reads 20.7 A against a 15 A limit, EXCEEDS. The cards alone are 18.7 A.',
      'Move SUBWOOFER and LIGHTING to Circuit B: A reads 10.7 A and B reads 10 A, both WITHIN THE STATED RATINGS.',
      'Set B STRIP to 15 A STRIP and move both speakers to B as well: B reads 17 A against 15 A, EXCEEDS.',
    ],
  },

  // ── Lesson 4 · Grounding, bonding and fault paths ────────────────────────
  l04_grounding_paths: {
    intro: {
      learning: 'Which conductor does which job: L and N carry the load current, PE carries fault current back to the source, and what a missing PE changes.',
      start: 'Tap CASE and pick NORMAL: the blue arrows run out on L and back on N. Then pick FAULT (PE INTACT) and follow the orange arrows back to the SOURCE.',
    },
    seeing: [
      'A grounded SOURCE feeds one device through L, N and PE, each labeled in words. The N–PE BOND is a box inside the source only. The KEY names every part.',
      'Blue arrows are the normal current path; orange arrows are the fault path. They show the path, not a fixed direction: AC reverses.',
      'The SIGNAL CABLE PANEL is separate: a cable’s SHIELD (BRAID) around two signal wires, and a CHASSIS holding its SIGNAL REF.',
    ],
    control: [
      'CASE: NORMAL, FAULT (PE INTACT), PE MISSING or CLASS II. A read-only comparison: nothing on this page switches a ground off.',
      'The readouts LOAD PATH, PE, CHASSIS and BREAKER / FUSE describe each case in words, never with a number for shock current.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'FAULT (PE INTACT): damaged insulation (drawn as a cross) lets L touch the chassis. Fault current runs through the chassis and PE back to the source, so the breaker or fuse may operate.',
      'PE MISSING: PE is broken, nothing carries the fault back, CHASSIS reads MAY STAY LIVE, and a STOP WORK alert sits on the chassis.',
      'CLASS II: an insulated enclosure with no PE to the device. That is by design, not a defect.',
    ],
    teaches: [
      'PE is a protective path, not a load return. Neutral carries current and is never a ground.',
      'Fault current returns to its source through the protective conductors, not into the soil.',
      'Never remove or repurpose protective grounding to solve noise.',
    ],
    tryThis: [
      'Pick NORMAL, then FAULT (PE INTACT): PE changes from IDLE to FAULT PATH, and BREAKER / FUSE reads MAY OPERATE.',
      'Pick PE MISSING: PE reads BROKEN, BREAKER / FUSE reads MAY NOT OPERATE, and the STOP WORK alert appears on the chassis.',
      'Pick CLASS II: PE reads NONE and CHASSIS reads INSULATED.',
    ],
  },

  // ── Lesson 6 · Balanced and unbalanced connections ───────────────────────
  l06_balanced: {
    intro: {
      learning: 'What makes a line balanced, how a differential receiver cancels the noise both legs share, why a mismatch leaves some noise behind, and which cable suits each of five jobs.',
      start: 'Slide NOISE to 100 %: V+ and V− fill with the same noise, but the OUTPUT stays on the dashed line, the wanted signal s. Then slide MISMATCH to 5 % and watch RESIDUAL.',
    },
    seeing: [
      'Three traces drawn across the same 10 ms of time: V+, V−, and the OUTPUT of the DIFFERENTIAL RECEIVER (V+ − V−), with the wanted signal s dashed behind it. The KEY names every part.',
      'On the left: the XLR mating face (MALE · PIN SIDE), the TRS plug (TIP, RING, SLEEVE), the noise n arriving, and the cable.',
      'RESIDUAL shows how much of the noise reaches the output, as a share of n.',
    ],
    control: [
      'NOISE (slider): 0 to 100 %, the same interference on both conductors.',
      'MISMATCH (slider): 0 to 10 %, extra noise on V+. It is locked on an UNBALANCED line, which has no second leg.',
      'SOURCE: DIFFERENTIAL, IMPEDANCE-BALANCED or UNBALANCED.',
      'CABLE PICKER: five jobs. Pick a cable for one, and the answer and the reason show.',
      'Below the lesson text: three QUICK CHECKS, then NEXT at the end of the page.',
    ],
    changes: [
      'With matched legs the shared noise cancels: RESIDUAL reads 0 %. A MISMATCH leaves that share of the noise in the output.',
      'IMPEDANCE-BALANCED puts all the signal on V+, yet the noise cancels exactly as well as it does on DIFFERENTIAL: it is still a balanced line.',
      'UNBALANCED has no matching leg to cancel against: RESIDUAL reads 100 %.',
    ],
    teaches: [
      'Balance means matched impedances to the reference, not opposite voltages.',
      'Common-mode rejection has a limit: it depends on how well the impedances match.',
      'A connector’s shape never tells you the level, the protocol or the power rating, or whether the line is balanced.',
    ],
    tryThis: [
      'Set NOISE to 100 % and MISMATCH to 5 %: RESIDUAL reads 5 % of n. Slide MISMATCH back to 0 %: RESIDUAL reads 0 %.',
      'Tap SOURCE and pick UNBALANCED: RESIDUAL reads 100 %, whatever MISMATCH was.',
      'Open the CABLE PICKER, pick JOB 2, and try “RATED SPEAKER CABLE”, then “INSTRUMENT CABLE, THEN DI, THEN XLR”.',
    ],
  },
};
