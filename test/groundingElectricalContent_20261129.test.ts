/**
 * Grounding & Electrical Fundamentals Lab — content validation (Phase 2,
 * owner go 2026-11-29). Pins the shape and the safety wording of the lesson
 * and capstone data (src/screens/lab/grounding/data): unique ids, every
 * correct answer exists, every choice explained, 2–3 checks per lesson, units
 * match units.ts, every drawing has a key, 15 capstone items of which C01–C09
 * are critical (owner decision D5), and no banned learner wording (D6, D10,
 * spec §18). Scoring logic is Phase 3 (evaluateCapstone).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GROUNDING_LESSONS, CAPSTONE, CAPSTONE_INTRO } from '../src/screens/lab/grounding/data/index.ts';
import { CAPSTONE_DISCLAIMER } from '../src/screens/lab/grounding/data/capstone.ts';
import { GROUNDING_LESSON_UNITS, GROUNDING_UNITS, CAPSTONE_UNIT, GROUNDING_LAB_KEY } from '../src/screens/lab/grounding/units.ts';
import type { Choice, LessonDef } from '../src/screens/lab/grounding/labTypes.ts';
import { WALK_BUDGET } from '../src/features/lab/walkthrough/types.ts';

/** Every learner-facing string in a value (keys like id/anchor/unit skipped). */
const NON_TEXT_KEYS = new Set(['id', 'correctId', 'unit', 'checkUnit', 'anchor', 'control', 'value', 'lessonRef', 'production', 'kind', 'introduces']);
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NON_TEXT_KEYS.has(k)) strings(x, out);
  return out;
}

function checkChoices(where: string, choices: Choice[], correctId: string) {
  assert.ok(choices.length >= 2 && choices.length <= 4, `${where}: 2–4 choices`);
  const ids = choices.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, `${where}: duplicate choice id`);
  assert.ok(ids.includes(correctId), `${where}: correctId ${correctId} is not a choice`);
  for (const c of choices) {
    assert.ok(c.text.trim().length > 0, `${where}/${c.id}: empty text`);
    assert.ok(c.why.trim().length > 0, `${where}/${c.id}: every choice needs a why`);
  }
}

describe('grounding lab: lessons', () => {
  it('has the 12 lessons in order, matching units.ts', () => {
    assert.equal(GROUNDING_LESSONS.length, 12);
    GROUNDING_LESSONS.forEach((l, i) => assert.equal(l.num, i + 1, `${l.id} num`));
    assert.deepEqual(GROUNDING_LESSONS.map((l) => l.id), Object.keys(GROUNDING_LESSON_UNITS));
    for (const l of GROUNDING_LESSONS) {
      assert.deepEqual([l.interaction.unit, l.checkUnit], [...GROUNDING_LESSON_UNITS[l.id]], `${l.id} units`);
    }
  });

  it('every lesson follows the lesson standard (spec §3)', () => {
    for (const l of GROUNDING_LESSONS) {
      assert.ok(l.title && l.purpose && l.takeaway, `${l.id}: title/purpose/takeaway`);
      assert.ok(l.points.length >= 2 && l.points.length <= 5, `${l.id}: 2–5 points`);
      assert.ok(l.checks.length >= 2 && l.checks.length <= 3, `${l.id}: 2–3 checks`);
      assert.ok(l.figure.caption && l.figure.key.length > 0, `${l.id}: the drawing carries its key`);
      assert.ok(l.walkthrough.length >= 1, `${l.id}: walkthrough steps`);
      const nn = String(l.num).padStart(2, '0');
      const anchors = (a: string | readonly string[]) => (typeof a === 'string' ? [a] : [...a]);
      const stepIds = l.walkthrough.map((s) => s.id);
      assert.equal(new Set(stepIds).size, stepIds.length, `${l.id}: duplicate walkthrough step id`);
      const tourIds = l.tour.map((t) => t.id);
      assert.ok(l.tour.length >= 1, `${l.id}: a Tour`);
      assert.equal(new Set(tourIds).size, tourIds.length, `${l.id}: duplicate tour id`);
      const covered = new Set<string>();
      for (const s of [...l.walkthrough, ...l.tour]) {
        assert.ok(s.id && /^[a-z0-9_]+$/.test(s.id), `${l.id}: step/tour id ${s.id}`);
        for (const a of anchors(s.anchor)) {
          assert.match(a, new RegExp(`^ge\\.${nn}\\.[a-z0-9_]+$`), `${l.id}: anchor ${a}`);
          covered.add(a.split('.')[2]);
        }
      }
      for (const t of l.tour) assert.ok(t.says.length <= WALK_BUDGET.tourLine, `${l.id}/${t.id}: tour line ${t.says.length} chars (walkthrough budget ${WALK_BUDGET.tourLine}, types.ts WALK_BUDGET)`);
      for (const x of l.introduces) assert.ok(covered.has(x), `${l.id}: introduces '${x}' but no Tour stop or step points at it (H7)`);
      for (const s of l.walkthrough) {
        if (s.target && ['card', 'state', 'case', 'scenario'].includes(s.target.control) && l.interaction.kind === 'cards') {
          assert.equal(s.showMe, false, `${l.id}/${s.id}: card choices never get "Show me"`);
        }
      }
      for (const q of l.checks) checkChoices(`${l.id}/${q.id}`, q.choices, q.correctId);
      const ia = l.interaction;
      if (ia.kind === 'cards') {
        assert.ok(ia.cards.length > 0, `${l.id}: cards`);
        for (const c of ia.cards) checkChoices(`${l.id}/${c.id}`, c.choices, c.correctId);
      } else {
        assert.ok(ia.states.length > 0, `${l.id}: states`);
      }
    }
  });

  it('ids are unique across the whole lab', () => {
    const ids: string[] = [];
    for (const l of GROUNDING_LESSONS) {
      ids.push(...l.checks.map((q) => q.id));
      if (l.interaction.kind === 'cards') ids.push(...l.interaction.cards.map((c) => c.id));
      else ids.push(...l.interaction.states.map((s) => `${l.id}:${s.id}`));
    }
    ids.push(...CAPSTONE.map((c) => c.id));
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    assert.deepEqual(dup, [], 'duplicate ids');
  });
});

