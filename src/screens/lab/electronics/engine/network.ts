/**
 * Electronics Workbench Lab: the small, validated linear DC network solver.
 *
 * Serves Lessons 2, 3, 4 and 5 and Case A (through meter.ts and cable.ts).
 * PURE TypeScript, zero React. Node-loadable.
 *
 * MODEL (ideal):
 *   • resistor  {kind:'resistor', id, a, b, ohms}: an ideal linear resistor, ohms finite and > 0.
 *   • source    {kind:'source', id, plus, minus, volts}: an ideal DC voltage source (no internal
 *     resistance, no current limit; the bench supply's limit lives in supply.ts).
 *   • switch    {kind:'switch', id, a, b, closed}: closed = 0 Ω, open = no connection.
 *   • wire      {kind:'wire', id, a, b}: 0 Ω. An ideal ammeter in series is modeled as a wire and
 *     reports that wire's current (no burden voltage in this model).
 *   • open      {kind:'open', id, a, b}: a break (a removed link). Carries no current.
 *   Nets are plain strings. `Circuit.reference` names the 0 V net (not necessarily earth).
 *
 * METHOD: modified nodal analysis (spec §5) with Gaussian elimination and partial pivoting.
 *   1. Nets joined by 0 Ω parts (wires, closed switches) are merged into one "supernode".
 *   2. Each connected piece of the circuit is solved on its own, with conductance stamps for the
 *      resistors and one extra unknown (the current out of the + terminal) per source:
 *        Σ G·(Vn − Vm) over resistors at n  −  Σ j(sources with + at n)  +  Σ j(sources with − at n) = 0
 *        V(+) − V(−) = volts
 *   3. The current in each 0 Ω part is then found inside its supernode from Kirchhoff's current
 *      law. Where 0 Ω parts form a loop the ideal split is not decided by the circuit, so this
 *      model shares it as if every 0 Ω part had the same tiny resistance (the minimum-energy split).
 *   The Calculator Lab has formulas for series, parallel, the unloaded divider and Ohm's law /
 *   power, but not for a general network, so this solver holds its own algebra; the test file
 *   cross-checks it against those calculator functions on the spec's circuits.
 *
 * RESULTS (solveDc):
 *   • volts[net]: volts relative to the reference, or null for a FLOATING net (a net with no
 *     conducting path to the reference: "an unconnected point is not necessarily 0 V", spec §5).
 *   • current[partId]: amperes. Two-terminal parts: positive from a to b. Sources: positive OUT
 *     of the + terminal into the circuit. Open parts and open switches: 0.
 *   • power[partId]: watts. Resistors: power turned to heat (≥ 0). Sources: power SUPPLIED
 *     (positive when the source drives the circuit). Wires, switches, opens: 0.
 *   • A piece of circuit that does not touch the reference is still solved for its CURRENTS (a
 *     battery and resistor on their own still carry current); only its voltages are null.
 *   • NO SOURCE: a circuit with no source is valid. Every net connected to the reference reads
 *     0 V and every current is 0.
 *
 * REFUSALS (never a number, never NaN / Infinity; message is learner text):
 *   duplicate_id, bad_value (NaN, negative or zero ohms, a missing net name, an unknown part),
 *   no_reference, reference_not_in_circuit, shorted_source (a source's terminals joined by a
 *   0 Ω path), conflicting_sources (ideal sources joined directly that disagree),
 *   sources_in_parallel (ideal sources joined directly that agree: the share of current between
 *   them is not decided), net_not_in_circuit (equivalentResistance only), unsolvable (a guard).
 *
 * equivalentResistance(circuit, netA, netB): every source is REMOVED first. A voltage source that
 *   is switched off on this bench is treated as an OPEN output (the virtual bench supply
 *   disconnects its output when off), so its terminals no longer connect. A 1 V test source is
 *   then applied from netA (+) to netB (−): R = 1 V ÷ I. Not connected = { open: true } (a meter
 *   shows OL). The circuit's own reference is not used.
 *
 * RANGE: any finite volts; ohms finite and > 0 (the bench uses 100 Ω to 10 MΩ). Sizes are
 * bench-sized (tens of parts); the solver is O(n³) per piece.
 */
import { isFiniteNumber, tidy } from '../../grounding/engine/num.ts';

