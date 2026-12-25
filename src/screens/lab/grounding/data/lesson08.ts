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
    'Small voltage differences between ground points, and magnetic fields from nearby power, can push current around a loop. Depending on the shield, the cable and the gear design, some of that current can become hum.',
    'Balanced connections lower the risk, but they do not remove it. USB, laptop chargers, racks, network cables and other links can each add a path, so removing one signal path may leave others in place.',
    'When no electrical hazard is found, the fix goes in the signal path: a purpose-built isolator matched to the signal, with protective earth (PE) intact on every Class I device.',
    'A shock or tingle overrides all audio troubleshooting. A quiet system can still have an electrical hazard.',
  ],
  figure: {
    caption:
      'A mixer and a powered speaker, each on its own grounded power cord, joined by a balanced cable. PE, the signal pair and the shield are drawn as separate conductors, and the loop path is traced with arrows. An illustrative model, not measurements.',
    key: [
      'Mixer',
      'Powered speaker',
      'PE — protective earth (each power cord)',
      'Signal pair',
      'Shield',
      'Loop path (arrows)',
      'Line-level isolator',
      'Laptop on its charger — second path',
      'Radio transmitter',
      'Modeled noise meter',
      'Audio circuit (pin 1 runs into it on an older input)',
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
          'The loop is there (PE on both cords plus the cable shield), but the balanced input rejects the noise that the loop current could cause. Modeled noise: negligible. A loop on its own is not a fault.',
      },
      {
        id: 's2_susceptible',
        label: 'Susceptible system',
        caption:
          'Same loop, but an older input design sends pin 1 through its audio circuit instead of straight to the chassis (the “pin 1 problem”), so shield current gets into the audio. The drawing shows pin 1 running into the AUDIO CIRCUIT box inside the powered speaker. On “Healthy balanced system” pin 1 goes straight to the chassis. Modeled hum: audible, at 60 Hz (50 Hz in 230 V / 50 Hz regions) and its harmonics, which are copies of the hum at 2, 3, 4 and more times that frequency. There is still no sign of an electrical hazard.',
      },
      {
        id: 's3_isolator',
        label: 'Purpose-built line-level isolator',
        caption:
          'An isolator matched to line level breaks the conductive signal path between the two devices. Both PE connections stay in place. Modeled hum: negligible. An isolator must match the signal level, bandwidth, impedance and phantom needs.',
      },
      {
        id: 's4_second_path',
        label: 'Second signal path',
        caption:
          'A USB link from a laptop on its charger adds another path to the mixer. The isolator breaks one path; the other remains. Modeled hum: lower than on “Susceptible system” but still there, because one loop remains.',
      },
      {
        id: 's5_rf',
        label: 'Radio interference',
        caption:
          'A nearby transmitter causes buzz or chatter. This is radio pickup, not a loop, so the isolator does not automatically fix it. Modeled noise: radio buzz, which the isolator does not lower.',
      },
    ],
    controls: [
      {
        id: 'scenario',
        label: 'SCENARIO',
        note: 'Tap to pick one of the five scenarios. No control here takes away protective earth.',
      },
      {
        id: 'paths',
        label: 'SHOW PATHS',
        note: 'Tap to turn the arrows along the loop path on or off.',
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
          text: 'A hidden hazard is present; the loop must be broken right away',
          why: 'A loop alone is not proof of a hazard. Many healthy balanced systems have loops and work quietly.',
        },
        {
          id: 'b_checked',
          text: 'The electrical installation must be in good order, since the system is silent',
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
      prompt: 'During a hum hunt, the bass player feels a tingle on their lips when they touch the mic while holding the strings. What comes first?',
      choices: [
        {
          id: 'a_stop',
          text: 'Stop the audio work, keep people off the gear, and get the designated responsible person',
          why: 'Right. A tingle can mean hazardous voltage. It overrides all audio troubleshooting.',
        },
        {
          id: 'b_isolator',
          text: 'Add a signal isolator, since the hum and the tingle are probably the same loop',
          why: 'A tingle is a possible electrical hazard, not a noise problem. Isolation is only for systems with no identified hazard.',
          dangerous: true,
        },
        {
          id: 'c_finish',
          text: 'Finish the soundcheck first, then report it, since a tingle is not a real shock',
          why: 'Carrying on keeps people in contact with gear that may be live. A soundcheck never outranks a shock report.',
          dangerous: true,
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
          text: 'Plug one device into a different outlet across the room, to give it its own ground',
          why: 'Not a universal fix. A distant outlet may even sit on a different circuit with a larger voltage difference between its ground and the other device’s ground. Running the gear from one shared power distribution system that has been checked can help, where capacity and venue rules allow.',
        },
        {
          id: 'b_rod',
          text: 'Add an extra ground rod for the stage gear, so the hum has somewhere to go',
          why: 'An extra ground rod is installation work for qualified people, not an audio fix, and it can make ground-point differences worse.',
        },
        {
          id: 'c_conditioner',
          text: 'A power conditioner on the mixer, which removes ground loops from the system',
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
      title: 'Why changing outlets is not a sure fix',
      body: [
        'Plugging all the gear into one shared power distribution system that has been checked can lower the voltage differences between ground points, where capacity and venue rules allow. It is not a rule that everything must share one outlet or one circuit.',
        'Different outlets, extra ground rods and power conditioners are not universal fixes. A cheater plug, an adapter that leaves out the ground pin, is never acceptable, because it removes protective earth.',
      ],
    },
    {
      title: 'Choosing an isolator',
      body: [
        'Match the isolator to the signal level, bandwidth, impedance and phantom needs. A line-level isolator on a mic line may not work, or it may block phantom power.',
        'An active DI isolates its two sides only if its design supports it. Read its manual.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ge.08.drawing',
      says: 'A mixer and a powered speaker, each on its own power cord with PE (protective earth), joined by a balanced cable. PE, the signal pair and the shield are drawn as separate lines.',
    },
    {
      id: 't_key',
      anchor: 'ge.08.key',
      says: 'The key names both devices, PE, the signal pair, the shield, the loop path and the parts that later scenarios add.',
    },
    {
      id: 't_scenario',
      anchor: 'ge.08.scenario',
      says: 'SCENARIO holds five setups of one sound system. No control on this page takes away protective earth.',
    },
    {
      id: 't_paths',
      anchor: 'ge.08.paths',
      says: 'SHOW PATHS turns the arrows along the loop path on or off.',
    },
    {
      id: 't_meter',
      anchor: 'ge.08.meter',
      says: 'The noise meter shows modeled noise: how much hum or buzz would be heard. It is a simplified model, not a measurement of real gear.',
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
      do: 'Tap SCENARIO and pick “Healthy balanced system”.',
      notice: 'Arrows run around the loop, but the noise meter reads NEGLIGIBLE: no hum would be heard.',
      why: 'A loop is not a fault. A well-designed balanced input rejects the noise that loop current could cause.',
      target: { control: 'scenario', value: 's1_healthy' },
    },
    {
      id: 'tap_susceptible',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap SCENARIO and pick “Susceptible system”.',
      notice: 'Pin 1 now runs into the AUDIO CIRCUIT box, not straight to the chassis, and the noise meter reads AUDIBLE HUM: a steady low hum would be heard.',
      why: 'The design of the gear decides how much loop current becomes noise. Nothing here is a sign of an electrical hazard.',
      target: { control: 'scenario', value: 's2_susceptible' },
    },
    {
      id: 'tap_isolator',
      anchor: ['ge.08.scenario', 'ge.08.drawing'],
      do: 'Tap SCENARIO and pick “Purpose-built line-level isolator”.',
      notice: 'The isolator breaks the path along the signal cable, and the meter falls to NEGLIGIBLE. Both PE lines are still drawn.',
      why: 'The isolator works in the signal path. It leaves protective earth connected on both devices.',
      target: { control: 'scenario', value: 's3_isolator' },
    },
    {
      id: 'tap_second_path',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap SCENARIO and pick “Second signal path”.',
      notice: 'A laptop on its charger adds a new loop through its USB cable. LOOP PATHS goes from NONE to 1, and the meter rises from NEGLIGIBLE to SOME HUM REMAINS.',
      why: 'The isolator breaks only the path it sits in. Every other link between devices can add a path of its own.',
      target: { control: 'scenario', value: 's4_second_path' },
    },
    {
      id: 'tap_radio',
      anchor: ['ge.08.scenario', 'ge.08.meter'],
      do: 'Tap SCENARIO and pick “Radio interference”.',
      notice: 'The meter reads RADIO BUZZ, although the isolator is still in the signal cable.',
      why: 'This noise comes from a nearby transmitter, not from a loop. A different cause needs a different fix.',
      target: { control: 'scenario', value: 's5_rf' },
    },
  ],
};
