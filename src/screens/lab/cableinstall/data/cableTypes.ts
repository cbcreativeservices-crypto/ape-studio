/**
 * Cable Dressing & Installation Lab — CABLE TYPE CARDS (Module 2 workbench).
 *
 * Teaching stance: installation method FOLLOWS cable type and use case. Each
 * card carries the signal/application, whether it's typically permanent or
 * temporary (many are both — that is itself a lesson), and the PRIMARY
 * installation concerns an installer must check before routing it. No numeric
 * limits live here — those always come from the specific cable's manufacturer
 * documentation (see rules R-MECH-*).
 *
 * Training visualization colors — actual field cable colors vary (stated in
 * the UI wherever these tints render).
 */

export type CiCableClass =
  | 'mic'
  | 'line'
  | 'unbalanced'
  | 'speaker'
  | 'power'
  | 'network'
  | 'poe'
  | 'fiber'
  | 'coax'
  | 'control'
  | 'multipair'
  | 'snake'
  | 'tacfiber'
  | 'extension';

export type CiCableType = {
  id: CiCableClass;
  name: string;
  /** Training tint (visualization only — field colors vary). */
  tint: string;
  signal: string;
  use: 'permanent' | 'temporary' | 'both';
  useNote?: string;
  concerns: string[];
};

/**
 * Training color language for cable classes — visualization ONLY (field cable
 * colors vary). The ONE source of truth: every scene, chip dot and legend
 * takes its class color from here.
 *
 * CONTROL is near-white (owner 2026-09-28: it was #e0b25e, a gold almost
 * identical to SPEAKER's #ffd35e — ΔE ≈ 18 to normal vision, ≈ 17 under
 * deuteranopia). Near-white carries no hue, so it cannot collide with any of
 * the five hues around it: control ↔ speaker is now ΔE ≈ 64 (normal vision),
 * and control's closest pair in the set is ΔE ≈ 38 normal, 28 deuteranopia,
 * 18 protanopia, 34 tritanopia (Machado 2009 simulation, CIELAB) — no worse
 * than the set's existing pairs — at 17.2 : 1 on the lab's #0b0b0e background. (Grey jacketed control cable is common in the field
 * too, but that is incidental — this is a teaching color.)
 *
 * NETWORK is a mint green (review 2026-09-28: #37d97b sat ΔE ≈ 22 from
 * power red under deuteranopia — the most common colour-vision deficiency —
 * where the two looms run side by side in the rack). #2ee699 lifts that pair
 * to ΔE ≈ 32 deuteranopia / 33 protanopia and every protanopia pair to ≥ 31,
 * while staying plainly green and apart from analog cyan (ΔE ≈ 54). Left
 * as is, deliberately: analog ↔ network under TRITANOPIA stays ≈ 10 — six
 * hue classes cannot all separate for every deficiency, tritanopia is rare
 * (≈ 1 in 10 000), and the classes are also told apart by the chip labels,
 * the managers they dress and the connectors they land on.
 */
export const CI_CLASS_TINTS = {
  power: '#ff5a48',
  analog: '#4fd0e0',
  network: '#2ee699',
  speaker: '#ffd35e',
  fiber: '#c77dff',
  control: '#eef0f3',
} as const;

/** The class key in words, for captions (keep in step with the tints). */
export const CI_CLASS_KEY =
  'red = AC power · cyan = analog audio · green = network · yellow = loudspeaker · white = control and coax · violet = fiber';

