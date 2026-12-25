/**
 * Owner answers of 2026-12-15, fixer GB — Grounding & Electrical lab, the
 * drawings (src/screens/lab/grounding/art/**).
 *
 *   C5   Lesson 8: on the older (susceptible) input, pin 1 runs INTO an AUDIO
 *        CIRCUIT box inside the powered speaker; on "Healthy balanced system"
 *        it still goes straight to the chassis.
 *   A9   Lesson 8: the USB loop path runs AROUND the mixer in its own lane.
 *   A1   Lesson 9 (the owner's stage plan): Route D has its own colour, on the
 *        plan and in the key. Nothing else on the plan moved.
 *   A8   Lesson 5: "watches: out ≠ back" reads "watches: a difference".
 *   A7   (a) the hum meter is said aloud as "3 bars lit"; (b) a KEY line's
 *        width is the font's own, so fewer lines are doubled and less of the
 *        key sits behind MORE; no drawing is smaller than it was.
 *   F1   Lessons 2, 5, 9, 11, 12: the words over a card drawing are hidden
 *        from a screen reader; the drawing is read as its one description.
 *   A2   Lesson 2: the NEMA 5-15 plug's ground pin sits 11.9 mm below the
 *        blades (it was drawn at 14.1 mm); the face's left / right order was
 *        right and is unchanged. Lessons 6 and 7: the XLR mating faces were
 *        right and are unchanged. The IEC C13 / C14 face is not touched (R1).
 *   T9   no drawing carries the meter word "LOWER HUM, STILL THERE".
 *
 * Wiring rules cited (docs/wiring/WIRING_RULEBOOK_DRAFT_2026_10_20.md):
 *   R1  every cable is traceable along its own lane, end to end;
 *   R2  audio apart from AC power, crossing at right angles;
 *   R6  true scale and dimensions, the right gender and pin count;
 *   R8  mic / line, loudspeaker, AC power and data are separate groups.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const G = '../src/screens/lab/grounding/';
const GP = 'src/screens/lab/grounding/';
const LOOP = await import(`${G}art/groundLoop/geometry.ts`);
const LOOP_M = await import(`${G}art/groundLoop/model.ts`);
const PLAN = await import(`${G}art/stagePlan/geometry.ts`);
const CONN = await import(`${G}art/connectors/geometry.ts`);
const PROT = await import(`${G}art/protection/geometry.ts`);
const BAL = await import(`${G}art/balanced/geometry.ts`);
const BAL_M = await import(`${G}art/balanced/model.ts`);
const SHD = await import(`${G}art/shields/geometry.ts`);
const SHD_M = await import(`${G}art/shields/model.ts`);
const FLT = await import(`${G}art/faultPaths/geometry.ts`);
const DIST = await import(`${G}art/distribution/geometry.ts`);
const HUM = await import(`${G}art/humScope/geometry.ts`);
const KEYA = await import(`${G}art/keyStripA/geometry.ts`);
const FITB = await import(`${G}art/sharedB/fit.ts`);
const TW = await import(`${G}art/sharedB/textWidth.ts`);
const { INK } = await import(`${G}art/figureKey/types.ts`);
const { L08_SETUP } = await import(`${G}engine/hum.ts`);
const KEYS: Record<string, readonly string[]> = {};
for (const n of ['03', '04', '06', '07', '08', '10']) {
  const m = await import(`${G}data/lesson${n}.ts`);
  KEYS[n] = (Object.values(m).find((v) => v && typeof v === 'object' && 'figure' in (v as object)) as { figure: { key: readonly string[] } }).figure.key;
}

type Pt = { x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };
const inside = (p: Pt, r: Rect) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
/** True when the open segment a–b passes through the inside of r. */
function crosses(a: Pt, b: Pt, r: Rect): boolean {
  const lo = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) };
  const hi = { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) };
  return lo.x < r.x + r.w && hi.x > r.x && lo.y < r.y + r.h && hi.y > r.y;
}
const closed = (pts: readonly Pt[]) => pts[0].x === pts.at(-1)!.x && pts[0].y === pts.at(-1)!.y;
const axisAligned = (pts: readonly Pt[]) => pts.every((p, i) => i === 0 || p.x === pts[i - 1].x || p.y === pts[i - 1].y);

/* ── the real font: advance widths from the TTF (cmap 4 / 12 + hmtx) ─────── */

