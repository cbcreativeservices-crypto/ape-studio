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
    'Line (L) and neutral (N) carry the normal load current. Neutral carries current too and can be hazardous; it is never a ground to touch or borrow.',
    'Protective earth (PE) is a protective path, not a load return. In normal use it carries at most a small leakage current. In a fault it carries the fault current back to the source so a breaker or fuse can disconnect.',
    'Chassis, signal reference and cable shield may be connected inside equipment by the maker’s design, but they are not automatically the same thing as PE, or as each other.',
    'An earth electrode (a ground rod in the soil) is not a low-impedance fault path on its own. Fault current returns to its source through the protective conductors; it does not simply vanish into the ground.',
    'Where neutral and PE are joined depends on the supply system and local rules. That is set by qualified people at the source, never done at equipment or outlets.',
  ],
  figure: {
    caption:
      'A conceptual drawing, not a wiring guide: a grounded source, with its neutral-to-earth bond shown only as an abstract box, feeds a Class I device through L, N and PE. Arrows show the normal current path and the fault path. A separate small panel shows a signal cable’s shield and a device chassis.',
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
      'Four read-only cases of the same kind of device. Tap a case and follow the arrows. This is a picture of paths, not a wiring diagram, and nothing on this page switches a ground off.',
    controls: [
      {
        id: 'case',
        label: 'CASE',
        note: 'Tap key: NORMAL, FAULT (PE INTACT), PE MISSING or CLASS II. A read-only comparison.',
      },
    ],
    states: [
      {
        id: 'normal',
        label: 'Normal operation',
        caption:
          'Current flows out on L, through the load, and back on N to the source. PE carries no load current, at most a small leakage.',
      },
      {
        id: 'fault_pe',
        label: 'Insulation fault, PE intact',
        caption:
          'Damaged insulation lets L touch the metal chassis. Fault current flows through the chassis and PE back to the source, and the breaker or fuse may disconnect the supply if the fault path and the protective device are adequate. Until it does, grounded metal is not guaranteed touch-safe.',
      },
      {
        id: 'pe_missing',
        label: 'PE missing (an existing defect)',
        caption:
          'This device’s PE connection was already broken before the same insulation fault. The chassis has no protective path back to the source, so its exposed metal can stay energized and nothing may disconnect.',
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
      prompt: 'On a Class I device, which conductor is the protective path for fault current?',
      choices: [
        {
          id: 'a_neutral',
          text: 'N, because neutral is connected to earth at the source anyway.',
          why: 'Neutral carries normal load current and can be hazardous. Being joined to earth somewhere upstream does not make it a protective conductor at your equipment, and it is never a substitute for PE.',
        },
        {
          id: 'b_shield',
          text: 'The audio cable’s shield.',
          why: 'A shield protects the signal from interference. It is not a protective fault path and is never relied on as one.',
        },
        {
          id: 'c_pe',
          text: 'PE, the protective earth.',
          why: 'Right. PE carries fault current back to the source so the protective device can disconnect.',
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
          text: 'Take the cord and its device out of service and report it. The buzz is solved separately, on the signal side, never by removing or repurposing protective grounding.',
          why: 'Right. Damaged grounding is a safety defect first. Noise has signal-side remedies that leave PE intact.',
        },
        {
          id: 'b_keep',
          text: 'Keep using it; the buzz is a signal problem, not a power problem.',
          why: 'A damaged ground pin is a power-safety defect whatever the buzz is doing. The cord leaves service.',
        },
        {
          id: 'c_helps',
          text: 'Leave it as it is, because a damaged ground sometimes reduces hum.',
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
          text: 'Case = PE; braid = neutral.',
          why: 'The case is chassis, which may be connected to PE by design but is not the PE conductor. The braid is a shield, never a neutral.',
        },
        {
          id: 'b_chassis_shield',
          text: 'Case = chassis; braid = shield.',
          why: 'Right. The case is the chassis; the braid is the cable’s shield, separate from the two signal wires.',
        },
        {
          id: 'c_shield_ref',
          text: 'Case = shield; braid = signal reference.',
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
        'An earth electrode connects the electrical system to the earth, which helps with things such as lightning and keeping voltages stable.',
        'But soil has far too much resistance to carry a fault current large enough to operate a breaker quickly. The low-impedance path for fault current is the protective conductor network back to the source.',
      ],
    },
    {
      title: 'Where neutral meets earth',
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
      says: 'A grounded source feeds a device through L, N and PE, and arrows show where current goes. It is a picture of paths, not a wiring guide.',
    },
    {
      id: 't_key',
      anchor: 'ge.04.key',
      says: 'The key names L, N and PE, the source, the breaker or fuse, the load, the chassis, the fault mark and both current paths.',
    },
    {
      id: 't_case',
      anchor: 'ge.04.case',
      says: 'CASE picks one of four read-only cases of the same kind of device. Nothing on this page switches a ground off.',
    },
    {
      id: 't_shield_panel',
      anchor: 'ge.04.shield_panel',
      says: 'The small panel shows a signal cable’s shield and a device chassis. It is separate from the power drawing.',
    },
    {
      id: 't_alert',
      anchor: 'ge.04.alert',
      says: 'When a case is a hazard, a STOP WORK alert appears on the chassis.',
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
      do: 'Tap CASE to NORMAL.',
      notice: 'Arrows run out on L and back on N. PE stays idle.',
      why: 'Normal load current never uses PE.',
      target: { control: 'case', value: 'normal' },
    },
    {
      id: 'case_fault_pe',
      anchor: ['ge.04.case', 'ge.04.paths'],
      do: 'Tap CASE to FAULT (PE INTACT).',
      notice: 'The fault arrows run through the chassis and PE back to the source, not into the soil.',
      why: 'A low-impedance path back to the source is what lets the breaker or fuse operate.',
      target: { control: 'case', value: 'fault_pe' },
    },
    {
      id: 'case_pe_missing',
      anchor: ['ge.04.case', 'ge.04.alert'],
      do: 'Tap CASE to PE MISSING.',
      notice: 'A STOP WORK alert appears on the chassis instead of a return path.',
      why: 'Without PE, exposed metal can stay energized. The only right response is stop, keep clear and report.',
      target: { control: 'case', value: 'pe_missing' },
      // A stop-work view is always reached by the learner, never by "Show me".
      showMe: false,
    },
    {
      id: 'case_class2',
      anchor: ['ge.04.case', 'ge.04.paths'],
      do: 'Tap CASE to CLASS II.',
      notice: 'There is no PE conductor at all, and none is needed.',
      why: 'Double insulation is a different design, not a defect.',
      target: { control: 'case', value: 'class2' },
    },
  ],
};