export type ResistorPart = { kind: 'resistor'; id: string; a: string; b: string; ohms: number };
export type SourcePart = { kind: 'source'; id: string; plus: string; minus: string; volts: number };
export type SwitchPart = { kind: 'switch'; id: string; a: string; b: string; closed: boolean };
export type WirePart = { kind: 'wire'; id: string; a: string; b: string };
export type OpenPart = { kind: 'open'; id: string; a: string; b: string };
export type Part = ResistorPart | SourcePart | SwitchPart | WirePart | OpenPart;

export type Circuit = { parts: readonly Part[]; reference: string };

export type NetworkRefusalReason =
  | 'duplicate_id'
  | 'bad_value'
  | 'no_reference'
  | 'reference_not_in_circuit'
  | 'shorted_source'
  | 'conflicting_sources'
  | 'sources_in_parallel'
  | 'net_not_in_circuit'
  | 'unsolvable';

export type NetworkRefusal = {
  ok: false;
  reason: NetworkRefusalReason;
  message: string;
  /** The parts (or nets) the refusal is about, for the drawing to mark. */
  ids?: string[];
};

export type DcSolution = {
  ok: true;
  /** Volts relative to the reference; null = floating (no path to the reference). */
  volts: Record<string, number | null>;
  /** Nets with no conducting path to the reference, in first-seen order. */
  floating: string[];
  /** Amperes per part id (see header for the sign). */
  current: Record<string, number>;
  /** Watts per part id (resistors: heat; sources: power supplied). */
  power: Record<string, number>;
  /** Every net in first-seen order. */
  nets: string[];
  /** False when the circuit has no source (every connected net then reads 0 V). */
  hasSource: boolean;
};

export type DcResult = DcSolution | NetworkRefusal;

export type EquivalentResistanceResult =
  | { ok: true; ohms: number; open?: undefined }
  | { ok: true; open: true; ohms?: undefined }
  | NetworkRefusal;

/** A voltage difference between two nets, valid even on a floating piece. */
export type NetDifferenceResult =
  | { ok: true; connected: true; volts: number }
  | { ok: true; connected: false }
  | NetworkRefusal;

// ── refusal text (learner text, brief §3) ───────────────────────────────────

const MSG: Record<NetworkRefusalReason, string> = {
  duplicate_id:
    'Two parts on this bench have the same name, so the bench cannot tell them apart. Give each part its own name.',
  bad_value:
    'A part on this bench has a value the model cannot use: a resistor needs a resistance above 0 Ω, a source needs a voltage, and every lead needs a point to connect to. Pick a listed value.',
  no_reference:
    'This circuit has no reference point (the 0 V point every voltage is measured from). Mark one point as the reference, then read the voltages.',
  reference_not_in_circuit:
    'The reference point (the 0 V point every voltage is measured from) is not connected to any part. Put the reference on a point of the circuit.',
  shorted_source:
    'The two terminals of a source are joined by a wire or a closed switch, with no resistor between them. That is a short circuit. Turn POWER off and remove the short before you go on.',
  conflicting_sources:
    'Two sources are joined directly but are set to different voltages. Joined points cannot have two voltages at once, so the bench cannot show a reading. Remove one source.',
  sources_in_parallel:
    'Two sources are joined directly. This model cannot decide how they would share the current, so it shows no reading. Use one source.',
  net_not_in_circuit: 'That point is not on this circuit. Pick a point that a part connects to.',
  unsolvable:
    'The bench cannot solve this circuit as it is connected. Check that every part is connected the way the drawing shows.',
};

function refuse(reason: NetworkRefusalReason, ids?: string[]): NetworkRefusal {
  return ids && ids.length ? { ok: false, reason, message: MSG[reason], ids } : { ok: false, reason, message: MSG[reason] };
}

// ── helpers ─────────────────────────────────────────────────────────────────

function terminals(p: Part): [string, string] {
  return p.kind === 'source' ? [p.plus, p.minus] : [p.a, p.b];
}

const isZeroOhm = (p: Part): boolean => p.kind === 'wire' || (p.kind === 'switch' && p.closed === true);

const isNetName = (x: unknown): x is string => typeof x === 'string' && x.length > 0;

