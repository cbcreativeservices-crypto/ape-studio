/**
 * Pro Audio Safety Lab, page group C (Lesson 2 — the Daily Sound Exposure
 * Planner; Lesson 7 — the static stability model; owner build go
 * 2026-12-01) — receipts, the Grounding group-A pattern:
 *
 *   1. each page has a complete screen guide and an intro within its caps;
 *   2. every step fits its no-scroll budget;
 *   3. house copy rules, in the guides AND the pages' and drawings' own words;
 *   4. the guides quote the screens' REAL names;
 *   5. the numbers the guides quote are the engines', on reachable values;
 *   6. wiring: group C registers exactly pages 2 and 7, rack pages that mark
 *      themselves done only when every check is right;
 *   7. the drawings: each KEY is exactly figure.key; the layouts stay inside
 *      the glass at ≥ 9 pt; the model banner is said once; the drawn center
 *      of mass is the engine's x; tipping is a still picture;
 *   8. the walks: anchors resolve, done rules are reachable, the start leaves
 *      every step to do, tap words carry targets, RESPONSE is never "shown";
 *   9. no motion, text ≥ 9 pt.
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

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const S = '../src/screens/lab/safety/';
const { SAFETY_SCREEN_GUIDES_C } = await import(`${S}safetyScreenGuidesC.ts`);
const { SAFETY_LESSON_02 } = await import(`${S}data/lesson02.ts`);
const { SAFETY_LESSON_07 } = await import(`${S}data/lesson07.ts`);
const EXP = await import(`${S}engine/exposure.ts`);
const STB = await import(`${S}engine/stability.ts`);
const M2 = await import(`${S}art/c_exposure/model.ts`);
const GEO2 = await import(`${S}art/c_exposure/geometry.ts`);
const M7 = await import(`${S}art/c_stability/model.ts`);
const GEO7 = await import(`${S}art/c_stability/geometry.ts`);
const KEYG = await import('../src/screens/lab/grounding/art/keyStripA/geometry.ts');
const W = await import(`${S}pages/groupCWalk.ts`);
const { SAFETY_WALKS } = await import(`${S}pages/safetyGuides.ts`);
const { TAP_WORDS } = await import('../src/features/lab/walkthrough/tapTargets.ts');
const { ruleShowable } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const GUIDES = SAFETY_SCREEN_GUIDES_C as Record<string, Guide>;
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

const P = 'src/screens/lab/safety/';
const FILES = {
  s02: [`${P}pages/SafetyLesson02Page.tsx`, `${P}art/c_exposure/scene.tsx`, `${P}art/c_exposure/model.ts`, `${P}art/c_exposure/geometry.ts`, `${P}data/lesson02.ts`, `${P}engine/exposure.ts`],
  s07: [`${P}pages/SafetyLesson07Page.tsx`, `${P}art/c_stability/scene.tsx`, `${P}art/c_stability/model.ts`, `${P}art/c_stability/geometry.ts`, `${P}data/lesson07.ts`, `${P}engine/stability.ts`],
} as const;
const SRC: Record<string, string> = { s02_hearing: FILES.s02.map(code).join('\n'), s07_stability: FILES.s07.map(code).join('\n') };
const MY_TSX = [
  `${P}pages/SafetyLesson02Page.tsx`,
  `${P}pages/SafetyLesson07Page.tsx`,
  `${P}pages/groupCParts.tsx`,
  `${P}art/c_exposure/scene.tsx`,
  `${P}art/c_stability/scene.tsx`,
];
const MY_TS = [`${P}art/c_exposure/model.ts`, `${P}art/c_exposure/geometry.ts`, `${P}art/c_stability/model.ts`, `${P}art/c_stability/geometry.ts`, `${P}engine/exposure.ts`, `${P}engine/stability.ts`, `${P}pages/groupCWalk.ts`];
const LESSONS: Record<string, typeof SAFETY_LESSON_02> = { s02_hearing: SAFETY_LESSON_02, s07_stability: SAFETY_LESSON_07 };

describe('1. each group-C page has a complete guide', () => {
  it('exactly Lessons 2 and 7', () => assert.deepEqual(Object.keys(GUIDES).sort(), ['s02_hearing', 's07_stability']));
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: five sections, 1–5 bullets; TRY THIS 2–3; the intro within its word caps`, () => {
      assert.deepEqual(Object.keys(gd).filter((k) => k !== 'intro').sort(), [...SECTION_KEYS].sort());
      for (const k of SECTION_KEYS) {
        assert.ok(Array.isArray(gd[k]) && gd[k].length >= 1 && gd[k].length <= 5, `${id}.${k}: 1–5 bullets`);
        for (const line of gd[k]) assert.ok(line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3);
      assert.ok(gd.intro);
      assert.ok(gd.intro.learning.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.learning, 'intro.learning words');
      assert.ok(gd.intro.start.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.start, 'intro.start words');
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

const literals = (src: string): string[] => [...src.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`|>([^<>{}\n]*[A-Za-z][^<>{}\n]*)</g)].map((m) => m[1] ?? m[2] ?? m[3] ?? '');

describe('3. house copy rules', () => {
  const rules = (t: string, where: string) => {
    assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y)?\b|\byou will learn to\b|\byou can now\b/i, `${where}: claims a skill`);
    assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, `${where}: an "N of total"`);
    assert.doesNotMatch(t.replace(/recommended (daily dose|occupational exposure model)/gi, ''), /\brecommend/i, `${where}: "recommend" outside the model's name`);
    assert.doesNotMatch(t, /\bsafe(ly)?\b/i, `${where}: nothing is called "safe"`);
    assert.doesNotMatch(t, /\b(NIOSH|OSHA|WHO|AES\d+|NEC|ANSI)\b/, `${where}: a standard or authority name`);
    assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|practise|towards)\b/i, `${where}: British spelling`);
  };
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: the guide`, () => {
      rules(allText(gd), id);
      assert.doesNotMatch(allText(gd), /\b(TODO|FIXME|placeholder|walkthrough|phase \d|owner 20\d\d)\b/i, 'a build note in learner text');
    });
  }
  it('the pages’ and drawings’ own words', () => {
    for (const f of [...MY_TSX, ...MY_TS]) {
      const words = literals(code(f))
        .filter((s) => /[A-Za-z]{3}/.test(s) && !/^[a-z]+[A-Z]/.test(s))
        .join('\n');
      rules(words, f);
    }
  });
  it('the readouts are never green', () => {
    for (const f of [...MY_TSX, ...MY_TS]) assert.doesNotMatch(code(f), /colors\.green|#37e05f/, f);
  });
});

describe('4. the guides quote the screens’ real names', () => {
  const NAMES: Record<string, string[]> = {
    s02_hearing: [
      'SEGMENTS', 'LEVEL', 'DURATION', 'DISTANCE', 'QUIET BREAK', 'MEASURED', 'KNOWN', 'UNMEASURED', 'NEAR', 'MID', 'FAR',
      'LOAD-IN', 'SOUNDCHECK', 'REHEARSAL', 'SHOW PEAK', 'LOAD-OUT', 'AWAY FROM WORK',
      'TOTAL', 'SELECTED', 'ALLOWED', 'PARTIAL', 'KEY', 'QUICK CHECKS',
    ],
    s07_stability: [
      'BASE HALF-WIDTH b', 'OFFSET x', 'CONDITION', 'NONE', 'UNKNOWN RATING', 'POOR FOOTING', 'WIND', 'IMPACT', 'HEIGHT CHANGE',
      'SCENE', 'APPROVED PAIRING', 'STACKED ON CASE', 'LEG BLOCKED', 'UNBRAKED RACK', 'PUBLIC NEARBY', 'RESPONSE',
      'RESTRICT AREA AND GET CORRECTION', 'PENDING QUALIFIED CORRECTION', 'RESTRICTED AREA', 'PIVOT EDGE',
      'PROJECTION', 'STATUS', 'INSIDE', 'THRESHOLD', 'OUTSIDE', 'HOLD', 'CONDITION: NONE', 'KEY', 'QUICK CHECKS',
    ],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      const all = SRC[id] + code(`${P}pages/groupCParts.tsx`) + code('src/screens/lab/grounding/pages/lessonPartsA.tsx') + code('src/screens/lab/grounding/art/keyStripA/scene.tsx');
      for (const n of names) {
        assert.ok(all.includes(n), `"${n}" is no longer in the page source or the lesson data — update the guide`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the dock labels are the lessons’ own control labels', () => {
    const want: Record<string, string[]> = {
      s02_hearing: ['segments', 'level', 'duration', 'distance', 'break', 'measured'],
      s07_stability: ['half_width', 'offset', 'condition', 'scene', 'response'],
    };
    const page: Record<string, string> = { s02_hearing: FILES.s02[0], s07_stability: FILES.s07[0] };
    for (const [id, ids] of Object.entries(want)) {
      assert.deepEqual(LESSONS[id].interaction.controls.map((c: { id: string }) => c.id), ids, id);
      const src = code(page[id]);
      for (const c of ids) {
        assert.match(src, new RegExp(`id: '${c}',\\s*label: CTL\\.${c}\\.label`), `${id}: the ${c} key takes its label from the data`);
      }
    }
  });
});

describe('5. the numbers the guides quote are the engines’', () => {
  const tot = (p: { segs: unknown[] }) => {
    const r = EXP.dailyDose(M2.toSegments(p));
    assert.ok(r.ok);
    return EXP.fmtPct(r.totalPct);
  };
  const lv = (p: unknown, v: number) => M2.setLevel(p, M2.stepAt(M2.LEVEL_STEPS, M2.laneOf(M2.LEVEL_STEPS, v)));
  const hr = (p: unknown, v: number) => M2.setHours(p, M2.stepAt(M2.DURATION_STEPS, M2.laneOf(M2.DURATION_STEPS, v)));
  const g2 = GUIDES.s02_hearing;
  it('L2 intro: DURATION 8 h on LOAD-IN 85 dBA → 100%; back to 2 h plus SOUNDCHECK and SHOW PEAK → 125%', () => {
    assert.equal(tot(hr(M2.START, 8)), '100%');
    assert.equal(EXP.lesson02StateId(M2.toSegments(hr(M2.START, 8))), 'ref_85_8h');
    const day = M2.addPreset(M2.addPreset(M2.START, 'soundcheck'), 'show');
    assert.equal(tot(day), '125%');
    assert.equal(EXP.lesson02StateId(M2.toSegments(day)), 'example_day');
    for (const s of ['100%', '125%', '8 h', '2 h']) assert.ok(g2.intro.start.includes(s), s);
  });
  it('L2 try 1: 88 dBA / 2 h → 50%; with SHOW PEAK at 94 dBA / 30 min → 100%', () => {
    const a = lv(M2.START, 88);
    assert.equal(tot(a), '50%');
    const b = hr(lv(M2.addPreset(a, 'show'), 94), 0.5);
    assert.equal(tot(b), '100%');
    assert.equal(EXP.lesson02StateId(M2.toSegments(b)), 'pair_100');
    for (const s of ['50%', '100%', '88 dBA', '94 dBA', '30 min']) assert.ok(g2.tryThis[0].includes(s), s);
  });
  it('L2 try 2: the example day 125%; SHOW PEAK lowered to 91 dBA → 87.5%', () => {
    const day = M2.addPreset(M2.addPreset(M2.START, 'soundcheck'), 'show');
    assert.equal(tot(lv(day, 94)), '100%');
    assert.equal(tot(lv(day, 91)), '87.5%');
    for (const s of ['125%', '87.5%', '85 dBA', '91 dBA', '97 dBA', '15 min']) assert.ok(g2.tryThis[1].includes(s), s);
    // the preset cards carry the example day's numbers
    const pre = Object.fromEntries(M2.PRESETS.map((p: { id: string; dBA: number; hours: number }) => [p.id, [p.dBA, p.hours]]));
    assert.deepEqual([pre.load_in, pre.soundcheck, pre.show], [[85, 2], [91, 1], [97, 0.25]]);
  });
  it('L2 try 3: 90 dBA / 1 h → SELECTED 39.7%, ALLOWED 2 h 31 min (the bezel’s own formatters)', () => {
    const r = EXP.dailyDose(M2.toSegments(hr(lv(M2.START, 90), 1)));
    assert.ok(r.ok);
    assert.equal(EXP.fmtPct(r.segments[0].pct), '39.7%');
    assert.equal(EXP.fmtTime(EXP.allowedHours(90)), '2 h 31 min');
    const page = code(FILES.s02[0]);
    assert.match(page, /fmtPct\(r\.pct\)/);
    assert.match(page, /fmtTime\(allowedHours\(s\.dBA\)\)/);
    for (const s of ['39.7%', '2 h 31 min']) assert.ok(g2.tryThis[2].includes(s), s);
  });
  it('L2 changes: the allowed-time ladder', () => {
    const line = g2.changes[0];
    for (const [L, t] of [[85, '8 h'], [88, '4 h'], [94, '1 h'], [100, '15 min']] as const) {
      assert.equal(EXP.fmtTime(EXP.allowedHours(L)), t);
      assert.ok(line.includes(`${L} dBA`) && line.includes(t));
    }
  });
  it('L2: the faders land exactly on every value the lesson uses; the ranges are the data’s', () => {
    for (const v of [80, 85, 88, 90, 91, 94, 97, 100, 110]) assert.ok(M2.LEVEL_STEPS.includes(v), String(v));
    for (const v of [0, 0.25, 0.5, 1, 2, 8, 12]) assert.ok(M2.DURATION_STEPS.includes(v), String(v));
    for (const st of [M2.LEVEL_STEPS, M2.DURATION_STEPS]) for (const v of st) assert.equal(M2.stepAt(st, M2.laneOf(st, v)), v);
    const r = Object.fromEntries(SAFETY_LESSON_02.interaction.controls.map((c: { id: string; range?: string }) => [c.id, c.range]));
    assert.equal(r.level, '80–110 dBA');
    assert.equal(r.duration, '0 min – 12 h');
    assert.equal(M2.LEVEL_STEPS[0], 80);
    assert.equal(M2.LEVEL_STEPS.at(-1), 110);
    assert.equal(M2.DURATION_STEPS.at(-1), 12);
  });
  it('L2: a break never erases dose; the toggle adds and removes it; UNMEASURED marks PARTIAL', () => {
    const day = M2.addPreset(M2.addPreset(M2.START, 'soundcheck'), 'show');
    const withBreak = M2.toggleBreak(M2.select(day, day.segs[1].id));
    assert.equal(withBreak.segs[2].kind, 'break');
    assert.equal(tot(withBreak), '125%');
    assert.equal(EXP.lesson02StateId(M2.toSegments(withBreak)), 'quiet_break');
    assert.equal(M2.hasBreak(M2.toggleBreak(withBreak)), false);
    const um = M2.setMeasured(day, false);
    const r = EXP.dailyDose(M2.toSegments(um));
    assert.ok(r.ok && r.partial);
    assert.equal(EXP.lesson02StateId(M2.toSegments(um)), 'partial');
  });
  const g7 = GUIDES.s07_stability;
  it('L7: b 0.4 m with x 0.1 / 0.4 / 0.5 m → INSIDE / THRESHOLD / OUTSIDE; b 0.6 m with x 0.5 m → INSIDE', () => {
    const pl = (b: number, x: number, c = 'none') => {
      const r = STB.staticStability(M7.stepAt(M7.B_STEPS, M7.laneOf(M7.B_STEPS, b)), M7.stepAt(M7.X_STEPS, M7.laneOf(M7.X_STEPS, x)), c);
      assert.ok(r.ok);
      return [STB.PLACEMENT_LABEL[r.placement], r.hold];
    };
    assert.deepEqual(pl(0.4, 0.1), ['INSIDE', false]);
    assert.deepEqual(pl(0.4, 0.4), ['THRESHOLD', false]);
    assert.deepEqual(pl(0.4, 0.5), ['OUTSIDE', false]);
    assert.deepEqual(pl(0.6, 0.5), ['INSIDE', false]);
    assert.deepEqual(pl(0.4, 0.1, 'wind'), ['INSIDE', true]);
    assert.ok(g7.changes[0].includes('0.1 m reads INSIDE, 0.4 m THRESHOLD, 0.5 m OUTSIDE'));
    assert.ok(g7.tryThis[0].includes('OUTSIDE') && g7.tryThis[0].includes('0.6 m: INSIDE'));
    assert.ok(g7.tryThis[1].includes('HOLD') && g7.tryThis[1].includes('WIND'));
  });
  it('L7: PUBLIC NEARBY + RESTRICT → the data’s PENDING QUALIFIED CORRECTION state', () => {
    const id = STB.lesson07StateId({ b: 0.4, x: 0.25, condition: 'none', scene: 'public', response: 'restrict' });
    assert.equal(id, 'response_restrict');
    const cap = SAFETY_LESSON_07.interaction.states.find((s: { id: string }) => s.id === id).caption;
    assert.ok(cap.includes('PENDING QUALIFIED CORRECTION'));
    assert.match(code(FILES.s07[1]), /HOLD · PENDING QUALIFIED CORRECTION/);
  });
  it('L7: the faders land exactly on every value the lesson uses; the ranges are the data’s', () => {
    for (const v of [0.1, 0.4, 0.6, 0.8]) assert.ok(M7.B_STEPS.includes(v), String(v));
    for (const v of [0, 0.1, 0.4, 0.5, 0.8]) assert.ok(M7.X_STEPS.includes(v), String(v));
    for (const st of [M7.B_STEPS, M7.X_STEPS]) for (const v of st) assert.equal(M7.stepAt(st, M7.laneOf(st, v)), v);
    const r = Object.fromEntries(SAFETY_LESSON_07.interaction.controls.map((c: { id: string; range?: string }) => [c.id, c.range]));
    assert.equal(r.half_width, '0.1–0.8 m');
    assert.equal(r.offset, '0–0.8 m');
    assert.deepEqual([M7.B_STEPS[0], M7.B_STEPS.at(-1), M7.X_STEPS[0], M7.X_STEPS.at(-1)], [0.1, 0.8, 0, 0.8]);
  });
});

describe('6. wiring', () => {
  const C = code(`${P}pages/groupC.ts`);
  it('group C registers exactly pages 2 and 7, each a rack page with its guide that marks itself done', () => {
    assert.deepEqual([...C.matchAll(/num: (\d+)/g)].map((m) => Number(m[1])), [2, 7]);
    for (const [n, id] of [['02', 's02_hearing'], ['07', 's07_stability']]) {
      assert.match(C, new RegExp(`Component: SafetyLesson${n}Page, manualDone: true, rack: true, guide: SAFETY_SCREEN_GUIDES_C\\.${id}`));
    }
    assert.doesNotMatch(C, /coming soon|placeholder/i);
    assert.match(code(`${P}SafetyLabScreen.tsx`), /\.\.\.SAFETY_GROUP_C_PAGES/);
  });
  it('a page marks itself done only when every check is right, and calls no credit yet', () => {
    const parts = code(`${P}pages/groupCParts.tsx`);
    assert.match(parts, /L\.checks\.every\(\(q\) => \(answers\[q\.id\] \?\? \[\]\)\.includes\(q\.correctId\)\)/);
    // owner answer D1 (2026-12-15): done also needs the simulator state the guide's last step asks for, reached once
    assert.match(parts, /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\)/);
    for (const f of [FILES.s02[0], FILES.s07[0]]) {
      const s = code(f);
      assert.match(s, /useSafetyChecks\(L, ctx, goalReached\)/, f);
      assert.doesNotMatch(s, /markLabUnit|labCompletion|markDone\(/, f);
    }
  });
  it('checks reuse the approved CheckCard (scored by id, a why after answering, never locks); MORE DETAIL starts closed', () => {
    const parts = code(`${P}pages/groupCParts.tsx`);
    assert.match(parts, /import \{ CheckCard, DetailToggle, GlossaryChips, Section, partStyles \} from '\.\.\/\.\.\/grounding\/pages\/lessonPartsA'/);
    const A = code('src/screens/lab/grounding/pages/lessonPartsA.tsx');
    // The card is the Grounding lab's one copy since 2026-12-15 (owner answer F4): lessonPartsA hands it on.
    assert.match(A, /^export \{ CheckCard \} from '\.\/DecisionCards';$/m);
    assert.match(code('src/screens/lab/grounding/pages/DecisionCards.tsx'), /const showWhy = picked \|\| right/);
    assert.match(A, /function DetailToggle[\s\S]*?useState\(false\)/);
  });
  it('glossary chips only when the lesson lists names (both lists are empty today)', () => {
    assert.match(code(`${P}pages/groupCParts.tsx`), /\{L\.glossary\.length \? <GlossaryChips names=\{L\.glossary\} \/> : null\}/);
    assert.deepEqual([SAFETY_LESSON_02.glossary, SAFETY_LESSON_07.glossary], [[], []]);
  });
  it('the pages play no sound', () => {
    for (const f of MY_TSX) assert.doesNotMatch(code(f), /\b(startFenced|armFence|ApeDsp|expo-av|expo-audio|playSound)\b/, f);
  });
});

describe('7. the drawings', () => {
  it('each KEY is exactly its lesson’s figure.key, drawn in the stage (inline and full screen)', () => {
    assert.equal(M2.KEY_SYMBOLS.length, SAFETY_LESSON_02.figure.key.length);
    assert.equal(M7.KEY_SYMBOLS.length, SAFETY_LESSON_07.figure.key.length);
    for (const f of [FILES.s02[0], FILES.s07[0]]) {
      assert.match(code(f), /keyItems: L\.figure\.key/, f);
      assert.match(code(f), /fullScreen: true/, f);
    }
    for (const [f, nn] of [[FILES.s02[1], '02'], [FILES.s07[1], '07']]) {
      const s = code(f);
      assert.match(s, new RegExp(`<WalkAnchor id="sa\\.${nn}\\.key"`), f);
      assert.match(s, /<KeyStripA\b/, f);
      assert.match(s, /items=\{st\.keyItems\}/, f);
    }
    for (const n of [9]) assert.equal(KEYG.keyLayout(343, 1, n).cells.length, n);
  });
  it('L2: the model banner is said once, in the drawing', () => {
    const all = [...MY_TSX, ...MY_TS].map(code).join('\n');
    assert.equal((all.match(/not a legal compliance meter/g) ?? []).length, 1);
    assert.equal(GEO2.BANNER_TEXT, 'A recommended occupational exposure model, not a legal compliance meter');
    assert.match(code(FILES.s02[1]), /\{BANNER_TEXT\}/);
  });
  it('L2: columns never overlap, everything inside the glass, text ≥ 9 pt — phone, tall phone, tablet, full screen; 0–6 segments', () => {
    for (const [w, h, ts] of [[343, 160, 1], [343, 210, 1], [390, 260, 1], [700, 300, 1], [900, 520, 1.4]]) {
      for (let n = 0; n <= M2.MAX_SEGMENTS; n++) {
        const L = GEO2.expLayout(w, h, ts, n, 150);
        for (const v of Object.values(L.fs) as number[]) assert.ok(v >= 9, `${w}×${h}: ${v} pt`);
        const boxes = [...L.cols, L.total];
        for (let i = 0; i < boxes.length; i++) {
          const c = boxes[i];
          assert.ok(c.x >= L.chart.x - 0.01 && c.x + c.w <= L.chart.x + L.chart.w + 0.01 && c.w > 20, `${w}×${h} n=${n}: column ${i}`);
          if (i > 0) assert.ok(c.x >= boxes[i - 1].x + boxes[i - 1].w - 0.01, `${w}×${h} n=${n}: columns ${i - 1}/${i} overlap`);
        }
        assert.ok(L.banner.y >= 0 && L.banner.y + L.banner.h < L.chart.y, 'banner above the chart');
        assert.ok(L.chart.y + L.chart.h < L.rows.name, 'chart above the rows');
        assert.ok(L.rows.share + L.rowH <= h + 0.01, `${w}×${h}: rows inside the glass`);
        assert.ok(L.chart.h >= 30, `${w}×${h}: a readable chart (${L.chart.h})`);
      }
    }
    assert.equal(GEO2.niceMax(125), 150);
    assert.equal(GEO2.niceMax(100), 125);
    assert.equal(GEO2.niceMax(5000), 400, 'clipped, never off the glass');
  });
  it('L7: the side view fits the glass on one scale; plates above it; rows inside; text ≥ 9 pt', () => {
    for (const [w, h, ts] of [[343, 170, 1], [343, 220, 1], [390, 260, 1], [700, 300, 1], [900, 520, 1.4]]) {
      const L = GEO7.stabLayout(w, h, ts);
      for (const v of Object.values(L.fs) as number[]) assert.ok(v >= 9, `${w}×${h}: ${v} pt`);
      assert.ok(GEO7.px(L, GEO7.WORLD.xMin) >= -0.01 && GEO7.px(L, GEO7.WORLD.xMax) <= w + 0.01, `${w}×${h}: world inside the width`);
      assert.ok(GEO7.py(L, GEO7.WORLD.yTop) >= L.plateL.y + L.plateL.h - 0.01, `${w}×${h}: the drawing under the plates`);
      assert.ok(L.rows.axis + L.rowH <= h + 0.01, `${w}×${h}: rows inside`);
      assert.ok(L.plateL.x + L.plateL.w < L.plateR.x, 'plates apart');
    }
  });
  it('L7: the drawn center of mass is the engine’s x; the load is at x / share; the parts stand on the base', () => {
    for (const b of M7.B_STEPS) {
      for (const x of M7.X_STEPS) {
        const p = M7.bodyParts(b, x);
        assert.ok(Math.abs(M7.combinedComX(p.loadX) - x) < 1e-12);
        assert.equal(p.com.x, x);
        assert.ok(Math.abs(p.base.w / 2 - b) < 1e-12 && p.base.y === 0);
        assert.ok(p.load.x + p.load.w <= GEO7.WORLD.xMax + 1e-9, `load at x=${x} inside the world`);
        assert.ok(p.load.y + p.load.h <= GEO7.WORLD.yTop + 1e-9);
      }
    }
  });
  it('L7: tipping is a still "would tip" picture; no person, no catch, no injury words', () => {
    const s = code(FILES.s07[1]);
    assert.match(s, /res\.placement === 'outside' \? \(\s*<Group origin=/);
    assert.ok(M7.TIP_DEG > 0 && M7.TIP_DEG <= 15);
    assert.doesNotMatch(s, /PlayerFigure|FigureHead|\bhand\b|blood|injur|crush(ed)?\b/i);
  });
  it('L7: a condition hangs its tag and turns the right plate to HOLD; the words are never "safe"', () => {
    const s = code(FILES.s07[1]);
    assert.match(s, /text: `HOLD · \$\{CONDITION_LABEL\[s\.condition\]\}`/);
    assert.match(s, /text: 'CONDITION: NONE'/);
    assert.equal(M7.keyHere('condition', { ...M7.START, condition: 'wind' }), true);
    assert.equal(M7.keyHere('hold', { ...M7.START, condition: 'wind' }), true);
    assert.equal(M7.keyHere('hold', M7.START), false);
    assert.equal(M7.keyHere('restricted', { ...M7.START, scene: 'public', responses: { public: 'restrict' } }), true);
  });
});

describe('8. the walks', () => {
  const cases = [
    { L: SAFETY_LESSON_02, nn: '02', walk: W.lesson02Walk(SAFETY_LESSON_02), anchor: W.sa02Anchor, RACK: W.SA02_RACK_ANCHORS, PAGE: W.SA02_PAGE_ANCHORS, files: FILES.s02 },
    { L: SAFETY_LESSON_07, nn: '07', walk: W.lesson07Walk(SAFETY_LESSON_07), anchor: W.sa07Anchor, RACK: W.SA07_RACK_ANCHORS, PAGE: W.SA07_PAGE_ANCHORS, files: FILES.s07 },
  ];
  for (const c of cases) {
    const pageSrc = code(c.files[0]) + code(c.files[1]) + code(`${P}pages/groupCParts.tsx`);
    it(`L${c.nn}: every lesson anchor resolves — a dock key / lane / the readouts, or a WalkAnchor on the page`, () => {
      const all = [...c.L.tour.flatMap((t: { anchor: string | string[] }) => [t.anchor].flat()), ...c.L.walkthrough.flatMap((s: { anchor: string | string[] }) => [s.anchor].flat())];
      for (const a of all) {
        const r = c.anchor(a);
        if (r !== a) {
          assert.ok(Object.values(c.RACK).includes(r), `${a} → ${r}`);
          const id = /^(key|lane):(.+)$/.exec(r)?.[2];
          if (id) assert.match(pageSrc, new RegExp(`id: '${id}'`), `${r} is a dock control on the page`);
          continue;
        }
        assert.ok((c.PAGE as readonly string[]).includes(a), `${a} is not a page anchor`);
        if (a.endsWith('.checks')) assert.ok(code(c.files[0]).includes(`anchor="${a}"`), `${a}: the checks anchor`);
        else assert.ok(pageSrc.includes(`id="${a}"`), `${a} is not wrapped in a WalkAnchor on the page`);
      }
      for (const id of c.L.introduces) assert.ok(c.walk.introduces.includes(c.anchor(`sa.${c.nn}.${id}`)));
    });
    it(`L${c.nn}: step ids are the lesson’s stable ids; every rule-step has a done rule`, () => {
      assert.deepEqual(c.walk.steps.map((s: { id: string }) => s.id), c.L.walkthrough.map((s: { id: string }) => `sa.${c.nn}.${s.id}`));
      assert.equal(c.walk.steps.filter((s: { done?: unknown }) => s.done).length, c.L.walkthrough.filter((s: { target?: unknown }) => s.target).length);
      assert.equal(c.walk.id, `safety.l${c.nn}`);
    });
    it(`L${c.nn}: a card or step whose words say tap / pick / switch / open lists its tap targets`, () => {
      // The finished guide (pages/safetyGuides.ts) is what the page shows: its finish lists what each DO taps.
      const shown = SAFETY_WALKS[Number(c.nn)];
      for (const t of shown.tour) if (TAP_WORDS.test(t.line)) assert.ok(t.tapTargets?.length, `tour ${t.id}`);
      for (const s of shown.steps) if (TAP_WORDS.test(s.do)) assert.ok(s.tapTargets?.length, `step ${s.id}`);
    });
    it(`L${c.nn}: no step marked showMe: false can be "shown" with the page’s setters`, () => {
      const P0 = code(c.files[0]);
      const block = P0.slice(P0.indexOf('const walkSetters'), P0.indexOf('const walk: WalkBinding'));
      const setters = Object.fromEntries([...block.matchAll(/^\s+(\w+): \{ set:/gm)].map((m) => [m[1], {}]));
      c.L.walkthrough.forEach((s: { showMe?: false }, i: number) => {
        const done = c.walk.steps[i].done;
        if (s.showMe === false && done) assert.equal(ruleShowable(done, setters), false, c.walk.steps[i].id);
      });
    });
  }
  it('L2: the done rules, the walk state and the start', () => {
    const steps = W.lesson02Walk(SAFETY_LESSON_02).steps.map((s: { done?: Record<string, unknown> }) => s.done);
    assert.deepEqual(steps, [
      { state: 'state', eq: 'ref_85_8h' },
      { state: 'state', eq: 'seg_88_2h' },
      { state: 'state', eq: 'example_day' },
      { state: 'state', eq: 'example_lower' },
      { state: 'state', eq: 'quiet_break' },
      { param: 'measured', eq: 'unmeasured' },
    ]);
    assert.equal(EXP.lesson02StateId(M2.toSegments(M2.START)), null, 'no step is done at the start');
    assert.ok(M2.START.segs.every((s: { measured: boolean }) => s.measured));
    const P0 = code(FILES.s02[0]);
    assert.match(P0, /state: stateId \?\? undefined,/);
    assert.match(P0, /measured: sel \? \(sel\.measured \? 'known' : 'unmeasured'\) : undefined,/);
    // every state step is reachable by the dock's own pure steps
    let p = M2.setHours(M2.START, 8);
    assert.equal(EXP.lesson02StateId(M2.toSegments(p)), 'ref_85_8h');
    p = M2.setHours(M2.setLevel(p, 88), 2);
    assert.equal(EXP.lesson02StateId(M2.toSegments(p)), 'seg_88_2h');
    p = M2.addPreset(M2.addPreset(M2.setLevel(p, 85), 'soundcheck'), 'show');
    assert.equal(EXP.lesson02StateId(M2.toSegments(p)), 'example_day');
    p = M2.setLevel(p, 94);
    assert.equal(EXP.lesson02StateId(M2.toSegments(p)), 'example_reduced');
    p = M2.setLevel(p, 91);
    assert.equal(EXP.lesson02StateId(M2.toSegments(p)), 'example_lower');
    p = M2.toggleBreak(M2.select(p, p.segs[1].id));
    assert.equal(EXP.lesson02StateId(M2.toSegments(p)), 'quiet_break');
  });
  it('L7: the done rules, the walk state and the start; SCENE and RESPONSE have no setter', () => {
    const steps = W.lesson07Walk(SAFETY_LESSON_07).steps.map((s: { done?: Record<string, unknown> }) => s.done);
    assert.deepEqual(steps, [
      { state: 'state', eq: 'inside' },
      { state: 'state', eq: 'threshold' },
      { state: 'state', eq: 'outside' },
      { state: 'state', eq: 'cond_unknown_rating' },
      { param: 'response', eq: 'restrict' },
    ]);
    const st = M7.START;
    assert.equal(STB.lesson07StateId({ b: st.b, x: st.x, condition: st.condition, scene: st.scene, response: null }), null);
    assert.equal(M7.responseOf(st), null);
    const P0 = code(FILES.s07[0]);
    const block = P0.slice(P0.indexOf('const walkSetters'), P0.indexOf('const walk: WalkBinding'));
    assert.doesNotMatch(block, /\b(response|scene): \{/);
    assert.match(P0, /response: resp \?\? undefined,/);
    // the response is reachable by the dock's own steps
    const s1 = M7.respond(M7.openScene(st, 'public'), 'restrict');
    assert.equal(M7.responseOf(s1), 'restrict');
    assert.equal(M7.responseOf(M7.setX(s1, 0.1)), null, 'moving the model leaves the scene');
    assert.equal(M7.responseOf(M7.respond(st, 'restrict')), null, 'no response without a scene');
  });
});

describe('9. motion and legibility', () => {
  it('static drawings: no animation loop, no timer, no motion gate needed', () => {
    for (const f of MY_TSX) assert.doesNotMatch(code(f), /withRepeat|withTiming|withSpring|setInterval|requestAnimationFrame|useFrameCallback|InteractionManager/, f);
  });
  it('no text under 9 pt in the group’s files', () => {
    for (const f of MY_TSX) {
      const s = code(f);
      for (const m of s.matchAll(/fontSize:\s*([\d.]+)(?![\d.]|\s*\*)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fontSize ${m[1]}`);
      for (const m of s.matchAll(/fontSize:\s*([\d.]+)\s*\*/g)) assert.ok(Number(m[1]) >= 9, `${f}: ${m[1]} × scale`);
      for (const m of s.matchAll(/fitValue\(([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fitValue(${m[1]})`);
    }
  });
});
