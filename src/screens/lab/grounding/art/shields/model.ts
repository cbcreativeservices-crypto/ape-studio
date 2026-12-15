/**
 * Lesson 7 shields and phantom power — THE TECHNICAL TRUTH (charter §2 layer
 * 1). Pure, zero React / React Native: the node tests import it directly.
 *
 * Six views over one conceptual picture (lesson07 states): three shield
 * setups (A standard, B one-end exception, C transformer-isolated) and three
 * phantom views (mic powered, pin 1 open, through a transformer). Every view
 * is a list of conductors between named terminals, so a test can check what
 * the drawing claims: the shield on pin 1 at both ends in A, open at one end
 * in B, no conductor joining a transformer's primary and secondary, PE on
 * every Class I device in every view, and phantom power reaching the mic
 * only where a DC path exists from +48 V out on pins 2 and 3 and back on
 * pin 1 (phantomPowered computes it from the conductors, never a flag).
 *
 * XLR pins (both faces seen from the MATING FACE, the end that plugs in):
 * pin 1 shield, pin 2 positive (non-inverting), pin 3 negative (inverting).
 * The connector shell is a separate part from pin 1; nothing here joins them.
 * Nothing in any view lifts protective earth.
 */

export type ViewId = 'a_standard' | 'b_one_end' | 'c_transformer' | 'p_normal' | 'p_open_pin1' | 'p_transformer';
export const CONFIG_VIEWS: readonly ViewId[] = ['a_standard', 'b_one_end', 'c_transformer'];
export const PHANTOM_VIEWS: readonly ViewId[] = ['p_normal', 'p_open_pin1', 'p_transformer'];
export const ALL_VIEWS: readonly ViewId[] = [...CONFIG_VIEWS, ...PHANTOM_VIEWS];
export const isPhantom = (v: ViewId): boolean => PHANTOM_VIEWS.includes(v);
export const hasTransformer = (v: ViewId): boolean => v === 'c_transformer' || v === 'p_transformer';

/** The page opens on a working phantom picture: what the walk's first step
 *  asks for (A) is not on screen yet. Its fourth step comes back to this
 *  view, after A, B and C, to show the working mic before "pin 1 open". */
export const START_VIEW: ViewId = 'p_normal';

/* ── XLR pins on the mating face ─────────────────────────────────────────── */

export type PinNo = 1 | 2 | 3;
export const XLR_PIN_ROLE: Readonly<Record<PinNo, string>> = {
  1: 'shield',
  2: 'positive (non-inverting)',
  3: 'negative (inverting)',
};

/**
 * Pin centers on the MATING FACE, in face radii (x right, y down), with the
 * latch / key at the top. The male face (pins) has pin 1 upper left, pin 2
 * upper right, pin 3 at the bottom; the female face (sockets) is its mirror
 * image (pin 2 upper left, pin 1 upper right), because the two faces meet
 * face to face. src 'xlr.face' — TO VERIFY against a connector maker's
 * mating-face drawing before release (charter §4).
 * Checked 2026-12-15 (owner answer A2): both faces as drawn agree with the
 * common published pin-out picture of the two mating faces (one picture is
 * on file), so nothing was changed. No dimensioned drawing from the standard
 * or a maker was read: the key's place and the exact pin spacing stay on the
 * electrical reviewer's list.
 */
export const MALE_FACE: Readonly<Record<PinNo, { x: number; y: number }>> = {
  1: { x: -0.47, y: -0.27 },
  2: { x: 0.47, y: -0.27 },
  3: { x: 0, y: 0.52 },
};
export const FEMALE_FACE: Readonly<Record<PinNo, { x: number; y: number }>> = {
  1: { x: 0.47, y: -0.27 },
  2: { x: -0.47, y: -0.27 },
  3: { x: 0, y: 0.52 },
};

/* ── devices ─────────────────────────────────────────────────────────────── */

export type Side = 'L' | 'R';
export type Device = {
  name: string;
  /** Mains-powered, metal-cased, protectively earthed through its cord. */
  classI: boolean;
  /** Protective earth on its power cord (true for every Class I device in
   *  every view; nothing here can lift it). */
  pe: boolean;
  /** Its XLR as seen on the panel. */
  face: 'male' | 'female';
};