/** Snap floating-point dust to 0, trim binary noise, turn −0 into 0. */
function clean(x: number, dust = 1e-15): number {
  if (Math.abs(x) < dust) return 0;
  return tidy(x);
}

/** Validates the parts list. Returns a refusal or null. */
export function validateParts(parts: unknown): NetworkRefusal | null {
  if (!Array.isArray(parts)) return refuse('bad_value');
  const seen = new Set<string>();
  const dups: string[] = [];
  for (const raw of parts as unknown[]) {
    const p = raw as Partial<Part> & { kind?: unknown; id?: unknown };
    if (!p || typeof p !== 'object' || !isNetName(p.id)) return refuse('bad_value');
    if (seen.has(p.id)) dups.push(p.id);
    seen.add(p.id);
  }
  if (dups.length) return refuse('duplicate_id', dups);
  for (const raw of parts as unknown[]) {
    const p = raw as Part;
    switch (p.kind) {
      case 'resistor':
        if (!isNetName(p.a) || !isNetName(p.b) || !isFiniteNumber(p.ohms) || p.ohms <= 0) return refuse('bad_value', [p.id]);
        break;
      case 'source':
        if (!isNetName(p.plus) || !isNetName(p.minus) || !isFiniteNumber(p.volts)) return refuse('bad_value', [p.id]);
        break;
      case 'switch':
        if (!isNetName(p.a) || !isNetName(p.b) || typeof p.closed !== 'boolean') return refuse('bad_value', [p.id]);
        break;
      case 'wire':
      case 'open':
        if (!isNetName(p.a) || !isNetName(p.b)) return refuse('bad_value', [p.id]);
        break;
      default:
        return refuse('bad_value', [String((p as { id?: unknown }).id)]);
    }
  }
  return null;
}

/** Every net in first-seen order. Call on validated parts. */
export function netsOf(parts: readonly Part[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    for (const n of terminals(p)) {
      if (!seen.has(n)) {
        seen.add(n);
        out.push(n);
      }
    }
  }
  return out;
}

/** The same circuit with every source removed (a switched-off bench supply is an OPEN output). */
export function withoutSources(circuit: Circuit): Circuit {
  return { parts: circuit.parts.filter((p) => p.kind !== 'source'), reference: circuit.reference };
}

class UnionFind {
  private parent = new Map<string, string>();
  add(x: string): void {
    if (!this.parent.has(x)) this.parent.set(x, x);
  }
  find(x: string): string {
    let r = x;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    let c = x;
    while (c !== r) {
      const next = this.parent.get(c)!;
      this.parent.set(c, r);
      c = next;
    }
    return r;
  }
  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/**
 * Solves A·x = b in place (Gaussian elimination, partial pivoting).
 * Returns null when a pivot is negligible against the matrix scale (singular).
 */
export function gaussSolve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  let scale = 0;
  for (const row of A) for (const v of row) scale = Math.max(scale, Math.abs(v));
  if (n === 0) return [];
  if (scale === 0) return null;
  const tol = scale * 1e-13;
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(A[r]![col]!) > Math.abs(A[piv]![col]!)) piv = r;
    if (Math.abs(A[piv]![col]!) <= tol) return null;
    if (piv !== col) {
      [A[piv], A[col]] = [A[col]!, A[piv]!];
      [b[piv], b[col]] = [b[col]!, b[piv]!];
    }
    const pr = A[col]!;
    for (let r = col + 1; r < n; r++) {
      const row = A[r]!;
      const f = row[col]! / pr[col]!;
      if (f === 0) continue;
      for (let c = col; c < n; c++) row[c] = row[c]! - f * pr[c]!;
      b[r] = b[r]! - f * b[col]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]!;
    for (let c = r + 1; c < n; c++) s -= A[r]![c]! * x[c]!;
    x[r] = s / A[r]![r]!;
  }
  return x.every(Number.isFinite) ? x : null;
}

// ── the core solve ──────────────────────────────────────────────────────────

type Internal = {
  nets: string[];
  superOf: (net: string) => string;
  compOf: Map<string, number>; // supernode → piece index
  localV: Map<string, number>; // supernode → volts relative to its piece's local reference
  refComp: number | null;
  current: Record<string, number>;
  hasSource: boolean;
};

/**
 * Solves every piece of a VALIDATED parts list. `reference` (may be null) becomes the local
 * reference of its piece; every other piece uses its first-seen supernode.
 */
