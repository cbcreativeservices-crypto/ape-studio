/**
 * Grounding & Electrical Fundamentals — "explain this screen" content for the
 * page group C pages (Screen Guide standard, owner 2026-10-31; intro card
 * D52): Lessons 2, 5, 9, 11, 12 and the capstone. Kept apart from
 * groundingScreenGuides.ts (Lesson 1) so each builder owns one file.
 *
 * Every line was written against the page's own code (pages/Lesson02Page …
 * CapstonePage, pages/DecisionCards.tsx, art/<figure>/geometry.ts) and data
 * (data/lesson02 … lesson12, data/capstone): the names are the on-screen names
 * (section heads, list heads, button words, the drawing's words), and the
 * risk words are the routing engine's. test/screenGuide_groundingC_20261129
 * pins the shape, the budgets, the names and the engine words.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, no current-through-a-person numbers.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';
import type { LessonId } from './labTypes';

export type GroupCGuideKey = Extract<LessonId, 'l02_sources_ratings' | 'l05_faults_protection' | 'l09_routing' | 'l11_troubleshooting' | 'l12_safe_operation'> | 'capstone';

export const GROUNDING_SCREEN_GUIDES_C: Readonly<Record<GroupCGuideKey, ScreenGuide>> = {
  // ── Lesson 2 · Power sources, connectors and ratings ─────────────────────
  l02_sources_ratings: {
    intro: {
      learning: 'How to read a device’s rating label and its supply’s label, which connector is which, and why a mismatch means a different supply or cord, never an adapter.',
      start: 'Read THE DRAWING and its KEY, then go to the first card under TRY IT. Read every line on each card before you pick an answer.',
    },
    seeing: [
      'THE DRAWING shows three connectors from their mating face: a NEMA 5-15 plug, an IEC C13 / C14 appliance coupler (the detachable power cord and its inlet on the gear) and a locking connector, with L, N and PE named in words.',
      'Below them: the Class II mark and a DC supply rating label with its polarity symbol. The KEY inside the frame names every part.',
    ],
    control: [
      'TRY IT: eight cards, each a fictional device and what it would be plugged into. Tap an answer on a card to see its reason.',
      'A card marked STOP-WORK DECISION is one where a wrong answer puts people at risk; the reason for a wrong pick shows in a red STOP WORK box.',
      'QUICK CHECKS: three at the end of the page. A wrong answer shows you the reason and never locks the card.',
    ],
    changes: [
      'Each answer you pick shows why it is right or wrong. Once you find the right one, every choice’s reason appears.',
      'Answer every quick check correctly and the lesson counts as done.',
    ],
    teaches: [
      'Match the whole label: voltage, frequency, AC or DC, polarity, current and connector. One mismatch is enough to rule out a supply.',
      'A travel adapter changes plug shape only. The current rating of a matching supply is the most it can deliver, not what it forces into the device.',
      'Class II gear is built without a ground pin; a Class I device with a missing ground pin must be taken out of service.',
    ],
    tryThis: [
      'On “12 V DC device: pick the supply”, try Supply A first and read why 1 A is not enough, then find the supply where every item matches.',
      'On “120 V-only amplifier at a 230 V venue”, pick the travel adapter and read the STOP WORK box: an adapter never converts voltage.',
    ],
  },

  // ── Lesson 5 · Faults, protection and inspection ─────────────────────────
  l05_faults_protection: {
    intro: {
      learning: 'What a breaker or fuse, a GFCI / RCD and a surge protective device each watch for, and how to judge a cord or plug before anyone uses it.',
      start: 'Look at THE DRAWING: three devices, each with what it watches for. Then go to INSPECTION CARDS under TRY IT and choose KEEP, REMOVE or ESCALATE on the first card.',
    },
    seeing: [
      'THE DRAWING: a breaker or fuse, a GFCI / RCD and a surge protective device, each with what it watches for. Below, a simple path: L out, N back, PE from the chassis to the source, and a dashed LEAKAGE PATH.',
      'Then the inspection points on a cord and the three verdicts. The KEY in the frame names each part.',
    ],
    control: [
      'INSPECTION CARDS: seven cards from a load-in (bringing the gear into the venue and setting it up). Choose KEEP, REMOVE or ESCALATE on each one.',
      'MATCH THE PROTECTION: four cards where you match a fault to the device that protects against it.',
      'A card marked STOP-WORK DECISION explains an unsafe answer in a red STOP WORK box. QUICK CHECKS: three at the end of the page.',
    ],
    changes: [
      'Each pick shows its reason. REMOVE is for damaged gear with nothing live; ESCALATE is for damaged gear that is still powered, hot or wet: everyone keeps clear first.',
      'A GFCI / RCD watches for a difference between the current going out and the current coming back. A short from line to neutral keeps those two currents equal, so a GFCI / RCD may not trip.',
    ],
    teaches: [
      'No single device watches for everything: too much current, an imbalance and voltage spikes are different problems.',
      'A breaker protects wiring and may not trip at a current that can hurt a person.',
      'Damaged gear stays out of service even when it powers on; repair and testing are for a qualified person.',
    ],
    tryThis: [
      'On “Exposed conductors, still plugged in”, pick REMOVE: read why the first move is keeping everyone clear, then find the right verdict.',
      'On “Match the protection: line touches neutral”, try GFCI / RCD and read why the current going out on line still equals the current coming back on neutral.',
    ],
  },

  // ── Lesson 9 · Cable routing for electrical performance ──────────────────
  l09_routing: {
    intro: {
      learning: 'Why a cable’s route changes the noise it picks up: distance from power, short crossings at right angles, balanced lines, and what to do when no route is allowed.',
      start: 'Tap the letter A on the stage plan to open Route A’s card, or pick it from ROUTES under the plan. Answer it correctly, then read the RISK LABEL.',
    },
    seeing: [
      'A top-down stage plan: the mic line has four routes, A to D, each in its own lane. Power is drawn separately: the LIGHTING FEEDER, the dimmer rack, the POWER TRAY and the POWER REEL.',
      'The guitar’s unbalanced cable goes to a DI; the DI’s balanced line has its own lane. The RISK LABEL box gives risk in words, never a number.',
    ],
    control: [
      'Tap a route letter on the plan, the DI, the POWER TRAY or the POWER REEL to open its card. ROUTES under the plan opens the same cards without the drawing.',
      'Answer the open card to see why your choice is right or wrong. WHAT THE ROUTING MODEL SAYS appears once the card is answered correctly.',
      'QUICK CHECKS: three at the end of the page.',
    ],
    changes: [
      'The open route is drawn brighter and wider; the others stay visible.',
      'Once its card is answered correctly, the RISK LABEL shows the model’s words: LOWER RISK or HIGHER RISK, ESCALATE: NO ALLOWED ROUTE, or (the power reel) A HEAT ISSUE, NOT NOISE. On “A long line from the stage”, the RISK LABEL and WHAT THE ROUTING MODEL SAYS show the result of the option you picked.',
    ],
    teaches: [
      'Long runs close beside a power cable pick up the most noise. Runs farther away, and short crossings at a right angle, pick up much less.',
      'A shield helps against electric fields but does little against low-frequency magnetic fields.',
      'Balanced lines reject a lot of noise, but not all of it. When no allowed route exists, escalate.',
    ],
    tryThis: [
      'Open Route A, then Route B, answering each correctly: the RISK LABEL goes from HIGHER RISK to LOWER RISK as the route moves away from the feeder.',
      'Open “No allowed route” from ROUTES and answer it: the model never scores a route the venue does not allow.',
    ],
  },

  // ── Lesson 11 · Systematic electrical and audio troubleshooting ──────────
  l11_troubleshooting: {
    intro: {
      learning: 'A habit for faults: check for a hazard first, then gather evidence and change one thing at a time, and finish by checking the fix and writing it down.',
      start: 'Read the first box of THE DRAWING, HAZARD CHECK. Then open the first case under CASES and read its EVIDENCE before you pick a first step.',
    },
    seeing: [
      'THE DRAWING is a fault tree. HAZARD CHECK is always first. “Hazard found” leads to STOP WORK; “no hazard” leads to EVIDENCE, the ONE-VARIABLE TEST and VERIFY AND DOCUMENT.',
      'The KEY in the frame names every box, the stop-work path and its symbol.',
    ],
    control: [
      'CASES: five cases. Open one to read its EVIDENCE, then pick the first step.',
      '“Singer reports a shock from the mic” is a STOP-WORK DECISION: its troubleshooting choices stay closed until you choose to stop and escalate. PREV, NEXT and CONTENTS always work.',
      'QUICK CHECKS: three at the end of the page.',
    ],
    changes: [
      'Each pick shows its reason. In the shock case, picking the stop choice opens the other choices so you can read why each is wrong.',
      'There is no timer. What matters is the order of your reasoning.',
    ],
    teaches: [
      'Stop all audio work for a shock, a tingle, smoke, heat, wet gear, a damaged cord, or a breaker or GFCI / RCD that keeps tripping.',
      'With no hazard: mute, disconnect what the test does not need, observe, and change one variable at a time.',
      'Verify the fix and write it down. Faults inside equipment go to a qualified technician.',
    ],
    tryThis: [
      'Open “Buzz with the laptop on its charger” and try changing everything at once: read why one variable at a time gives evidence you can use.',
      'Open the shock case and pick the choice that stops the work. The other choices stay closed until you do.',
    ],
  },

  // ── Lesson 12 · Safe operation and escalation ────────────────────────────
  l12_safe_operation: {
    intro: {
      learning: 'Electrical habits before, during and after a job, what to do in an emergency without becoming part of the current path, and the six parts of a short incident report.',
      start: 'Read the three columns of THE DRAWING. Then open “Before the show: the power plan” from the cards under TRY IT and pick an answer.',
    },
    seeing: [
      'THE DRAWING: the job timeline in three columns, 1 BEFORE, 2 DURING and 3 SHUTDOWN, with checklist items in each.',
      'Below: the EMERGENCY card with the stop-work symbol, and the REPORT · SIX PARTS card. The KEY in the frame names every part.',
    ],
    control: [
      'JOB AND SCENARIO CARDS: ten cards. Four run from setup to shutdown, four are scenarios (rehearsal room, studio, venue, outdoor event), then come the emergency and the report. Open one to read THE SITUATION, then pick an answer.',
      'A card marked STOP-WORK DECISION explains a wrong answer in a red STOP WORK box.',
      'QUICK CHECKS: three at the end of the page.',
    ],
    changes: [
      'Each pick shows its reason; once you find the right answer, every choice’s reason shows.',
      'The practice report is a choice like the others: nothing personal is asked for or saved.',
    ],
    teaches: [
      'People come first: no show or session outranks them.',
      'Never defeat protective earth (PE), bypass protection, fit a higher-rated fuse or keep resetting a breaker.',
      'In an emergency, do not touch the person or the gear: keep others back, call emergency services, and have an authorized person cut the power.',
    ],
    tryThis: [
      'Open “Emergency: possible contact with live gear” and pick the answer that pulls the person away. Read in the STOP WORK box why that is dangerous, then find the right answer.',
      'Open “The report” and find the six parts; compare them with the REPORT · SIX PARTS card in THE DRAWING.',
    ],
  },

  // ── The capstone · Setup and Diagnosis ───────────────────────────────────
  capstone: {
    intro: {
      learning: 'Fifteen decisions across a studio, a portable PA and an installed system, using what the lessons teach: power, interconnects, routing, noise and hazards.',
      start: 'Read THE THREE PRODUCTIONS and their ratings first. Then answer each decision under THE DECISIONS, in order, and tap SUBMIT MY DECISIONS at the end.',
    },
    seeing: [
      'The disclaimer, then HOW IT COUNTS and THE THREE PRODUCTIONS: Studio B, Riverside Summer Stage and Hillside Community Hall, each with its setting and ratings.',
      'THE DECISIONS: fifteen cards in a fixed order. STOP-WORK DECISION marks the nine where a wrong answer puts people at risk.',
    ],
    control: [
      'Tap one answer on each decision; you can change it until you submit.',
      'SUBMIT MY DECISIONS scores every answer. If any decision is still open, the page names it and scores nothing yet.',
      'TAKE IT AGAIN clears your answers for a new attempt, as often as you like. There is no timer.',
    ],
    changes: [
      'After you submit, YOUR RESULT shows how many decisions are correct and whether you got every stop-work decision right.',
      'Under TO REVIEW, each decision you missed shows why your answer was wrong, the reason for the right answer and a link to the lesson that teaches it.',
    ],
    teaches: [
      'A pass needs at least 12 correct and every stop-work decision correct, on the same attempt.',
      'A pass shows what you know. It never confirms that a real system is free of hazards.',
    ],
    tryThis: [
      'Tap SUBMIT MY DECISIONS with one decision left open: the page names it and scores nothing until every decision has an answer.',
      'After a result, tap a lesson link under TO REVIEW to read that lesson again, then come back to the capstone and tap TAKE IT AGAIN.',
    ],
  },
};
