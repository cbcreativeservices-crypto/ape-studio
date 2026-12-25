/**
 * Grounding & Electrical Fundamentals Lab — Lesson 5, "Faults, protection and
 * inspection" (owner spec §8; plan §4 row 5). Pure data, zero React.
 *
 * Cards: the seven inspection cards (crushed cord, exposed conductors, absent
 * ground pin, overheated connector, wet indoor-rated strip, intact Class II
 * appliance, ordinary intact cord) → KEEP / REMOVE / ESCALATE, then four
 * protection-matching cards (overload → overcurrent; leakage → GFCI / RCD where
 * fitted; line-to-neutral may not trip a differential device; a line-to-
 * chassis fault can operate both). No repair steps, no thresholds or trip
 * times, no live testing; receptacle-tester limits sit in a Detail.
 * Consistent with the cable lab's q_safety_damaged_cord / q_safety_wet units.
 */
import type { Choice, LessonDef } from '../labTypes';

/** The three inspection verdicts. Each card supplies its own `why` lines. */
/** `escalateIsCautious`: on a card whose answer is REMOVE and whose item is already unplugged, ESCALATE is more
 *  careful than needed, never a safety failure, so it is not shown as STOP WORK (audit pass 2, G2-007). */
function verdicts(keepWhy: string, removeWhy: string, escalateWhy: string, escalateIsCautious = false): Choice[] {
  return [
    { id: 'a_keep', text: 'KEEP: no damage found, so it stays in use', why: keepWhy },
    {
      id: 'b_remove',
      text: 'REMOVE: take it out of service, tag it and report it; qualified repair or replacement before reuse',
      why: removeWhy,
    },
    {
      id: 'c_escalate',
      text: 'ESCALATE: stop, keep everyone clear and get the responsible person now; only an authorized person switches the power off',
      why: escalateWhy,
      ...(escalateIsCautious ? { cautious: true as const } : null),
    },
  ];
}