function solveInternal(parts: readonly Part[], reference: string | null): Internal | NetworkRefusal {
  const nets = netsOf(parts);

  // 1. Supernodes: nets joined by 0 Ω parts.
  const zero = new UnionFind();
  for (const n of nets) zero.add(n);
  for (const p of parts) if (isZeroOhm(p)) zero.union((p as WirePart).a, (p as WirePart).b);
  const superOf = (n: string) => zero.find(n);
  const supers: string[] = [];
  {
    const seen = new Set<string>();
    for (const n of nets) {
      const s = superOf(n);
      if (!seen.has(s)) {
        seen.add(s);
        supers.push(s);
      }
    }
  }

  const sources = parts.filter((p): p is SourcePart => p.kind === 'source');
  const resistors = parts.filter((p): p is ResistorPart => p.kind === 'resistor');

  // 2. A source shorted by a 0 Ω path.
  const shorted = sources.filter((s) => superOf(s.plus) === superOf(s.minus)).map((s) => s.id);
  if (shorted.length) return refuse('shorted_source', shorted);

  // 3. Sources joined directly into a loop (weighted union-find on supernodes).
  {
    const parent = new Map<string, string>();
    const off = new Map<string, number>(); // V(x) − V(parent)
    for (const s of supers) {
      parent.set(s, s);
      off.set(s, 0);
    }
    const root = (x: string): [string, number] => {
      let r = x;
      let o = 0;
      while (parent.get(r) !== r) {
        o += off.get(r)!;
        r = parent.get(r)!;
      }
      return [r, o];
    };
    for (const s of sources) {
      const [ra, oa] = root(superOf(s.plus));
      const [rb, ob] = root(superOf(s.minus));
      if (ra === rb) {
        const implied = oa - ob; // V(+) − V(−) already fixed by other sources
        const agree = Math.abs(implied - s.volts) <= 1e-9 * Math.max(1, Math.abs(s.volts));
        return refuse(agree ? 'sources_in_parallel' : 'conflicting_sources', [s.id]);
      }
      parent.set(ra, rb);
      off.set(ra, s.volts - oa + ob);
    }
  }

  // 4. Pieces: supernodes joined by resistors or sources.
  const comp = new UnionFind();
  for (const s of supers) comp.add(s);
  for (const r of resistors) comp.union(superOf(r.a), superOf(r.b));
  for (const s of sources) comp.union(superOf(s.plus), superOf(s.minus));
  const compOf = new Map<string, number>();
  const pieces: string[][] = [];
  {
    const idx = new Map<string, number>();
    for (const s of supers) {
      const r = comp.find(s);
      if (!idx.has(r)) {
        idx.set(r, pieces.length);
        pieces.push([]);
      }
      const k = idx.get(r)!;
      pieces[k]!.push(s);
      compOf.set(s, k);
    }
  }
  const refSuper = reference !== null && nets.includes(reference) ? superOf(reference) : null;
  const refComp = refSuper !== null ? compOf.get(refSuper)! : null;

  // 5. MNA per piece.
  const localV = new Map<string, number>();
  const sourceJ = new Map<string, number>();
  for (let k = 0; k < pieces.length; k++) {
    const piece = pieces[k]!;
    const local = k === refComp ? refSuper! : piece[0]!;
    const unknownNodes = piece.filter((s) => s !== local);
    const nodeIdx = new Map<string, number>();
    unknownNodes.forEach((s, i) => nodeIdx.set(s, i));
    const pieceSources = sources.filter((s) => compOf.get(superOf(s.plus)) === k);
    const n = unknownNodes.length + pieceSources.length;
    localV.set(local, 0);
    if (n === 0) continue;
    const A = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const b = new Array<number>(n).fill(0);
    for (const r of resistors) {
      const sa = superOf(r.a);
      const sb = superOf(r.b);
      if (sa === sb || compOf.get(sa) !== k) continue;
      const g = 1 / r.ohms;
      const ia = nodeIdx.get(sa);
      const ib = nodeIdx.get(sb);
      if (ia !== undefined) A[ia]![ia]! += g;
      if (ib !== undefined) A[ib]![ib]! += g;
      if (ia !== undefined && ib !== undefined) {
        A[ia]![ib]! -= g;
        A[ib]![ia]! -= g;
      }
    }
    pieceSources.forEach((s, m) => {
      const row = unknownNodes.length + m;
      const ip = nodeIdx.get(superOf(s.plus));
      const im = nodeIdx.get(superOf(s.minus));
      if (ip !== undefined) {
        A[ip]![row]! -= 1; // j leaves the source into the + node
        A[row]![ip]! += 1;
      }
      if (im !== undefined) {
        A[im]![row]! += 1;
        A[row]![im]! -= 1;
      }
      b[row] = s.volts;
    });
    const x = gaussSolve(A, b);
    if (!x) return refuse('unsolvable');
    unknownNodes.forEach((s, i) => localV.set(s, x[i]!));
    pieceSources.forEach((s, m) => sourceJ.set(s.id, x[unknownNodes.length + m]!));
  }

  // 6. Currents of resistors and sources.
  const current: Record<string, number> = {};
  for (const r of resistors) {
    const va = localV.get(superOf(r.a))!;
    const vb = localV.get(superOf(r.b))!;
    current[r.id] = superOf(r.a) === superOf(r.b) ? 0 : (va - vb) / r.ohms;
  }
  for (const s of sources) current[s.id] = sourceJ.get(s.id) ?? 0;

  // 7. Currents of 0 Ω parts, inside each supernode (KCL, minimum-energy split on loops).
  const zeroParts = parts.filter((p) => isZeroOhm(p)) as (WirePart | SwitchPart)[];
  const outOther = new Map<string, number>(); // current leaving each net through resistors / sources
  for (const n of nets) outOther.set(n, 0);
  for (const r of resistors) {
    outOther.set(r.a, outOther.get(r.a)! + current[r.id]!);
    outOther.set(r.b, outOther.get(r.b)! - current[r.id]!);
  }
  for (const s of sources) {
    outOther.set(s.plus, outOther.get(s.plus)! - current[s.id]!);
    outOther.set(s.minus, outOther.get(s.minus)! + current[s.id]!);
  }
  const bySuper = new Map<string, (WirePart | SwitchPart)[]>();
  for (const p of zeroParts) {
    const s = superOf(p.a);
    if (!bySuper.has(s)) bySuper.set(s, []);
    bySuper.get(s)!.push(p);
  }
  for (const [s, group] of bySuper) {
    const members = nets.filter((n) => superOf(n) === s);
    const ground = members[0]!;
    const unk = members.slice(1);
    const ix = new Map<string, number>();
    unk.forEach((n, i) => ix.set(n, i));
    const L = Array.from({ length: unk.length }, () => new Array<number>(unk.length).fill(0));
    const rhs = unk.map((n) => -outOther.get(n)!);
    for (const p of group) {
      if (p.a === p.b) continue;
      const ia = ix.get(p.a);
      const ib = ix.get(p.b);
      if (ia !== undefined) L[ia]![ia]! += 1;
      if (ib !== undefined) L[ib]![ib]! += 1;
      if (ia !== undefined && ib !== undefined) {
        L[ia]![ib]! -= 1;
        L[ib]![ia]! -= 1;
      }
    }
    const phi = unk.length ? gaussSolve(L, rhs) : [];
    if (!phi) return refuse('unsolvable');
    const pot = (n: string) => (n === ground ? 0 : phi[ix.get(n)!]!);
    for (const p of group) current[p.id] = p.a === p.b ? 0 : pot(p.a) - pot(p.b);
  }
  for (const p of parts) if (current[p.id] === undefined) current[p.id] = 0; // opens, open switches

  return { nets, superOf, compOf, localV, refComp, current, hasSource: sources.length > 0 };
}

