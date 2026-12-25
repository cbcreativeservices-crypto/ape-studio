/**
 * The owner's answers of 2026-12-23 for the Grounding and Safety labs, pinned.
 * C1  the Inspector's must-have controls ("Yes, as on the sheet");
 * B1  answer lengths rebalanced, the right answer keeping every safety step ("Yes, keep safety steps"),
 *     and in the owner's own rows only the wrong answers changed ("Only the wrong answers");
 * T11 Grounding small wording, Table B "energized" to "live" ("Yes, all of it");
 * the breaker calculator says "continuous-load limit" ("Yes, match them");
 * no final full stop on a Grounding answer choice ("Yes, remove them");
 * W6  the four Lesson 13 replies stay red ("Keep all four red": no change, so no pin).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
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

type AnyRec = Record<string, any>;
const ROOT = join(import.meta.dirname, '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

const G = '../src/screens/lab/grounding/';
const GL: AnyRec[] = [];
for (let n = 1; n <= 12; n++) {
  const nn = String(n).padStart(2, '0');
  GL.push((await import(`${G}data/lesson${nn}.ts`))[`LESSON_${nn}`]);
}
const { CAPSTONE } = await import(`${G}data/capstone.ts`);
const { ENVIRONMENTS, SAFETY_LESSONS, ASSESSMENT } = await import('../src/screens/lab/safety/data/index.ts');
const { evaluateObject, MISS_WORDS } = await import('../src/screens/lab/safety/engine/inspection.ts');
const { WORKSPACES } = await import('../src/screens/lab/calc/registry.ts');

/** Every choice list of a lesson: its cards, its checks, and its other decision lists. */
function choiceLists(v: unknown, out: AnyRec[][] = []): AnyRec[][] {
  if (Array.isArray(v)) for (const x of v) choiceLists(x, out);
  else if (v && typeof v === 'object') {
    const o = v as AnyRec;
    if (Array.isArray(o.choices) && o.choices.every((c: unknown) => c && typeof c === 'object' && 'text' in (c as AnyRec))) out.push(o.choices);
    for (const x of Object.values(o)) choiceLists(x, out);
  }
  return out;
}
const byId = (lists: AnyRec[][], id: string) => lists.flat().find((c) => c.id === id);
const listWith = (root: unknown, holderId: string): AnyRec => {
  let found: AnyRec | undefined;
  const walk = (v: unknown) => {
    if (found) return;
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      const o = v as AnyRec;
      if (o.id === holderId && Array.isArray(o.choices)) found = o;
      else Object.values(o).forEach(walk);
    }
  };
  walk(root);
  assert.ok(found, holderId);
  return found!;
};
const rightOf = (root: unknown, holderId: string) => {
  const h = listWith(root, holderId);
  return h.choices.find((c: AnyRec) => c.id === h.correctId).text as string;
};
const S = (n: number) => SAFETY_LESSONS.find((l: AnyRec) => l.num === n);

describe('C1 · the Inspector: a critical hazard needs its must-have control', () => {
  const MUST: Record<string, Record<string, string[][]>> = {
    studio: { monitor_stack: [['clear_hold', 'proper_stand']], exit_cases: [['clear_now']], damaged_lead: [['isolate_tag']] },
    theater: { suspended_speaker: [['restrict_below']], blocked_exit: [['clear_now']], unstable_stand: [['clear_hold', 'reset']], stage_edge: [['keep_back']] },
    worship: { lectern_tingle: [['stop_use']], chained_exit: [['hold_doors']], children_speaker: [['clear_area', 'relocate']] },
    corporate: { unknown_power: [['hold_power']], exit_cases: [['clear_now']], stand_table: [['clear_hold', 'proper_support']], rolling_rack: [['move_level']] },
    festival: { wind: [['follow_plan']], thunder: [['shelter_plan']], temp_structure: [['exclusion']], unsafe_shelter: [['fix_signs']], wet_power: [['keep_clear'], ['isolate_auth']], heat: [['call_help'], ['rapid_cool']] },
    home_studio: { swollen_battery: [['stop_charging']], daisy_chain: [['stop_chain']] },
    install: { unknown_fixing: [['restrict']], overhead_no_zone: [['zone_below', 'notify_pause']], damaged_ladder: [['tag_out']], unauthorized_electrical: [['stop_step_back']] },
    touring: { fatigued_driver: [['rest_first', 'other_transport']], unsecured_load: [['hold_departure', 'secure_load']], forklift_lane: [['clear_lane']], dock_edge: [['call_stop']], rolling_slope: [['clear_below', 'controlled_move']] },
  };

  it('every critical hazard carries the sheet’s must-have groups, and only critical hazards do', () => {
    let n = 0;
    for (const env of ENVIRONMENTS as AnyRec[]) {
      for (const o of env.objects as AnyRec[]) {
        if (o.hazard && o.critical) {
          assert.deepEqual(o.mustInclude, MUST[env.id]?.[o.id], `${env.id}/${o.id}`);
          for (const g of o.mustInclude) for (const id of g) assert.ok(o.controls.some((c: AnyRec) => c.id === id && c.valid && !c.unsafe), `${env.id}/${o.id}: ${id} is a valid control`);
          n++;
        } else assert.equal(o.mustInclude, undefined, `${env.id}/${o.id}`);
      }
    }
    assert.equal(n, 31);
  });

  it('a valid control alone is not enough without the must-have one; with it, the hazard is addressed', () => {
    const env = (ENVIRONMENTS as AnyRec[]).find((e) => e.id === 'festival')!;
    const heat = env.objects.find((o: AnyRec) => o.id === 'heat');
    const other = heat.controls.find((c: AnyRec) => c.valid && !c.unsafe && c.id !== 'call_help' && c.id !== 'rapid_cool');
    const base = { inspected: true, classification: 'hazard' as const, exposed: heat.exposed ?? [], severity: heat.severity, decision: heat.decision ?? 'emergency' };
    const missing = evaluateObject(heat, { ...base, controls: other ? [other.id, 'call_help'] : ['call_help'] });
    assert.equal(missing.reason, 'missing_must');
    assert.equal(missing.ok, false);
    assert.equal(MISS_WORDS.missing_must, 'A control this hazard needs was not chosen.');
    const full = evaluateObject(heat, { ...base, decision: 'emergency', controls: ['call_help', 'rapid_cool'] });
    assert.notEqual(full.reason, 'missing_must');
  });
});

