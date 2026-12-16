/**
 * Pro Audio Safety Lab — pins for the code audit fixes of 2026-12-14
 * (PASS1_SAFETY_CODE, findings S-C-001 … S-C-011).
 *
 *   S-C-001 / 002  a passed assessment gate (page 18) and a passed required
 *                  guided inspection (Lesson 15) outlive the page: the lab
 *                  screen keeps them for the visit (memory only; no device
 *                  storage, no server write, no credit). A sign-out drops
 *                  them; START OVER clears them with the page marks;
 *   S-C-003        tapping the site that is already open restarts nothing;
 *   S-C-005        a Lesson 2 lock after QUIET BREAK names the way out;
 *   S-C-006        the Lesson 1 drawing is built once, not on every tap;
 *   S-C-008        both pages follow a "done" that arrives late;
 *   S-C-009        no two touch areas on an inspection plan overlap, every
 *                  one is 44 pt on a 375-wide phone, and no badge moved;
 *   S-C-010        after FINISH, opening an object no longer marks it inspected;
 *   S-C-011        the words over a drawing are hidden from a screen reader.
 *
 * S-C-004 (Lessons 2 and 7 count from the quick checks alone) is an open
 * owner decision (docs/labs/pro-audio-safety/DECISIONS.md) and is NOT pinned.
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

const S = '../src/screens/lab/safety/';
const SP = 'src/screens/lab/safety/';
const { createSafetySession } = await import(`${S}engine/sessionUnits.ts`);
const { evaluateDecisions, recordAssessmentPass, assessmentPassed } = await import(`${S}engine/assessment.ts`);
const { recordInspectionPass, inspectionUnit, inspectionObjects } = await import(`${S}engine/inspection.ts`);
const { ASSESSMENT, ENVIRONMENTS, INSPECT_VARIANTS } = await import(`${S}data/index.ts`);
const { ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT, REQUIRED_INSPECTIONS } = await import(`${S}units.ts`);
const { SAFETY_LESSON_02 } = await import(`${S}data/lesson02.ts`);
const M2 = await import(`${S}art/c_exposure/model.ts`);
const { BOX, objectPoint } = await import(`${S}art/d_scene/geometry.ts`);
const { BADGE, SPOT, spotRects, spotsOverlap } = await import(`${S}art/d_scene/spots.ts`);

const PAGE18 = `${SP}pages/SafetyAssessmentPage.tsx`;
const PAGE15 = `${SP}pages/SafetyInspectorPage.tsx`;
const SCREEN = `${SP}SafetyLabScreen.tsx`;

const walkSrc = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((n) => {
    const p = `${dir}/${n}`;
    return statSync(join(ROOT, p)).isDirectory() ? walkSrc(p) : /\.tsx?$/.test(p) ? [p] : [];
  });

const allCorrect = (): Record<string, string> => Object.fromEntries(ASSESSMENT.map((i: { id: string; correctId: string }) => [i.id, i.correctId]));

describe('S-C-001 / S-C-002: a pass outlives its page for the visit', () => {
  it('the session record only ever adds, and hands out copies', () => {
    const s = createSafetySession();
    assert.deepEqual([...s.units()], []);
    s.bank([ASSESSMENT_UNIT]);
    s.bank([ASSESSMENT_UNIT]);
    s.bank([]);
    assert.deepEqual([...s.units()], [ASSESSMENT_UNIT]);
    const copy = s.units();
    copy.clear();
    copy.add('made_up');
    assert.deepEqual([...s.units()], [ASSESSMENT_UNIT], 'a caller cannot change what is banked');
    // F3 + B6 (owner answers 2026-12-15): the session also keeps WORK IN PROGRESS (keep / kept / drop). None of the
    // three touches a pass: there is still no way to take one pass away.
    assert.deepEqual(Object.keys(s).sort(), ['bank', 'drop', 'keep', 'kept', 'reset', 'units'], 'no way to take one pass away');
    s.keep('work', 1);
    s.drop('work');
    s.drop(ASSESSMENT_UNIT);
    assert.deepEqual([...s.units()], [ASSESSMENT_UNIT], 'dropping kept work never drops a pass');
  });

  it('START OVER (the learner’s own practice reset) empties it; nothing else does', () => {
    const s = createSafetySession();
    s.bank([ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT, 'inspect_studio']);
    assert.equal(assessmentPassed(s.units()), true);
    s.reset();
    assert.equal(s.units().size, 0, 'page 18 and Lesson 15 start fresh with every other page');
    s.bank(['inspect_touring']);
    assert.deepEqual([...s.units()], ['inspect_touring'], 'and it records again afterwards');
  });

  it('PagedLab: the START OVER hook is optional, fires only from the reset, and only the Safety, Grounding and Electronics Workbench labs use it', () => {
    const shell = code('src/screens/lab/kit/PagedLab.tsx');
    assert.match(shell, /onStartOver\?: \(\) => void;/, 'optional: every other paged lab is unchanged');
    assert.equal((shell.match(/onStartOver\?\.\(\)/g) ?? []).length, 1);
    const reset = shell.slice(shell.indexOf('const doReset = () => {'), shell.indexOf('const confirmReset = () => {'));
    assert.match(reset, /setPage\(0\);\s*(?:ownScrollUntilRef\.current = Date\.now\(\) \+ OWN_SCROLL_MS;\s*)?scrollRef\.current\?\.scrollTo\(\{ y: 0, animated: false \}\);\s*onStartOver\?\.\(\);/);
    // …and the lab itself starts again (pass 2, S2-014): START OVER on page 1 left Lesson 1 mounted with its old answers.
    assert.match(code(SCREEN), /onStartOver=\{\(\) => \{\s*session\.reset\(\);\s*setRun\(\(n\) => n \+ 1\);\s*\}\}/);
    assert.match(code(SCREEN), /<PagedLab\s+key=\{run\}/);
    // The Grounding lab joined on 2026-12-15 (owner answers F3 + B6, fixer LF): START OVER drops the capstone's
    // answers kept for the visit and starts a new run, the same way (test/answers1215_LF_20261215.test.ts).
    // The Electronics Workbench lab joined on 2026-12-16 (owner's answer to HOLD 9): START OVER drops each page's kept bench, cards and case state; test/electronicsReviewLead_20261215.test.ts
    const users = walkSrc('src').filter((f) => /\bonStartOver=/.test(read(f)));
    assert.deepEqual(users.sort(), ['src/screens/lab/electronics/ElectronicsWorkbenchLabScreen.tsx', 'src/screens/lab/grounding/GroundingElectricalLabScreen.tsx', SCREEN].sort());
  });

  it('page 18: pass Part 1, leave the page, come back: Part 1 is still passed', () => {
    const session = createSafetySession();
    // on the page: every decision right → Part 1 banked, by the same call the page makes
    const r = evaluateDecisions(allCorrect());
    assert.equal(r.passed, true);
    session.bank(recordAssessmentPass(new Set(), { decisions: r }).added);
    // the page is unmounted (PREV / NEXT / CONTENTS / a lesson link) and drawn again, not yet done
    const seeded = new Set<string>([...session.units()]);
    assert.ok(seeded.has(ASSESSMENT_UNIT), 'Part 1 comes back passed');
    assert.equal(assessmentPassed(seeded), false, 'one gate alone is not the whole assessment');
    // a failed later attempt takes nothing away
    session.bank(recordAssessmentPass(new Set(), { decisions: evaluateDecisions({}) }).added);
    session.bank(recordAssessmentPass(new Set(), { inspection: { passed: false } }).added);
    assert.deepEqual([...session.units()], [ASSESSMENT_UNIT]);
    // Part 2 passed on a later visit to the page completes it
    session.bank(recordAssessmentPass(new Set(), { inspection: { passed: true } }).added);
    assert.equal(assessmentPassed(session.units()), true);
  });

  it('Lesson 15: a passed required inspection comes back; a practice site banks nothing', () => {
    const session = createSafetySession();
    const studio = inspectionUnit('studio');
    assert.equal(studio, 'inspect_studio');
    assert.equal(recordInspectionPass(new Set(), 'studio', { passed: true }).added, true);
    session.bank([studio]);
    const seeded = session.units();
    assert.ok(seeded.has('inspect_studio'));
    assert.equal(REQUIRED_INSPECTIONS.every((u: string) => seeded.has(u)), false, 'the second required site is still open');
    assert.equal(inspectionUnit('festival'), undefined, 'an open-practice site has no unit to bank');
    session.bank(['inspect_touring']);
    assert.equal(REQUIRED_INSPECTIONS.every((u: string) => session.units().has(u)), true);
  });

  it('a sign-out or a change of account (the session epoch) drops what was banked; the same session keeps it', () => {
    let epoch = 3;
    const s = createSafetySession(() => epoch);
    s.bank([ASSESSMENT_UNIT, 'inspect_studio']);
    assert.equal(s.units().size, 2, 'same epoch: kept (a guest who signs in keeps the visit)');
    epoch = 4;
    assert.equal(s.units().size, 0, 'the next person inherits nothing');
    s.bank([FINAL_INSPECTION_UNIT]);
    assert.deepEqual([...s.units()], [FINAL_INSPECTION_UNIT]);
    // banking straight after a change never revives the old passes
    epoch = 5;
    s.bank(['inspect_touring']);
    assert.deepEqual([...s.units()], ['inspect_touring']);
  });

  it('the lab screen owns one record per mount (never at module scope) and hands it to the pages', () => {
    const c = code(SCREEN);
    assert.match(c, /const \[session\] = useState\(\(\) => createSafetySession\(sessionCarryEpoch\)\);/);
    assert.match(c, /<SafetySessionContext\.Provider value=\{session\}>\{lab\}<\/SafetySessionContext\.Provider>/);
    assert.doesNotMatch(c, /^(const|let|var) \w+ = createSafetySession\(/m, 'a module-level record would outlive the lab screen');
    assert.match(code(`${SP}pages/safetySession.ts`), /createContext<SafetySession \| null>\(null\)/);
  });

  it('page 18 seeds from the record and banks each gate where it is passed', () => {
    const a = code(PAGE18);
    assert.match(a, /const session = useSafetySession\(\);/);
    assert.match(a, /useState<Set<string>>\(\(\) => new Set\(\[\.\.\.\(ctx\.isDone \? BOTH_GATES : \[\]\), \.\.\.\(session\?\.units\(\) \?\? \[\]\)\]\)\)/);
    assert.match(a, /session\?\.bank\(recordAssessmentPass\(new Set\(\), \{ decisions: r \}\)\.added\);/);
    assert.match(a, /session\?\.bank\(recordAssessmentPass\(new Set\(\), \{ inspection: r \}\)\.added\);/);
    // the promise the fix makes true
    assert.match(a, /Part 1 is passed\. It stays passed for this visit to the lab, whatever happens on a later attempt\./);
  });

  it('Lesson 15 seeds from the record and banks a passed required site', () => {
    const p = code(PAGE15);
    assert.match(p, /const session = useSafetySession\(\);/);
    assert.match(p, /useState<Set<string>>\(\(\) => new Set\(\[\.\.\.\(ctx\.isDone \? REQUIRED_INSPECTIONS : \[\]\), \.\.\.\(session\?\.units\(\) \?\? \[\]\)\]\)\)/);
    assert.match(p, /if \(!r\.passed\) return;\s*const unit = inspectionUnit\(env\.id\);\s*if \(unit\) session\?\.bank\(\[unit\]\);/);
  });

  it('memory only: no device storage, no server write and no credit in the record or the pages', () => {
    for (const f of [`${SP}engine/sessionUnits.ts`, `${SP}pages/safetySession.ts`, PAGE18, PAGE15]) {
      assert.doesNotMatch(code(f), /createLocalStore|AsyncStorage|SecureStore|localStorage|supabase|markLabUnit|registerLabUnits|reportTrainingComplete|labCompletion/, f);
    }
    // Phase 6 (2026-12-15, MD:D89): the lab SCREEN now banks credit, one unit per counted page, through the
    // shared completion store and only from the shell's onPageDone and the back-fill (test/answers1215_P6).
    // The visit record above is still memory only, and the screen still touches no storage or server itself.
    assert.doesNotMatch(code(SCREEN), /createLocalStore|AsyncStorage|SecureStore|localStorage|supabase|reportTrainingComplete/, SCREEN);
    assert.match(code(SCREEN), /import \{ markLabUnit, registerLabUnits \} from '\.\.\/\.\.\/\.\.\/features\/lab\/labCompletion';/);
    assert.doesNotMatch(code(`${SP}engine/sessionUnits.ts`), /^import /m, 'the record is pure: it imports nothing');
  });
});

describe('S-C-003: the open site is not restarted by tapping it again', () => {
  it('choose() returns before it touches the attempt when the site is already open', () => {
    const p = code(PAGE15);
    const m = /const choose = \(id: EnvironmentId\) => \{([\s\S]*?)\n  \};/.exec(p);
    assert.ok(m, 'choose() not found');
    const body = m![1];
    assert.match(body, /if \(id === envId\) return;/);
    assert.ok(body.indexOf('if (id === envId) return;') < body.indexOf('setAttempt('), 'the guard comes before the restart');
    assert.ok(body.indexOf('if (id === envId) return;') < body.indexOf('setEnvId('));
    // the deliberate restart is still there
    assert.match(p, /onStartAgain=\{\(\) => \{\n\s*setAttempt\(\(n\) => n \+ 1\);/);
    assert.match(p, /startAgainLabel="START THIS SITE AGAIN"/);
  });
});

describe('S-C-005: a Lesson 2 lock after QUIET BREAK names the way out', () => {
  const P = code(`${SP}pages/SafetyLesson02Page.tsx`);
  const labels: string[] = (SAFETY_LESSON_02.interaction.controls as { label: string }[]).map((c) => c.label);

  it('QUIET BREAK selects the new break, so MEASURED and LEVEL are locked right after it', () => {
    const p = M2.toggleBreak(M2.START);
    assert.equal(M2.selectedSeg(p)?.kind, 'break');
    // the way out the words name is real: selecting another segment unlocks
    const other = p.segs.find((s: { kind: string }) => s.kind !== 'break');
    assert.ok(other);
    assert.notEqual(M2.selectedSeg(M2.select(p, other.id))?.kind, 'break');
  });

  it('the MEASURED lock says why and how to unlock, with the real control names', () => {
    const m = /const MEASURED_LOCKED_BREAK = '([^']+)';/.exec(P);
    assert.ok(m, 'MEASURED_LOCKED_BREAK not found');
    const text = m![1];
    assert.equal(text, 'A quiet break has no level to measure. Select or add another segment in SEGMENTS to use MEASURED.');
    for (const name of ['SEGMENTS', 'MEASURED']) assert.ok(labels.includes(name), `${name} is a real control`);
    assert.match(P, /isBreak \? \{ locked: MEASURED_LOCKED_BREAK \} : null\)/);
    assert.doesNotMatch(P, /A quiet break is declared below the model’s range\./, 'the opaque reason is gone');
  });

  it('the LEVEL / DISTANCE lock on a break names the way out too', () => {
    const m = /const LEVEL_LOCKED_BREAK = `([^`]+)`;/.exec(P);
    assert.ok(m, 'LEVEL_LOCKED_BREAK not found');
    assert.match(m![1], /so it has no level to set\. Select or add another segment in SEGMENTS to set a level\.$/);
    assert.equal((P.match(/isBreak \? \{ locked: LEVEL_LOCKED_BREAK \}/g) ?? []).length, 2, 'LEVEL and DISTANCE');
  });

  it('every lock reason on the page says what to do (no reason without a way out)', () => {
    const reasons = [
      ...[...P.matchAll(/locked: '([^']+)'/g)].map((x) => x[1]),
      ...[...P.matchAll(/locked: `([^`]+)`/g)].map((x) => x[1]),
      ...[...P.matchAll(/const \w+_LOCKED_\w+ = ['`]([^'`]+)['`];/g)].map((x) => x[1]),
    ];
    assert.ok(reasons.length >= 5);
    for (const r of reasons) assert.match(r, /\b(Select|Set|Remove)\b/, `"${r}" names no way out`);
  });
});

describe('S-C-006: the Lesson 1 drawing is built once', () => {
  const A = code(`${SP}art/rehearsalRoom/scene.tsx`);
  it('the figure is memoised and the scene is one element made once', () => {
    assert.match(A, /export const RehearsalRoomFigure = memo\(function RehearsalRoomFigure\(/);
    assert.match(A, /^const DRAWING = <Drawing \/>;$/m);
    assert.match(A, /^const drawRoom = \(\) => DRAWING;$/m);
    assert.match(A, /draw=\{drawRoom\}/);
    assert.doesNotMatch(A, /draw=\{\(\) =>/, 'a new scene element on every render');
  });
  it('the page hands it only the lesson’s own constants, so a card tap never reaches it', () => {
    const P = code(`${SP}pages/SafetyCardLessonPage.tsx`);
    assert.match(P, /<RehearsalRoomFigure keyItems=\{L\.figure\.key\} a11yLabel=\{L\.figure\.caption\} points=\{L\.points\} \/>/);
  });
  it('performance only: the scene still draws every part it drew', () => {
    for (const part of ['<Room ', '<DoorGap ', '<SeatRow ', '<ExitDoor ', '<StageDeck ', '<TrussSpan ', '<OverheadFixture ', '<AisleRunner ', '<Console ', '<CableRun ', '<RoadCase ', '<PersonMark ', '<HazardMark ']) {
      assert.ok(A.includes(part), `${part} is no longer drawn`);
    }
  });
});

describe('S-C-008: the pages follow a "done" that arrives late', () => {
  it('page 18: both gates read passed once ctx.isDone turns true', () => {
    const a = code(PAGE18);
    assert.match(a, /useEffect\(\(\) => \{\s*if \(ctx\.isDone\) setUnits\(\(u\) => \(assessmentPassed\(u\) \? u : new Set\(\[\.\.\.u, \.\.\.BOTH_GATES\]\)\)\);\s*\}, \[ctx\.isDone\]\);/);
    assert.match(a, /const BOTH_GATES = \[ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT\] as const;/);
  });
  it('Lesson 15: the required sites and the checks follow it', () => {
    const p = code(PAGE15);
    assert.match(
      p,
      /useEffect\(\(\) => \{\s*if \(!ctx\.isDone\) return;\s*setChecksDone\(true\);\s*setUnits\(\(u\) => \(REQUIRED_INSPECTIONS\.every\(\(x\) => u\.has\(x\)\) \? u : new Set\(\[\.\.\.u, \.\.\.REQUIRED_INSPECTIONS\]\)\)\);\s*\}, \[ctx\.isDone\]\);/,
    );
  });
});

describe('S-C-009: the touch areas on an inspection plan never overlap', () => {
  type Pt = { x: number; y: number };
  type Area = { left: number; top: number; width: number; height: number };
  const SETS: { name: string; ids: string[]; at: Pt[] }[] = [
    ...ENVIRONMENTS.map((e: { id: string }) => ({ name: e.id, objs: inspectionObjects(e) })),
    ...INSPECT_VARIANTS.map((v: { id: string; env: string; objectIds: readonly string[] }) => ({ name: v.id, objs: inspectionObjects(ENVIRONMENTS.find((e: { id: string }) => e.id === v.env), v.objectIds) })),
  ].map((s: { name: string; objs: { id: string; at: Pt }[] }) => ({ name: s.name, ids: s.objs.map((o) => o.id), at: s.objs.map((o) => objectPoint(o.at)) }));
  /** The drawing's width on a phone: the screen less the page's 16 pt margins. */
  const layout = (screenW: number) => {
    const k = Math.min(1.6, (screenW - 32) / BOX.w);
    return SETS.map((s) => {
      const pts = s.at.map((p) => ({ x: p.x * k, y: p.y * k }));
      return { ...s, pts, areas: spotRects(pts, { w: BOX.w * k, h: BOX.h * k }) as Area[] };
    });
  };
  const holdsBadge = (a: Area, p: Pt) => a.left <= p.x - BADGE / 2 + 1e-6 && a.top <= p.y - BADGE / 2 + 1e-6 && a.left + a.width >= p.x + BADGE / 2 - 1e-6 && a.top + a.height >= p.y + BADGE / 2 - 1e-6;
  const old = (p: Pt): Area => ({ left: p.x - SPOT / 2, top: p.y - SPOT / 2, width: SPOT, height: SPOT });

  it('the sizes are the ones the scene always used', () => {
    assert.equal(BADGE, 26);
    assert.equal(SPOT, 44);
    assert.equal(SETS.length, ENVIRONMENTS.length + INSPECT_VARIANTS.length);
  });

  it('the bug was real: on a 375-wide phone the old 44 pt squares overlapped', () => {
    let n = 0;
    for (const s of layout(375)) for (let i = 0; i < s.pts.length; i++) for (let j = i + 1; j < s.pts.length; j++) if (spotsOverlap(old(s.pts[i]), old(s.pts[j]))) n++;
    assert.ok(n > 0);
  });

  for (const w of [320, 360, 375, 390, 430, 768]) {
    it(`${w}-wide: no two touch areas overlap, on any site or final-inspection variant`, () => {
      for (const s of layout(w)) {
        for (let i = 0; i < s.areas.length; i++) for (let j = i + 1; j < s.areas.length; j++) assert.equal(spotsOverlap(s.areas[i], s.areas[j]), false, `${s.name}: ${s.ids[i]} / ${s.ids[j]}`);
      }
    });
  }

  for (const w of [360, 375, 390, 430, 768]) {
    it(`${w}-wide: every touch area is at least 44 pt each way and holds its whole badge`, () => {
      for (const s of layout(w)) {
        s.areas.forEach((a, i) => {
          assert.ok(a.width >= SPOT - 1e-6 && a.height >= SPOT - 1e-6, `${s.name} ${s.ids[i]}: ${a.width.toFixed(1)} × ${a.height.toFixed(1)}`);
          assert.ok(holdsBadge(a, s.pts[i]), `${s.name} ${s.ids[i]}: its badge is not wholly inside its own area`);
        });
      }
    });
  }

  it('a tap between two close badges opens the nearer one', () => {
    let checked = 0;
    const inside = (a: Area, p: Pt) => p.x > a.left && p.x < a.left + a.width && p.y > a.top && p.y < a.top + a.height;
    for (const s of layout(375)) {
      for (let i = 0; i < s.pts.length; i++) {
        for (let j = i + 1; j < s.pts.length; j++) {
          if (!spotsOverlap(old(s.pts[i]), old(s.pts[j]))) continue;
          const [a, b] = [s.pts[i], s.pts[j]];
          // one third and two thirds of the way from a to b
          const nearA = { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 };
          const nearB = { x: a.x + ((b.x - a.x) * 2) / 3, y: a.y + ((b.y - a.y) * 2) / 3 };
          assert.ok(inside(s.areas[i], nearA) && !inside(s.areas[j], nearA), `${s.name}: a tap nearer ${s.ids[i]} opens it`);
          assert.ok(inside(s.areas[j], nearB) && !inside(s.areas[i], nearB), `${s.name}: a tap nearer ${s.ids[j]} opens it`);
          checked++;
        }
      }
    }
    assert.ok(checked > 0);
  });

  it('a badge with no close neighbor keeps exactly the square it had', () => {
    for (const s of layout(375)) {
      s.pts.forEach((p, i) => {
        const alone = s.pts.every((q, j) => j === i || !spotsOverlap(old(p), old(q)));
        if (!alone) return;
        const a = s.areas[i];
        const o = old(p);
        for (const key of ['left', 'top', 'width', 'height'] as const) assert.ok(Math.abs(a[key] - o[key]) < 1e-6, `${s.name} ${s.ids[i]}: ${key}`);
      });
    }
    // and with no bounds given, a lone point is the plain centered square
    assert.deepEqual(spotRects([{ x: 100, y: 100 }]), [{ left: 78, top: 78, width: 44, height: 44 }]);
  });

  it('two badges side by side: the areas meet halfway and grow back on the free side', () => {
    const [a, b] = spotRects([{ x: 100, y: 100 }, { x: 130, y: 100 }]);
    assert.deepEqual(a, { left: 71, top: 78, width: 44, height: 44 });
    assert.deepEqual(b, { left: 115, top: 78, width: 44, height: 44 });
    // stacked: the same on the other axis
    const [c, d] = spotRects([{ x: 100, y: 100 }, { x: 104, y: 128 }]);
    assert.deepEqual([c.top, c.height, d.top, d.height], [70, 44, 114, 44]);
  });

  it('HOLD, shrink-only: what is left on a 320-wide phone, all on the House of Worship plan', () => {
    // At this scale two worship badges (solo_sub, dolly_stored) are drawn closer
    // together than one badge is wide, so the badges themselves touch and no
    // touch area can hold both whole. Mending it means moving a drawn object:
    // the owner's call. These lists may only shrink.
    // SHRUNK 2026-12-15 (pass 2 again, checker C2B-05): cable_pathway was 38 pt
    // wide; its badge moved with its channel to the left wall and its touch
    // area is whole now, so NARROW is empty and the floor is 44.
    const TOUCHING = new Set(['solo_sub', 'dolly_stored']);
    const NARROW = new Set<string>();
    for (const s of layout(320)) {
      s.areas.forEach((a, i) => {
        assert.ok(a.width >= SPOT - 1e-6 && a.height >= SPOT - 1e-6, `${s.name} ${s.ids[i]}: ${a.width.toFixed(1)} × ${a.height.toFixed(1)}`);
        if (!holdsBadge(a, s.pts[i])) assert.ok(s.name.startsWith('worship') && TOUCHING.has(s.ids[i]), `${s.name} ${s.ids[i]}: its badge is not wholly inside its own area at 320 wide`);
        if (a.width < SPOT - 1e-6 || a.height < SPOT - 1e-6) assert.ok(s.name.startsWith('worship') && NARROW.has(s.ids[i]), `${s.name} ${s.ids[i]}: a new touch area under 44 pt at 320 wide`);
      });
    }
  });

  it('the scene places each touch area from spots.ts and each badge from its own point', () => {
    const c = code(`${SP}art/d_scene/scene.tsx`);
    assert.match(c, /import \{ BADGE, SPOT, spotRects \} from '\.\/spots';/);
    assert.match(c, /const areas = spotRects\(pts, \{ w: BOX\.w \* k, h: BOX\.h \* k \}\);/);
    assert.match(c, /style=\{\{ position: 'absolute', left: a\.left, top: a\.top, width: a\.width, height: a\.height \}\}/);
    assert.match(c, /left: cx - BADGE \/ 2,\s*top: cy - BADGE \/ 2,/);
    assert.doesNotMatch(c, /left: p\.x \* k - SPOT \/ 2/, 'the old centered square, which overlapped');
    assert.doesNotMatch(c, /^const (BADGE|SPOT) = /m, 'one definition, in spots.ts');
  });
});