function checkReference(c: Circuit, nets: string[]): NetworkRefusal | null {
  if (!isNetName(c.reference)) return refuse('no_reference');
  if (!nets.includes(c.reference)) return refuse('reference_not_in_circuit', [c.reference]);
  return null;
}

// ── public API ──────────────────────────────────────────────────────────────

/** Solves the DC circuit (see header). */
export function solveDc(circuit: Circuit): DcResult {
  if (!circuit || typeof circuit !== 'object') return refuse('bad_value');
  const bad = validateParts(circuit.parts);
  if (bad) return bad;
  const nets = netsOf(circuit.parts);
  const noRef = checkReference(circuit, nets);
  if (noRef) return noRef;
  const s = solveInternal(circuit.parts, circuit.reference);
  if ('ok' in s) return s;

  const volts: Record<string, number | null> = {};
  const floating: string[] = [];
  for (const n of nets) {
    const sup = s.superOf(n);
    if (s.compOf.get(sup) === s.refComp) volts[n] = clean(s.localV.get(sup)!, 1e-12);
    else {
      volts[n] = null;
      floating.push(n);
    }
  }
  const current: Record<string, number> = {};
  const power: Record<string, number> = {};
  for (const p of circuit.parts) {
    const i = clean(s.current[p.id]!);
    current[p.id] = i;
    if (p.kind === 'resistor') power[p.id] = clean(s.current[p.id]! * s.current[p.id]! * p.ohms);
    else if (p.kind === 'source') power[p.id] = clean(p.volts * s.current[p.id]!);
    else power[p.id] = 0;
  }
  return { ok: true, volts, floating, current, power, nets, hasSource: s.hasSource };
}