export function devices(v: ViewId): Readonly<Record<Side, Device>> {
  if (isPhantom(v)) {
    return {
      L: { name: 'MIC', classI: false, pe: false, face: 'male' },
      R: { name: 'MIXER INPUT', classI: true, pe: true, face: 'female' },
    };
  }
  return {
    L: { name: 'OUTPUT DEVICE', classI: true, pe: true, face: 'male' },
    R: { name: 'INPUT DEVICE', classI: true, pe: true, face: 'female' },
  };
}

/* ── conductors ──────────────────────────────────────────────────────────── */

/** Terminals: a device's pins and its chassis / PE / circuit points; the
 *  transformer's winding ends and each side's shield terminal; the phantom
 *  supply's two ends; the mic's power input. */
export type Terminal =
  | 'L.p1' | 'L.p2' | 'L.p3' | 'L.chassis' | 'L.pe' | 'L.circuit'
  | 'R.p1' | 'R.p2' | 'R.p3' | 'R.chassis' | 'R.pe' | 'R.circuit'
  | 'T.pri.a' | 'T.pri.b' | 'T.sec.a' | 'T.sec.b' | 'T.pri.shield' | 'T.sec.shield'
  | 'S.plus' | 'S.zero' | 'S.node'
  | 'open';

export type ConductorKind = 'pair' | 'shield' | 'bond' | 'pe' | 'winding' | 'feed' | 'supply';
export type Conductor = {
  id: string;
  kind: ConductorKind;
  from: Terminal;
  to: Terminal;
  /** Carries DC (a winding couples only AC between its two sides, and the
   *  two windings are never a conductor between the sides). */
  dc: boolean;
};

const c = (id: string, kind: ConductorKind, from: Terminal, to: Terminal, dc = true): Conductor => ({ id, kind, from, to, dc });

/** Inside each device: pin 1 to its chassis at the connector, PE to its
 *  chassis (Class I only), pins 2 and 3 to its circuit. */
function deviceInside(side: Side, d: Device): Conductor[] {
  const out = [c(`${side}.bond1`, 'bond', `${side}.p1`, `${side}.chassis`), c(`${side}.c2`, 'pair', `${side}.p2`, `${side}.circuit`), c(`${side}.c3`, 'pair', `${side}.p3`, `${side}.circuit`)];
  if (d.pe) out.push(c(`${side}.peBond`, 'pe', `${side}.pe`, `${side}.chassis`));
  return out;
}

export function conductors(v: ViewId): Conductor[] {
  const d = devices(v);
  const out: Conductor[] = [...deviceInside('L', d.L), ...deviceInside('R', d.R)];
  if (hasTransformer(v)) {
    out.push(
      c('cab.l2', 'pair', 'L.p2', 'T.pri.a'),
      c('cab.l3', 'pair', 'L.p3', 'T.pri.b'),
      c('pri', 'winding', 'T.pri.a', 'T.pri.b'),
      c('sec', 'winding', 'T.sec.a', 'T.sec.b'),
      c('cab.r2', 'pair', 'T.sec.a', 'R.p2'),
      c('cab.r3', 'pair', 'T.sec.b', 'R.p3'),
      c('shield.l', 'shield', 'L.p1', 'T.pri.shield'),
      c('shield.r', 'shield', 'T.sec.shield', 'R.p1'),
    );
  } else {
    out.push(c('cab.2', 'pair', 'L.p2', 'R.p2'), c('cab.3', 'pair', 'L.p3', 'R.p3'));
    if (v === 'b_one_end') out.push(c('shield', 'shield', 'L.p1', 'open'));
    else if (v !== 'p_open_pin1') out.push(c('shield', 'shield', 'L.p1', 'R.p1'));
    // p_open_pin1: the cable's pin 1 conductor is broken — no shield conductor
  }
  if (isPhantom(v)) {
    // The mixer's phantom feed: +48 V through two matched resistors to pins 2
    // and 3; the supply's 0 V to pin 1 (and so to the chassis).
    out.push(
      c('feed.2', 'feed', 'S.node', 'R.p2'),
      c('feed.3', 'feed', 'S.node', 'R.p3'),
      c('supply.plus', 'supply', 'S.plus', 'S.node'),
      c('supply.zero', 'supply', 'S.zero', 'R.p1'),
    );
  }
  return out;
}

/** Feed resistors: matched (equal) values, so pins 2 and 3 sit at the same
 *  DC voltage and the audio difference between them is unaffected. */