function font(rel: string): { width: (text: string, fs: number) => number } {
  const b = readFileSync(join(ROOT, 'node_modules/@expo-google-fonts', rel));
  const t: Record<string, number> = {};
  for (let i = 0, n = b.readUInt16BE(4); i < n; i++) t[b.toString('latin1', 12 + i * 16, 16 + i * 16)] = b.readUInt32BE(20 + i * 16);
  const upm = b.readUInt16BE(t.head + 18);
  const nH = b.readUInt16BE(t.hhea + 34);
  const adv = (g: number) => b.readUInt16BE(t.hmtx + Math.min(g, nH - 1) * 4);
  const c = t.cmap;
  let sub = -1;
  let fmt = 0;
  for (let i = 0, n = b.readUInt16BE(c + 2); i < n; i++) {
    const plat = b.readUInt16BE(c + 4 + i * 8);
    const enc = b.readUInt16BE(c + 6 + i * 8);
    const off = c + b.readUInt32BE(c + 8 + i * 8);
    const f = b.readUInt16BE(off);
    if (!((plat === 3 && (enc === 1 || enc === 10)) || plat === 0)) continue;
    if (f === 12 || (f === 4 && fmt !== 12)) {
      sub = off;
      fmt = f;
    }
  }
  assert.ok(sub > 0, `${rel}: a Unicode cmap`);
  const gid = (cp: number): number => {
    if (fmt === 12) {
      for (let i = 0, n = b.readUInt32BE(sub + 12); i < n; i++) {
        const o = sub + 16 + i * 12;
        if (cp >= b.readUInt32BE(o) && cp <= b.readUInt32BE(o + 4)) return b.readUInt32BE(o + 8) + (cp - b.readUInt32BE(o));
      }
      return 0;
    }
    const segX2 = b.readUInt16BE(sub + 6);
    const endO = sub + 14;
    const startO = endO + segX2 + 2;
    const deltaO = startO + segX2;
    const rangeO = deltaO + segX2;
    for (let i = 0; i < segX2; i += 2) {
      if (cp > b.readUInt16BE(endO + i)) continue;
      const start = b.readUInt16BE(startO + i);
      if (cp < start) return 0;
      const delta = b.readInt16BE(deltaO + i);
      const ro = b.readUInt16BE(rangeO + i);
      if (ro === 0) return (cp + delta) & 0xffff;
      const g = b.readUInt16BE(rangeO + i + ro + (cp - start) * 2);
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  return {
    width: (text, fs) => {
      let w = 0;
      for (const ch of text) {
        const g = gid(ch.codePointAt(0) ?? 0);
        assert.ok(g > 0, `${rel}: no glyph for “${ch}”`);
        w += (adv(g) / upm) * fs;
      }
      return w;
    },
  };
}
const BARLOW_MEDIUM = font('barlow/500Medium/Barlow_500Medium.ttf');
const OSWALD_MEDIUM = font('oswald/500Medium/Oswald_500Medium.ttf');

/* ── C5 · Lesson 8: pin 1 into the AUDIO CIRCUIT ─────────────────────────── */

describe('C5 · Lesson 8: on the older input pin 1 enters an AUDIO CIRCUIT box (rule R1)', () => {
  it('only the healthy system sends pin 1 straight to the chassis', () => {
    assert.equal(LOOP_M.pin1ViaAudio('s1_healthy'), false);
    assert.equal(LOOP_M.pin1ViaAudio('s2_susceptible'), true);
    // Scenarios 3 to 5 are the same susceptible speaker with something added
    // (the engine's own setup), so the drawing keeps the same input.
    for (const s of LOOP_M.L08_SCENARIOS) assert.equal(LOOP_M.pin1ViaAudio(s), L08_SETUP[s].susceptible, s);
  });
  it('the healthy drawing is the one it was: pin 1 from the wall to the chassis mark', () => {
    assert.deepEqual(LOOP.BOND1.speaker[0], { x: LOOP.WALL.speaker, y: LOOP.ROW.shield });
    assert.deepEqual(LOOP.loopPoints('pe_shield', false), LOOP.LOOP_POINTS.pe_shield);
    assert.deepEqual(LOOP.loopPoints('usb', true), LOOP.LOOP_POINTS.usb);
  });
  it('the box is inside the speaker, under the horn and over the woofer', () => {
    const a = LOOP.AUDIO as Rect;
    const s = LOOP.SPEAKER as Rect;
    assert.ok(a.x > s.x && a.x + a.w < s.x + s.w && a.y > s.y && a.y + a.h < s.y + s.h, 'inside the cabinet');
    assert.ok(a.y >= LOOP.HORN.y + LOOP.HORN.h + 1.5, 'under the horn');
    assert.ok(a.y + a.h <= LOOP.WOOFER.y - LOOP.WOOFER.r - 1, 'over the woofer');
  });
  it('“AUDIO CIRCUIT” fits the box on one line at 9 pt on a 360 × 800, a 375 × 812, a 393 × 852 and a 430 × 932 phone', () => {
    // The glass a tall phone gives this lesson (the rack's height rule) and the scene's own fit.
    // A 320 × 568 phone is a short window: every label of this drawing is cut there already
    // (open findings G-ART1-016 … -020, an owner decision), and this one is cut with them.
    for (const [pw, ph] of [[375, 812], [360, 800], [393, 852], [430, 932]] as const) {
      const g = { w: pw - 22, h: Math.min(Math.max(250, Math.max(290, Math.min(360, Math.round(ph * 0.42)))), Math.max(100, ph - 350)) - 2 };
      const sp = FITB.splitStageFont(g.w, g.h, 1, LOOP_M.KEY_SYMBOLS.length, KEYS['08']);
      const f = FITB.fitBox(LOOP.BOX, { x: 0, y: 0, w: g.w, h: sp.scene.h }, 6);
      // The label is Oswald Medium with no letter spacing (Lbl `tight`), in a Text as wide as the box.
      assert.ok(OSWALD_MEDIUM.width('AUDIO CIRCUIT', 9) + 1 <= LOOP.AUDIO.w * f.s, `${pw} × ${ph}: ${(LOOP.AUDIO.w * f.s).toFixed(1)} pt box`);
    }
    assert.match(code(`${GP}art/groundLoop/scene.tsx`), /LABEL_AT\.audio[\s\S]{0,160}width=\{W\(AUDIO\.w\)\} tight>\s*AUDIO CIRCUIT\s*</);
  });
  it('pins 2, 3 and 1 rise into the box in three lanes of their own, in an order that never crosses (R1)', () => {
    const L = LOOP.AUDIO_LANE;
    const floor = LOOP.AUDIO.y + LOOP.AUDIO.h;
    assert.ok(LOOP.WALL.speaker < L.p2 && L.p2 < L.p3 && L.p3 < L.pin1, 'pin 2 nearest the wall, pin 1 farthest in');
    assert.ok(L.p3 - L.p2 >= 3 && L.pin1 - L.p3 >= 3, 'lanes 3 units apart');
    // Each lead: in along its own row, then straight up its own lane to the box's lower edge.
    const leads: [Pt[], number, number][] = [
      [LOOP.PAIR_AUDIO.p2, LOOP.ROW.p2, L.p2],
      [LOOP.PAIR_AUDIO.p3, LOOP.ROW.p3, L.p3],
      [LOOP.BOND1_AUDIO.in, LOOP.ROW.shield, L.pin1],
    ];
    for (const [pts, row, lane] of leads) {
      assert.deepEqual(pts, [{ x: LOOP.WALL.speaker, y: row }, { x: lane, y: row }, { x: lane, y: floor }]);
      assert.ok(lane < LOOP.WOOFER.x - LOOP.WOOFER.r - 1, 'left of the woofer');
    }
    // A later pin's row is lower and its lane farther in, so its riser never meets an earlier pin's row.
    assert.ok(LOOP.ROW.p2 < LOOP.ROW.p3 && LOOP.ROW.p3 < LOOP.ROW.shield);
  });
  it('the circuit’s own lead goes on to the chassis, clear of the woofer and inside the cabinet', () => {
    const out = LOOP.BOND1_AUDIO.out as Pt[];
    assert.equal(out[0].x, LOOP.AUDIO_LANE.chassis);
    assert.equal(out[0].y, LOOP.AUDIO.y + LOOP.AUDIO.h);
    assert.equal(out[1].x, out[0].x);
    assert.ok(out[0].x > LOOP.WOOFER.x + LOOP.WOOFER.r + 1 && out[0].x < LOOP.SPEAKER.x + LOOP.SPEAKER.w - 2);
    assert.ok(out[0].x > LOOP.AUDIO.x && out[0].x < LOOP.AUDIO.x + LOOP.AUDIO.w, 'it leaves the box');
  });
  it('the loop path follows the same conductors: chassis lead, through the box, out on pin 1 to the shield', () => {
    const p = LOOP.LOOP_PE_SHIELD_AUDIO as Pt[];
    assert.ok(closed(p) && axisAligned(p));
    const has = (x: number, y: number) => p.some((q) => q.x === x && q.y === y);
    assert.ok(has(LOOP.PE_BOND.speaker.x, LOOP.PE_BOND.speaker.y));
    assert.ok(has(LOOP.AUDIO_LANE.chassis, LOOP.PE_BOND.speaker.y));
    assert.ok(has(LOOP.AUDIO_LANE.pin1, LOOP.ROW.shield));
    const mid = LOOP.AUDIO.y + LOOP.AUDIO.h / 2;
    assert.ok(has(LOOP.AUDIO_LANE.chassis, mid) && has(LOOP.AUDIO_LANE.pin1, mid), 'across the audio circuit');
    assert.deepEqual(LOOP.loopPoints('pe_shield', true), p);
    // With the isolator in the cable the same path is open across the isolator.
    const b = LOOP.BROKEN_LOOP_AUDIO as Pt[];
    assert.ok(axisAligned(b));
    assert.deepEqual(b[0], { x: LOOP.ISO.x + LOOP.ISO.w, y: LOOP.ROW.shield });
    assert.deepEqual(b.at(-1), { x: LOOP.ISO.x, y: LOOP.ROW.shield });
  });
  it('no arrow is drawn inside the box or on pin 1’s riser beside the other two pins', () => {
    const p = LOOP.LOOP_PE_SHIELD_AUDIO as Pt[];
    const cum = [0];
    for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.abs(p[i].x - p[i - 1].x) + Math.abs(p[i].y - p[i - 1].y));
    const hide = LOOP.loopHide('pe_shield', cum, true) as [number, number][];
    const floorAt = cum[4] + (LOOP.PE_BOND.speaker.y - (LOOP.AUDIO.y + LOOP.AUDIO.h));
    assert.ok(hide.some(([a, b]) => a <= floorAt && b >= cum[7]), 'from the box’s lower edge to the end of the riser');
    assert.equal(LOOP.loopHide('pe_shield', cum, false).length, 2, 'the healthy path hides only its two ends');
  });
  it('RATCHET: the scene draws the box over the path, and says the difference aloud', () => {
    const s = code(`${GP}art/groundLoop/scene.tsx`);
    assert.match(s, /const viaAudio = pin1ViaAudio\(st\.scenario\)/);
    assert.match(s, /\{viaAudio \? <AudioLeads \/> : <Bond1 pts=\{BOND1\.speaker\} \/>\}/);
    assert.ok(s.indexOf('<LoopArrows') < s.indexOf('{viaAudio ? <AudioCircuit /> : null}'), 'the box is drawn after the loop arrows');
    assert.match(s, /pin1ViaAudio\(st\.scenario\) && !st\.caption\.includes\('AUDIO CIRCUIT'\) \? 'Inside the powered speaker, pin 1 runs into the audio circuit, not straight to the chassis\.' : ''/);
  });
});

/* ── A9 · Lesson 8: the USB loop goes around the mixer ───────────────────── */

describe('A9 · Lesson 8: the USB loop path runs around the mixer in its own lane (rules R1, R2, R8)', () => {
  const usb = LOOP.LOOP_POINTS.usb as Pt[];
  it('no point and no stretch of the path is inside the mixer’s body', () => {
    assert.ok(closed(usb) && axisAligned(usb));
    for (const p of usb) assert.ok(!inside(p, LOOP.MIXER), `(${p.x}, ${p.y})`);
    for (let i = 1; i < usb.length; i++) assert.ok(!crosses(usb[i - 1], usb[i], LOOP.MIXER), `stretch ${i}`);
  });
  it('its lane is 5 units under the mixer, and no other line of the drawing runs along it (R1)', () => {
    const y = LOOP.USB_LANE_Y;
    assert.equal(y, LOOP.MIXER.y + LOOP.MIXER.h + 5);
    assert.ok(usb.filter((p) => p.y === y).length >= 2);
    // Every other horizontal run: the signal rows, the USB cable, the building earth.
    for (const other of [LOOP.ROW.p2, LOOP.ROW.p3, LOOP.ROW.shield, LOOP.USB_Y, LOOP.EARTH_Y]) assert.ok(Math.abs(other - y) >= 5, `${other}`);
    assert.ok(y + 3 <= LOOP.LAPTOP.screen.y, 'clear of the laptop’s screen');
  });
  it('it still follows the real conductors: the mixer’s cord, the building earth, the charger, the laptop, the USB cable', () => {
    const has = (x: number, y: number) => usb.some((q) => q.x === x && q.y === y);
    assert.ok(has(LOOP.CORD_X.mixer, LOOP.EARTH_Y) && has(LOOP.CORD_X.charger, LOOP.EARTH_Y));
    assert.ok(has(LOOP.CORD_X.charger, LOOP.USB_Y) && has(LOOP.USB_PORT.x, LOOP.USB_Y));
    // The power cord (AC) and the USB cable (data) keep their own lines: nothing was merged (R2, R8).
    assert.notEqual(LOOP.CORD_X.mixer, LOOP.USB_PORT.x);
    assert.equal(LOOP.USB_PORT.y, LOOP.MIXER.y + LOOP.MIXER.h);
  });
  it('only the laptop hides its arrows now', () => {
    const cum = [0];
    for (let i = 1; i < usb.length; i++) cum.push(cum[i - 1] + Math.abs(usb[i].x - usb[i - 1].x) + Math.abs(usb[i].y - usb[i - 1].y));
    assert.deepEqual(LOOP.loopHide('usb', cum), [[cum[4] - 2, cum[5] + 2]]);
  });
});

/* ── A1 · Lesson 9: Route D's own colour ─────────────────────────────────── */

describe('A1 · Lesson 9: Route D has its own colour on the plan and in the key', () => {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const dist = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  it('A, B and C keep the signal blue; D does not', () => {
    for (const l of ['A', 'B', 'C']) assert.equal(PLAN.routeInk(l), INK.signal, l);
    assert.equal(PLAN.routeInk('D'), PLAN.ROUTE_D_INK);
    assert.notEqual(PLAN.ROUTE_D_INK, INK.signal);
  });
  it('D’s colour is far from every other colour the plan and its key already use', () => {
    const used = [INK.signal, '#ff8a1e', '#e0a35c', '#c9a6ff', '#9fd0ff', INK.title, '#ff6b5e'];
    for (const c of used) assert.ok(dist(PLAN.ROUTE_D_INK, c) >= 60, `${c}: ${dist(PLAN.ROUTE_D_INK, c).toFixed(0)}`);
    assert.ok(dist(PLAN.ROUTE_D_INK, INK.signal) >= 150, 'clearly not Route C’s blue');
  });
  it('the key’s D chip wears the same colour; the other ten key rows are untouched', () => {
    const K = PLAN.KEY_SWATCHES as { kind: string; text?: string; color?: string }[];
    assert.equal(K.length, 11);
    const letters = K.filter((k) => k.kind === 'letter');
    assert.deepEqual(letters.map((k) => [k.text, k.color]), [['A', INK.signal], ['B', INK.signal], ['C', INK.signal], ['D', PLAN.ROUTE_D_INK]]);
    assert.deepEqual(K[0], { kind: 'line', color: INK.signal });
    assert.deepEqual(K[1], { kind: 'line', color: '#ff8a1e', width: 5 });
  });
  it('nothing else on the owner’s plan moved: the four routes and their badges are where they were', () => {
    assert.deepEqual((PLAN.ROUTES as { letter: string; badge: Pt }[]).map((r) => r.letter), ['A', 'B', 'C', 'D']);
    assert.equal(PLAN.FEEDER, 'M96 128 H324 V230');
    assert.deepEqual(PLAN.MIC, { cx: 250, cy: 52, r: 6 });
    assert.deepEqual(PLAN.RACK, { x: 300, y: 230, w: 48, h: 60 });
  });
  it('RATCHET: lane, badge ring and letter all take the route’s ink', () => {
    const s = code(`${GP}art/stagePlan/scene.tsx`);
    assert.match(s, /ink=\{open \? INK\.title : routeInk\(r\.letter\)\}/);
    assert.match(s, /color=\{open \? '#fff2cc' : routeInk\(r\.letter\)\}/);
    assert.match(s, /color: open \? '#1b1c20' : routeInk\(route\.letter\)/);
    assert.match(s, /r\.letter === 'D' \? \[\.\.\.ROUTE_D_BADGE\]/);
  });
});

/* ── A8 · Lesson 5 ───────────────────────────────────────────────────────── */

describe('A8 · Lesson 5: the GFCI / RCD panel says what it watches in words', () => {
  const L = PROT.LABELS as { text: string; w?: number; size?: number }[];
  it('“watches: a difference”, and the ≠ sign is gone from the drawing', () => {
    assert.ok(L.some((l) => l.text === 'watches: a difference'));
    assert.ok(!L.some((l) => l.text.includes('≠')));
    assert.ok(!read(`${GP}art/protection/geometry.ts`).includes("'watches: out ≠ back'"));
  });
  it('it fits its box on one line at 9 pt', () => {
    const l = L.find((x) => x.text === 'watches: a difference')!;
    const box = l.w ?? 110;
    assert.ok(BARLOW_MEDIUM.width(l.text, 9) + 2 <= box, `${BARLOW_MEDIUM.width(l.text, 9).toFixed(1)} pt in ${box}`);
  });
});

/* ── A7 (a) · the meter said aloud ───────────────────────────────────────── */

describe('A7 (a) · Lesson 8: the hum meter is read as bars lit, never as “3 of 5”', () => {
  it('barsLit', () => {
    assert.equal(LOOP_M.barsLit(0), 'no bars lit');
    assert.equal(LOOP_M.barsLit(1), '1 bar lit');
    assert.equal(LOOP_M.barsLit(3), '3 bars lit');
    assert.equal(LOOP_M.barsLit(5), '5 bars lit');
  });
  it('RATCHET: the drawing’s spoken label uses it, and no Grounding drawing says “of N bars”', () => {
    assert.match(code(`${GP}art/groundLoop/scene.tsx`), /\$\{m\.word\.toLowerCase\(\)\}, \$\{barsLit\(m\.bars\)\}\./);
    for (const f of artFiles()) assert.ok(!/of \$\{[A-Z_a-z.]+\} bars|\bof \d bars/.test(code(f)), f);
  });
});

/* ── A7 (b) · the KEY's line widths ──────────────────────────────────────── */

function artFiles(): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const n of readdirSync(join(ROOT, d))) {
      const p = `${d}/${n}`;
      if (statSync(join(ROOT, p)).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(n)) out.push(p);
    }
  };
  walk(`${GP}art`);
  return out;
}

