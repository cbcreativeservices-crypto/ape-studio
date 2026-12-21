/**
 * Screen Guide + pages — Grounding & Electrical Fundamentals, page group B
 * (Lessons 7, 8, 10; Phase 4, 2026-11-29) — receipts.
 *
 *   1. every BUILT group-B page has a complete guide (five sections, 1–5
 *      bullets, TRY THIS 2–3) and the intro card within its word caps;
 *   2. every step fits its no-scroll budget (SCREEN_GUIDE_BUDGET);
 *   3. house copy rules: knowledge not skills, no "N of total", "suggest" not
 *      "recommend", no build notes, nothing called "safe", no standards names;
 *   4. the guide quotes the screen's REAL names (each pinned name is in the
 *      guide AND in the page's source or the lesson data);
 *   5. the values TRY THIS quotes are the model's / engine's;
 *   6. wiring: group B lists exactly the three built pages, each a rack page
 *      that marks itself done, with its guide; no placeholder;
 *   7. the drawings: each KEY is exactly the lesson's figure.key and is drawn
 *      in the stage; XLR faces from the mating face (pin 1 shield, 2 +, 3 −,
 *      female the mirror of male); A both ends, B open at one end, C no wire
 *      joining primary and secondary; PE on every Class I device in every
 *      view; phantom reaches the mic only on a real DC path; L8 keeps PE,
 *      the pair and the shield separate and PE in every scenario; L10's
 *      waveform is the buffer on its stated time base and 50 / 60 Hz sit apart;
 *   8. the walks: every anchor resolves, every done rule names a real control
 *      and a value it can reach, ids are the lesson's, the start state leaves
 *      every step to do, every "tap" text has tap targets, no "Show me" for
 *      LISTEN;
 *   9. the docks: every control in the dock, no control that removes PE,
 *      2–4 positions as options keys; LISTEN (Phase 5) is L10's only sound,
 *      a press-only key whose player goes through the gate, the fence and the
 *      ceiling (test/groundingSound_20261129 has the full rules); no audio on
 *      the L7 / L8 pages, the scenes or the engine; motion only behind the
 *      decorative gate.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped — a name in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

// The walk builder imports the walkthrough engine's files without extensions.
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
const { GROUNDING_SCREEN_GUIDES_B } = await import(`${G}groundingScreenGuidesB.ts`);
const { LESSON_07 } = await import(`${G}data/lesson07.ts`);
const { LESSON_08 } = await import(`${G}data/lesson08.ts`);
const { LESSON_10 } = await import(`${G}data/lesson10.ts`);
const SH = await import(`${G}art/shields/model.ts`);
const SHG = await import(`${G}art/shields/geometry.ts`);
const GL = await import(`${G}art/groundLoop/model.ts`);
const GLG = await import(`${G}art/groundLoop/geometry.ts`);
const HS = await import(`${G}art/humScope/model.ts`);
const HSG = await import(`${G}art/humScope/geometry.ts`);
const H = await import(`${G}engine/hum.ts`);
const W7 = await import(`${G}pages/lesson07Walk.ts`);
const W8 = await import(`${G}pages/lesson08Walk.ts`);
const W10 = await import(`${G}pages/lesson10Walk.ts`);
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const GUIDES = GROUNDING_SCREEN_GUIDES_B as Record<string, Guide>;
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

const PAGE = { 7: `${GP}pages/Lesson07Page.tsx`, 8: `${GP}pages/Lesson08Page.tsx`, 10: `${GP}pages/Lesson10Page.tsx` } as const;
const SCENE = { 7: `${GP}art/shields/scene.tsx`, 8: `${GP}art/groundLoop/scene.tsx`, 10: `${GP}art/humScope/scene.tsx` } as const;
// The QUICK CHECKS are the lab's ONE copy since owner answer F4 (2026-12-15): DecisionCards.QuickChecks. A page that
// draws it has its words (and its WalkAnchor) on screen through that copy, so the copy is read with the page.
const QUICK_CHECKS_SRC = (() => {
  const d = code(`${GP}pages/DecisionCards.tsx`);
  return d.slice(d.indexOf('export function QuickChecks('), d.indexOf('export type CardAnchors'));
})();
const SRC_OF: Record<string, string> = {
  l07_shields_phantom: [PAGE[7], SCENE[7], `${GP}art/shields/model.ts`, `${GP}pages/lesson07Walk.ts`, `${GP}data/lesson07.ts`, `${GP}pages/groupBParts.tsx`].map(code).join('\n'),
  l08_ground_loops: [PAGE[8], SCENE[8], `${GP}art/groundLoop/model.ts`, `${GP}engine/hum.ts`, `${GP}data/lesson08.ts`, `${GP}pages/groupBParts.tsx`].map(code).join('\n'),
  l10_hum_buzz: [PAGE[10], SCENE[10], `${GP}art/humScope/model.ts`, `${GP}engine/hum.ts`, `${GP}data/lesson10.ts`, `${GP}pages/groupBParts.tsx`].map(code).join('\n'),
};

describe('1. every built group-B page has a complete guide', () => {
  it('Lessons 7, 8 and 10 — and none for a page that does not exist', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['l07_shields_phantom', 'l08_ground_loops', 'l10_hum_buzz']);
  });
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: five sections, 1–5 bullets each; TRY THIS 2–3; the intro within its word caps`, () => {
      assert.deepEqual(Object.keys(gd).filter((k) => k !== 'intro').sort(), [...SECTION_KEYS].sort());
      for (const k of SECTION_KEYS) {
        assert.ok(Array.isArray(gd[k]) && gd[k].length >= 1 && gd[k].length <= 5, `${id}.${k}: 1–5 bullets`);
        for (const line of gd[k]) assert.ok(line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3, 'TRY THIS is 2–3 experiments');
      assert.ok(gd.intro, 'no intro card');
      assert.ok(gd.intro.learning.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.learning, 'intro.learning over 30 words');
      assert.ok(gd.intro.start.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.start, 'intro.start over 40 words');
    });
  }
});

describe('2. every step fits its no-scroll budget', () => {
  it('low ≤ 410, high ≤ 700, one TRY THIS item ≤ 200', () => {
    const over: string[] = [];
    for (const [id, gd] of Object.entries(GUIDES)) {
      for (const s of SCREEN_GUIDE_SECTIONS as readonly { key: string; place: string }[]) {
        if (s.place === 'strip') {
          for (const item of gd.tryThis) if (item.length > SCREEN_GUIDE_BUDGET.tryItem) over.push(`${id}.tryThis (${item.length})`);
          continue;
        }
        const n = gd[s.key].join(' ').length;
        const cap = s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low;
        if (n > cap) over.push(`${id}.${s.key}: ${n} > ${cap}`);
      }
    }
    assert.deepEqual(over, []);
  });
});

describe('3. house copy rules', () => {
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: knowledge not skills, no totals, no "recommend", no build notes, no "safe", no standards`, () => {
      const t = allText(gd);
      assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y)?\b|\byou will learn to\b|\byou can now\b/i, 'claims a skill');
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, 'an "N of total"');
      assert.doesNotMatch(t, /\brecommend/i, '"recommend" (house word is "suggest")');
      assert.doesNotMatch(t, /\b(TODO|FIXME|placeholder|walkthrough|phase \d|owner 20\d\d|next build)\b/i, 'a build note in learner text');
      assert.doesNotMatch(t, /\bsafe(ly|ty)?\b/i, 'nothing is called "safe" (D7)');
      assert.doesNotMatch(t, /\b(AES\d+|NEC|OSHA|IEC 6\d+)\b/, 'a standard or authority name (D6)');
      assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|mains)\b/i, 'British spelling or idiom');
    });
  }
  it('the drawings’ own words never call anything "safe" and never show PE lifted', () => {
    for (const f of [SCENE[7], SCENE[8], SCENE[10], PAGE[7], PAGE[8], PAGE[10]]) {
      const c = code(f);
      assert.doesNotMatch(c, /['"`][^'"`]*\bsafe\b[^'"`]*['"`]/i, f);
      assert.doesNotMatch(c, /['"`][^'"`]*\b(lift(ed)? (pe|earth|ground)|ground lift|no pe|pe off|pe lifted)\b[^'"`]*['"`]/i, f);
    }
  });
});

describe('4. the guide quotes the screen’s real names', () => {
  const NAMES: Record<string, string[]> = {
    l07_shields_phantom: [
      'SETUP', 'PHANTOM', 'SHIELD', 'PIN 1', 'PE', 'KEY', 'MATING FACE', 'PRIMARY', 'SECONDARY', 'BOTH ENDS', 'ONE END', 'OPEN', 'NO POWER',
      '+48 V', 'WHAT THE DISPLAY SHOWS', 'QUICK CHECKS', 'Phantom · Pin 1 open', 'Phantom · Through a transformer', 'Phantom · Mic powered',
    ],
    l08_ground_loops: [
      'SCENARIO', 'SHOW PATHS', 'MODELED NOISE', 'NOISE · MODEL', 'LOOP PATHS', 'PE', 'INTACT', 'NONE', 'NEGLIGIBLE', 'AUDIBLE HUM', 'AUDIBLE',
      'SOME HUM REMAINS', 'RADIO BUZZ', 'LOOP BROKEN HERE', 'SIGNAL PAIR', 'SHIELD', 'BUILDING PE', 'KEY', 'QUICK CHECKS',
      'Healthy balanced system', 'Susceptible system', 'Purpose-built line-level isolator', 'Second signal path', 'Radio interference',
    ],
    l10_hum_buzz: [
      'SOUND', 'REGION', 'A / B', 'LISTEN', 'WAVEFORM', 'LINEAR', 'LOG', 'SHOWING', 'MAIN PEAK', 'KEY', 'PEAK LIST', 'QUICK CHECKS',
      '60 Hz (US)', '50 Hz', 'A · clean', 'Power-line hum', 'Ripple', 'Clean program', 'Transformer hum in the room',
    ],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      for (const n of names) {
        const src = SRC_OF[id] + (SRC_OF[id].includes('<QuickChecks') ? QUICK_CHECKS_SRC : '');
        assert.ok(src.includes(n), `"${n}" is no longer in the page source or the lesson data — update the guide`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the dock labels are the lesson’s own control labels (L8, L10) and the walk’s labels (L7)', () => {
    assert.deepEqual(LESSON_08.interaction.controls.map((c: { label: string }) => c.label), ['SCENARIO', 'SHOW PATHS']);
    assert.deepEqual(LESSON_10.interaction.controls.map((c: { label: string }) => c.label), ['SOUND', 'REGION', 'A / B', 'LISTEN']);
    const p8 = code(PAGE[8]);
    for (const id of ['scenario', 'paths']) assert.match(p8, new RegExp(`label: CTL\\.${id}\\.label`));
    const p10 = code(PAGE[10]);
    for (const id of ['sound', 'region', 'ab', 'listen']) assert.match(p10, new RegExp(`label: CTL\\.${id}\\.label`));
    assert.deepEqual(W7.GE07_LABELS, { config: 'SETUP', phantom: 'PHANTOM' });
    const p7 = code(PAGE[7]);
    assert.match(p7, /label: GE07_LABELS\.config/);
    assert.match(p7, /label: GE07_LABELS\.phantom/);
  });
});

describe('5. the values TRY THIS quotes are the model’s and the engine’s', () => {
  it('L7: B reads ONE END, A BOTH ENDS; pin 1 open → OPEN and NO POWER; through a transformer → +48 V mixer side only, NO POWER', () => {
    const p = code(PAGE[7]);
    assert.match(p, /view === 'b_one_end' \? 'ONE END'/);
    assert.match(p, /'BOTH ENDS'/);
    assert.match(p, /view === 'p_open_pin1' \? 'OPEN'/);
    assert.equal(SH.phantomPowered('p_normal'), true);
    assert.equal(SH.phantomPowered('p_open_pin1'), false);
    assert.equal(SH.phantomPowered('p_transformer'), false);
    assert.equal(SH.phantomOnPair('p_transformer'), 'mixer_side');
    assert.equal(SH.phantomOnPair('p_normal'), 'whole');
    for (const v of SH.CONFIG_VIEWS) assert.equal(SH.phantomPowered(v), false, `${v}: no phantom in a shield setup`);
  });
  it('L8: healthy → 1 loop, NEGLIGIBLE; susceptible → AUDIBLE; isolator → NONE, PE intact; second path → USB loop, SOME HUM REMAINS', () => {
    assert.equal(GL.groundLoopModel('s1_healthy').loops.length, 1);
    assert.equal(GL.noiseShort('s1_healthy'), 'NEGLIGIBLE');
    assert.equal(GL.noiseShort('s2_susceptible'), 'AUDIBLE');
    assert.equal(GL.groundLoopModel('s2_susceptible').word, 'AUDIBLE HUM');
    assert.equal(GL.groundLoopModel('s3_isolator').loops.length, 0);
    assert.match(code(PAGE[8]), /m\.loops\.length === 0 \? 'NONE'/);
    assert.deepEqual(GL.groundLoopModel('s4_second_path').loops, ['usb']);
    assert.equal(GL.groundLoopModel('s4_second_path').word, 'SOME HUM REMAINS');
    assert.equal(GL.groundLoopModel('s5_rf').word, 'RADIO BUZZ');
    for (const s of GL.L08_SCENARIOS) assert.deepEqual(GL.groundLoopModel(s).pe, { mixer: true, speaker: true });
  });
  it('L10: power-line hum → MAIN PEAK 60 Hz (50 Hz in the 50 Hz region); ripple → 120 Hz (100 Hz); A → the peak list says no noise is added', () => {
    assert.equal(H.fmtHz(H.humRecipe('mains_hum', 60).main.hz), '60 Hz');
    assert.equal(H.fmtHz(H.humRecipe('mains_hum', 50).main.hz), '50 Hz');
    assert.equal(H.fmtHz(H.humRecipe('ripple', 50).main.hz), '100 Hz');
    assert.equal(H.fmtHz(H.humRecipe('ripple', 60).main.hz), '120 Hz');
    // and the FFT agrees with the recipe
    assert.equal(H.peakBin(H.humAnalysis('mains_hum', 50, 'b').db, 30, 300).hz, 50);
    assert.equal(H.peakBin(H.humAnalysis('ripple', 50, 'b').db, 30, 300).hz, 100);
    assert.match(HS.peakList('mains_hum', 60, 'a')[0], /no noise added/);
    assert.deepEqual(HSG.MARKERS[50], [50, 100]);
    assert.deepEqual(HSG.MARKERS[60], [60, 120]);
    assert.ok(Math.abs(H.WHINE_HZ - 4700) < 1);
    assert.equal(H.fmtHz(H.RF_BURST_HZ), '≈ 217 Hz');
  });
});

describe('6. wiring', () => {
  const B = code(`${GP}pages/groupB.ts`);
  it('group B lists exactly Lessons 7, 8 and 10, each a rack page that marks itself done, with its guide', () => {
    assert.deepEqual([...B.matchAll(/num: (\d+)/g)].map((m) => Number(m[1])), [7, 8, 10]);
    assert.equal((B.match(/manualDone: true/g) ?? []).length, 3);
    assert.equal((B.match(/rack: true/g) ?? []).length, 3);
    for (const g of ['l07_shields_phantom', 'l08_ground_loops', 'l10_hum_buzz']) assert.match(B, new RegExp(`guide: GROUNDING_SCREEN_GUIDES_B\\.${g}`));
    assert.doesNotMatch(B, /coming soon|placeholder|Lesson 9|Lesson 11/i);
  });
  it('the lab screen merges group B; each page marks itself done only when every check is right, and calls no credit yet', () => {
    assert.match(code(`${GP}GroundingElectricalLabScreen.tsx`), /\.\.\.GROUP_B_PAGES/);
    const parts = code(`${GP}pages/groupBParts.tsx`);
    assert.match(parts, /lesson\.checks\.every\(\(q\) => \(answers\[q\.id\] \?\? \[\]\)\.includes\(q\.correctId\)\)/);
    // owner answers D1 + D5 (2026-12-15): done also needs the state the guide asks for last, reached once
    assert.match(parts, /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\)/);
    for (const n of [7, 8, 10] as const) assert.doesNotMatch(code(PAGE[n]), /markLabUnit|labCompletion/);
  });
  it('MORE DETAIL starts closed; glossary chips only from the lesson’s list', () => {
    const parts = code(`${GP}pages/groupBParts.tsx`);
    assert.match(parts, /const \[open, setOpen\] = useState\(false\)/);
    assert.match(parts, /<GlossaryChips names=\{lesson\.glossary\} \/>/);
    for (const n of [7, 8, 10] as const) assert.doesNotMatch(code(PAGE[n]), /useGlossaryOpener|GlossaryChips names=\{\[/);
  });
});

describe('7. the drawings the guides describe', () => {
  it('each KEY is exactly the lesson’s figure.key and is drawn in its stage', () => {
    assert.equal(SH.KEY_SYMBOLS.length, LESSON_07.figure.key.length);
    assert.equal(GL.KEY_SYMBOLS.length, LESSON_08.figure.key.length);
    assert.equal(HS.KEY_SYMBOLS.length, LESSON_10.figure.key.length);
    for (const n of [7, 8, 10] as const) {
      assert.match(code(PAGE[n]), /keyItems: L\.figure\.key/);
      assert.match(code(SCENE[n]), new RegExp(`<WalkAnchor id="ge\\.${String(n).padStart(2, '0')}\\.key"`));
      assert.match(code(SCENE[n]), /<KeyStrip /);
    }
    // the key's order matches the lesson's words
    assert.match(LESSON_07.figure.key[0], /^Pin 1/);
    assert.match(LESSON_07.figure.key[5], /shell/i);
    assert.equal(SH.KEY_SYMBOLS[5], 'shell');
    assert.match(LESSON_08.figure.key[9], /meter/i);
    assert.equal(GL.KEY_SYMBOLS[9], 'meter');
    assert.match(LESSON_08.figure.key[10], /^Audio circuit/);
    assert.equal(GL.KEY_SYMBOLS[10], 'audio');
    assert.match(LESSON_10.figure.key[7], /^Marker: one steady high frequency$/);
    assert.equal(HS.KEY_SYMBOLS[7], 'tone');
    assert.match(LESSON_10.figure.key[8], /A — clean/);
    assert.equal(HS.KEY_SYMBOLS[8], 'ab');
  });

  it('L7 XLR: pin 1 shield, pin 2 positive, pin 3 negative; both faces from the mating face, the female the mirror of the male', () => {
    assert.equal(SH.XLR_PIN_ROLE[1], 'shield');
    assert.match(SH.XLR_PIN_ROLE[2], /positive/);
    assert.match(SH.XLR_PIN_ROLE[3], /negative/);
    for (const n of [1, 2, 3]) {
      assert.ok(Math.abs(SH.FEMALE_FACE[n].x + SH.MALE_FACE[n].x) < 1e-12, `pin ${n} mirrored`);
      assert.equal(SH.FEMALE_FACE[n].y, SH.MALE_FACE[n].y);
    }
    assert.ok(SH.MALE_FACE[1].x < 0 && SH.MALE_FACE[2].x > 0 && SH.MALE_FACE[3].y > 0, 'male: 1 left, 2 right, 3 bottom');
    // the left device sends (male), the right receives (female), in every view
    for (const v of SH.ALL_VIEWS) {
      assert.equal(SH.devices(v).L.face, 'male');
      assert.equal(SH.devices(v).R.face, 'female');
    }
  });

  it('L7: the shell is never joined to pin 1; A shield both ends, B open at one end, C no wire joins primary and secondary', () => {
    for (const v of SH.ALL_VIEWS) {
      for (const c of SH.conductors(v)) assert.ok(!/shell/.test(`${c.from}${c.to}`), `${v}: ${c.id} touches the shell`);
    }
    const shieldOf = (v: string) => SH.conductors(v).filter((c: { kind: string }) => c.kind === 'shield');
    assert.deepEqual(shieldOf('a_standard').map((c: { from: string; to: string }) => [c.from, c.to]), [['L.p1', 'R.p1']]);
    assert.deepEqual(shieldOf('b_one_end').map((c: { from: string; to: string }) => [c.from, c.to]), [['L.p1', 'open']]);
    for (const v of ['c_transformer', 'p_transformer']) {
      for (const c of SH.conductors(v)) {
        const pri = /^T\.pri/.test(c.from) || /^T\.pri/.test(c.to);
        const sec = /^T\.sec/.test(c.from) || /^T\.sec/.test(c.to);
        assert.ok(!(pri && sec), `${v}: ${c.id} joins the two sides`);
      }
      assert.deepEqual(shieldOf(v).map((c: { from: string; to: string }) => [c.from, c.to]), [['L.p1', 'T.pri.shield'], ['T.sec.shield', 'R.p1']]);
    }
    // pin 1 goes to each chassis at the connector, in every view
    for (const v of SH.ALL_VIEWS) for (const s of ['L', 'R']) assert.ok(SH.conductors(v).some((c: { from: string; to: string }) => c.from === `${s}.p1` && c.to === `${s}.chassis`), `${v} ${s}`);
  });

  it('L7: PE on every Class I device in every view; nothing lifts it; the drawing places every conductor end', () => {
    for (const v of SH.ALL_VIEWS) {
      const d = SH.devices(v);
      for (const s of ['L', 'R']) if (d[s].classI) assert.equal(d[s].pe, true, `${v} ${s}`);
      // the cable's conductors (inside a device, a pin's lead to its circuit is drawn by the device)
      for (const c of SH.conductors(v).filter((k: { id: string; kind: string }) => k.kind === 'shield' || (k.kind === 'pair' && k.id.startsWith('cab')))) {
        assert.ok(SHG.TERMINALS[c.from], `${v}: ${c.from} placed`);
        assert.ok(c.to === 'open' || SHG.TERMINALS[c.to], `${v}: ${c.to} placed`);
      }
    }
    assert.equal(SH.FEED_RESISTORS_MATCHED, true);
    assert.equal(SH.PHANTOM_NOMINAL_V, 48);
    // the pin rows: pair on top, shield below; the open end before the input wall
    assert.ok(SHG.ROW[2] < SHG.ROW[3] && SHG.ROW[3] < SHG.ROW[1]);
    assert.ok(SHG.OPEN_END.x + SHG.OPEN_END.r < SHG.WALL.R);
  });

  it('L8: PE, the pair and the shield are separate conductors; PE in every scenario; the loops ride the drawn conductors', () => {
    for (const s of GL.L08_SCENARIOS) {
      const c = GL.conductorsShown(s);
      for (const k of ['pe.mixer', 'pe.speaker', 'pair', 'shield']) assert.ok(c.includes(k), `${s}: ${k}`);
    }
    for (const [id, pts] of Object.entries(GLG.LOOP_POINTS) as [string, { x: number; y: number }[]][]) {
      assert.deepEqual(pts[0], pts.at(-1), `${id} is closed`);
      for (let i = 1; i < pts.length; i++) assert.ok(pts[i].x === pts[i - 1].x || pts[i].y === pts[i - 1].y, `${id}: segment ${i} is straight along a conductor`);
    }
    // the pe_shield loop passes both PE bonds and the cable shield row
    const pe = GLG.LOOP_POINTS.pe_shield;
    assert.ok(pe.some((p: { x: number; y: number }) => p.y === GLG.ROW.shield));
    assert.ok(pe.some((p: { x: number; y: number }) => p.x === GLG.PE_BOND.speaker.x && p.y === GLG.PE_BOND.speaker.y));
    // the broken loop stops at the isolator's two sides
    assert.deepEqual(GLG.BROKEN_LOOP[0], { x: GLG.ISO.x + GLG.ISO.w, y: GLG.ROW.shield });
    assert.deepEqual(GLG.BROKEN_LOOP.at(-1), { x: GLG.ISO.x, y: GLG.ROW.shield });
  });

  it('L10: the waveform is the buffer on its stated time base; the low panel is 1 Hz per bin and 50 / 60 Hz sit apart', () => {
    const panel = { x: 0, y: 0, w: 300, h: 60 };
    // 100 ms across: sample 2400 (50 ms) sits mid-panel
    assert.equal(HSG.sampleX(panel, 2400), 150);
    const a = H.humAnalysis('mains_hum', 60, 'b');
    const d = HSG.wavePathD(panel, a.wave);
    const pts = [...d.matchAll(/[ML]([\d.]+) ([\d.-]+)/g)].map((m) => Number(m[2]));
    assert.equal(pts.length, 600, 'two points per column, every sample covered');
    const lo = Math.min(...pts);
    const hi = Math.max(...pts);
    assert.ok(hi - lo > 20, 'a real signal, not a flat line');
    const lp = HSG.lowSpecPathD(panel, a.db);
    assert.equal((lp.match(/[ML]/g) ?? []).length, 301, 'every 1 Hz bin from 0 to 300 Hz');
    assert.ok(HSG.lowX(panel, 60) - HSG.lowX(panel, 50) >= 9, '50 and 60 Hz at least 9 points apart on a 300-point panel');
    assert.ok(HSG.logX(panel, 1000) > HSG.logX(panel, 100));
    assert.equal(HSG.dbY(panel, 0), 0);
    assert.equal(HSG.dbY(panel, HSG.DB_BOTTOM), 60);
    // the stage draws both panels' anchors and the region's pair from the data
    const sc = code(SCENE[10]);
    assert.match(sc, /<WalkAnchor id="ge\.10\.waveform"/);
    assert.match(sc, /<WalkAnchor id="ge\.10\.spectrum"/);
    assert.match(code(PAGE[10]), /<WalkAnchor id="ge\.10\.symptom">/);
  });
});

describe('8. the walks', () => {
  const CASES = [
    { n: '07', lesson: LESSON_07, walk: W7.lesson07Walk(LESSON_07), anchor: W7.ge07Anchor, rack: W7.GE07_RACK_ANCHORS, page: W7.GE07_PAGE_ANCHORS, src: code(PAGE[7]) + code(SCENE[7]) },
    { n: '08', lesson: LESSON_08, walk: W8.lesson08Walk(LESSON_08), anchor: W8.ge08Anchor, rack: W8.GE08_RACK_ANCHORS, page: W8.GE08_PAGE_ANCHORS, src: code(PAGE[8]) + code(SCENE[8]) + code(`${GP}pages/groupBParts.tsx`) },
    { n: '10', lesson: LESSON_10, walk: W10.lesson10Walk(LESSON_10), anchor: W10.ge10Anchor, rack: W10.GE10_RACK_ANCHORS, page: W10.GE10_PAGE_ANCHORS, src: code(PAGE[10]) + code(SCENE[10]) },
  ];
  const parts = code(`${GP}pages/groupBParts.tsx`);
  for (const c of CASES) {
    it(`L${c.n}: every lesson anchor resolves to a dock key or a WalkAnchor on the page`, () => {
      const all = [...c.lesson.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()), ...c.lesson.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat())];
      for (const a of all) {
        const r = c.anchor(a);
        if (r !== a) {
          assert.ok(Object.values(c.rack).includes(r), `${a} → ${r}`);
          continue;
        }
        assert.ok((c.page as readonly string[]).includes(a), `${a} is not a page anchor`);
        // The checks anchor goes to the one QUICK CHECKS, which wraps itself in it (F4, 2026-12-15).
        const checks = a.endsWith('.checks') && parts.includes('anchor={checksAnchor}') && parts.includes('<QuickChecks') && QUICK_CHECKS_SRC.includes('<WalkAnchor id={anchor} style={styles.checks}>') && c.src.includes(`checksAnchor="${a}"`);
        assert.ok(c.src.includes(`id="${a}"`) || checks, `${a} is not wrapped in a WalkAnchor on the page`);
      }
      // every rack key the walk names is a dock key on the page
      for (const k of Object.keys(c.rack)) assert.match(c.src, new RegExp(`id: '${k}'`), `${k} is a dock key`);
      // every introduced id gets a Tour card or a step (H7)
      const named = new Set([...c.walk.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()), ...c.walk.steps.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat())]);
      for (const i of c.walk.introduces) assert.ok(named.has(i), `${i} has no callout`);
    });
    it(`L${c.n}: step ids are the lesson's; every "tap" text names its tap targets`, () => {
      assert.deepEqual(c.walk.steps.map((s: { id: string }) => s.id), c.lesson.walkthrough.map((s: { id: string }) => `ge.${c.n}.${s.id}`));
      const texts = [...c.walk.tour.map((t: { id: string; line: string; tapTargets?: string[] }) => ({ id: t.id, text: t.line, taps: t.tapTargets ?? [] })), ...c.walk.steps.map((s: { id: string; do: string; tapTargets?: string[] }) => ({ id: s.id, text: s.do, taps: s.tapTargets ?? [] }))];
      for (const t of texts) if (TT.TAP_WORDS.test(t.text)) assert.ok(t.taps.length > 0, `${t.id}: "${t.text}" has no tapTargets`);
    });
  }

  it('L7: every done rule reads the page value `config` and names a real view; the start view leaves every step to do', () => {
    const w = W7.lesson07Walk(LESSON_07);
    const ruled = w.steps.filter((s: { done?: unknown }) => s.done);
    assert.equal(ruled.length, LESSON_07.walkthrough.filter((s: { target?: unknown }) => s.target).length);
    // Each step asks for a view that is NOT on the glass when the step appears: the start view for step 1, the
    // view the step before it asked for on every later step. (Audit pass 2, G2-035, added "Phantom · Mic powered"
    // as step 4: it is the start view, reached again only after A, B and C, so the old "no step asks for the start
    // view" form of this check is now said per step.)
    let onGlass: string = SH.START_VIEW;
    for (const s of ruled) {
      const r = s.done as { state: string; eq: string };
      assert.equal(r.state, 'config');
      assert.ok(SH.ALL_VIEWS.includes(r.eq), `${s.id}: ${r.eq}`);
      assert.notEqual(r.eq, onGlass, `${s.id} is already done when it appears`);
      onGlass = r.eq;
    }
    assert.notEqual((ruled[0].done as { eq: string }).eq, SH.START_VIEW, 'step 1 is already done at the start');
    assert.match(code(PAGE[7]), /useWalkState\(\{ config: view, picks \}\)/);
    assert.deepEqual(LESSON_07.interaction.states.map((s: { id: string }) => s.id), [...SH.ALL_VIEWS]);
  });
  it('L8: done rules read `scenario` and name real scenarios; the start is not the first step’s target; the paths show at the start', () => {
    const w = W8.lesson08Walk(LESSON_08);
    const ruled = w.steps.filter((s: { done?: unknown }) => s.done);
    for (const s of ruled) {
      const r = s.done as { state: string; eq: string };
      assert.equal(r.state, 'scenario');
      assert.ok(GL.L08_SCENARIOS.includes(r.eq));
    }
    assert.notEqual((ruled[0].done as { eq: string }).eq, GL.START.scenario);
    assert.equal(GL.START.paths, true, 'step 1 says the loop arrows are drawn');
    assert.match(code(PAGE[8]), /useWalkState\(\{ scenario, paths: paths \? 'on' : 'off', picks \}\)/);
  });
  it('L10: done rules name SOUND / REGION values the keys reach (region a number); LISTEN steps wait on NEXT; no LISTEN setter; LISTEN reports on / off and is never blocked', () => {
    const w = W10.lesson10Walk(LESSON_10);
    for (const s of w.steps) {
      const r = s.done as { param?: string; eq?: unknown } | undefined;
      if (!r) continue;
      if (r.param === 'sound') {
        assert.ok(HS.SOUND_IDS.includes(r.eq as string));
        assert.notEqual(r.eq, HS.START.sound);
      } else if (r.param === 'region') {
        assert.equal(r.eq, 50);
        assert.notEqual(HS.START.region, 50);
      } else assert.fail(`${s.id}: ${JSON.stringify(r)}`);
    }
    // a NEEDS SOUND step waits on NEXT (flow.ts); the LISTEN target itself is never a rule
    for (const s of w.steps.filter((x: { needsSound?: boolean }) => x.needsSound)) assert.notEqual((s.done as { param?: string } | undefined)?.param, 'listen', s.id);
    assert.equal(w.steps.find((s: { id: string }) => s.id === 'ge.10.listen_b').done, undefined);
    const p = code(PAGE[10]);
    assert.match(p, /useWalkState\(\{ sound, region, ab, listen: listenOn \? 'on' : 'off', picks \}\)/);
    const setters = p.slice(p.indexOf('const walkSetters'), p.indexOf('const walk: WalkBinding'));
    assert.doesNotMatch(setters, /\blisten:/);
    assert.doesNotMatch(p, /blocked:|LISTEN_LOCKED/);
  });
  it('no lesson asks to hide a "Show me" here, and none of these walks has a hazard pick', () => {
    for (const l of [LESSON_07, LESSON_08, LESSON_10]) for (const s of l.walkthrough) assert.notEqual(s.showMe, false, `${l.id}.${s.id} says showMe: false — drop its setter`);
  });
});

describe('9. the docks, sound and motion', () => {
  const dockIds = (p: string) => [...p.slice(p.indexOf('const params: DockParam[]'), p.indexOf('const walkState')).matchAll(/id: '([a-z]+)'/g)].map((m) => m[1]);
  it('every control is in the dock; L8 has no control that removes protective earth', () => {
    assert.deepEqual(dockIds(code(PAGE[7])), ['config', 'phantom']);
    assert.deepEqual(dockIds(code(PAGE[8])).filter((x) => ['scenario', 'paths'].includes(x)), ['scenario', 'paths']);
    assert.deepEqual(dockIds(code(PAGE[10])).filter((x) => ['sound', 'region', 'ab', 'listen'].includes(x)), ['sound', 'region', 'ab', 'listen']);
    const p8 = code(PAGE[8]);
    assert.doesNotMatch(p8, /id: '(pe|earth|lift|ground)/i);
  });
  it('2–4 positions are options tap keys (SETUP 3, PHANTOM 3, REGION 2, A / B 2)', () => {
    assert.equal(SH.CONFIG_VIEWS.length, 3);
    assert.equal(SH.PHANTOM_VIEWS.length, 3);
    const p7 = code(PAGE[7]);
    assert.equal((p7.match(/kind: 'options'/g) ?? []).length, 2);
    const p10 = code(PAGE[10]);
    assert.match(p10, /id: 'region',[\s\S]*?options: \[\s*\{ id: '60'[\s\S]*?\{ id: '50'/);
    assert.match(p10, /id: 'ab',[\s\S]*?options: \[\s*\{ id: 'a'[\s\S]*?\{ id: 'b'/);
  });
  it('LISTEN is a live press-only key (no lock); the L10 player is the one sound source; nothing else on these pages plays audio', () => {
    const p10 = code(PAGE[10]);
    assert.doesNotMatch(p10, /LISTEN_LOCKED|locked:/);
    assert.match(p10, /\{ kind: 'toggle', id: 'listen', label: CTL\.listen\.label, value: listenOn, onToggle: \(\) => \(listenOn \? hum\.stop\(\) : startListen\(\)\) \}/);
    assert.match(p10, /import \{ useHumPlayer \} from '\.\.\/audio\/humPlayer'/);
    // the page itself owns no player: every sound goes through audio/humPlayer.ts
    assert.doesNotMatch(p10, /expo-av|expo-audio|AudioContext|playAsync|createAsync|ape-dsp|createAudioPlayer/);
    for (const f of [PAGE[7], PAGE[8], SCENE[7], SCENE[8], SCENE[10], `${GP}engine/hum.ts`]) {
      const c = code(f);
      assert.doesNotMatch(c, /expo-av|expo-audio|startFenced|armFence|AudioContext|playAsync|createAsync|ape-dsp/, f);
    }
  });
  it('motion only behind the decorative gate, read outside the canvas; the L7 and L10 drawings do not move', () => {
    const s8 = code(SCENE[8]);
    assert.match(s8, /const decorative = useDecorativeMotion\(\);/);
    assert.match(s8, /run=\{decorative && focused\}/);
    assert.ok(s8.indexOf('useDecorativeMotion()') < s8.indexOf('<Canvas'), 'the gate is read before the canvas');
    for (const f of [SCENE[7], SCENE[10]]) assert.doesNotMatch(code(f), /withRepeat|withTiming|setInterval|useFrameCallback/, f);
    for (const f of [SCENE[7], SCENE[8], SCENE[10], PAGE[7], PAGE[8], PAGE[10]]) assert.doesNotMatch(code(f), /InteractionManager|Alert\.alert/, f);
  });
  it('every canvas that teaches sits in an accessible view with a label', () => {
    for (const f of [SCENE[7], SCENE[8], SCENE[10]]) {
      const c = code(f);
      assert.match(c, /accessible accessibilityRole="image" accessibilityLabel=\{/, f);
    }
  });
  it('the bezel is read-only and its first-visit captions fit (≤ 14 characters)', () => {
    for (const f of [PAGE[7], PAGE[8], PAGE[10]]) {
      const c = code(f);
      const bez = c.slice(c.indexOf('const bezel: BezelItem[]'), c.indexOf('const params: DockParam[]'));
      assert.doesNotMatch(bez, /onPress/, f);
      for (const m of bez.matchAll(/caption: '([^']*)'/g)) assert.ok(m[1].length <= 14, `${f}: "${m[1]}"`);
    }
  });
});
