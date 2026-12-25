/**
 * Pro Audio Safety Lab — Lesson 4, "Personal protective equipment and
 * practical tool safety" (spec §5 Lesson 4). Pure data, zero React.
 *
 * Cards: "Prepare for work" — the spec's six scenario cards (loud drum
 * session; loading a truck; unpacking cases with sharp edges; approved overhead
 * work zone with the learner as ground crew; computer editing; dusty
 * installation area needing qualified assessment), each showing task controls
 * first and PPE next, with feedback on insufficient, unsuitable or damaged gear,
 * gloves near machinery, and a hard hat in place of respecting an exclusion
 * zone. Then the tool check: flush-cutting a cable tie (suitable tool, eye
 * protection, cut away from people) and a defective tool removed from use.
 * No glove ever protects against live electricity; no respiratory selection
 * outside a program; bench soldering and internal service belong to Workbench.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_04: SafetyLessonDef = {
  id: 's04_ppe_tools',
  num: 4,
  title: 'Protective equipment and tool safety',
  purpose:
    'Protective equipment only helps when it matches the real hazard, fits, and is in good condition. It is the last layer, added after the hazard itself has been controlled as far as possible.',
  points: [
    'Control the task first, then choose PPE (personal protective equipment). Protective equipment is the last line of defense and never makes an uncontrolled major hazard acceptable.',
    'Hearing protection must fit, be in good condition, and block enough sound without cutting you off from what you need to hear.',
    'Match equipment to the task: protective footwear and suitable handling gloves for moving gear; eye protection where particles can fly; head protection where an area requires it; high-visibility clothing around vehicles. Breathing protection is only for a task that calls for it, under a program that includes a medical check, a fit test and training.',
    'Gloves can catch in moving machinery, so they are not worn everywhere. No ordinary glove or general-purpose PPE protects against live electricity, and none permits work on energized equipment.',
    'Use the right tool for the job, inspect it first, secure the work, and never improvise cutting or prying. Cut cable ties with a flush cutter, away from people, with eye protection, and take damaged tools out of use.',
  ],
  figure: {
    caption:
      'Six scenario panels, one for each task card. Answer a card correctly and its panel fills in: the task controls first, then the PPE. Below them, a tool tray shows a flush cutter, a utility knife and a cutter with a cracked handle.',
    key: [
      'Task controls (listed first)',
      'Hearing protection (earplugs or earmuffs)',
      'Protective footwear',
      'Handling gloves',
      'Eye protection',
      'Head protection (hard hat)',
      'High-visibility vest',
      'Exclusion zone boundary',
      'Flush cutter',
      'DEFECTIVE tag (cracked handle)',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's04_task',
    intro:
      'Prepare for six fictional tasks, then a quick tool check. For each, look at the task controls first, then choose protection that matches the hazard. One choice on each card fits. In the others, protection is missing, wrong or damaged, or PPE is used instead of a control.',
    cards: [
      {
        id: 's04_card_drums',
        title: 'Recording session with loud drums',
        details: [
          'You will spend three hours in the live room setting mics around a loud drum kit.',
          'The drummer will play while you adjust positions. You need to hear the drummer’s requests.',
        ],
        choices: [
          {
            id: 'b_plan_plugs',
            text: 'Ask the drummer to stop while you move mics, limit time in the room, and wear well-fitted earplugs that let speech through when you are in the room',
            why: 'Right. Task controls first (stop the playing during adjustments, less time near the kit), then fitted hearing protection suited to hearing speech.',
          },
          {
            id: 'a_none',
            text: 'Nothing; you are used to loud drums, and three hours is a normal session, so your ears have already toughened up to that level over the years',
            why: 'Getting used to loud sound is not protection. Damage builds up without pain.',
          },
          {
            id: 'c_old_plugs',
            text: 'The squashed foam earplugs from the bottom of your bag, since any earplug blocks sound as well as a new one, however old or dirty it has become',
            why: 'Worn or dirty protection may not seal or may irritate the ear. Protection has to fit and be in good condition.',
          },
        ],
        correctId: 'b_plan_plugs',
      },
      {
        id: 's04_card_truck',
        title: 'Loading a truck',
        details: [
          'Heavy road cases go up a ramp into a truck at a busy dock. Vehicles move in the yard.',
          'The truck has a powered lift gate run by the driver.',
        ],
        choices: [
          {
            id: 'b_gloves_lift',
            text: 'Wear thick loose gloves and help guide the cases on the powered lift gate as it rises, so the cases stay steady and the load goes faster for the whole crew and the driver',
            why: 'Loose gloves can catch in moving machinery, and the lift gate belongs to its authorized operator.',
            dangerous: true,
          },
          {
            id: 'a_full_kit',
            text: 'Plan the route and the crew first, then wear protective footwear, handling gloves and a high-visibility vest; stay clear of the lift gate unless you are the authorized operator',
            why: 'Right. Planning comes first; then footwear for dropped cases, gloves for handling, high visibility around vehicles. Moving machinery stays with its operator.',
          },
          {
            id: 'c_sneakers',
            text: 'Soft sneakers and no vest: it is only a short load, and the drivers can see the dock clearly, so protective gear only matters on long, busy loads',
            why: 'A case can drop and a vehicle can reverse during a short job just as in a long one. Footwear and visibility fit this task.',
          },
        ],
        correctId: 'a_full_kit',
      },
      {
        id: 's04_card_sharp',
        title: 'Unpacking cases with sharp edges',
        details: [
          'New gear arrives in cases with metal corners and strapping bands under tension.',
        ],
        choices: [
          {
            id: 'a_knife_pry',
            text: 'Pry the bands off with a screwdriver, standing to one side as they spring free, so they cannot hit your face',
            why: 'Improvised prying can slip, and tensioned bands can spring back. Use the right cutting tool.',
          },
          {
            id: 'b_gloves_eyes',
            text: 'Use a proper band cutter, cut away from yourself and others, and wear cut-resistant gloves and eye protection',
            why: 'Right. The right tool and the cutting direction control the hazard; gloves and eye protection cover what remains.',
          },
          {
            id: 'c_bare',
            text: 'Bare hands are fine if you go slowly and keep your fingers away from the metal corners and the cut ends',
            why: 'Going slowly does not stop a sharp edge or a springing band. The task needs the right tool and suitable gloves.',
          },
        ],
        correctId: 'b_gloves_eyes',
      },
      {
        id: 's04_card_overhead_zone',
        title: 'Approved overhead work zone',
        details: [
          'An approved crew is working overhead. The area below is marked as an exclusion zone.',
          'You are ground crew. Your cable run would be quicker straight through the zone. A hard hat is hanging by the door.',
        ],
        choices: [
          {
            id: 'a_hat_enter',
            text: 'Put on the hard hat and cross the zone quickly, watching the crew above as you go through',
            why: 'Never. A hard hat does not give permission to enter an exclusion zone. The zone keeps everyone out while work happens overhead.',
            dangerous: true,
          },
          {
            id: 'c_ask_up',
            text: 'Shout up to the crew that you are coming through, then cross when they answer',
            why: 'Shouting does not make the zone clear. Only the person controlling the zone can open it.',
          },
          {
            id: 'b_stay_out',
            text: 'Stay out of the zone, route around it, and wait for the zone lead if you need to pass',
            why: 'Right. The exclusion zone is the control. Respect it, and ask the person in charge of it when you need access.',
          },
        ],
        correctId: 'b_stay_out',
        critical: true,
      },
      {
        id: 's04_card_editing',
        title: 'Computer editing',
        details: ['A long day editing dialogue on headphones at a desk.'],
        choices: [
          {
            id: 'a_hardhat',
            text: 'Hard hat, boots and gloves, just in case, since PPE is the first step in every job',
            why: 'PPE should match a real hazard. Unneeded gear adds discomfort and nothing else.',
          },
          {
            id: 'c_earplugs_under',
            text: 'Earplugs under the headphones, with the volume turned up enough to compensate for them',
            why: 'Turning up to compensate defeats the point and can raise exposure. Keep levels moderate instead.',
          },
          {
            id: 'b_level_breaks',
            text: 'No special PPE, but keep headphone levels moderate and take regular listening breaks',
            why: 'Right. The hazards here are listening level and posture (Lesson 11). Controls, not gear, address them.',
          },
        ],
        correctId: 'b_level_breaks',
      },
      {
        id: 's04_card_dust',
        title: 'Dusty installation area',
        details: [
          'An installation site has heavy dust from ongoing building work. No one has said what the dust is.',
          'A box of basic paper dust masks sits by the door.',
        ],
        choices: [
          {
            id: 'b_hold_assess',
            text: 'Hold your work and ask the site lead for a qualified assessment of the dust before entering',
            why: 'Right. An unknown airborne hazard needs a qualified assessment first. Controls such as stopping the dust come before masks.',
          },
          {
            id: 'a_mask_go',
            text: 'Put on a paper mask from the box and get started; a mask is what dust calls for',
            why: 'Breathing protection depends on what the dust is. Without an assessment and a program, a paper mask is a guess.',
            dangerous: true,
          },
          {
            id: 'c_open_window',
            text: 'Open a window to clear the air and work fast, so you breathe less of it',
            why: 'Fresh air may help, but it does not identify the hazard. Ask for the assessment first.',
          },
        ],
        correctId: 'b_hold_assess',
        critical: true,
      },
      {
        id: 's04_card_tie',
        title: 'Tool check: cutting a cable tie',
        details: [
          'A bundle of cables on a rack is held by a cable tie that must come off. A crew member is standing beside you.',
          'Available: a flush cutter, a utility knife, and scissors.',
        ],
        choices: [
          {
            id: 'a_knife_toward',
            text: 'Slice it with the utility knife, pulling toward you so the blade stays under control, and leave the end on the floor',
            why: 'A blade can slip into the cables or into you. Use a flush cutter instead.',
          },
          {
            id: 'c_scissors_twist',
            text: 'Use the scissors to twist the tie until it snaps and falls away from the bundle',
            why: 'Twisting with the wrong tool can make the piece fly unpredictably and leave a sharp edge.',
          },
          {
            id: 'b_flush',
            text: 'Put on eye protection, use the flush cutter, aim the cut away from the crew member, and pick up the clipped end',
            why: 'Right. The right tool leaves a flatter, less sharp end. Eye protection guards your eyes from the flying piece, and the cut points away from people.',
          },
        ],
        correctId: 'b_flush',
      },
      {
        id: 's04_card_defective',
        title: 'Tool check: a cracked handle',
        details: ['One flush cutter in the kit has a cracked handle that pinches when squeezed.'],
        choices: [
          {
            id: 'a_tape',
            text: 'Wrap the handle in tape so it stops pinching, and keep using it',
            why: 'Tape hides the damage; it does not repair it. The tool can fail in use.',
          },
          {
            id: 'b_remove',
            text: 'Take it out of use, tag it as defective, report it, and get a replacement',
            why: 'Right. Defective tools come out of service so no one else picks them up.',
          },
          {
            id: 'c_careful',
            text: 'Use it carefully for today only, then throw it out after the job',
            why: 'Being careful does not stop a cracked tool from failing. Remove it and use another.',
          },
        ],
        correctId: 'b_remove',
      },
    ],
  },
  checks: [
    {
      id: 's04_q1',
      prompt: 'Where does PPE sit among the controls?',
      choices: [
        {
          id: 'a_first',
          text: 'First: put it on before thinking about anything else, since it is the quickest control',
          why: 'PPE is chosen after the task controls, not instead of them.',
        },
        {
          id: 'b_last',
          text: 'Last: after removing or replacing the hazard, guarding it, and planning the work around it',
          why: 'Right. PPE is the final layer and never makes an uncontrolled major hazard acceptable.',
        },
        {
          id: 'c_only',
          text: 'It is the only control that really works when a hazard cannot be removed',
          why: 'PPE depends on fit, condition and use every time. Controls that change the hazard are stronger.',
        },
      ],
      correctId: 'b_last',
    },
    {
      id: 's04_q2',
      prompt: 'Your earplugs feel loose and keep working out of your ears. What does that mean?',
      choices: [
        {
          id: 'b_refit',
          text: 'They are not protecting as intended; refit them or get a size or type that fits',
          why: 'Right. Fit decides how much protection you actually get.',
        },
        {
          id: 'a_fine',
          text: 'Nothing; any earplug gives its full rating however it sits in the ear',
          why: 'A rating assumes a good fit. A loose plug may block far less sound.',
        },
        {
          id: 'c_turn_up',
          text: 'Turn your monitors down a little to make up for the loose fit',
          why: 'Lower levels help, but loose protection is still loose. Fix the fit.',
        },
      ],
      correctId: 'b_refit',
    },
    {
      id: 's04_q3',
      prompt: 'Before using a hand tool, what comes first?',
      choices: [
        {
          id: 'b_gloves',
          text: 'Put on gloves; with your hands protected, any tool will do the job well enough',
          why: 'Gloves do not make a wrong or damaged tool acceptable.',
        },
        {
          id: 'c_speed',
          text: 'Work fast so the tool has less time to fail in your hands',
          why: 'Speed adds risk. Inspection prevents the failure.',
        },
        {
          id: 'a_inspect',
          text: 'Check it is the right tool and inspect it for damage; remove it from use if it is defective',
          why: 'Right. Make sure you have the right tool, in good condition, before the task starts.',
        },
      ],
      correctId: 'a_inspect',
    },
    {
      id: 's04_q4',
      prompt: 'An exclusion zone is set below overhead work. You are wearing a hard hat. May you enter?',
      choices: [
        {
          id: 'c_no',
          text: 'No; stay out until the person controlling the zone opens it',
          why: 'Right. The exclusion zone is the control; a hard hat is not a pass.',
        },
        {
          id: 'a_yes_hat',
          text: 'Yes; the hard hat protects you from anything that falls from above',
          why: 'PPE never overrides an exclusion zone. The zone keeps people out entirely.',
        },
        {
          id: 'b_quick',
          text: 'Only for a quick crossing, looking up as you go',
          why: 'Even a quick crossing puts you under the work. Stay out.',
        },
      ],
      correctId: 'c_no',
    },
  ],
  checkUnit: 's04_check',
  takeaway: 'Choose protection that matches the hazard, and never use PPE in place of removing the hazard.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: ['Cable Tie'],
  details: [
    {
      title: 'Why gloves are not for everything',
      body: [
        'Handling gloves protect against cuts, splinters and pinches when moving gear. Near rotating or moving machinery, a glove can be caught and pull a hand in, so the task decides whether gloves help or hurt.',
        'No ordinary glove protects against electricity. Work on energized equipment is for authorized, qualified people under their own procedures, not something a pair of gloves makes acceptable.',
      ],
    },
    {
      title: 'Breathing protection',
      body: [
        'Choosing a respirator depends on what is in the air and how much. It needs an assessment, a medical check, a fit test and training under a program. This lab does not teach respirator selection; it teaches when to hold and ask for that assessment.',
      ],
    },
    {
      title: 'Bench work is not part of this lab',
      body: [
        'Soldering, opening equipment and internal service are not part of this lab.',
      ],
    },
  ],
  tour: [
    {
      id: 't_panels',
      anchor: 'sa.04.panels',
      says: 'Six task panels. Answer a task card correctly and its panel fills in: the task controls first, then the protective equipment.',
    },
    {
      id: 't_key',
      anchor: 'sa.04.key',
      says: 'The key names each kind of protection, the exclusion zone, the flush cutter and the DEFECTIVE tag.',
    },
    {
      id: 't_cards',
      anchor: ['sa.04.cards', 'sa.04.choices'],
      says: 'Each card is one task. Pick the controls and the protection that match it.',
    },
    {
      id: 't_tools',
      anchor: 'sa.04.tools',
      says: 'The last two cards are a tool check: cutting a cable tie, and a damaged cutter.',
    },
    {
      id: 't_alert',
      anchor: 'sa.04.alert',
      says: 'A card marked STOP-WORK DECISION is one where PPE (personal protective equipment) can never take the place of a control.',
    },
    {
      id: 't_checks',
      anchor: 'sa.04.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['panels', 'key', 'cards', 'choices', 'tools', 'alert'],
  walkthrough: [
    {
      id: 'prepare_drums',
      anchor: ['sa.04.card_drums', 'sa.04.panels'],
      do: 'On the card “Recording session with loud drums”, pick how to prepare.',
      notice: 'The answer has the drummer stop while mics are moved, and limits the time in the room. The earplugs come after that.',
      why: 'Less exposure comes first, then hearing protection that fits and still lets speech through.',
      target: { control: 's04_card_drums', value: 'b_plan_plugs' },
      showMe: false,
    },
    {
      id: 'decide_zone',
      anchor: ['sa.04.card_overhead_zone', 'sa.04.alert'],
      do: 'On the card “Approved overhead work zone”, pick what to do.',
      notice: 'The answer keeps you out of the zone: the cable run goes around it, and the zone lead opens it if you need to pass.',
      why: 'A hard hat is not permission to enter an exclusion zone. The zone itself is the control.',
      target: { control: 's04_card_overhead_zone', value: 'b_stay_out' },
      showMe: false,
    },
    {
      id: 'decide_dust',
      anchor: ['sa.04.card_dust'],
      do: 'On the card “Dusty installation area”, pick what to do.',
      notice: 'The answer holds your work there until the site lead gets a qualified assessment of the dust and the right controls are named.',
      why: 'An unknown hazard in the air needs a qualified assessment before any mask is chosen.',
      target: { control: 's04_card_dust', value: 'b_hold_assess' },
      showMe: false,
    },
    {
      id: 'cut_tie',
      anchor: ['sa.04.card_tie', 'sa.04.tools'],
      do: 'On the card “Tool check: cutting a cable tie”, pick how to cut it.',
      notice: 'The answer names the tool, the eye protection and the direction of the cut.',
      why: 'The right tool and direction control the hazard. Eye protection covers the piece that flies off.',
      target: { control: 's04_card_tie', value: 'b_flush' },
      showMe: false,
    },
  ],
};