describe('S-C-010: after FINISH the result stands', () => {
  it('opening an object marks it inspected only while the inspection is open', () => {
    const w = code(`${SP}pages/InspectorWorkbench.tsx`);
    assert.match(w, /const locked = !!result;/);
    assert.match(w, /const open = \(id: string\) => \{\s*setOpenId\(id\);\s*if \(!locked && !records\[id\]\?\.inspected\) setRecords\(/);
  });
});

describe('S-C-011: the words over a drawing are hidden from a screen reader', () => {
  const ART = walkSrc(`${SP}art`).filter((f) => f.endsWith('.tsx'));
  const users = ART.filter((f) => /<FigLabels\b/.test(code(f)));

  it('the wrapper hides its children on iOS, Android and the web, takes no touches and fills the frame', () => {
    const c = code(`${SP}art/figureWords.tsx`);
    assert.match(c, /<View style=\{styles\.fill\} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>/);
    assert.match(c, /fill: \{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 \}/);
  });

  it('every safety drawing that lays words over itself wraps them', () => {
    assert.ok(users.length >= 9, `only ${users.length} drawings found`);
    for (const f of users) {
      const c = code(f);
      assert.match(c, /import \{ FigWords \} from '\.\.\/figureWords';/, f);
      const outside = c.replace(/<FigWords>[\s\S]*?<\/FigWords>/g, '');
      assert.doesNotMatch(outside, /<FigLabels\b/, `${f}: words outside FigWords`);
    }
  });

  it('touch spots and walk anchors stay outside the hidden layer, with their own labels', () => {
    for (const f of [`${SP}art/b_common/BFigure.tsx`, `${SP}art/d_scene/scene.tsx`]) {
      const c = code(f);
      const hidden = (c.match(/<FigWords>[\s\S]*?<\/FigWords>/g) ?? []).join('\n');
      assert.doesNotMatch(hidden, /<Pressable|<WalkAnchor|ZoneAnchors/, `${f}: something reachable was hidden`);
      assert.match(c.replace(/<FigWords>[\s\S]*?<\/FigWords>/g, ''), /<Pressable[\s\S]*?accessibilityLabel=/, f);
    }
    for (const f of users) {
      const hidden = (code(f).match(/<FigWords>[\s\S]*?<\/FigWords>/g) ?? []).join('\n');
      assert.doesNotMatch(hidden, /<Pressable|<WalkAnchor|ZoneAnchors/, `${f}: something reachable was hidden`);
    }
  });
});

describe('Lesson 7 (phone walk 2026-12-14): a plate is as wide as its words need', () => {
  const GEO = `${SP}art/c_stability/geometry.ts`;
  const SCENE = code(`${SP}art/c_stability/scene.tsx`);
  // The stage is 354 pt wide on a 375 x 812 phone. Widths measured there, in pt, at the plate's 10 pt type.
  const MEASURED: Record<string, number> = {
    'HOLD · PENDING QUALIFIED CORRECTION': 179.6,
    'STOP · NEVER APPROACH OR CATCH IT': 169.4,
    'HOLD · CHOOSE A RESPONSE': 125.3,
    'NO HAZARD SHOWN': 85.8,
    'SCENE · APPROVED PAIRING': 119.7,
    'SCENE · STACKED ON CASE': 113,
    'SCENE · LEG BLOCKED': 93.1,
    'SCENE · UNBRAKED RACK': 108.3,
    'SCENE · PUBLIC NEARBY': 103.8,
  };
  const HAZARD = ['SCENE · STACKED ON CASE', 'SCENE · LEG BLOCKED', 'SCENE · UNBRAKED RACK', 'SCENE · PUBLIC NEARBY'];
  const HOLDS = ['HOLD · PENDING QUALIFIED CORRECTION', 'STOP · NEVER APPROACH OR CATCH IT', 'HOLD · CHOOSE A RESPONSE'];
  it('the words the test measures are the words the drawing prints', () => {
    for (const t of HOLDS) assert.ok(SCENE.includes(`text: '${t}'`), t);
    assert.ok(SCENE.includes("text: 'NO HAZARD SHOWN'"));
    assert.match(SCENE, /const left = \{ text: `SCENE · \$\{sc\?\.label \?\? ''\}`/);
  });
  it('THE BUG: at 375 wide every hazard scene shows its whole right plate and its whole left plate', async () => {
    const G = await import(new URL(`../${GEO}`, import.meta.url).href);
    const L = G.stabLayout(354, 420, 1);
    assert.ok(L.plateR.w - 6 < MEASURED['HOLD · PENDING QUALIFIED CORRECTION'], 'two equal halves cut the line (the fault)');
    for (const left of HAZARD) {
      for (const right of HOLDS) {
        const P = G.plateRects(L, left, right);
        assert.ok(P.plateR.w - 6 >= MEASURED[right], `${right}: ${P.plateR.w - 6} pt of room`);
        assert.ok(P.plateL.w - 6 >= MEASURED[left], `${left}: ${P.plateL.w - 6} pt of room beside "${right}"`);
      }
    }
    const P = G.plateRects(L, 'SCENE · APPROVED PAIRING', 'NO HAZARD SHOWN');
    assert.ok(P.plateL.w - 6 >= MEASURED['SCENE · APPROVED PAIRING']);
  });
  it('two equal halves whenever both lines fit, so the plates hold still while the offset slider moves', async () => {
    const G = await import(new URL(`../${GEO}`, import.meta.url).href);
    const L = G.stabLayout(354, 420, 1);
    for (const left of ['INSIDE · IN THIS MODEL ONLY', 'THRESHOLD · ON THE EDGE', 'OUTSIDE · WOULD TIP', 'NO VALUE']) {
      for (const right of ['CONDITION: NONE', 'HOLD · UNKNOWN RATING']) {
        const P = G.plateRects(L, left, right);
        assert.equal(P.plateL.w, L.plateL.w, `${left} | ${right}`);
        assert.equal(P.plateR.x, L.plateR.x);
        assert.equal(P.plateR.w, L.plateR.w);
      }
    }
  });
  it('the plates keep their gap and their total width at every size, and neither is ever squeezed to nothing', async () => {
    const G = await import(new URL(`../${GEO}`, import.meta.url).href);
    for (const [w, ts] of [[299, 1], [354, 1], [354, 1.3], [700, 1]] as const) {
      const L = G.stabLayout(w, 420, ts);
      const gap = L.plateR.x - (L.plateL.x + L.plateL.w);
      for (const left of [...HAZARD, 'SCENE · APPROVED PAIRING']) {
        for (const right of [...HOLDS, 'NO HAZARD SHOWN']) {
          const P = G.plateRects(L, left, right);
          assert.ok(Math.abs(P.plateL.w + P.plateR.w - (L.plateL.w + L.plateR.w)) < 0.001);
          assert.ok(Math.abs(P.plateR.x - (P.plateL.x + P.plateL.w) - gap) < 0.001);
          assert.ok(Math.abs(P.plateR.x + P.plateR.w - (L.plateR.x + L.plateR.w)) < 0.001, 'the right edge stays put');
          assert.ok(P.plateL.w > 0.3 * (L.plateL.w + L.plateR.w) && P.plateR.w > 0.3 * (L.plateL.w + L.plateR.w));
        }
      }
    }
  });
  it('RATCHET: the plate behind the words, the words and the guide’s HOLD anchor all use the same rectangles', () => {
    assert.equal(SCENE.split('plateRects(L, ').length - 1, 3);
    assert.doesNotMatch(SCENE, /L\.plate[LR]\b/);
    assert.match(SCENE, /const hold = plateRects\(L, words\.left\.text, words\.right\.text\)\.plateR;/);
  });
});