export const FEED_RESISTORS_MATCHED = true;
export const PHANTOM_NOMINAL_V = 48;

/** Joined terminals over the DC conductors (union-find). */
function dcGroups(list: readonly Conductor[]): (t: Terminal) => Terminal {
  const parent = new Map<Terminal, Terminal>();
  const find = (t: Terminal): Terminal => {
    let r = t;
    while (parent.has(r) && parent.get(r) !== r) r = parent.get(r)!;
    return r;
  };
  for (const k of list) {
    if (!k.dc || k.to === 'open' || k.from === 'open') continue;
    // A winding joins its own two ends (DC through the copper) but never the
    // other side; windings are listed per side, so this is exact.
    const a = find(k.from);
    const b = find(k.to);
    if (a !== b) parent.set(a, b);
    if (!parent.has(b)) parent.set(b, b);
  }
  return find;
}

/**
 * Does phantom power reach the mic? The mic draws its DC from pins 2 and 3
 * and returns it on pin 1, so it is powered only when its pins 2 / 3 are on a
 * DC path to the supply's +48 V AND its pin 1 is on a DC path to the supply's
 * 0 V, with the two paths separate (current must go out and come back).
 */
export function phantomPowered(v: ViewId): boolean {
  if (!isPhantom(v)) return false;
  const list = conductors(v).filter((k) => !(k.kind === 'pair' && k.to.endsWith('.circuit')));
  // The mic's pin-1 bond to its own (non-earthed) body is not a return.
  const g = dcGroups(list.filter((k) => !(k.id === 'L.bond1')));
  const out = g('L.p2') === g('S.plus') && g('L.p3') === g('S.plus');
  const back = g('L.p1') === g('S.zero');
  const separate = g('S.plus') !== g('S.zero');
  // A winding's two ends sit at the same DC voltage: a transformer between
  // the mic and the mixer leaves the mic's pins on no DC path at all.
  return out && back && separate;
}

/** Where the drawing shows +48 V (the mixer side of the pair). */
export function phantomOnPair(v: ViewId): 'whole' | 'mixer_side' | 'none' {
  if (!isPhantom(v)) return 'none';
  return v === 'p_transformer' ? 'mixer_side' : 'whole';
}

/* ── the drawing's KEY: exactly the lesson's figure.key, in its order ─────── */

export type KeySymbol = 'pin1' | 'pin2' | 'pin3' | 'pair' | 'shield' | 'shell' | 'chassis' | 'pe' | 'open' | 'primary' | 'secondary' | 'feed' | 'resistors' | 'return';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['pin1', 'pin2', 'pin3', 'pair', 'shield', 'shell', 'chassis', 'pe', 'open', 'primary', 'secondary', 'feed', 'resistors', 'return'];

/** Is this key line's symbol in the picture on screen? (dimmer when not) */
export function keyHere(sym: KeySymbol, v: ViewId): boolean {
  switch (sym) {
    case 'open':
      return v === 'b_one_end';
    case 'primary':
    case 'secondary':
      return hasTransformer(v);
    case 'feed':
    case 'resistors':
      return isPhantom(v);
    case 'return':
      return v === 'p_normal';
    default:
      return true;
  }
}

/* ── sources (to become docs/labs/grounding-electrical/SOURCES.md rows) ──── */

export const SOURCES = {
  'xlr.pins': 'XLR3 for balanced audio: pin 1 shield, pin 2 positive (non-inverting, "hot"), pin 3 negative (inverting, "cold") — lesson07.figure.key; spec §10.',
  'xlr.face': 'Mating-face pin layout (male pins 1 upper left, 2 upper right, 3 bottom; female mirrored), latch / key at the top. TO VERIFY against a connector maker’s mating-face drawing (charter §4).',
  'shield.std': 'Standard portable balanced cable: continuous shield on pin 1 at both ends; pin 1 to chassis at the connector (spec §10, lesson07.points).',
  'shield.b': 'One-end shield: a documented legacy line-level exception, drawn open at the input end; which end varies by documented practice (spec §10).',
  'xfmr': 'Isolation transformer: primary and secondary windings electrically separate; each side its own shield and reference (spec §10).',
  'phantom': 'Phantom power: nominal +48 V on pins 2 and 3 through matched feed resistors, DC return on pin 1; an ordinary isolation transformer does not pass it (spec §10).',
} as const;
