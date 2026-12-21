/**
 * Lesson 3 drawing — WHERE THINGS ARE: a schematic monitor console page.
 *
 *   MONITOR PATH  console → IEM transmitter → listener (a labeled box, no body),
 *                 a relative output meter (LOW … HIGH, a visual model, never a
 *                 level at the ear) and the FEEDBACK FAULT marker (lit, steady,
 *                 while the spike card is the one in hand; unlit otherwise);
 *   STATUS TAGS   path, listener, routing, test, limiter and performer;
 *   AUDIENCE AREA the stage edge, two speakers, the speaker zones in front of
 *                 them, the audience and a quiet zone at the side.
 *
 * EACH STATUS TAG FOLLOWS ITS OWN CARD, IN ANY ORDER (owner answer B8,
 * 2026-12-15; it was a count of right answers in order, so "Verifying the
 * signal" answered first moved nothing):
 *   “Starting condition”            PATH MUTED, LISTENER NOT WEARING, meter LOW
 *   “Verifying the signal”          ROUTING VERIFIED
 *   “Before a test signal on stage” TEST AUTHORIZED, PERFORMER WARNED
 *   “Bringing the mix up”           LISTENING (PATH UNMUTED, meter MID), but only
 *                                   with the other three right: an unchecked
 *                                   path is never drawn open and green
 *   LIMITER                         CONFIGURED with the three checks right: the
 *                                   state the card “Bringing the mix up” describes
 * The earpieces go back in (LISTENER WEARING, green) once the routing is
 * verified and the performer is warned, as the bring-up card says.
 * `monitorRight` / `monitorStatus` are pure (the tests read them).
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

/** The four cards the status tags follow (any order). */
export const STAGE_CARDS = ['s03_card_start', 's03_card_verify', 's03_card_test_signal', 's03_card_bring_up'] as const;
/** The card on which the FEEDBACK FAULT marker is lit (owner answer A5, 2026-12-15). */
export const SPIKE_CARD = 's03_card_spike';

/** Which of the four cards are answered correctly now. */
export type MonitorRight = Readonly<{ start: boolean; verify: boolean; test: boolean; bringUp: boolean }>;
export const NONE_RIGHT: MonitorRight = { start: false, verify: false, test: false, bringUp: false };
export function monitorRight(isRight: (cardId: string) => boolean): MonitorRight {
  const [start, verify, test, bringUp] = STAGE_CARDS.map((id) => isRight(id));
  return { start, verify, test, bringUp };
}

export type TagValue = { text: string; ok: boolean };
export type MonitorStatus = { head: string; meter: number; meterWord: string; tags: Readonly<Record<TagId, TagValue>> };

export function monitorStatus(r: MonitorRight): MonitorStatus {
  const any = r.start || r.verify || r.test || r.bringUp;
  // the mix is up only when it was brought up gradually AND the three checks before it are right
  const listening = r.start && r.verify && r.test && r.bringUp;
  const tag = (ok: boolean, yes: string, no: string): TagValue => ({ text: ok ? yes : no, ok });
  return {
    head: !any ? 'STATUS · AS FOUND' : listening ? 'STATUS · LISTENING' : 'STATUS · SETTING UP',
    // listening lights the three green segments only: the finished, correct state shows no amber (S-ART2-019)
    meter: !r.start ? 8 : listening ? 3 : 1,
    meterWord: !r.start ? 'HIGH' : listening ? 'MID' : 'LOW',
    tags: {
      // “Starting condition”: muted (and turned down) while it is being set up; open again when listening
      path: !r.start ? { text: 'UNMUTED', ok: false } : listening ? { text: 'UNMUTED', ok: true } : { text: 'MUTED', ok: true },
      // “Starting condition”: earpieces out until the routing is checked; in again, path still muted, once it
      // is verified and the performer is warned (the words of the card “Bringing the mix up”)
      listener: !r.start ? { text: 'WEARING', ok: false } : r.verify && r.test ? { text: 'WEARING', ok: true } : { text: 'NOT WEARING', ok: true },
      routing: tag(r.verify, 'VERIFIED', 'UNVERIFIED'),
      test: tag(r.test, 'AUTHORIZED', 'NOT AUTHORIZED'),
      // the card “Bringing the mix up” describes the moment after the three checks, limiter CONFIGURED
      // (its status line, as shipped); the drawing shows that state once those three are right
      // (independent check 2026-12-15: B8's question wrongly said no card sets a limiter)
      limiter: tag(r.start && r.verify && r.test, 'CONFIGURED', 'UNKNOWN'),
      performer: tag(r.test, 'WARNED', 'NOT WARNED'),
    },
  };
}

/** The FEEDBACK FAULT legend's ink: dim on the dark lens, dark on the lit one. */
export const FAULT_INK = { unlit: '#c98a83', lit: '#2a0705' } as const;

export const LABELS: readonly FigLabel[] = [
  { x: 16, y: 11, text: 'MONITOR PATH', fs: 9.5, color: SA_INK.muted, align: 'left', w: 120 },
  { x: CONSOLE.x + CONSOLE.w / 2, y: CONSOLE.y + 13, text: 'CONSOLE', fs: 10, color: SA_INK.text, align: 'center', w: CONSOLE.w },
  { x: AMP.x + AMP.w / 2, y: AMP.y + 13, text: 'IEM TRANSMITTER', fs: 9, color: SA_INK.text, align: 'center', w: AMP.w },
  { x: LISTENER.x + LISTENER.w / 2, y: LISTENER.y + 13, text: 'LISTENER', fs: 10, color: SA_INK.performer, align: 'center', w: LISTENER.w },
  { x: METER.x, y: METER.y + 13, text: 'LOW', fs: 9, color: SA_INK.muted, align: 'left', w: 30 },
  { x: METER.x + METER.w, y: METER.y + 13, text: 'HIGH', fs: 9, color: SA_INK.muted, align: 'right', w: 30 },
  { x: FAULT.x + FAULT.w / 2, y: FAULT.y + 5, text: 'FEEDBACK FAULT', fs: 9, color: FAULT_INK.unlit, align: 'center', w: FAULT.w },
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
