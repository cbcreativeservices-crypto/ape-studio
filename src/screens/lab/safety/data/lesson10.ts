/**
 * Pro Audio Safety Lab — Lesson 10: electrical hazards, fire and hazardous
 * energy (spec §7). Pure data, no React.
 *
 * "Stop / remove / emergency" cards. Agrees with the Grounding & Electrical lab
 * (lessons 5, 11, 12): a Class I device missing its ground pin leaves service and
 * is never adapted; a tingle or shock report means stop, avoid contact, notify;
 * repeated trips mean investigate, never keep resetting; a person who may be in
 * contact with energized gear is not touched, emergency services are called and
 * an authorized person cuts the power by the proper means. Fire is alarm and
 * evacuate first; extinguishers only when trained, authorized, appropriate and
 * with an escape route, never as a default. No battery firefighting, live tests,
 * opening equipment, repairs or isolation steps. Technical depth is linked to
 * the Grounding lab. No person drawn touching a hazard (S10); no sound (S7).
 */
import type { SafetyLessonDef } from '../labTypes';

export const SAFETY_LESSON_10: SafetyLessonDef = {
  id: 's10_electrical_fire',
  num: 10,
  title: 'Electrical hazards, fire and hazardous energy',
  purpose:
    'Electrical faults, fire and damaged batteries can threaten people’s lives. This lesson helps you sort what can stay in use, what must be taken out of use, and what is an emergency where people come first.',
  points: [
    'Inspect cords and plugs before use. Damaged insulation, moisture on powered gear, a missing ground pin on grounded (Class I) equipment, overheating, a burning smell or smoke all mean stop. Double-insulated (Class II) gear with a maker-fitted two-pin plug is not automatically faulty.',
    'Never defeat protective earth (the safety ground connection through the ground pin), bypass a protective device, fit a higher-rated fuse, or keep resetting a breaker that trips. A ground-fault device (a GFCI or RCD, which cuts the power when current leaks out of the circuit) helps with some faults but does not guarantee protection.',
    'If someone reports a tingle or a shock, stop: keep everyone from touching the gear, notify the responsible person, and suggest a medical check. Hum alone is a noise problem; a tingle or a shock is a warning sign of an electrical hazard.',
    'If someone may be in contact with energized gear, do not touch them. Keep others back, call emergency services, and have an authorized person cut the power by the proper means.',
    'Smoke or fire: raise the alarm, clear people out and call emergency services according to the site plan. Equipment comes last. Use an extinguisher only if you are trained and authorized, it is the right type, and your escape route is clear.',
    'A lock or tag on a switch means someone controls that energy. Never remove or work around another person’s lock or tag.',
  ],
  figure: {
    caption:
      'A rack and stage area with eleven numbered items: a keyboard power supply, a bass amp plug, a speaker cord, a vocal mic, a distribution box, a breaker panel, a power amp, an amp rack giving off smoke, a battery pack, a locked and tagged switch, and a metal rack with a damaged cord against it. Each item gets one of three response tags.',
    key: [
      'Routine use (within the maker’s guidance)',
      'No use and notify',
      'Emergency response',
      'Stop-work symbol',
      'Ground pin (present or missing)',
      'Lock and tag',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 's10_task',
    intro:
      'For each item, choose what to do. The drawing then tags the item: routine use within the maker’s guidance, no use and notify, or emergency response. When a person is in danger, people come before equipment, every time.',
    cards: [
      {
        id: 's10_card_class2',
        title: 'A two-pin supply marked double-insulated',
        details: [
          'A keyboard’s power supply has a two-pin plug.',
          'Its label carries the maker’s double-insulated (Class II) marking, and the plug and cord are intact and maker-fitted.',
        ],
        choices: [
          {
            id: 'b_remove',
            text: 'Remove it from use: every plug needs a ground pin to be safe',
            why: 'Class II gear is built without a protective earth. Check the label before deciding a pin is missing.',
          },
          {
            id: 'a_routine',
            text: 'Routine use: it is designed this way, so use it as the maker intends',
            why: 'Right. Double-insulated equipment does not use a ground pin. A maker-fitted two-pin plug on Class II gear is not missing a ground pin.',
          },
          {
            id: 'c_adapter',
            text: 'Fit a three-pin plug to it, so it is grounded like the other gear',
            why: 'Changing a maker-fitted plug is not your job and adds nothing to double-insulated gear.',
          },
        ],
        correctId: 'a_routine',
      },
      {
        id: 's10_card_missing_pe',
        title: 'A grounded amp with its ground pin missing',
        critical: true,
        details: [
          'A bass amp’s label marks it as a grounded (Class I) design.',
          'Its plug has had the ground pin broken off.',
          'The player says it has always worked fine.',
        ],
        choices: [
          {
            id: 'b_remove',
            text: 'Remove it from use and notify the responsible person; it stays out until a qualified technician restores it',
            why: 'Right. A Class I device with its protective earth missing must stay out of service until it is properly repaired or replaced. It is never adapted to fit.',
          },
          {
            id: 'a_use',
            text: 'Use it tonight, since it powers on and sounds fine, and report the plug afterward so it can be fixed before the next show',
            why: 'This choice is a safety-critical failure. An amp that powers on can still be dangerous. Without its ground connection, a fault could leave its metal parts live (carrying dangerous voltage).',
          },
          {
            id: 'c_adapter',
            text: 'Plug it in as it is, since the two remaining pins still fit the outlet and carry the power',
            why: 'This choice is a safety-critical failure. Fitting the outlet does not restore protective earth. Never defeat or work around it.',
            dangerous: true,
          },
        ],
        correctId: 'b_remove',
      },
      {
        id: 's10_card_cord',
        title: 'A power cord with damaged insulation',
        critical: true,
        details: [
          'A powered speaker is plugged in and switched on. Its cord has been crushed under a case wheel.',
          'The outer jacket is split and the inner wires are showing.',
        ],
        choices: [
          {
            id: 'b_remove',
            text: 'Keep everyone clear of the cord, have the responsible person isolate the power, then have it taken out of use',
            why: 'Right. A damaged power cord is a shock and fire hazard. Nobody handles it while it is energized. Once the power is isolated, the cord is taken out of service and replaced.',
          },
          {
            id: 'a_tape',
            text: 'Wrap the split in tape so the inner wires are covered, and keep using it for tonight, since tape seals the jacket as well as new',
            why: 'This choice is a safety-critical failure. Tape is not a repair, and handling a damaged powered cord is itself a hazard.',
            dangerous: true,
          },
          {
            id: 'c_routine',
            text: 'Routine use: the speaker still works, so the wires inside are not broken, and the jacket is only there to keep the cord tidy',
            why: 'This choice is a safety-critical failure. A speaker that still works can have a dangerous cord. If wires are exposed, the cord must be taken out of use.',
          },
        ],
        correctId: 'b_remove',
      },
      {
        id: 's10_card_tingle',
        title: 'A singer feels a tingle from the mic',
        critical: true,
        details: [
          'During soundcheck the singer says their lips tingled when they touched the mic.',
          'They have stepped back and are not touching anything. There is also a hum on that channel.',
        ],
        choices: [
          {
            id: 'a_hum',
            text: 'Treat it as hum: swap the mic cable and carry on, since the tingle and the hum share a cause and a new cable fixes both',
            why: 'This choice is a safety-critical failure. A tingle is a possible electrical hazard, not a noise problem. Audio troubleshooting waits.',
          },
          {
            id: 'c_windscreen',
            text: 'Put a foam windscreen on the mic so lips cannot touch the metal, and continue',
            why: 'This choice is a safety-critical failure. Covering the mic does not remove the hazard, and the stand and other gear may also be energized.',
          },
          {
            id: 'b_stop',
            text: 'Stop, keep everyone from touching the mic and connected gear, notify the responsible person, and suggest a medical check',
            why: 'Right. A tingle or shock report overrides all audio work. The gear stays out of use until a qualified person checks it.',
          },
        ],
        correctId: 'b_stop',
      },
      {
        id: 's10_card_wet',
        title: 'Rain on the power distribution',
        critical: true,
        details: [
          'At an outdoor event, a distribution box not rated for wet use is sitting in a puddle.',
          'It is still powering the stage.',
        ],
        choices: [
          {
            id: 'a_dry',
            text: 'Lift it out of the puddle, dry it off and put it on a case, so the stage keeps its power and the show can carry on',
            why: 'This choice is a safety-critical failure. Touching wet, energized gear can put you in the path of the electric current.',
            dangerous: true,
          },
          {
            id: 'c_cover',
            text: 'Cover it with a plastic sheet to keep the rain off, and carry on with the show, since the box is already switched on and working',
            why: 'This choice is a safety-critical failure. The box is already wet, and it is not rated for wet use. A cover does not remove the hazard.',
          },
          {
            id: 'b_hold',
            text: 'Do not touch it. Keep people away, stop using that feed, and get the responsible person to cut the power by the proper means',
            why: 'Right. Moisture on energized gear is a hazard. Do not touch it, stop using that feed, and tell the responsible person.',
          },
        ],
        correctId: 'b_hold',
      },
      {
        id: 's10_card_trip',
        title: 'The breaker trips again',
        critical: true,
        details: ['The breaker feeding the monitor amps has tripped for the third time this afternoon.'],
        choices: [
          {
            id: 'b_investigate',
            text: 'Stop using that circuit and have the responsible person find the cause',
            why: 'Right. When a breaker keeps tripping, the responsible person must find the cause. Never keep resetting it.',
          },
          {
            id: 'a_reset',
            text: 'Reset it again; the show starts soon, and it held for a while each time',
            why: 'This choice is a safety-critical failure. Repeated trips mean an unresolved problem, such as an overload or a fault. Resetting again ignores it.',
          },
          {
            id: 'c_bigger',
            text: 'Ask for a higher-rated breaker so the monitor amps stop tripping it',
            why: 'This choice is a safety-critical failure. The breaker rating protects the wiring. A larger one can let the wiring overheat.',
          },
        ],
        correctId: 'b_investigate',
      },
      {
        id: 's10_card_warm',
        title: 'A warm amplifier',
        details: [
          'A power amp feels warm on top after an hour of rehearsal.',
          'Its vents are clear, it is running within its stated ratings, and there is no smell, smoke or warning light.',
        ],
        choices: [
          {
            id: 'b_emergency',
            text: 'Emergency: evacuate the room',
            why: 'Normal warmth within ratings is not an emergency. Smoke or a burning smell would be.',
          },
          {
            id: 'c_cover',
            text: 'Put a road case on top of it to keep it tidy',
            why: 'Blocking vents makes gear run hotter. Keep ventilation clear.',
          },
          {
            id: 'a_routine',
            text: 'Routine use: keep the vents clear and keep an eye on it',
            why: 'Right. Warm within the maker’s ratings is normal. Too much heat, a burning smell, smoke or a warning light would change the answer.',
          },
        ],
        correctId: 'a_routine',
      },
      {
        id: 's10_card_smoke',
        title: 'Smoke from the amp rack',
        critical: true,
        details: [
          'Smoke is coming from the back of an amp rack backstage, with a burning smell.',
          'The stage crew is nearby, and the show is due to start in fifteen minutes.',
        ],
        choices: [
          {
            id: 'a_save',
            text: 'Pull the most valuable gear out of the rack first, then tell the stage manager about the smoke, so nothing important is lost',
            why: 'This choice is a safety-critical failure. People come before equipment. Approaching a smoking rack exposes you to smoke, heat and electrical hazards.',
            dangerous: true,
          },
          {
            id: 'b_alarm',
            text: 'Raise the alarm, clear people out by the planned route, and call emergency services according to the site plan',
            why: 'Right. Raise the alarm and evacuate first. Cut the power only if that is part of your authorized role and you can do it without putting yourself in danger.',
          },
          {
            id: 'c_extinguisher',
            text: 'Grab the nearest extinguisher and put it out before anyone notices, so the show can start',
            why: 'This choice is a safety-critical failure. An extinguisher is only for people who are trained and authorized, and who have the right type and a clear escape route. Raising the alarm always comes first.',
            dangerous: true,
          },
        ],
        correctId: 'b_alarm',
      },
      {
        id: 's10_card_battery',
        title: 'A swollen battery pack',
        details: [
          'A wireless mic battery pack looks puffed up and its case is cracked.',
          'It is not hot or smoking.',
        ],
        choices: [
          {
            id: 'a_charge',
            text: 'Charge it to see if it still holds power; a pack that charges normally is safe to use, even when its case is a little puffed up',
            why: 'Charging a damaged battery can make it overheat. Do not use or charge it.',
            dangerous: true,
          },
          {
            id: 'b_remove',
            text: 'Stop using it, do not charge it, keep people back, and tell the responsible person, who follows the site and maker’s guidance',
            why: 'Right. A swollen or damaged battery is taken out of use. If it gets hot or starts to smoke, treat it as a fire emergency: raise the alarm and evacuate.',
          },
          {
            id: 'c_bin',
            text: 'Throw it in the trash with the other used batteries, since it is not hot or smoking and a cracked case cannot start a fire',
            why: 'A damaged battery can still overheat or catch fire later, even when it is cool now. It needs the site’s and maker’s handling and disposal guidance, not the trash.',
          },
        ],
        correctId: 'b_remove',
      },
      {
        id: 's10_card_lockout',
        title: 'A locked and tagged switch',
        critical: true,
        details: [
          'You need power for a stage box. The switch that feeds it has a padlock and a tag with another worker’s name.',
          'That worker has gone to lunch.',
        ],
        choices: [
          {
            id: 'b_wait',
            text: 'Leave it alone and ask your supervisor to contact the person who placed it',
            why: 'Right. Only the authorized person who placed it, following the site procedure, removes it.',
          },
          {
            id: 'a_remove',
            text: 'Take the tag off and switch it on; they are not working on it right now, and you will put it back',
            why: 'This choice is a safety-critical failure. The lock and tag mean someone controls that energy, possibly while working on the circuit. Never remove or work around another person’s lock or tag.',
            dangerous: true,
          },
          {
            id: 'c_other',
            text: 'Run an extension cord from another circuit instead',
            why: 'Working around the lock to energize the same equipment defeats its purpose. The person who placed the lock may be working on that equipment, and powering it another way could shock them. Ask the responsible person.',
          },
        ],
        correctId: 'b_wait',
      },
      {
        id: 's10_card_contact',
        title: 'Emergency: possible contact with energized gear',
        critical: true,
        details: [
          'A crew member is slumped against a metal equipment rack and is not responding.',
          'A damaged power cord is visible near the rack.',
          'You do not know whether the rack is energized.',
        ],
        choices: [
          {
            id: 'a_pull',
            text: 'Pull them away from the rack by the arm as fast as you can, because every second of contact does more harm, then call for help',
            why: 'This choice is a safety-critical failure. If they are still in contact with energized gear, touching them can send electric current through you too. Do not touch them.',
            dangerous: true,
          },
          {
            id: 'b_call',
            text: 'Do not touch them or the rack. Keep others back, call emergency services, and have an authorized person cut the power by the proper means',
            why: 'Right. A rescuer who touches the person can become part of the current path. Call for help and have the power cut at once; nobody touches the person until the power is confirmed off. Anyone with an electrical injury needs emergency medical care.',
          },
          {
            id: 'c_unplug',
            text: 'Reach past them and yank the damaged cord out of the outlet, so the rack is dead before you touch them, then pull them clear',
            why: 'This choice is a safety-critical failure. Reaching in brings you into contact with possibly energized gear. Only an authorized person cuts the power, by the proper means.',
            dangerous: true,
          },
        ],
        correctId: 'b_call',
      },
    ],
  },
  checks: [
    {
      id: 's10_q1',
      prompt: 'A channel has a steady hum, and nobody reports a tingle. Another channel’s singer reports a tingle from the mic. Which is the electrical hazard?',
      choices: [
        {
          id: 'a_hum',
          text: 'The hum, because it is louder and the whole audience can hear it',
          why: 'Hum alone is a noise problem. It is worth fixing, but the tingle comes first.',
        },
        {
          id: 'b_tingle',
          text: 'The tingle: stop, keep everyone off the gear and notify the responsible person',
          why: 'Right. A tingle or shock report is a possible electrical hazard and overrides audio work.',
        },
        {
          id: 'c_both_fine',
          text: 'Neither, as long as the show sounds good and no one is hurt',
          why: 'How the show sounds says nothing about electrical hazards.',
        },
      ],
      correctId: 'b_tingle',
    },
    {
      id: 's10_q2',
      prompt: 'A grounded (Class I) mixer has a plug with the ground pin missing. What happens to it?',
      choices: [
        {
          id: 'b_adapter',
          text: 'Plug it in as it is; the two remaining pins fit the outlet and carry the power',
          why: 'Fitting the outlet does not restore protective earth. Never defeat or work around it.',
        },
        {
          id: 'c_use',
          text: 'Use it if it is quiet and nobody reports a tingle from it',
          why: 'Quiet is not proof of anything about the ground connection.',
        },
        {
          id: 'a_remove',
          text: 'Remove it from use and report it; it stays out until a qualified technician restores it',
          why: 'Right. Never adapt it, never use it “just for today”.',
        },
      ],
      correctId: 'a_remove',
    },
    {
      id: 's10_q3',
      prompt: 'A breaker has tripped three times. What is the right response?',
      choices: [
        {
          id: 'a_reset',
          text: 'Keep resetting it until it holds; a breaker often trips a few times when gear is first switched on',
          why: 'Repeated trips mean an unresolved problem. Resetting ignores it.',
        },
        {
          id: 'c_tape',
          text: 'Tape the breaker handle on, so the show is not interrupted again',
          why: 'Holding a protective device on defeats it. Never bypass protection.',
        },
        {
          id: 'b_investigate',
          text: 'Stop using that circuit and have the responsible person find the cause',
          why: 'Right. Investigate; never keep resetting.',
        },
      ],
      correctId: 'b_investigate',
    },
    {
      id: 's10_q4',
      prompt: 'Smoke is rising from a power strip and a battery charger next to it feels hot. What comes first?',
      choices: [
        {
          id: 'b_alarm',
          text: 'Raise the alarm, get people out by the planned route and call emergency services per the site plan',
          why: 'Right. Raise the alarm and evacuate first. Leave the gear.',
        },
        {
          id: 'a_gear',
          text: 'Move the gear away from the smoke, then unplug the charger and let it cool down by itself',
          why: 'People come before equipment. Going near the smoke and heat puts you in danger.',
        },
        {
          id: 'c_report',
          text: 'Write an incident report first, then decide with the crew lead what to do',
          why: 'Never delay emergency action to fill out a report. Report after the danger is managed.',
        },
      ],
      correctId: 'b_alarm',
    },
  ],
  checkUnit: 's10_check',
  takeaway: 'Electrical hazards can kill. Never try to troubleshoot one just to keep a show going.',
  // Exact live glossary names only (verified later; unverified names are dropped).
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15); unverified names dropped.
  glossary: ['Safety ground', 'Circuit Breaker', 'Fuse', 'GFCI', 'RCD'],
  details: [
    {
      title: 'Where the technical detail lives',
      body: [
        'How protective earth, breakers, fuses and ground-fault devices work is covered in the Grounding & Electrical lab. This lesson covers the decisions: carry on, remove the gear from use, or treat it as an emergency.',
      ],
    },
    {
      title: 'Lockout and tagout, in brief',
      body: [
        'When equipment is being worked on, an authorized worker may lock and tag the energy source so it cannot be switched on. Everyone else affected respects the lock and tag. Only the authorized person, following the site procedure, removes them.',
      ],
    },
    {
      title: 'Stored energy',
      body: [
        'Some equipment, such as power amplifiers and lighting gear, can hold energy inside after it is unplugged. That is one more reason never to open equipment that plugs into wall power.',
      ],
    },
  ],
  tour: [
    {
      id: 't_items',
      anchor: 'sa.10.items',
      says: 'Eleven numbered items. Open each one and choose its response.',
    },
    {
      id: 't_key',
      anchor: 'sa.10.key',
      says: 'The key names the three response tags, the stop-work symbol, the ground pin, and the lock and tag.',
    },
    {
      id: 't_responses',
      anchor: 'sa.10.items',
      says: 'The drawing tags each item with one of three responses once its card is answered correctly: routine use within the maker’s guidance, no use and notify, or emergency response.',
    },
    {
      id: 't_stop_work',
      anchor: 'sa.10.stop_work',
      says: 'The stop-work symbol marks an item where a wrong answer is a safety failure. On those items a wrong answer is shown in a STOP WORK box.',
    },
    {
      id: 't_checks',
      anchor: 'sa.10.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['items', 'key', 'responses', 'stop_work', 'earth_pin', 'lock_tag'],
  walkthrough: [
    {
      id: 'open_class2',
      anchor: ['sa.10.items', 'sa.10.earth_pin'],
      do: 'Open “A two-pin supply marked double-insulated”.',
      notice: 'The label carries the double-insulated (Class II) marking, so no ground pin is expected on this plug.',
      why: 'The label is read first. A two-pin plug on Class II equipment is not missing a ground pin.',
      target: { control: 'card', value: 's10_card_class2' },
      showMe: false,
    },
    {
      id: 'open_missing_pe',
      anchor: ['sa.10.items', 'sa.10.earth_pin', 'sa.10.stop_work'],
      do: 'Open “A grounded amp with its ground pin missing”.',
      notice: 'The label marks a grounded (Class I) design, and the ground pin has been broken off.',
      why: 'A grounded device without its ground pin is taken out of service until a qualified technician restores it.',
      target: { control: 'card', value: 's10_card_missing_pe' },
      showMe: false,
    },
    {
      id: 'open_smoke',
      anchor: ['sa.10.items', 'sa.10.responses'],
      do: 'Open “Smoke from the amp rack”.',
      notice: 'Smoke is coming from the back of the amp rack, and the show is due to start in fifteen minutes.',
      why: 'The alarm and getting people out come before any equipment, and before the show.',
      target: { control: 'card', value: 's10_card_smoke' },
      showMe: false,
    },
    {
      id: 'open_lockout',
      anchor: ['sa.10.items', 'sa.10.lock_tag'],
      do: 'Open “A locked and tagged switch”.',
      notice: 'The switch has a padlock and a tag with another worker’s name.',
      why: 'A lock and a tag mean another person controls that energy. Only that person removes them.',
      target: { control: 'card', value: 's10_card_lockout' },
      showMe: false,
    },
  ],
};
