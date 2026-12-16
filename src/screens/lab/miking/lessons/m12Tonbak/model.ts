/**
 * M12 TONBAK — the technical truth (charter §2 layer 1). Sources:
 * docs/labs/miking/tonbak/SOURCES.md (MET-89.4.304 wood example, MET-89.4.332
 * brass example, S-B27-UG) and GEOMETRY_PROPOSAL.md.
 *
 * Frame H (congas/GEOMETRY_PROPOSAL.md): origin = the floor under the head's
 * centre; +x toward the audience; +y DOWN (floor y = 0); +z to the player's
 * right. The player sits at −x with the drum across the lap, the head toward
 * the player's right, the drum lying level, the head upright (owner ruling
 * 2026-12-16, text review 06-102: the usual posture lies level or tips
 * slightly down, never up) — a DRAWING DEFAULT the owner checks on the
 * phone (the lesson leaves the posture to the player: "note the head
 * orientation"). Every tonbak position in the lesson is the lesson's own
 * TRIAL; they are shown as suggested starting points (owner ruling).
 */
import type { Dim, Provenance } from '../../engine/model/types.ts';

const src = (s: string, quote: string): Provenance => ({ kind: 'sourced', src: s, quote });
const placeholder = (mm: number, needed: string): Dim => ({ mm, prov: { kind: 'unknown', needed }, placeholder: true });
const IN = 25.4;

export const TONBAK = {
  /** The wooden example: "Height: 16 in. (40.6 cm) Diameter: 10 in. (25.4 cm)". */
  length: { mm: 16 * IN, prov: src('MET-89.4.304', 'Height: 16 in. (40.6 cm)') } as Dim,
  headD: { mm: 10 * IN, prov: src('MET-89.4.304', 'Diameter: 10 in. (25.4 cm)') } as Dim,
  /** Waist and foot from the brass example's proportions (head : waist : base
   *  = 18.5 : 6.5 : 11.1) scaled to the wooden head — DERIVED. */
  waistD: { mm: (10 * IN * 6.5) / 18.5, prov: { kind: 'trial', src: 'MET-89.4.332', note: 'head : waist : base = 18.5 : 6.5 : 11.1 (brass example), scaled to the 254 mm head' } } as Dim,
  footD: { mm: (10 * IN * 11.1) / 18.5, prov: { kind: 'trial', src: 'MET-89.4.332', note: 'head : waist : base = 18.5 : 6.5 : 11.1 (brass example), scaled to the 254 mm head' } } as Dim,
  openingD: placeholder(110, 'the lower opening’s diameter: drawing default 110'),
  /** The bowl's shape along the axis: a drawing default through the sourced
   *  head, waist and foot diameters. */
  waistAt: placeholder(0.64, 'where the waist sits along the drum (fraction of its length): drawing default 0.64'),
  /** Posture (drawing defaults, the owner checks them on the phone). */
  headHeight: placeholder(620, 'the head’s height above the floor in the player’s lap: drawing default 620'),
  /** + tips the head up, − tips it down; 0 = the drum level, the head upright (06-102: never up). */
  tilt: placeholder(0, 'how far the head is tilted from upright (+ up, − down): drawing default 0°, the drum lying level'),
} as const;

export const T_LEN = TONBAK.length.mm;
export const T_R = TONBAK.headD.mm / 2;

/**
 * The outside profile r(s) at s mm from the head along the axis — a smooth
 * goblet through the head (127), a slight bulge, the waist (≈ 44.6) and the
 * flared foot (≈ 76.2). Drawing default except at those three diameters.
 */
export const PROFILE: readonly (readonly [number, number])[] = (() => {
  const L = T_LEN;
  const rw = TONBAK.waistD.mm / 2;
  const rf = TONBAK.footD.mm / 2;
  const sw = TONBAK.waistAt.mm * L;
  return [
    [0, T_R],
    [0.02 * L, T_R + 3],
    [0.1 * L, T_R + 4],
    [0.22 * L, T_R - 6],
    [0.34 * L, T_R - 26],
    [0.45 * L, rw + 22],
    [0.55 * L, rw + 5],
    [sw, rw],
    [0.74 * L, rw + 2],
    [0.84 * L, rw + 9],
    [0.93 * L, rf - 8],
    [L, rf],
  ];
})();

export function radiusAt(s: number): number {
  const p = PROFILE;
  const n = p.length;
  if (s <= p[0][0]) return p[0][1];
  // A monotone cubic through the samples (Fritsch–Carlson): one smooth wall.
  // (A smoothstep per span flattened the wall at every sample, so the turned
  // body rippled — it read as melted, not lathe-turned.)
  const d = (k: number) => (p[k + 1][1] - p[k][1]) / (p[k + 1][0] - p[k][0]);
  const m = (k: number) => {
    if (k === 0) return d(0);
    if (k === n - 1) return d(n - 2);
    const a = d(k - 1);
    const b = d(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  for (let i = 1; i < n; i++) {
    if (s <= p[i][0]) {
      const h = p[i][0] - p[i - 1][0];
      const t = (s - p[i - 1][0]) / h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p[i - 1][1] + (t3 - 2 * t2 + t) * h * m(i - 1) + (-2 * t3 + 3 * t2) * p[i][1] + (t3 - t2) * h * m(i);
    }
  }
  return p[n - 1][1];
}
