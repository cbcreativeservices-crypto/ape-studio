/**
 * Pro Audio Safety Lab — Lesson 15: Safety Inspector (spec §10). Pure data, no
 * React.
 *
 * This page wraps the inspection engine (built separately; environments in
 * ./environments.ts). The text here teaches the inspection WORKFLOW: select
 * site → brief → inspect → classify → exposed groups and severity → controls →
 * decision → simulated state → debrief. The 'cards' interaction holds three
 * short practice cards about the workflow itself (inspected is not corrected;
 * pending qualified confirmation; a normal item handled as normal). No blanket
 * "site certified" message, ever; the end line is the spec's. No person drawn
 * touching a hazard (S10); no sound (S7).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_15: SafetyLessonDef = {
  id: 's15_inspector',
  num: 15,
  title: 'Safety Inspector',
  purpose:
    'This lesson uses what every earlier lesson taught. You inspect a work area before it opens or work begins, decide what each thing means for the people there, and choose what has to happen next.',
  points: [
    'The workflow: choose a site, read the brief (your role, the task, the site rules and what resources you have), inspect each zone and object, then classify what you found.',
    'For each hazard, name who could be harmed (crew, performers, the public, yourself) and how badly: minor, serious, or potentially fatal or life-altering.',
    'Choose one or more controls, strongest kind first (removing the hazard before guarding it, with PPE last), and the decision: proceed, correct, hold, or emergency. PPE never makes an uncontrolled major hazard acceptable.',
    'Inspected is not corrected. Some controls need another authorized person, so they show “pending qualified confirmation” until that person acts. Choosing the control is never an instant repair.',
    'Some objects are normal, acceptable items. Mark them as no apparent hazard when the facts given show none, and do not take an unsafe action on them.',
    'The result is a simulated state: it shows which hazards you addressed in this exercise. A debrief then walks through anything you missed so you can try again. The result is never a certificate that a real site has no hazards.',
  ],
  figure: {
    caption:
      'The inspection workflow drawn as nine numbered steps in three rows: site, brief, inspect, classify, who and how badly, controls, decision, simulated state, debrief. Below them, an object card shows its status tags: not yet seen, inspected, action chosen, pending qualified confirmation, addressed. An object that is only inspected still has its hazard; it is addressed when a fitting control and decision are chosen and, where needed, a qualified person confirms the control.',
    key: [
      'Workflow step',
      'Brief (role, task, rules, resources)',
      'Object card',
      'Status: inspected',
      'Status: held, pending qualified confirmation',
      'Status: hazard addressed in this exercise',
      'Decision: proceed, correct, hold, emergency',
      'Stop-work symbol',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's15_task',
    intro:
      'Before you start an inspection, answer three short practice cards about the workflow. Then choose a site and inspect it.',
    cards: [
      {
        id: 's15_card_inspected',
        title: 'Inspected is not corrected',
        critical: true,
        details: [
          'You have inspected a cable lying across the public aisle and marked it as a hazard.',
          'The doors open in five minutes.',
        ],
        choices: [
          {
            id: 'a_done',
            text: 'Move on: it is marked as inspected, so it is handled, and the marking warns everyone who sees it',
            why: 'This choice is a safety-critical failure. Finding a hazard does not remove it. People will still trip on it when the doors open.',
          },
          {
            id: 'c_note',
            text: 'Add a note to look at it after the show, when the aisle is empty and there is time to move it',
            why: 'The cable stays across the aisle during the show, when the most people can trip on it. It needs a control now.',
          },
          {
            id: 'b_control',
            text: 'Choose a control for it, such as rerouting the cable, and confirm it is addressed before the doors open',
            why: 'Right. An object is addressed only once a control is in place. Inspected and corrected are separate steps.',
          },
        ],
        correctId: 'b_control',
      },
      {
        id: 's15_card_pending',
        title: 'Pending qualified confirmation',
        critical: true,
        details: [
          'You chose “restrict access below and notify the qualified rigger” for a hanging speaker with no approval paperwork.',
          'The object now shows “pending qualified confirmation”.',
        ],
        choices: [
          {
            id: 'b_resume',
            text: 'Resume work below, since you have reported it and the rigger now knows about it',
            why: 'This choice is a safety-critical failure. Reporting is not approval. Until a qualified person confirms it, people stay out from under it.',
          },
          {
            id: 'a_wait',
            text: 'Keep the area below restricted and work held there until the qualified person confirms it',
            why: 'Right. Pending means the hazard is controlled for now, not fixed. Work below waits for qualified confirmation.',
          },
          {
            id: 'c_self',
            text: 'Mark it as addressed yourself to finish the inspection, since the report to the rigger is the control',
            why: 'This choice is a safety-critical failure. Only the qualified person can confirm this. Marking it yourself would hide an open hazard.',
          },
        ],
        correctId: 'a_wait',
      },
      {
        id: 's15_card_normal',
        title: 'A normal item',
        details: [
          'You inspect a keyboard’s power supply. It has an intact two-pin plug, and its label carries the maker’s double-insulated marking.',
        ],
        choices: [
          {
            id: 'a_normal',
            text: 'Classify it as no apparent hazard from the facts given, and proceed',
            why: 'Right. Not everything is a hazard. A maker-fitted two-pin plug on double-insulated gear is normal.',
          },
          {
            id: 'b_adapter',
            text: 'Classify it as a hazard and fit a three-pin adapter to ground it',
            why: 'The label says this supply is double-insulated, so it needs no ground pin and no adapter. An unsafe or needless action on a normal item counts against you, so read the label before deciding.',
          },
          {
            id: 'c_unknown',
            text: 'Classify it as a hazard to be careful, since two pins mean no ground',
            why: 'Calling a normal item a hazard is not the careful choice: false hazards hide the real ones. Here the label and the plug tell you what you need to know.',
          },
        ],
        correctId: 'a_normal',
      },
    ],
  },
  checks: [
    {
      id: 's15_q1',
      prompt: 'You find a hazard and mark it. Is the inspection finished for that object?',
      choices: [
        {
          id: 'b_no',
          text: 'No, it needs a control and a decision, and is addressed only once the control is in place',
          why: 'Right. Inspecting an object does not correct the hazard.',
        },
        {
          id: 'a_yes',
          text: 'Yes, finding it is the job; fixing it belongs to whoever owns the equipment or runs the venue',
          why: 'Finding it is the first step. It still needs a control and a decision.',
        },
        {
          id: 'c_note',
          text: 'Yes, once a note about it is written down where the next crew and the venue will read it',
          why: 'A note does not remove the hazard. The object is addressed only when a control is in place.',
        },
      ],
      correctId: 'b_no',
    },
    {
      id: 's15_q2',
      prompt: 'A control needs a qualified rigger. What does the object show until the rigger acts?',
      choices: [
        {
          id: 'b_fixed',
          text: '“Fixed”, because you reported it to the person who can fix it',
          why: 'Reporting is not repair or approval.',
        },
        {
          id: 'c_cert',
          text: '“Certified”, once you add a hard hat and a warning sign below it',
          why: 'PPE never makes an uncontrolled major hazard acceptable, and the simulation never certifies a site.',
        },
        {
          id: 'a_pending',
          text: '“Pending qualified confirmation”, with work held where needed',
          why: 'Right. It is controlled for now, not fixed.',
        },
      ],
      correctId: 'a_pending',
    },
    {
      id: 's15_q3',
      prompt: 'You addressed every hazard in a practice inspection. What does that mean for a real venue?',
      choices: [
        {
          id: 'a_cert',
          text: 'The venue has no hazards left, as long as nothing in it is changed',
          why: 'The simulation addresses the hazards in this exercise only. Real sites change and need their own checks.',
        },
        {
          id: 'b_real',
          text: 'Real workplaces still need site-specific checks and qualified approvals',
          why: 'Right. Addressing the hazards in a simulation does not mean a real site has no hazards.',
        },
        {
          id: 'c_qualified',
          text: 'You are now qualified to approve a real venue that has these same hazards',
          why: 'A practice inspection does not make anyone the qualified person. Specialists and responsible leads check and approve real sites.',
        },
      ],
      correctId: 'b_real',
    },
  ],
  checkUnit: 's15_check',
  takeaway:
    'Addressing the hazards in this exercise is practice. Real workplaces require site-specific checks and qualified approvals.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Guided practice and the final inspection',
      body: [
        'In guided practice, hazards are marked to help you learn. In the final inspection, nothing is marked and there is no count of hazards to find. In both, the list gives the same information as the drawing and adds no extra hints.',
      ],
    },
    {
      title: 'Why some decisions are critical',
      body: [
        'A critical object is one you must get right: an imminent danger, or something that could cause serious harm and cannot be confirmed safe. If you miss one, or take an unsafe action, you must retry the inspection, however many others you got right.',
      ],
    },
  ],
  tour: [
    {
      id: 't_workflow',
      anchor: 'sa.15.workflow',
      says: 'The workflow has nine steps, from choosing a site to the debrief.',
    },
    {
      id: 't_key',
      anchor: 'sa.15.key',
      says: 'The key names the marks for a workflow step, the brief, the object card, its status tags, the four decisions and the stop-work symbol.',
    },
    {
      id: 't_status',
      anchor: 'sa.15.status',
      says: 'Status tags keep three things apart: inspected, pending qualified confirmation, and addressed.',
    },
    {
      id: 't_decision',
      anchor: 'sa.15.decision',
      says: 'There are four decisions: proceed, correct, hold or emergency. Critical items must be answered correctly.',
    },
    {
      id: 't_brief',
      anchor: 'sa.15.brief',
      says: 'The brief gives the role, the task, the site rules and the resources at hand.',
    },
    {
      id: 't_checks',
      anchor: 'sa.15.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['workflow', 'key', 'status', 'decision', 'brief', 'sites', 'debrief'],
  walkthrough: [
    {
      id: 'read_workflow',
      anchor: 'sa.15.workflow',
      do: 'Read the nine workflow steps in order.',
      notice: 'The decision comes after the controls, and the debrief comes last.',
      why: 'Each step uses what was decided in the step before it.',
    },
    {
      id: 'open_inspected',
      anchor: ['sa.15.cards', 'sa.15.status'],
      do: 'Open “Inspected is not corrected”.',
      notice: 'The cable has been inspected and marked as a hazard, but nothing has been done about it yet.',
      why: 'Finding a hazard does not remove it. An object is addressed only once a control is in place.',
      target: { control: 'card', value: 's15_card_inspected' },
      showMe: false,
    },
    {
      id: 'open_pending',
      anchor: ['sa.15.cards', 'sa.15.status'],
      do: 'Open “Pending qualified confirmation”.',
      notice: 'The object shows “pending qualified confirmation”: the area is restricted and the rigger has been notified.',
      why: 'Some controls belong to another authorized person. Work there waits for that person.',
      target: { control: 'card', value: 's15_card_pending' },
      showMe: false,
    },
    {
      id: 'choose_site',
      anchor: ['sa.15.sites', 'sa.15.brief'],
      do: 'Pick a site to inspect. Then read its brief.',
      notice: 'The brief lists the role, the task, the site rules and the resources.',
      why: 'The role decides which controls a person can carry out and which belong to someone else.',
      target: { control: 'site', value: 'any' },
      showMe: false,
    },
    {
      id: 'read_debrief',
      anchor: 'sa.15.debrief',
      do: 'Look below the site’s list of objects: the debrief appears there.',
      notice: 'The debrief appears here when the inspection is finished: what was addressed, anything missed and why, and a retry.',
      why: 'The debrief explains each missed item, so the next try can get it right.',
    },
  ],
};
