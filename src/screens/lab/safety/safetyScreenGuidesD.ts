/**
 * Pro Audio Safety Lab — "explain this screen" content for page group D
 * (Screen Guide standard, owner 2026-10-31; intro card D52): Lesson 15, the
 * Safety Inspector, and the final practical assessment. Kept apart from the
 * other groups' guide files so each builder owns one file.
 *
 * Every name in quotes-free capitals is the page's own on-screen name
 * (pages/SafetyInspectorPage, SafetyAssessmentPage, InspectorWorkbench and the
 * drawings). test/screenGuide_safetyD_20261201 pins the shape, the budgets and
 * that each pinned name is on the screen AND in the guide.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, no standards names, never "quiz".
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';

export type GroupDGuideKey = 's15_inspector' | 'assessment';

export const SAFETY_SCREEN_GUIDES_D: Readonly<Record<GroupDGuideKey, ScreenGuide>> = {
  // ── Lesson 15 · Safety Inspector ─────────────────────────────────────────
  s15_inspector: {
    intro: {
      learning: 'How a site inspection works, step by step: telling hazards from normal items, seeing who could be harmed, choosing controls, and deciding to proceed, correct, hold or call an emergency.',
      start: 'Read THE DRAWING and its KEY, open each of the PRACTICE CARDS, then under CHOOSE A SITE pick the Recording Studio and inspect every object on the plan or in the list.',
    },
    seeing: [
      'THE DRAWING shows the nine workflow steps, from SITE to DEBRIEF, and an object card with its status tags and the four decisions. The KEY inside the frame names each part.',
      'Each site’s plan gives every object a letter. In GUIDED PRACTICE a diamond with an exclamation point marks each hazard and the box above the plan gives the count.',
    ],
    control: [
      'PRACTICE CARDS · OPEN ONE: three cards about the workflow. Tap an answer to see why it is right or wrong.',
      'CHOOSE A SITE: eight sites. The Recording Studio and Touring Load-In and Load-Out are required for this lesson; the rest are open practice.',
      'Tap a letter on the plan or a row under OBJECTS · OPEN ONE TO INSPECT IT. Classify it, pick who could be harmed and how badly, then pick from CONTROLS · CHOOSE ONE OR MORE and pick a DECISION.',
      'RECORD THIS OBJECT keeps your choices; CHANGE MY ANSWERS reopens them. FINISH AND SEE THE DEBRIEF scores the site.',
    ],
    changes: [
      'After you record an object, SIMULATED STATE shows where your choices lead: “Hazard addressed in this exercise”, “Held: pending qualified confirmation”, “Not addressed” or “Stop: an unsafe action was chosen”. A normal item left alone reads “No apparent hazard: kept in normal use”.',
      'A critical hazard left unaddressed, or an unsafe action on a normal item, opens a STOP WORK box with the lesson that teaches it.',
    ],
    teaches: [
      'Inspecting a hazard does not correct it. A hazard counts as addressed only when you choose a fitting control and a fitting decision. Proceed never fits a hazard, and an emergency needs Emergency.',
      'Some controls belong to a qualified person, so they stay pending until that person confirms them.',
      'Normal items need no action, and PPE alone never clears a major hazard.',
    ],
    tryThis: [
      'In the Recording Studio, open the Keyboard amp power cord, classify it, choose the tape control and a decision, then tap RECORD THIS OBJECT. Read the STOP WORK box, then tap CHANGE MY ANSWERS.',
      'Finish a site with one hazard left unrecorded, read the DEBRIEF, then use RETRY MISSED ITEMS.',
    ],
  },

  // ── Final practical assessment ───────────────────────────────────────────
  assessment: {
    intro: {
      learning: 'The final assessment: eighteen scenario decisions and one final inspection with nothing marked. You must pass both parts; together they show how you recognize hazards and choose responses.',
      start: 'Read the disclaimer and HOW IT COUNTS, answer every decision under PART 1 · THE DECISIONS, then tap SUBMIT MY DECISIONS. After that, START THE FINAL INSPECTION.',
    },
    seeing: [
      'The disclaimer, HOW IT COUNTS, and WHERE YOU STAND, which shows each part as passed or not passed yet.',
      'PART 1 · THE DECISIONS lists F01 to F18 in a fixed order; a STOP-WORK DECISION banner marks the critical ones. PART 2 · THE FINAL INSPECTION shows a site’s brief and plan with nothing marked.',
    ],
    control: [
      'Pick one answer per decision; you can change it until you tap SUBMIT MY DECISIONS. Any decision left open is named before scoring.',
      'START THE FINAL INSPECTION picks one site for you at random. Open each object, record your choices, then FINISH THE INSPECTION.',
      'MAKE THE DECISIONS AGAIN and TRY A NEW FINAL INSPECTION start fresh attempts, as often as you like. There is no timer.',
    ],
    changes: [
      'If you get a critical decision wrong, the attempt does not pass. TO REVIEW then shows your answer, why it was wrong and the lesson that teaches it.',
      'The final inspection gives no feedback until you finish; then its debrief names anything missed. With both parts passed, FINAL ASSESSMENT PASSED appears.',
    ],
    teaches: [
      'Every critical decision must be right; a high score elsewhere never makes up for a wrong one.',
      'The final inspection needs every critical hazard addressed, every other hazard handled as well, and no unsafe action on a normal item.',
      'Passing never certifies a real site or authorizes qualified work.',
    ],
    tryThis: [
      'Before you submit, reread each STOP-WORK DECISION and ask: what would put people at risk, and who has to approve the fix?',
      'In the final inspection, open every object before you tap FINISH THE INSPECTION. A normal item you leave alone stays in normal use.',
    ],
  },
};