describe('B1 · the right answer keeps every safety step; the wrong answers carry the length', () => {
  const ALL_S = SAFETY_LESSONS;
  it('Safety right answers that keep their step', () => {
    const pins: [unknown, string, RegExp][] = [
      [S(5), 's05_card_console', /a plan for who takes the heavy end/],
      [S(5), 's05_card_rack', /never in front of it on the ramp/],
      [S(10), 's10_card_cord', /then have it taken out of use/],
      [S(10), 's10_card_wet', /stop using that feed, and get the responsible person to cut the power by the proper means/],
      [S(12), 's12_card_thunder', /substantial shelter as the plan says/],
      [S(12), 's12_q3', /and only with the decision-maker’s all-clear/],
      [S(14), 's14_card_collapse', /start chest compressions as the dispatcher talks you through them/],
      [ASSESSMENT, 'F02', /The recommended dose is already reached/],
      [ASSESSMENT, 'F18', /Help them only once the power is confirmed off/],
    ];
    for (const [root, id, re] of pins) assert.match(rightOf(root, id), re, id);
    assert.ok(ALL_S.length === 15);
  });
  it('Grounding right answers that keep their step', () => {
    assert.match(rightOf(GL[1], 'l02_card_no_pe'), /never on an adapter$/);
    assert.match(rightOf(GL[3], 'l04_q2'), /never by removing or repurposing protective grounding$/);
    assert.match(rightOf(CAPSTONE, 'C09'), /don’t handle any part of it while it is live/);
    assert.match(rightOf(CAPSTONE, 'C08'), /with a correct local cord\), or have them use local equipment$/);
  });
  it('the owner’s own right answers in Lessons 1 and 9 are word for word; only the wrong answers changed', () => {
    assert.equal(rightOf(GL[0], 'l01_q3'), 'The mic cable carries a small electrical copy of the sound; the power cord delivers energy, with enough voltage and current to injure people');
    assert.equal(rightOf(GL[8], 'l09_card_reel'), 'The power reel: under heavy load a wound-up reel can overheat, so follow its maker’s limits for coiled and fully unwound use');
    assert.equal(byId(choiceLists(GL[8]), 'c_usual')?.text, 'Usually the better choice: a short crossing near a right angle exposes very little cable');
  });
  it('Route D stays "a short path", never "the shortest" (Comp B F-0018)', () => {
    const t = listWith(GL[8], 'l09_card_transformer').choices.map((c: AnyRec) => c.text).join('\n');
    assert.ok(!/the shortest path/.test(t));
    assert.ok(t.includes('Fine: a short path always picks up the least noise'));
  });
  it('a lengthened wrong answer never calls an unsafe act "safe"', () => {
    for (const id of ['C07']) for (const c of listWith(CAPSTONE, id).choices) if (c.id !== listWith(CAPSTONE, id).correctId) assert.doesNotMatch(c.text, /\bsafe\b/i, `${id} ${c.id}`);
  });
});

describe('T11 · Grounding small wording', () => {
  it('"energized" is gone from the learner text; the Lesson 12 card is about live gear', () => {
    for (let n = 1; n <= 12; n++) {
      const src = read(`src/screens/lab/grounding/data/lesson${String(n).padStart(2, '0')}.ts`).split('\n').filter((l) => !/^\s*(\*|\/\/|\/\*)/.test(l)).join('\n');
      assert.doesNotMatch(src, /energized/i, `lesson ${n}`);
    }
    assert.ok(read('src/screens/lab/grounding/data/lesson12.ts').includes("title: 'Emergency: possible contact with live gear'"));
    assert.ok(read('src/screens/lab/grounding/groundingScreenGuidesC.ts').includes('“Emergency: possible contact with live gear”'));
  });
  it('W29: a shared conduit is a safety problem first, then the closest parallel run', () => {
    assert.ok(read('src/screens/lab/grounding/data/capstone.ts').includes('Audio and power cables in one conduit are a safety problem first: electrical rules generally keep signal cables out of a conduit that carries power wiring. It is also the closest parallel run possible, so the mic line would pick up the most buzz.'));
  });
});