/** The glass a phone gives a stage lesson (the rack's own height rule). */
function glass(pw: number, ph: number, lo: number, hi: number, share: number) {
  const asked = ph >= 760 ? Math.max(lo, Math.min(hi, Math.round(ph * share))) : undefined;
  const base = ph < 700 ? 200 : asked ? Math.max(250, asked) : 250;
  return { w: pw - 22, h: Math.min(base, Math.max(100, ph - 350)) - 2 };
}
const STAGES = [
  { n: '03', lo: 300, hi: 380, share: 0.44, min: DIST.NEED_COMPACT_H },
  { n: '04', lo: 290, hi: 370, share: 0.43, min: Math.round(FLT.BOX.h * 0.75) },
  { n: '06', lo: 290, hi: 370, share: 0.43, min: Math.round(BAL.BOX.h * 0.7) },
  { n: '07', lo: 290, hi: 360, share: 0.42, min: Math.round(SHD.BOX.h * 0.75) },
  { n: '08', lo: 290, hi: 360, share: 0.42, min: 183, short: 205 },
  { n: '10', lo: 290, hi: 360, share: 0.42, min: HUM.scopeNeedH(1) },
] as const;
const PHONES = [[320, 568], [360, 640], [375, 667], [360, 800], [375, 812], [393, 852], [430, 932]] as const;