describe('grounding lab: capstone', () => {
  it('has C01–C15 in order, C01–C09 critical (D5)', () => {
    assert.deepEqual(CAPSTONE.map((c) => c.id), Array.from({ length: 15 }, (_, i) => `C${String(i + 1).padStart(2, '0')}`));
    assert.deepEqual(CAPSTONE.filter((c) => c.critical).map((c) => c.id), ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09']);
  });

  it('every item has one correct answer, 2–3 explained wrong ones, a rationale and a real lesson link', () => {
    const lessonIds = new Set(GROUNDING_LESSONS.map((l) => l.id));
    for (const c of CAPSTONE) {
      checkChoices(c.id, c.choices, c.correctId);
      assert.ok(c.choices.length >= 3, `${c.id}: one correct + 2–3 distractors`);
      assert.ok(c.situation && c.prompt && c.rationale, `${c.id}: situation/prompt/rationale`);
      assert.ok(lessonIds.has(c.lessonRef), `${c.id}: lessonRef ${c.lessonRef}`);
    }
  });

  it('uses all three productions, each introduced', () => {
    const used = new Set(CAPSTONE.map((c) => c.production));
    assert.deepEqual([...used].sort(), ['installed_av', 'portable_pa', 'studio']);
    for (const p of used) assert.ok(CAPSTONE_INTRO.productions[p]?.name, `intro for ${p}`);
  });

  it('carries the "passing never confirms a real system" disclaimer (spec §16)', () => {
    assert.match(CAPSTONE_DISCLAIMER, /never confirms/i);
  });

  it('the correct answer is not always in the same position', () => {
    const pos = new Set(CAPSTONE.map((c) => c.choices.findIndex((x) => x.id === c.correctId)));
    assert.ok(pos.size >= 3, `correct answers sit in only ${pos.size} position(s)`);
  });
});

describe('grounding lab: units', () => {
  it('key and unit list', () => {
    assert.equal(GROUNDING_LAB_KEY, 'af_grounding_electrical');
    assert.equal(GROUNDING_UNITS.length, 25);
    assert.equal(new Set(GROUNDING_UNITS).size, 25);
    assert.equal(GROUNDING_UNITS[GROUNDING_UNITS.length - 1], CAPSTONE_UNIT);
  });
});

describe('grounding lab: learner wording (D6, spec §18)', () => {
  const all: { where: string; text: string }[] = [];
  for (const l of GROUNDING_LESSONS as LessonDef[]) for (const t of strings(l)) all.push({ where: l.id, text: t });
  for (const c of CAPSTONE) for (const t of strings(c)) all.push({ where: c.id, text: t });
  for (const t of strings(CAPSTONE_INTRO)) all.push({ where: 'intro', text: t });

  const banned: [RegExp, string][] = [
    [/\bAES\s?\d|\bNEC\b|\bNFPA\b|\bOSHA\b|\bIEC\s?6\d{4}/i, 'standards or authority name in learner text (D6)'],
    [/\b(is|are|it's|now|system is|setup is|circuit is)\s+(completely\s+|perfectly\s+)?safe\b/i, '"safe" as a verdict'],
    [/\byou can now\b|\byou'?ll master\b|\byou have mastered\b/i, 'skills claim (knowledge, never skills)'],
    [/\bcheater plug\b(?![^.]*\b(never|not|don'?t|do not|no)\b)/i, 'cheater plug without a "never"'],
    [/\bcolour|\bcentre\b|\bmetre\b|\bbehaviour|\bfavour/i, 'British spelling'],
  ];
  for (const [re, why] of banned) {
    it(`no ${why}`, () => {
      const hits = all.filter((x) => re.test(x.text)).map((x) => `${x.where}: ${x.text.slice(0, 90)}`);
      assert.deepEqual(hits, []);
    });
  }

  it('any learner line about lifting or removing protective earth says not to', () => {
    const re = /\b(lift|remove|defeat|disconnect|cut)\w*\b[^.]{0,40}\b(protective earth|PE|ground pin|safety ground|earth pin)\b/i;
    const neg = /\b(never|not|don'?t|do not|no|wrong|reject|dangerous|safety-critical|failure|instead)\b/i;
    const hits = all.filter((x) => re.test(x.text) && !neg.test(x.text)).map((x) => `${x.where}: ${x.text.slice(0, 120)}`);
    assert.deepEqual(hits, []);
  });
});
