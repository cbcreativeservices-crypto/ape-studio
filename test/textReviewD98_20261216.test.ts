/**
 * Text review D98, steps 3–8 (2026-12-16): Comp B's second opinion on the
 * 12-10 review of 17 labs, applied — the agreed items, the three changed by
 * Comp B, the owner's answers to the 47 open questions, and the follow-on
 * places each item's reason names. Every change is pinned here from the
 * fixture (the new words present; the old words gone where they no longer
 * appear anywhere in that file). Line endings normalised: Windows checkouts
 * are CRLF. The code-shaped items are pinned in
 * textReviewCodeItems_D98_20261216.test.ts; the mixing sound and miking
 * drawing fixes in their own D98 tests.
 * wording updated 2026-12-24, text audit.
 * wording updated 2026-12-25, owner "Approve all" (fixture rows 01-9, 02-12, 02-18, 11-129, 15-4, 15-5).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

type Pin = { id: string; file: string; has?: string; gone?: string };
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
const PINS: Pin[] = JSON.parse(read('test/fixtures/textReviewD98_20261216.json'));
const files = new Map<string, string>();
const text = (f: string) => {
  if (!files.has(f)) files.set(f, read(f));
  return files.get(f)!;
};

describe('D98 text review steps 3–8: every applied change is in the app', () => {
  it('the fixture holds the applied changes', () => {
    assert.ok(PINS.length > 700, `only ${PINS.length} pins`);
  });
  it('each new text is present and each replaced text is gone', () => {
    const bad: string[] = [];
    for (const p of PINS) {
      const t = text(p.file);
      if (p.has && !t.includes(p.has)) bad.push(`${p.id} ${p.file}: missing “${p.has.slice(0, 90)}”`);
      if (p.gone && t.includes(p.gone)) bad.push(`${p.id} ${p.file}: still has “${p.gone.slice(0, 90)}”`);
    }
    assert.deepEqual(bad, []);
  });
});

describe('D98 owner answers (2026-12-16)', () => {
  const MK = 'src/screens/lab/miking/lessons';
  it('12-35 + 12-52: helmet and shoulder pads read NO MOUNT WITHOUT APPROVAL; shin pads stay NEVER MOUNT HERE', async () => {
    const { keepOutsOf, keepOutWords } = await import(`../${MK}/shared/broadcast/standing.ts`);
    const all: { id: string; short: string; approval?: true }[] = keepOutsOf('athlete');
    const helmet = all.filter((k) => k.id === 'ko.helmet');
    const pads = all.filter((k) => k.id.startsWith('ko.pads'));
    const shins = all.filter((k) => k.id === 'ko.shins');
    assert.equal(shins.length, 1);
    assert.ok(helmet.length && pads.length, 'helmet and shoulder pads are keep-outs');
    for (const k of [...helmet, ...pads]) assert.equal(k.approval, true, k.short);
    for (const k of shins) assert.notEqual(k.approval, true, k.short);
    const words: string = keepOutWords(all);
    assert.match(words, /Mount a mic on these only with the athlete’s and the team’s approval: helmet, pads\./);
    assert.match(words, /Never mount on: shin pads\./);
    const sp = text(`${MK}/shared/broadcast/sportPages.tsx`);
    assert.match(sp, /k\.approval \? 'NO MOUNT WITHOUT APPROVAL' : 'NEVER MOUNT HERE'/);
  });
  it('15-7: both patchbay source notes are gone', () => {
    assert.doesNotMatch(text('src/screens/lab/patchbay/pagesB.tsx'), /SOURCES BEHIND THIS LAB/);
    assert.doesNotMatch(text('src/screens/lab/patchbay/pagesD.tsx'), /Guidance per patch-panel maker documentation/);
  });
  it('04-26: the reggae kick sits above the bass (bass 50–80 Hz, kick 80–100 Hz), and the balance section agrees', () => {
    const g = text('src/screens/lab/mixingGuides/data/guides/g28-reggae.ts');
    assert.match(g, /"boost": "\+2–3 dB at 80–100 Hz; \+1–2 dB at 2\.5–4 kHz"/);
    assert.match(g, /"boost": "\+2–4 dB at 50–80 Hz; small lift at 600–800 Hz"/);
    assert.match(g, /The bass owns 40–80 Hz .*the kick is a tight 80–100 Hz thump just above it/);
  });
  it('06-101: one drum is a “timpani” everywhere in M06 (no “timpano” in learner text)', () => {
    for (const f of ['copy.ts', 'lesson.ts']) {
      const strings = text(`${MK}/m06Timpani/${f}`).match(/'[^'\n]*'|`[^`]*`/g) ?? [];
      for (const s of strings) assert.doesNotMatch(s, /\btimpano\b/i, `${f}: ${s.slice(0, 80)}`);
    }
  });
  it('11-131: the outdoor lessons say “the place around you”', () => {
    for (const d of ['f06Ambience', 'f07Wildlife', 'f08Passby']) {
      const t = text(`${MK}/${d}/lesson.ts`);
      assert.match(t, /trust your ears and the place around you/, d);
      assert.doesNotMatch(t, /the room around you/, d);
    }
  });
  it('17-40: the stage plot “Assumes” lines give feet first, meters in parentheses', () => {
    const c = text('src/features/stageplot/spCatalog.ts');
    for (const s of [
      'about 20 in (0.5 m) above the bars',
      '6 ft 7 in × 3 ft, or 2.0 × 0.9 m',
      '16 to 20 in (0.4 to 0.5 m) above them',
      'about 6 in (15 cm) from the lip plate',
      '8 to 12 in (20 to 30 cm) from the reed openings',
      '3 to 5 ft (1 to 1.5 m) above the drums',
      '12 to 20 in (0.3 to 0.5 m) above each head',
      'about 31 in or 0.8 m up',
      'every 8 ft (2.5 m) of choir width',
    ]) assert.ok(c.includes(s), s);
  });
});

describe('D98 11-73: the AIR mic in the sensing-medium drawing stands beside the basin, outside the splash', () => {
  it('outside the splash cylinder and inside the drawing box, aimed at the water', async () => {
    const { AIR_MIC, MEDIUM_BOX } = await import('../src/screens/lab/miking/lessons/shared/foley/MediumArt.tsx').catch(() => ({ AIR_MIC: undefined, MEDIUM_BOX: undefined }));
    const src = text('src/screens/lab/miking/lessons/shared/foley/MediumArt.tsx');
    const mic = AIR_MIC ?? (() => {
      const m = /AIR_MIC = \{ u: (-?\d+), v: (-?\d+) \}/.exec(src)!;
      return { u: Number(m[1]), v: Number(m[2]) };
    })();
    const box = MEDIUM_BOX ?? (() => {
      const m = /MEDIUM_BOX = \{ u0: (-?\d+), u1: (-?\d+), v0: (-?\d+), v1: (-?\d+) \}/.exec(src)!;
      return { u0: Number(m[1]), u1: Number(m[2]), v0: Number(m[3]), v1: Number(m[4]) };
    })();
    const R = 200; // BASIN.R (propGeom: PROP_DIMS.basinR)
    const splashR = 2.5 * R;
    assert.ok(Math.abs(mic.u) > splashR, 'beside the basin, beyond the splash radius');
    const len = 104;
    const k = len / Math.hypot(mic.u, mic.v);
    const tail = { u: mic.u + mic.u * k, v: mic.v + mic.v * k };
    assert.ok(tail.u > box.u0 && mic.u > box.u0 && tail.v > box.v0, 'the whole mic is inside the drawing');
    assert.match(src, /rotate: Math\.PI - Math\.atan2\(-AIR_MIC\.u, -AIR_MIC\.v\)/);
  });
});
