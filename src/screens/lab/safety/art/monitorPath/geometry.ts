/**
 * Lesson 3 drawing — WHERE THINGS ARE: a schematic monitor console page.
 *
 *   MONITOR PATH  console → IEM amplifier → listener (a labeled box, no body),
 *                 a relative output meter (LOW … HIGH, a visual model, never a
 *                 level at the ear) and the FEEDBACK FAULT marker (unlit);
 *   STATUS TAGS   path, listener, routing, test, limiter and performer;
 *   AUDIENCE AREA the stage edge, two speakers, the speaker zones in front of
 *                 them, the audience and a quiet zone at the side.
 *
 * The status tags follow the learner's right answers in order (start → verify
 * → test signal → bring up), so the console shows the state each next card
 * starts from. `monitorStage` / `monitorStatus` are pure (the test reads them).
 *
 * Design units, origin top-left, y down, box 360 × 334. Pure, zero React.
 */
import type { FigLabel, KeySwatch } from '../../../grounding/art/figureKey/types';
import { SA_INK, type Box, type Zone } from '../sharedA/ink';

export const BOX = { w: 360, h: 334 } as const;

export const PANEL_A: Box = { x: 6, y: 6, w: 348, h: 174 };
export const PANEL_B: Box = { x: 6, y: 186, w: 348, h: 142 };

export const CONSOLE: Box = { x: 16, y: 30, w: 86, h: 40 };
export const AMP: Box = { x: 137, y: 30, w: 86, h: 40 };
export const LISTENER: Box = { x: 258, y: 30, w: 86, h: 40 };
export const METER: Box = { x: 137, y: 78, w: 86, h: 11 };
export const METER_SEGS = 8;
export const FAULT: Box = { x: 16, y: 78, w: 86, h: 22 };

/** The six status tags: 3 × 2, each a name line and a value line. */
export const TAG_IDS = ['path', 'listener', 'routing', 'test', 'limiter', 'performer'] as const;
export type TagId = (typeof TAG_IDS)[number];
export const TAG_NAMES: Readonly<Record<TagId, string>> = {
  path: 'PATH',
  listener: 'LISTENER',
  routing: 'ROUTING',
  test: 'TEST',
  limiter: 'LIMITER',
  performer: 'PERFORMER',
};
export const TAGS: Readonly<Record<TagId, Box>> = {
  path: { x: 16, y: 108, w: 106, h: 30 },
  listener: { x: 127, y: 108, w: 106, h: 30 },
  routing: { x: 238, y: 108, w: 106, h: 30 },
  test: { x: 16, y: 143, w: 106, h: 30 },
  limiter: { x: 127, y: 143, w: 106, h: 30 },
  performer: { x: 238, y: 143, w: 106, h: 30 },
};

// audience panel
export const STAGE_EDGE: Box = { x: 16, y: 206, w: 328, h: 13 };
export const SPEAKERS: readonly Box[] = [
  { x: 16, y: 223, w: 22, h: 28 },
  { x: 322, y: 223, w: 22, h: 28 },
];
export const SPEAKER_ZONES: readonly Box[] = [
  { x: 40, y: 223, w: 58, h: 44 },
  { x: 262, y: 223, w: 58, h: 44 },
];
export const QUIET: Box = { x: 270, y: 276, w: 74, h: 44 };
/** Audience position marks (people seen from above). */
export const AUDIENCE: readonly { x: number; y: number }[] = [0, 1, 2, 3].flatMap((r) =>
  [0, 1, 2, 3, 4, 5, 6].map((c) => ({ x: 108 + c * 22 + (r % 2) * 8, y: 236 + r * 21 })),
);

/** The parts of the drawing the walk names on their own. */
export const ZONES: readonly Zone[] = [
  { anchor: 'sa.03.status', x: 12, y: 104, w: 336, h: 73 },
  { anchor: 'sa.03.meter', x: 132, y: 74, w: 96, h: 30 },
  { anchor: 'sa.03.audience', x: 8, y: 188, w: 344, h: 138 },
];

// ── the state the console shows ────────────────────────────────────────────

/** The cards whose right answers move the console on, in order. */
export const STAGE_CARDS = ['s03_card_start', 's03_card_verify', 's03_card_test_signal', 's03_card_bring_up'] as const;

/** How far the set-up has come: the count of STAGE_CARDS answered correctly
 *  in order, without a gap (0 = as found … 4 = listening). */
export function monitorStage(isRight: (cardId: string) => boolean): number {
  let n = 0;
  for (const id of STAGE_CARDS) {
    if (!isRight(id)) break;
    n++;
  }
  return n;
}

export type TagValue = { text: string; ok: boolean };
export type MonitorStatus = { head: string; meter: number; meterWord: string; tags: Readonly<Record<TagId, TagValue>> };

