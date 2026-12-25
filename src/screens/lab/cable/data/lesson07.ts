/**
 * lesson07 data — "Power Connectors & Electrical Safety" (owner spec §5.7).
 * Pure data, zero React.
 *
 * SAFETY-CRITICAL: every factual statement below is drawn from (or derived
 * verbatim-faithfully from) the VERIFIED connector records in
 * connectors.power.ts and connectors.recognition.ts — per-item source notes
 * inline. Nothing here is a new claim. Scope is identification, inspection
 * and safe use ONLY — no wiring instruction anywhere.
 */
import type { ConnectorId } from '../cableTypes';
import type { ConnectorInk } from '../connectorInks';

// ─────────────────────────────────────────────────────────────────────────────
// (a) Lead card — AC mains vs low-voltage DC

export type L07Lead = { title: string; body: string };

export const L07_LEAD: L07Lead[] = [
  {
    // Sources: lesson01 ac_mains category blurb (ratified lesson copy) +
    // mains_wall.constructionNote (three conductors: line/neutral/earth).
    title: 'AC POWER',
    body:
      'Wall power — the building’s electrical system. A grounded cord has three conductors: line, neutral and safety ground. It runs the equipment, it is dangerous to handle carelessly, and it never shares a connector with signal.',
  },
  {
    // Sources: lesson01 dc_power category blurb + dc_barrel.constructionNote
    // ("nothing in the cord or the plug indicates voltage, polarity or
    // current — only the printed labels do") + dc_barrel caution ("the wrong
    // supply destroys equipment even where it cannot shock anyone").
    title: 'LOW-VOLTAGE DC',
    body:
      'Power for small devices, delivered by adapters and supplies. Voltage, polarity and current capacity must all match the device — and nothing on the plug tells you any of them; only the printed labels do. The wrong supply can destroy equipment even where the voltage is too low to harm a person.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// (b) Card browser — the 10 core power records in three families

export type L07GroupId = 'wall_iec' | 'powercon' | 'dc_negotiated';

export type L07Entry = { id: ConnectorId; chip: string };

export type L07Group = {
  id: L07GroupId;
  label: string;
  /** One-line family framing — sourced from the family's own records. */
  blurb: string;
  connectors: L07Entry[];
};

export const POWER_GROUPS: L07Group[] = [
  {
    id: 'wall_iec',
    label: 'WALL & IEC',
    // Source: iec_c13_c14.constructionNote ("The coupler tells you nothing
    // about the voltage or the gauge behind it; the printed rating on the
    // cord jacket does") + friction locking on all five records.
    blurb:
      'AC power connections that are held in only by friction. The coupler shape never tells you the voltage or the cord rating behind it — the printed markings do.',
    connectors: [
      { id: 'mains_wall', chip: 'WALL PLUG' },
      { id: 'iec_c13_c14', chip: 'IEC C13/C14' },
      { id: 'iec_c19_c20', chip: 'IEC C19/C20' },
      { id: 'iec_c5_c6', chip: 'IEC C5/C6' },
      { id: 'iec_c7_c8', chip: 'IEC C7/C8' },
    ],
  },
  {
    id: 'powercon',
    label: 'powerCON',
    // Sources: powercon_xx.constructionNote ("the locking shell changes
    // reliability, not the stakes"), both records' notInterchangeableWith
    // (families do not intermate) and hotPlug (de-energize first default).
    blurb:
      'Locking AC power connectors for the stage. The lock makes the connection more reliable, but the power is just as dangerous. The two families do not mate with each other despite the shared name. The original family must never be connected or disconnected under power. Some TRUE1 models are rated to be disconnected under a live load, but check the exact product. For both families, always switch the power off first.',
    connectors: [
      { id: 'powercon_xx', chip: 'powerCON 20 A' },
      { id: 'powercon_true1', chip: 'powerCON TRUE1' },
    ],
  },
  {
    id: 'dc_negotiated',
    label: 'DC & NEGOTIATED',
    // Sources: dc_barrel.pinouts verifyAgainst (labels govern),
    // usb_c_power.advantages ("voltage rises only after both ends agree"),
    // poe.advantages ("a compliant source powers only devices that ask for it").
    blurb:
      'Low-voltage power comes in three forms. With a barrel connector, you must read the printed labels on the supply and the device. USB-C raises the voltage only after the two ends agree on it (negotiation). Standards-based PoE powers only devices that ask for it.',
    connectors: [
      { id: 'dc_barrel', chip: 'DC BARREL' },
      { id: 'usb_c_power', chip: 'USB-C POWER' },
      { id: 'poe', chip: 'PoE' },
    ],
  },
];

/** Every diagram ink used across the ten power records' pinouts (legend). */
export const L07_INKS: ConnectorInk[] = [
  'lineHot',
  'neutral',
  'groundEarth',
  'dcPos',
  'dcNeg',
  'dataA',
  'dataB',
];

// ─────────────────────────────────────────────────────────────────────────────
// (c) The never list — flat statements, each sourced from record
//     commonMistakes / cautions / inspectionPoints. Order per owner spec.

export const NEVER_ITEMS: string[] = [
  // mains_wall.commonMistakes (ground pin removal/adaptation)
  'Removing a ground pin, bending it back, or using an adapter that bypasses it so a plug will fit.',
  // mains_wall.commonMistakes (ground-lift adapter; hum solved on signal side)
  'Using a three-to-two “ground-lift” adapter to cure hum. The fix for hum is on the signal side. The safety ground always stays connected.',
  // mains_wall.commonMistakes + inspectionPoints (damaged cord in service)
  'Using a power cable with visible damage — cracked jacket, exposed conductors, heat marks.',
  // nema_twist_lock / stage_pin cautions ("never tape it up", "never tape or improvise")
  'Taping over damage and putting the cable back in service.',
  // mains_wall.commonMistakes (cord-yanking)
  'Pulling a plug out by its cable instead of gripping the plug body.',
  // mains_wall.commonMistakes (wet hands / rain while energized)
  'Handling energized connectors with wet hands or in rain.',
  // mains_wall.commonMistakes + powercon_xx.commonMistakes (standing water)
  'Making or leaving power connections in standing water.',
  // mains_wall.inspectionPoints (missing/bent/heat-marked contacts leave service)
  'Using a connector with missing, bent or burned contacts.',
  // powercon_xx.directionality ("never force, never adapt") + iec records
  // ("never modify a coupler to force the fit"; keying protects the wiring)
  'Forcing a connector into a mating part it was not built for, or using an adapter to join connector types that are shaped not to fit each other.',
  // mains_wall.commonMistakes (male-to-male mains cable)
  'Building or using a male-to-male power cable — for any purpose. The free end carries live, exposed pins the instant the other end is plugged in.',
  // mains_wall.safety.cautions ("Never defeat polarization or grounding";
  // GFCI required in damp/outdoor locations) + keying-protection claims.
  // Derived phrasing — flagged for owner review.
  'Bypassing any built-in protection — polarization, grounding, connector keying — or powering a damp or outdoor location without the ground-fault (GFCI / RCD) protection it requires.',
  // powercon_xx.commonMistakes ("a loudspeaker connector is never used for
  // mains, and a mains connector is never used for loudspeakers")
  'Using a signal or loudspeaker connector for AC power, or an AC power connector for loudspeakers — in either direction.',
  // mains_wall.safety.cautions ("Internal wiring, termination or repair of any
  // mains plug, cord or receptacle is qualified-person work — never beginner work")
  'Internal wiring, termination or repair of any AC power connector by anyone but a qualified person.',
];

// ─────────────────────────────────────────────────────────────────────────────
// (d) Qualified-person recognition — the four records whose tier badge
//     renders the boundary. Viewing only; no exercises.

export const QP_CONNECTORS: L07Entry[] = [
  { id: 'nema_twist_lock', chip: 'NEMA TWIST-LOCK' },
  { id: 'stage_pin', chip: 'STAGE PIN' },
  { id: 'cam_type', chip: 'CAM FEEDER' },
  { id: 'socapex_style', chip: 'MULTICIRCUIT' },
];

/** Lead sentence for the qualified-person section (derived from the four
 *  records' shared cautions: recognize, keep clear, report — never handle). */
export const QP_LEAD =
  'You will see four more power connectors on real stages and job sites. Your job at this level is complete when you can name each one and what it carries. Connecting, disconnecting and repairing them belongs to qualified persons — the badge on every card marks that boundary.';

// ─────────────────────────────────────────────────────────────────────────────
// Knowledge check — 4 questions; ALL must be solved for unit credit.
// (Lesson 12 owns the persisted SAFETY_UNITS — these gate only l07_power.)

export type L07Check = {
  question: string;
  options: string[];
  correctIdx: number;

  /** A wrong option's own reason, by authored index (CheckSpec.why; phase 2). */

  why?: Record<number, string>;
  reveal: string;
  wrongHint?: string;
};

export const L07_CHECKS: L07Check[] = [
  {
    // Source: mains_wall.commonMistakes (ground-lift adapter; hum solved on
    // the signal side) + pinout note ("Never removed, never bypassed").
    question:
      'A rack hums whenever it connects to the PA. A three-to-two “ground-lift” adapter on its power cord would silence it. What is the correct move?',
    options: [
      'Use the adapter — a clean signal matters most during the show',
      'Diagnose the hum on the signal side; the safety ground stays',
      'Remove the ground pin so no adapter is needed',
      'Lift the ground only until the hum is fixed properly',
    ],
    correctIdx: 1,
    why: {
      0: 'Lifting the safety ground makes the chassis a shock risk if a fault happens. Never give up that protection for a cleaner sound.',
      2: 'Removing the ground pin defeats the protection the same way the adapter does.',
      3: 'That still leaves the rack with no protection until the hum is fixed. The ground stays connected the whole time.',
    },
    reveal:
      'Hum is solved with isolation transformers, balanced lines and proper grounding practice — such as powering the whole system from one source — never by defeating the safety ground. The ground pin is what keeps a fault from energizing the equipment chassis.',
    wrongHint: 'The safety ground is there to protect lives. Is it ever right to remove it just to stop a hum?',
  },
  {
    // Source: iec_c13_c14.commonMistakes ("damaged mains cords leave service
    // immediately") + mains_wall.commonMistakes ("because it still works").
    question:
      'An IEC power cord has a cracked coupler, but the amplifier it feeds powers up and runs fine. What should you do with the cord?',
    options: [
      'Keep using it — it clearly works',
      'Tape the crack and keep it as a backup',
      'Take it out of service immediately',
      'Keep it, but only for low-power gear',
    ],
    correctIdx: 2,
    why: {
      0: 'Working today is not the test: a cracked coupler can expose live parts or fail under load.',
      1: 'Tape does not restore the insulation rating. A damaged cord is not a backup.',
      3: 'Less current does not make exposed or cracked parts safe to handle.',
    },
    reveal:
      'Take a damaged power cord out of service immediately. A cracked coupler, heat marks or a loose strain relief rules a cord out, even when the equipment still powers up. “It still works” is not a safety test.',
    wrongHint: 'Powering up shows only that current can flow. It does not show that the damaged cord is safe.',
  },
  {
    // Source: the central lab principle (CORE_PRINCIPLE) + iec_c13_c14
    // ("treating a cord that fits as proof…") + dc_barrel ("physical fit
    // proves nothing").
    question: 'A power connector slides into an inlet with a perfect fit. What does that fit prove?',
    options: [
      'The voltage is correct for the equipment',
      'The cord is rated for the load',
      'The connection is safe to energize',
      'Only that the shapes mate — nothing else',
    ],
    correctIdx: 3,
    why: {
      0: 'The same shape can be used at different voltages. A good fit does not tell you the supply voltage.',
      1: 'The same plug can come on a cord rated for far less current than the load draws.',
      2: 'Fit says nothing about damage, ratings or wiring. Check before you power up.',
    },
    reveal:
      'A connector fitting into a receptacle does not prove the connection is correct or safe. The same coupler ships on cords of different gauges and regional voltages; identical barrels ship on supplies of different voltages and polarities. Go by the ratings and labels, never by the fit.',
    wrongHint: 'Identical plugs ship on very different cords and supplies. What does the shape alone actually tell you?',
  },
  {
    // Source: mains_wall.safety.cautions ("Internal wiring, termination or
    // repair … is qualified-person work — never beginner work").
    question: 'A power plug on a stage cable needs rewiring. Who does that work?',
    options: [
      'Anyone careful, once the cable is unplugged',
      'Whoever is free when it fails',
      'A qualified person — and no one else',
      'A beginner, if a qualified person watches',
    ],
    correctIdx: 2,
    why: {
      0: 'Being careful does not make a person qualified. Wiring a power plug is a job for a qualified person only.',
      1: 'Being free is not the same as being qualified. This job always waits for a qualified person.',
      3: 'Having a qualified person watch does not make a beginner qualified. The qualified person must do the work.',
    },
    reveal:
      'Internal wiring, termination or repair of any power plug, cord or receptacle is a job for a qualified person only — never for a beginner. Unplugging the cable makes it safe to inspect and report, not to rewire.',
    wrongHint: 'Being careful is not enough here. The person must be qualified.',
  },
];

/** CheckDoneBanner copy once all four are genuinely solved. */
export const L07_DONE =
  'Lesson check complete — the ground stays connected, damaged cords come out of service, a good fit proves nothing, and AC wiring stays with qualified persons.';

/** Lesson takeaway (LessonBanner idiom) — derived from the power records'
 *  shared cautions and inspection discipline. */
export const L07_LESSON =
  'Treat power connectors with respect, not fear: know what each one carries, inspect before use, keep the safety ground intact, take anything damaged out of service on sight — and leave everything inside an AC power connector to a qualified person.';
