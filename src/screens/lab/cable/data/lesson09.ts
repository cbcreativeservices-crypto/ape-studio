/**
 * lesson09 data — "Handling & Inspection" (owner spec §5.9).
 * Pure data, zero React.
 *
 * SOURCE DISCIPLINE: every inspection fact and safety claim here is drawn from
 * the verified connector records (data/connectors.*.ts) — grip-the-plug-body,
 * damaged-cord removal and full-uncoil-under-load are VERIFIED claims in
 * mains_wall; latch behavior from xlr3/speakon/ethercon; bend-radius and
 * end-face care from toslink/opticalcon; Class II no-earth design from
 * iec_c7_c8; combo no-latch from combo_xlr_trs; label legibility from
 * bnc/iec_c13_c14/dc_barrel/ts_speaker_legacy. Items that are standard rigging
 * practice rather than record-verified (over-under coiling, end labeling,
 * right-angle crossing, no-knots) are marked STANDARD PRACTICE in comments and
 * flagged to the orchestrator.
 */

// ─────────────────────────────────────────────────────────────────────────────
// (a) Correct handling practices — chip-selected practice cards

export type HandlingPractice = {
  id: string;
  /** Chip label (short, uppercase). */
  label: string;
  /** Card headline. */
  title: string;
  /** Practice copy — record-consistent where the records cover it. */
  copy: string;
};

