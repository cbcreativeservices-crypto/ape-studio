/**
 * Grounding & Electrical Fundamentals Lab — Lesson 4, "Grounding, bonding and
 * fault paths" (owner spec §7; plan §4 row 4). Pure data, zero React.
 *
 * Simulator, READ-ONLY cases (one CASE tap key, nothing that switches a
 * ground off): normal; insulation fault to chassis with PE intact; PE missing
 * as a pre-existing defect (stop-work alert, no touch simulation, no shock
 * number); a separate intact double-insulated (Class II) device. Fault
 * current is drawn back to the SOURCE through the protective conductor,
 * never "into the ground / soil". The source's neutral-to-earth bond is an
 * abstract box, never a wiring guide; no learner is ever told to bond N and
 * PE anywhere.
 */
import type { LessonDef } from '../labTypes';

export const LESSON_04: LessonDef = {
  id: 'l04_grounding_paths',
  num: 4,
  title: 'Grounding, bonding and fault paths',
  purpose:
    '“Ground” means several different things in audio and power. Knowing which path does which job is what keeps a noise fix from removing someone’s protection.',
  points: [
    'Line (L) and neutral (N) carry the normal load current. Because neutral carries current, it can be hazardous too. It is never touched, and it is never used in place of a ground.',
    'Protective earth (PE) is a protective path, not a load return. In normal use it carries at most a small leakage current: a tiny current that seeps through equipment filters and insulation. In a fault it carries the fault current back to the source (the supply that feeds the building) so a breaker or fuse can switch the power off.',
    'Chassis, signal reference (the 0 V point the audio signal is measured from) and cable shield may be connected inside equipment by the maker’s design, but they are not automatically the same thing as PE, or as each other.',
    'A grounding electrode (a ground rod in the soil) is not, on its own, a path that lets a large fault current flow. Fault current returns to its source through the protective conductors; it does not simply vanish into the ground.',
    'Where neutral and PE are joined depends on the supply system and local rules. That is set by qualified people at the source, never done at equipment or outlets.',
  ],
  figure: {
    caption:
      'A conceptual drawing, not a wiring guide: a grounded source, with its neutral-to-ground bond shown only as an abstract box, feeds a Class I (grounded) device through L, N and PE. Arrows show the normal current path and the fault path. A separate small panel shows a signal cable’s shield and a device chassis.',
    key: [
      'L — line',
      'N — neutral',
      'PE — protective earth',
      'Source (with its N–PE bond shown as a box)',
      'Breaker / fuse (protective device)',
      'Load',
      'Chassis (exposed metal)',
      '× — insulation fault',
      'Normal current path',
      'Fault path (back to the source)',
      'Shield (signal cable panel)',
      'Signal reference (signal cable panel)',
    ],
  },
  interaction: {
    kind: 'simulator',
    unit: 'l04_sim',
    intro:
      'Four cases to compare: three of one grounded (Class I) device, and one of a double-insulated (Class II) device. Tap a case and follow the arrows. This is a picture of paths, not a wiring diagram, and nothing on this page switches a ground off.',
    controls: [
      {
        id: 'case',
        label: 'CASE',
        note: 'Tap key: NORMAL, FAULT (PE INTACT), PE MISSING or CLASS II. It only changes the picture.',
      },
    ],
    states: [
      {
        id: 'normal',
        label: 'Normal operation',
        caption:
          'Current flows out on L, through the load, and back on N to the source. PE carries no load current, only a small leakage current at most.',
      },
      {
        id: 'fault_pe',
        label: 'Insulation fault, PE intact',
        caption:
          'Damaged insulation lets L touch the metal chassis. Fault current flows through the chassis and PE back to the source, and the breaker or fuse may disconnect the supply if the fault path and the protective device are adequate. Until the supply disconnects, the grounded metal can still carry a dangerous voltage.',
        alert:
          'STOP WORK. Do not touch the equipment. Keep others away and tell the person responsible for power. The device stays out of service until a qualified person repairs or replaces it.',
      },
      {
        id: 'pe_missing',
        label: 'PE missing (an existing defect)',
        caption:
          'This device’s PE connection was already broken. Then damaged insulation lets L touch the metal chassis. The chassis has no protective path back to the source, so its exposed metal can stay live, and the breaker or fuse may never switch the power off.',
        alert:
          'STOP WORK. Do not touch the equipment or anything connected to it. Keep others away and tell the person responsible for power. The device stays out of service until a qualified person repairs or replaces it.',
      },
      {
        id: 'class2',
        label: 'Double insulated (Class II)',
        caption:
          'A separate, intact Class II device. Two layers of insulation, or one reinforced layer, keep live parts away from anything you can touch, so it is designed without PE. It is a different design, not a Class I device with its ground missing.',
      },
    ],
  },
  checks: [
    {
      id: 'l04_q1',
      prompt: 'On a Class I (grounded) device, which conductor is the protective path for fault current?',
      choices: [
        {
          id: 'a_neutral',
          text: 'N, because neutral is connected to ground at the source anyway',
          why: 'Neutral carries normal load current and can be hazardous. Being joined to ground somewhere upstream does not make it a protective conductor at your equipment, and it is never a substitute for PE.',
        },
        {
          id: 'b_shield',
          text: 'The audio cable’s shield',
          why: 'A shield protects the signal from interference. It is not a protective fault path and is never relied on as one.',
        },
        {
          id: 'c_pe',
          text: 'PE, the protective earth',
          why: 'Right. PE carries fault current back to the source so the breaker or fuse can switch the power off.',
        },
      ],
      correctId: 'c_pe',
    },
    {
      id: 'l04_q2',
      prompt: 'A power cord’s ground pin is damaged, and the system is buzzing. What is the correct response?',
      choices: [
        {
          id: 'a_remove',
          text: 'Take the cord and its device out of service and report it. The buzz is solved separately, on the signal side, never by removing or repurposing protective grounding',
          why: 'Right. Damaged grounding is a safety defect first. Noise has signal-side remedies that leave PE intact.',
        },
        {
          id: 'b_keep',
          text: 'Keep using it for now; the buzz is a signal problem, so the power cord can wait until after the show is over and all of the gear is packed away',
          why: 'A damaged ground pin is a power-safety defect whatever the buzz is doing. Take the cord out of service.',
        },
        {
          id: 'c_helps',
          text: 'Leave it as it is, because a damaged ground pin sometimes reduces hum and may be helping here, and the cord itself still carries power normally to the device',
          why: 'Hum is never a reason to keep a damaged protective path. Noise is solved without touching PE.',
        },
      ],
      correctId: 'a_remove',
    },
    {
      id: 'l04_q3',
      prompt:
        'The signal panel shows a device’s metal case and the braided layer wrapped around a mic cable’s two signal wires. Which labels are correct?',
      choices: [
        {
          id: 'a_pe_neutral',
          text: 'Case = PE; braid = neutral',
          why: 'The case is chassis, which may be connected to PE by design but is not the PE conductor. The braid is a shield, never a neutral.',
        },
        {
          id: 'b_chassis_shield',
          text: 'Case = chassis; braid = shield',
          why: 'Right. The case is the chassis; the braid is the cable’s shield, separate from the two signal wires.',
        },
        {
          id: 'c_shield_ref',
          text: 'Case = shield; braid = signal reference',
          why: 'A shield is the layer around the signal wires, so the case cannot be it. The braid is that shield.',
        },
      ],
      correctId: 'b_chassis_shield',
    },
  ],
  checkUnit: 'l04_check',
  takeaway:
    'Never remove or repurpose protective grounding to solve noise. PE is there to carry fault current back to the source, and noise has signal-side fixes.',
  // Exact live glossary names only (Comp A check 2026-11-29 + cable lab list 2026-08-15).
  glossary: ['Equipment Grounding Conductor', 'Safety ground', 'Neutral Conductor', 'Ground Fault', 'Bonding', 'Chassis Ground'],
  details: [
    {
      title: 'Why the soil is not the return path',
      body: [
        'A grounding electrode connects the electrical system to the soil, which helps with things such as lightning and keeping voltages stable.',
        'But soil has far too much resistance to carry a fault current large enough to trip a breaker quickly. The path that lets a large fault current flow quickly is the protective conductor network back to the source.',
      ],
    },
    {
      title: 'Where neutral meets ground',
      body: [
        'In many supply systems, neutral and protective earth are joined at one designated point near the source. Other systems are arranged differently.',
        'That point, and whether it exists, is set by the supply design and local rules. It is never something done at equipment, outlets or adapters.',
      ],
    },
    {
      title: 'A little current on PE',
      body: [
        'Equipment filters and long cords can let a small leakage current flow on PE in normal use.',
        'That is why PE is called a protective path rather than a wire that never carries any current. It is still never a load return.',
      ],
    },
  ],
  tour: [
    {
      id: 't_paths',
      anchor: 'ge.04.paths',
      says: 'A grounded source feeds a device through three conductors: L (line), N (neutral) and PE (protective earth). Arrows show where the current goes. This drawing shows paths. It is not a wiring guide.',
    },
    {
      id: 't_key',
      anchor: 'ge.04.key',
      says: 'The key names L, N, PE, the source, the breaker or fuse, the load, the chassis (the metal case), the fault mark and both paths.',
    },
    {
      id: 't_case',
      anchor: 'ge.04.case',
      says: 'CASE holds four cases to compare. No control on this page removes a ground.',
    },
    {
      id: 't_shield_panel',
      anchor: 'ge.04.shield_panel',
      says: 'The small panel shows the shield of a signal cable and the chassis of a device. It is separate from the power drawing.',
    },
    {
      id: 't_alert',
      anchor: 'ge.04.alert',
      says: 'In the PE MISSING case, a STOP WORK alert appears on the chassis.',
    },
    {
      id: 't_checks',
      anchor: 'ge.04.checks',
      says: 'The quick checks come at the end of the page. Answer each one to finish the lesson.',
    },
  ],
  introduces: ['paths', 'key', 'case', 'shield_panel', 'alert'],
  walkthrough: [
    {
      id: 'case_normal',
      anchor: ['ge.04.case', 'ge.04.paths'],
      do: 'Tap CASE and pick NORMAL.',
      notice: 'Arrows run out on L, through the load, and back on N. No arrows run on PE.',
      why: 'In normal use the load current flows on L and N only. PE carries none of it.',
      target: { control: 'case', value: 'normal' },
    },
    {
      id: 'case_fault_pe',
      anchor: ['ge.04.case', 'ge.04.paths'],
      do: 'Tap CASE and pick FAULT (PE INTACT).',
      notice: 'The fault arrows run through the chassis and along PE, back to the source.',
      why: 'PE gives the fault current an easy path back to the source, not through the soil. That large current is what lets the breaker or fuse switch the power off.',
      target: { control: 'case', value: 'fault_pe' },
    },
    {
      id: 'case_pe_missing',
      anchor: ['ge.04.case', 'ge.04.alert'],
      do: 'Tap CASE and pick PE MISSING.',
      notice: 'A STOP WORK alert appears on the chassis, and no fault arrows run on PE: the fault current has no path back to the source.',
      why: 'Without PE, the metal case can stay live and the breaker may never switch the power off. The response is to stop, keep clear and report.',
      target: { control: 'case', value: 'pe_missing' },
      // A stop-work view is always reached by the learner, never by "Show me".
      showMe: false,
    },
    {
      id: 'case_class2',
      anchor: ['ge.04.case', 'ge.04.paths'],
      do: 'Tap CASE and pick CLASS II.',
      notice: 'This device has no PE conductor, and it does not need one: its live parts are kept behind two layers of insulation, or one reinforced layer.',
      why: 'Double insulation is a different design. It is not a grounded device with its ground missing.',
      target: { control: 'case', value: 'class2' },
    },
  ],
};