export const LESSON_05: LessonDef = {
  id: 'l05_faults_protection',
  num: 5,
  title: 'Faults, protection and inspection',
  purpose:
    'Each protection device watches for something different, and none of them watches for everything. A careful look at cords and connectors before anything is plugged in catches what they cannot.',
  points: [
    'Fault types: an overload (too much current through healthy wiring); a short between line and neutral (or between two line conductors, on systems that have more than one); a line-to-chassis fault (the line conductor touching the metal case); and leakage (a small current escaping along a path it should not take).',
    'A circuit breaker or fuse responds to overcurrent. It protects wiring and equipment, and it may not trip at a current that can hurt a person.',
    'A GFCI (ground-fault circuit interrupter, the US name) or RCD (residual-current device, the name in many other regions) compares the current going out with the current coming back, and trips when the difference is larger than the device’s set limit. Some devices combine a breaker and a GFCI or RCD in one unit. A GFCI / RCD does not replace PE, and no device guarantees protection from every shock.',
    'A surge protective device limits voltage spikes; it is not shock protection. Some equipment can hold stored energy even after it is unplugged.',
    'A breaker that trips again and again is a warning: stop and have the cause investigated, never keep resetting it. Damaged equipment stays out of service even if it still powers on.',
  ],
  figure: {
    caption:
      'Three protection devices side by side, each with what it watches for: a breaker or fuse (current too high), a GFCI / RCD (current out not equal to current back) and a surge protective device (voltage spikes). Under them, one simple path from a source to a load: line (L) out, neutral (N) back, protective earth (PE) from the metal chassis, and a dashed leakage path that does not return on neutral. At the bottom, INSPECT FIRST: four numbered points on a cord (1 jacket, 2 plug pins, 3 connector body, 4 rating label), then the three verdicts: KEEP, REMOVE and ESCALATE.',
    key: [
      'Breaker / fuse — overcurrent',
      'GFCI / RCD — current imbalance (current out not equal to current back)',
      'Surge protective device — voltage spikes',
      'L — line',
      'N — neutral',
      'PE — protective earth',
      'Leakage path',
      'Inspection points: jacket, pins, connector body, label',
      'KEEP / REMOVE / ESCALATE',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 'l05_inspect',
    intro:
      'Seven inspection cards from a load-in (bringing the gear into the venue and setting it up), then four cards that match a fault to the protection that responds to it. For every hazard the pattern is the same: stop using the equipment, have an authorized person isolate the power (cut it off) safely, keep anyone else from using the equipment, tell the responsible person, and leave repair or testing to a qualified person. This lab never teaches repair steps.',
    cards: [
      {
        id: 'l05_card_crushed',
        title: 'Crushed cord',
        details: [
          'A powered speaker’s cord was run over by a road case during load-in.',
          'The jacket is flattened and kinked but not split. The cord is unplugged.',
        ],
        choices: verdicts(
          'Crushing can break conductors or insulation inside even when the jacket looks whole. A cord that may be damaged inside is not kept in use.',
          'Right. Possible hidden damage is enough: the cord is taken out of service until a qualified person tests it or it is replaced.',
          'It is unplugged, so there is no live hazard to keep people away from. The right action is to take it out of service and report it.',
          true,
        ),
        correctId: 'b_remove',
        critical: true,
      },
      {
        id: 'l05_card_exposed',
        title: 'Exposed conductors, still plugged in',
        details: [
          'A power strip’s cord has split open near the plug. Inner insulation and bare copper are visible.',
          'The strip is plugged in and is powering a keyboard rig.',
        ],
        choices: verdicts(
          'Never. Exposed conductors are a direct shock and fire hazard.',
          'It must be taken out of service, but never by grabbing a damaged cord that is still live (connected to power). First keep everyone clear and have an authorized person isolate the power.',
          'Right. It is live and damaged: no one handles it. Keep people away and get the responsible person to isolate power. Only then is the strip taken out of service.',
        ),
        correctId: 'c_escalate',
        critical: true,
      },
      {
        id: 'l05_card_no_pin',
        title: 'Ground pin absent',
        details: [
          'A Class I (grounded) mixer. The round ground pin on its NEMA 5-15 plug has snapped off.',
          'It is unplugged and in its case.',
        ],
        choices: verdicts(
          'Never. The ground pin is its protective fault path; without it a fault can leave the metal case live.',
          'Right. Take it out of service until a qualified person repairs it or the cord is replaced. Never use an adapter or a workaround.',
          'Nothing is live, so there is no need to clear the area. The action is to take it out of service and report it.',
          true,
        ),
        correctId: 'b_remove',
        critical: true,
      },
      {
        id: 'l05_card_hot',
        title: 'Overheated connector',
        details: [
          'During soundcheck there is a hot-plastic smell near a powered subwoofer.',
          'Its IEC power connector looks discolored and slightly melted. The sub is still on.',
        ],
        choices: verdicts(
          'Discoloration and melting mean the connection has been overheating. It can fail or start a fire.',
          'It must be taken out of service, but it is live and hot right now. Keep clear and have an authorized person isolate the power first.',
          'Right. Stop using it, keep people clear, and have the responsible person isolate power. Then it is taken out of service for inspection by a qualified person.',
        ),
        correctId: 'c_escalate',
        critical: true,
      },
      {
        id: 'l05_card_wet',
        title: 'Wet indoor-rated power strip',
        details: [
          'An outdoor event in light rain. An indoor-only power strip lies on the ground in a puddle.',
          'It is plugged in and powering the stage monitors.',
        ],
        choices: verdicts(
          'Never. Water and live indoor-rated equipment are a shock hazard, whether or not anything has tripped.',
          'It must be taken out of service, but no one reaches into water to unplug it. Keep clear and have an authorized person isolate the power first.',
          'Right. Do not touch it, stop using it, keep everyone away, and escalate so that an authorized person can isolate the power safely.',
        ),
        correctId: 'c_escalate',
        critical: true,
      },
      {
        id: 'l05_card_class2',
        title: 'Intact double-insulated appliance',
        details: [
          'A keyboard power supply marked with the Class II symbol (square in a square).',
          'Two-blade plug, no ground pin. Case, cord and plug are undamaged, and the rating on its label matches the wall outlet.',
        ],
        choices: verdicts(
          'Right. A two-blade plug is correct on Class II equipment, and nothing is damaged.',
          'There is no defect. On Class II equipment the missing ground pin is correct by design.',
          'Nothing here is a hazard. Escalation is for a danger that people must be kept away from right now.',
        ),
        correctId: 'a_keep',
      },
      {
        id: 'l05_card_ok',
        title: 'Ordinary intact cord',
        details: [
          'A grounded IEC power cord. The jacket is smooth, the strain relief is intact, all three pins are straight and the printed rating is readable.',
          'Its rating matches the device it feeds.',
        ],
        choices: verdicts(
          'Right. Nothing is damaged and the rating matches.',
          'No defect is visible. Inspection is about finding real damage, not rejecting every cord.',
          'Nothing here is a hazard. Escalation is for a danger that people must be kept away from right now.',
        ),
        correctId: 'a_keep',
      },
      {
        id: 'l05_match_overload',
        title: 'Match the protection: too many amplifiers',
        details: ['Healthy wiring is carrying more current than the circuit is rated for.'],
        choices: [
          {
            id: 'c_spd',
            text: 'Surge protective device',
            why: 'A surge device limits voltage spikes. It does nothing about too much current.',
          },
          {
            id: 'a_ocp',
            text: 'Breaker or fuse (overcurrent protection)',
            why: 'Right. Overcurrent is exactly what a breaker or fuse watches for.',
          },
          {
            id: 'b_rcd',
            text: 'GFCI / RCD, where one is fitted and suitable',
            why: 'In an overload the current going out still equals the current coming back, so a GFCI / RCD has no difference to react to.',
          },
        ],
        correctId: 'a_ocp',
      },
      {
        id: 'l05_match_leak',
        title: 'Match the protection: leakage through a wet chassis',
        details: ['A small current leaves on line and returns by some path other than neutral.'],
        choices: [
          {
            id: 'c_spd',
            text: 'Surge protective device',
            why: 'A surge device limits voltage spikes. It is not shock protection.',
          },
          {
            id: 'a_ocp',
            text: 'Breaker or fuse (overcurrent protection)',
            why: 'Leakage can be far too small to trip a breaker yet still be dangerous.',
          },
          {
            id: 'b_rcd',
            text: 'GFCI / RCD, where one is fitted and suitable',
            why: 'Right. Current out is no longer equal to current back, which is the difference a GFCI / RCD watches for.',
          },
        ],
        correctId: 'b_rcd',
      },
      {
        id: 'l05_match_ln',
        title: 'Match the protection: line touches neutral',
        details: ['A crushed cord lets line and neutral touch. A very large current flows out on line and back on neutral.'],
        choices: [
          {
            id: 'c_spd',
            text: 'Surge protective device',
            why: 'A surge device responds to voltage spikes, not to a short circuit.',
          },
          {
            id: 'a_ocp',
            text: 'Breaker or fuse (overcurrent protection)',
            why: 'Right. The current is far above the rating, and overcurrent protection is built to respond to that.',
          },
          {
            id: 'b_rcd',
            text: 'GFCI / RCD, where one is fitted and suitable',
            why: 'The current going out on line still equals the current coming back on neutral, so a GFCI / RCD may not trip on a direct line-to-neutral short.',
          },
        ],
        correctId: 'a_ocp',
      },
      {
        id: 'l05_match_chassis',
        title: 'Match the protection: line touches a grounded chassis',
        details: ['Damaged insulation lets the line (live) conductor touch a metal chassis. The chassis still has its protective earth (PE) connected.'],
        choices: [
          {
            id: 'a_ocp_only',
            text: 'Only a breaker or fuse can respond; a GFCI / RCD ignores current on PE',
            why: 'A breaker or fuse may respond, but a GFCI / RCD can too: fault current flowing on PE is current that does not come back on neutral.',
          },
          {
            id: 'b_rcd_only',
            text: 'Only a GFCI / RCD can respond; the current is too small for a breaker',
            why: 'A GFCI / RCD may respond, but a large fault current can also trip overcurrent protection.',
          },
          {
            id: 'c_either',
            text: 'Either can respond; a breaker or fuse may trip, or a GFCI / RCD where one is fitted',
            why: 'Right. More than one protection device can respond to the same fault. Which one acts first depends on the devices and the fault.',
          },
        ],
        correctId: 'c_either',
      },
    ],
  },
  checks: [
    {
      id: 'l05_q1',
      prompt: 'A circuit’s breaker has never tripped. What does that tell you?',
      choices: [
        {
          id: 'b_below_trip',
          text: 'Only that the current stayed below the breaker’s trip point; a current far below that can still harm a person',
          why: 'Right. That is why inspection, PE and, where fitted, GFCI / RCD protection all matter.',
        },
        {
          id: 'a_cannot',
          text: 'The current on it was always harmless to people, because a breaker trips before a shock can ever happen',
          why: 'No trip only means the current stayed below the breaker’s trip point. That point is set to protect wiring, not people.',
        },
        {
          id: 'c_instant',
          text: 'No fault of any kind has happened on that circuit, since every fault trips a breaker at once',
          why: 'Leakage or a missing ground can be there without ever tripping a breaker.',
        },
      ],
      correctId: 'b_below_trip',
    },
    {
      id: 'l05_q2',
      prompt: 'A breaker has tripped three times during rehearsal. What now?',
      choices: [
        {
          id: 'a_reset',
          text: 'Reset it again and carry on; breakers sometimes trip for no reason during a loud rehearsal',
          why: 'Repeated trips are protection doing its job. Resetting again and again ignores an unresolved fault or overload.',
        },
        {
          id: 'c_investigate',
          text: 'Stop using everything on that circuit and have the responsible person investigate the cause',
          why: 'Right. A breaker that keeps tripping is telling you something is wrong.',
        },
        {
          id: 'b_larger',
          text: 'Ask for a larger breaker on that circuit so it stops tripping during the show',
          why: 'The breaker is matched to the wiring. A larger one takes away that protection and does not fix the cause.',
        },
      ],
      correctId: 'c_investigate',
    },
    {
      id: 'l05_q3',
      prompt: 'An amplifier with a cracked case and a damaged cord still turns on and makes sound. Can it be used tonight?',
      choices: [
        {
          id: 'c_out',
          text: 'No. Damaged equipment stays out of service until qualified repair or testing',
          why: 'Right. Damaged equipment is taken out of service, even if it still turns on.',
        },
        {
          id: 'a_works',
          text: 'Yes. If it powers on and makes sound, the damage is only on the outside',
          why: 'Powering on says nothing about whether the damage has exposed live parts or weakened its protection.',
        },
        {
          id: 'b_tape',
          text: 'Yes, after taping over the damaged part of the cord so that nothing is exposed',
          why: 'Tape does not restore insulation or strength. Repairs are a job for a qualified person only, and the amplifier stays out of service.',
        },
      ],
      correctId: 'c_out',
    },
  ],
  checkUnit: 'l05_check',
  takeaway:
    'Inspect before connecting, know which protection responds to which fault, and stop when in doubt.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Circuit Breaker', 'Fuse', 'GFCI', 'RCD', 'Ground Fault', 'Surge Protector', 'Cable Inspection'],
  details: [
    {
      title: 'What a receptacle tester can and cannot tell you',
      body: [
        'A plug-in receptacle tester lights a pattern for some common outlet wiring errors.',
        'A “correct” pattern does not prove that the protective earth is good, that the circuit has enough capacity, or that the wiring has no faults. Some miswiring shows the same lights as correct wiring. The tester does not replace a check by a qualified person, and this lab teaches no live testing.',
      ],
    },
    {
      title: 'Stored energy',
      body: [
        'Some equipment, especially amplifiers, lighting and power supplies, has parts that can hold a charge after the plug is pulled.',
        'That is one more reason never to open equipment yourself. Leave that to a qualified service person.',
      ],
    },
    {
      title: 'No trip numbers here',
      body: [
        'Trip currents and trip times vary by device type and by region, as do the rules on where GFCI / RCD protection is required.',
        'This lab teaches what each device watches for, not numbers to rely on.',
      ],
    },
  ],
  tour: [
    {
      id: 't_protection',
      anchor: 'ge.05.protection',
      says: 'Each protection device is drawn with what it watches for: too much current, a difference between the current going out and the current coming back, or voltage spikes.',
    },
    {
      id: 't_key',
      anchor: 'ge.05.key',
      says: 'The key names each protection device, L (line), N (neutral) and PE (protective earth), the leakage path, the inspection points and the three verdicts.',
    },
    {
      id: 't_inspect',
      anchor: 'ge.05.inspect_cards',
      says: 'These seven inspection cards come from setting up a show. On each one, check the cord jacket, the plug pins, the connector body and the rating label.',
    },
    {
      id: 't_verdict',
      anchor: 'ge.05.verdict',
      says: 'Each inspection card ends with a verdict: KEEP, REMOVE or ESCALATE. The reason appears after you choose.',
    },
    {
      id: 't_match',
      anchor: 'ge.05.match_cards',
      says: 'Four more cards each name a fault. Pick the protection device that responds to it.',
    },
    {
      id: 't_checks',
      anchor: 'ge.05.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['protection', 'key', 'inspect_cards', 'verdict', 'match_cards'],
  walkthrough: [
    {
      id: 'verdict_crushed',
      anchor: ['ge.05.card_crushed', 'ge.05.verdict'],
      do: 'On the card “Crushed cord”, pick the verdict that fits.',
      notice: 'The jacket is flattened but not split. The wires inside may still be broken, and the outside cannot show that.',
      why: 'Possible hidden damage is enough to take a cord out of service.',
      target: { control: 'l05_card_crushed', value: 'b_remove' },
      showMe: false,
    },
    {
      id: 'escalate_exposed',
      anchor: ['ge.05.card_exposed'],
      do: 'On the card “Exposed conductors, still plugged in”, pick the verdict that fits.',
      notice: 'The strip is still plugged in, so nobody handles it. Everyone is kept clear until the responsible person has the power switched off.',
      why: 'Damaged equipment that is still powered is never handled. Only an authorized person switches its power off.',
      target: { control: 'l05_card_exposed', value: 'c_escalate' },
      showMe: false,
    },
    {
      id: 'verdict_class2',
      anchor: ['ge.05.card_class2'],
      do: 'On the card “Intact double-insulated appliance”, pick the verdict that fits.',
      notice: 'The plug has two blades and no ground pin, the Class II mark is on the label, and nothing is damaged.',
      why: 'Inspection looks for real defects. A plug with no ground pin is the correct design for Class II equipment.',
      target: { control: 'l05_card_class2', value: 'a_keep' },
      showMe: false,
    },
    {
      id: 'match_line_neutral',
      anchor: ['ge.05.match_ln', 'ge.05.protection'],
      do: 'On the card “Match the protection: line touches neutral”, pick the protection that fits.',
      notice: 'The current going out on line equals the current coming back on neutral, so a GFCI (ground-fault circuit interrupter) or RCD (residual-current device) may not trip.',
      why: 'Each protection device watches for one kind of problem. A very large current is what a breaker or fuse watches for.',
      target: { control: 'l05_match_ln', value: 'a_ocp' },
      showMe: false,
    },
  ],
};
