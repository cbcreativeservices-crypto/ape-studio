/**
 * Grounding & Electrical Fundamentals — Lesson 7: shields, chassis, signal
 * isolation and phantom power (spec §10). Pure data, no React.
 *
 * Teaches the baseline (continuous shield on pin 1 at both ends), the labeled
 * legacy exception (one-end shield), transformer isolation with PE intact on
 * each Class I device, and the phantom path (+48 V nominal on pins 2 and 3
 * through matched resistors, DC return on pin 1). Any choice proposing PE
 * removal is wrong and its why calls it a safety-critical failure.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_07: LessonDef = {
  id: 'l07_shields_phantom',
  num: 7,
  title: 'Shields, chassis, signal isolation and phantom power',
  purpose:
    'A cable shield has one standard way to connect, a few documented exceptions, and a job in carrying phantom power. Knowing the baseline keeps you from "fixing" noise in ways that create new problems.',
  points: [
    'Standard balanced cable: the shield runs the whole length and connects to pin 1 at both ends. Well-designed gear takes pin 1 straight to its chassis where the cable enters.',
    'The shield is not the signal. The twisted signal pair on pins 2 and 3 carries the audio. Pin 1 is also not the connector shell: the metal shell is a separate part, and whether it connects to anything depends on the cable and gear design.',
    'A shield connected at one end only is a documented legacy exception for certain line-level setups. It is not the default, it is not guaranteed to help, and it can leave the line more open to radio interference.',
    'A purpose-built isolation transformer separates the two sides of a signal connection. Each Class I device keeps its own protective earth (PE). PE is never lifted anywhere: not at a plug, adapter, power strip, cord or device.',
    'Phantom power puts a nominal +48 V on pins 2 and 3, each through a matched resistor, with the DC return on pin 1. A break in pin 1 cuts the power. An ordinary isolation transformer does not pass phantom through to the mic side.',
  ],
  figure: {
    caption:
      'Three shield setups (A, B and C) and three phantom power views, drawn as conceptual paths, not wiring instructions. Each device shows its power cord with PE. Every XLR connector is viewed from its mating face (the end that plugs in).',
    key: [
      'Pin 1 — shield',
      'Pin 2 — positive (non-inverting)',
      'Pin 3 — negative (inverting)',
      'Signal pair',
      'Shield',
      'Connector shell (separate from pin 1)',
      'Chassis',
      'PE — protective earth',
      'Open shield end (setup B only)',
      'Transformer primary',
      'Transformer secondary',
      '+48 V phantom feed',
      'Matched feed resistors',
      'DC return on pin 1',
    ],
  },
  interaction: {
    kind: 'compare',
    unit: 'l07_configs',
    intro:
      'Tap each setup to compare it. A is the standard. B and C are special cases with clear limits. Then tap the three phantom views to follow the power path.',
    states: [
      {
        id: 'a_standard',
        label: 'A · Standard: shield at both ends',
        caption:
          'The shield is continuous and connects to pin 1 at both ends. Each device takes pin 1 to its chassis at the connector. The signal pair carries the audio, and both devices keep PE on their power cords.',
      },
      {
        id: 'b_one_end',
        label: 'B · Exception: shield at one end',
        caption:
          'A documented legacy line-level setup: the shield connects at one end and is left open at the other (drawn open). The signal pair is intact. This is an exception, not the default. It is not guaranteed to lower noise, and it can let in more radio interference. It is not a routine fix to make yourself.',
      },
      {
        id: 'c_transformer',
        label: 'C · Transformer-isolated signal',
        caption:
          'A purpose-built isolation transformer passes audio from its primary winding to its secondary winding with no wire joining the two sides. Each side has its own shield and reference, and each Class I device keeps its PE intact.',
      },
      {
        id: 'p_normal',
        label: 'Phantom · Mic powered',
        caption:
          'A nominal +48 V reaches pins 2 and 3 through matched feed resistors, and the DC current returns on pin 1. Both signal pins sit at the same DC voltage, so the audio difference between them is unaffected. The mic works.',
      },
      {
        id: 'p_open_pin1',
        label: 'Phantom · Pin 1 open',
        caption:
          'This cable has a break in pin 1, so phantom has no DC return. The mic gets no power and stays silent or sounds wrong. The answer is a known-good cable and the mic maker\'s procedure.',
      },
      {
        id: 'p_transformer',
        label: 'Phantom · Through a transformer',
        caption:
          'An ordinary isolation transformer passes audio but blocks DC. Phantom from the mixer reaches the transformer and stops there, so a mic on the far side gets no power.',
      },
    ],
  },
  checks: [
    {
      id: 'l07_q1',
      prompt: 'You are cabling a stage with ordinary balanced XLR mic and line cables. How should each shield connect?',
      choices: [
        {
          id: 'a_both',
          text: 'Continuous shield, connected to pin 1 at both ends',
          why: 'Right. This is the standard for portable balanced cable. It gives the shield a path to the chassis at both devices and the best protection from interference.',
        },
        {
          id: 'b_one',
          text: 'Shield connected at one end only, on every cable',
          why: 'One-end shields are a documented exception for certain legacy line-level setups. They are not the default, not guaranteed to help, and can let in radio interference.',
        },
        {
          id: 'c_shell',
          text: 'Shield connected to the connector shell instead of pin 1',
          why: 'Pin 1 is the designated shield contact. The shell is a separate part, and whether it connects to anything depends on the design, not a universal rule.',
        },
      ],
      correctId: 'a_both',
    },
    {
      id: 'l07_q2',
      prompt:
        'A laptop feeds a mixer over an unbalanced cable, and the mixer feeds a powered speaker. You hear hum. A hazard check found no shock, heat, damage or tripping. Which remedy fits?',
      choices: [
        {
          id: 'a_isolator',
          text: 'A purpose-built signal isolator matched to the signal, with PE intact on every device',
          why: 'Right. It breaks the signal-side loop path while each device keeps its protective earth. Match it to the signal level and read the manual, because isolators and ground-lift switches behave differently by model.',
        },
        {
          id: 'b_adapter',
          text: 'An adapter on the speaker\'s power plug that leaves out the earth pin',
          why: 'Safety-critical failure. Taking away protective earth leaves no fault path, so a fault could make the speaker\'s metal parts live. Noise never justifies it.',
        },
        {
          id: 'c_open_unbal',
          text: 'An unbalanced cable with its shield left open at one end',
          why: 'On an unbalanced cable the shield is the signal return. Leaving it open breaks the audio path and usually makes noise worse.',
        },
      ],
      correctId: 'a_isolator',
    },
    {
      id: 'l07_q3',
      prompt: 'A condenser mic needs phantom power. It works on one cable but not on another. What is the most likely difference?',
      choices: [
        {
          id: 'a_shell',
          text: 'The failing cable\'s connector shell is not connected',
          why: 'Phantom returns on pin 1, not on the shell. The shell is a separate part.',
        },
        {
          id: 'b_pin1',
          text: 'The failing cable has a break in pin 1, so phantom has no DC return',
          why: 'Right. Phantom needs pins 2 and 3 for the feed and pin 1 for the return. Swap in a known-good cable.',
        },
        {
          id: 'c_voltage',
          text: 'The failing cable needs a higher phantom voltage',
          why: 'The mixer supplies a nominal +48 V, and a cable does not change what the mic needs. A cable fault is the likely cause.',
        },
      ],
      correctId: 'b_pin1',
    },
  ],
  checkUnit: 'l07_check',
  takeaway:
    'Shield on pin 1 at both ends is the standard. Exceptions are labeled and limited. Isolation happens in the signal path, and protective earth stays connected on every device.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['shield', 'XLR Connector', 'Pin 1 Problem', 'Phantom Power', 'Direct box', 'Chassis Ground', 'Equipment Grounding Conductor'],
  details: [
    {
      title: 'The "pin 1 problem"',
      body: [
        'In well-designed gear, pin 1 goes straight to the metal chassis where the cable enters. In some gear, the shield is routed through the audio circuit board first. Current on the shield can then leak into the audio as hum or buzz.',
        'This is a design issue inside the equipment. It is a job for the maker or a qualified service technician, never a reason to open gear or rewire cables.',
      ],
    },
    {
      title: 'Passive and active DI boxes',
      body: [
        'A passive DI uses a transformer and needs no power. An active DI uses electronics, and many are powered by phantom from the mixer.',
        'Whether a DI isolates its two sides, what its ground-lift switch does, and how it handles phantom all vary by design. Follow its manual. A ground-lift switch on a DI works on the signal side; protective earth is never part of it.',
      ],
    },
    {
      title: 'Patching with phantom power',
      body: [
        'Mute the channel and follow the maker\'s order when you connect gear or switch phantom on or off. A sudden pop can harm speakers and hearing.',
        'Do not assume every ribbon mic, unbalanced input or adapter tolerates phantom. Check the manual before you switch it on.',
      ],
    },
  ],
  tour: [
    {
      id: 't_drawing',
      anchor: 'ge.07.drawing',
      says: 'Each setup is drawn as a conceptual path, not wiring instructions. Every XLR connector is seen from its mating face, the end that plugs in.',
    },
    {
      id: 't_key',
      anchor: 'ge.07.key',
      says: 'The key names the three XLR pins, the shield, the connector shell, the chassis, PE, the transformer windings and the phantom parts.',
    },
    {
      id: 't_config',
      anchor: 'ge.07.config',
      says: 'Tap A, B or C to compare the shield setups. A is the standard; B and C are special cases with clear limits.',
    },
    {
      id: 't_phantom',
      anchor: 'ge.07.phantom',
      says: 'The three phantom views follow the power path to the mic.',
    },
    {
      id: 't_caption',
      anchor: 'ge.07.caption',
      says: 'The words under the drawing say what each setup or view shows.',
    },
    {
      id: 't_checks',
      anchor: 'ge.07.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['drawing', 'key', 'config', 'phantom', 'caption'],
  walkthrough: [
    {
      id: 'tap_a_standard',
      anchor: ['ge.07.config', 'ge.07.drawing'],
      do: 'Tap A, the standard setup.',
      notice: 'The shield connects to pin 1 at both ends, and each device sends pin 1 to its chassis.',
      why: 'This is the baseline every other setup is compared against.',
      target: { control: 'config', value: 'a_standard' },
    },
    {
      id: 'tap_b_one_end',
      anchor: ['ge.07.config', 'ge.07.drawing'],
      do: 'Tap B.',
      notice: 'The open shield end is drawn and labeled as an exception.',
      why: 'A one-end shield is for specific documented cases, not a general cure for noise.',
      target: { control: 'config', value: 'b_one_end' },
    },
    {
      id: 'tap_c_transformer',
      anchor: ['ge.07.config', 'ge.07.drawing'],
      do: 'Tap C.',
      notice: 'The primary and secondary windings are separate, and PE stays on both power cords.',
      why: 'Isolation happens in the signal path, never in the protective earth.',
      target: { control: 'config', value: 'c_transformer' },
    },
    {
      id: 'tap_phantom_pin1_open',
      anchor: ['ge.07.phantom', 'ge.07.drawing'],
      do: 'Tap "Phantom · Pin 1 open".',
      notice: 'The DC return is gone, and the mic loses power.',
      why: 'Pin 1 is part of the phantom circuit, not just the shield.',
      target: { control: 'config', value: 'p_open_pin1' },
    },
    {
      id: 'read_key',
      anchor: 'ge.07.key',
      do: 'Read the key.',
      notice: 'Pin 1 and the connector shell are listed as separate items.',
      why: 'They are different parts, and mixing them up leads to wrong cable choices.',
    },
  ],
};
