/**
 * Pro Audio Safety Lab — "explain this screen" content for page group A: the
 * card lessons 1, 3, 4, 5, 6 and 8 (Screen Guide standard, owner 2026-10-31;
 * intro card D52). Kept apart from the other groups' guide files so each
 * builder owns one file.
 *
 * Every line was written against the page's own code
 * (pages/SafetyCardLessonPage.tsx, grounding/pages/DecisionCards.tsx,
 * art/<figure>/geometry.ts) and data (data/lesson01 … lesson08): the names are
 * the on-screen names (section heads, card titles, the drawing's words).
 * test/screenGuide_safetyA_20261201 pins the shape, the budgets and the names.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, no standards or authority names.
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';
import type { SafetyLessonId } from './labTypes';

export type SafetyGroupAGuideKey = Extract<SafetyLessonId, 's01_culture_risk' | 's03_monitors_audience' | 's04_ppe_tools' | 's05_lifting' | 's06_slips_trips' | 's08_docks_transport'>;

export const SAFETY_SCREEN_GUIDES_A: Readonly<Record<SafetyGroupAGuideKey, ScreenGuide & { intro: { learning: string; start: string } }>> = {
  // ── Lesson 1 · Safety culture, responsibility and risk ─────────────────
  s01_culture_risk: {
    intro: {
      learning: 'How to read a hazard: who could be harmed, how badly and how likely, which controls come first, and when the answer is to hold and get qualified help.',
      start: 'Look at THE DRAWING: three numbered hazards in a rehearsal room. Read THE RESPONSE steps under it, then answer the first card under TRY IT.',
    },
    seeing: [
      'THE DRAWING: a rehearsal room from above. Marker 1 is a cable across the main aisle, 2 a case narrowing the exit path, 3 an overhead fixture no one checked, with the area below it dashed.',
      'People are round marks labeled CREW, PERFORMER and PUBLIC, all standing clear. The KEY inside the frame names every part.',
      'THE RESPONSE lists the seven steps every lesson uses, from Recognize to Resume.',
    ],
    control: [
      'TRY IT: six cards. Tap an answer to see its reason; once you find the right one, every reason shows.',
      'A card marked STOP-WORK DECISION is one where a wrong answer puts people at risk; its reason shows in a red STOP WORK box. A dangerous pick on any other card shows the same box.',
      'QUICK CHECKS: four at the end of the page. After a wrong answer you see why it is wrong, and you can try again.',
    ],
    changes: [
      'The strongest control that fits comes first: rerouting the cable is stronger than a sign or boots.',
      'An unknown overhead attachment is potentially fatal, and how likely it is to fail is unknown, so the answer is to hold the work, keep everyone out of the area below, and refer it to a qualified person.',
      'Answer every card and every quick check correctly and the lesson counts as done.',
    ],
    teaches: [
      'Hazard, risk, incident and near miss name different things.',
      'Severity, likelihood and urgency are described in words; a low chance never justifies carrying on under a potentially fatal hazard.',
      'Training is not authorization: knowing about a task does not make you the person approved to do it.',
    ],
    tryThis: [
      'On “Heavy case beside the exit”, pick the sign and read the STOP WORK box: a required exit must be cleared; a sign is never enough.',
      'On “A crew member offers to fix it”, compare “Let them” with the right answer: what is missing is authorization, not knowledge.',
    ],
  },

  // ── Lesson 3 · Protecting performers, clients and audiences ────────────
  s03_monitors_audience: {
    intro: {
      learning: 'How the person running the audio keeps untested or unexpected sound away from a performer’s ears and an audience, and why a limiter is not proof of a reasonable level.',
      start: 'Look at the status tags on THE DRAWING: STATUS · AS FOUND. Then answer “Starting condition”, the first card under TRY IT, and watch the tags change.',
    },
    seeing: [
      'THE DRAWING: the MONITOR PATH from the CONSOLE through the IEM TRANSMITTER to the LISTENER, a relative output meter from LOW to HIGH, and a FEEDBACK FAULT marker that is lit only on the card “Unexpected spike in the cue”.',
      'Six status tags: PATH, LISTENER, ROUTING, TEST, LIMITER and PERFORMER. Below, the AUDIENCE AREA: speakers, SPEAKER ZONE, audience and QUIET ZONE. The KEY names every part.',
    ],
    control: [
      'TRY IT: eight cards, each one moment of a fictional soundcheck. Tap an answer to see its reason.',
      'A card marked STOP-WORK DECISION explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box. QUICK CHECKS: three at the end of the page; after a wrong answer you can try again.',
      'No sound plays on this page; the meter is only a picture and does not measure a level.',
    ],
    changes: [
      '“Starting condition” sets PATH, LISTENER and the meter; “Verifying the signal” sets ROUTING; “Before a test signal on stage” sets TEST and PERFORMER.',
      'With all three right, in any order, LISTENER reads WEARING again and LIMITER reads CONFIGURED. Get “Bringing the mix up” right too, and STATUS goes from SETTING UP to LISTENING.',
      'The meter is a relative model only: it never tells you the level at anyone’s ear.',
    ],
    teaches: [
      'Start with the outputs muted and turned down, check the signal on meters or by your own controlled listening, and warn people before any test signal.',
      'On a spike: mute at once, warn the people affected, find the cause and re-verify before resuming.',
      'An audience is protected by several things together: good system design, distance, monitoring, quiet zones and hearing protection.',
    ],
    tryThis: [
      'Answer “Verifying the signal” first: only ROUTING turns green. Then answer “Starting condition”: PATH reads MUTED, LISTENER reads NOT WEARING and the meter reads LOW.',
      'On “Unexpected spike in the cue”, pick waiting to see whether it settles and read the STOP WORK box.',
    ],
  },

  // ── Lesson 4 · Protective equipment and tool safety ────────────────────
  s04_ppe_tools: {
    intro: {
      learning: 'Why protective equipment comes after the task is controlled, how it must match the hazard and fit the wearer, and how to choose, check and retire a cutting tool.',
      start: 'Look at THE DRAWING: six task panels, still empty, and the TOOL TRAY. Then answer the first of the TASK CARDS and watch its panel fill in.',
    },
    seeing: [
      'THE DRAWING: six task panels. Once its card is answered correctly, a panel lists its task controls first, beside a check mark, and its protective equipment second as chips: EAR, FOOT, GLOVE, EYE, HEAD and VEST.',
      'The OVERHEAD ZONE panel shows the dashed exclusion ZONE. Below, the TOOL TRAY: a FLUSH CUTTER, a UTILITY KNIFE and a cutter with a CRACKED HANDLE and a DEFECTIVE tag. The KEY names each one.',
    ],
    control: [
      'TRY IT holds the TASK CARDS, six fictional tasks, and the TOOL CHECK, two cards: a cable tie to cut and a damaged cutter. Tap an answer to see its reason.',
      'A card marked STOP-WORK DECISION explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box. QUICK CHECKS: four at the end of the page; after a wrong answer you can try again.',
    ],
    changes: [
      'Each pick shows its reason. One choice on each card fits; the wrong ones leave protection out, use the wrong kind, use damaged gear, or use PPE (protective equipment) in place of a control.',
      'Answer every card and every quick check correctly and the lesson counts as done.',
    ],
    teaches: [
      'Control the task first; PPE is the last line of defense and never makes an uncontrolled major hazard acceptable.',
      'A hard hat is not permission to enter an exclusion zone, and an unknown dust needs a qualified assessment before any mask.',
      'Inspect a tool first; a damaged tool is tagged and taken out of use.',
    ],
    tryThis: [
      'On “Approved overhead work zone”, pick the hard hat and read the STOP WORK box.',
      'On “Tool check: cutting a cable tie”, compare the utility knife with the flush cutter answer: tool, eye protection and cutting direction all count.',
    ],
  },

  // ── Lesson 5 · Lifting and moving audio equipment ──────────────────────
  s05_lifting: {
    intro: {
      learning: 'How to plan a move from the load, the route, the destination and the help available, and why the weight alone never shows that one person can lift a load.',
      start: 'Look at THE DRAWING: the load-in map and five equipment cards with illustrative masses. Then plan the move on “Microphone case, 8 kg / 18 lb”, the first card under TRY IT.',
    },
    seeing: [
      'THE DRAWING: a load-in map from the TRUCK down the RAMP, over the THRESHOLD and around the TIGHT CORNER to the SET-DOWN area on the STAGE. A CART and a HAND TRUCK wait by the CREW.',
      'The CREW LEAD stands near the RISER; the PINCH marker sits in the gap between two cases. Five equipment cards show each mass in kg and lb, the grips or handles, and whether it rolls. The KEY names each part.',
    ],
    control: [
      'TRY IT: eight cards, each one item or moment of the load-in. Tap an answer to see its reason.',
      'A card marked STOP-WORK DECISION explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box. QUICK CHECKS: four at the end of the page; after a wrong answer you can try again.',
    ],
    changes: [
      'Each pick shows its reason. The weight alone does not decide the plan: shape, grips, route, destination, aids and people all count.',
      'Answer every card and every quick check correctly and the lesson counts as done.',
    ],
    teaches: [
      'Check the load and its handles, the route and the destination before anything moves.',
      'When the aids or the people do not match the load, hold and escalate; refusing an unsupported solo lift is a professional answer.',
      'In a team lift one leader calls ready, lift, stop and lower, and no one reaches into a closing gap.',
    ],
    tryThis: [
      'On “Transport case, 110 kg / 243 lb”, pick the venue cart and read the STOP WORK box.',
      'On “Team lift onto a riser”, find the PINCH marker on THE DRAWING first, then choose how the team lifts.',
    ],
  },

  // ── Lesson 6 · Slips, trips, falls and clear access ────────────────────
  s06_slips_trips: {
    intro: {
      learning: 'How to keep walking routes, exits and the step-free route clear for everyone, and why a fix must not block an exit or the accessible route somewhere else.',
      start: 'Switch THE DRAWING between BEFORE and AFTER and read the ROUTE CHECK box. Then answer “Cases stacked in front of an exit”, the first card under TRY IT.',
    },
    seeing: [
      'THE DRAWING: a stage, seating and PUBLIC CORRIDOR from above. BEFORE: a CABLE ACROSS AISLE, a PROPOSED REROUTE through the exit, cases at the EXIT, a WET patch, a dark step, an OPEN PANEL and a case on the STEP-FREE ROUTE.',
      'AFTER shows each one resolved. The ROUTE CHECK box says what each view blocks or keeps clear; the KEY names every part.',
    ],
    control: [
      'BEFORE and AFTER: the two buttons above THE DRAWING switch the view.',
      'TRY IT: eight cards, each one problem on the plan. Tap an answer to see its reason.',
      'A card marked STOP-WORK DECISION explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box. QUICK CHECKS: three at the end of the page; after a wrong answer you can try again.',
    ],
    changes: [
      'In BEFORE, the ROUTE CHECK reads BLOCKS EXIT and BLOCKS ACCESS. In AFTER, the exit path and the step-free route are continuous and read CLEAR.',
      'Each card pick shows its reason. Answer every card and every quick check correctly and the lesson counts as done.',
    ],
    teaches: [
      'Removing a hazard from the path works better than signs and tape.',
      'A required exit must be kept clear the whole time people are present; a sign is never enough.',
      'Check every fix against the exit and the accessible route: a fix must not create a new obstruction.',
    ],
    tryThis: [
      'Switch to AFTER and follow the STEP-FREE ROUTE from the ENTRANCE to the AISLE: nothing narrows it.',
      'On “A reroute that crosses the exit”, accept it first and read why that is wrong, then look at the ROUTE CHECK in BEFORE.',
    ],
  },

  // ── Lesson 8 · Loading docks, transport and road cases ─────────────────
  s08_docks_transport: {
    intro: {
      learning: 'How to move heavy cases from a stage door to a truck around vehicles, dock edges and ramps, and why a slower, clear route is better than a fast one.',
      start: 'Look at THE DRAWING: the route from the STAGE DOOR to the TRUCK, with the PEDESTRIAN LANE beside the LIFT-TRUCK LANE. Then answer “Stage door: a wobbling caster”, the first card.',
    },
    seeing: [
      'THE DRAWING: the route from the STAGE DOOR down the CORRIDOR, across the DOCK to the RAMP and the TRUCK. The case by the door is labeled CASE: WOBBLY CASTER.',
      'A PEDESTRIAN LANE with the CREW runs beside a LIFT-TRUCK LANE with its OPERATOR. The DOCK EDGE drops to the yard; the DOWNHILL PATH shows where a rolling case would go. The KEY names each part.',
    ],
    control: [
      'TRY IT: eight cards, each one zone or moment on the route. Tap an answer to see its reason. Your time is not scored.',
      'A card marked STOP-WORK DECISION explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box. QUICK CHECKS: three at the end of the page; after a wrong answer you can try again.',
    ],
    changes: [
      'Each pick shows its reason. The right answer keeps people out of harm’s way even when it is slower: another route, a later slot, more crew or a better aid.',
      'Answer every card and every quick check correctly and the lesson counts as done.',
    ],
    teaches: [
      'People and vehicles stay separated; cross only after the operator has seen you and signals that you may.',
      'No one stands below a heavy rolling case, and no one uses their body to stop a runaway load.',
      'A defective caster stops the move until the case is fixed or moved another way. An unsecured load stops it until the responsible person has secured the load.',
    ],
    tryThis: [
      'Find the DOWNHILL PATH on THE DRAWING, then answer “On the loading ramp” and read why the third crew member helps from the side.',
      'On “A runaway case”, pick stepping in front of it and read the STOP WORK box.',
    ],
  },
};
