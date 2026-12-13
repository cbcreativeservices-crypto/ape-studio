/**
 * (scripts and tests only — never imported by the app) Every guitar-family lesson's scenes, for the solved-ahead
 * hands table (solvedHands.ts): each lesson's built models, every variant, both views.
 */
import type { BuiltGuitarModel, GuitarScene } from './guitarModel.ts';
import { guitarFamParts } from './guitarPlayerV2.ts';

/** The lessons whose player is the guitar family's (each geometry module's built models). */
const LESSONS = [
  '../../c01Guitar/geometry.ts',
  '../../c03Resonator/geometry.ts',
  '../../c05aBanjo/geometry.ts',
  '../../c05bMandolin/geometry.ts',
  '../../c05cUkulele/geometry.ts',
  '../../c07AcousticBass/geometry.ts',
  '../../e07SingerInstrument/geometry.ts',
];

const isBuilt = (x: unknown): x is BuiltGuitarModel => !!x && typeof x === 'object' && 'scenes' in x && 'model' in x;

export async function guitarFamScenes(): Promise<GuitarScene[]> {
  const out = new Set<GuitarScene>();
  for (const p of LESSONS) {
    const m = (await import(new URL(p, import.meta.url).href)) as Record<string, unknown>;
    for (const v of Object.values(m)) if (isBuilt(v)) for (const sc of Object.values(v.scenes)) if (sc) out.add(sc);
  }
  return [...out];
}

/** Solves every hand the scenes' players need, face-on and from above. */
export function solveAllGuitarHands(scenes: readonly GuitarScene[]): void {
  for (const sc of scenes) for (const view of ['front', 'top'] as const) guitarFamParts(sc, view);
}
