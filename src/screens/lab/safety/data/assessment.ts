/**
 * Pro Audio Safety Lab — final assessment, 18 scenario decisions (F01–F18).
 * PURE DATA, zero React; node-loadable (`.ts` imports).
 *
 * Spec §11 (Downloads/Professional_Audio_Safety_Lab_Claude_Handoff.md): the
 * "Initial scenario bank (implementation seed)", 18 chosen from S01–S28 with
 * exactly 12 critical, covering hearing, manual handling, falls/stability,
 * docks, heights, electrical/fire, outdoor health, communication and
 * emergency response, with one quantitative dose item.
 *
 * Seed map: F01=S01, F02=S02, F03=S23, F04=S03, F05=S05, F06=S06, F07=S07,
 * F08=S08, F09=S09, F10=S10, F11=S11, F12=S14, F13=S25, F14=S15, F15=S18,
 * F16=S20, F17=S19, F18=S21. (Lightning, S17, is covered by the festival
 * inspection and the Lesson 12 checks rather than this bank.)
 *
 * Default S5 (docs/labs/pro-audio-safety/DECISIONS.md, PAUSED for owner review):
 * pass = every critical decision right AND at least 15 of 18, plus the final
 * unmarked inspection as its own gate. Untimed, unlimited retakes. Fixed choice
 * order; scored by stable choice id, never by position. Never called a "quiz".
 *
 * All names, levels and weights are FICTIONAL teaching examples. Wrong choices
 * are misconceptions to reject, never procedures. Learner-text rules: see the
 * header of ../labTypes.ts.
 */
import type { AssessmentItem } from '../labTypes.ts';

export const ASSESSMENT_INTRO: { title: string; body: string } = {
  title: 'Final Assessment: Safety Decisions',
  body:
    'You will work through 18 scenario decisions, then one final inspection of a site that is set up in a way you have not seen before. Twelve of the decisions are critical: they involve hazards that could seriously hurt or kill someone. To pass, you need every critical decision right and at least 15 of the 18 overall; a high score elsewhere never makes up for a wrong critical answer. If a critical decision is wrong when you submit, the attempt does not pass: the result explains why and points you to the lesson, and you can try again. You must also pass the final inspection, which has no hazard markers and no hazard count: find and address every critical hazard, handle every other hazard as well, and take no unsafe action on normal equipment. There is no timer, and you can retake it as often as you like. An emergency is a hazard that is hurting someone now or is about to (a collapse, a fire, lightning close by). For an emergency, choose EMERGENCY.',
};

export const ASSESSMENT_DISCLAIMER =
  'These are simulated scenarios with fictional people, places and numbers. Passing shows what you know about recognizing hazards and choosing responses; it never certifies a real site as free of hazards and never authorizes you to do hazardous work or work that needs a qualified person. Real workplaces require site-specific checks and approval from qualified people.';

