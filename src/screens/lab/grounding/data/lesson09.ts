/**
 * Grounding & Electrical Fundamentals — Lesson 9: cable routing for electrical
 * performance (spec §12). Pure data, no React.
 *
 * Route cards on a top-down stage plan (tap a route or pick from the list; no
 * drag). Risk is qualitative words only: no fake dB, no safety verdict, no
 * universal legal separation distance. "No allowed route" escalates. The
 * coiled power reel is a thermal issue per its maker, not the coiled-audio
 * hum myth.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_09: LessonDef = {
  id: 'l09_routing',
  num: 9,
  title: 'Cable routing for electrical performance',
  purpose:
    'Where a cable runs changes what it picks up. This lesson is about keeping interference out of the signal, not about how neat the cables look.',
  points: [
    'Power cables carrying current, motors, dimmers, LED drivers, transformers, switching power supplies and radio transmitters all create fields that can couple into audio cables.',
    'Coupling happens three ways: through electric fields (capacitive), magnetic fields (inductive) and radio waves. Low-level and high-impedance signals, like mics and passive guitars, pick up the most.',
    'Twisting and shielding help in different ways. A shield alone does not stop low-frequency magnetic pickup; distance and twisting do more there.',
    'Keep signal and power apart where practical and avoid long, close parallel runs. When they must meet, a short crossing near a right angle is usually better. No single spacing distance works everywhere.',
    'Permanent installations need an approved design that meets the rules for separation, pathways and fire rating. The choices in this lesson do not approve sharing a raceway or tray.',
  ],
  figure: {
    caption:
      'Top-down view of a stage and rack. A mic line runs from the stage to the mixer past a lighting power feeder, a dimmer rack with a transformer, and a power reel. Each route is drawn as its own lane, and power and signal connectors are drawn separately. Risk is shown in words only.',
    key: [
      'Mic line (signal)',
      'Lighting power feeder',
      'Dimmer rack with transformer',
      'Power reel (coiled)',
      'Route A — parallel to the feeder',
      'Route B — separate path',
      'Route C — short right-angle crossing',
      'Route D — beside the dimmer rack',
      'Balanced line',
      'Unbalanced line',
      'Risk label (lower / higher, in words)',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 'l09_route',
    intro:
      'Tap a route on the stage plan, or pick it from the list below the plan. Each card asks what you expect and what you would do. Risk is described in words, never in made-up decibel numbers.',
    cards: [
      {
        id: 'l09_card_parallel',
        title: 'Route A — along the lighting feeder',
        details: [
          'The mic line runs right next to a busy lighting power feeder for most of the stage width.',
          'Both cables are in good condition.',
        ],
        choices: [
          {
            id: 'a_change',
            text: 'Higher risk: choose a separate route, or cross the feeder briefly instead',
            why: 'Right. A long, close parallel run gives magnetic and electric fields the most cable to couple into.',
          },
          {
            id: 'b_shield',
            text: 'No risk, because the mic cable is shielded',
            why: 'A shield helps with electric fields and radio, but it does little against low-frequency magnetic fields from a feeder carrying current.',
          },
          {
            id: 'c_bundle',
            text: 'Lower risk if the two are tied together neatly',
            why: 'Tying them together keeps them close for the whole run, which is the worst case for coupling.',
          },
        ],
        correctId: 'a_change',
      },
      {
        id: 'l09_card_separate',
        title: 'Route B — a separate path',
        details: [
          'The mic line takes its own path along the far side of the stage, away from power.',
          'It is a little longer and stays clear of walkways.',
        ],
        choices: [
          {
            id: 'a_longer',
            text: 'Higher risk: a longer cable always means more hum',
            why: 'For a balanced mic line, a modest extra length is usually far less of a problem than running beside power.',
          },
          {
            id: 'b_lower',
            text: 'Lower risk: distance from power usually matters more than a little extra length',
            why: 'Right. Fields weaken with distance, so a separate path usually picks up much less.',
          },
          {
            id: 'c_same',
            text: 'No difference: routing does not affect noise',
            why: 'Routing is one of the biggest factors in interference pickup. Distance from strong sources matters.',
          },
        ],
        correctId: 'b_lower',
      },
      {
        id: 'l09_card_crossing',
        title: 'Route C — one short crossing',
        details: [
          'The only way to the mixer crosses the lighting feeder once.',
          'The plan crosses it near a right angle, then moves away from it.',
        ],
        choices: [
          {
            id: 'a_never',
            text: 'Not allowed: signal cables must never cross power',
            why: 'There is no universal rule against crossing. When the two must meet, a brief crossing near a right angle is the usual choice. Venue rules and physical cable protection still apply.',
          },
          {
            id: 'b_cancel',
            text: 'Perfect: a right angle cancels all interference',
            why: 'A right-angle crossing reduces coupling a lot, but it does not cancel it completely.',
          },
          {
            id: 'c_usual',
            text: 'Usually the better choice: a short crossing near a right angle exposes very little cable',
            why: 'Right. Only a short length is near the feeder, and the fields line up poorly with the cable at a right angle.',
          },
        ],
        correctId: 'c_usual',
      },
      {
        id: 'l09_card_transformer',
        title: 'Route D — beside the dimmer rack',
        details: [
          'The shortest path runs right alongside a dimmer rack with a large transformer.',
          'Dimmers can create buzz, and transformers create strong low-frequency magnetic fields.',
        ],
        choices: [
          {
            id: 'a_away',
            text: 'Higher risk: route the line away from the rack where practical',
            why: 'Right. Strong magnetic fields near transformers couple into nearby cables, and distance is the main defense.',
          },
          {
            id: 'b_heavy',
            text: 'Fine, as long as the cable has a heavy shield',
            why: 'A shield does little against low-frequency magnetic fields. Distance does much more.',
          },
          {
            id: 'c_short',
            text: 'Fine, because it is the shortest path',
            why: 'Short is good, but being close to a strong source matters more than a few extra feet of cable.',
          },
        ],
        correctId: 'a_away',
      },
      {
        id: 'l09_card_balance',
        title: 'A long line from the stage: balanced or unbalanced?',
        details: [
          'A passive guitar needs to reach a mixer about 100 ft (30 m) away.',
          'Option 1: one long unbalanced instrument cable. Option 2: a DI box at the stage, then a balanced mic line.',
        ],
        choices: [
          {
            id: 'a_unbal',
            text: 'The long unbalanced cable, because fewer boxes means less noise',
            why: 'A long, high-impedance unbalanced line picks up interference easily and loses high frequencies.',
          },
          {
            id: 'b_anywhere',
            text: 'The balanced line, which can then run anywhere, even beside the feeder',
            why: 'Balanced rejection is strong but finite, so keeping distance from power still helps.',
          },
          {
            id: 'c_di',
            text: 'A suitable DI at the stage and a balanced line, still kept away from power',
            why: 'Right. The DI suits the guitar\'s high impedance, the balanced line rejects much of the pickup, and separation helps with the rest.',
          },
        ],
        correctId: 'c_di',
      },
      {
        id: 'l09_card_no_route',
        title: 'No allowed route',
        details: [
          'The venue says the only open path to the mixer is inside a tray that carries power.',
          'Its rules do not allow audio cables in that tray.',
        ],
        choices: [
          {
            id: 'a_escalate',
            text: 'Stop and ask the venue\'s responsible person for an approved route',
            why: 'Right. When there is no allowed route, escalate rather than force one.',
          },
          {
            id: 'b_force',
            text: 'Run it in the tray anyway, just for tonight',
            why: 'This breaks the venue\'s rules. Shared pathways need an approved design, and the audio would pick up more noise too.',
          },
          {
            id: 'c_outside',
            text: 'Tape it to the outside of the tray instead',
            why: 'It is still a long, close parallel run, and it works around the venue\'s rules instead of following them.',
          },
        ],
        correctId: 'a_escalate',
      },
      {
        id: 'l09_card_reel',
        title: 'The coiled power reel',
        details: [
          'A power reel feeding a large amplifier rack is left mostly wound up.',
          'Nearby, a spare audio cable sits in a neat coil.',
        ],
        choices: [
          {
            id: 'a_audio',
            text: 'The coiled audio cable: coils always create hum',
            why: 'A myth. A neatly coiled audio cable does not, by itself, create hum.',
          },
          {
            id: 'b_reel',
            text: 'The power reel: under heavy load a wound-up reel can overheat, so follow its maker\'s limits for coiled and fully unwound use',
            why: 'Right. This is a heat issue, not a noise issue. A reel\'s rating often drops when it is left coiled.',
          },
          {
            id: 'c_neither',
            text: 'Neither matters; a cable is a cable',
            why: 'A heavily loaded power reel left coiled can overheat. Its maker\'s ratings matter.',
          },
        ],
        correctId: 'b_reel',
      },
    ],
  },
  checks: [
    {
      id: 'l09_q1',
      prompt: 'A mic line has to get past a power feeder. Which is usually better?',
      choices: [
        {
          id: 'a_parallel',
          text: 'A long run tight beside the feeder, so it stays out of the way',
          why: 'A long, close parallel run gives the most coupling.',
        },
        {
          id: 'b_cross',
          text: 'A short crossing near a right angle',
          why: 'Right. Only a little cable is near the feeder, and a right angle reduces coupling.',
        },
        {
          id: 'c_either',
          text: 'Either one; angle and length make no difference',
          why: 'Both matter. Parallel length and closeness are among the biggest factors in pickup.',
        },
      ],
      correctId: 'b_cross',
    },
    {
      id: 'l09_q2',
      prompt: 'Your long line is now balanced. Does separation from power still matter?',
      choices: [
        {
          id: 'a_yes',
          text: 'Yes. Balanced rejection is strong but finite, so distance still helps',
          why: 'Right. Balanced lines reduce pickup a great deal, but not to zero.',
        },
        {
          id: 'b_no',
          text: 'No. Balanced lines reject all interference',
          why: 'Rejection depends on how well the source, cable and receiver are balanced, and it is never perfect.',
        },
        {
          id: 'c_power',
          text: 'Only for the power cable\'s sake, not the audio\'s',
          why: 'Separation is mainly about keeping interference out of the audio.',
        },
      ],
      correctId: 'a_yes',
    },
    {
      id: 'l09_q3',
      prompt: 'A worship space wants new permanent cable runs from the stage to the booth. What decides the routes?',
      choices: [
        {
          id: 'a_crew',
          text: 'The crew, using the same choices as a one-night show',
          why: 'Temporary choices do not carry over to fixed wiring. Permanent runs need an approved design.',
        },
        {
          id: 'b_shortest',
          text: 'Whoever installs it, choosing the shortest path',
          why: 'Shortest is not the rule. Permanent wiring must meet separation, pathway and fire-rating requirements.',
        },
        {
          id: 'c_design',
          text: 'An approved design that meets the rules for separation, pathways and fire rating',
          why: 'Right. Fixed wiring needs approved design and compliance, not on-the-day choices.',
        },
      ],
      correctId: 'c_design',
    },
  ],
  checkUnit: 'l09_check',
  takeaway:
    'Route for electrical integrity as well as physical safety: keep distance from power, keep parallel runs short, cross near a right angle, and escalate when there is no allowed route.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Electromagnetic Interference', 'RF interference', 'shield', 'Balanced line', 'Direct box', 'Impedance'],
  details: [
    {
      title: 'Three kinds of coupling',
      body: [
        'Capacitive: electric fields from a nearby voltage. A properly connected shield helps a lot.',
        'Inductive: magnetic fields from current in a nearby cable or transformer. Distance, short parallel runs and twisting help most; a shield alone helps little at low frequencies.',
        'Radio: transmitters and fast switching. A shield connected at both ends and good gear design help.',
      ],
    },
  ],
  tour: [
    {
      id: 't_plan',
      anchor: 'ge.09.plan',
      says: 'The stage plan is a top-down view of the stage and rack. Each route is drawn as its own lane, and risk is shown in words only.',
    },
    {
      id: 't_key',
      anchor: 'ge.09.key',
      says: 'The key names the mic line, the lighting feeder, the dimmer rack, the power reel, the four routes and the risk label.',
    },
    {
      id: 't_list',
      anchor: 'ge.09.list',
      says: 'Every route is also a button in the list below the plan.',
    },
    {
      id: 't_card',
      anchor: 'ge.09.card',
      says: 'Each card asks what you expect and what you would do. The reason appears after you choose.',
    },
    {
      id: 't_checks',
      anchor: 'ge.09.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['plan', 'key', 'list', 'card'],
  walkthrough: [
    {
      id: 'tap_route_a',
      anchor: 'ge.09.plan',
      do: 'Tap Route A on the stage plan.',
      notice: 'The mic line hugs the feeder for most of the run.',
      why: 'Long, close parallel runs couple the most.',
      target: { control: 'card', value: 'l09_card_parallel' },
      showMe: false,
    },
    {
      id: 'tap_route_c',
      anchor: 'ge.09.plan',
      do: 'Tap Route C.',
      notice: 'The cable meets the feeder once, near a right angle, then moves away.',
      why: 'A short crossing exposes very little cable.',
      target: { control: 'card', value: 'l09_card_crossing' },
      showMe: false,
    },
    {
      id: 'tap_route_d',
      anchor: 'ge.09.plan',
      do: 'Tap Route D.',
      notice: 'The route passes right beside the dimmer rack\'s transformer.',
      why: 'Transformers make strong low-frequency magnetic fields that a shield does not stop.',
      target: { control: 'card', value: 'l09_card_transformer' },
      showMe: false,
    },
    {
      id: 'see_route_list',
      anchor: 'ge.09.list',
      do: 'Look at the list below the plan.',
      notice: 'Every route is also there as a button.',
      why: 'You can choose any route without dragging.',
    },
    {
      id: 'open_no_route',
      anchor: ['ge.09.list', 'ge.09.card'],
      do: 'Open "No allowed route".',
      notice: 'The answer is to escalate, not to force a route.',
      why: 'Venue rules and approved designs decide shared pathways.',
      target: { control: 'card', value: 'l09_card_no_route' },
      showMe: false,
    },
  ],
};
