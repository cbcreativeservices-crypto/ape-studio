/**
 * Pro Audio Safety Lab — content validation (owner build go 2026-12-01). Pins the
 * lesson standard (spec §3), ids, walkthrough coverage (H7), the eight inspection
 * environments (spec §10: 6–10 objects, ≥ 4 hazards, ≥ 2 distractors, ≥ 2 variants
 * each with ≥ 4 hazards / ≥ 2 critical / ≥ 2 distractors), the 18-decision final
 * assessment with 12 critical (spec §11, default S5), and banned learner wording.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SAFETY_LESSONS, ENVIRONMENTS, INSPECT_VARIANTS, ASSESSMENT, ASSESSMENT_INTRO, ASSESSMENT_DISCLAIMER,
  TEN_PRINCIPLES, PREPRODUCTION_CHECKLIST,
} from '../src/screens/lab/safety/data/index.ts';
import { SAFETY_LESSON_UNITS, SAFETY_UNITS, SAFETY_LAB_KEY } from '../src/screens/lab/safety/units.ts';
import type { Choice } from '../src/screens/lab/safety/labTypes.ts';
import { WALK_BUDGET } from '../src/features/lab/walkthrough/types.ts';

const NON_TEXT = new Set(['id', 'correctId', 'unit', 'checkUnit', 'anchor', 'control', 'value', 'lessonRef', 'kind', 'introduces', 'env', 'objectIds', 'level', 'severity', 'decision', 'exposed', 'at']);
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NON_TEXT.has(k)) strings(x, out);
  return out;
}
function checkChoices(where: string, choices: Choice[], correctId: string) {
  assert.ok(choices.length >= 2 && choices.length <= 4, `${where}: 2–4 choices`);
  const ids = choices.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, `${where}: duplicate choice id`);
  assert.ok(ids.includes(correctId), `${where}: correctId ${correctId} missing`);
  for (const c of choices) assert.ok(c.text.trim() && c.why.trim(), `${where}/${c.id}: text and why`);
}

describe('safety lab: lessons', () => {
  it('15 lessons in order, matching units.ts', () => {
    assert.equal(SAFETY_LESSONS.length, 15);
    SAFETY_LESSONS.forEach((l, i) => assert.equal(l.num, i + 1));
    assert.deepEqual(SAFETY_LESSONS.map((l) => l.id), Object.keys(SAFETY_LESSON_UNITS));
    for (const l of SAFETY_LESSONS) assert.deepEqual([l.interaction.unit, l.checkUnit], [...SAFETY_LESSON_UNITS[l.id]]);
  });

  it('every lesson follows the lesson standard and the walkthrough rules', () => {
    for (const l of SAFETY_LESSONS) {
      const nn = String(l.num).padStart(2, '0');
      assert.ok(l.title && l.purpose && l.takeaway, `${l.id}: title/purpose/takeaway`);
      assert.ok(l.points.length >= 3 && l.points.length <= 6, `${l.id}: 3–6 points`);
      assert.ok(l.checks.length >= 2 && l.checks.length <= 4, `${l.id}: 2–4 checks`);
      assert.ok(l.figure.caption && l.figure.key.length > 0, `${l.id}: drawing carries its key`);
      for (const q of l.checks) checkChoices(`${l.id}/${q.id}`, q.choices, q.correctId);
      const ia = l.interaction;
      if (ia.kind === 'cards') for (const c of ia.cards) checkChoices(`${l.id}/${c.id}`, c.choices, c.correctId);
      else assert.ok(ia.states.length > 0, `${l.id}: states`);
      const anchors = (a: string | readonly string[]) => (typeof a === 'string' ? [a] : [...a]);
      const covered = new Set<string>();
      assert.ok(l.tour.length >= 1 && l.walkthrough.length >= 1, `${l.id}: tour + steps`);
      for (const s of [...l.tour, ...l.walkthrough]) {
        assert.match(s.id, /^[a-z0-9_]+$/, `${l.id}: id ${s.id}`);
        for (const a of anchors(s.anchor)) {
          assert.match(a, new RegExp(`^sa\\.${nn}\\.[a-z0-9_]+$`), `${l.id}: anchor ${a}`);
          covered.add(a.split('.')[2]);
        }
      }
      // The guide engine's own card budget (types.ts WALK_BUDGET.tourLine): a card that names a
      // short form writes it out (rule 27), which the old 120 could not hold.
      for (const t of l.tour) assert.ok(t.says.length <= WALK_BUDGET.tourLine, `${l.id}/${t.id}: tour line ${t.says.length} > ${WALK_BUDGET.tourLine}`);
      for (const x of l.introduces) assert.ok(covered.has(x), `${l.id}: introduces '${x}' without a callout`);
      if (ia.kind === 'cards') {
        for (const s of l.walkthrough) {
          if (s.target && ['card', 'state', 'case', 'scenario'].includes(s.target.control)) assert.equal(s.showMe, false, `${l.id}/${s.id}: no Show me on a card choice`);
        }
      }
    }
  });

  it('ids are unique across the lab', () => {
    const ids: string[] = [];
    for (const l of SAFETY_LESSONS) {
      ids.push(...l.checks.map((q) => q.id));
      if (l.interaction.kind === 'cards') ids.push(...l.interaction.cards.map((c) => c.id));
    }
    ids.push(...ASSESSMENT.map((a) => a.id));
    assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
  });
});

describe('safety lab: inspection environments', () => {
  it('eight environments, each with 6–10 objects, ≥ 4 hazards, ≥ 2 distractors', () => {
    assert.deepEqual(ENVIRONMENTS.map((e) => e.id), ['studio', 'theater', 'worship', 'corporate', 'festival', 'home_studio', 'install', 'touring']);
    for (const e of ENVIRONMENTS) {
      assert.ok(e.objects.length >= 6 && e.objects.length <= 10, `${e.id}: 6–10 objects (${e.objects.length})`);
      assert.ok(e.objects.filter((o) => o.hazard).length >= 4, `${e.id}: ≥ 4 hazards`);
      assert.ok(e.objects.filter((o) => o.distractor).length >= 2, `${e.id}: ≥ 2 distractors`);
      assert.ok(e.figure.key.length > 0 && e.brief.role && e.brief.task, `${e.id}: brief + key`);
      const oid = e.objects.map((o) => o.id);
      assert.equal(new Set(oid).size, oid.length, `${e.id}: duplicate object id`);
      for (const o of e.objects) {
        assert.ok(!(o.hazard && o.distractor), `${e.id}/${o.id}: hazard and distractor`);
        if (o.distractor) assert.equal(o.decision, 'proceed', `${e.id}/${o.id}: distractor decision`);
        if (o.hazard) {
          assert.ok(o.controls.some((c) => c.valid), `${e.id}/${o.id}: at least one valid control`);
          assert.notEqual(o.decision, 'proceed', `${e.id}/${o.id}: a hazard never just proceeds`);
          assert.ok(o.severity, `${e.id}/${o.id}: severity`);
        }
        for (const c of o.controls) assert.ok(!(c.valid && c.unsafe), `${e.id}/${o.id}/${c.id}: valid and unsafe`);
        assert.ok(o.at.x >= 0 && o.at.x <= 1 && o.at.y >= 0 && o.at.y <= 1, `${e.id}/${o.id}: position`);
        assert.ok(o.debrief.trim(), `${e.id}/${o.id}: debrief`);
      }
    }
  });

  it('every environment has ≥ 2 vetted variants (≥ 4 hazards, ≥ 2 critical, ≥ 2 distractors)', () => {
    for (const e of ENVIRONMENTS) {
      const vs = INSPECT_VARIANTS.filter((v) => v.env === e.id);
      assert.ok(vs.length >= 2, `${e.id}: ≥ 2 variants`);
      for (const v of vs) {
        const objs = v.objectIds.map((id) => e.objects.find((o) => o.id === id));
        assert.ok(objs.every(Boolean), `${v.id}: unknown object id`);
        assert.ok(objs.filter((o) => o!.hazard).length >= 4, `${v.id}: ≥ 4 hazards`);
        assert.ok(objs.filter((o) => o!.critical).length >= 2, `${v.id}: ≥ 2 critical`);
        assert.ok(objs.filter((o) => o!.distractor).length >= 2, `${v.id}: ≥ 2 distractors`);
      }
    }
  });
});

describe('safety lab: final assessment', () => {
  it('F01–F18, exactly 12 critical, every item explained and linked', () => {
    assert.deepEqual(ASSESSMENT.map((a) => a.id), Array.from({ length: 18 }, (_, i) => `F${String(i + 1).padStart(2, '0')}`));
    assert.equal(ASSESSMENT.filter((a) => a.critical).length, 12);
    const lessonIds = new Set(SAFETY_LESSONS.map((l) => l.id));
    for (const a of ASSESSMENT) {
      checkChoices(a.id, a.choices, a.correctId);
      assert.ok(a.choices.length >= 3 && a.rationale && a.situation && a.prompt, `${a.id}: shape`);
      assert.ok(lessonIds.has(a.lessonRef), `${a.id}: lessonRef`);
    }
    assert.ok(new Set(ASSESSMENT.map((a) => a.choices.findIndex((c) => c.id === a.correctId))).size >= 3, 'correct position varies');
    assert.match(ASSESSMENT_DISCLAIMER, /never/i);
    assert.ok(ASSESSMENT_INTRO.title);
  });
});

describe('safety lab: units and reference', () => {
  it('key, units, reference pages', () => {
    assert.equal(SAFETY_LAB_KEY, 'af_pro_audio_safety');
    assert.equal(new Set(SAFETY_UNITS).size, SAFETY_UNITS.length);
    assert.equal(TEN_PRINCIPLES.length, 10);
    assert.ok(PREPRODUCTION_CHECKLIST.length > 0);
  });
});

describe('safety lab: learner wording', () => {
  const all: { where: string; text: string }[] = [];
  for (const l of SAFETY_LESSONS) for (const t of strings({ ...l, details: undefined })) all.push({ where: l.id, text: t });
  for (const e of ENVIRONMENTS) for (const t of strings(e)) all.push({ where: e.id, text: t });
  for (const a of ASSESSMENT) for (const t of strings(a)) all.push({ where: a.id, text: t });
  const banned: [RegExp, string][] = [
    [/\bAES\s?\d|\bNEC\b|\bNFPA\b|\bOSHA\b|\bNIOSH\b|\bANSI\b/i, 'standards/authority name outside More detail (S9)'],
    [/\b(site|setup|venue|area|stage|system|it|this) is (now )?(completely |perfectly )?safe\b/i, '"safe" as a verdict'],
    [/\byou can now\b|\byou'?ll master\b/i, 'skills claim'],
    [/\bquiz\b/i, '"quiz" (the final assessment is not a quiz)'],
    [/\bcolour|\bcentre\b|\bmetre\b|\bbehaviour|\btyre|\bmains\b|\bgreyed\b/i, 'British spelling'],
  ];
  for (const [re, why] of banned) {
    it(`no ${why}`, () => {
      assert.deepEqual(all.filter((x) => re.test(x.text)).map((x) => `${x.where}: ${x.text.slice(0, 90)}`), []);
    });
  }
});