describe('A7 (b) · the KEY measures a line with the font’s own widths', () => {
  it('every Barlow Medium width in art/sharedB/textWidth.ts is the font file’s', () => {
    for (const ch of TW.BARLOW_TABLE_CHARS as string) {
      assert.ok(Math.abs(TW.barlowMediumWidth(ch, 1000) - BARLOW_MEDIUM.width(ch, 1000)) < 0.51, `“${ch}” U+${ch.codePointAt(0)!.toString(16)}`);
    }
  });
  it('every character of every Grounding stage key is in the table, so each line is measured, not guessed', () => {
    for (const [n, key] of Object.entries(KEYS)) {
      for (const line of key) {
        for (const ch of line) assert.ok((TW.BARLOW_TABLE_CHARS as string).includes(ch), `Lesson ${n}: “${ch}” in “${line}”`);
        assert.ok(Math.abs(TW.barlowMediumWidth(line, 10) - BARLOW_MEDIUM.width(line, 10)) < 0.05, line);
        assert.ok(TW.keyLineW(line, 10) > BARLOW_MEDIUM.width(line, 10), 'the measure keeps a little spare: a line called a fit is never cut');
      }
    }
  });
  it('an unknown character counts as the widest letter: a line can only look wider, never narrower', () => {
    assert.equal(TW.barlowMediumWidth('≋', 1000), TW.barlowMediumWidth('W', 1000));
  });
  it('the default measure is the first estimate: the Safety drawings lay out exactly as before', () => {
    const key = KEYS['07'];
    for (const w of [298, 338, 353, 408]) {
      assert.deepEqual(KEYA.keyLayout(w, 1, key.length, key), KEYA.keyLayout(w, 1, key.length, key, KEYA.keyTextW));
      assert.deepEqual(KEYA.stageSplit(w, 339, 1, key.length, key, 100), KEYA.stageSplit(w, 339, 1, key.length, key, 100, KEYA.keyTextW));
    }
    assert.equal(KEYA.keyTextW('abcd', 10), 20);
    // No file outside the Grounding drawings passes a measure.
    for (const f of ['src/screens/lab/safety/art/c_exposure/scene.tsx', 'src/screens/lab/safety/art/c_stability/scene.tsx']) {
      if (existsSync(join(ROOT, f))) assert.ok(!/keyLineW/.test(read(f)), f);
    }
  });
  it('RATCHET: all six Grounding stage drawings pass the real measure', () => {
    assert.match(code(`${GP}art/sharedB/fit.ts`), /return stageSplit\(w, h, ts, keyItems, labels, minScene, keyLineW\);/);
    for (const d of ['balanced', 'distribution', 'faultPaths']) assert.match(code(`${GP}art/${d}/scene.tsx`), /stageSplit\(w, h, ts, st\.keyItems\.length, st\.keyItems, [^)]*\)?, keyLineW\)/, d);
    for (const d of ['shields', 'groundLoop', 'humScope']) assert.match(code(`${GP}art/${d}/scene.tsx`), /splitStageFont\(/, d);
  });
  it('PER SCENE, EVERY PHONE: no drawing is smaller, no key hides more, no line is newly doubled', () => {
    let fewer = 0;
    for (const s of STAGES) {
      const key = KEYS[s.n];
      for (const [pw, ph] of PHONES) {
        const g = glass(pw, ph, s.lo, s.hi, s.share);
        // Lesson 8 asks for more on a short display (owner answer R15, 2026-12-20: art/groundLoop minSceneH)
        const min = 'short' in s && g.h < 260 ? s.short : s.min;
        const a = KEYA.stageSplit(g.w, g.h, 1, key.length, key, min);
        const b = KEYA.stageSplit(g.w, g.h, 1, key.length, key, min, TW.keyLineW);
        const at = `Lesson ${s.n} at ${pw} × ${ph}`;
        assert.ok(b.scene.h >= a.scene.h, `${at}: drawing ${a.scene.h} → ${b.scene.h}`);
        assert.ok(b.key.need - b.key.shown <= a.key.need - a.key.shown, `${at}: behind MORE`);
        assert.ok(b.key.shown <= b.key.need && b.key.shown >= 40, `${at}: the key is inside its strip`);
        assert.equal(b.scene.h + b.key.shown, g.h, `${at}: drawing and key fill the glass exactly`);
        const two = (S: typeof a) => S.layout.cells.filter((c: { lines: number }) => c.lines === 2).map((c: { i: number }) => c.i);
        for (const i of two(b)) assert.ok(two(a).includes(i), `${at}: “${key[i]}” newly doubled`);
        fewer += two(a).length - two(b).length;
        // A line given one row really fits it; a line given two rows fits in two.
        const c0 = b.layout.cells[0];
        const room = c0.w - (c0.textX - c0.x) - 2;
        for (const c of b.layout.cells) {
          const w = BARLOW_MEDIUM.width(key[c.i], KEYA.KEY_FS);
          assert.ok(w <= room * c.lines, `${at}: “${key[c.i]}” ${w.toFixed(1)} pt in ${c.lines} × ${room.toFixed(1)}`);
        }
      }
    }
    assert.ok(fewer >= 40, `fewer doubled lines across the table (${fewer})`);
  });
  it('the owner’s example, Lesson 7 on a 375 × 812 phone: one doubled line where there were four, 15 pt behind MORE where there were 45', () => {
    const key = KEYS['07'];
    const g = glass(375, 812, 290, 360, 0.42);
    const a = KEYA.stageSplit(g.w, g.h, 1, key.length, key, Math.round(SHD.BOX.h * 0.75));
    const b = FITB.splitStageFont(g.w, g.h, 1, key.length, key, Math.round(SHD.BOX.h * 0.75));
    const two = (S: typeof a) => S.layout.cells.filter((c: { lines: number }) => c.lines === 2).length;
    assert.deepEqual([two(a), a.key.need, a.key.shown], [4, 172, 127]);
    assert.deepEqual([two(b), b.key.need, b.key.shown], [1, 142, 127]);
    assert.equal(b.scene.h, a.scene.h);
  });
});

