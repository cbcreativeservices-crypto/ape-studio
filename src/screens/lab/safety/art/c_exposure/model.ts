/**
 * Lesson 2 — the Daily Sound Exposure Planner's page model (what the learner
 * builds; the numbers come from engine/exposure.ts). PURE, zero React:
 * node-loadable for the tests.
 *
 * A PLAN is the day's segments, in order, plus the selected one. Every change
 * is a pure step (addPreset, removeSelected, toggleBreak, …), so a test can
 * walk the lesson's states by the same taps the dock makes. Levels and times
 * are fictional, declared values.
 */
import type { ExposureSegment } from '../../engine/exposure';

export type SegKind = 'work' | 'away' | 'break';
export type PresetId = 'load_in' | 'soundcheck' | 'rehearsal' | 'show' | 'load_out' | 'away';

export type PlanSeg = {
  id: string;
  kind: SegKind;
  /** The name on the drawing and in the tray. */
  label: string;
  /** A short name for a narrow timeline column. */
  short: string;
  dBA: number;
  hours: number;
  measured: boolean;
};

export type Plan = { segs: PlanSeg[]; selected: string | null; nextId: number };

/** The tray's segment cards with their example (fictional) values. */
export const PRESETS: readonly { id: PresetId; kind: SegKind; label: string; short: string; dBA: number; hours: number }[] = [
  { id: 'load_in', kind: 'work', label: 'LOAD-IN', short: 'LOAD-IN', dBA: 85, hours: 2 },
  { id: 'soundcheck', kind: 'work', label: 'SOUNDCHECK', short: 'CHECK', dBA: 91, hours: 1 },
  { id: 'rehearsal', kind: 'work', label: 'REHEARSAL', short: 'REHEARSE', dBA: 88, hours: 2 },
  { id: 'show', kind: 'work', label: 'SHOW PEAK', short: 'SHOW', dBA: 97, hours: 0.25 },
  { id: 'load_out', kind: 'work', label: 'LOAD-OUT', short: 'LOAD-OUT', dBA: 85, hours: 1 },
  { id: 'away', kind: 'away', label: 'AWAY FROM WORK', short: 'AWAY', dBA: 90, hours: 1 },
];

/** A quiet break: declared below the model's range (it adds no modeled dose). */
export const QUIET_BREAK = { label: 'QUIET BREAK', short: 'BREAK', dBA: 70, hours: 0.5 } as const;

export const MAX_SEGMENTS = 6;

/** LEVEL: 80–110 dBA in 1 dB steps (the data's range). */
export const LEVEL_STEPS: readonly number[] = Array.from({ length: 31 }, (_, i) => 80 + i);
/** DURATION: 0 min – 12 h, landing exactly on every time the lesson uses. */
export const DURATION_STEPS: readonly number[] = [0, 1 / 12, 1 / 6, 0.25, 1 / 3, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** DISTANCE: an illustrative scenario that sets an example level (not a
 *  prediction for a real room). */
export type DistanceId = 'near' | 'mid' | 'far';
export const DISTANCE_LEVEL: Readonly<Record<DistanceId, number>> = { near: 97, mid: 91, far: 85 };
export const DISTANCE_LABEL: Readonly<Record<DistanceId, string>> = { near: 'NEAR', mid: 'MID', far: 'FAR' };

export function stepAt(steps: readonly number[], v: number): number {
  const i = Math.round(Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)) * (steps.length - 1));
  return steps[i];
}
export function laneOf(steps: readonly number[], value: number): number {
  let best = 0;
  for (let i = 1; i < steps.length; i++) if (Math.abs(steps[i] - value) < Math.abs(steps[best] - value)) best = i;
  return steps.length > 1 ? best / (steps.length - 1) : 0;
}

const presetSeg = (id: PresetId, n: number): PlanSeg => {
  const p = PRESETS.find((x) => x.id === id) ?? PRESETS[0];
  return { id: `s${n}`, kind: p.kind, label: p.label, short: p.short, dBA: p.dBA, hours: p.hours, measured: true };
};

/** The page opens on one segment: LOAD-IN, 85 dBA for 2 h (25 %). */
export const START: Plan = { segs: [presetSeg('load_in', 1)], selected: 's1', nextId: 2 };

export const selectedSeg = (p: Plan): PlanSeg | null => p.segs.find((s) => s.id === p.selected) ?? null;