export const HANDLING_PRACTICES: HandlingPractice[] = [
  {
    id: 'grip_body',
    label: 'GRIP THE BODY',
    title: 'Connect and disconnect by the connector body',
    copy:
      'Never pull the cable. Yanking on the cord makes the strain relief fail and pulls conductors loose inside the connector. On a power plug, grip the plug itself, every time. The cable is there to carry signal or power; the connector body is the part to pull.',
  },
  {
    id: 'release_latch',
    label: 'RELEASE THE LATCH',
    title: 'Operate the release before pulling',
    copy:
      'Latching connectors are designed not to pull free: a locked XLR will not come out until you press its release tab, and a locked twist-lock will not turn back until you operate its release. If a connector resists, find the latch; do not pull harder.',
  },
  {
    id: 'support_weight',
    label: 'SUPPORT THE WEIGHT',
    title: 'Support the cable along its run',
    copy:
      'A cable should be supported along its run rather than hanging by the connector. Shells and receptacles are made to hold contacts together, not to carry weight. Years of cable strain make ports loose, wobbly and intermittent.',
  },
  {
    id: 'traffic_ramps',
    label: 'PROTECT FROM TRAFFIC',
    title: 'Cable ramps where cable meets traffic',
    copy:
      'Cords crossing walkways belong under cable ramps. A run through a traffic area or under scenery without protection is a hazard to people and to the cable. A power run through a traffic area is never safe without protection.',
  },
  {
    id: 'pinch_points',
    label: 'AVOID PINCH POINTS',
    title: 'Keep cable out of doors, edges and pinch points',
    copy:
      'Doors, sharp edges and pinch points cut jackets and crush what is inside. Crush and kink damage can be invisible from outside. The twisted pairs in a network cable and the fiber in an optical cable can both be damaged while the jacket still looks fine.',
  },
  {
    id: 'keep_dry',
    label: 'KEEP IT DRY',
    title: 'Dry connections, unless the assembly is rated',
    copy:
      'Keep connections dry unless the exact assembly is rated for the environment. Never handle energized power connections with wet hands, in rain, or in standing water — and outdoors, power belongs on GFCI- or RCD-protected circuits with rated cords and connectors.',
  },
  {
    // STANDARD PRACTICE: the both-ends labeling habit is textbook rigging
    // practice; the legibility requirement itself is record-derived
    // (bnc / iec_c13_c14 / dc_barrel / ts_speaker_legacy).
    id: 'label_ends',
    label: 'LABEL BOTH ENDS',
    title: 'Label both ends, keep every marking legible',
    copy:
      'Label both ends of a cable consistently, and keep printed ratings and jacket markings readable. The labeling tells you what a cable is; the connector shape never does. If a cable does not show what it is (speaker or instrument, cord gauge, impedance), do not trust it with a job.',
  },
  {
    // STANDARD PRACTICE: over-under coiling is standard rigging craft, not a
    // connector-record claim (owner list + lesson intro sanction the item).
    id: 'over_under',
    label: 'COIL OVER-UNDER',
    title: 'Over-under coiling for flexible signal cables',
    copy:
      'Coil flexible signal cables over-under: twist one loop one way and the next loop the other way. The cable then does not take on a permanent curl (called coil memory), and it lies flat when you run it out instead of kinking. Let the cable bend the way it naturally does; forcing the loops is how permanent twists start.',
  },
  {
    // Knot prohibition is STANDARD PRACTICE; bend-radius consequences are
    // record-derived (toslink / opticalcon_style / ethernet_8p8c).
    id: 'bend_radius',
    label: 'NO KNOTS, NO TIGHT BENDS',
    title: 'Respect bend radius; never knot a cable',
    copy:
      'Tight knots and tight-radius bends damage cables from the inside. Optical fiber is the extreme case: kinks, tight bends and crushing damage the fiber invisibly, and even a rugged trunk shell does not make the glass kink-proof. Copper pairs can also lose their geometry (the way they are twisted together) with nothing showing on the outside.',
  },
  {
    // STANDARD PRACTICE: separation/right-angle crossing is standard system
    // practice (lesson intro sanctions "keep power and signal apart").
    id: 'separation',
    label: 'SIGNAL APART FROM AC POWER',
    title: 'Separate signal from AC power; cross at right angles',
    copy:
      'Run signal cables and AC power apart, not bundled side by side. Where they must meet, cross them at right angles instead of running them parallel. That gives the least coupling (hum leaking from power into signal) over the shortest distance.',
  },
  {
    id: 'uncoil_reels',
    label: 'UNCOIL POWER REELS',
    title: 'Fully uncoil extension reels before a heavy load',
    copy:
      'An extension reel left coiled traps its own heat when it feeds a heavy load, because the layers of cable hold the heat in. Uncoil the reel fully before you put a heavy load on it.',
  },
  {
    id: 'defective_out',
    label: 'DEFECTIVE = OUT',
    title: 'Take damaged power cables out of service immediately',
    copy:
      'Cracked jackets, exposed conductors, heat-marked plugs, a missing ground pin: take the cord out of service the moment you see any of these. “It still works” does not mean the cord is safe. Repairing a power cord is a job for a qualified person only, never for a beginner.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// (b) The inspection eye — record-derived fault vocabulary (reference list)

export type FaultTerm = {
  id: string;
  term: string;
  /** What it looks like in the field — drawn from record inspectionPoints. */
  looksLike: string;
};

export const FAULT_VOCABULARY: FaultTerm[] = [
  {
    id: 'bent_missing_pins',
    term: 'BENT / MISSING PINS',
    looksLike:
      'Bent, pushed-in or missing contacts — look closely at the face of the connector. A power plug missing its ground pin is not safe; do not use it.',
  },
  {
    id: 'corrosion',
    term: 'CORROSION',
    looksLike:
      'Dull, darkened or corroded contact surfaces; oxidized copper at terminals. Corrosion adds resistance and makes a connection unreliable wherever it appears.',
  },
  {
    id: 'burn_marks',
    term: 'BURN MARKS',
    looksLike:
      'Melting, browning, scorching, pitting or a burnt smell at contacts or connector faces — signs that the contacts overheated, or that the connector was plugged in or unplugged under load.',
  },
  {
    id: 'cracked_bodies',
    term: 'CRACKED BODIES',
    looksLike: 'Cracks in shells or plug bodies, in the rounded lobes of a C5 power connector, or in the insulating washers that separate contacts.',
  },
  {
    id: 'loose_shells',
    term: 'LOOSE SHELLS',
    looksLike: 'Loose or spinning barrels, spread shell edges, screw-together bodies that have backed off.',
  },
  {
    id: 'broken_latches',
    term: 'BROKEN LATCHES',
    looksLike:
      'A latch that no longer clicks, no longer springs back, or no longer holds against a gentle tug. Check XLRs, locking power connectors and other connectors with locking shells.',
  },
  {
    id: 'strain_relief',
    term: 'DAMAGED STRAIN RELIEF',
    looksLike: 'Strain relief pulled out of the boot; the jacket slipping or twisting where it enters the connector.',
  },
  {
    id: 'jacket_cuts',
    term: 'JACKET CUTS',
    looksLike: 'Cut, cracked or split outer jacket anywhere along the run.',
  },
  {
    id: 'exposed_insulation',
    term: 'EXPOSED INSULATION',
    looksLike:
      'Inner conductors or their insulation visible where the jacket has pulled back or been cut. On a power cable this means immediate removal from service.',
  },
  {
    id: 'crush_kink',
    term: 'CRUSH / KINK',
    looksLike:
      'Kinks, crush marks, flattened sections, tight staples. The twisted pairs in a network cable and the fiber in an optical cable can be damaged invisibly — the jacket can look fine.',
  },
  {
    id: 'loose_strands',
    term: 'LOOSE STRANDS',
    looksLike:
      'Frayed or broken strands, or strands sticking out like whiskers, at terminations; stray strands that escape a clamp can bridge the terminals next to them.',
  },
  {
    id: 'optical_ends',
    term: 'CONTAMINATED OPTICAL ENDS',
    looksLike:
      'Dirty, scratched or chipped fiber end-faces (unplug both ends first, then look from an angle in good light; never bring a fiber end toward your eye); dust caps missing from unused ports and stored cables.',
  },
  {
    id: 'modular_latches',
    term: 'DAMAGED MODULAR LATCHES',
    looksLike: 'Snapped or weakened latch tabs on network plugs — the plug stays seated only by luck.',
  },
  {
    id: 'movement_intermittents',
    term: 'MOVEMENT INTERMITTENTS',
    looksLike:
      'Crackle, dropouts, or sound that cuts in and out when the cable is flexed or wiggled at the connector — a failing joint at the termination.',
  },
  {
    id: 'missing_ground',
    term: 'MISSING GROUND CONTACT',
    looksLike:
      'The ground pin is missing from a plug that was built with one. Remove the cord from service immediately. (A two-pole Class II cord never had one, by design.)',
  },
  {
    id: 'unreadable_labeling',
    term: 'UNREADABLE LABELING',
    looksLike:
      'Jacket printing or rating labels worn illegible — you can no longer tell what the cable is or what it may safely carry.',
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// (c) The Inspection Scene — 12 judged vignettes (8 faulty + 4 acceptable)

export type SceneJudgment = 'fault' | 'ok';

export type SceneItem = {
  id: string;
  /** Short field vignette the learner judges. */
  vignette: string;
  answer: SceneJudgment;
  /** Shown on a wrong pick — points back at the deciding detail. */
  nudge: string;
  /** Shown on the correct pick — fault + disposition, or why it passes. */
  explain: string;
};

export const SCENE_ITEMS: SceneItem[] = [
  {
    id: 'xlr_boot',
    vignette: 'An XLR whose boot slides freely and whose jacket turns inside the shell.',
    answer: 'fault',
    nudge: 'What is protecting the solder joints inside that shell from every pull on the cable?',
    explain:
      'Damaged strain relief — the terminations are taking every pull directly. Next, the cable will crackle when it is flexed, and then a conductor will go dead. Disposition: repair by a qualified person (re-termination), or remove it from service.',
  },
  {
    id: 'figure8_no_ground',
    vignette: 'A small audio player’s detachable power cord with only two poles — no ground contact anywhere on it.',
    answer: 'ok',
    nudge: 'Was this cord ever built with a third contact? The type of equipment decides which contacts a cord needs.',
    explain:
      'Passes. This is a two-pole Class II (figure-8) cord: the equipment protects users with double or reinforced insulation instead of a safety ground. The cord was designed without a third contact, so this is not a defect. A missing ground is only a fault on a plug that was built with one.',
  },
  {
    id: 'mains_jacket_cut',
    vignette: 'An extension cord with a cut in the jacket; the colored insulation of the inner conductors shows through.',
    answer: 'fault',
    nudge: 'One layer of this cable’s protection is already gone. What is left between your hand and the live wires?',
    explain:
      'A jacket cut exposing inner conductors on a power cable. Disposition: remove from service immediately — “it still works” does not mean the cord is safe. Repairing a power cord is a job for a qualified person only; never just tape over the cut.',
  },
  {
    id: 'ts_crackle',
    vignette: 'A ¼-inch instrument cable that crackles every time it is flexed near the plug.',
    answer: 'fault',
    nudge: 'The sound only happens when the cable moves at the plug. What does that tell you about where the fault is?',
    explain:
      'An intermittent fault that comes with movement — a joint at the termination is failing. Intermittent faults get worse, never better. Disposition: repair by a qualified person (re-termination), or remove it from service.',
  },
  {
    id: 'speakon_locked',
    vignette: 'A speakON that will not pull straight out, and will not twist back until its release is operated.',
    answer: 'ok',
    nudge: 'How is a correctly locked twist-lock supposed to behave under a firm tug?',
    explain:
      'Passes. The lock is doing its job. Insert the plug and twist it until it clicks. After that, a firm tug should NOT pull it free, and a gentle twist back should NOT turn it unless you operate the release. If it will not move, it is locked correctly; that is not a defect.',
  },
  {
    id: 'rj45_latch',
    vignette: 'A network plug whose latch tab has snapped off; it seats in the jack but slides back out on its own.',
    answer: 'fault',
    nudge: 'What was holding this plug in the jack — and what holds it now?',
    explain:
      'A damaged modular latch — nothing holds the plug in the jack anymore, so the connection can drop out at any time. Disposition: re-termination with a new plug by a qualified person, or remove the cable from service.',
  },
  {
    id: 'ground_pin_missing',
    vignette: 'A three-prong wall plug with the ground pin missing — it plugs in fine and the equipment powers up.',
    answer: 'fault',
    nudge: 'Powering up only proves that the line and neutral paths work. Which path did this plug lose?',
    explain:
      'A plug missing its ground pin is not safe, even if the equipment powers up — the ground pin carries fault current away so the fuse blows or the breaker trips; without it, a fault can leave the metal chassis live. Disposition: remove from service immediately; never use an adapter to get around the missing pin, and never ignore it.',
  },
  {
    id: 'combo_no_latch',
    vignette: 'A compact interface’s combo input that holds an XLR by friction only — no click on insertion.',
    answer: 'ok',
    nudge: 'Do all combo receptacles latch? Check whether this one was built with a latch before you judge it.',
    explain:
      'Passes. Many combo receptacles — including those on common compact interfaces — have no XLR latch at all, and the ¼-inch path is always friction-only. On these, having no click is normal and does not mean damage. Check the receptacle in front of you.',
  },
  {
    id: 'iec_heat',
    vignette: 'An IEC power cord browned around the coupler face, with a faint burnt smell.',
    answer: 'fault',
    nudge: 'What leaves brown marks and a smell on a power coupler — and does that get better on its own?',
    explain:
      'Heat discoloration and a burnt smell are signs of overheated contacts — a high-resistance connection that only gets hotter under load. Disposition: remove from service immediately.',
  },
  {
    id: 'optical_kinked',
    vignette: 'An optical cable stored in a tight knotted coil; one section is visibly kinked and both dust caps are missing.',
    answer: 'fault',
    nudge: 'This cable carries light through a thin fiber. What do a kink and an uncapped end-face each do to that?',
    explain:
      'Two faults at once: kinks and tight-radius bends damage the fiber invisibly, and uncapped end-faces collect dirt that can later look like an equipment problem. Disposition: a kinked fiber is suspect — remove it from service.',
  },
  {
    id: 'barrel_labels',
    vignette:
      'A power adapter whose barrel seats to full depth without wobble; the supply label and the label beside the device jack are both legible and agree — voltage, DC, polarity symbol and current.',
    answer: 'ok',
    nudge: 'Walk the checklist: seating, both labels legible, every item matched. Did any of them fail?',
    explain:
      'Passes. This is exactly what a healthy low-voltage power connection looks like: fully seated with no wobble, both labels legible, and every label item matched — voltage, DC type, polarity symbol, and supply current at or above the device’s requirement.',
  },
  {
    id: 'worn_printing',
    vignette:
      'A ¼-inch-to-¼-inch cable from the bin of loudspeaker cables. The jacket printing is completely worn away, and nothing says whether it is speaker or instrument cable.',
    answer: 'fault',
    nudge: 'Could you prove what this cable is before patching it? A continuity test will not tell you.',
    explain:
      'Unreadable labeling on a cable whose job depends on its construction — and a continuity test cannot tell speaker cable from instrument cable. Disposition: identify it by inspecting the construction at a connector, then RELABEL it before it returns to the shelf.',
  },
];

/** Lesson takeaway (LessonBanner idiom). */
export const L09_LESSON =
  'Hold the connector by its body, release the latch before pulling, support and protect the cable, and keep power and signal apart. Check a cable’s condition before you trust it. A faulty cable is repaired by a qualified person, relabeled, or removed from service; it never goes back in the rack as it is.';
