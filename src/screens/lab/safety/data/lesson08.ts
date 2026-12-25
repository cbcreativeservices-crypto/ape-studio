/**
 * Pro Audio Safety Lab — Lesson 8, "Loading docks, transport and road cases"
 * (spec §6 Lesson 8). Pure data, zero React.
 *
 * Cards: the Backstage-to-truck route through the spec's zones (stage door,
 * corridor, dock edge, pedestrian lane, active lift-truck lane, loading ramp,
 * vehicle) with a fictional heavy case on a questionable caster: stop for the
 * defective caster; use the pedestrian lane and stay out of the lift-truck
 * lane; communicate with the authorized operator; dock readiness confirmed by
 * the responsible person; never stand downhill of a rolling case; the
 * near miss (clear the route, halt, report, correct); cargo securing by the
 * responsible person (no climbing on cases); fatigue after load-out. Awareness
 * only: no forklift operation, no tie-down calculations. No speed score.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_08: SafetyLessonDef = {
  id: 's08_docks_transport',
  num: 8,
  title: 'Loading docks, transport and road cases',
  purpose:
    'Load-out happens when everyone is tired and in a hurry, among moving vehicles, dock edges and heavy rolling cases. Knowing the hazards keeps people out of the paths where they get hurt.',
  points: [
    'Know the dock: edges you can fall from, ramps, moving vehicles and their blind spots, trailers that can shift, uneven surfaces, and pinch points between cases, walls and vehicles.',
    'Use the site’s marked pedestrian lanes. Stay clear of moving lift trucks (forklifts) and anything suspended. Before crossing their area, wait until the operator has seen you and signals that you may cross. Never ride on forks or climb on cases.',
    'Forklifts and powered lifts are run only by qualified, authorized operators. This lesson teaches awareness. It does not train you to operate them.',
    'Check road cases before moving them: casters (the wheels), brakes, latches and handles. A defective caster stops the move until the case is fixed or moved another way.',
    'Never stand in the downhill path of a rolling heavy case, and never try to stop a runaway load with your body. Move out of its path and warn others.',
    'Cargo securing and dock procedures vary by site and vehicle. The responsible person confirms the dock is ready and the load is secured before the vehicle moves.',
  ],
  figure: {
    caption:
      'A map of a fictional route from the stage door to a truck: corridor, dock edge, a marked pedestrian lane beside an active lift-truck lane, a loading ramp and the vehicle. A heavy road case with one questionable caster is shown at the stage door. Crew are shown as round position marks: two in the pedestrian lane and one beside the ramp. A mark labeled OPERATOR is in the lift truck.',
    key: [
      'Stage door',
      'Corridor',
      'Dock edge (fall hazard)',
      'Pedestrian lane (marked)',
      'Active lift-truck lane',
      'Loading ramp (slope direction arrow)',
      'Vehicle (truck)',
      'Road case with questionable caster',
      'Downhill path of a rolling case',
      'Responsible person / authorized operator',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's08_task',
    intro:
      'In this made-up job, you take a heavy case from the stage door to the truck. Each card is one zone or moment on the route. There is no time score. The right answer is the one that keeps people out of harm’s way, even if it is slower. It may mean another route, a later time slot, more crew or a better handling aid.',
    cards: [
      {
        id: 's08_card_caster',
        title: 'Stage door: a wobbling caster',
        details: [
          'One caster on the heavy case wobbles and drags. The route ahead includes a ramp.',
          'A spare cart rated for the case is in the corridor.',
        ],
        choices: [
          {
            id: 'b_stop',
            text: 'Stop, tag the case, report the caster, and move it on the rated cart with crew support',
            why: 'Right. A defective caster stops the move. The job goes on with an approved handling aid and enough crew.',
          },
          {
            id: 'a_push_on',
            text: 'Push on; it only has to make it up the ramp to the truck, and three casters still roll',
            why: 'A failing caster can collapse or swerve on the ramp, sending the case out of control.',
            dangerous: true,
          },
          {
            id: 'c_kick',
            text: 'Kick the caster until it straightens out, then carry on up the ramp',
            why: 'An improvised fix hides the defect from the next person. Report the caster and move the case another way.',
          },
        ],
        correctId: 'b_stop',
      },
      {
        id: 's08_card_lanes',
        title: 'Pedestrian lane or lift-truck lane?',
        details: [
          'The dock has a marked pedestrian lane and, beside it, an active lane where a lift truck is moving pallets.',
          'The lift-truck lane is wider and has no crew standing in it, so it looks like the faster way across the dock.',
        ],
        choices: [
          {
            id: 'a_short',
            text: 'Take the lift-truck lane; it is wider, and the operator will see you clearly from the seat',
            why: 'Lift trucks have blind spots and cannot stop quickly. Stay out of their travel path.',
            dangerous: true,
          },
          {
            id: 'b_ped_lane',
            text: 'Use the pedestrian lane, and cross the truck’s area only on the operator’s clear signal',
            why: 'Right. Pedestrians and vehicles stay separated, and any crossing is agreed with the authorized operator.',
          },
          {
            id: 'c_ride',
            text: 'Ask the operator to carry the case, and ride along on the forks to steady it',
            why: 'Never ride on forks. Moving a case by lift truck is the operator’s decision, with no one on the load.',
            dangerous: true,
          },
        ],
        correctId: 'b_ped_lane',
        critical: true,
      },
      {
        id: 's08_card_dock_ready',
        title: 'Dock edge and truck',
        details: [
          'The truck has just backed up to the dock. No one has said whether the loading ramp is set in place or the truck is secured against moving.',
        ],
        choices: [
          {
            id: 'a_roll_in',
            text: 'Roll the case straight in; it looks lined up, and the driver has stopped the engine',
            why: 'A gap, a loose ramp or a truck that creeps forward can drop a case and a person off the dock edge.',
            dangerous: true,
          },
          {
            id: 'c_jump',
            text: 'Jump across into the truck first, to check the gap and the ramp from the inside',
            why: 'Jumping a dock gap is a fall hazard. Wait for confirmation instead.',
            dangerous: true,
          },
          {
            id: 'b_confirm',
            text: 'Wait until the responsible person confirms the dock is ready and the truck secured',
            why: 'Right. Dock readiness is confirmed by the person responsible, not judged by eye.',
          },
        ],
        correctId: 'b_confirm',
      },
      {
        id: 's08_card_ramp',
        title: 'On the loading ramp',
        details: [
          'Two crew members are moving the case up the ramp, one on each side of it. A third crew member wants to help.',
        ],
        choices: [
          {
            id: 'b_side',
            text: 'Help from the side, out of the case’s downhill path, with one person calling the moves',
            why: 'Right. Stay to the side, never below, and keep the team coordinated.',
          },
          {
            id: 'a_below',
            text: 'Stand at the bottom of the ramp, behind the case, to catch it if it slips',
            why: 'Never stand in the downhill path of a heavy rolling case. If it gets away, you are in its path.',
            dangerous: true,
          },
          {
            id: 'c_rush',
            text: 'Push harder from behind so the case spends less time on the ramp',
            why: 'Pushing from behind on a ramp puts you in the case’s downhill path, and speed makes the case harder to control.',
          },
        ],
        correctId: 'b_side',
      },
      {
        id: 's08_card_near_miss',
        title: 'Near miss: the case rolls back',
        details: [
          'Halfway up the ramp, the case slips back and rolls to the bottom, stopping a step away from a crew member. No one is hurt.',
        ],
        choices: [
          {
            id: 'b_halt_report',
            text: 'Halt the work, clear the route, report the near miss, and correct the cause before trying again',
            why: 'Right. Stop, protect people, report, correct and verify, then resume.',
          },
          {
            id: 'a_carry_on',
            text: 'Laugh it off and try again with a harder push, since no one was hurt',
            why: 'The same conditions will produce the same result. A near miss is the warning to fix the cause.',
          },
          {
            id: 'c_hide',
            text: 'Keep it quiet so the crew does not get in trouble, and be more careful next time',
            why: 'Hiding a near miss leaves the hazard for the next person. Reporting is about fixing causes, not blame.',
          },
        ],
        correctId: 'b_halt_report',
      },
      {
        id: 's08_card_runaway',
        title: 'A runaway case',
        details: ['A heavy case breaks free on the ramp and rolls back down toward the dock, along the DOWNHILL PATH.'],
        choices: [
          {
            id: 'a_block',
            text: 'Step in front of it and stop it with your body before it reaches the dock',
            why: 'Never. A heavy rolling case can crush a person. Move out of its path.',
            dangerous: true,
          },
          {
            id: 'b_clear_warn',
            text: 'Get out of its path, shout a warning to anyone ahead, and let it stop',
            why: 'Right. People come before equipment. Warn, clear the path, and report afterward.',
          },
          {
            id: 'c_grab',
            text: 'Run alongside it and grab a handle to slow it down before the bottom',
            why: 'Grabbing a moving heavy case can pull you under it or into a pinch point.',
            dangerous: true,
          },
        ],
        correctId: 'b_clear_warn',
        critical: true,
      },
      {
        id: 's08_card_secure',
        title: 'Inside the truck',
        details: [
          'Cases are loaded. Straps hang loose, and one tall case at the back is unsecured.',
          'The driver wants to leave.',
        ],
        choices: [
          {
            id: 'a_climb',
            text: 'Climb up on the stacked cases to throw a strap over the top, so the driver can leave on time and the load is held for the trip',
            why: 'Never climb on cases. A stack can shift, and the fall is long.',
            dangerous: true,
          },
          {
            id: 'c_slow',
            text: 'Let them go; they will drive slowly, and the cases are packed too tightly to move far, so straps would only slow down the unloading',
            why: 'An unsecured case can shift with any braking or turn, endangering the driver and the people unloading later.',
          },
          {
            id: 'b_confirm_secure',
            text: 'Tell the driver the load is not secured; the responsible person secures it to the site’s procedure and confirms it before the truck moves',
            why: 'Right. Cargo securing follows the site and vehicle procedure, confirmed by the responsible person.',
          },
        ],
        correctId: 'b_confirm_secure',
        critical: true,
      },
      {
        id: 's08_card_fatigue',
        title: 'End of a long load-out',
        details: [
          'It is 2 a.m. after a 16-hour day. Everyone is exhausted, and there are six cases left.',
        ],
        choices: [
          {
            id: 'a_rush',
            text: 'Rush the last six cases to get everyone home sooner, since tired people need rest most',
            why: 'Cases get dropped and fingers get caught when tired people rush.',
          },
          {
            id: 'c_skip_checks',
            text: 'Skip the caster and latch checks on the last six; they were fine on the way in',
            why: 'Cases can be damaged during the show and load-out. The checks still apply.',
          },
          {
            id: 'b_slow_rotate',
            text: 'Slow down, keep the same checks, rotate tasks, and tell the crew lead if anyone is too tired',
            why: 'Right. Load-out is not finished until the load is secured and a rested driver is ready for the trip; fatigue is a hazard to plan for.',
          },
        ],
        correctId: 'b_slow_rotate',
      },
    ],
  },
  checks: [
    {
      id: 's08_q1',
      prompt: 'A lift truck is working in the dock’s travel lane. Where do you walk?',
      choices: [
        {
          id: 'a_behind',
          text: 'Right behind it, so you are out of its way and it clears the lane ahead for you',
          why: 'Lift trucks reverse and turn. Behind it is a blind spot, not a clear zone.',
        },
        {
          id: 'b_ped_lane',
          text: 'In the marked pedestrian lane, crossing only after the operator signals you',
          why: 'Right. Keep away from the travel path and coordinate with the authorized operator.',
        },
        {
          id: 'c_quick',
          text: 'Through its lane quickly while it is facing away, before it turns around',
          why: 'The operator cannot see you, and the truck can turn at any moment. Stay out of its lane.',
        },
      ],
      correctId: 'b_ped_lane',
    },
    {
      id: 's08_q2',
      prompt: 'A heavy case is rolling away down a slope toward you. What do you do?',
      choices: [
        {
          id: 'a_stop_it',
          text: 'Brace and stop it with your body',
          why: 'Never try to stop a runaway load with your body. It can crush you.',
        },
        {
          id: 'b_move',
          text: 'Move out of its path and warn anyone ahead',
          why: 'Right. Get clear, warn others, and report it afterward.',
        },
        {
          id: 'c_trip',
          text: 'Throw a cable in front of it to trip it and slow it',
          why: 'Improvised stops are unpredictable and can send the case toward someone else.',
        },
      ],
      correctId: 'b_move',
    },
    {
      id: 's08_q3',
      prompt: 'Before the truck leaves the dock, what has to be true?',
      choices: [
        {
          id: 'b_secured',
          text: 'The responsible person has secured the load, and the authorized driver confirms the truck is ready',
          why: 'Right. Authorized people secure and confirm the load before the vehicle moves.',
        },
        {
          id: 'a_full',
          text: 'The truck is full to the doors, so nothing inside has any room left to move around on the road',
          why: 'A full truck with a loose load is still a hazard. Securing matters more than filling.',
        },
        {
          id: 'c_driver_wants',
          text: 'The driver says they want to go, and nothing has moved while the truck has been at the dock',
          why: 'Wanting to leave is not confirmation that the load is secured.',
        },
      ],
      correctId: 'b_secured',
    },
  ],
  checkUnit: 's08_check',
  takeaway: 'Load-out is not finished until the load is secured and a rested driver is ready for the trip.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: [],
  details: [
    {
      title: 'Why awareness, not operation',
      body: [
        'Lift trucks, powered lifts and lift gates need specific training and authorization. This lesson teaches how to stay out of harm’s way around them and how to communicate with their operators, not how to drive or operate them.',
        'Likewise, how a load is strapped depends on the vehicle, the cargo and local rules. No tie-down calculations are taught here.',
      ],
    },
  ],
  tour: [
    {
      id: 't_map',
      anchor: 'sa.08.map',
      says: 'The route runs from the stage door down a corridor to the dock, the ramp and the truck.',
    },
    {
      id: 't_key',
      anchor: 'sa.08.key',
      says: 'The key names each zone, the dock edge, both lanes, the ramp’s slope, the case and its downhill path.',
    },
    {
      id: 't_lanes',
      anchor: 'sa.08.lanes',
      says: 'The pedestrian lane is for people on foot. The lift-truck lane is for lift trucks (forklifts) and their authorized operators.',
    },
    {
      id: 't_cards',
      anchor: ['sa.08.cards', 'sa.08.choices'],
      says: 'Each card is one zone or one moment on the route. Nothing is timed: slow and clear is better than fast.',
    },
    {
      id: 't_alert',
      anchor: 'sa.08.alert',
      says: 'A card marked STOP-WORK DECISION is one where a wrong answer would put a person in the path of a vehicle or a load.',
    },
    {
      id: 't_checks',
      anchor: 'sa.08.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['map', 'key', 'lanes', 'cards', 'choices', 'alert', 'downhill'],
  walkthrough: [
    {
      id: 'stop_caster',
      anchor: ['sa.08.card_caster', 'sa.08.map'],
      do: 'On the card “Stage door: a wobbling caster”, pick what to do.',
      notice: 'The right answer is to stop the move before the ramp. The case is tagged, the caster is reported, and the rated cart carries the case from here.',
      why: 'A defective caster stops the move. The case goes on a rated cart, with crew support.',
      target: { control: 's08_card_caster', value: 'b_stop' },
      showMe: false,
    },
    {
      id: 'choose_lane',
      anchor: ['sa.08.card_lanes', 'sa.08.lanes'],
      do: 'On the card “Pedestrian lane or lift-truck lane?”, pick the route that fits.',
      notice: 'The right answer is to take the pedestrian lane and wait for the lift-truck operator’s clear signal before stepping into any part of the truck’s area.',
      why: 'People and vehicles are kept apart. A crossing is made only on the operator’s clear signal.',
      target: { control: 's08_card_lanes', value: 'b_ped_lane' },
      showMe: false,
    },
    {
      id: 'ramp_position',
      anchor: ['sa.08.card_ramp', 'sa.08.downhill'],
      do: 'On the card “On the loading ramp”, pick where to help from.',
      notice: 'The downhill path of the case is marked.',
      why: 'No one stands downhill of a heavy rolling case.',
      target: { control: 's08_card_ramp', value: 'b_side' },
      showMe: false,
    },
    {
      id: 'runaway',
      anchor: 'sa.08.card_runaway',
      do: 'On the card “A runaway case”, pick the response that fits.',
      notice: 'The right answer is to get out of the path of the case and shout a warning to anyone ahead. Nobody tries to stop the case.',
      why: 'Never try to stop a runaway load with your body. Get clear, warn others and report it afterward.',
      target: { control: 's08_card_runaway', value: 'b_clear_warn' },
      showMe: false,
    },
  ],
};