/* ── F1 · one description per card drawing ───────────────────────────────── */

describe('F1 · a card drawing is read as ONE description, not every word over it', () => {
  it('the wrapper hides its children from VoiceOver and TalkBack, fills the frame and takes no touches', () => {
    const s = code(`${GP}art/figureKey/figWords.tsx`);
    assert.match(s, /<View style=\{styles\.fill\} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>/);
    assert.match(s, /fill: \{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 \}/);
  });
  it('RATCHET: every Grounding drawing that lays FigLabels over a canvas wraps them in FigWords', () => {
    const users = artFiles().filter((f) => /<FigLabels\b/.test(code(f)));
    assert.deepEqual(users.map((f) => f.split('/').at(-2)).sort(), ['connectors', 'faultTree', 'jobTimeline', 'protection', 'stagePlan']);
    for (const f of users) {
      const s = code(f);
      const n = (s.match(/<FigLabels\b/g) ?? []).length;
      assert.equal((s.match(/<FigWords>\s*<FigLabels\b[^>]*\/>\s*<\/FigWords>/g) ?? []).length, n, f);
    }
  });
  it('Lesson 9: the touch spots and the live RISK LABEL stay outside the hidden layer', () => {
    const s = code(`${GP}art/stagePlan/scene.tsx`);
    const end = s.indexOf('</FigWords>');
    assert.ok(end > 0);
    assert.ok(s.indexOf('accessibilityLiveRegion="polite"') > end);
    assert.ok(s.indexOf('<Pressable') > end && s.indexOf('<WalkAnchor') > end);
    assert.equal((s.match(/<FigWords>/g) ?? []).length, 1);
  });
  it('the stage drawings already are one accessible image each', () => {
    for (const d of ['circuit', 'distribution', 'faultPaths', 'balanced', 'shields', 'groundLoop', 'humScope']) {
      assert.match(code(`${GP}art/${d}/scene.tsx`), /accessibilityRole="image"/, d);
    }
  });
});

