/**
 * Pro Audio Safety Lab — Lesson 6, "Slips, trips, falls and safe access"
 * (spec §6 Lesson 6). Pure data, zero React.
 *
 * Cards: "Clear the path" on a fictional top-down stage and public corridor —
 * the spec's blocked exit, cable across the aisle, wet patch, unlit step and
 * case by the access route, plus an open floor panel, a reroute that would
 * newly cross the exit (the engine's route-conflict rule, as a card), taping
 * that makes things worse, and keeping exits clear during the show, not only
 * before doors. Choices are list buttons, never drag-only. A cable ramp is
 * never permission to block an exit or accessible route, and no ramp is
 * judged compliant from its look.
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_06: SafetyLessonDef = {
  id: 's06_slips_trips',
  num: 6,
  title: 'Slips, trips, falls and clear access',
  purpose:
    'Slips, trips and falls are a major cause of injury at work. Good cable management and clear routes are safety work, not tidiness.',
  points: [
    'Look for loose cables, poor lighting, wet floors, loose rugs, steps and stage edges, open floor panels, blocked walkways, dark backstage areas and badly placed cable ramps.',
    'Route cables away from where people walk whenever you can. Use a suitable cable protector only where it is permitted, and never let it block an exit or an accessible route.',
    'Exits and accessible routes stay clear the whole time people are present, not only before doors open. A cable reroute must not create a new obstruction somewhere else.',
    'Isolate a spill, a damaged floor or an open panel at once, and tell the responsible staff. Do not tape cables down in a way that makes a new hazard or damages the cable; use methods the floor and venue approve.',
    'Never assume a ramp meets accessibility rules because of how it looks. Every person needs a clear, stable and visible path, including people using wheelchairs, walkers or canes.',
  ],
  figure: {
    caption:
      'A top-down drawing of a fictional stage and public corridor, shown before and after. Before: a cable crosses the aisle, cases block an exit, a wet patch sits by the bar, a step is unlit, a case narrows the accessible route and a floor panel is open. After: each is resolved, with the exit and accessible route drawn as continuous clear paths. Those clear paths mean that every person, including a person using a wheelchair, can reach the exit with nothing to step over or go around.',
    key: [
      'Exit door and required clear path',
      'Accessible route (step-free)',
      'Cable run (current route)',
      'Proposed cable reroute',
      'Cable protector (permitted location only)',
      'Wet patch with barrier',
      'Step edge and its lighting',
      'Open floor panel with barrier',
      'Red ring: a conflict (BEFORE)',
      'BEFORE / AFTER view labels',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's06_task',
    intro:
      'This is a fictional venue, first an hour before the doors open, then during the show. For each problem, choose the fix that fits: a new cable route, approved protection, cleanup, a barrier, lighting or storage. Tap BEFORE and AFTER above the drawing and read the ROUTE CHECK box: a fix must not block an exit or the accessible route somewhere else.',
    cards: [
      {
        id: 's06_card_exit',
        title: 'Cases stacked in front of an exit',
        details: [
          'Empty road cases have been stacked against the side exit door to make room backstage.',
          'The exit is one of the required exits for the audience.',
        ],
        choices: [
          {
            id: 'b_clear',
            text: 'Move the cases to proper storage before anyone is let in, and tell the stage manager',
            why: 'Right. A blocked required exit is cleared immediately and kept clear.',
          },
          {
            id: 'a_sign',
            text: 'Put an “Exit blocked, use main doors” sign on them so the audience knows',
            why: 'Never. A required exit must be usable, and a sign does not make a blocked exit usable. In an emergency people head for the nearest exit.',
            dangerous: true,
          },
          {
            id: 'c_half',
            text: 'Move half of them so a person can squeeze through if the exit is needed',
            why: 'A narrowed exit slows everyone and may stop a wheelchair user completely. Clear it fully.',
          },
        ],
        correctId: 'b_clear',
        critical: true,
      },
      {
        id: 's06_card_aisle',
        title: 'Cable across the audience aisle',
        details: [
          'A speaker cable crosses the main aisle. A longer route runs along the wall under the stage lip (the front edge of the stage).',
          'The wall route does not cross any door.',
        ],
        choices: [
          {
            id: 'b_sign',
            text: 'Leave it and put a “Trip hazard” sign at each end',
            why: 'Signs alone are weak protection. There is a route that keeps the cable out of the aisle, so use it.',
          },
          {
            id: 'a_reroute_wall',
            text: 'Reroute it along the wall under the stage lip, out of the aisle',
            why: 'Right. Removing the cable from the walking route works better than covering it or warning about it.',
          },
          {
            id: 'c_tape',
            text: 'Tape it down with a few strips of whatever tape is handy',
            why: 'Loose strips of the wrong tape can peel, leave a raised edge or damage the floor and cable. Reroute it instead.',
          },
        ],
        correctId: 'a_reroute_wall',
      },
      {
        id: 's06_card_reroute_exit',
        title: 'A reroute that crosses the exit',
        details: [
          'Another option for the same cable runs it through the side exit doorway and back in.',
          'It would clear the aisle completely.',
        ],
        choices: [
          {
            id: 'a_accept',
            text: 'Accept it: the aisle is clear now, and the door still opens over the cable',
            why: 'Fixing one route by obstructing an exit trades a trip hazard for a blocked escape path.',
            dangerous: true,
          },
          {
            id: 'b_reject',
            text: 'Reject it: a new route must not block an exit, so use the wall route',
            why: 'Right. After every change, recheck the exits and the accessible route.',
          },
          {
            id: 'c_ramp_door',
            text: 'Accept it with a cable ramp across the doorway, so no one trips on it',
            why: 'A cable ramp never makes it OK to obstruct an exit. People in a hurry can trip on it, and wheels can catch on it.',
            dangerous: true,
          },
        ],
        correctId: 'b_reject',
      },
      {
        id: 's06_card_wet',
        title: 'Wet patch by the bar',
        details: ['A drink has spilled across the corridor floor near the bar. People are starting to walk through it.'],
        choices: [
          {
            id: 'b_isolate',
            text: 'Keep people away from it with a barrier or by standing by it, and tell venue staff so it is cleaned up properly',
            why: 'Right. Isolate the spill, notify the responsible staff, and keep the area closed until it is cleaned and dry.',
          },
          {
            id: 'a_ignore',
            text: 'Leave it; it will dry in a few minutes, and people can see a wet floor and step around it',
            why: 'People will slip on it before it dries. Isolate it now.',
          },
          {
            id: 'c_towel',
            text: 'Throw a stage towel over it so people can walk across without slipping, and leave it for venue staff later',
            why: 'A towel on a wet floor can slide, and it hides the hazard. Isolate the spill and get it cleaned up.',
          },
        ],
        correctId: 'b_isolate',
      },
      {
        id: 's06_card_step',
        title: 'Unlit step backstage',
        details: ['A single step leads down to the wings (the areas at the sides of the stage, out of the audience’s view). Once the house lights (the lights over the audience) go out, the step is in darkness.'],
        choices: [
          {
            id: 'b_light_mark',
            text: 'Ask for approved low-level lighting on the step and a clearly visible edge marking, and mention it at the crew briefing',
            why: 'Right. Light the step (an engineering control), then mark the edge and tell people about it (administrative controls).',
          },
          {
            id: 'a_phone',
            text: 'Tell people to use their phone lights whenever they go down to the wings, since everyone carries a phone anyway',
            why: 'People carrying gear cannot hold a phone, and a phone light is easily forgotten.',
          },
          {
            id: 'c_remember',
            text: 'Everyone has been told about the step at the briefing; they will remember it in the dark, so nothing more is needed',
            why: 'In the dark, under pressure, people forget. A lit, marked edge does not rely on memory.',
          },
        ],
        correctId: 'b_light_mark',
      },
      {
        id: 's06_card_access',
        title: 'Case narrowing the accessible route',
        details: [
          'A tall case has been parked on the step-free route from the entrance to the seating area.',
          'Most people can step around it; a wheelchair user cannot.',
        ],
        choices: [
          {
            id: 'a_most',
            text: 'Leave it; most people can get past, and staff can help anyone who cannot',
            why: 'An accessible route is for everyone. If one person cannot pass, the route is blocked.',
          },
          {
            id: 'c_on_request',
            text: 'Move it if someone asks, since it is in nobody’s way right now',
            why: 'People should not have to ask to use an accessible route. Clear it before they arrive.',
          },
          {
            id: 'b_store',
            text: 'Move it to storage off the route so the full width is clear',
            why: 'Right. Storage off the route restores the full, step-free path.',
          },
        ],
        correctId: 'b_store',
      },
      {
        id: 's06_card_panel',
        title: 'Open floor panel',
        details: [
          'A floor access panel near the stage is open while a technician fetches a part. People are walking nearby.',
        ],
        choices: [
          {
            id: 'b_stop_traffic',
            text: 'Stop foot traffic near it, guard it, and tell the responsible technician or venue staff',
            why: 'Right. Stop people from walking near the panel, guard it, and tell the responsible staff. It stays guarded until the responsible person closes it.',
          },
          {
            id: 'a_step_over',
            text: 'Keep working; people can see it, and the technician will be back in a minute',
            why: 'An open floor panel is a fall hazard. People walking with gear may not see it in time.',
            dangerous: true,
          },
          {
            id: 'c_cover',
            text: 'Lay a piece of cardboard over the hole so nobody steps into it by mistake',
            why: 'A cover that cannot take weight turns a visible hole into a hidden one.',
            dangerous: true,
          },
        ],
        correctId: 'b_stop_traffic',
        critical: true,
      },
      {
        id: 's06_card_during',
        title: 'During the show',
        details: ['Halfway through the show, a crew member stacks spare mic stands against the main exit door “just for now”.'],
        choices: [
          {
            id: 'a_after',
            text: 'Fine for now; clear them before the audience leaves at the end of the show',
            why: 'Exits stay clear the whole time people are present. An emergency does not wait for the end of the show.',
            dangerous: true,
          },
          {
            id: 'b_clear_now',
            text: 'Clear them now, and remind the crew that exits stay clear throughout',
            why: 'Right. Keep exits clear during the whole event, not only before doors open.',
          },
          {
            id: 'c_tell_usher',
            text: 'Ask an usher to wait next to the mic stands and move them if needed',
            why: 'Someone guarding an obstruction does not make the exit usable. Clear it.',
          },
        ],
        correctId: 'b_clear_now',
      },
    ],
  },
  checks: [
    {
      id: 's06_q1',
      prompt: 'A cable crosses a walkway and can be rerouted along a wall. Which is the best control?',
      choices: [
        {
          id: 'a_sign',
          text: 'A warning sign at each end',
          why: 'A sign is the weakest option here when the hazard can be removed from the path.',
        },
        {
          id: 'c_yellow',
          text: 'Use a bright yellow cable so people see it in time',
          why: 'A brighter trip hazard is still a trip hazard.',
        },
        {
          id: 'b_reroute',
          text: 'Reroute it along the wall, out of the walkway',
          why: 'Right. Removing the hazard from where people walk works better than warning about it.',
        },
      ],
      correctId: 'b_reroute',
    },
    {
      id: 's06_q2',
      prompt: 'Which of these is an exit obstruction?',
      choices: [
        {
          id: 'b_exit_sign',
          text: 'A lit exit sign above the door',
          why: 'That helps people find the exit. It is not an obstruction.',
        },
        {
          id: 'a_cases_door',
          text: 'Road cases stacked in front of a required exit door',
          why: 'Right. It has to be cleared immediately. A sign is not enough.',
        },
        {
          id: 'c_cable_wall',
          text: 'A cable run along the far wall, away from any door or aisle',
          why: 'Routed along a wall away from doors, it obstructs nothing.',
        },
      ],
      correctId: 'a_cases_door',
    },
    {
      id: 's06_q3',
      prompt: 'A floor panel is open near a busy walkway. What comes first?',
      choices: [
        {
          id: 'b_report_later',
          text: 'Note it for the end-of-day report, so the venue can fix it properly',
          why: 'Reporting matters, but someone could fall in before then. Stop traffic first.',
        },
        {
          id: 'c_close_yourself',
          text: 'Close it yourself and carry on, since an open panel helps no one',
          why: 'Someone may be working there, and closing it is the responsible person’s job. Guard it and tell them.',
        },
        {
          id: 'a_stop',
          text: 'Stop foot traffic near it and guard it, then notify the responsible person',
          why: 'Right. Protect people first, then get it closed by whoever is responsible.',
        },
      ],
      correctId: 'a_stop',
    },
  ],
  checkUnit: 's06_check',
  takeaway: 'Every person needs a clear, stable and visible path, including people with mobility needs.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: ['Cable Ramp'],
  details: [
    {
      title: 'Cable protectors and ramps',
      body: [
        'A cable protector or ramp is an engineering control for a crossing that cannot be avoided. It must suit the floor and the traffic, be permitted by the venue, sit flat, and never be placed across an exit or in a way that blocks an accessible route.',
        'Whether a ramp meets accessibility rules depends on its slope, edges and width under local rules, which this lab does not judge. You cannot tell from how it looks.',
      ],
    },
    {
      title: 'Taping cables',
      body: [
        'Some venues approve specific tapes for specific floors. Short, uneven strips of the wrong tape can lift, leave sticky residue that people slip on, or damage the cable jacket. Follow the venue’s approved method, and reroute the cable instead whenever you can.',
      ],
    },
  ],
  tour: [
    {
      id: 't_plan',
      anchor: 'sa.06.plan',
      says: 'A top-down view of a stage and a public corridor. The exit path and the step-free route are drawn as continuous paths.',
    },
    {
      id: 't_key',
      anchor: 'sa.06.key',
      says: 'The key names the exit path, the accessible route, cable runs, protectors, barriers and lighting.',
    },
    {
      id: 't_cards',
      anchor: ['sa.06.cards', 'sa.06.choices'],
      says: 'Each card is one problem on the plan. Pick the fix from its list.',
    },
    {
      id: 't_conflicts',
      anchor: 'sa.06.conflicts',
      says: 'In BEFORE, the ROUTE CHECK box lists three problems: cases at the exit door, a reroute through that door, and a case on the step-free route. In AFTER, the exit path and the step-free route read CLEAR.',
    },
    {
      id: 't_views',
      anchor: 'sa.06.before_after',
      says: 'BEFORE and AFTER show the venue as it was found and as it was corrected.',
    },
    {
      id: 't_alert',
      anchor: 'sa.06.alert',
      says: 'A card marked STOP-WORK DECISION is one where a wrong answer would leave people with a blocked exit or an open hole in the floor.',
    },
    {
      id: 't_checks',
      anchor: 'sa.06.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['plan', 'key', 'cards', 'choices', 'conflicts', 'before_after', 'alert'],
  walkthrough: [
    {
      id: 'clear_exit',
      anchor: ['sa.06.card_exit', 'sa.06.alert'],
      do: 'On the card “Cases stacked in front of an exit”, pick what to do.',
      notice: 'The cases go to proper storage before anyone is let in, and the stage manager is told.',
      why: 'A required exit is cleared at once and kept clear. A sign never takes the place of a clear exit.',
      target: { control: 's06_card_exit', value: 'b_clear' },
      showMe: false,
    },
    {
      id: 'reroute_aisle',
      anchor: ['sa.06.card_aisle', 'sa.06.plan'],
      do: 'On the card “Cable across the audience aisle”, pick the fix.',
      notice: 'The wall route takes the cable out of the aisle, and it does not cross any door. The AFTER view shows it, labeled CABLE UNDER THE STAGE LIP.',
      why: 'Taking the hazard out of the walking route works better than a cover, a sign or tape.',
      target: { control: 's06_card_aisle', value: 'a_reroute_wall' },
      showMe: false,
    },
    {
      id: 'reject_exit_route',
      anchor: ['sa.06.card_reroute_exit', 'sa.06.conflicts', 'sa.06.before_after'],
      do: 'Tap BEFORE above the drawing. Then, on the card “A reroute that crosses the exit”, pick the answer that fits.',
      notice: 'In BEFORE, the route check reads “Reroute through the exit door: BLOCKS EXIT”: this reroute would put the cable through the exit doorway.',
      why: 'A fix must not create a new obstruction somewhere else.',
      target: { control: 's06_card_reroute_exit', value: 'b_reject' },
      showMe: false,
    },
    {
      id: 'guard_panel',
      anchor: 'sa.06.card_panel',
      do: 'On the card “Open floor panel”, pick the response that fits.',
      notice: 'The answer stops people walking near the open panel, keeps a person or a barrier at it, and tells the technician or venue staff.',
      why: 'People are stopped from walking near it first. The panel stays guarded until the responsible person closes it.',
      target: { control: 's06_card_panel', value: 'b_stop_traffic' },
      showMe: false,
    },
    {
      id: 'compare_views',
      anchor: 'sa.06.before_after',
      do: 'Tap AFTER to see the plan with every fix in place. Tap BEFORE to compare, then tap AFTER again.',
      notice: 'In AFTER, the exit path and the accessible route are continuous and clear.',
      why: 'The goal is a clear path for every person, for as long as people are present.',
    },
  ],
};
