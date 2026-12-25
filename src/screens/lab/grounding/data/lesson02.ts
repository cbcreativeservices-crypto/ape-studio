/**
 * Grounding & Electrical Fundamentals Lab — Lesson 2, "Power sources,
 * connectors and equipment ratings" (owner spec §5; plan §4 row 2). Pure
 * data, zero React.
 *
 * Card matching: the four fictional device/supply matches from §5 (universal
 * Class I unit; 120 V-only amplifier on 230 V → reject; 12 V DC center-
 * positive 2 A device → the regulated 12 V 3 A supply with the right plug;
 * 12 V AC supply on a DC device → reject), plus reversed polarity, an
 * underrated cord, a Class II two-blade plug (correct by design), and the
 * missing ground pin on a Class I device (critical: remove from service,
 * never adapt). Full label text lives in `details` so the learner reads it.
 * Consistent with src/screens/lab/cable/data/connectors.power.ts (mains_wall,
 * iec_c13_c14, c7_c8, dc_barrel, usb_c_power records).
 */
import type { LessonDef } from '../labTypes';

export const LESSON_02: LessonDef = {
  id: 'l02_sources_ratings',
  num: 2,
  title: 'Power sources, connectors and ratings',
  purpose:
    'Before anything is plugged in, the label on the device and the label on its supply must agree. This lesson is about reading those labels, never about wiring plugs.',
  points: [
    'An AC power connection has a line (live) conductor, usually a neutral, and on grounded (Class I) equipment a protective earth (PE). Not every system has a neutral or a PE at every connector.',
    'Class II equipment is double insulated: it has two layers of insulation (or one extra-strong layer) between its live parts and anything a person can touch. It carries the square-in-a-square mark. It is designed without a ground pin, and none is ever added. A Class I device with a missing ground pin is removed from service, never adapted.',
    'Never judge voltage from plug shape. US outlets are nominally 120 V / 60 Hz; many other regions use 230 V / 50 Hz; other systems exist. A travel plug adapter changes the shape only: it does not convert voltage.',
    'A “100–240 V, 50/60 Hz” universal input still needs a correctly rated cord and plug, and equipment approved for where it is used.',
    'A DC supply must match the device’s voltage, polarity (which contact of the plug is positive and which is negative) and plug size. Its output must be DC, not AC, and it must be rated for at least the current the device needs. A regulated supply holds its voltage steady (a constant-voltage supply). Its current rating is the most current it can deliver, and the device draws only the current it needs.',
  ],
  figure: {
    caption:
      'Generic connectors drawn as their mating faces (the side that plugs in): a NEMA 5-15 grounded plug, an IEC C13 / C14 appliance coupler (the detachable power cord used on most audio gear: C13 is the end of the cord, C14 is the inlet on the gear) and a locking AC power connector, each with L, N and PE named in words. Below them, the Class II mark and a DC supply label with its polarity symbol. No terminals or wiring are shown.',
    key: [
      'L — line (live)',
      'N — neutral',
      'PE — protective earth (ground pin)',
      'NEMA 5-15 plug (US grounded, mating face)',
      'IEC C13 / C14 appliance coupler (detachable power cord and its inlet)',
      'Locking AC power connector',
      'Class II mark (square in a square, double insulated)',
      'DC polarity symbol (center pin + or −)',
      'Rating label: V, Hz, A, AC or DC',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 'l02_match',
    intro:
      'Each card shows a fictional device and what it would be plugged into. Read every line on each card (voltage, frequency, AC or DC, polarity, current and connector) before you choose. On a label, the wavy sign ~ means AC. One mismatched item is enough to reject a supply.',
    cards: [
      {
        id: 'l02_card_universal',
        title: 'Mixer with a universal input',
        details: [
          'Device label: “INPUT 100–240 V ~ 50/60 Hz 0.8 A”. Class I (grounded). IEC C14 inlet.',
          'Supply: a US wall outlet, nominal 120 V / 60 Hz, NEMA 5-15 grounded receptacle, verified by the venue.',
          'Cord offered: IEC C13 to NEMA 5-15 grounded cord, printed “10 A 125 V”. Jacket undamaged; ground pin present.',
        ],
        choices: [
          {
            id: 'a_accept',
            text: 'Compatible: the input range covers 120 V / 60 Hz, and the grounded cord is rated for it',
            why: 'Right. Every item matches: voltage and frequency are inside the input range, the cord is grounded, and 10 A is well above 0.8 A.',
          },
          {
            id: 'b_needs_240',
            text: 'Reject: a unit marked 100–240 V has to run on 240 V to work at full power',
            why: '100–240 V means the unit is designed for any nominal supply in that range, including 120 V.',
          },
          {
            id: 'c_any_country',
            text: 'Compatible, and the same cord works in any country once a simple plug adapter is fitted to it',
            why: 'A plug adapter changes the plug shape only. Each region needs a cord and plug rated and approved for it.',
          },
        ],
        correctId: 'a_accept',
      },
      {
        id: 'l02_card_amp120',
        title: '120 V-only amplifier at a 230 V venue',
        details: [
          'Device label: “AC 120 V ~ 60 Hz 4 A”. No voltage selector. Class I (grounded).',
          'Supply: the venue’s outlets, nominal 230 V / 50 Hz.',
          'Offered: a travel plug adapter so the amplifier’s plug fits the outlet.',
        ],
        choices: [
          {
            id: 'a_adapter',
            text: 'Use the travel adapter: the plug fits, and the amplifier adjusts itself to the supply',
            why: 'A travel adapter only changes the plug shape. The amplifier would receive about twice its rated voltage, with a risk of severe damage, smoke and fire.',
          },
          {
            id: 'b_reject',
            text: 'Reject: the rating does not include 230 V, and an adapter does not convert voltage',
            why: 'Right. The label says 120 V only. The answer is equipment rated for the local supply, never an adapter.',
          },
          {
            id: 'c_low_volume',
            text: 'Use it, but only at low volume for a short set, so the extra voltage has no time to do harm',
            why: 'Volume has nothing to do with the input voltage. The mismatch is there the moment it is plugged in.',
          },
        ],
        correctId: 'b_reject',
        critical: true,
      },
      {
        id: 'l02_card_dc12',
        title: '12 V DC device: pick the supply',
        details: [
          'Device label: “12 V DC 2 A”, center-positive symbol, 5.5 × 2.1 mm barrel jack.',
          'Supply A: “OUTPUT 12 V DC 1 A”, center-positive, 5.5 × 2.1 mm plug.',
          'Supply B: “OUTPUT 12 V DC 3 A, regulated”, center-positive, 5.5 × 2.1 mm plug.',
          'Supply C: “OUTPUT 15 V DC 3 A”, center-positive, 5.5 × 2.1 mm plug.',
          'Supply D: “OUTPUT 12 V DC 3 A, regulated”, center-positive, 5.5 × 2.5 mm plug.',
        ],
        choices: [
          {
            id: 'a_supply_a',
            text: 'Supply A',
            why: 'Voltage, polarity and plug match, but 1 A is less than the 2 A the device needs. Expect resets, dropouts or an overheating supply.',
          },
          {
            id: 'b_supply_b',
            text: 'Supply B',
            why: 'Right. Every item matches, and 3 A is capacity: a constant-voltage supply delivers what the device draws (about 2 A), with 1 A to spare. It does not force 3 A into the device.',
          },
          {
            id: 'c_supply_c',
            text: 'Supply C',
            why: '15 V is more than the 12 V the device is rated for. Too much voltage can damage it, even though the plug fits.',
          },
          {
            id: 'd_supply_d',
            text: 'Supply D',
            why: 'The electrical ratings match, but the plug’s inner size is 2.5 mm, not 2.1 mm. A near-fit makes poor, intermittent contact.',
          },
        ],
        correctId: 'b_supply_b',
      },
      {
        id: 'l02_card_ac_dc',
        title: 'DC device, AC-output supply',
        details: [
          'Device label: “12 V DC 1 A”, center-positive symbol.',
          'Supply label: “OUTPUT 12 V AC 1.5 A”. Same barrel size; it fits the jack.',
        ],
        choices: [
          {
            id: 'b_reject',
            text: 'Reject: the device needs DC and this supply delivers AC',
            why: 'Right. AC versus DC is one of the label items that must match, alongside voltage, polarity, current and plug size.',
          },
          {
            id: 'a_accept',
            text: 'Compatible: 12 V is 12 V, and the plug fits',
            why: 'The supply’s output is AC: it reverses direction many times a second. A DC input needs DC. A plug that fits proves nothing about what it delivers.',
          },
          {
            id: 'c_listen',
            text: 'Try it briefly and listen for problems',
            why: 'Damage can happen the instant it connects. No listening test makes a mismatched supply acceptable.',
          },
        ],
        correctId: 'b_reject',
      },
      {
        id: 'l02_card_polarity',
        title: 'Effects pedal, reversed polarity',
        details: [
          'Device label: “9 V DC 500 mA”, center-negative symbol.',
          'Supply label: “OUTPUT 9 V DC 1 A”, center-positive symbol. Same barrel size.',
        ],
        choices: [
          {
            id: 'a_accept',
            text: 'Compatible: same voltage, more than enough current, and the plug fits',
            why: 'Voltage and current are fine, but the polarity is reversed. A center-positive supply on a center-negative device can damage it immediately.',
          },
          {
            id: 'b_most_devices',
            text: 'Compatible, because most devices are center-positive anyway',
            why: 'Center-positive is common but never assumed. Many 9 V effects pedals are center-negative; the device’s own label decides.',
          },
          {
            id: 'c_reject',
            text: 'Reject: the polarity symbols do not match',
            why: 'Right. The symbol beside the device jack and the symbol on the supply must match exactly.',
          },
        ],
        correctId: 'c_reject',
      },
      {
        id: 'l02_card_cord',
        title: 'Powered subwoofer, light-duty extension cord',
        details: [
          'Device label: “120 V ~ 60 Hz 6 A”. Class I (grounded). Uses its own IEC cord.',
          'Offered: a light-duty grounded extension cord between the sub’s cord and the outlet, jacket printed “5 A 125 V”.',
          'The circuit is a verified 15 A circuit with nothing else on it.',
        ],
        choices: [
          {
            id: 'a_breaker',
            text: 'Compatible: it fits, and the 15 A breaker protects the cord',
            why: 'The breaker is sized for the building wiring, not for this light-duty cord. A 15 A breaker does not trip at 6 A, so the 5 A cord can overheat with nothing to switch the power off.',
          },
          {
            id: 'b_uncoil',
            text: 'Compatible, as long as the cord is fully uncoiled',
            why: 'Uncoiling helps a cord shed heat, but it never raises its rating above what is printed on it.',
          },
          {
            id: 'c_reject',
            text: 'Reject: the cord’s rating is below the device’s current',
            why: 'Right. Every part of the path needs a rating at or above the load; the answer is a cord rated for it.',
          },
        ],
        correctId: 'c_reject',
      },
      {
        id: 'l02_card_class2',
        title: 'Keyboard supply with two blades',
        details: [
          'Device: a keyboard power supply marked with the Class II symbol (square in a square). Label: “INPUT 100–240 V ~ 50/60 Hz 0.5 A”.',
          'Its US plug has two blades and no ground pin. Case, cord and plug are undamaged.',
          'Supply: a verified 120 V / 60 Hz outlet.',
        ],
        choices: [
          {
            id: 'a_add_ground',
            text: 'Reject: it cannot be used until a ground pin is added',
            why: 'Class II equipment is designed without protective earth. A ground pin is not needed, and no one should ever add one.',
          },
          {
            id: 'b_accept',
            text: 'Compatible: Class II equipment is designed without a ground pin',
            why: 'Right. Double insulation is its protection. The two-blade plug is correct for this device.',
          },
          {
            id: 'c_defect',
            text: 'Treat it as a defect, the same as a broken-off ground pin',
            why: 'A missing pin is a defect only on Class I equipment that was built with one. This device was built without one.',
          },
        ],
        correctId: 'b_accept',
      },
      {
        id: 'l02_card_no_pe',
        title: 'Grounded amplifier, ground pin missing',
        details: [
          'Device label: “120 V ~ 60 Hz 8 A”. Class I (grounded). The case is metal.',
          'Its NEMA 5-15 plug has both flat blades, but the round ground pin is broken off.',
          'There is a three-to-two-prong adapter (a “cheater” adapter that leaves out the ground pin) in the road case.',
        ],
        choices: [
          {
            id: 'a_adapter',
            text: 'Use the cheater adapter from the road case; the amplifier works the same without the ground pin, and the outlet still has its own ground',
            why: 'Never. The ground pin is this amplifier’s protective fault path; using the amplifier without it, with or without an adapter, leaves a fault free to make the metal case live.',
          },
          {
            id: 'b_keep_clear',
            text: 'Use it for this show, but put up a sign so nobody touches the metal case while it is on, then report it once the show is over',
            why: 'No one can reliably keep every person clear of the chassis and everything connected to it. A missing ground pin is a defect, and the amplifier is not used.',
          },
          {
            id: 'c_remove',
            text: 'Remove it from service, label it and report it; it returns only after qualified repair or replacement, never on an adapter',
            why: 'Right. Class I equipment depends on its protective earth, so it is never used without its ground pin, and no adapter is used to get around a missing pin.',
          },
        ],
        correctId: 'c_remove',
        critical: true,
      },
    ],
  },
  checks: [
    {
      id: 'l02_q1',
      prompt:
        'A device label reads “AC 120 V ~ 60 Hz”. The venue’s supply is 230 V / 50 Hz, and a travel adapter makes the plug fit. What does the adapter change?',
      choices: [
        {
          id: 'a_steps_down',
          text: 'The voltage. It steps 230 V down to the 120 V the device needs',
          why: 'A plug adapter has no way to change voltage. The device would still receive about 230 V.',
        },
        {
          id: 'b_shape_only',
          text: 'Only the plug shape. The device would still receive about 230 V',
          why: 'Right. A travel adapter changes the shape, never the voltage or frequency behind the outlet.',
        },
        {
          id: 'c_frequency',
          text: 'The frequency. It converts 50 Hz to 60 Hz, which is the part that matters',
          why: 'It converts neither frequency nor voltage. Both mismatches are still there.',
        },
      ],
      correctId: 'b_shape_only',
    },
    {
      id: 'l02_q2',
      prompt:
        'A device needs 12 V DC at 2 A. A regulated 12 V DC 3 A supply with the right polarity and plug is offered. What does its 3 A rating mean?',
      choices: [
        {
          id: 'a_capacity',
          text: 'It can deliver up to 3 A; the device still draws only about 2 A',
          why: 'Right. For a matching constant-voltage supply, the current rating is capacity. Spare capacity is fine; too little is the problem.',
        },
        {
          id: 'b_forces',
          text: 'It pushes 3 A into the device; the extra current will overheat it',
          why: 'A constant-voltage supply holds the voltage; the device decides how much current it draws.',
        },
        {
          id: 'c_needs_more',
          text: 'It raises the draw; the device will now need 3 A to work',
          why: 'The device’s needs come from its own design and label. The supply’s rating does not change them.',
        },
      ],
      correctId: 'a_capacity',
    },
    {
      id: 'l02_q3',
      prompt: 'Two outlets in a venue look exactly alike. What does their shape tell you about their voltage?',
      choices: [
        {
          id: 'a_same',
          text: 'They must be the same voltage, because one shape of outlet is only ever wired one way',
          why: 'Identical-looking outlets can be on different supplies. Shape is a clue, never proof.',
        },
        {
          id: 'b_country',
          text: 'They are whatever voltage the country uses, since every outlet in a country is the same',
          why: 'Venues can have special-purpose outlets, and other systems exist. The country is a clue, not a verified fact about one outlet.',
        },
        {
          id: 'c_nothing_certain',
          text: 'Nothing for certain, because the supply has to be verified, not judged by shape',
          why: 'Right. Ask the venue and read the equipment labels; never infer voltage from a plug or outlet shape.',
        },
      ],
      correctId: 'c_nothing_certain',
    },
  ],
  checkUnit: 'l02_check',
  takeaway:
    'Read the whole label on both the device and the supply: voltage, frequency, AC or DC, polarity, current and connector. When any item does not match, the answer is the right supply or cord, never an adapter.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Edison Plug', 'NEMA Connector', 'IEC Connector', 'Barrel Connector', 'Equipment Grounding Conductor', 'Neutral Conductor'],
  details: [
    {
      title: 'Unplugging while current is flowing',
      body: [
        'Many locking stage power connectors are not rated to be connected or disconnected while current flows. Some locking models are rated for it. Pulling any power connector while current flows can make a spark that wears the contacts and can send a loud pop through the system.',
        'Only the documentation for that exact product can tell you whether it is rated to be unplugged while current flows. The connector’s shape cannot. As a beginner, always switch the equipment off first.',
      ],
    },
    {
      title: 'USB-C power is not a barrel supply',
      body: [
        'A USB-C charger and device agree on a voltage electronically before higher power flows. A barrel supply has no agreement step: whatever it puts out reaches the device the instant it touches.',
        'The two are not interchangeable, even through an adapter that fits.',
      ],
    },
    {
      title: 'L, N and PE in words, not wire colors',
      body: [
        'Wire colors differ by region and by the age of an installation, so this lab names L, N and PE in words.',
        'This lab teaches you to recognize the names, not to do any wiring. Wiring or repairing any plug, cord or outlet is work for a qualified person.',
      ],
    },
  ],
  tour: [
    {
      id: 't_connectors',
      anchor: 'ge.02.connectors',
      says: 'Each connector is drawn from the side that plugs in. Its contacts are named in words: L (line, the live conductor), N (neutral) and PE (protective earth, the ground pin).',
    },
    {
      id: 't_key',
      anchor: 'ge.02.key',
      says: 'The key names each connector, the Class II mark for double-insulated equipment, the DC (direct current) polarity symbol and the parts of a rating label.',
    },
    {
      id: 't_cards',
      anchor: 'ge.02.cards',
      says: 'Each card shows a fictional device and what it would be plugged into.',
    },
    {
      id: 't_label',
      anchor: 'ge.02.label',
      says: 'Read every line on each card: voltage (V), frequency (Hz, hertz), AC (alternating current) or DC, polarity, current (A, amperes) and connector. If any one item does not match, reject the supply.',
    },
    {
      id: 't_choices',
      anchor: ['ge.02.choices', 'ge.02.alert'],
      says: 'Pick an answer on each card and its reason appears. On a card marked STOP-WORK DECISION, a wrong answer would put people at risk, so a wrong pick shows in a red STOP WORK box.',
    },
    {
      id: 't_checks',
      anchor: 'ge.02.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['connectors', 'key', 'cards', 'label', 'choices', 'alert'],
  walkthrough: [
    {
      id: 'read_label',
      anchor: ['ge.02.card_universal', 'ge.02.label'],
      do: 'On the first card, read the device label, the supply and the cord. Then pick the answer that fits.',
      notice: 'Every item matches: 120 V at 60 Hz is inside the 100–240 V range, the cord is grounded, and its 10 A rating is above the 0.8 A the mixer draws.',
      why: 'A supply is accepted only when every item on the card agrees: the device label, the supply and the cord.',
      target: { control: 'l02_card_universal', value: 'a_accept' },
      showMe: false,
    },
    {
      id: 'decide_amp120',
      anchor: ['ge.02.card_amp120', 'ge.02.label'],
      do: 'On the card “120 V-only amplifier at a 230 V venue”, pick the answer that fits.',
      notice: 'The travel adapter makes the plug fit, but the outlet still supplies 230 V: about twice the 120 V the amplifier is built for.',
      why: 'An adapter changes the shape of a plug. It never changes the voltage.',
      target: { control: 'l02_card_amp120', value: 'b_reject' },
      showMe: false,
    },
    {
      id: 'pick_dc12_supply',
      anchor: ['ge.02.card_dc12', 'ge.02.label'],
      do: 'On the card “12 V DC device: pick the supply”, pick the supply that fits.',
      notice: 'Only Supply B matches the voltage, the polarity and the plug size, and can deliver at least the 2 A the device needs.',
      why: 'The 3 A on Supply B is how much current it can deliver. The device draws only the 2 A it needs.',
      target: { control: 'l02_card_dc12', value: 'b_supply_b' },
      showMe: false,
    },
    {
      id: 'decide_no_pe',
      anchor: ['ge.02.card_no_pe', 'ge.02.alert'],
      do: 'On the card “Grounded amplifier, ground pin missing”, pick the answer that fits.',
      notice: 'The amplifier is taken out of service, labeled and reported. It comes back only after a qualified repair or a replacement.',
      why: 'On Class I (grounded) equipment the ground pin is the path that carries fault current away from the metal case. No adapter replaces it.',
      target: { control: 'l02_card_no_pe', value: 'c_remove' },
      showMe: false,
    },
  ],
};
