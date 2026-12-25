/**
 * Pro Audio Safety Lab — Lesson 1, "Safety culture, responsibility and risk"
 * (spec §5 Lesson 1; shared risk and response model §4). Pure data, zero React.
 *
 * Cards: control selection in a fictional crowded rehearsal room — a cable in
 * the aisle (reroute; if not possible, a suitable protector on an approved path
 * with the accessible route kept; footwear alone rejected), a heavy case by the
 * exit (clear required egress; a warning sign never replaces it), and an
 * unchecked overhead fixture (hold work below, exclusion, qualified person;
 * never "tighten the bolt"). Two risk-reading cards ask who could be harmed and
 * how badly, and one card separates training from authorization. Words follow
 * §4: severity minor / serious / potentially fatal or life-altering;
 * likelihood unlikely / plausible / likely / unknown; urgency routine
 * correction / hold work / immediate emergency. No score is multiplied.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_01: SafetyLessonDef = {
  id: 's01_culture_risk',
  num: 1,
  title: 'Safety culture, responsibility and risk',
  purpose:
    'No show, recording, deadline or client request is more important than someone’s safety. This lesson is about seeing hazards before anyone is hurt and deciding what can go ahead.',
  points: [
    'A hazard is anything that could cause harm. Risk is how likely that harm is and how bad it would be, given who could be harmed (who is exposed) and the controls already in place. An incident is an event that caused harm or could have. A near miss is an incident where, this time, no one was hurt and nothing was damaged.',
    'Describe risk in words: severity (minor, serious, or potentially fatal or life-altering), likelihood (unlikely, plausible, likely or unknown) and urgency (routine correction, hold work, or immediate emergency). A low chance of a potentially fatal outcome never justifies carrying on with an uncontrolled hazard.',
    'Prefer the strongest control first: remove the hazard (elimination), swap in something that really is less hazardous (substitution), guard or separate it (engineering), change how and when people work (administrative), and only then add personal protective equipment (PPE). Often the best answer uses several of these controls together. PPE is the last line of defense, never a reason to keep a dangerous setup.',
    'The shared response is how every lesson in this lab handles a hazard. It has seven steps, in this order: Recognize; Stop or hold if needed; Protect people without putting yourself in danger; Notify the responsible person or emergency services; Correct through authorized controls; Verify with the responsible qualified person; Resume only with authorization when required.',
    'Safety is shared by the worker, crew lead, venue, employer, organizer and qualified specialists, and who does what varies by job and by place. Everyone can stop their own unsafe work, report a concern and follow the site’s emergency plan.',
    'Training is not authorization. Knowing about a task does not make you the person approved to do it. Also, do not treat a condition that nobody has checked as a routine, known risk.',
  ],
  figure: {
    caption:
      'A top-down drawing of a fictional crowded rehearsal room. A cable crosses the main aisle, a heavy road case sits beside the exit door, and a lighting fixture hangs above the stage with no sign that its attachment was checked. People are shown as round marks labeled CREW, PERFORMER and PUBLIC, all well clear of each hazard.',
    key: [
      'Main aisle (walking route)',
      'Cable crossing the aisle',
      'Exit door and its required clear path',
      'Heavy road case',
      'Overhead fixture, attachment not checked',
      'Area below the overhead fixture',
      'Crew, performer and public marks',
      'Hazard marker (numbered, with a text label)',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's01_task',
    intro:
      'This is a fictional rehearsal room. In one hour, people will arrive and it will be crowded. For each hazard, think about who could be harmed, how badly, and which controls fit. When several controls work together, the best answer combines them; when safety cannot be established, the answer is to hold and get qualified help.',
    cards: [
      {
        id: 's01_card_cable_aisle',
        title: 'Cable across the main aisle',
        details: [
          'A loose audio cable runs straight across the main aisle between the stage and the seats.',
          'Crew, performers and members of the public will all walk this aisle, some carrying gear or looking at their phones.',
          'The cable could also take a longer route along the wall, where no one walks.',
        ],
        choices: [
          {
            id: 'b_boots',
            text: 'Leave it; the crew wear protective boots and know where it is, and the audience will see it once the house lights are up before the show, so nobody needs to move it',
            why: 'Boots do not keep anyone from tripping, and the public and performers have none. PPE alone never controls a hazard that everyone walks through.',
          },
          {
            id: 'c_sign',
            text: 'Put a “Watch your step” sign beside it at each end, since people who are warned will step over it safely, even in the dark during the show, and the cable can stay where it is',
            why: 'A warning sign is a weak control because it only works if people notice it, and in a crowd many will not. Removing the cable from the aisle is much stronger.',
          },
          {
            id: 'a_reroute',
            text: 'Reroute the cable along the wall, out of the aisle. If that is not possible, use a suitable protector on an approved path that keeps the walking route and accessible route open',
            why: 'Right. Rerouting removes the hazard from where people walk (elimination). A protector is a fallback only where it is permitted and the route stays usable for everyone.',
          },
        ],
        correctId: 'a_reroute',
      },
      {
        id: 's01_card_cable_who',
        title: 'Who could the aisle cable harm, and how badly?',
        details: [
          'This is the same loose cable across the main aisle. People will walk the aisle all evening, some in low light.',
          'Choose the description that fits best.',
        ],
        choices: [
          {
            id: 'a_crew_minor',
            text: 'Crew only; minor; unlikely, since they know the room',
            why: 'Everyone who uses the aisle is exposed, not just crew, and a trip can cause serious injury. A cable in a busy walking route makes a trip likely, not unlikely.',
          },
          {
            id: 'b_everyone_serious',
            text: 'Crew, performers and public; serious; likely',
            why: 'Right. A fall can seriously injure anyone who walks the aisle, and with steady foot traffic a trip is likely. It calls for correction before people arrive.',
          },
          {
            id: 'c_nobody',
            text: 'No one; minor; unlikely, because people can see it',
            why: 'People look ahead, carry things and walk in low light. A trip hazard is still a hazard when people can see it.',
          },
        ],
        correctId: 'b_everyone_serious',
      },
      {
        id: 's01_card_case_exit',
        title: 'Heavy case beside the exit',
        details: [
          'A heavy road case has been left so that it narrows the path to the exit door.',
          'The room will be crowded. The exit must stay usable by everyone, including people using wheelchairs.',
          'The case can be rolled away by two crew members on its own casters to a storage corner.',
        ],
        choices: [
          {
            id: 'a_sign',
            text: 'Post a “Watch out for the case” sign so people know to squeeze past it',
            why: 'Never choose a warning instead of clearing a required exit. In an emergency a crowd cannot squeeze past an obstruction.',
            dangerous: true,
          },
          {
            id: 'c_later',
            text: 'Leave it until load-out, when it will be moved anyway, and keep an eye on it until then',
            why: 'Exits must stay clear the whole time people are in the room, not only at the end of the night.',
          },
          {
            id: 'b_clear',
            text: 'Have the case moved to storage, clear of the exit path, and tell the crew lead',
            why: 'Right. Removing the obstruction keeps the exit fully usable, and telling the crew lead keeps it clear for the whole event, not just right now.',
          },
        ],
        correctId: 'b_clear',
        critical: true,
      },
      {
        id: 's01_card_overhead',
        title: 'Overhead fixture, attachment unknown',
        details: [
          'A heavy fixture hangs above the stage. No one present knows who attached it or whether it was checked.',
          'The band will set up and rehearse directly underneath it.',
          'Seen from the floor, a bolt on the clamp looks loose.',
        ],
        choices: [
          {
            id: 'b_hold',
            text: 'Hold work under it, keep the area below clear, and refer it to the venue’s qualified rigger or lead',
            why: 'Right. When no one can confirm that an overhead load is secure, hold the work, keep people out from under it and get qualified help. The rehearsal waits until it is checked.',
          },
          {
            id: 'a_tighten',
            text: 'Climb up and tighten the bolt yourself, since the loose bolt is the only problem anyone can see',
            why: 'Never. Overhead attachments are work for a qualified person, and climbing up to one exposes you to a fall and the people below to anything you drop.',
            dangerous: true,
          },
          {
            id: 'c_carry_on',
            text: 'Carry on: it has not fallen yet, and it was up there for the last show too',
            why: 'Not having fallen yet is not evidence that it is secure. A heavy fixture falling on someone is potentially fatal, so an unknown attachment means hold.',
          },
          {
            id: 'd_hard_hats',
            text: 'Hand out hard hats and keep rehearsing under it until the rigger has time to look',
            why: 'PPE does not make an uncontrolled overhead hazard acceptable. The people below have to be kept out until the attachment is verified.',
          },
        ],
        correctId: 'b_hold',
        critical: true,
      },
      {
        id: 's01_card_overhead_risk',
        title: 'How should the overhead fixture be rated?',
        details: [
          'This is the same heavy fixture above the stage. No one knows whether it is attached safely, and no one can say how likely it is to fall.',
          'Choose the description that fits best.',
        ],
        choices: [
          {
            id: 'c_fatal_unknown_hold',
            text: 'Potentially fatal; likelihood unknown; hold work for a qualified check',
            why: 'Right. When you cannot rule out a hazard that could seriously harm someone, hold the work and get qualified help, whatever the odds seem to be.',
          },
          {
            id: 'a_minor_routine',
            text: 'Minor severity; likelihood low; routine correction after the rehearsal',
            why: 'A heavy object falling on someone is not minor. Severity is judged by the worst credible outcome.',
          },
          {
            id: 'b_unlikely_go',
            text: 'Serious if it fell, but it probably will not fall, so work can continue',
            why: 'Low or unknown likelihood never justifies carrying on under a potentially fatal hazard that is not controlled.',
          },
        ],
        correctId: 'c_fatal_unknown_hold',
        critical: true,
      },
      {
        id: 's01_card_authorized',
        title: 'A crew member offers to fix it',
        details: [
          'A friendly crew member says they watched a training video on clamps and can secure the fixture in two minutes.',
          'They are not the venue’s rigger and have no approval from the venue.',
        ],
        choices: [
          {
            id: 'a_let_them',
            text: 'Let them: they have been trained, and two minutes of work ends the hold for everyone',
            why: 'Training is not authorization. Overhead work needs the person the venue has approved for it. A fixture secured by someone who is not approved can fall on the people below.',
            dangerous: true,
          },
          {
            id: 'b_thank_refer',
            text: 'Thank them, keep the hold in place, and wait for the venue’s authorized person',
            why: 'Right. Respectfully keep the hold and leave the job to the venue’s authorized person. Knowing about a task is not the same as being approved to do it.',
          },
          {
            id: 'c_watch_them',
            text: 'Let them do it while you hold the ladder and watch that it is done properly',
            why: 'Helping with unauthorized overhead work puts both of you, and anyone below, at risk.',
            dangerous: true,
          },
        ],
        correctId: 'b_thank_refer',
      },
    ],
  },
  checks: [
    {
      id: 's01_q1',
      prompt: 'A cable case rolls off a ramp and stops a step away from a crew member. No one is hurt. What is this?',
      choices: [
        {
          id: 'a_nothing',
          text: 'Nothing happened, so there is nothing to report or write down',
          why: 'It could have caused harm. Unreported near misses are the warnings that never get acted on.',
        },
        {
          id: 'c_injury',
          text: 'An injury incident, because a person was close enough to have been hit',
          why: 'No one was injured. It is still an incident worth reporting, but it is a near miss.',
        },
        {
          id: 'b_near_miss',
          text: 'A near miss, because it could have caused harm but did not this time',
          why: 'Right. A near miss is reported so the cause can be corrected before someone is hurt.',
        },
      ],
      correctId: 'b_near_miss',
    },
    {
      id: 's01_q2',
      prompt: 'A cable crosses a walkway. Which control is the strongest choice when it is possible?',
      choices: [
        {
          id: 'a_ppe',
          text: 'Protective footwear for the crew',
          why: 'PPE is the last line of defense and protects no one else who walks the route.',
        },
        {
          id: 'b_sign',
          text: 'A warning sign at each end',
          why: 'A sign is an administrative control and relies on people noticing it.',
        },
        {
          id: 'c_reroute',
          text: 'Reroute the cable out of the walkway',
          why: 'Right. Removing the hazard from where people walk (elimination) works better than warning about it or guarding against it.',
        },
      ],
      correctId: 'c_reroute',
    },
    {
      id: 's01_q3',
      prompt: 'Which hazard could kill someone, even though that rarely happens?',
      choices: [
        {
          id: 'a_overhead',
          text: 'A heavy fixture overhead whose attachment no one has checked',
          why: 'Right. A heavy object falling from above is rare, but it is potentially fatal, so an unknown attachment means hold and qualified help.',
        },
        {
          id: 'b_sticker',
          text: 'A peeling label on a microphone case',
          why: 'That is a minor housekeeping issue, not a potentially fatal hazard.',
        },
        {
          id: 'c_cold_coffee',
          text: 'A cup of cold coffee left on a desk away from any equipment',
          why: 'It is worth tidying up, but it is very unlikely to seriously hurt anyone.',
        },
      ],
      correctId: 'a_overhead',
    },
    {
      id: 's01_q4',
      prompt: 'You are asked to do a task, and you are not sure you are trained or authorized for it. What do you do?',
      choices: [
        {
          id: 'b_stop_ask',
          text: 'Do not start, say so plainly, and ask the responsible person for someone qualified',
          why: 'Right. Stopping your own work and asking is always allowed, and it is a professional answer, not a failure.',
        },
        {
          id: 'a_try',
          text: 'Try it carefully, go slowly, and ask for help if something starts to go wrong',
          why: 'If you are not sure you are trained and authorized for a task, just starting it is a risk, however carefully you go.',
        },
        {
          id: 'c_video',
          text: 'Watch a training video on your phone first, then do it exactly the way the video shows',
          why: 'A video may add knowledge, but it does not make you the person authorized to do the task.',
        },
      ],
      correctId: 'b_stop_ask',
    },
  ],
  checkUnit: 's01_check',
  takeaway: 'If you cannot confirm that a task is within your competence and its hazards are controlled, do not proceed.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Residual risk',
      body: [
        'Residual risk is the risk left after controls are in place. Almost every task has some.',
        'Risk does not have to reach zero. The risk that remains has to be understood, be as low as the available controls can make it, and be accepted by the person responsible.',
      ],
    },
    {
      title: 'Who is responsible for what',
      body: [
        'Workers, crew leads, venues, employers, organizers and specialists each carry part of the responsibility. Exactly who must do what, and who may stop work for everyone, depends on the job, the contract and local law.',
        'This lab never assumes every worker has the same legal power to stop a whole site. It does teach that you should always stop your own unsafe work, report a concern and follow the emergency plan.',
      ],
    },
    {
      title: 'Not a substitute for site training',
      body: [
        'This lab teaches awareness and judgment. It does not replace a site orientation (the safety briefing a venue or employer gives before you start work), a risk assessment, the maker’s instructions, local law, workplace training or a specialist’s qualification.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'sa.01.drawing',
      says: 'A fictional rehearsal room seen from above, with hazards in the aisle, by the exit and overhead.',
    },
    {
      id: 't_key',
      anchor: 'sa.01.key',
      says: 'The key names the aisle, the exit path, the road case, the overhead fixture and the hazard markers.',
    },
    {
      id: 't_cards',
      anchor: ['sa.01.cards', 'sa.01.choices'],
      says: 'Each card is one decision about a hazard in the room. Pick the response that fits it. The reason appears after you choose.',
    },
    {
      id: 't_alert',
      anchor: 'sa.01.alert',
      says: 'On a card marked STOP-WORK DECISION, a wrong answer would put people at risk, so a wrong pick shows in a red STOP WORK box.',
    },
    {
      id: 't_checks',
      anchor: 'sa.01.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['drawing', 'key', 'cards', 'choices', 'alert', 'response'],
  walkthrough: [
    {
      id: 'read_response',
      anchor: 'sa.01.response',
      do: 'Read the response steps, from Recognize to Resume.',
      notice: 'Stop or hold comes before Correct, and Resume waits for authorization.',
      why: 'Every lesson in this lab uses the same seven steps.',
    },
    {
      id: 'decide_cable_aisle',
      anchor: ['sa.01.card_cable_aisle', 'sa.01.choices'],
      do: 'On the card “Cable across the main aisle”, pick the response that fits.',
      notice: 'Rerouting comes first. A cable protector is the fallback, and footwear alone is rejected.',
      why: 'The strongest control removes the hazard from where people walk.',
      target: { control: 's01_card_cable_aisle', value: 'a_reroute' },
      showMe: false,
    },
    {
      id: 'decide_case_exit',
      anchor: ['sa.01.card_case_exit', 'sa.01.alert'],
      do: 'On the card “Heavy case beside the exit”, pick the response that fits.',
      notice: 'The case is rolled to storage, clear of the exit path, and the crew lead is told so the path stays clear.',
      why: 'A required exit must always be kept clear. A sign or a warning never takes the place of a clear exit.',
      target: { control: 's01_card_case_exit', value: 'b_clear' },
      showMe: false,
    },
    {
      id: 'decide_overhead',
      anchor: ['sa.01.card_overhead'],
      do: 'On the card “Overhead fixture, attachment unknown”, pick the response that fits.',
      notice: 'Work under the fixture is held, everyone stays out of the area under it, and the venue’s qualified rigger or lead is asked to check it.',
      why: 'An overhead attachment that nobody can confirm is never fixed by guessing. A hard hat does not make standing under it acceptable.',
      target: { control: 's01_card_overhead', value: 'b_hold' },
      showMe: false,
    },
  ],
};