export function select(p: Plan, id: string): Plan {
  return p.segs.some((s) => s.id === id) ? { ...p, selected: id } : p;
}

/** Adds a segment card at the end of the day and selects it. */
export function addPreset(p: Plan, id: PresetId): Plan {
  if (p.segs.length >= MAX_SEGMENTS) return p;
  const s = presetSeg(id, p.nextId);
  return { segs: [...p.segs, s], selected: s.id, nextId: p.nextId + 1 };
}

/** Removes the selected segment; the one before it (or the first) is selected. */
export function removeSelected(p: Plan): Plan {
  const i = p.segs.findIndex((s) => s.id === p.selected);
  if (i < 0) return p;
  const segs = p.segs.filter((_, j) => j !== i);
  return { ...p, segs, selected: segs[Math.max(0, i - 1)]?.id ?? null };
}

export function clearAll(p: Plan): Plan {
  return { segs: [], selected: null, nextId: p.nextId };
}

const patchSel = (p: Plan, f: (s: PlanSeg) => PlanSeg): Plan => ({ ...p, segs: p.segs.map((s) => (s.id === p.selected ? f(s) : s)) });

/** LEVEL on the selected segment (never on a break: it has no level in range). */
export const setLevel = (p: Plan, dBA: number): Plan => patchSel(p, (s) => (s.kind === 'break' ? s : { ...s, dBA }));
export const setHours = (p: Plan, hours: number): Plan => patchSel(p, (s) => ({ ...s, hours }));
export const setMeasured = (p: Plan, measured: boolean): Plan => patchSel(p, (s) => (s.kind === 'break' ? s : { ...s, measured }));

export const hasBreak = (p: Plan): boolean => p.segs.some((s) => s.kind === 'break');

/** QUIET BREAK: adds a break after the selected segment (and selects it), or
 *  removes the day's break. A break lowers what comes next, never what came
 *  before: it is only a segment that adds nothing. */
export function toggleBreak(p: Plan): Plan {
  if (hasBreak(p)) {
    const i = p.segs.findIndex((s) => s.kind === 'break');
    const segs = p.segs.filter((s) => s.kind !== 'break');
    const selected = p.segs[i]?.id === p.selected ? (segs[Math.max(0, i - 1)]?.id ?? null) : p.selected;
    return { ...p, segs, selected };
  }
  if (p.segs.length >= MAX_SEGMENTS) return p;
  const at = p.segs.findIndex((s) => s.id === p.selected);
  const b: PlanSeg = { id: `s${p.nextId}`, kind: 'break', label: QUIET_BREAK.label, short: QUIET_BREAK.short, dBA: QUIET_BREAK.dBA, hours: QUIET_BREAK.hours, measured: true };
  const segs = [...p.segs];
  segs.splice(at < 0 ? segs.length : at + 1, 0, b);
  return { segs, selected: b.id, nextId: p.nextId + 1 };
}

/** The engine's view of the plan. */
export const toSegments = (p: Plan): ExposureSegment[] => p.segs.map((s) => ({ label: s.label, dBA: s.dBA, hours: s.hours, measured: s.measured }));

/** Which DISTANCE example the selected level matches (null = a level of the
 *  learner's own). */
export function distanceOf(s: PlanSeg | null): DistanceId | null {
  if (!s) return null;
  return (Object.keys(DISTANCE_LEVEL) as DistanceId[]).find((d) => DISTANCE_LEVEL[d] === s.dBA) ?? null;
}

/* ── the drawing's KEY (one symbol per figure.key line, in order) ───────── */

export type KeySymbol = 'bar' | 'level' | 'duration' | 'share' | 'total' | 'line100' | 'break' | 'unmeasured' | 'banner';
export const KEY_SYMBOLS: readonly KeySymbol[] = ['bar', 'level', 'duration', 'share', 'total', 'line100', 'break', 'unmeasured', 'banner'];

/** Is this key line's symbol in the drawing now? (A line not in the picture
 *  is drawn dimmer, never hidden.) */
export function keyHere(k: KeySymbol, p: Plan): boolean {
  if (k === 'break') return hasBreak(p);
  if (k === 'unmeasured') return p.segs.some((s) => !s.measured);
  if (k === 'bar' || k === 'level' || k === 'duration' || k === 'share') return p.segs.length > 0;
  return true;
}