describe('no final full stop on a Grounding answer choice', () => {
  it('Lessons 1–12 and the capstone', () => {
    const lists = [...GL.flatMap((l) => choiceLists(l)), ...choiceLists(CAPSTONE)];
    assert.ok(lists.flat().length > 250);
    for (const c of lists.flat()) assert.doesNotMatch(c.text, /(?<!\.\.)\.$/, `${c.id}: ${c.text}`);
  });
  it('the capstone review line still reads as a sentence', () => {
    assert.ok(read('src/screens/lab/grounding/pages/CapstonePage.tsx').includes('{/[.!?][”"’\']?$/.test(pick.text) ? pick.text : `${pick.text}.`}'));
  });
});

describe('the breaker calculator says "continuous-load limit", as the Grounding lab does', () => {
  it('the three lines, and the numbers unchanged', () => {
    const fn = (WORKSPACES as AnyRec[]).flatMap((w) => w.functions ?? []).find((f: AnyRec) => f.key === 'safeLoad');
    assert.ok(fn, 'the safeLoad function');
    const rows = fn.compute({ breaker: 20, mains: 120 });
    assert.deepEqual(rows.map((r: AnyRec) => [r.label, Math.round(r.value * 100) / 100]), [['CONTINUOUS-LOAD LIMIT (80%)', 1920], ['ABSOLUTE MAX POWER', 2400], ['CONTINUOUS-LOAD LIMIT, CURRENT', 16]]);
    const src = read('src/screens/lab/calc/workspaces/powerElec.ts');
    assert.ok(src.includes("plainFormula: 'The continuous-load limit equals 0.8 times the breaker’s current rating times the voltage.'"));
    assert.ok(src.includes('into the continuous-load limit in watts — and the absolute maximum for reference.'));
    assert.ok(src.includes("label: 'CONTINUOUS-LOAD LIMIT, CURRENT', value: 0.8 * n(v.breaker)"));
    assert.ok(!/SAFE CONTINUOUS|safe continuous/.test(src));
  });
});

describe('the owner’s answers of 2026-12-24 (HOLDs 1, 2 and 8)', () => {
  /** Every question or card with a marked right answer. */
  const holders = (root: unknown, out: AnyRec[] = []): AnyRec[] => {
    if (Array.isArray(root)) for (const x of root) holders(x, out);
    else if (root && typeof root === 'object') {
      const o = root as AnyRec;
      if (Array.isArray(o.choices) && typeof o.correctId === 'string') out.push(o);
      for (const x of Object.values(o)) holders(x, out);
    }
    return out;
  };
  it('HOLD 2: no right answer is more than 15 characters longer than its longest wrong answer, in either lab', () => {
    const all = [...holders(GL), ...holders(CAPSTONE), ...holders(SAFETY_LESSONS), ...holders(ASSESSMENT)];
    assert.ok(all.length > 200, `found ${all.length}`);
    // Lesson 5's seven cards share the same three verdict labels (KEEP, REMOVE, ESCALATE), so their lengths are no clue.
    const shared = (h: AnyRec) => h.choices.map((c: AnyRec) => c.id).join() === 'a_keep,b_remove,c_escalate';
    assert.equal(all.filter(shared).length, 7);
    const long = all.filter((h) => !shared(h)).filter((h) => {
      const right = h.choices.find((c: AnyRec) => c.id === h.correctId);
      const wrong = Math.max(...h.choices.filter((c: AnyRec) => c !== right).map((c: AnyRec) => c.text.length));
      return right.text.length - wrong > 15;
    });
    assert.deepEqual(long.map((h) => h.id), []);
  });
  it('HOLD 1: the kept right answers stay word for word (two samples)', () => {
    assert.ok(rightOf(CAPSTONE, 'C05').includes('(by you only if you are authorized and can do it without going near the water)'));
    assert.ok(rightOf(GL, 'l12_card_emergency').includes('Give first aid only once the power is confirmed off'));
  });
  it('HOLD 8: the Lesson 11 drawing and its guide use the capstone’s words, three lines inside a taller box', () => {
    const geo = read('src/screens/lab/grounding/art/faultTree/geometry.ts');
    assert.ok(!/simplify the chain/.test(geo));
    for (const line of ['Mute, disconnect what the', 'test does not need, then', 'observe the symptom.']) assert.ok(geo.includes(`text: '${line}'`), line);
    assert.ok(geo.includes('evidence: { x: 194, y: 88, w: 158, h: 58 }'));
    assert.ok(read('src/screens/lab/grounding/groundingScreenGuidesC.ts').includes('With no hazard: mute, disconnect what the test does not need, observe, and change one variable at a time.'));
  });
});
