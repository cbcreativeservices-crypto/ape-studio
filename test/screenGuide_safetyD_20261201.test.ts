/**
 * Pro Audio Safety Lab — page group D (Lesson 15 Safety Inspector and the final
 * practical assessment, owner build go 2026-12-01) — receipts.
 *
 *   1. both pages have a complete guide (five sections, 1–5 bullets, TRY THIS
 *      2–3, the intro within its word caps) within the step budgets;
 *   2. house copy rules in the guides and the page chrome: no "quiz", no
 *      "Show me", nothing called "safe", no "N of total", no standards names,
 *      knowledge not skills, American spelling;
 *   3. the guides quote the screen's REAL names (in the guide AND in the page
 *      source, the drawing or the data);
 *   4. every drawing carries its KEY: one swatch per figure.key line (the
 *      workflow figure and all eight scenes), each scene draws every key line,
 *      the pages hand over the data's own key, every object sits on its plan,
 *      no drawing text under 9 pt;
 *   5. the walk: every Lesson 15 anchor is registered on the page, every done
 *      rule names a real card or the site choice, and the page hands the walk
 *      no setters (no "Show me" on any choice);
 *   6. wiring: group D lists exactly pages 15 and 18, each self-marking, none
 *      a Rack Unit; the Inspector runs GUIDED, the final inspection runs
 *      unmarked ('assessment'); the assessment is scored by the engine, fixed
 *      order, disclaimer before and after, credit only through the engine.
 *
 * wording updated 2026-12-24, text audit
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
const SP = 'src/screens/lab/safety/';
const { SAFETY_SCREEN_GUIDES_D } = await import(`${S}safetyScreenGuidesD.ts`);
const { SAFETY_LESSON_15 } = await import(`${S}data/lesson15.ts`);
const { ENVIRONMENTS, INSPECT_VARIANTS } = await import(`${S}data/environments.ts`);
const WF = await import(`${S}art/d_workflow/geometry.ts`);
const SC = await import(`${S}art/d_scene/geometry.ts`);
const W = await import(`${S}pages/InspectorWalk.ts`);
const { SCREEN_GUIDE_SECTIONS, SCREEN_GUIDE_BUDGET, SCREEN_INTRO_WORDS } = await import('../src/features/lab/screenGuide/types.ts');

type Guide = Record<string, string[]> & { intro?: { learning: string; start: string } };
const GUIDES = SAFETY_SCREEN_GUIDES_D as Record<string, Guide>;
const SECTION_KEYS: string[] = SCREEN_GUIDE_SECTIONS.map((s: { key: string }) => s.key);
const textOf = (gd: Guide) => SECTION_KEYS.map((k) => gd[k].join('\n')).join('\n');
const allText = (gd: Guide) => `${gd.intro?.learning ?? ''}\n${gd.intro?.start ?? ''}\n${textOf(gd)}`;

const PAGES = {
  inspector: `${SP}pages/SafetyInspectorPage.tsx`,
  assessment: `${SP}pages/SafetyAssessmentPage.tsx`,
  workbench: `${SP}pages/InspectorWorkbench.tsx`,
};
const ART_FILES = [`${SP}art/d_workflow/geometry.ts`, `${SP}art/d_workflow/scene.tsx`, `${SP}art/d_scene/geometry.ts`, `${SP}art/d_scene/scene.tsx`];
const MY_FILES = [
  ...Object.values(PAGES),
  ...ART_FILES,
  `${SP}pages/InspectorWalk.ts`,
  `${SP}pages/groupD.ts`,
  `${SP}engine/inspection.ts`,
  `${SP}engine/assessment.ts`,
  `${SP}safetyScreenGuidesD.ts`,
];
const TSX = MY_FILES.filter((f) => f.endsWith('.tsx'));

describe('1. both group D pages have a complete guide', () => {
  it('exactly the two group D pages have one', () => {
    assert.deepEqual(Object.keys(GUIDES).sort(), ['assessment', 's15_inspector']);
  });
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: five sections, 1–5 bullets; TRY THIS 2–3; the intro within its word caps; every step within budget`, () => {
      assert.deepEqual(Object.keys(gd).filter((k) => k !== 'intro').sort(), [...SECTION_KEYS].sort());
      for (const k of SECTION_KEYS) {
        assert.ok(Array.isArray(gd[k]) && gd[k].length >= 1 && gd[k].length <= 5, `${id}.${k}: 1–5 bullets`);
        for (const line of gd[k]) assert.ok(line.trim().length > 10, `${id}.${k}: a blank bullet`);
      }
      assert.ok(gd.tryThis.length >= 2 && gd.tryThis.length <= 3);
      assert.ok(gd.intro);
      assert.ok(gd.intro!.learning.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.learning, 'intro.learning over 30 words');
      assert.ok(gd.intro!.start.trim().split(/\s+/).length <= SCREEN_INTRO_WORDS.start, 'intro.start over 40 words');
      for (const s of SCREEN_GUIDE_SECTIONS as readonly { key: string; place: string }[]) {
        if (s.place === 'strip') {
          for (const item of gd.tryThis) assert.ok(item.length <= SCREEN_GUIDE_BUDGET.tryItem, `${id}.tryThis ${item.length}`);
          continue;
        }
        const n = gd[s.key].join(' ').length;
        assert.ok(n <= (s.place === 'high' ? SCREEN_GUIDE_BUDGET.high : SCREEN_GUIDE_BUDGET.low), `${id}.${s.key}: ${n}`);
      }
    });
  }
});

describe('2. house copy rules', () => {
  for (const [id, gd] of Object.entries(GUIDES)) {
    it(`${id}: the guide`, () => {
      const t = allText(gd);
      assert.doesNotMatch(t, /\byou(’|')?ll (master|build|mix|be able)|\bmaster(y)?\b|\byou will learn to\b|\byou can now\b/i, 'claims a skill');
      assert.doesNotMatch(t, /\b\d+\s+of\s+\d+\b/i, 'an "N of total"');
      assert.doesNotMatch(t, /\brecommend/i);
      assert.doesNotMatch(t, /\b(TODO|FIXME|placeholder|walkthrough|phase \d|owner 20\d\d)\b/i, 'a build note');
      assert.doesNotMatch(t, /\bsafe\b/i, 'nothing is called "safe"');
      assert.doesNotMatch(t, /\b(AES\d+|NEC|OSHA|NIOSH|ANSI|NFPA)\b/, 'a standard name (S9)');
      assert.doesNotMatch(t, /\b(colour|centre|grey|behaviour|metre|practise|towards)\b/i, 'British spelling');
      assert.doesNotMatch(t, /\bquiz/i, 'never a quiz');
    });
  }
  it('the page chrome, engines and drawings: no "quiz", no "Show me", no "safe", no "N of total", no standards names', () => {
    for (const f of MY_FILES) {
      const strings = [...code(f).matchAll(/'([^'\n]*)'|`([^`]*)`|>([^<>{}\n]+)</g)].map((m) => m[1] ?? m[2] ?? m[3]).join('\n');
      assert.doesNotMatch(strings, /\bquiz/i, `${f}: "quiz"`);
      assert.doesNotMatch(strings, /show me/i, `${f}: "Show me"`);
      assert.doesNotMatch(strings, /\bsafe\b/i, `${f}: "safe"`);
      assert.doesNotMatch(strings, /\b\d+\s+of\s+\d+\b/, `${f}: an "N of total"`);
      assert.doesNotMatch(strings, /\b(AES\d+|NEC|OSHA|NIOSH|ANSI|NFPA)\b/, `${f}: a standard name`);
      assert.doesNotMatch(strings, /\b(colour|centre|grey|behaviour|metre|towards)\b/i, `${f}: British spelling`);
    }
  });
  it('no raw Alert, no timers, no sound in group D', () => {
    for (const f of MY_FILES) {
      const c = code(f);
      assert.doesNotMatch(c, /\bAlert\.alert\b/, `${f}: raw Alert`);
      assert.doesNotMatch(c, /\bset(Timeout|Interval)\(|requestAnimationFrame\(/, `${f}: a timer`);
      assert.doesNotMatch(c, /expo-audio|expo-av|startFenced|playSound/, `${f}: sound (S7)`);
    }
  });
});

describe('3. the guides quote the real names', () => {
  const SRC = [...MY_FILES, `${SP}data/lesson15.ts`, `${SP}data/environments.ts`, `${SP}data/assessment.ts`].map(code).join('\n');
  const NAMES: Record<string, string[]> = {
    s15_inspector: [
      'THE DRAWING', 'KEY', 'SITE', 'DEBRIEF', 'GUIDED PRACTICE', 'PRACTICE CARDS · OPEN ONE', 'CHOOSE A SITE', 'Recording Studio',
      'Touring Load-In and Load-Out', 'OBJECTS · OPEN ONE TO INSPECT IT', 'CONTROLS · CHOOSE ONE OR MORE', 'DECISION', 'RECORD THIS OBJECT',
      'CHANGE MY ANSWERS', 'FINISH AND SEE THE DEBRIEF', 'SIMULATED STATE', 'STOP WORK', 'RETRY MISSED ITEMS', 'Keyboard amp power cord',
    ],
    assessment: [
      'HOW IT COUNTS', 'WHERE YOU STAND', 'PART 1 · THE DECISIONS', 'STOP-WORK DECISION', 'SUBMIT MY DECISIONS', 'MAKE THE DECISIONS AGAIN',
      'PART 2 · THE FINAL INSPECTION', 'START THE FINAL INSPECTION', 'FINISH THE INSPECTION', 'TRY A NEW FINAL INSPECTION', 'FINAL ASSESSMENT PASSED', 'TO REVIEW',
    ],
  };
  it('a name list for every guide', () => assert.deepEqual(Object.keys(NAMES).sort(), Object.keys(GUIDES).sort()));
  for (const [id, names] of Object.entries(NAMES)) {
    it(`${id}: every pinned name is on the screen AND in the guide`, () => {
      const gt = allText(GUIDES[id]);
      for (const n of names) {
        assert.ok(SRC.includes(n), `"${n}" is not in the page source, drawing or data`);
        assert.ok(gt.includes(n), `the guide never names "${n}"`);
      }
    });
  }
  it('the Recording Studio and Touring sites the guide names are the required ones', () => {
    assert.equal(ENVIRONMENTS.find((e: { id: string }) => e.id === 'studio').title, 'Recording Studio');
    assert.equal(ENVIRONMENTS.find((e: { id: string }) => e.id === 'touring').title, 'Touring Load-In and Load-Out');
  });
});

describe('4. every drawing carries its KEY', () => {
  it('the workflow figure: one swatch per Lesson 15 key line; the page hands over the lesson’s own key', () => {
    assert.equal(WF.KEY_SWATCHES.length, SAFETY_LESSON_15.figure.key.length);
    assert.match(code(PAGES.inspector), /<WorkflowFigure keyItems=\{L\.figure\.key\}/);
    assert.match(code(`${SP}art/d_workflow/scene.tsx`), /figureAnchor="sa\.15\.workflow"/);
    assert.match(code(`${SP}art/d_workflow/scene.tsx`), /keyAnchor="sa\.15\.key"/);
    assert.deepEqual(WF.STEPS.map((s: { n: number }) => s.n), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
  for (const e of ENVIRONMENTS as { id: string; figure: { key: string[] }; objects: { id: string; at: { x: number; y: number } }[] }[]) {
    it(`${e.id}: the plan draws every key line once, one swatch each, every object on the plan`, () => {
      assert.ok(SC.SCENES[e.id], `${e.id}: a scene`);
      assert.deepEqual([...SC.drawnKeys(e.id)].sort((a: number, b: number) => a - b), e.figure.key.map((_, i) => i));
      assert.equal(SC.keySwatches(e.id, e.figure.key.length).length, e.figure.key.length);
      for (const o of e.objects) {
        const p = SC.objectPoint(o.at);
        assert.ok(p.x >= 13 && p.x <= SC.BOX.w - 13 && p.y >= 13 && p.y <= SC.BOX.h - 13, `${e.id}/${o.id}: badge off the plan`);
      }
    });
  }
  it('the scene hands over the environment’s own key, plus the plan’s own marks (letter badge; "!" in guided mode only)', () => {
    const S = code(`${SP}art/d_scene/scene.tsx`);
    assert.match(S, /keyItems=\{\[\.\.\.env\.figure\.key, KEY_LETTER, KEY_INSPECTED, KEY_RECORDED, \.\.\.\(mode === 'guided' \? \[KEY_MARKED\] : \[\]\)\]\}/);
    assert.match(S, /\.\.\.keySwatches\(env\.id, env\.figure\.key\.length\)/);
    assert.match(S, /\.\.\.\(mode === 'guided' \? \[\{ kind: 'chip' as const, text: '!'/);
  });
  it('no drawing text under 9 pt', () => {
    for (const l of [...WF.LABELS, ...Object.values(SC.SCENES).flatMap((s: any) => s.labels)]) assert.ok((l.fs ?? 10) >= 9, `"${l.text}" at ${l.fs}`);
    for (const f of TSX) {
      for (const m of code(f).matchAll(/fontSize:\s*([\d.]+)/g)) assert.ok(Number(m[1]) >= 9, `${f}: fontSize ${m[1]}`);
    }
  });
  it('the final inspection never marks or counts: the page runs the workbench in assessment mode on a variant', () => {
    const a = code(PAGES.assessment);
    assert.match(a, /mode="assessment"/);
    assert.match(a, /objectIds=\{fi\.variant\.objectIds\}/);
    assert.ok(INSPECT_VARIANTS.length >= 16);
    assert.match(code(PAGES.inspector), /mode="guided"/);
    const wb = code(PAGES.workbench);
    assert.match(wb, /hazardCountShown\(mode, objects\)/);
    assert.match(code(`${SP}art/d_scene/scene.tsx`), /markerShown\(mode, o\)/);
  });
});

describe('5. the walk', () => {
  const L = SAFETY_LESSON_15;
  const anchorsOf = (a: string | readonly string[]) => (typeof a === 'string' ? [a] : [...a]);
  it('every anchor the lesson names is one the page registers', () => {
    const named = new Set([...L.tour, ...L.walkthrough].flatMap((s: { anchor: string | string[] }) => anchorsOf(s.anchor)));
    for (const a of named) assert.ok((W.L15_ANCHORS as readonly string[]).includes(a), `${a} is not registered`);
    const src = [PAGES.inspector, PAGES.workbench, `${SP}art/d_workflow/scene.tsx`].map(code).join('\n');
    for (const a of W.L15_ANCHORS as readonly string[]) {
      assert.ok(src.includes(`"${a}"`) || src.includes(`'${a}'`), `${a}: no WalkAnchor on the page`);
    }
    for (const x of L.introduces) assert.ok((W.L15_ANCHORS as readonly string[]).includes(`sa.15.${x}`), `introduces ${x}`);
  });
  it('done rules name a real card or the site choice; every choice is the learner’s own', () => {
    const cardIds = L.interaction.kind === 'cards' ? L.interaction.cards.map((c: { id: string }) => c.id) : [];
    for (const s of L.walkthrough) {
      if (!s.target) continue;
      if (s.target.control === 'card') assert.ok(cardIds.includes(s.target.value), `${s.id}: ${s.target.value}`);
      else assert.deepEqual([s.target.control, s.target.value], ['site', W.SITE_CHOSEN], s.id);
      assert.equal(s.showMe, false, `${s.id}: no Show me`);
    }
    const walk = W.inspectorWalk(L);
    assert.equal(walk.id, 'safety.l15');
    assert.equal(walk.steps.length, L.walkthrough.length);
    assert.equal(walk.tour.length, L.tour.length);
    const page = code(PAGES.inspector);
    assert.match(page, /const NO_SETTERS: WalkSetters = \{\};/);
    assert.match(page, /setters: NO_SETTERS/);
    // …plus `taps`, so a tap on the open site or the open card is a change the guide sees (pass 2, S2-002 / S2-013).
    assert.match(page, /useWalkState\(\{ card: openCard, site: envId \? SITE_CHOSEN : undefined, taps \}\)/);
  });
});

describe('6. wiring', () => {
  const G = code(`${SP}pages/groupD.ts`);
  it('group D lists exactly pages 15 and 18, each self-marking, none a Rack Unit, each with its guide', () => {
    assert.match(G, /num: INSPECTOR_NUM, page: \{[^}]*manualDone: true, guide: SAFETY_SCREEN_GUIDES_D\.s15_inspector \}/);
    assert.match(G, /num: ASSESSMENT_NUM, page: \{[^}]*manualDone: true, guide: SAFETY_SCREEN_GUIDES_D\.assessment \}/);
    assert.doesNotMatch(G, /rack:/);
    assert.match(code(PAGES.inspector), /export const INSPECTOR_NUM = 15;/);
    assert.match(code(PAGES.assessment), /export const ASSESSMENT_NUM = 18;/);
  });
  it('Lesson 15 counts only with the cards, the checks and both required inspections, recorded through the engine', () => {
    const p = code(PAGES.inspector);
    assert.match(p, /cardsRight && checksDone && inspectionsDone && !ctx\.isDone\) ctx\.markDone\(\)/);
    assert.match(p, /recordInspectionPass\(u, env\.id, r\)/);
    assert.doesNotMatch(p, /\.delete\(/, 'credit is never removed');
  });
  it('the assessment: engine-scored, fixed order, disclaimer before and after, both gates through recordAssessmentPass', () => {
    const a = code(PAGES.assessment);
    assert.match(a, /evaluateDecisions\(answers\)/);
    assert.match(a, /ASSESSMENT\.map\(\(item\) =>/);
    assert.doesNotMatch(a, /sort\(\(\) => Math\.random|shuffle/i, 'never shuffled');
    assert.equal((a.match(/<Disclaimer \/>/g) ?? []).length, 2);
    assert.match(a, /recordAssessmentPass\(u, \{ decisions: r \}\)/);
    assert.match(a, /recordAssessmentPass\(u, \{ inspection: r \}\)/);
    assert.match(a, /assessmentPassed\(units\) && !ctx\.isDone\) ctx\.markDone\(\)/);
    assert.doesNotMatch(a, /\.delete\(/, 'credit is never removed');
  });
  it('a pass never reads "safe": the end line is the spec’s', () => {
    assert.match(code(PAGES.workbench), /'You addressed the hazards in this exercise\. Real workplaces require site-specific checks and qualified approvals\.'/);
    // C8 (owner 2026-12-15): the TAKEAWAY shows before any inspection and after a failed one, so it no longer says
    // "You addressed"; the debrief keeps the spec's sentence after a pass, where it is true.
    assert.equal(SAFETY_LESSON_15.takeaway, 'Addressing the hazards in this exercise is practice. Real workplaces require site-specific checks and qualified approvals.');
  });
});
