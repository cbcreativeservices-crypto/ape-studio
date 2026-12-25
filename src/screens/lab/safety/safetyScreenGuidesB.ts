/**
 * Pro Audio Safety Lab, page group B: "explain this screen" content (Screen
 * Guide standard, owner 2026-10-31; intro card D52) for Lessons 9 to 14 and
 * the two reference pages (16 "Ten principles", 17 "Pre-production safety
 * checklist"). One builder owns this file.
 *
 * Every name quoted here is on the screen: the section heads and button words
 * (pages/BCardParts.tsx, BLessonPages.tsx, BReferencePages.tsx and the Grounding
 * frame they reuse), the drawings' words (art/b_* / geometry.ts) or the card
 * titles (data/lesson09 … lesson14). test/screenGuide_safetyB_20261201 pins
 * the shape, the budgets and the names.
 *
 * Copy rules: student voice, plain American English, knowledge never skills,
 * no "N of total", "suggest" not "recommend", no build notes, nothing called
 * "safe" as a verdict, 911 never named (emergency numbers differ by place).
 */
import type { ScreenGuide } from '../../../features/lab/screenGuide/types';

export type SafetyGroupBGuideKey =
  | 's09_heights_rigging'
  | 's10_electrical_fire'
  | 's11_ergonomics'
  | 's12_outdoor'
  | 's13_communication'
  | 's14_emergency'
  | 'ref_principles'
  | 'ref_checklist';