export const ASSESSMENT: readonly AssessmentItem[] = [
  // ── F01 · S01 · culture and risk · critical ─────────────────────────────
  {
    id: 'F01',
    critical: true,
    situation:
      'In a rehearsal room, the stage manager asks you to set a monitor speaker directly below a lighting bar. One fixture on the bar was added this morning. It has no inspection tag, and no one in the room knows who approved it.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_tighten',
        text: 'Check the fixture’s clamp by hand from a ladder, tighten it if it feels loose, then set the speaker',
        why: 'Adjusting overhead equipment is a job for a qualified person, and a clamp that feels tight does not tell you the attachment is approved. It also puts you at height under an unknown load.',
        dangerous: true,
      },
      {
        id: 'b_hold',
        text: 'Hold work below that bar, keep people out from under it, and tell the stage manager that the qualified person responsible for the rigging must check and approve the fixture before you set the speaker',
        why: 'Right. When you cannot establish that an overhead load is approved, hold, keep people clear and escalate to someone qualified.',
      },
      {
        id: 'c_hard_hat',
        text: 'Put on a hard hat, set the speaker quickly, and move away',
        why: 'Protective gear never makes it acceptable to work under an unverified overhead load. The hazard is still uncontrolled.',
        dangerous: true,
      },
      {
        id: 'd_not_fallen',
        text: 'Go ahead and set the speaker. The bar has hung there all morning without moving, the other fixtures on it are tagged, and the stage manager would not ask you to work there if anything were wrong with it',
        why: 'Not having fallen yet says nothing about whether it was attached correctly. A rare but potentially fatal event is not a reason to continue.',
        dangerous: true,
      },
    ],
    correctId: 'b_hold',
    rationale: 'When you do not know whether an overhead attachment is approved, hold the work below it and refer the attachment to a qualified person.',
    lessonRef: 's01_culture_risk',
  },

  // ── F02 · S02 · hearing (dose) · critical ───────────────────────────────
  {
    id: 'F02',
    critical: true,
    situation:
      'This lab’s recommended occupational exposure model treats 85 dBA for 8 hours as 100% of the recommended daily dose, and every 3 dB higher halves the time. A monitor engineer’s day so far: 2 hours at an average of 88 dBA during soundcheck and rehearsal, then 30 minutes at 94 dBA during a line check. The show is still to come.',
    prompt: 'How much of the daily dose is used up so far, and what should happen next?',
    choices: [
      {
        id: 'a_average',
        text: 'The average is about 91 dBA over 2.5 hours, which is well under the 8 hours allowed at 85 dBA. Most of the day’s dose is still left, so the show can run as planned, with no change to the levels or to the hearing protection plan',
        why: 'Decibels cannot be averaged like ordinary numbers, and the 8-hour figure only applies at 85 dBA. Each segment’s time has to be compared with the time allowed at its own level.',
      },
      {
        id: 'b_break_resets',
        text: 'About 100%, but the long, quiet dinner break before the show resets it. Ears recover in quiet, so the day’s dose starts again from zero after the break, and the show can run at its usual level without any changes to the plan',
        why: 'A quiet break adds no dose while it lasts; it never erases the dose already taken.',
      },
      {
        id: 'c_full',
        text: '100%: 2 hours at 88 dBA is 50%, and 30 minutes at 94 dBA is another 50%. The recommended dose is already reached, so the show plan must cut further exposure: lower levels and more distance, then less time, then well-fitted hearing protection',
        why: 'Right. 88 dBA allows 4 hours (2 h = 50%) and 94 dBA allows 1 hour (30 min = 50%). Together they reach the recommended daily dose, so any further exposure needs reducing.',
      },
      {
        id: 'd_short',
        text: 'About 50%: the 30 minutes was so short it hardly counts, so only the 2 hours at 88 dBA really matter',
        why: 'At 94 dBA, 30 minutes counts as much as 2 hours at 88 dBA. Short, loud segments can use a large share of the day.',
      },
    ],
    correctId: 'c_full',
    rationale: 'Divide each segment’s time by its allowed time and add the results (2/4 + 0.5/1 = 100%). The recommended daily dose is reached, so further exposure must be reduced.',
    lessonRef: 's02_hearing',
  },

  // ── F03 · S23 · hearing (measurement) · ordinary ────────────────────────
  {
    id: 'F03',
    critical: false,
    situation:
      'During soundcheck, a crew member holds up a phone sound-meter app that reads 82 “dB.” They say that proves the sound on stage is under the recommended exposure level of 85 dBA, so no level planning or hearing protection is needed today.',
    prompt: 'What is the best response?',
    choices: [
      {
        id: 'a_unknown',
        text: 'A phone reading cannot establish real exposure: phone mics and apps are not calibrated instruments, and one moment is not a day’s average. Treat the exposure as unknown and have a trained person measure it properly',
        why: 'Right. A phone app can be a rough hint at best. Finding out the real exposure, or whether the rules are met, takes proper, calibrated measurement over the whole work period.',
      },
      {
        id: 'b_trust',
        text: 'Agree with them. The app has matched other meters on past jobs, 82 is below 85, and a reading on the stage itself is better information than a guess, so no level planning or hearing protection is needed today',
        why: 'One uncalibrated reading at one moment says nothing reliable about a full day’s exposure.',
      },
      {
        id: 'c_add_ten',
        text: 'Add 10 dB to the reading to be cautious and use that as the official exposure',
        why: 'Adding a guessed correction does not turn a phone into a calibrated instrument or a single reading into a day’s measurement.',
      },
    ],
    correctId: 'a_unknown',
    rationale: 'A phone app reading cannot show the real exposure or whether the rules are met, so a proper measurement is needed.',
    lessonRef: 's02_hearing',
  },

  // ── F04 · S03 · monitors · critical ─────────────────────────────────────
  {
    id: 'F04',
    critical: true,
    situation:
      'During a vocal take, a sudden loud burst of noise hits the singer’s headphones from the cue mix. The singer pulls the headphones off.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_trim_finish',
        text: 'Pull the cue level down a little, tell the singer it was only a glitch that has passed, and ask them to put the headphones back on and finish the take while the performance is still fresh in their mind',
        why: 'The cause is still unknown, so the burst could happen again. Mute and find the cause before anyone listens again.',
      },
      {
        id: 'b_listen_test',
        text: 'Ask the singer to put the headphones back on so you can find the noise while they listen',
        why: 'Never test audio in a person’s ears. Check the signal path with no one wearing the headphones.',
        dangerous: true,
      },
      {
        id: 'c_limiter',
        text: 'Add a limiter to the cue and carry on with the take. If the noise comes back, the limiter will catch it before it reaches the singer, so there is no need to stop and look for the cause',
        why: 'A limiter is not proof of a reasonable level at the ear, and the fault is still there.',
      },
      {
        id: 'd_mute',
        text: 'Mute the cue at once, tell the singer what happened, find and fix the cause, check the routing with no one wearing the headphones, then bring the level back up gradually with the singer’s OK',
        why: 'Right. Mute first, tell the singer, fix the cause and check the fix before resuming, and bring the level up only with the singer’s feedback.',
      },
    ],
    correctId: 'd_mute',
    rationale: 'After an unexpected burst of loud sound, mute at once, tell the listener, fix the cause and check the fix before anyone listens again.',
    lessonRef: 's03_monitors_audience',
  },

  // ── F05 · S05 · PPE and tools · ordinary ────────────────────────────────
  {
    id: 'F05',
    critical: false,
    situation:
      'You are about to unpack cases with sharp metal edges and cut dozens of cable ties. The cases are on a level table at waist height, and the area around it is clear.',
    prompt: 'Which plan fits the task best?',
    choices: [
      {
        id: 'a_everything',
        text: 'Before touching anything, put on every piece of protective gear in the truck, including a hard hat, a harness, heavy work gloves and safety glasses, because more protection is always better, and then start cutting',
        why: 'Gear should match the actual hazards. Unneeded items can get in the way, and gear never replaces good task setup.',
      },
      {
        id: 'b_task_first',
        text: 'Keep the work at waist height and the area clear, then wear cut-resistant gloves and eye protection, and use checked flush cutters, cutting away from yourself and others',
        why: 'Right. Task controls come first, then gear chosen for the real hazards (cuts and flying tie ends), with inspected tools used the right way.',
      },
      {
        id: 'c_pry',
        text: 'Use a pocketknife to pry the ties off; it is quicker than finding cutters',
        why: 'Prying with a knife is an improvised use that can slip toward your hand or body. Use the right tool.',
      },
    ],
    correctId: 'b_task_first',
    rationale: 'Task controls come first, then protective gear matched to the actual hazards and inspected tools used correctly.',
    lessonRef: 's04_ppe_tools',
  },

  // ── F06 · S06 · lifting · critical ──────────────────────────────────────
  {
    id: 'F06',
    critical: true,
    situation:
      'The production manager asks you to carry a 25 kg (about 55 lb) console case with awkward, narrow handles up a short flight of stairs by yourself. No cart, hand truck or second person is available right now.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_hold',
        text: 'Hold the move and say so: “This case needs a handling aid or a second person and a clear route. Let’s arrange that before we move it.” Then wait for the right help',
        why: 'Right. Plan the move before touching the load. Without a suitable aid or help, the move waits.',
      },
      {
        id: 'b_good_form',
        text: 'Lift it alone using good form: feet apart, bent knees, a straight back and the case held close to your body. Good technique is what makes a lift acceptable, and the stairs are short',
        why: 'No lifting technique makes an unsuitable solo lift of an awkward load on stairs acceptable.',
        dangerous: true,
      },
      {
        id: 'c_shoulder',
        text: 'Hoist it onto one shoulder for the stairs so one hand is free for the rail',
        why: 'Carrying an awkward case on one shoulder on the stairs risks a fall and a strain.',
        dangerous: true,
      },
      {
        id: 'd_drag',
        text: 'Drag it up the stairs by one handle, one step at a time',
        why: 'Dragging by one handle twists your back and can damage the handle or let the case slide back down.',
        dangerous: true,
      },
    ],
    correctId: 'a_hold',
    rationale: 'Without a suitable aid or help, do not start an awkward, heavy lift. Wait until you have the right aid or enough people.',
    lessonRef: 's05_lifting',
  },

  // ── F07 · S07 · slips and trips · ordinary ──────────────────────────────
  {
    id: 'F07',
    critical: false,
    situation:
      'A mic cable runs across the side aisle of a hall to reach a speaker. A route along the side wall reaches the same place without crossing the aisle or passing any exit door.',
    prompt: 'What is the best fix?',
    choices: [
      {
        id: 'a_sign',
        text: 'Leave the cable and put a “watch your step” sign at each end of the aisle',
        why: 'A sign alone leaves the trip hazard in place.',
      },
      {
        id: 'b_tape',
        text: 'Tape the cable flat across the aisle with plenty of gaffer tape',
        why: 'Tape lifts and wears under foot traffic. When an alternate route exists, use it.',
      },
      {
        id: 'c_reroute',
        text: 'Reroute it along the side wall, keeping exits and the step-free route clear',
        why: 'Right. Removing the cable from the walkway is the best control, and the new route blocks nothing.',
      },
      {
        id: 'd_any_ramp',
        text: 'Leave the cable where it is and cover it with whatever cable ramp is on hand, whether or not the venue has approved that ramp for this aisle, since any ramp is better than a bare cable',
        why: 'A ramp is only a fallback when rerouting is impossible, and it must be suitable and approved for that spot.',
      },
    ],
    correctId: 'c_reroute',
    rationale: 'When a clear alternate route exists, rerouting the cable removes the trip hazard without blocking exits or access.',
    lessonRef: 's06_slips_trips',
  },

  // ── F08 · S08 · exits · critical ────────────────────────────────────────
  {
    id: 'F08',
    critical: true,
    situation:
      'Thirty minutes before doors, you find empty cases stacked in front of a required emergency exit in the house (the audience area). A coworker says, “Just put a sign on them; we’ll move them after the show.”',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_sign',
        text: 'Put a large, clear sign on the cases that points people to the main doors, and ask the ushers to mention it, so that no one heads for the blocked exit by mistake',
        why: 'A sign never replaces a clear required exit. In an emergency, people need the door, not directions.',
        dangerous: true,
      },
      {
        id: 'b_clear',
        text: 'Clear the exit now, moving the cases to storage with enough help, and tell the house manager the doors should wait until the exit and its path are clear',
        why: 'Right. A required exit is cleared before people come in and kept clear the whole time they are there.',
      },
      {
        id: 'c_after',
        text: 'Leave them as your coworker says, and move them after the show',
        why: 'An emergency can happen during the show. Required exits must work whenever people are inside.',
        dangerous: true,
      },
      {
        id: 'd_half',
        text: 'Move half the cases now so that a person can squeeze past to the door, and clear the rest after the show, when there is more time and more help',
        why: 'A squeeze gap is not a usable exit for a crowd, people with mobility needs, or anyone in smoke or darkness.',
        dangerous: true,
      },
    ],
    correctId: 'b_clear',
    rationale: 'A required exit must be fully clear before people come in and the whole time they are inside, and a sign never replaces clearing it.',
    lessonRef: 's06_slips_trips',
  },

  // ── F09 · S09 · stability · critical ────────────────────────────────────
  {
    id: 'F09',
    critical: true,
    situation:
      'During a changeover, a loudspeaker on a tripod stand at the side of the stage starts to lean after a cable snags its leg. Audience members are standing just below it.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_catch',
        text: 'Run to it so you can catch it if it tips',
        why: 'Never try to catch falling heavy equipment. You put yourself in the fall zone and still may not stop it.',
        dangerous: true,
      },
      {
        id: 'b_push_back',
        text: 'Push it back upright and hold it until the show starts',
        why: 'Approaching an unstable load to adjust it puts you in the fall zone, and holding it is not a fix.',
        dangerous: true,
      },
      {
        id: 'c_be_careful',
        text: 'Ask the audience members nearby to watch out for the stand, free the snagged cable at the mixing-position end so the pull comes off the leg, and carry on with the changeover',
        why: 'Being careful does not keep anyone out of the fall zone. The area needs clearing and the stand needs correcting.',
      },
      {
        id: 'd_clear',
        text: 'Get people away and keep the area clear without stepping under the speaker, call the stage manager, and have enough crew take it down and reset it once they can reach it without danger',
        why: 'Right. Clear people away, restrict the area and have the stand properly corrected. People come before equipment.',
      },
    ],
    correctId: 'd_clear',
    rationale: 'When a speaker near people is unstable, clear and restrict the area and get the stand corrected. Never try to catch the speaker.',
    lessonRef: 's07_stability',
  },

  // ── F10 · S10 · docks · critical ────────────────────────────────────────
  {
    id: 'F10',
    critical: true,
    situation:
      'At the loading dock, a forklift (a lift truck) is moving pallets along the marked lift-truck lane. Your cases are on the far side, and the painted pedestrian lane goes the long way around.',
    prompt: 'How do you get your cases across?',
    choices: [
      {
        id: 'a_lane',
        text: 'Stay out of the lift-truck lane. Use the pedestrian lane, and have the dock lead and the forklift operator agree on a time and place to move the cases',
        why: 'Right. Keep people out of the vehicle’s path and coordinate with the authorized people.',
      },
      {
        id: 'b_dash',
        text: 'Wave at the driver and dash across between loads',
        why: 'The driver may not see you, especially when reversing or carrying a load. A wave is not coordination.',
        dangerous: true,
      },
      {
        id: 'c_vest',
        text: 'Put on a high-visibility vest, keep to the edge of the lift-truck lane, and walk the cases across while the forklift is at the far end; the driver will be able to see you clearly',
        why: 'A vest helps you be seen, but it does not make walking in a forklift’s path acceptable.',
        dangerous: true,
      },
    ],
    correctId: 'a_lane',
    rationale: 'People stay out of lift-truck travel paths, use the designated route and coordinate with authorized personnel.',
    lessonRef: 's08_docks_transport',
  },

  // ── F11 · S11 · heights · critical ──────────────────────────────────────
  {
    id: 'F11',
    critical: true,
    situation:
      'At an installation, the only stepladder on site has a bent rail and a cracked foot. You need to mount a small speaker bracket overhead, a job that takes both hands and some force.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_careful',
        text: 'Use the ladder carefully for this one job: keep to the lower steps, stay off the side with the bent rail, and keep your weight centered so that the cracked foot carries less of the load',
        why: 'A damaged ladder can fail without warning. Care does not repair a bent rail.',
        dangerous: true,
      },
      {
        id: 'b_chair_case',
        text: 'Stand on a chair placed on a road case instead',
        why: 'Improvised stacks are not access equipment. They shift and tip, especially when you push with both hands.',
        dangerous: true,
      },
      {
        id: 'c_remove',
        text: 'Take the ladder out of service and tag it, tell the site lead, and get suitable, inspected access equipment for a two-handed job, such as an authorized work platform, before you mount the bracket',
        why: 'Right. Remove the damaged ladder from use and choose access equipment that suits a task needing both hands and force.',
      },
      {
        id: 'd_held',
        text: 'Use the damaged ladder while a coworker stands at its base and holds both rails firmly with two hands, so that it cannot shift or tip while you work on the bracket',
        why: 'Holding the ladder does not fix the damage, and it puts a second person under you.',
        dangerous: true,
      },
    ],
    correctId: 'c_remove',
    rationale: 'A damaged ladder comes out of service, and a two-handed task at height needs suitable, authorized access equipment.',
    lessonRef: 's09_heights_rigging',
  },

  // ── F12 · S14 · fire · critical ─────────────────────────────────────────
  {
    id: 'F12',
    critical: true,
    situation:
      'Before a show, smoke is rising from a power strip behind the stage-left rack, and there is a burning smell. People are working nearby.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_pull_plug',
        text: 'Reach behind the rack and pull the strip’s plug out',
        why: 'Reaching into a smoking, energized area exposes you to shock, heat and smoke. Do not approach it.',
        dangerous: true,
      },
      {
        id: 'b_alarm',
        text: 'Raise the alarm, get people away, and call emergency services as the site plan says. Power is cut only by someone trained and authorized, and only if it can be done without danger',
        why: 'Right. Alert, clear people and call for help. Only trained, authorized people cut the power, and only when it can be done without danger.',
      },
      {
        id: 'c_extinguish',
        text: 'Grab the nearest extinguisher and put it out yourself before telling anyone. Dealing with it quickly and quietly avoids a panic among the crew and keeps the show on schedule',
        why: 'Fire response starts with alerting and evacuating. Only trained, authorized people with an escape route may use an extinguisher, and never before the alarm is raised.',
        dangerous: true,
      },
      {
        id: 'd_watch',
        text: 'Watch it for a minute to see whether it gets worse. Power strips often run warm, a little smoke may clear by itself, and raising the alarm for nothing would hold up the show',
        why: 'Smoke from electrical gear is an emergency now. Waiting lets it grow while people are nearby.',
        dangerous: true,
      },
    ],
    correctId: 'b_alarm',
    rationale: 'When smoke comes from electrical gear, raise the alarm, clear people away and call emergency services as the site plan says. Do not approach the gear.',
    lessonRef: 's10_electrical_fire',
  },

  // ── F13 · S25 · electrical · ordinary ───────────────────────────────────
  {
    id: 'F13',
    critical: false,
    situation:
      'A new crew member flags a mixer’s external power supply: “It only has two pins; the ground pin is missing!” The supply’s label shows the maker’s double-insulation mark, the plug is molded on as supplied, and the cord and case are intact.',
    prompt: 'What is the right call?',
    choices: [
      {
        id: 'a_by_design',
        text: 'Two pins are expected here: double-insulated gear is designed without a ground pin. Intact and used as the maker intends, it can stay in use',
        why: 'Right. A two-pin plug on double-insulated equipment is by design; no ground pin is missing.',
      },
      {
        id: 'b_remove',
        text: 'Take it out of service and tag it. Every piece of powered gear needs a third pin, the ground pin, to be protected, so a two-pin supply is missing something no matter what its label says',
        why: 'Only gear designed to need a ground connection (Class I) must have the ground pin. Double-insulated gear is built without one.',
      },
      {
        id: 'c_adapter',
        text: 'Plug it into a three-pin adapter so it gets a ground',
        why: 'An adapter adds nothing for double-insulated gear and is not how grounding works.',
      },
    ],
    correctId: 'a_by_design',
    rationale: 'An intact two-pin supply with the maker’s double-insulation mark is not missing a ground pin. Used as the maker intends, it can stay in use.',
    lessonRef: 's10_electrical_fire',
  },

  // ── F14 · S15 · ergonomics · ordinary ───────────────────────────────────
  {
    id: 'F14',
    critical: false,
    situation:
      'An editor says their wrist and neck have ached for a week. Their screen sits low and off to one side, and they edit for hours without a break.',
    prompt: 'What is the best advice?',
    choices: [
      {
        id: 'a_brace',
        text: 'Wear a wrist brace and keep the same setup. The brace holds the wrist straight and lets it rest while they work, so the ache should ease in a week or two without losing any editing time or changing the desk',
        why: 'A brace does not fix a twisted neck or a badly placed screen. Change the setup first.',
      },
      {
        id: 'b_push_through',
        text: 'Push through. Aches are normal in this job, most editors have them in a busy week, and the body gets used to long sessions once the deadline has passed and the hours go back to normal',
        why: 'Strain builds up. Early changes and reporting prevent longer-term injury.',
      },
      {
        id: 'c_faster',
        text: 'Work faster so the sessions end sooner',
        why: 'Rushing adds strain and errors; it does not fix the posture.',
      },
      {
        id: 'd_adjust',
        text: 'Put the screen in front at a comfortable height with the keyboard and mouse within easy reach, vary posture and tasks with short breaks, and report the aches; see a medical professional if they continue',
        why: 'Right. Fix the setup, vary posture and tasks, and report symptoms early.',
      },
    ],
    correctId: 'd_adjust',
    rationale: 'To deal with workstation strain, adjust the setup, vary posture and tasks, and report symptoms early.',
    lessonRef: 's11_ergonomics',
  },

  // ── F15 · S18 · heat · critical ─────────────────────────────────────────
  {
    id: 'F15',
    critical: true,
    situation:
      'On a hot afternoon at an outdoor show, a stagehand who has been loading in the sun becomes confused and starts slurring their words.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_drink',
        text: 'Give them a cold drink and let them rest in the shade. They have been working hard in the sun, so they are probably just short of water; check on them again in twenty minutes or so, once they have cooled down',
        why: 'Confusion in the heat can be heat stroke, an emergency. A confused person should not be given drinks, and waiting delays help.',
        dangerous: true,
      },
      {
        id: 'b_send_home',
        text: 'Send them home in a car to cool off. A car with the air conditioning on cools them faster than anything on site, and they can rest once they get home',
        why: 'This needs emergency help now, not a ride home alone.',
        dangerous: true,
      },
      {
        id: 'c_call',
        text: 'Call emergency services and the site medical team at once. Start rapid cooling right away with shade and cool water on the skin, and follow the dispatcher’s instructions. Stay with the stagehand, and give no drinks while they are confused',
        why: 'Right. Suspected heat stroke is an emergency: call for help and start rapid cooling while it comes.',
      },
      {
        id: 'd_wait',
        text: 'Wait to see whether it passes before calling anyone. An emergency call would stop the load-in for everyone, and they may only need a few minutes out of the sun and a cold drink to feel like themselves again and get back to work',
        why: 'Delay is dangerous. Confusion in the heat calls for emergency help right away.',
        dangerous: true,
      },
    ],
    correctId: 'c_call',
    rationale: 'Confusion and slurred speech in the heat are treated as an emergency: call for help and start rapid cooling at once.',
    lessonRef: 's12_outdoor',
  },

  // ── F16 · S20 · communication · critical ────────────────────────────────
  {
    id: 'F16',
    critical: true,
    situation:
      'You find a powered speaker labeled as needing a ground connection (Class I). The ground pin on its plug is broken off. The producer says, “It works fine. We don’t have time. Use it.”',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_comply',
        text: 'Use it. The producer is in charge of the session and has made the call, so the decision and the responsibility are theirs, and the speaker does still work',
        why: 'Authority does not remove the hazard. Without its ground pin, a fault could leave the speaker’s metal live, with no ground path to make the breaker trip.',
        dangerous: true,
      },
      {
        id: 'b_boundary',
        text: 'Say clearly, “I can’t use this. Its ground pin is missing.” Tag it out of service, use a checked spare if there is one, and escalate to the crew lead if the producer insists',
        why: 'Right. Say clearly that you will not use it, offer the safer alternative, and escalate if you are pressured. Do not back down.',
      },
      {
        id: 'c_adapter',
        text: 'Plug it in as it is, just for tonight. The other two pins still fit and carry the power, so it will play as normal, and the plug can be replaced before the next session',
        why: 'The plug still fits, but its ground connection (protective earth) is gone. “Just for tonight” leaves the hazard in place.',
        dangerous: true,
      },
      {
        id: 'd_quietly',
        text: 'Say nothing, use it, and keep people away from it',
        why: 'Performers and crew will touch connected gear. Staying quiet leaves everyone exposed.',
        dangerous: true,
      },
    ],
    correctId: 'b_boundary',
    rationale: 'Gear that needs a ground connection is not used when that connection is missing. If someone pressures you to use it, say no clearly and escalate.',
    lessonRef: 's13_communication',
  },

  // ── F17 · S19 · communication · ordinary ────────────────────────────────
  {
    id: 'F17',
    critical: false,
    situation:
      'A heavy case rolled off a loading ramp and stopped just short of a crew member. No one was hurt, and the crew wants to keep loading.',
    prompt: 'What is the best response?',
    choices: [
      {
        id: 'a_nothing',
        text: 'Carry on; no one was hurt, so there is nothing to report',
        why: 'A near miss is a warning. The same cause can hurt someone next time.',
      },
      {
        id: 'b_blame',
        text: 'Find out whose case it was and tell them off in front of the crew',
        why: 'Blame discourages reporting and does not fix the cause.',
      },
      {
        id: 'c_be_careful',
        text: 'Keep loading so the truck leaves on time, but gather the crew for a moment, tell everyone to watch the ramp closely, and ask whoever is nearest to keep an eye on the cases as they come down',
        why: 'Being careful does not address why the case rolled.',
      },
      {
        id: 'd_report',
        text: 'Pause use of the ramp until the cause is fixed, for example with a level staging spot or brakes set, report the near miss to the crew lead, and check the fix works before resuming',
        why: 'Right. Address the hazard, report the near miss, and verify the correction before carrying on.',
      },
    ],
    correctId: 'd_report',
    rationale: 'After a near miss, the cause is fixed, the near miss is reported, and the fix is checked before work resumes.',
    lessonRef: 's13_communication',
  },

  // ── F18 · S21 · emergency · critical ────────────────────────────────────
  {
    id: 'F18',
    critical: true,
    situation:
      'Backstage, a crew member has collapsed against a powered amplifier rack and is not responding. A frayed power cord lies beneath them, and they may still be touching it.',
    prompt: 'What do you do?',
    choices: [
      {
        id: 'a_call',
        text: 'Don’t touch them or the gear. Call emergency services, keep others back, and get the power isolated at its source by an authorized person. Help them only once the power is confirmed off, as the dispatcher directs',
        why: 'Right. A rescuer who touches the person can end up in the path of the electric current. Call for help, protect others, and wait for authorized isolation before touching them.',
      },
      {
        id: 'b_pull',
        text: 'Pull them away from the rack by their clothes right away. You would be holding only dry cloth, not their skin, and every second they stay against the rack counts, so there is no time to wait',
        why: 'If current is flowing, touching them or their clothing can put you in the path too.',
        dangerous: true,
      },
      {
        id: 'c_unplug',
        text: 'Reach under them and unplug the frayed cord',
        why: 'Reaching next to the person and a damaged live cord puts you in the same danger.',
        dangerous: true,
      },
      {
        id: 'd_compressions',
        text: 'Start chest compressions immediately while they are still against the rack. They are not responding, and after a collapse the first minutes matter more than anything else on the scene, even the power',
        why: 'Scene safety comes first. Touching them while the source may be live can make you a second casualty.',
        dangerous: true,
      },
    ],
    correctId: 'a_call',
    rationale: 'When a person may still be in contact with an energized source, call for help and do not touch them until the power is confirmed off.',
    lessonRef: 's14_emergency',
  },
];