/**
 * V(netA) − V(netB) when the two nets are on the same connected piece, even a piece that does
 * not touch the reference (a voltmeter across a battery on its own still reads the battery).
 * Not connected = { connected: false } (no stable reading). The reference check is skipped.
 */
export function netDifference(circuit: Circuit, netA: string, netB: string): NetDifferenceResult {
  if (!circuit || typeof circuit !== 'object') return refuse('bad_value');
  const bad = validateParts(circuit.parts);
  if (bad) return bad;
  const nets = netsOf(circuit.parts);
  const missing = [netA, netB].filter((n) => !isNetName(n) || !nets.includes(n));
  if (missing.length) return refuse('net_not_in_circuit', missing.map(String));
  const s = solveInternal(circuit.parts, isNetName(circuit.reference) ? circuit.reference : null);
  if ('ok' in s) return s;
  const sa = s.superOf(netA);
  const sb = s.superOf(netB);
  if (s.compOf.get(sa) !== s.compOf.get(sb)) return { ok: true, connected: false };
  return { ok: true, connected: true, volts: clean(s.localV.get(sa)! - s.localV.get(sb)!, 1e-12) };
}

const TEST_SOURCE_ID = '__ohms_test_source__';

/** Resistance between two nets with every source removed (see header). */
export function equivalentResistance(circuit: Circuit, netA: string, netB: string): EquivalentResistanceResult {
  if (!circuit || typeof circuit !== 'object') return refuse('bad_value');
  const bad = validateParts(circuit.parts);
  if (bad) return bad;
  const nets = netsOf(circuit.parts);
  const missing = [netA, netB].filter((n) => !isNetName(n) || !nets.includes(n));
  if (missing.length) return refuse('net_not_in_circuit', missing.map(String));
  if (netA === netB) return { ok: true, ohms: 0 };

  const passive = circuit.parts.filter((p) => p.kind !== 'source');
  let testId = TEST_SOURCE_ID;
  while (passive.some((p) => p.id === testId)) testId += '_';
  const parts: Part[] = [...passive, { kind: 'source', id: testId, plus: netA, minus: netB, volts: 1 }];

  // Joined by 0 Ω parts: 0 Ω (checked before the solve, which would call it a shorted source).
  const zero = new UnionFind();
  for (const n of nets) zero.add(n);
  for (const p of passive) if (isZeroOhm(p)) zero.union((p as WirePart).a, (p as WirePart).b);
  if (zero.find(netA) === zero.find(netB)) return { ok: true, ohms: 0 };

  // Connected at all? (Resistors and 0 Ω parts only; the test source is not a path.)
  const conn = new UnionFind();
  for (const n of nets) conn.add(n);
  for (const p of passive) if (p.kind === 'resistor' || isZeroOhm(p)) conn.union((p as WirePart).a, (p as WirePart).b);
  if (conn.find(netA) !== conn.find(netB)) return { ok: true, open: true };

  const s = solveInternal(parts, netB);
  if ('ok' in s) return s;
  const j = s.current[testId]!;
  if (!(j > 0) || !Number.isFinite(1 / j)) return refuse('unsolvable');
  return { ok: true, ohms: clean(1 / j) };
}
