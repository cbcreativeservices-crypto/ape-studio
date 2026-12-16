/**
 * Miking Labs — three drawings turned to match the owner's rulings of
 * 2026-12-16 on held text-review items (D98), the words that go with them
 * changed together:
 *
 *   06-102 M12 TONBAK: the drum lies LEVEL (the usual posture lies level or
 *     tips slightly down, never up). The head's tilt is ≤ 0 (+y is DOWN in
 *     frame H, so the head's normal has y ≥ 0) and no learner line says the
 *     sound leaves "… and up" or that the head is "tilted up".
 *   06-103 M13 TABLA: the bayan's black patch sits on the FAR side of its head
 *     (about one o'clock as the player sees it), leaving the wide skin near the
 *     player for the heel of the hand — in the model (patchC) and in BOTH
 *     drawings of the bayan (the lesson's top view, art.tsx, and the HOW IT
 *     SOUNDS heads, TablaHeads.tsx); the old "toward the player" patch wording
 *     is gone.
 *   10-99 / 10-100 E16 BIG BAND: each trombone and sax ribbon faces its own
 *     player SQUARELY: its own bell on its axis, its axis square to the row,
 *     so both side nulls point along the row toward the neighbors. The words
 *     ("its sides toward the neighbors") are kept.
 *
 * THE BIG BAND TOLERANCE, stated: every neighbor of every ribbon arrives within
 * 33° of the figure-8's side null (90°), i.e. at 57° or more off the axis.
 * ±15° is not reachable here: with the own bell on the axis and the neighbors
 * in a straight row, a neighbor can arrive at most atan(spacing ÷ distance)
 * off the axis — 900 mm rows at the lesson's nearest 30 cm give 71.6°, 700 mm
 * give 66.8°, the horseshoe saxes' 600 mm give 63.4° (57.8° for the baritone
 * beside tenor 2). Before the turn one neighbor sat 31–36° off the axis.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const L = 'src/screens/lab/miking/lessons/';
const tm = await import('../src/screens/lab/miking/lessons/m12Tonbak/model.ts');
const tg = await import('../src/screens/lab/miking/lessons/m12Tonbak/geometry.ts');
const am = await import('../src/screens/lab/miking/lessons/m13Tabla/model.ts');
const ag = await import('../src/screens/lab/miking/lessons/m13Tabla/geometry.ts');
const E16 = await import('../src/screens/lab/miking/lessons/e16BigBand/geometry.ts');
const SP = await import('../src/screens/lab/miking/lessons/shared/ensemble/spots.ts');
const ST = await import('../src/screens/lab/miking/lessons/shared/ensemble/seating.ts');

type V = { x: number; y: number; z: number };
const sub = (a: V, b: V): V => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;
const DEG = 180 / Math.PI;

describe('06-102 M12 tonbak: the drum lies level, the head never tipped up', () => {
  it('the tilt is ≤ 0 (level or down) and the head’s normal does not point up', () => {
    assert.ok(tm.TONBAK.tilt.mm <= 0, `tilt ${tm.TONBAK.tilt.mm}°`);
    assert.equal(tm.TONBAK.tilt.placeholder, true, 'still a drawing default for the player’s check');
    assert.ok(tg.T_N.y >= -1e-9, 'frame H: +y is DOWN, so an upward normal would have y < 0');
    assert.ok(tg.T_N.z > 0.95, 'the head faces the player’s right');
    assert.ok(tg.T_F.y >= tg.T_H0.y - 1e-9, 'the open lower end is not below the head (the drum is not tipped head-up)');
  });
  it('the figure’s left hand follows the head’s real top edge (cos tilt), not the old 15° number', () => {
    const v2 = read(L + 'm12Tonbak/tonbakV2.ts');
    assert.match(v2, /const HEAD_TOP = T_H0\.y - T_R \* T_N\.z;/);
    assert.doesNotMatch(v2, /0\.954/);
  });
  it('no line says the sound goes “… and up” or that the head is tilted up', () => {
    for (const f of ['lesson.ts', 'geometry.ts', 'pages.tsx', 'model.ts', 'art.tsx']) {
      const s = read(L + 'm12Tonbak/' + f);
      assert.doesNotMatch(s, /right and up/, f);
      assert.doesNotMatch(s, /\band up[;.,’']/, f);
      assert.doesNotMatch(s, /tilted (?:\d+° )?up/, f);
      assert.doesNotMatch(s, /The head is tilted/, f);
    }
    const lesson = read(L + 'm12Tonbak/lesson.ts');
    assert.ok(lesson.includes('Most of the sound leaves the head, toward the player’s right; some leaves the open lower end.'));
    assert.ok(read(L + 'm12Tonbak/geometry.ts').includes('The head radiates most of the sound, toward the player’s right.'));
  });
  it('(06-60 follow-on) every setup choice measures 25–40 cm from the head, not from the audience side', () => {
    const lesson = read(L + 'm12Tonbak/lesson.ts');
    assert.doesNotMatch(lesson, /25–40 cm from the audience side/);
    assert.equal(lesson.split('25–40 cm from the head, on the audience side').length - 1, 5);
  });
});

describe('06-103 M13 tabla: the bayan’s patch on the far side, about one o’clock', () => {
  const B = ag.BAYAN;
  const d = sub(B.patchC, B.H);
  it('the model: off-center away from the player (toward the audience), turned toward the player’s right', () => {
    const along = dot(d, B.ex);
    assert.ok(along > 0, `along ${along.toFixed(1)} mm: + is away from the player`);
    assert.ok(d.x > 0, 'away from the player (+x)');
    assert.ok(Math.abs(dot(d, B.u)) < 1e-6, 'in the head’s plane');
    const clock = Math.atan2(d.z, along) * DEG;
    assert.ok(Math.abs(clock - 30) < 1, `about one o’clock: ${clock.toFixed(1)}° clockwise from 12`);
    assert.ok(Math.hypot(d.x, d.y, d.z) + B.patchR < B.headR, 'inside the head');
    assert.equal(am.TABLA.bayanOffsetClock.placeholder, true);
  });
  it('every drawing of the bayan reads the far-side patch', () => {
    // the lesson's top view (u = x, v = z): the patch drawn at the model's patchC
    const art = read(L + 'm13Tabla/art.tsx');
    assert.match(art, /patch\.addOval\(Skia\.XYWHRect\(d\.patchC\.x - d\.patchR \* ct, d\.patchC\.z - d\.patchR,/);
    assert.match(art, /inEllipse\(u, v, d\.patchC\.x, d\.patchC\.z,/);
    // HOW IT SOUNDS (the audience at the top): drawn at v − (offset toward the audience) and u + (offset to the right)
    const heads = read(L + 'm13Tabla/TablaHeads.tsx');
    assert.match(heads, /const patchAcross = \(d: TablaDrum\): number => d\.patchC\.z - d\.H\.z;/);
    assert.match(heads, /<Circle cx=\{pu\} cy=\{p\.v - off\} r=\{d\.patchR\}>/);
    assert.match(heads, /text: 'AUDIENCE ↑'/);
    // the heel of the hand stays on the player's side (+v, the bottom)
    assert.match(heads, /const cv = b\.v \+ BAYAN\.headR \* \(0\.78 - 0\.18 \* press\);/);
  });
  it('the old “toward the player” patch wording is gone; the new wording is in', () => {
    for (const f of ['lesson.ts', 'geometry.ts', 'pages.tsx', 'model.ts', 'art.tsx', 'TablaHeads.tsx', 'tablaV2.ts']) {
      const s = read(L + 'm13Tabla/' + f);
      assert.doesNotMatch(s, /patch[^.\n]{0,40}toward the player/i, f);
      assert.doesNotMatch(s, /\(drawn (?:here )?toward the player\)/, f);
      assert.doesNotMatch(s, /OFF-CENTRE \(toward the player\)/, f);
      assert.doesNotMatch(s, /offset toward the player/, f);
      assert.doesNotMatch(s, /beside where the heel/, f);
    }
    const pages = read(L + 'm13Tabla/pages.tsx');
    assert.ok(pages.includes('The bayan’s patch sits off-center (drawn here away from the player). The heel of the hand rests on the wider area of skin nearer the player;'));
    assert.ok(pages.includes('its black patch off-center (drawn away from the player)'));
    assert.ok(read(L + 'm13Tabla/geometry.ts').includes('(drawn here away from the player)'));
  });
  it('(06-99 follow-on) the tabla room mic is placed where the room sounds good', () => {
    const g = read(L + 'm13Tabla/geometry.ts');
    assert.ok(g.includes('placed where the room sounds good'));
    assert.doesNotMatch(g, /placed by the room’s sound/);
  });
});

describe('10-99 / 10-100 E16 big band: each ribbon faces its own player squarely, its sides along the row', () => {
  /** Both neighbors within this many degrees of the side null (see the header: ±15° cannot be reached here). */
  const SIDE_TOL = 33;
  const rows = E16.E16_SEATS.rows;
  const hs = E16.E16_SEATS.horseshoe;
  const seat = (s: typeof rows, id: string) => s.seats.find((q: { id: string }) => q.id === id)!;
  const groups: { name: string; seating: typeof rows; ids: string[]; spots: { p: V; aim: V }[]; src: (q: never) => V }[] = [
    { name: 'rows trombones', seating: rows, ids: ['tbn.2', 'tbn.1', 'tbn.3', 'tbn.4'], spots: E16.BB_TBN, src: SP.bellOf },
    { name: 'horseshoe saxes', seating: hs, ids: ['sax.t1', 'sax.a2', 'sax.a1', 'sax.t2', 'sax.bari'], spots: E16.HS_SAX, src: ST.soundPoint },
    { name: 'horseshoe trombones', seating: hs, ids: ['tbn.2', 'tbn.1', 'tbn.3', 'tbn.4'], spots: E16.HS_TBN, src: SP.bellOf },
    { name: 'horseshoe trumpets', seating: hs, ids: ['tpt.2', 'tpt.1', 'tpt.3', 'tpt.4'], spots: E16.HS_TPT, src: SP.bellOf },
  ];
  for (const g of groups) {
    it(`${g.name}: own bell on the axis, the axis square to the row, both neighbors within ${SIDE_TOL}° of a side null`, () => {
      const seats = g.ids.map((id) => seat(g.seating, id));
      seats.forEach((q, i) => {
        const s = g.spots[i];
        assert.ok(SP.offAxis(s, g.src(q as never)) < 1, `${q.id}: faces its own player`);
        // the row runs along the seats' "right": the ribbon's axis is square to it (its side nulls point along it)
        const f = SP.frameOf(q);
        assert.ok(Math.abs(dot(s.aim, f.right)) < 0.01, `${q.id}: axis square to the row (${(Math.asin(Math.abs(dot(s.aim, f.right))) * DEG).toFixed(1)}°)`);
        for (const j of [i - 1, i + 1]) {
          if (j < 0 || j >= seats.length) continue;
          const th = SP.offAxis(s, SP.bellOf(seats[j]));
          assert.ok(Math.abs(th - 90) <= SIDE_TOL, `${q.id}: neighbor ${seats[j].id} at ${th.toFixed(1)}° (side null 90° ± ${SIDE_TOL}°)`);
        }
      });
    });
  }
  it('the drawn ribbons in the starting setups are these turned spots', () => {
    const byId = Object.fromEntries(E16.E16_SETUPS.map((s: { id: string }) => [s.id, s]));
    const same = (a: V, b: V) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < 1e-6;
    const check = (setup: string, key: string, sp: { p: V; aim: V }) => {
      const m = byId[setup].singles.find((q: { key: string }) => q.key === key);
      assert.ok(m, `${setup}/${key}`);
      assert.equal(m.pattern, 'figure8', `${setup}/${key}`);
      assert.ok(same(m.p, sp.p) && same(m.aim, sp.aim), `${setup}/${key} drawn at the turned spot`);
    };
    E16.BB_TBN.forEach((s: { p: V; aim: V }, i: number) => { check('bbSections', `tb${i}`, s); check('bbEach', `tb${i}`, s); });
    E16.HS_SAX.forEach((s: { p: V; aim: V }, i: number) => check('hsRibbons', `sx${i}`, s));
    E16.HS_TBN.forEach((s: { p: V; aim: V }, i: number) => check('hsRibbons', `tb${i}`, s));
  });
  it('the words are kept', () => {
    const g = read(L + 'e16BigBand/geometry.ts');
    assert.ok(g.includes('a ribbon on each trombone, its sides toward the neighbors.'));
    assert.ok(g.includes('A figure-8 ribbon on each horn, its sides toward the players beside it, with the two M/S pairs.'));
    assert.ok(g.includes('the sides toward the neighbors.'));
  });
  it('(10-97 follow-on) “attenuate” is gone from the lesson; the plain “turn down” is in', () => {
    for (const f of ['lesson.ts', 'art.tsx', 'geometry.ts']) assert.doesNotMatch(read(L + 'e16BigBand/' + f), /attenuat/i, f);
  });
});