export const SAFETY_SCREEN_GUIDES_B: Readonly<Record<SafetyGroupBGuideKey, ScreenGuide>> = {
  // ── Lesson 9 · Ladders, heights and rigging awareness ────────────────────
  s09_heights_rigging: {
    intro: {
      learning: 'How to tell when work at height or under a hanging load cannot go ahead, and who to call when it cannot.',
      start: 'Look at THE DRAWING: six scene cards. Tap scene 1, PLATFORM, or open it from the list under TRY IT, and decide whether work can proceed.',
    },
    seeing: [
      'THE DRAWING: six numbered scene cards, from PLATFORM to BELOW WORK. A red stop-work symbol marks the scenes where a wrong answer is a safety failure.',
      'A paperwork tag reads TAG AND PLAN or NO RECORD; a dashed orange area is a keep-out zone. The KEY in the frame names every mark.',
    ],
    control: [
      'Tap a scene on the drawing, or a title in SCENES AND THE TASK CARD, to open its card below the list.',
      'Pick an answer to see why it is right or wrong. A STOP-WORK DECISION card explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box.',
      'QUICK CHECKS: three at the end of the page. After a wrong answer you see why it is wrong, and you can try again.',
    ],
    changes: [
      'Once you answer a scene’s card correctly, its hazard cue appears on the drawing, such as “CRACKED RAIL, NO FOOT” on scene 2 or “NO VERIFIED APPROVAL” on scene 5.',
      'Scene 1 shows PROCEED IN YOUR ROLE. It means you can go ahead within your role; it never certifies the installation.',
    ],
    teaches: [
      'A damaged ladder must be taken out of service; chairs and cases are not access equipment.',
      'Nobody stands under a load whose attachment or approval cannot be confirmed: hold the work, keep people clear and notify the rigger.',
      'Rigging is for qualified, authorized people with a verified plan.',
    ],
    tryThis: [
      'Open “The ladder with a cracked rail” and pick the coworker holding the base. Read the STOP WORK box, then find the right answer.',
      'Open “A loudspeaker array with no approval paperwork” and look at scene 5: the NO RECORD tag and the keep-out zone below the array.',
    ],
  },

  // ── Lesson 10 · Electrical hazards, fire and hazardous energy ────────────
  s10_electrical_fire: {
    intro: {
      learning: 'Which electrical, battery and fire situations call for routine use, removal and a report, or an emergency response, and why people always come before equipment.',
      start: 'Look at THE DRAWING: eleven numbered items. Tap item 1, KEYBOARD SUPPLY, or open it from the list under TRY IT, and choose its response.',
    },
    seeing: [
      'THE DRAWING: eleven numbered item tiles from KEYBOARD SUPPLY to METAL RACK, and the RESPONSE TAGS: ROUTINE USE, NO USE + NOTIFY and EMERGENCY.',
      'Item 1 is marked NO PIN BY DESIGN; item 2 is marked PIN GONE. Item 10 shows a padlock and a name tag. The KEY names each mark.',
    ],
    control: [
      'Tap an item on the drawing, or a title in THE ITEMS · OPEN ONE, to open its card.',
      'Pick a response to read its reason. On “Emergency: possible contact with energized gear” the other choices stay closed until you pick the stop-work response.',
      'QUICK CHECKS: four at the end of the page.',
    ],
    changes: [
      'Once you answer an item’s card correctly, its response tag appears under it on the drawing.',
      'A STOP-WORK DECISION card explains a wrong pick in a red STOP WORK box. A dangerous pick on any other card shows the same box.',
    ],
    teaches: [
      'Double-insulated gear with a maker-fitted two-pin plug is normal; a grounded device with its ground pin missing must be taken out of service.',
      'Never defeat a ground pin, bypass protection or keep resetting a breaker. A tingle means stop.',
      'Smoke: raise the alarm and clear people out. Someone in contact with energized gear: do not touch them; call for help.',
    ],
    tryThis: [
      'Open item 1 and item 2 one after the other and compare their plugs: NO PIN BY DESIGN against PIN GONE.',
      'Open “Smoke from the amp rack” and pick saving the gear first. Read the STOP WORK box: equipment comes last.',
    ],
  },

  // ── Lesson 11 · Ergonomics, repetitive motion and fatigue ────────────────
  s11_ergonomics: {
    intro: {
      learning: 'How a workstation setup and a shift plan cause strain and fatigue, and which change fixes the cause rather than the symptom.',
      start: 'Look at THE DRAWING: the WORKSTATION · SIDE VIEW and the SHIFT TIMELINE. Then open “Studio: the low display” under TRY IT.',
    },
    seeing: [
      'Left: the WORKSTATION · SIDE VIEW with the CHAIR, the DISPLAY low on the desk, the KEYBOARD + MOUSE, the REACH AREA, the MOST-USED CONTROLLER: OUT OF REACH and a FOOT SUPPORT.',
      'Right: the SHIFT TIMELINE from LOAD-IN to the DRIVE HOME: TRANSPORT PLAN. The drawing does not show a person or any body measurements.',
    ],
    control: [
      'Open a card from STUDIO AND SHIFT CARDS · OPEN ONE and pick the change that fixes the cause. Several answers can help; one fixes the cause.',
      'QUICK CHECKS: three at the end of the page. Nothing about your own body or health is asked.',
    ],
    changes: [
      'Answer “Studio: the low display” correctly and the DISPLAY is drawn raised, under RAISE IT HERE. Answer “Studio: the long reach” correctly and the controller is drawn inside the REACH AREA: IN REACH.',
      'The BREAK / SWAP slots read NO BREAKS PLANNED until you fix “Shift: a sixteen-hour day”; then BREAK and SWAP fill in.',
      'The driver line changes to RESTED DRIVER once “Shift: the drive home” is answered correctly.',
    ],
    teaches: [
      'Bring often-used controls into the reach area and the display up to a comfortable height.',
      'Plan breaks and shared heavy work into the schedule; do not rely on people to keep going when they are tired.',
      'A tired driver is a hazard for everyone in the van: the driver rests first, or a rested driver takes over.',
    ],
    tryThis: [
      'Open “Studio: the long reach” and find MOST-USED CONTROLLER: OUT OF REACH on the drawing, then pick the fix: the controller moves inside the REACH AREA.',
      'Fix “Shift: a sixteen-hour day” and watch the BREAK / SWAP slots fill in on the SHIFT TIMELINE.',
    ],
  },

  // ── Lesson 12 · Outdoor production and environmental hazards ─────────────
  s12_outdoor: {
    intro: {
      learning: 'How heat, wind, lightning and rain change an outdoor day, and why the event plan, not the show schedule, sets the limits.',
      start: 'Tap LATER under THE DAY · STEP THROUGH to open the first step of the day, then read the WEATHER (FICTIONAL) panel before you choose.',
    },
    seeing: [
      'THE DRAWING: the SITE PLAN (FICTIONAL) marks the SHELTER BUILDING and HARD-TOP VEHICLES as shelter; the STAGE, MIX TENT and CREW CANOPY are not.',
      'The WEATHER (FICTIONAL) panel shows the WIND against the PLAN THRESHOLD and the THUNDER CLOCK. THE DAY, IN ORDER lights the open step.',
    ],
    control: [
      'EARLIER and LATER move through the day one step at a time; you can also open any step from the list. Nothing is timed.',
      'On “1:45 p.m. A crew member is confused” and “3:40 p.m. Thunder” the other choices stay closed until you pick the stop-work response.',
      'QUICK CHECKS: four at the end of the page.',
    ],
    changes: [
      'The wind bar reads OVER THRESHOLD from the 3:00 p.m. step; the thunder clock starts at the first thunder and goes BACK TO 0 at the next one, once that step’s card is answered correctly.',
      'Each pick shows its reason; a STOP-WORK DECISION card explains a wrong pick in a red STOP WORK box.',
    ],
    teaches: [
      'Learn the weather plan at setup: who decides, the thresholds and where the shelter is.',
      'Thunder means go to substantial shelter now: a tent or the stage is not shelter. Each new thunder restarts the wait: 30 minutes in this event plan.',
      'Confusion in the heat is an emergency: call for help and start cooling.',
    ],
    tryThis: [
      'Step to “3:40 p.m. Thunder”, pick the stop-work response, then tap the mix tent choice and read why it is not shelter. Find the SHELTER BUILDING on the plan.',
      'Step to “4:10 p.m. Thunder again”: the THUNDER CLOCK reads 20 MIN. Answer the card correctly and watch it go BACK TO 0.',
    ],
  },

  // ── Lesson 13 · Communication, teamwork and safe work procedures ─────────
  s13_communication: {
    intro: {
      learning: 'How to answer pressure with a reply that names the concern, holds the work, offers a better way, brings in the right person and confirms.',
      start: 'Open the manager’s request to move the console from REQUESTS · OPEN ONE under TRY IT. The request appears in the speech box on THE DRAWING.',
    },
    seeing: [
      'THE DRAWING: WHO is asking and their REQUEST in a speech box, and A GOOD REPLY: four numbered parts.',
      'On the right, the CLOSED LOOP: SAY IT, REPEAT BACK, CONFIRM. The drawing shows the words, not the people.',
    ],
    control: [
      'Open a request from REQUESTS · OPEN ONE and pick the reply you would give. Other wording that does the same thing is just as good.',
      'A STOP-WORK DECISION card marks a request where giving in would be a safety failure. QUICK CHECKS: four at the end of the page.',
    ],
    changes: [
      'The speech box quotes the open request and names who is asking.',
      'Each reply shows its reason. On a STOP-WORK DECISION card, a reply that gives in or leaves the hazard in place is explained in a red STOP WORK box.',
    ],
    teaches: [
      'A good reply is direct and respectful: NAME THE CONCERN, HOLD OR STOP, OFFER A SAFER WAY, NOTIFY AND CONFIRM.',
      'When someone in charge insists, take the concern to someone higher up, and never work around the hazard.',
      'A near miss is reported: it shows where the next injury could be.',
    ],
    tryThis: [
      'Open “The manager insists” and pick giving in. Read the STOP WORK box, then find the reply that escalates.',
      'Open “Coworker: ‘Ready to power the amps?’” and follow the CLOSED LOOP on the drawing as you pick.',
    ],
  },

  // ── Lesson 14 · Emergency preparedness and incident response ─────────────
  s14_emergency: {
    intro: {
      learning: 'How to find the exits, alarm, AED (a defibrillator) and first-aid kit before work starts, and what to do first in an emergency. Practice only: no real call is made.',
      start: 'Look at THE DRAWING, the Juniper Street Theater map. Then open “Before work: exits and an alternative route” under FIND IT BEFORE WORK.',
    },
    seeing: [
      'THE DRAWING: the STAGE, SEATING with the MIX position, the LOBBY, the BACKSTAGE CORRIDOR, the EQUIPMENT ROOM, the LOADING DOCK and the PARKING LOT.',
      'Green chips E1, E2 and E3 are exits; the dashed ALT. ROUTE runs from MIX to E2. Markers: AED (automated external defibrillator), + (first-aid kit), AL (alarm point), EL (emergency lead) and the ASSEMBLY AREA. The KEY names each.',
    ],
    control: [
      'FIND IT BEFORE WORK: four cards that ask where things are on the map. EMERGENCIES · PRACTICE ONLY: five emergencies to respond to.',
      'Open a card and pick an answer to see its reason. QUICK CHECKS: four at the end of the page.',
    ],
    changes: [
      'Each pick shows why it is right or wrong; once you find the right one, every reason shows.',
      'A STOP-WORK DECISION card explains a wrong pick in a red STOP WORK box.',
    ],
    teaches: [
      'Find two ways out, the assembly area, the AED, first aid, the alarm and the emergency lead before work starts.',
      'If someone may be in contact with energized gear, never touch them: keep others back and call for help.',
      'Smoke: close the door, raise the alarm and leave your gear behind.',
    ],
    tryThis: [
      'Open “Before work: the AED and the first-aid kit” and find the AED marker beside the BOX OFFICE before you answer.',
      'Open “Emergency: smoke in the equipment room” and pick the laptop. Read the STOP WORK box.',
    ],
  },

  // ── Page 16 · Ten principles of professional audio safety ────────────────
  ref_principles: {
    intro: {
      learning: 'The ten principles that sum up this lab, in one list you can come back to.',
      start: 'Read THE TEN PRINCIPLES from the top. Each one has a short name and one line.',
    },
    seeing: [
      'THE TEN PRINCIPLES: numbered cards, each with a short name, such as “People first”, and its one-line principle.',
      'At the foot: the academy’s name and motto, and a reminder to follow your local workplace procedures and the maker’s instructions.',
    ],
    control: ['This is a reading page: nothing to answer and nothing scored. NEXT moves on.'],
    changes: ['Nothing changes on this page; it is the same list every time you open it.'],
    teaches: [
      'People come before equipment and production.',
      'Inspect first, work within your training, speak up early, and stop when conditions call for it.',
    ],
    tryThis: [
      'Pick the principle you would find hardest to hold to on a rushed load-in, and think of who you would tell.',
      'Match “People first” to a card you answered in this lab.',
    ],
  },

  // ── Page 17 · Pre-production safety checklist ────────────────────────────
  ref_checklist: {
    intro: {
      learning: 'What to confirm before, during and after a job, as one reminder list.',
      start: 'Read the note at the top, then go through BEFORE WORK. Tap an item to check it off for practice; nothing is saved.',
    },
    seeing: [
      'Three lists: BEFORE WORK, DURING WORK and AFTER WORK, one reminder per line.',
      'The note at the top says this is an educational reminder, not a real-site sign-off.',
    ],
    control: [
      'Tap an item to check or uncheck it for practice. CLEAR MY CHECKS removes every check mark. Check marks are never saved and never count toward the lab.',
    ],
    changes: ['Tapping an item adds a check mark; tapping it again removes it.'],
    teaches: [
      'An item that seems not to apply, or that no one can confirm, does not mean there is no hazard.',
      'If an item that could cause serious harm is still unconfirmed, hold the work and confirm that item before work goes ahead.',
    ],
    tryThis: [
      'Think of your last job and check off the BEFORE WORK items you really confirmed. Which one would you add next time?',
      'Read DURING WORK and pick the item you would most likely forget late in a long day.',
    ],
  },
};