/* ── A2 · connector faces ────────────────────────────────────────────────── */

describe('A2 · Lesson 2: the NEMA 5-15 plug face (rule R6)', () => {
  const MM = 2.2; // the drawing's scale: units per millimetre
  it('the ground pin is 11.9 mm (15/32 in) below the blades’ centre line; it was drawn at 14.1 mm', () => {
    const drop = (CONN.NEMA.ground.cy - CONN.NEMA.bladeL.cy) / MM;
    assert.ok(Math.abs(drop - 11.9) < 0.01, `${drop.toFixed(2)} mm`);
    assert.ok(Math.abs((96 - 65) / MM - 14.09) < 0.01, 'the old drawing');
    assert.equal(CONN.NEMA.ground.cx, 60);
  });
  it('the blades did not move: 12.7 mm apart, the narrow line blade on the LEFT of the plug’s mating face, the wide neutral on the right', () => {
    assert.ok(Math.abs((CONN.NEMA.bladeN.cx - CONN.NEMA.bladeL.cx) / MM - 12.7) < 0.01);
    assert.ok(CONN.NEMA.bladeL.cx < 60 && CONN.NEMA.bladeN.cx > 60);
    assert.ok(CONN.NEMA.bladeL.len < CONN.NEMA.bladeN.len);
    assert.ok(CONN.NEMA.ground.cy > CONN.NEMA.bladeL.cy, 'ground pin down');
    const L = CONN.LABELS as { text: string }[];
    assert.ok(L.some((l) => l.text === 'NEMA 5-15 PLUG') && L.some((l) => l.text === 'mating face'), 'the face drawn is named');
  });
  it('the pin stays on the plug’s body and its PE letters sit under it, clear of the pin', () => {
    const g = CONN.NEMA.ground;
    const b = CONN.NEMA.body;
    assert.ok(g.cy + g.r < b.y + b.h - 8);
    const pe = (CONN.LABELS as { text: string; x: number; y: number }[]).find((l) => l.text === 'PE' && l.x === 60)!;
    assert.ok(pe.y >= g.cy + g.r + 0.8, `${pe.y} under ${g.cy + g.r}`);
    assert.ok(pe.y + 12 <= b.y + b.h, 'the letters stay on the body');
    // The blades' own letters are beside the pin, not on it.
    assert.ok(g.cx - g.r > CONN.NEMA.bladeL.cx + 3 && g.cx + g.r < CONN.NEMA.bladeN.cx - 3);
  });
  it('the IEC C14 face has its two cut corners beside PE (R1 answered as G-01, 2026-12-25); the bezel and labels are unchanged', () => {
    assert.equal(CONN.IEC.outline, 'M162 56 L198 56 L208 66 L208 102 L152 102 L152 66 Z');
    assert.ok(CONN.IEC.pe.y1 < CONN.IEC.pinA.y0, 'PE sits nearer the cut corners than L and N');
    assert.deepEqual(CONN.IEC.bezel, { x: 146, y: 50, w: 68, h: 58, r: 4 });
    const pe = (CONN.LABELS as { text: string; x: number; y: number }[]).filter((l) => l.text === 'PE').map((l) => [l.x, l.y]);
    assert.deepEqual(pe.slice(1), [[186, 62], [300, 75]]);
  });
});