export const CI_CABLE_TYPES: CiCableType[] = [
  {
    id: 'mic',
    name: 'Microphone cable',
    tint: CI_CLASS_TINTS.analog,
    signal: 'Mic-level balanced analog audio (very low level)',
    use: 'both',
    useNote: 'Flexible stage cable is for portable use — permanent runs use cable rated for the space.',
    concerns: ['Very low signal level, so it picks up interference easily', 'Shield integrity end to end', 'Strain relief at connectors', 'Wear from repeated bending on stages'],
  },
  {
    id: 'line',
    name: 'Balanced line cable',
    tint: CI_CLASS_TINTS.analog,
    signal: 'Line-level balanced analog audio',
    use: 'both',
    concerns: ['How the shield and its drain wire are connected', 'Routing near power and dimmed lighting circuits', 'Wire pairs still evenly twisted and undamaged', 'Documented at both ends'],
  },
  {
    id: 'unbalanced',
    name: 'Unbalanced audio cable',
    tint: CI_CLASS_TINTS.analog,
    signal: 'Unbalanced (single-conductor + shield) audio',
    use: 'both',
    useNote: 'The audio connection most likely to pick up interference — keep runs short and away from noise sources.',
    concerns: ['It cannot cancel noise the way a balanced cable can (no common-mode rejection), so route and length matter most', 'The shield is also the return path for the signal, so a damaged shield can cause hum', 'Keep away from noisy sources'],
  },
  {
    id: 'speaker',
    name: 'Loudspeaker cable',
    tint: CI_CLASS_TINTS.speaker,
    signal: 'Amplifier output — far more current than a mic or line signal',
    use: 'both',
    concerns: ['Conductor size vs. load & length', 'Connector integrity under current', 'Physical protection (it gets moved with gear)', 'Never confuse it with a mic or line cable'],
  },
  {
    id: 'power',
    name: 'AC power cable',
    tint: CI_CLASS_TINTS.power,
    signal: 'AC power',
    use: 'both',
    useNote: 'Permanent electrical wiring must be installed by appropriately qualified personnel under applicable local requirements.',
    concerns: ['Electrical safety & approved cable type for the space', 'Physical protection', 'A route planned together with the signal routes', 'Applicable electrical code governs'],
  },
  {
    id: 'network',
    name: 'Ethernet / data cable',
    tint: CI_CLASS_TINTS.network,
    signal: 'Balanced twisted-pair data (increasingly carries audio — Dante/AVB/AES67)',
    use: 'both',
    concerns: ['Pair geometry (the even twist of each wire pair) — crushing or kinking it hurts performance', 'Bend and pulling limits per spec', 'Bundle/termination quality', 'Category & rating match the application'],
  },
  {
    id: 'poe',
    name: 'PoE network cable',
    tint: CI_CLASS_TINTS.network,
    signal: 'Twisted-pair data + DC power to devices',
    use: 'both',
    concerns: ['Protect the twisted pairs just as you would in any data cable', 'Heat in large powered bundles — follow applicable guidance', 'The connectors carry power too, so good terminations matter even more'],
  },
  {
    id: 'fiber',
    name: 'Fiber-optic cable',
    tint: CI_CLASS_TINTS.fiber,
    signal: 'Carries light — immune to electrical interference (EMI), but physically fragile',
    use: 'both',
    concerns: ['Sensitive to bends: tight curves (macrobends) and tiny bends caused by pressure (microbends)', 'Pulling force limits — pull on the strength member (the tough part made for pulling), never on the fiber', 'Connector cleanliness', 'Crush protection'],
  },
  {
    id: 'coax',
    name: 'Coaxial cable',
    tint: CI_CLASS_TINTS.control,
    signal: 'RF, video and digital audio (antenna feeds, word clock, AES3-id)',
    use: 'both',
    concerns: ['Impedance depends on geometry — kinks are permanent damage', 'Bend limits per spec', 'Poor connectors are a leading cause of faults'],
  },
  {
    id: 'control',
    name: 'Control cable',
    tint: CI_CLASS_TINTS.control,
    signal: 'GPIO (simple on/off control lines), serial, dimming/control protocols',
    use: 'both',
    concerns: ['Identify the protocol before routing', 'Dimmer runs are POWER, not control, and a classic NOISE SOURCE — plan what runs beside them', 'Documentation prevents mystery wires'],
  },
  {
    id: 'multipair',
    name: 'Multipair audio cable',
    tint: CI_CLASS_TINTS.analog,
    signal: 'Many balanced pairs in one jacket (installs, panels)',
    use: 'permanent',
    concerns: ['Heavier — let supports carry the weight, never the terminations', 'Needs a larger bend radius than a single-pair cable', 'Per-pair identification is essential'],
  },
  {
    id: 'snake',
    name: 'Stage snake / loom',
    tint: CI_CLASS_TINTS.analog,
    signal: 'Portable multichannel audio trunk',
    use: 'temporary',
    concerns: ['Heavy — protect from traffic & casters', 'Coil and deploy properly (over-under for single flexible cables; big snakes usually go on a reel)', 'Strain on the connectors and the fan-out (where the pairs split apart)'],
  },
  {
    id: 'tacfiber',
    name: 'Tactical fiber',
    tint: CI_CLASS_TINTS.fiber,
    signal: 'Rugged fiber trunk cable, made to be run out and packed up again',
    use: 'temporary',
    concerns: ['Still fiber inside — respect bend/crush limits', 'Connector caps & cleanliness in the field', 'Follow the manufacturer\'s procedure for running it out and storing it'],
  },
  {
    id: 'extension',
    name: 'Temporary extension / portable power',
    tint: CI_CLASS_TINTS.power,
    signal: 'Temporary AC power distribution (cords, cable assemblies)',
    use: 'temporary',
    useNote: 'Flexible cords are not a substitute for permanent building wiring.',
    concerns: ['Protection from traffic, doors, pinch points', 'Approved type & condition for the environment', 'Workplace/electrical rules apply to cord use'],
  },
];

export const cableTypeById = (id: CiCableClass) => CI_CABLE_TYPES.find((c) => c.id === id)!;
