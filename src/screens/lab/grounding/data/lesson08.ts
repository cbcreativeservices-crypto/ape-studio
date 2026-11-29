/**
 * Grounding & Electrical Fundamentals — Lesson 8: ground loops and signal
 * isolation (spec §11). Pure data, no React.
 *
 * Five scenario tap keys over one illustrative model (healthy loop, susceptible
 * input, line-level isolator with both PE retained, second signal path, RF).
 * PE, the signal pair and the shield are separate conductors in the drawing.
 * No control removes safety ground.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_08: LessonDef = {
  id: 'l08_ground_loops',
  num: 8,
  title: 'Ground loops and signal isolation',
  purpose:
    'Connected gear often forms more than one conductive path between devices. Sometimes that makes hum; often it makes nothing you can hear. This lesson separates noise from hazard so you fix the right thing.',
  points: [
    'A ground loop is two or more conductive paths between the same pieces of gear. A loop alone does not prove there is noise, and it does not prove the electrical installation has a problem.',
    'Small voltage differences between earth points, and magnetic fields from nearby power, can push current around a loop. Depending on the shield, the cable and the gear design, some of that current can become hum.',
    'Balanced connections lower the risk but are not magic. USB, laptop chargers, racks, network cables and other links can each add a path, so removing one signal path may leave others in place.',
    'When no electrical hazard is found, the fix goes in the signal path: a purpose-built isolator matched to the signal, with protective earth (PE) intact on every Class I device.',
    'A shock or tingle overrides all audio troubleshooting. A quiet system is not proof that it is free of electrical hazards.',
  ],
  figure: {
    caption:
      'A mixer and a powered speaker, each on its own earthed power cord, joined by a balanced cable. PE, the signal pair and the shield are drawn as separate conductors, and the loop path is traced with arrows. An illustrative model, not measurements.',
    key: [
      'Mixer',
      'Powered speaker',
      'PE — protective earth (each power cord)',
      'Signal pair',
      'Shield',
      'Loop path (arrows)',
      'Line-level isolator (scenario 3)',
      'Laptop on its charger — second path (scenario 4)',
      'Radio transmitter (scenario 5)',
      'Modeled noise meter',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l08_sim',
    intro:
      'Tap a scenario to see the paths and the modeled noise. This is a simplified model to show ideas, not measurements of real gear.',
    states: [
      {
        id: 's1_healthy',
        label: 'Healthy balanced system',
        caption:
          'The loop is there (PE on both cords plus the cable shield), but the balanced link rejects it. Modeled noise: negligible. A loop on its own is not a fault.',
      },
      {
        id: 's2_susceptible',
        label: 'Susceptible system',
        caption:
          'Same loop, but a legacy input lets shield current into the audio. Modeled hum: audible, at 60 Hz (50 Hz in 230 V / 50 Hz regions) and its harmonics. There is still no sign of an electrical hazard.',
      },
      {
        id: 's3_isolator',
        label: 'Purpose-built line-level isolator',
        caption:
          'An isolator matched to line level breaks the conductive signal path between the two devices. Both PE connections stay in place. Modeled hum: drops away. An isolator must match the signal level, bandwidth, impedance and phantom needs.',
      },
      {
        id: 's4_second_path',
        label: 'Second signal path',
        caption:
          'A USB link from a laptop on its charger adds another path to the mixer. The isolator breaks one path; the other remains. Modeled hum: lower but still there, from a residual loop.',
      },
      {
        id: 's5_rf',
        label: 'Radio interference',
        caption:
          'A nearby transmitter causes buzz or chatter. This is radio pickup, not a loop, so the isolator does not automatically fix it. Modeled noise: unchanged by isolation.',
      },
    ],
    controls: [
      {
        id: 'scenario',
        label: 'SCENARIO',
        note: 'Tap keys, one per scenario. No control here takes away protective earth.',
      },
      {
        id: 'paths',
        label: 'SHOW PATHS',
        note: 'Tap key: off / loop path highlighted.',
      },
    ],
  },
  checks: [
    {
      id: 'l08_q1',
      prompt: 'A system has a ground loop on paper, but it is silent. What does that tell you on its own?',
      choices: [
        {
          id: 'a_hazard',
          text: 'It is a hidden hazard that must be broken right away',
          why: 'A loop alone is not proof of a hazard. Many healthy balanced systems have loops and work quietly.',
        },
        {
          id: 'b_checked',
          text: 'The electrical installation has been checked and passes',
          why: 'Quiet operation is not proof of anything about the electrical installation. Only a qualified check can tell you that.',
        },
        {
          id: 'c_nothing',
          text: 'Nothing about noise or hazard; a loop is not a fault by itself',
          why: 'Right. A loop is a clue to keep in mind, not a verdict. Leave the protective earth alone either way.',
        },
      ],
      correctId: 'c_nothing',
    },
    {
      id: 'l08_q2',
      prompt: 'During a hum hunt, the bass player says the strings tingle when their lips touch the mic. What comes first?',
      choices: [
        {
          id: 'a_stop',
          text: 'Stop the audio work, keep people from touching the gear, and get the designated responsible person',
          why: 'Right. A tingle can mean hazardous voltage. It overrides all audio troubleshooting.',
        },
        {
          id: 'b_isolator',
          text: 'Add a signal isolator, since the hum and the tingle are probably the same loop',
          why: 'A tingle is a possible electrical hazard, not a noise problem. Isolation is only for systems with no identified hazard.',
        },
        {
          id: 'c_finish',
          text: 'Finish the soundcheck first, then report it',
          why: 'Carrying on keeps people in contact with gear that may be energized. A soundcheck never outranks a shock report.',
        },
      ],
      correctId: 'a_stop',
    },
    {
      id: 'l08_q3',
      prompt: 'Hum is audible and the hazard check found nothing. Which approach fits?',
      choices: [
        {
          id: 'a_outlet',
          text: 'Plug one device into a different outlet across the room',
          why: 'Not a universal fix. A distant outlet may even sit on a different circuit with a larger difference. A common, verified power distribution can help where capacity and venue rules allow, but it is not a cure-all.',
        },
        {
          id: 'b_rod',
          text: 'Add an extra ground rod for the stage gear',
          why: 'An extra earth rod is installation work for qualified people, not an audio fix, and it can make earth-point differences worse.',
        },
        {
          id: 'c_conditioner',
          text: 'A power conditioner, which removes ground loops',
          why: 'A power conditioner is not a universal fix and does not, as a rule, break a loop in the signal path.',
        },
        {
          id: 'd_isolator',
          text: 'A purpose-built isolator matched to the signal, with PE intact on every device',
          why: 'Right. It works on the signal path and leaves every protective earth connection in place.',
        },
      ],
      correctId: 'd_isolator',
    },
  ],
  checkUnit: 'l08_check',
  takeaway:
    'Treat a ground loop as a clue, not a verdict. Check for hazards first, then fix noise in the signal path, never in the protective earth.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Ground loop', 'Equipment Grounding Conductor', 'Balanced line', 'Common-mode rejection', 'Hum', 'RF interference', 'Direct box'],
  details: [
    {
      title: 'Why the outlet does not decide it',
      body: [
        'Plugging gear into a common, verified power distribution can lower the voltage differences between earth points, where capacity and venue rules allow. It is not a rule that everything must share one outlet or one circuit.',
        'Unrelated outlets, extra earth rods and power conditioners are not universal fixes. A cheater plug is never acceptable, because it leaves out protective earth.',
      ],
    },
    {
      title: 'Choosing an isolator',
      body: [
        'Match the isolator to the signal level, bandwidth, impedance and phantom needs. A line-level isolator on a mic line can fail to work or block phantom power.',
        'An active DI isolates its two sides only if its design supports it. Read its manual.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ge.08.drawing',
      says: 'A mixer and a powered speaker, each on its own power cord with PE, joined by a balanced cable. PE, the signal pair and the shield are drawn as separate lines.',
    },
    {
      id: 't_key',
      anchor: 'ge.08.key',
      says: 'The key names both devices, PE, the signal pair, the shield, the loop path and the parts used in later scenarios.',
    },
    {
      id: 't_scenario',
      anchor: 'ge.08.scenario',
      says: 'SCENARIO has one tap key per scenario. No control here takes away protective earth.',
    },
    {
      id: 't_paths',
      anchor: 'ge.08.paths',
      says: 'SHOW PATHS turns the highlighted loop path on or off.',
    },
    {
      id: 't_meter',
      anchor: 'ge.08.meter',
      says: 'The noise meter shows modeled noise. It is a simplified model to show ideas, not measurements of real gear.',
    },
    {
      id: 't_checks',
      anchor: 'ge.08.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['drawing', 'key', 'scenario', 'paths', 'meter'],
  walkthrough: [
    {
      id: 'tap_healthy',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap "Healthy balanced system".',
      notice: 'The loop arrows are drawn, but the noise meter barely moves.',
      why: 'A loop is not automatically noise.',
      target: { control: 'scenario', value: 's1_healthy' },
    },
    {
      id: 'tap_susceptible',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap "Susceptible system".',
      notice: 'Same loop, now with audible modeled hum.',
      why: 'The gear design decides how much loop current becomes noise.',
      target: { control: 'scenario', value: 's2_susceptible' },
    },
    {
      id: 'tap_isolator',
      anchor: ['ge.08.scenario', 'ge.08.drawing'],
      do: 'Tap "Purpose-built line-level isolator".',
      notice: 'Both PE lines stay drawn; only the signal-side path breaks.',
      why: 'Isolation works on the signal path and leaves protective earth alone.',
      target: { control: 'scenario', value: 's3_isolator' },
    },
    {
      id: 'tap_second_path',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap "Second signal path".',
      notice: 'The hum drops but does not go away.',
      why: 'Every link between devices can add its own path.',
      target: { control: 'scenario', value: 's4_second_path' },
    },
    {
      id: 'tap_radio',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap "Radio interference".',
      notice: 'The isolator leaves this noise unchanged.',
      why: 'A different cause needs a different fix.',
      target: { control: 'scenario', value: 's5_rf' },
    },
  ],
};