describe('A2 · Lessons 6 and 7: the XLR mating faces were right and are unchanged (rule R6)', () => {
  it('male face, key at the top: pin 1 upper left, pin 2 upper right, pin 3 at the bottom', () => {
    assert.deepEqual(SHD_M.MALE_FACE, { 1: { x: -0.47, y: -0.27 }, 2: { x: 0.47, y: -0.27 }, 3: { x: 0, y: 0.52 } });
    assert.equal(BAL_M.XLR_VIEW, 'MALE · PIN SIDE');
    assert.deepEqual(BAL_M.XLR_PINS, [{ pin: 1, x: 0.3, y: 0.42 }, { pin: 2, x: 0.7, y: 0.42 }, { pin: 3, x: 0.5, y: 0.76 }]);
  });
  it('the female face is the male face’s mirror image: pin 2 upper left, pin 1 upper right', () => {
    assert.deepEqual(SHD_M.FEMALE_FACE, { 1: { x: 0.47, y: -0.27 }, 2: { x: -0.47, y: -0.27 }, 3: { x: 0, y: 0.52 } });
    for (const p of [1, 2, 3] as const) {
      assert.equal(SHD_M.FEMALE_FACE[p].x, -SHD_M.MALE_FACE[p].x === 0 ? 0 : -SHD_M.MALE_FACE[p].x);
      assert.equal(SHD_M.FEMALE_FACE[p].y, SHD_M.MALE_FACE[p].y);
    }
  });
});

