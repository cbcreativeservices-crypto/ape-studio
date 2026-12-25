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
    'Power cables carrying current, motors, dimmers, LED drivers, transformers, switching power supplies and radio transmitters all create electric and magnetic fields around them, and those fields can leak into nearby audio cables (this is called coupling).',
    'Coupling happens three ways: through electric fields from a nearby voltage (capacitive coupling), through magnetic fields from a nearby current (inductive coupling), and through radio waves. Low-level and high-impedance signals, like those from mics and passive guitars, pick up the most.',
    'Twisting the two signal wires together makes both pick up almost the same magnetic interference, so a balanced input can cancel it. A shield mainly blocks electric fields and radio. A shield alone does not stop low-frequency magnetic pickup. Against magnetic pickup, distance and twisting do more than a shield.',
    'Keep signal and power apart where practical and avoid long, close parallel runs. When they must meet, a short crossing near a right angle is usually better. No single spacing distance works everywhere.',
    'Permanent installations need an approved design that meets the rules for separation, pathways and fire rating. Nothing in this lesson gives permission to run audio cables together with power in an enclosed wiring channel (a raceway) or an open cable tray.',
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
        title: 'Route A: along the lighting feeder',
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
            text: 'No risk: the mic cable is shielded against anything that runs near it',
            why: 'A shield helps with electric fields and radio, but it does little against low-frequency magnetic fields from a feeder carrying current.',
          },
          {
            id: 'c_bundle',
            text: 'Lower risk: tie the two together neatly along the whole run',
            why: 'Tying them together keeps them close for the whole run, which is the worst case for coupling.',
          },
        ],
        correctId: 'a_change',
      },
      {
        id: 'l09_card_separate',
        title: 'Route B: a separate path',
        details: [
          'The mic line takes its own path along the far side of the stage, away from power.',
          'It is a little longer and stays clear of walkways.',
        ],
        choices: [
          {
            id: 'a_longer',
            text: 'Higher risk: a longer cable always means more hum, whatever it runs beside',
            why: 'For a balanced mic line, a modest extra length is usually far less of a problem than running beside power.',
          },
          {
            id: 'b_lower',
            text: 'Lower risk: distance from power usually matters more than a little extra length',
            why: 'Right. Fields weaken with distance, so a separate path usually picks up much less.',
          },
          {
            id: 'c_same',
            text: 'No difference: routing does not affect noise on a shielded mic line',
            why: 'Routing is one of the biggest factors in interference pickup. Distance from strong sources matters.',
          },
        ],
        correctId: 'b_lower',
      },
      {
        id: 'l09_card_crossing',
        title: 'Route C: one short crossing',
        details: [
          'Route C goes straight toward the mixer and crosses the lighting feeder once.',
          'The route crosses the feeder near a right angle, then moves away from it.',
        ],
        choices: [
          {
            id: 'a_never',
            text: 'Not allowed: signal cables must never cross a power cable at any point',
            why: 'There is no universal rule against crossing. When the two must meet, a brief crossing near a right angle is the usual choice. Venue rules and physical cable protection still apply.',
          },
          {
            id: 'b_cancel',
            text: 'Perfect: a crossing at a right angle cancels all interference from the feeder',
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
        title: 'Route D: beside the dimmer rack',
        details: [
          'This short path runs right alongside a dimmer rack with a large transformer.',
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
            text: 'Fine: a heavy shield on the cable blocks the field from the rack',
            why: 'A shield does little against low-frequency magnetic fields. Distance does much more.',
          },
          {
            id: 'c_short',
            text: 'Fine: a short path always picks up the least noise',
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
            why: 'Right. The DI suits the guitar’s high impedance, the balanced line rejects much of the pickup, and separation helps with the rest.',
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
            text: 'Stop and ask the venue’s responsible person for an approved route',
            why: 'Right. When there is no allowed route, escalate rather than force one.',
          },
          {
            id: 'b_force',
            text: 'Run it in the tray anyway, just for tonight, and take it out after the show',
            why: 'This breaks the venue’s rules. Shared pathways need an approved design, and the audio would pick up more noise too.',
          },
          {
            id: 'c_outside',
            text: 'Tape it to the outside of the tray instead, since the rule is about the inside',
            why: 'It is still a long, close parallel run, and it works around the venue’s rules instead of following them.',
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
          'Which of the two needs attention?',
        ],
        choices: [
          {
            id: 'a_audio',
            text: 'The coiled audio cable: coils always create hum, so it must be laid out straight along its whole length before the show',
            why: 'That is a myth. A neatly coiled audio cable does not, by itself, create hum.',
          },
          {
            id: 'b_reel',
            text: 'The power reel: under heavy load a wound-up reel can overheat, so follow its maker’s limits for coiled and fully unwound use',
            why: 'Right. This is a heat issue, not a noise issue. A reel’s rating often drops when it is left coiled.',
          },
          {
            id: 'c_neither',
            text: 'Neither matters; a coiled cable carries current exactly like a straight one, so the reel is fine at any load',
            why: 'A heavily loaded power reel left coiled can overheat. Its maker’s ratings matter.',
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
          why: 'Both matter. A long, close run beside the feeder picks up the most, and a crossing near a right angle picks up far less.',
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
          text: 'No. Balanced lines reject all interference, so they can run anywhere',
          why: 'Rejection depends on how well the source, cable and receiver are balanced, and it is never perfect.',
        },
        {
          id: 'c_power',
          text: 'Only for the power cable’s sake; the balanced audio is already protected',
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
          text: 'The crew, using the same choices as a one-night show, since the gear is the same',
          why: 'Temporary choices do not carry over to fixed wiring. Permanent runs need an approved design.',
        },
        {
          id: 'b_shortest',
          text: 'Whoever installs it, choosing the shortest path to save cable and time',
          why: 'Shortest is not the rule. Permanent wiring must meet separation, pathway and fire-rating requirements.',
        },
        {
          id: 'c_design',
          text: 'An approved design that meets the rules for separation, pathways and fire rating',
          why: 'Right. Fixed wiring needs an approved design that follows the rules, not choices made on the day.',
        },
      ],
      correctId: 'c_design',
    },
  ],
  checkUnit: 'l09_check',
  takeaway:
    'Choose a route that keeps interference out of the signal and keeps cables out of people’s way: keep distance from power, keep parallel runs short, cross near a right angle, and escalate when there is no allowed route.',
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
      says: 'A top-down view of a stage and its equipment rack. Each route for the mic line has its own lane, and the risk is described in words only.',
    },
    {
      id: 't_key',
      anchor: 'ge.09.key',
      says: 'The key names the mic line, the lighting feeder (the cable that powers the lights), the dimmer rack, the power reel, the four routes and the risk label.',
    },
    {
      id: 't_list',
      anchor: 'ge.09.list',
      says: 'The ROUTES list has one button for each card: Routes A to D, the long line from the stage, “No allowed route” and the coiled power reel.',
    },
    {
      id: 't_card',
      anchor: 'ge.09.card',
      says: 'An open card asks what you expect and what you would do. The reason appears after you choose.',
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
      do: 'Tap A on the stage plan.',
      notice: 'Route A runs right beside the lighting feeder for most of the stage width.',
      why: 'A long, close run beside a power cable picks up the most interference, which is heard as hum or buzz.',
      target: { control: 'card', value: 'l09_card_parallel' },
      showMe: false,
    },
    {
      id: 'tap_route_c',
      anchor: 'ge.09.plan',
      do: 'Tap C on the stage plan.',
      notice: 'Route C meets the feeder once, near a right angle, then moves away from it.',
      why: 'A short crossing puts very little cable near the feeder, so very little interference gets in.',
      target: { control: 'card', value: 'l09_card_crossing' },
      showMe: false,
    },
    {
      id: 'tap_route_d',
      anchor: 'ge.09.plan',
      do: 'Tap D on the stage plan.',
      notice: 'Route D passes right beside the dimmer rack and its transformer.',
      why: 'A transformer makes a strong low-frequency magnetic field. A cable shield does little to stop it. Distance does much more.',
      target: { control: 'card', value: 'l09_card_transformer' },
      showMe: false,
    },
    {
      id: 'open_balance',
      anchor: ['ge.09.list', 'ge.09.card'],
      do: 'In the ROUTES list, open “A long line from the stage: balanced or unbalanced?”.',
      notice: 'The card compares one long unbalanced instrument cable with a DI (direct injection) box and a balanced mic line.',
      why: 'A long unbalanced line picks up interference easily. A balanced line rejects much of it, and distance from power helps with the rest.',
      target: { control: 'card', value: 'l09_card_balance' },
      showMe: false,
    },
    {
      id: 'open_no_route',
      anchor: ['ge.09.list', 'ge.09.card'],
      do: 'In the ROUTES list, open “No allowed route”.',
      notice: 'The only open path is a tray that carries power, and the venue’s rules do not allow audio cables in it.',
      why: 'When no route is allowed, the answer is to stop and ask the venue’s responsible person. Never force a route.',
      target: { control: 'card', value: 'l09_card_no_route' },
      showMe: false,
    },
  ],
};
