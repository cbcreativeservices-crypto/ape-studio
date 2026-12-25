/**
 * Pro Audio Safety Lab — Lesson 9: ladders, heights and rigging awareness
 * (spec §7). Pure data, no React.
 *
 * "Can work proceed?" — six scenes plus one task-selection card. Awareness only:
 * no hoist operation, anchor selection, slinging, attachment numbers, harness
 * fitting or rescue technique, and no rigging assembly drawing (the scenes show
 * hazard cues and missing paperwork). The one scene that may proceed does so
 * only within the stated simulation role and the site's existing authorization;
 * it is never a certification of the installation. No person is drawn touching
 * a hazard; hands are parked (DECISIONS S10). No sound (S7).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_09: SafetyLessonDef = {
  id: 's09_heights_rigging',
  num: 9,
  title: 'Ladders, heights and rigging awareness',
  purpose:
    'A fall, or an object falling on someone, can kill or cause an injury that lasts for life. This lesson is about knowing when work at height or overhead work cannot go ahead, and who to call when it cannot.',
  points: [
    'Inspect a ladder before you use it. A damaged or unsuitable ladder is removed from service and reported, never “used carefully just this once”.',
    'Keep three points of contact when climbing (two hands and one foot, or two feet and one hand, on the ladder at all times), never climb with your hands full, and never overreach. Chairs, cases and stacked gear are not access equipment (the ladders, platforms and lifts made for reaching high places).',
    'If a task needs both hands or real force at height, a ladder is the wrong choice. The right access equipment is chosen and authorized for the task.',
    'Never stand or work beneath a suspended load whose attachment or approval you cannot confirm. Hold (stop) all work below, keep people out of the area, and notify the responsible rigger (the person in charge of hanging gear overhead) or the supervisor.',
    'Rigging and suspended loudspeakers are for qualified, authorized people with a verified plan. Rules about heights, fall protection and access equipment vary by place and job, so follow the site’s rules.',
  ],
  figure: {
    caption:
      'Six scenes drawn side by side: a documented access platform, a ladder with a cracked rail, a chair standing on a road case, a light fixture with no visible secondary support, a hanging loudspeaker array with no approval paperwork, and a floor marker showing where a technician stands below overhead work. Hazard cues are labeled after a correct answer.',
    key: [
      'Scene card',
      'Hazard cue (labeled after a correct answer)',
      'Paperwork tag (present or missing)',
      'Exclusion zone (keep-out area)',
      'Stop-work symbol',
      'Proceed within your role',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's09_task',
    intro:
      'Six scenes and one task choice. In each scene, decide: can work proceed, or must it stop and be passed to a qualified person? In the task choice, pick the right access equipment. Proceeding never means the installation is certified; it means work goes on within your role and the site’s existing approval.',
    cards: [
      {
        id: 's09_card_approved',
        title: 'Approved access equipment',
        details: [
          'Your role in this scene: you are a crew member asked to change a mic clip on a lighting pipe (a metal bar that holds lights) at a low height.',
          'The access platform has a current inspection tag, the task plan is written and signed off by the crew lead, and the area below is coned off.',
          'You have been trained and authorized by this site to use this platform.',
        ],
        choices: [
          {
            id: 'b_refuse',
            text: 'Refuse all work at height, even with everything in place and approved, because any height is a risk',
            why: 'When the right equipment, a plan and authorization are all confirmed, the task can go ahead. Stopping is for hazards or unknowns, not for every height.',
          },
          {
            id: 'c_skip_cones',
            text: 'Move the cones aside so people can walk under you more easily while you work up there',
            why: 'The exclusion area below protects people from dropped tools and parts. It stays in place for the whole task.',
          },
          {
            id: 'a_proceed',
            text: 'Proceed with the task as planned, within your role and the site’s approval, and stop if anything changes',
            why: 'Right. The equipment, plan and authorization are all in place. That lets this task go ahead in the simulation; it does not certify the installation.',
          },
        ],
        correctId: 'a_proceed',
      },
      {
        id: 's09_card_damaged_ladder',
        title: 'The ladder with a cracked rail',
        critical: true,
        details: [
          'You are handed a stepladder to reach a wall speaker.',
          'One side rail is cracked and a foot pad is missing.',
          'The installer says it has been fine all week.',
        ],
        choices: [
          {
            id: 'a_careful',
            text: 'Use it carefully, keeping your weight on the good side rail and climbing no higher than you must',
            why: 'This choice is a safety-critical failure. A cracked rail can give way without warning. “Fine all week” is not an inspection.',
            dangerous: true,
          },
          {
            id: 'b_remove',
            text: 'Do not use it. Tag it out of service, report it, and wait for suitable, authorized access equipment',
            why: 'Right. A damaged ladder is taken out of service so nobody else uses it, and the task waits for the right equipment.',
          },
          {
            id: 'c_hold',
            text: 'Ask a coworker to hold the bottom while you climb, so the missing foot pad does not matter',
            why: 'This choice is a safety-critical failure. Someone holding the base does not fix a cracked rail, and a missing foot pad still lets the ladder slip.',
            dangerous: true,
          },
        ],
        correctId: 'b_remove',
      },
      {
        id: 's09_card_chair',
        title: 'A chair on a road case',
        critical: true,
        details: [
          'A coworker has stood a folding chair on top of a road case to reach a cable hook.',
          'They ask you to pass them the cable.',
        ],
        choices: [
          {
            id: 'a_pass',
            text: 'Pass the cable up quickly so they can finish the job and get down sooner',
            why: 'This choice is a safety-critical failure. Helping keeps them on unstable footing at height. Chairs and cases are not access equipment.',
            dangerous: true,
          },
          {
            id: 'b_stop',
            text: 'Ask them to stop and come down, then get suitable access equipment',
            why: 'Right. Getting your coworker down comes first. The task can wait for proper equipment.',
          },
          {
            id: 'c_steady',
            text: 'Steady the chair with your foot and a hand while they finish',
            why: 'This choice is a safety-critical failure. A foot on the chair does not make an improvised stack stable, and it puts you in the fall zone.',
            dangerous: true,
          },
        ],
        correctId: 'b_stop',
      },
      {
        id: 's09_card_fixture',
        title: 'An overhead fixture with no secondary support',
        critical: true,
        details: [
          'During setup you notice a light fixture over the stage with no visible secondary support (a safety cable or other backup attachment).',
          'You do not know who hung it or whether it was checked.',
          'Performers will rehearse below it in ten minutes.',
        ],
        choices: [
          {
            id: 'c_hold',
            text: 'Hold work below it, keep people out of the area, and notify the responsible rigger or supervisor for a qualified inspection',
            why: 'Right. Recognize the hazard, hold the work below, keep people out and notify the rigger or supervisor. The work starts again only when a qualified person confirms the fixture is safe.',
          },
          {
            id: 'a_tighten',
            text: 'Climb up and tighten the clamp yourself, so the rehearsal can start on time and nobody has to wait for the rigger',
            why: 'This choice is a safety-critical failure. Overhead attachments are for qualified, authorized people. Climbing up puts you at height and under the load.',
            dangerous: true,
          },
          {
            id: 'b_rehearse',
            text: 'Let the rehearsal start, since the fixture has not fallen, and report it to someone afterward when there is more time',
            why: 'This choice is a safety-critical failure. “It has not fallen yet” is not a check. A rare but serious hazard still needs control.',
          },
        ],
        correctId: 'c_hold',
      },
      {
        id: 's09_card_array',
        title: 'A loudspeaker array with no approval paperwork',
        critical: true,
        details: [
          'A line array (a tall column of speakers hung together) is already hanging over the front of the stage.',
          'There is no documented approval or inspection record on site for it.',
          'The production manager says the rigger “probably checked it”.',
        ],
        choices: [
          {
            id: 'b_refer',
            text: 'Keep people out from under it, hold work there, and refer it to the qualified rigger and production lead for verified approval',
            why: 'Right. “Probably checked” is not verified approval. The area stays clear until a qualified person confirms it.',
          },
          {
            id: 'a_hardhat',
            text: 'Wear a hard hat and keep working below it until the paperwork turns up, since a hard hat protects you from anything that falls',
            why: 'This choice is a safety-critical failure. Protective gear is the last layer of protection. It does not make an unconfirmed suspended load acceptable to work under.',
            dangerous: true,
          },
          {
            id: 'c_look',
            text: 'Look at it from below; if the hardware looks tight and straight, carry on working under it, since the rigger has already hung it',
            why: 'This choice is a safety-critical failure. A glance from the floor cannot confirm ratings, attachment or approval.',
          },
        ],
        correctId: 'b_refer',
      },
      {
        id: 's09_card_below',
        title: 'Working below active overhead work',
        critical: true,
        details: [
          'A qualified crew is working on a truss (a metal frame that holds lights and speakers) above the stage.',
          'A technician below is setting mic stands directly under them. The cones were set up earlier and do not cover this spot.',
        ],
        choices: [
          {
            id: 'a_quick',
            text: 'Let the technician finish quickly; they will only be a minute, and the crew above can see them',
            why: 'This choice is a safety-critical failure. A dropped tool or part can cause serious harm in a moment. Even one minute under active overhead work puts the technician in danger.',
          },
          {
            id: 'c_shout',
            text: 'Shout up to the crew to be careful not to drop anything while the technician is below',
            why: 'Care above does not remove the hazard below: a dropped tool or part can still hit the technician. The person below has to move clear.',
          },
          {
            id: 'b_warn',
            text: 'Warn the technician to move clear, restore the keep-out area, and tell the crew lead',
            why: 'Right. Protect people first, then fix the plan so overhead and floor work do not overlap.',
          },
        ],
        correctId: 'b_warn',
      },
      {
        id: 's09_card_task',
        title: 'Choosing access for the task',
        details: [
          'You need to mount a heavy speaker bracket high on a wall. The job needs both hands and some force.',
          'A stepladder and an authorized work platform are both on site.',
        ],
        choices: [
          {
            id: 'a_ladder',
            text: 'Use the stepladder and lean out to reach the spot, since it is quicker to set up',
            why: 'Overreaching on a ladder, with both hands busy and force applied, is a common way to fall.',
            dangerous: true,
          },
          {
            id: 'c_top_step',
            text: 'Stand on the top step of the ladder to get closer and keep both hands free',
            why: 'The top of a stepladder is not a standing surface. Standing there takes away your support and balance.',
            dangerous: true,
          },
          {
            id: 'b_platform',
            text: 'Use the authorized work platform, with people trained and approved to use it',
            why: 'Right. A two-handed, forceful task at height needs access equipment chosen for it, used by authorized people.',
          },
        ],
        correctId: 'b_platform',
      },
    ],
  },
  checks: [
    {
      id: 's09_q1',
      prompt: 'A loudspeaker hangs overhead and nobody can confirm how it is attached. Where should people stand?',
      choices: [
        {
          id: 'b_clear',
          text: 'Out from under it, until a qualified person confirms the attachment',
          why: 'Right. Never stand beneath a suspended load you cannot confirm.',
        },
        {
          id: 'a_hardhat',
          text: 'Below it, as long as they wear hard hats and keep looking up',
          why: 'Protective gear is the last layer of protection. It never makes it acceptable to work under a load that nobody can confirm.',
        },
        {
          id: 'c_quick',
          text: 'Below it only for quick tasks that take less than a minute',
          why: 'Even a short time under the load is dangerous. If it falls, it can kill someone.',
        },
      ],
      correctId: 'b_clear',
    },
    {
      id: 's09_q2',
      prompt: 'Which ladder must be removed from service?',
      choices: [
        {
          id: 'a_dusty',
          text: 'One that is dusty but has no damage',
          why: 'Dust alone is not damage. Clean it and inspect it as usual.',
        },
        {
          id: 'b_cracked',
          text: 'One with a cracked rail or a missing foot',
          why: 'Right. With damage like this, tag the ladder out, report it and use suitable equipment.',
        },
        {
          id: 'c_old',
          text: 'Any ladder more than a year old',
          why: 'Age alone does not decide it. Inspection does.',
        },
      ],
      correctId: 'b_cracked',
    },
    {
      id: 's09_q3',
      prompt: 'You notice an overhead attachment you are unsure about. What is your part?',
      choices: [
        {
          id: 'a_fix',
          text: 'Go up and check the bolts yourself, so you know for sure before you report it',
          why: 'Overhead attachments are for qualified, authorized people. Your part is to recognize and report.',
        },
        {
          id: 'b_refer',
          text: 'Hold work below, keep people clear, and refer it to the qualified rigger',
          why: 'Right. Recognize the hazard, hold the work below, keep people out and notify the rigger. A qualified person checks the attachment.',
        },
        {
          id: 'c_ignore',
          text: 'Leave it; someone else is probably responsible and has checked it',
          why: 'Everyone can report a concern. Saying nothing leaves the hazard in place.',
        },
      ],
      correctId: 'b_refer',
    },
  ],
  checkUnit: 's09_check',
  takeaway: 'Rigging and work at height require the right equipment, training, authorization and a verified plan.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Why this lesson gives no height number',
      body: [
        'The height at which fall protection or special access equipment is required depends on local rules, the type of work and the job conditions. There is no one number for every place.',
        'Follow the site’s rules and the people authorized to apply them.',
      ],
    },
    {
      title: 'Awareness, not rigging training',
      body: [
        'This lesson teaches you to recognize rigging and height hazards and to call the right person. It does not teach rigging, hoist operation, attachment choices or rescue. Those need separate qualified training and authorization.',
      ],
    },
  ],
  tour: [
    {
      id: 't_scenes',
      anchor: 'sa.09.scenes',
      says: 'Six scenes and one task choice. In each scene, decide whether the work can go ahead or must stop. In the task choice, pick the right equipment.',
    },
    {
      id: 't_key',
      anchor: 'sa.09.key',
      says: 'The key names the scene card, the hazard cue, the paperwork tag, the exclusion zone and the stop-work symbol.',
    },
    {
      id: 't_paperwork',
      anchor: 'sa.09.paperwork',
      says: 'The paperwork tag shows whether an inspection and an approval are on record. Missing paperwork means the work is held.',
    },
    {
      id: 't_exclusion',
      anchor: 'sa.09.exclusion',
      says: 'The exclusion zone is the keep-out area under overhead work, or under a load that has not been confirmed.',
    },
    {
      id: 't_stop_work',
      anchor: 'sa.09.stop_work',
      says: 'The stop-work symbol marks a scene where a wrong answer is a safety failure. In those scenes, a wrong answer is shown in a STOP WORK box.',
    },
    {
      id: 't_checks',
      anchor: 'sa.09.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['scenes', 'key', 'paperwork', 'exclusion', 'stop_work'],
  walkthrough: [
    {
      id: 'open_approved',
      anchor: ['sa.09.scenes', 'sa.09.paperwork'],
      do: 'Open “Approved access equipment”.',
      notice: 'The platform has a current inspection tag, the crew lead has signed the written task plan, and the site has authorized you to use the platform.',
      why: 'Work goes ahead only when the equipment, the plan and the authorization are all confirmed.',
      target: { control: 'card', value: 's09_card_approved' },
      showMe: false,
    },
    {
      id: 'open_ladder',
      anchor: ['sa.09.scenes', 'sa.09.stop_work'],
      do: 'Open “The ladder with a cracked rail”.',
      notice: 'One side rail is cracked and a foot pad is missing. The card carries the stop-work symbol.',
      why: 'A damaged ladder is taken out of service. No amount of care makes it usable.',
      target: { control: 'card', value: 's09_card_damaged_ladder' },
      showMe: false,
    },
    {
      id: 'open_array',
      anchor: ['sa.09.scenes', 'sa.09.exclusion'],
      do: 'Open “A loudspeaker array with no approval paperwork”.',
      notice: 'There is no approval or inspection record on site for the hanging array.',
      why: 'People stay out from under a hanging load that nobody has confirmed, until a qualified person verifies it.',
      target: { control: 'card', value: 's09_card_array' },
      showMe: false,
    },
    {
      id: 'open_task',
      anchor: 'sa.09.cards',
      do: 'Open “Choosing access for the task”.',
      notice: 'The job needs both hands and some force, high on a wall.',
      why: 'Choose the access equipment that suits the task, not whichever ladder is closest.',
      target: { control: 'card', value: 's09_card_task' },
      showMe: false,
    },
  ],
};