/* ── T9 ──────────────────────────────────────────────────────────────────── */

describe('T9 · no drawing carries the old meter word', () => {
  it('“LOWER HUM, STILL THERE” is in no Grounding art file', () => {
    for (const f of artFiles()) assert.ok(!/LOWER HUM, STILL THERE/i.test(read(f)), f);
  });
});

/* ── independent check, 2026-12-15 (CK2 L1): the A7 measure stays inside the Grounding lab ── */
describe('A7: the shared split keeps its old measure for the Electronics Workbench', () => {
  const fit = readFileSync('src/screens/lab/grounding/art/sharedB/fit.ts', 'utf8').replace(/\r\n/g, '\n');
  it('splitStage (called by electronics/bench/BenchStage.tsx) passes no line measure; splitStageFont is Grounding’s', () => {
    assert.match(fit, /export function splitStage\([^)]*\): StageSplit \{\n  return stageSplit\(w, h, ts, keyItems, labels, minScene\);\n\}/);
    assert.match(fit, /export function splitStageFont\([^)]*\): StageSplit \{\n  return stageSplit\(w, h, ts, keyItems, labels, minScene, keyLineW\);\n\}/);
    const bench = readFileSync('src/screens/lab/electronics/bench/BenchStage.tsx', 'utf8');
    assert.match(bench, /splitStage\(w, h, ts, keyItems\.length, keyItems, floor\)/);
    assert.doesNotMatch(bench, /splitStageFont/);
  });
});