export function monitorStatus(stage: number): MonitorStatus {
  const listening = stage >= 4;
  const tag = (ok: boolean, yes: string, no: string): TagValue => ({ text: ok ? yes : no, ok });
  return {
    head: stage === 0 ? 'STATUS · AS FOUND' : listening ? 'STATUS · LISTENING' : 'STATUS · SETTING UP',
    // listening lights the three green segments only: the finished, correct state shows no amber (S-ART2-019)
    meter: stage === 0 ? 8 : listening ? 3 : 1,
    meterWord: stage === 0 ? 'HIGH' : listening ? 'MID' : 'LOW',
    tags: {
      // muted (and turned down) while it is being set up; open again when listening
      path: stage >= 1 && !listening ? { text: 'MUTED', ok: true } : listening ? { text: 'UNMUTED', ok: true } : { text: 'UNMUTED', ok: false },
      // earpieces out while the routing is checked (stages 1–2); in again, path still muted, once the performer is warned (stage 3)
      listener: stage >= 1 && stage < 3 ? { text: 'NOT WEARING', ok: true } : stage >= 3 ? { text: 'WEARING', ok: true } : { text: 'WEARING', ok: false },
      routing: tag(stage >= 2, 'VERIFIED', 'UNVERIFIED'),
      test: tag(stage >= 3, 'AUTHORIZED', 'NOT AUTHORIZED'),
      limiter: tag(stage >= 3, 'CONFIGURED', 'UNKNOWN'),
      performer: tag(stage >= 3, 'WARNED', 'NOT WARNED'),
    },
  };
}

export const LABELS: readonly FigLabel[] = [
  { x: 16, y: 11, text: 'MONITOR PATH', fs: 9.5, color: SA_INK.muted, align: 'left', w: 120 },
  { x: CONSOLE.x + CONSOLE.w / 2, y: CONSOLE.y + 13, text: 'CONSOLE', fs: 10, color: SA_INK.text, align: 'center', w: CONSOLE.w },
  { x: AMP.x + AMP.w / 2, y: AMP.y + 13, text: 'IEM AMP', fs: 10, color: SA_INK.text, align: 'center', w: AMP.w },
  { x: LISTENER.x + LISTENER.w / 2, y: LISTENER.y + 13, text: 'LISTENER', fs: 10, color: SA_INK.performer, align: 'center', w: LISTENER.w },
  { x: METER.x, y: METER.y + 13, text: 'LOW', fs: 9, color: SA_INK.muted, align: 'left', w: 30 },
  { x: METER.x + METER.w, y: METER.y + 13, text: 'HIGH', fs: 9, color: SA_INK.muted, align: 'right', w: 30 },
  { x: FAULT.x + FAULT.w / 2, y: FAULT.y + 5, text: 'FEEDBACK FAULT', fs: 9, color: '#c98a83', align: 'center', w: FAULT.w },
  { x: 16, y: 191, text: 'AUDIENCE AREA', fs: 9.5, color: SA_INK.muted, align: 'left', w: 120 },
  { x: 180, y: 207, text: 'STAGE', fs: 9, color: SA_INK.muted, align: 'center', w: 60 },
  { x: 69, y: 226, text: 'SPEAKER ZONE', fs: 9, color: '#ffd0c8', align: 'center', w: 56 },
  { x: 291, y: 226, text: 'SPEAKER ZONE', fs: 9, color: '#ffd0c8', align: 'center', w: 56 },
  { x: QUIET.x + QUIET.w / 2, y: QUIET.y + 9, text: 'QUIET ZONE', fs: 9, color: SA_INK.ok, align: 'center', w: QUIET.w },
  { x: 180, y: 314, text: 'AUDIENCE', fs: 9, color: SA_INK.public, align: 'center', w: 80 },
];

/** One swatch per figure.key line, in the lesson's order. */
export const KEY_SWATCHES: readonly KeySwatch[] = [
  { kind: 'arrow', color: '#5bb0ff' },
  { kind: 'chip', text: 'PATH', color: '#9fd0ff' },
  { kind: 'chip', text: 'WEAR', color: '#9fd0ff' },
  { kind: 'chip', text: 'ROUTE', color: '#9fd0ff' },
  { kind: 'chip', text: 'TEST', color: '#9fd0ff' },
  { kind: 'trio', colors: [SA_INK.ok, SA_INK.warn, SA_INK.stop] },
  { kind: 'chip', text: 'LIMIT', color: '#9fd0ff' },
  { kind: 'chip', text: 'WARN', color: '#9fd0ff' },
  { kind: 'chip', text: 'FAULT', color: SA_INK.stop },
  { kind: 'trio', colors: [SA_INK.public, SA_INK.stop, SA_INK.ok] },
];
