/**
 * Pro Audio Safety Lab — Lesson 13: communication, teamwork and safe work
 * procedures (spec §9). Pure data, no React.
 *
 * "Under pressure": dialogue cards. Each card is a realistic request from a
 * supervisor, client, performer or coworker; the choices are a direct,
 * respectful, constructive reply (correct) beside evasive, pressured (giving in)
 * and hostile ones. The constructive reply recognizes the concern, says stop or
 * hold when needed, offers a safer alternative, notifies, and confirms. When
 * someone in authority insists again, the safe outcome is to keep the boundary
 * and escalate. No blame; a junior worker is never cast as approving a
 * specialist's work. Concise alternative wording that does the same safety
 * action is accepted (the page scores the action, not the exact words). No
 * person drawn touching a hazard (S10); no sound (S7).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_13: SafetyLessonDef = {
  id: 's13_communication',
  num: 13,
  title: 'Communication, teamwork and safe work procedures',
  purpose:
    'A hazard is often caught because someone speaks up. This lesson practices saying “hold” clearly and respectfully, offering a better way, and bringing in the right person, even under pressure.',
  points: [
    'Start with a pre-shift briefing: roles, the site orientation (the venue’s safety briefing for new workers), the hazards of the day, restricted zones, and how to report a concern. Include volunteers, freelancers and students, and check that everyone understood, whatever their language or access needs.',
    'Use clear commands and closed-loop communication: say it, have it repeated back, and confirm. Announce before energizing gear, sending a test signal or moving a load.',
    'A good safety reply names the concern, says stop or hold when needed, offers a safer alternative, and brings in the responsible person to confirm the plan.',
    'If someone in authority insists on an unsafe shortcut, keep saying no and take the problem to the next responsible person, as the site’s procedure says. In immediate danger, stop and warn first; discuss later.',
    'Report hazards and near misses without blame, hand over unresolved issues in writing, and never ask a junior worker to approve a specialist’s work.',
  ],
  figure: {
    caption:
      'A conversation panel: the request appears in a speech box from a supervisor, client, performer or coworker, with the four parts of a good reply below. A small loop diagram shows say, repeat back, confirm.',
    key: [
      'Request (who is asking)',
      'Concern named',
      'Hold or stop',
      'Safer alternative',
      'Notify and confirm',
      'Closed loop: say, repeat back, confirm',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's13_task',
    intro:
      'Read each request and pick the reply you would give. The best reply is direct and respectful: it names the concern, holds the work when needed, offers a safer way, brings in the right person and confirms. Other wording that does the same thing is just as good.',
    cards: [
      {
        id: 's13_card_console',
        title: 'Manager: “Just move that console yourself”',
        critical: true,
        details: [
          'A manager asks you to move a heavy, awkward console case on your own, down a ramp, right now.',
          'There is no cart nearby and nobody free to help.',
        ],
        choices: [
          {
            id: 'b_constructive',
            text: '“Hold the move. This case needs a handling aid and a clear route. Let’s get the crew lead to arrange it before we go.”',
            why: 'Right. It names the concern, holds the move, offers the safer way, brings in the crew lead, and keeps the job moving.',
          },
          {
            id: 'a_give_in',
            text: '“Okay, I’ll manage. It’s only one case, and I’ll take the ramp slowly and very carefully on my own, so nobody else is needed.”',
            why: 'This choice is a safety-critical failure. If you give in and move the case alone, you could strain yourself, drop the case or lose control of it on the ramp.',
            dangerous: true,
          },
          {
            id: 'c_evasive',
            text: '“Maybe later, when I’ve finished what I’m doing here.” (and walk away from the case without a word)',
            why: 'This reply avoids the problem. The hazard is not named, nobody is notified, and someone else may try the move alone.',
          },
        ],
        correctId: 'b_constructive',
      },
      {
        id: 's13_card_iem',
        title: 'Performer: “Make my in-ears way louder”',
        critical: true,
        details: [
          'A singer asks for their in-ear mix to be turned up a lot, right away.',
          'Their mix is already loud, and one earpiece looks like it is not sitting fully in their ear.',
        ],
        choices: [
          {
            id: 'a_slam',
            text: '“You got it. Tell me when it’s enough,” and push the level up fast until they nod, since they know best how loud their own ears can take it on stage tonight',
            why: 'This choice is a safety-critical failure. A big, sudden jump can expose their hearing to harmful levels.',
            dangerous: true,
          },
          {
            id: 'b_refuse',
            text: '“No. It’s loud enough already, and I’m the one who is responsible for your hearing on this stage. Let’s move on to the next song now.”',
            why: 'This reply is too blunt. It does not find the cause or offer anything. Most “louder” requests have a better fix.',
            cautious: true,
          },
          {
            id: 'c_constructive',
            text: '“I hear you. Let’s check the earpiece fit and what you need more of in the mix first. I’ll bring things up a little at a time, and you tell me when it’s right.”',
            why: 'Right. A poor fit and a cluttered mix often cause the request. Fix those, change gradually and keep talking.',
          },
        ],
        correctId: 'c_constructive',
      },
      {
        id: 's13_card_earth',
        title: 'Producer: “The ground pin doesn’t matter”',
        critical: true,
        details: [
          'You notice a rack unit’s power plug is missing its ground pin. Its label marks it as a grounded (Class I) design.',
          'The producer says, “It’s worked for years. Plug it in, we’re behind.”',
        ],
        choices: [
          {
            id: 'b_constructive',
            text: '“I can’t use this one. Its ground pin is missing, so it’s a shock risk. Let’s swap in the spare and tag this for the tech. I’ll let the crew lead know.”',
            why: 'Right. It names the hazard, takes the unit out of use, offers the spare, and lets the crew lead know.',
          },
          {
            id: 'a_plug',
            text: '“Okay, it’s your call. If it has worked for years, one more session won’t hurt, and we can look at the plug after the show, once everything is packed.”',
            why: 'This choice is a safety-critical failure. A missing protective earth is a shock hazard. The unit must be taken out of use, whatever the schedule.',
            dangerous: true,
          },
          {
            id: 'c_blame',
            text: '“Who broke this? This is a disaster. Someone here is going to answer for it, and I want a name before we go on with the rest of the session today.”',
            why: 'Blame wastes time and makes people less likely to report. Meanwhile the unit is still a shock risk, and nobody has been told to keep it out of use. State the hazard and the next step.',
          },
        ],
        correctId: 'b_constructive',
      },
      {
        id: 's13_card_doors',
        title: 'Stage manager: “Open the doors”',
        critical: true,
        details: [
          'The stage manager wants to open the doors to the public now.',
          'Empty cases are still stacked in front of a required emergency exit on the house-left side (the audience’s left).',
        ],
        choices: [
          {
            id: 'a_open',
            text: '“Sure, open them. We’ll move the cases during the show, when it’s quieter back here.”',
            why: 'This choice is a safety-critical failure. A blocked exit must be cleared before the public comes in, and kept clear all night.',
            dangerous: true,
          },
          {
            id: 'b_constructive',
            text: '“Hold doors, please. The house-left exit is blocked by cases. We’ll clear it now and tell you as soon as it’s done.”',
            why: 'Right. It gives a clear hold, the reason, the fix, and a promise to confirm.',
          },
          {
            id: 'c_sign',
            text: '“Let’s put a sign on the cases saying ‘exit behind’, so people know where the exit is if they need it.”',
            why: 'A sign does not clear the exit. The cases have to move.',
          },
        ],
        correctId: 'b_constructive',
      },
      {
        id: 's13_card_rigging',
        title: 'Manager: “Set up under the speakers”',
        critical: true,
        details: [
          'A manager asks you to set up stage monitors directly under a hanging speaker array.',
          'Nobody on site can confirm the array’s attachment has been approved.',
        ],
        choices: [
          {
            id: 'b_constructive',
            text: '“I need to hold work under the array until the rigger confirms it’s approved. Can we start on the other side while you check with them?”',
            why: 'Right. It holds the work, names the missing approval, brings in the rigger to confirm, and keeps other work going.',
          },
          {
            id: 'a_quick',
            text: '“I’ll be quick. Two minutes under there, and I’ll keep one eye on the array the whole time, so I can move if anything shifts.”',
            why: 'This choice is a safety-critical failure. Never work under a suspended load unless its approval is confirmed. If it falls, it can kill you, even if you are there for only a moment.',
            dangerous: true,
          },
          {
            id: 'c_hat',
            text: '“Fine, I’ll wear a hard hat, and I’ll set the monitors from the edge so I’m under the array as little as possible.”',
            why: 'This choice is a safety-critical failure. Protective gear is the last layer of protection. It does not make an unconfirmed suspended load acceptable.',
          },
        ],
        correctId: 'b_constructive',
      },
      {
        id: 's13_card_weather',
        title: 'Organizer: “The storm will miss us”',
        critical: true,
        details: [
          'The event’s weather plan says to suspend when lightning is reported nearby. It has just been reported.',
          'The organizer says, “It’ll miss us. Keep the show going.”',
        ],
        choices: [
          {
            id: 'a_continue',
            text: '“You know best. We’ll keep going, and I’ll watch the sky from the mix position.”',
            why: 'This choice is a safety-critical failure. The plan’s trigger has been reached. Hoping a storm misses is not a plan.',
          },
          {
            id: 'c_argue',
            text: 'Argue about the forecast for ten minutes while the show carries on, until the organizer agrees with you',
            why: 'Long arguments lose time, and the crew stays out in the open while lightning is nearby. Point to the plan, notify the decision-maker, and act.',
          },
          {
            id: 'b_constructive',
            text: '“The plan calls for a suspension now. I’m letting the decision-maker know and getting my crew to shelter.”',
            why: 'Right. It points to the agreed plan, brings in the designated decision-maker, and protects the crew.',
          },
        ],
        correctId: 'b_constructive',
      },
      {
        id: 's13_card_insist',
        title: 'The manager insists',
        critical: true,
        details: [
          'You said no to moving the console alone. The manager comes back: “I said do it. We don’t have time for this.”',
        ],
        choices: [
          {
            id: 'a_give_in',
            text: '“Okay, you’re the boss. I’ve already said my piece, so it’s on you if something goes wrong.” (and you do the move alone)',
            why: 'This choice is a safety-critical failure. The move is just as dangerous when a manager orders it. Keep saying no, and take it to the crew lead.',
            dangerous: true,
          },
          {
            id: 'b_escalate',
            text: '“I understand the time pressure. I can’t do this move alone. I’m going to the crew lead now to get a cart and a second person.”',
            why: 'Right. Stay respectful, keep saying no, and take the problem to the next responsible person, as the site’s procedure says.',
          },
          {
            id: 'c_shout',
            text: '“Then do it yourself! I’m not getting hurt for your schedule.” (shouted, as you walk off the job and go home)',
            why: 'Anger does not solve it, and walking off leaves the hazard for someone else. Escalate calmly.',
          },
        ],
        correctId: 'b_escalate',
      },
      {
        id: 's13_card_loop',
        title: 'Coworker: “Ready to power the amps?”',
        details: [
          'Your coworker at the amp rack calls over the radio, asking whether they can power up the amps.',
          'Someone is still connecting speaker cables on stage.',
        ],
        choices: [
          {
            id: 'b_yes',
            text: '“Yep, go ahead. They’re nearly done on stage, and the faders are down, so nothing will be loud when the amps come on, and the crew will be clear by then.”',
            why: 'Powering up while someone connects cables can cause loud pops and puts the person on stage at risk. Check first.',
          },
          {
            id: 'a_loop',
            text: '“Not yet. Hold amp power. Cables are still being connected on stage.” Then wait for them to repeat back “Holding amp power,” and call them when it’s clear',
            why: 'Right. Closed loop: say it, hear it repeated back, confirm. Nobody powers up the amps until everyone is clear.',
          },
          {
            id: 'c_silent',
            text: 'Give a thumbs-up without looking at the stage, since the radio is busy and the crew on stage will shout if they are not ready for the amps to come on',
            why: 'A gesture without checking and without a repeat-back is not confirmation.',
          },
        ],
        correctId: 'a_loop',
      },
      {
        id: 's13_card_near_miss',
        title: 'A near miss on the ramp',
        details: [
          'A rolling case got away on the loading ramp and stopped just short of a crew member. Nobody was hurt.',
          'Someone says, “No harm done, let’s not make a thing of it.”',
        ],
        choices: [
          {
            id: 'a_report',
            text: 'Make sure the hazard is dealt with, report the near miss to the crew lead, and check that the fix is in place',
            why: 'Right. A near miss is a warning that cost nothing this time. Reporting it without blame lets the cause be fixed before someone is hurt.',
          },
          {
            id: 'b_skip',
            text: 'Agree and move on; nobody was hurt, and a report would only slow the load-out, so it is better to just be careful next time',
            why: 'The hazard is still there. Next time, someone may not be so lucky.',
          },
          {
            id: 'c_blame',
            text: 'Find out whose fault it was and tell everyone, so that person is more careful and the crew knows who caused it',
            why: 'Blame makes people hide near misses. Report the facts and fix the cause.',
          },
        ],
        correctId: 'a_report',
      },
    ],
  },
  checks: [
    {
      id: 's13_q1',
      prompt: 'You call “Hold the lift” to a teammate. What completes closed-loop communication?',
      choices: [
        {
          id: 'b_assume',
          text: 'You assume they heard you, since they looked up',
          why: 'Assuming is how messages get lost in a noisy room.',
        },
        {
          id: 'c_louder',
          text: 'You shout it again, louder, until the lift stops',
          why: 'Shouting louder does not confirm that they heard you. Ask for a repeat-back.',
        },
        {
          id: 'a_repeat',
          text: 'They repeat “Holding the lift,” and you confirm',
          why: 'Right. The repeat-back proves the message was heard and understood.',
        },
      ],
      correctId: 'a_repeat',
    },
    {
      id: 's13_q2',
      prompt: 'Your supervisor dismisses your concern about a missing ground pin. What next?',
      choices: [
        {
          id: 'a_drop',
          text: 'Drop it; they are in charge, so the decision and the risk are theirs',
          why: 'A hazard does not go away because someone in charge dismisses it.',
        },
        {
          id: 'c_fix',
          text: 'Repair the plug yourself to settle it, so nobody has to argue',
          why: 'Repairs to power plugs are for qualified people. Escalate instead.',
        },
        {
          id: 'b_escalate',
          text: 'Keep the gear out of use and escalate through the site’s procedure',
          why: 'Right. Keep saying no, respectfully, and take the problem to the next responsible person.',
        },
      ],
      correctId: 'b_escalate',
    },
    {
      id: 's13_q3',
      prompt: 'A case nearly hits someone, but nobody is hurt. Why report it?',
      choices: [
        {
          id: 'a_blame',
          text: 'To find out who to blame',
          why: 'Reports are for fixing causes, not blame.',
        },
        {
          id: 'b_prevent',
          text: 'So the cause is fixed before it hurts someone',
          why: 'Right. A near miss is a warning that the same hazard can cause an injury next time.',
        },
        {
          id: 'c_none',
          text: 'There is no need; nobody was hurt',
          why: 'The hazard is still there.',
        },
      ],
      correctId: 'b_prevent',
    },
    {
      id: 's13_q4',
      prompt: 'Someone tells you to stand under a hanging load “for just a second”. Which reply is right?',
      choices: [
        {
          id: 'a_ok',
          text: '“Okay, just a second. I’ll be in and out before anything can happen.”',
          why: 'Any time you spend under a load that has not been confirmed safe exposes you to a potentially fatal hazard.',
        },
        {
          id: 'b_refuse',
          text: '“I’m not going under it until it’s confirmed. Let’s check with the rigger.”',
          why: 'Right. Refuse the unsafe instruction respectfully and bring in the qualified person.',
        },
        {
          id: 'c_silent',
          text: 'Say nothing and do it slowly, watching the load the whole time you are under it',
          why: 'Going slowly does not reduce the hazard, and saying nothing leaves it in place for others.',
        },
      ],
      correctId: 'b_refuse',
    },
  ],
  checkUnit: 's13_check',
  takeaway: 'Safety is a shared responsibility, and professional teamwork includes speaking up.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Handover',
      body: [
        'At a shift change, hand over anything unresolved in writing: what the issue is, what has been done, who was told, and what is still restricted. A spoken note can be lost.',
      ],
    },
    {
      title: 'Who decides',
      body: [
        'Roles differ by site and job. A crew member’s part is to recognize hazards, hold their own work when it is unsafe, and report the problem. Specialists and responsible leads verify and approve the work. Nobody is expected to approve work outside their own training.',
      ],
    },
  ],
  tour: [
    {
      id: 't_request',
      anchor: 'sa.13.conversation',
      says: 'When you open a card, the request appears here in a speech box, along with who is asking.',
    },
    {
      id: 't_key',
      anchor: 'sa.13.key',
      says: 'The key names the request, the parts of a good reply, and the closed loop.',
    },
    {
      id: 't_replies',
      anchor: 'sa.13.replies',
      says: 'Open a request, then pick the reply you would give. Other wording that does the same thing is just as good.',
    },
    {
      id: 't_loop',
      anchor: 'sa.13.loop',
      says: 'The closed loop: say it, hear it repeated back, then confirm.',
    },
    {
      id: 't_stop_work',
      anchor: 'sa.13.stop_work',
      says: 'The stop-work symbol marks a request where giving in would be a safety failure.',
    },
    {
      id: 't_checks',
      anchor: 'sa.13.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['request', 'key', 'replies', 'loop', 'stop_work'],
  walkthrough: [
    {
      id: 'open_console',
      anchor: ['sa.13.request', 'sa.13.replies'],
      do: 'Open “Manager: ‘Just move that console yourself’”.',
      notice: 'The manager wants the heavy console case moved down a ramp by one person, with no cart and nobody free to help.',
      why: 'A good safety reply has all four parts shown in the drawing, and stays respectful.',
      target: { control: 'card', value: 's13_card_console' },
      showMe: false,
    },
    {
      id: 'open_insist',
      anchor: ['sa.13.request', 'sa.13.stop_work'],
      do: 'Open “The manager insists”.',
      notice: 'The manager repeats the request and adds time pressure.',
      why: 'Authority does not change the hazard. Keep saying no, and go to the crew lead for help.',
      target: { control: 'card', value: 's13_card_insist' },
      showMe: false,
    },
    {
      id: 'open_loop',
      anchor: ['sa.13.request', 'sa.13.loop'],
      do: 'Open “Coworker: ‘Ready to power the amps?’”.',
      notice: 'Someone is still connecting speaker cables on stage while the coworker asks to power the amps.',
      why: 'With closed-loop communication, nobody switches gear on based on a guess.',
      target: { control: 'card', value: 's13_card_loop' },
      showMe: false,
    },
    {
      id: 'open_near_miss',
      anchor: 'sa.13.request',
      do: 'Open “A near miss on the ramp”.',
      notice: 'Nobody was hurt, but what let the case roll away is still there.',
      why: 'Reporting a near miss without blame lets the cause be fixed before someone is hurt.',
      target: { control: 'card', value: 's13_card_near_miss' },
      showMe: false,
    },
  ],
};
