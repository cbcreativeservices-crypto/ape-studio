/**
 * Grounding & Electrical Fundamentals — Lesson 11: systematic electrical and
 * audio troubleshooting (spec §14). Pure data, no React.
 *
 * Fault-tree cards: five cases. Every case starts at the hazard check. The
 * shock case is critical: its only correct first choice is stop / avoid
 * contact / secure / notify, and the page keeps the diagnostic steps closed
 * until it is chosen (navigation stays open — plan §3 row 2). Scoring rewards
 * evidence first and one variable at a time, never speed. Scenario panels
 * show equipment and a text card; no person is drawn touching gear (D10).
 */
import type { LessonDef } from '../labTypes';

export const LESSON_11: LessonDef = {
  id: 'l11_troubleshooting',
  num: 11,
  title: 'Systematic electrical and audio troubleshooting',
  purpose:
    'Good troubleshooting is a habit: check for hazards first, then gather evidence and change one thing at a time. There is no timer. What matters is the order of your reasoning.',
  points: [
    'First, look for an electrical hazard: shock or tingle, smoke, arcing, too much heat, wet gear that is not rated for wet use, damaged power cables, or protection that keeps tripping. If you find any of these, stop, avoid contact, secure the area and tell the designated responsible person.',
    'Only when no hazard is found: mute, keep only the parts of the signal chain that you need in order to hear the problem, unmute and listen to the symptom, and change one variable at a time.',
    'Inspect signal cables while they are disconnected. Swap in a known-good compatible cable. Compare inputs, outputs and levels. Use a purpose-built signal isolator where it fits. Then confirm the fix and write it down.',
    'Reconnect, unmute and switch phantom power on or off in the order the manuals give. Never connect or disconnect speaker cables while the amplifier is on, and never connect or disconnect AC power connectors under power unless they are rated for it.',
    'A cable tester checks only two things on a disconnected signal cable: whether each wire connects end to end (continuity), and whether each pin reaches the right pin at the other end. It tells you nothing about building power wiring. Faults inside equipment go to a qualified service technician.',
  ],
  figure: {
    caption:
      'A fault tree drawn as boxes and arrows. The first box is always the hazard check: “hazard found” leads to the stop-work box, and “no hazard” leads to evidence and one-variable tests. The last box is verify and document.',
    key: [
      'Hazard check (first box)',
      'Stop-work path',
      'Stop-work symbol',
      'Evidence card',
      'One-variable test',
      'Verify and document',
      'Arrow — next step',
    ],
  },
  interaction: {
    kind: 'cards',
    unit: 'l11_tree',
    intro:
      'Five cases. Read the evidence, then pick the first step. Every case starts at the hazard check. In the shock case, troubleshooting stays closed until you choose to stop and escalate; you can still move between pages.',
    cards: [
      {
        id: 'l11_card_usb',
        title: 'Buzz with the laptop on its charger',
        details: [
          'Symptom: a buzz and a whine on the mixer while a laptop plays tracks over USB.',
          'Evidence: no one reports a shock or tingle, and nothing is hot, wet or damaged.',
          'Evidence: the whine changes when the screen brightness changes.',
        ],
        choices: [
          {
            id: 'a_one',
            text: 'The hazard check is clear, so test one variable: run the laptop on battery for a moment and listen',
            why: 'Right. This changes one thing and shows whether the charger’s path is part of the noise. If it is, a purpose-built isolator matched to the signal is a sensible next step.',
          },
          {
            id: 'b_many',
            text: 'Change the cable, the USB port and the mixer channel all at once, to save time and find the cause in one try',
            why: 'If the noise stops, you will not know which change fixed it. Change one variable at a time.',
          },
          {
            id: 'c_adapter',
            text: 'Plug the mixer in through an adapter that leaves out its ground pin, which stops the noise the laptop adds',
            why: 'Safety-critical failure. Noise never justifies defeating protective earth. After the hazard check, use a signal-path remedy instead.',
            dangerous: true,
          },
        ],
        correctId: 'a_one',
      },
      {
        id: 'l11_card_xlr',
        title: 'Intermittent crackle on one mic',
        details: [
          'Symptom: a crackle on one vocal channel that comes and goes.',
          'Evidence: it gets worse when the cable near the stage box is moved.',
          'Evidence: no hazard signs reported.',
        ],
        choices: [
          {
            id: 'a_gain',
            text: 'Turn the channel gain down until the crackle is too quiet to notice in the mix',
            why: 'That hides the symptom without finding the cause, and the mic can still cut out mid-show.',
          },
          {
            id: 'b_swap',
            text: 'Mute the channel, then swap in a known-good compatible cable and listen again',
            why: 'Right. One controlled change, with the channel muted, tells you whether the cable is the cause. Check the suspect cable later, disconnected.',
          },
          {
            id: 'c_wiggle',
            text: 'Keep the show going and wiggle the cable until the crackle settles down',
            why: 'Moving it may help for a moment, but the fault is still there, and the mic can cut out at any time. Test, then replace.',
          },
        ],
        correctId: 'b_swap',
      },
      {
        id: 'l11_card_dimmer',
        title: 'Buzz only when the lights dim',
        details: [
          'Symptom: a buzz on the mic channels that rises and falls as the lighting operator moves a dimmer.',
          'Evidence: with the lights at full or off, the buzz is gone.',
          'Evidence: the mic snake (the thick multi-channel cable from the stage to the mixer) runs beside the dimmer feeder for about 30 ft (9 m). No hazard signs.',
        ],
        choices: [
          {
            id: 'a_eq',
            text: 'Turn the buzz down with EQ on the mic channels and move on to the next job',
            why: 'EQ hides part of the symptom and leaves the cause in place. Buzz has many harmonics, so EQ rarely removes it.',
          },
          {
            id: 'b_outlet',
            text: 'Move the mixer to a different outlet, on a circuit the dimmers do not share',
            why: 'The evidence points to coupling along the cable route, not the outlet. A different outlet is not a universal fix.',
          },
          {
            id: 'c_route',
            text: 'Note the evidence and, with the venue’s okay, test a route away from the dimmer feeder',
            why: 'Right. The evidence links the noise to the dimmer and the parallel run, so you test one variable: the cable route.',
          },
        ],
        correctId: 'c_route',
      },
      {
        id: 'l11_card_transformer',
        title: 'Hum heard near the amplifier rack',
        details: [
          'Symptom: a steady hum heard in the room near the amp rack.',
          'Evidence: it stays when the whole system is muted.',
          'Evidence: it comes from one amplifier’s case, which is not hot, smoking or smelling.',
        ],
        choices: [
          {
            id: 'a_mech',
            text: 'Treat it as mechanical transformer hum: note it and report it for qualified service, and stop using it if it gets louder or hot, or gives off a smell',
            why: 'Right. A hum that is still there when the system is muted is acoustic, not in the signal. Internal faults are for a qualified technician.',
          },
          {
            id: 'b_cables',
            text: 'Swap every signal cable going to the amp, one after another, until you find the one that makes the hum, keeping the amp running while you test',
            why: 'The hum stays when the system is muted, so it is not coming through the signal path. Cable swaps test the wrong variable.',
          },
          {
            id: 'c_isolator',
            text: 'Add a signal isolator on the amplifier’s input to break the ground loop that is making the hum, since a hum from an amplifier is always a loop',
            why: 'An isolator works on signal-path loops. A transformer vibrating in its case is a mechanical sound.',
          },
        ],
        correctId: 'a_mech',
      },
      {
        id: 'l11_card_shock',
        title: 'Singer reports a shock from the mic',
        critical: true,
        details: [
          'Report: the singer says they felt a shock when their lips touched the mic during soundcheck.',
          'The singer has stepped back and is not touching anything.',
          'There is also a hum on that channel.',
        ],
        choices: [
          {
            id: 'a_stop',
            text: 'Stop, keep everyone off the mic and connected gear, secure the area and notify the responsible person',
            why: 'Right. A shock means there may be hazardous voltage, and that overrides all audio troubleshooting. The gear stays out of use until a qualified person has checked it, and the singer should get a medical check.',
          },
          {
            id: 'b_swap',
            text: 'Swap the mic cable first, to see whether the shock follows the cable or stays with the mic and its stand',
            why: 'Safety-critical failure. Carrying on with diagnosis keeps people touching gear that may be live. Stop first.',
          },
          {
            id: 'c_isolator',
            text: 'Fix the hum with a signal isolator, since the shock is probably caused by the same ground loop',
            why: 'Safety-critical failure. A shock is a possible electrical hazard, not a noise problem. Isolation is only for systems with no identified hazard.',
          },
          {
            id: 'd_cover',
            text: 'Put a foam windscreen on the mic so lips cannot touch metal, and carry on with the soundcheck',
            why: 'Safety-critical failure. Covering the mic does not remove the hazard, and the stand, cable and other gear may also be live.',
          },
        ],
        correctId: 'a_stop',
      },
    ],
  },
  checks: [
    {
      id: 'l11_q1',
      prompt: 'Someone reports a tingle from their guitar strings while touching a mic stand. What is your first action?',
      choices: [
        {
          id: 'a_levels',
          text: 'Check the channel levels first, to see whether a level that is set too high is causing the tingle',
          why: 'Dealing with a tingle report comes before any audio work, because people could get hurt. The levels can wait.',
          dangerous: true,
        },
        {
          id: 'b_shoes',
          text: 'Give them rubber-soled shoes so the current has no path, and continue',
          why: 'Footwear does not remove a possible hazard, and other people may touch the same gear.',
          dangerous: true,
        },
        {
          id: 'c_stop',
          text: 'Stop, keep everyone off the gear, secure the area and notify the responsible person',
          why: 'Right. A tingle or shock report overrides all troubleshooting.',
        },
      ],
      correctId: 'c_stop',
    },
    {
      id: 'l11_q2',
      prompt: 'No hazard was found. Hum appears when the laptop joins the system. Which test plan gives useful evidence?',
      choices: [
        {
          id: 'a_one',
          text: 'Change one thing at a time and listen after each change',
          why: 'Right. Each result then points to a single cause.',
        },
        {
          id: 'b_all',
          text: 'Swap all the cables at once to save time',
          why: 'If it works, you will not know which change mattered, and the fault may come back.',
        },
        {
          id: 'c_guess',
          text: 'Pick the most likely cause and fix it without testing',
          why: 'A guess without evidence can miss the real cause or add a new problem.',
        },
      ],
      correctId: 'a_one',
    },
    {
      id: 'l11_q3',
      prompt: 'You found the cause and fixed it. What finishes the job?',
      choices: [
        {
          id: 'a_none',
          text: 'Nothing; if it sounds fine at the end of the soundcheck, move on to the next job on the list for today',
          why: 'Without a check and a record, the next person starts from zero and could use gear that must stay out of use.',
        },
        {
          id: 'b_doc',
          text: 'Confirm the noise is gone at normal levels, then note the cause, the fix and any gear that must stay out of use',
          why: 'Right. Verify, then document, so the result can be trusted and repeated.',
        },
        {
          id: 'c_verbal',
          text: 'Tell the next crew about it if they ask; a problem that is fixed needs no written record',
          why: 'A spoken note can be lost. A short written record is part of the job.',
        },
      ],
      correctId: 'b_doc',
    },
  ],
  checkUnit: 'l11_check',
  takeaway: 'Always check for hazards first. Then gather evidence, change one thing at a time, and keep a written record.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Ground loop', 'Phantom Power', 'Cable Tester', 'Equipment Grounding Conductor'],
  details: [
    {
      title: 'What a cable tester can and cannot tell you',
      body: [
        'A cable tester checks a disconnected signal cable: whether each pin connects through, and whether it reaches the right pin at the other end.',
        'It cannot check building power wiring or tell you whether any outlet or device is free of hazards. Power outlet testers have their own limits, covered in Lesson 5.',
      ],
    },
  ],
  tour: [
    {
      id: 't_tree',
      anchor: 'ge.11.tree',
      says: 'The fault tree is drawn as boxes and arrows. The first box is always the hazard check.',
    },
    {
      id: 't_key',
      anchor: 'ge.11.key',
      says: 'The key names the hazard check, the stop-work path and symbol, the evidence card, the one-variable test, and the last box, Verify and document.',
    },
    {
      id: 't_cases',
      anchor: 'ge.11.cases',
      says: 'Five cases. Open one, read the evidence, then pick the first step you would take.',
    },
    {
      id: 't_evidence',
      anchor: 'ge.11.evidence',
      says: 'The evidence lists what is known about the open case before you choose.',
    },
    {
      id: 't_stop_work',
      anchor: 'ge.11.stop_work',
      says: 'The stop-work symbol marks a case where troubleshooting stays closed until you choose to stop and escalate.',
    },
    {
      id: 't_checks',
      anchor: 'ge.11.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['tree', 'key', 'cases', 'evidence', 'stop_work'],
  walkthrough: [
    {
      id: 'read_first_box',
      anchor: 'ge.11.tree',
      do: 'Find the first box of the fault tree.',
      notice: 'Every path through the tree starts at the hazard check.',
      why: 'Audio troubleshooting begins only when no hazard is found.',
    },
    {
      id: 'open_laptop_case',
      anchor: ['ge.11.cases', 'ge.11.evidence'],
      do: 'In the CASES list, open “Buzz with the laptop on its charger”.',
      notice: 'The evidence says no one reports a shock or tingle, and nothing is hot, wet or damaged.',
      why: 'With no hazard found, testing one variable at a time can start.',
      target: { control: 'card', value: 'l11_card_usb' },
      showMe: false,
    },
    {
      id: 'open_shock_case',
      anchor: ['ge.11.cases', 'ge.11.stop_work'],
      do: 'In the CASES list, open “Singer reports a shock from the mic”.',
      notice: 'This case carries the stop-work symbol. Troubleshooting stays closed until you choose to stop and escalate.',
      why: 'A shock report overrides all audio work, even when there is also a hum to fix.',
      target: { control: 'card', value: 'l11_card_shock' },
      showMe: false,
    },
    {
      id: 'read_last_box',
      anchor: 'ge.11.tree',
      do: 'Find the last box of the fault tree.',
      notice: 'The last box reads VERIFY AND DOCUMENT.',
      why: 'A fix is finished only when it has been checked and written down.',
    },
  ],
};
