/**
 * Pro Audio Safety Lab — pins for the pass-1 redo fixes of fixer SD3
 * (2026-12-14, findings PASS1B_S-TXT3: the Inspector sites, the final
 * assessment and screen guides C and D; words only).
 *
 *   1. each fixed line: the new words are there and the old ones are gone;
 *   2. the site words say where the plan draws the thing (the plan itself
 *      was not moved): checked against art/d_scene/geometry.ts;
 *   3. S-TXT3-029: no length cue in the 18 final decisions; ids, right
 *      answers and flags are unchanged;
 *   4. the guide lines agree with the scoring rule and the RECORD rule.
 */
// wording updated 2026-12-24, text audit
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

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
const { ENVIRONMENTS, ASSESSMENT } = await import(`${S}data/index.ts`);
const GEO = await import(`${S}art/d_scene/geometry.ts`);
const INSPECT = await import(`${S}engine/inspection.ts`);

type Choice = { id: string; text: string; why: string; dangerous?: true };
type Item = { id: string; critical?: true; choices: Choice[]; correctId: string; situation: string; rationale: string };
type Control = { id: string; text: string; valid: boolean; unsafe?: true; why: string };
type Obj = { id: string; label: string; observe: string; controls: Control[]; debrief: string; at: { x: number; y: number }; hazard: boolean; critical?: true };
type Env = { id: string; brief: { rules: string[] }; figure: { caption: string }; objects: Obj[] };
type Rect = { kind: 'rect'; x: number; y: number; w: number; h: number; obj?: string };

const ENVS = ENVIRONMENTS as Env[];
const ITEMS = ASSESSMENT as Item[];
const env = (id: string) => ENVS.find((e) => e.id === id)!;
const obj = (e: string, id: string) => env(e).objects.find((o) => o.id === id)!;
const item = (id: string) => ITEMS.find((i) => i.id === id)!;
const ENV_SRC = read(`${SP}data/environments.ts`);
const ASSESS_SRC = read(`${SP}data/assessment.ts`);
const rect = (e: string, o: string) => (GEO.SCENES[e].shapes as Rect[]).find((s) => s.kind === 'rect' && s.obj === o)!;
const inside = (p: { x: number; y: number }, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

describe('pass-1 redo SD3 · 1. the site words say where the plan draws the thing', () => {
  it('S-TXT3-005 theater: the hanging speaker is over the stage, not over its front', () => {
    const stage = rect('theater', 'stage');
    const flown = rect('theater', 'flown');
    assert.ok(flown.y + flown.h < stage.y + stage.h / 2, 'the plan draws it in the half of the stage away from the pit');
    // T6 (owner answers 2026-12-15, pinned in test/answers1215_SA_20261215.test.ts): the caption gained one sentence about the people in these places
    assert.ok(env('theater').figure.caption.startsWith('A theater stage, wings and house seen from above, with a hanging speaker over the stage. '));
    assert.match(obj('theater', 'suspended_speaker').observe, /^A loudspeaker hangs above the stage from a pipe\./);
    assert.ok(!/front of the stage/.test(ENV_SRC.slice(ENV_SRC.indexOf("id: 'theater'"), ENV_SRC.indexOf("id: 'worship'"))));
  });
  it('S-TXT3-006 theater: stage left is the plan’s right, and both sides are explained where they are first used', () => {
    const stage = rect('theater', 'stage');
    const mid = stage.x + stage.w / 2;
    // The house is at the bottom of the plan, so a performer facing it has stage left on the plan's right.
    assert.ok(GEO.objectPoint(obj('theater', 'unstable_stand').at).x > mid, 'the stage-left stand is on the plan’s right');
    assert.ok(GEO.objectPoint(obj('theater', 'work_light').at).x < mid, 'the work light is on the plan’s left: stage right');
    assert.match(obj('theater', 'unstable_stand').observe, /at stage left \(the performers’ left as they face the audience\)/);
    assert.match(obj('theater', 'work_light').observe, /lights the stage-right wings \(the side area on the performers’ right as they face the audience\)/);
    assert.ok(!ENV_SRC.includes('stage-left wings'));
  });
  it('S-TXT3-007 theater: the blocked exit is the side door, not an aisle in the house', () => {
    assert.match(obj('theater', 'blocked_exit').observe, /^At the house-right exit \(the side exit door on the audience’s right\), a stack of empty amp cases and a folded table sit in front of the door\./);
    assert.ok(!ENV_SRC.includes('house-right aisle'));
  });
  it('S-TXT3-008 corporate: the cocktail table is among the right-hand seats, where its badge is', () => {
    const o = obj('corporate', 'stand_table');
    const p = GEO.objectPoint(o.at);
    const seats = (GEO.SCENES.corporate.shapes as Rect[]).filter((s) => s.kind === 'rect' && s.obj === 'seats');
    const right = seats.reduce((a, b) => (a.x > b.x ? a : b));
    assert.ok(inside(p, right), 'the badge sits in the right-hand seating block');
    assert.match(o.observe, /cocktail table among the seats on the right side of the room\./);
    assert.match(o.observe, /guests will sit and walk right beside it\.$/);
    assert.ok(!/registration line|queue/.test(o.observe + o.controls.map((c) => c.text).join(' ')));
    assert.match(o.controls.find((c) => c.id === 'proper_support')!.text, /away from the seats$/); // N7 2026-12-20: no final full stop on a control choice
  });
  it('S-TXT3-009 home studio: the battery is not said to be on the couch (the laptop is)', () => {
    const o = obj('home_studio', 'swollen_battery');
    assert.ok(!inside(GEO.objectPoint(o.at), rect('home_studio', 'couch')), 'its badge is not on the couch');
    assert.ok(inside(GEO.objectPoint(obj('home_studio', 'strain').at), rect('home_studio', 'couch')), 'the laptop badge is');
    assert.equal(o.label, 'Recorder battery on charge');
    assert.match(o.observe, /is charging on a soft cushion by the wall\./);
    assert.ok(!/couch/.test(o.label + o.observe));
  });
  it('S-TXT3-010 install: the knife is on the floor, not on platform steps the plan does not draw', () => {
    const o = obj('install', 'sharp_debris');
    assert.ok(!inside(GEO.objectPoint(o.at), rect('install', 'platform')));
    assert.equal(o.label, 'Knife and debris on the floor');
    assert.match(o.observe, /^An open utility knife lies on the floor of the work area,/);
    assert.ok(!/platform|\bstep\b/.test(o.label + o.observe));
  });
  it('S-TXT3-011 touring: the console case is carried across the dock (no steps are drawn)', () => {
    const o = obj('touring', 'solo_lift');
    assert.match(o.observe, /carry it across the dock into the trailer\.$/);
    assert.equal(o.debrief, 'An awkward case should not be carried across the dock by one person. Use the ramp and an aid, or a planned team lift.');
    assert.ok(!/steps/.test(o.observe + o.debrief));
  });
  it('S-TXT3-012 studio: the hearing protection station is inside the vocal booth', () => {
    const o = obj('studio', 'earplugs');
    assert.ok(inside(GEO.objectPoint(o.at), rect('studio', 'booth')));
    assert.match(o.observe, /^A wall dispenser inside the vocal booth holds/);
    assert.ok(!ENV_SRC.includes('live room'));
  });
  it('S-TXT3-013 worship: the speaker is at the edge of the children’s area, a leg on the rug edge', () => {
    const o = obj('worship', 'children_speaker');
    assert.match(o.observe, /on a tall stand at the edge of the children’s area, where children gather/);
    assert.match(o.observe, /One leg rests on the edge of the rug,/);
    const all = o.observe + o.controls.map((c) => c.text + c.why).join(' ');
    assert.ok(!/\bstep\b|front corner/.test(all), 'no step and no front corner: neither is drawn');
  });
});

describe('pass-1 redo SD3 · 2. site wording', () => {
  it('S-TXT3-015: the unsafe control does not repeat where the cord already lies', () => {
    const o = obj('studio', 'damaged_lead');
    const c = o.controls.find((x) => x.id === 'tuck')!;
    assert.equal(c.text, 'Pick up the cord and push it out of sight under the rack'); // N7 2026-12-20: no final full stop on a control choice
    assert.equal(c.unsafe, true);
    assert.match(o.observe, /lies behind the rack/);
  });
  it('S-TXT3-016: the mic points into the monitor (the fault the fitting control names)', () => {
    const o = obj('theater', 'feedback_risk');
    assert.match(o.observe, /^A vocal mic on its stand points straight into a floor monitor\./);
    assert.match(o.controls.find((c) => c.id === 'mute_reposition')!.text, /so the mic is not aimed into the monitor/);
  });
  it('S-TXT3-017: the damaged cord feeds the lectern’s reading light, not the mic', () => {
    const o = obj('worship', 'lectern_tingle');
    assert.match(o.observe, /The lectern’s reading light is powered through a cord with a flattened, scuffed section/);
    assert.ok(!o.observe.includes('light and mic are powered'));
  });
  it('S-TXT3-018: cool water goes on the skin; no drinks while confused (site and F15)', () => {
    const c = obj('festival', 'heat').controls.find((x) => x.id === 'rapid_cool')!;
    assert.match(c.text, /shade and cool water on the skin\. Give no drinks while they are confused$/); // N7 2026-12-20: no final full stop on a control choice
    const right = item('F15').choices.find((x) => x.id === 'c_call')!;
    assert.match(right.text, /with shade and cool water on the skin, and follow the dispatcher’s instructions\. Stay with the stagehand, and give no drinks while they are confused$/); // T4 2026-12-15: no final full stop on a choice
    assert.ok(!/cool water[.,]/.test(ENV_SRC + ASSESS_SRC), 'never "cool water" alone');
  });
  it('S-TXT3-019: one name for the lane, and "forklift" is tied to "lift truck" on each screen', () => {
    assert.ok(env('touring').brief.rules.includes('Foot traffic uses the painted pedestrian lane, never the lift-truck (forklift) lane.'));
    assert.match(item('F10').situation, /^At the loading dock, a forklift \(a lift truck\) is moving pallets along the marked lift-truck lane\./);
    assert.ok(!/[^-]truck lane/.test(ENV_SRC + ASSESS_SRC), 'never a bare "truck lane"');
  });
  it('S-TXT3-020: F16 says "ground connection" throughout, with protective earth as its other name', () => {
    const f = item('F16');
    assert.equal(f.choices.find((c) => c.id === 'c_adapter')!.why, 'The plug still fits, but its ground connection (protective earth) is gone. “Just for tonight” leaves the hazard in place.');
    assert.match(f.rationale, /^Gear that needs a ground connection is not used when that connection is missing\. If someone pressures you to use it, say no clearly and escalate\.$/);
  });
  it('S-TXT3-030: F09 says at which end the cable is freed', () => {
    const c = item('F09').choices.find((x) => x.id === 'c_be_careful')!;
    assert.match(c.text, /free the snagged cable at the mixing-position end so the pull comes off the leg/);
    assert.ok(!c.text.includes('untangle'));
  });
});

describe('pass-1 redo SD3 · 3. S-TXT3-029: no length cue in the final decisions', () => {
  const FLAGS: Record<string, [string, string[]]> = {
    F02: ['c_full', ['a_average', 'b_break_resets', 'c_full', 'd_short']],
    F04: ['d_mute', ['a_trim_finish', 'b_listen_test', 'c_limiter', 'd_mute']],
    F08: ['b_clear', ['a_sign', 'b_clear', 'c_after', 'd_half']],
    F11: ['c_remove', ['a_careful', 'b_chair_case', 'c_remove', 'd_held']],
    F12: ['b_alarm', ['a_pull_plug', 'b_alarm', 'c_extinguish', 'd_watch']],
    F14: ['d_adjust', ['a_brace', 'b_push_through', 'c_faster', 'd_adjust']],
    F15: ['c_call', ['a_drink', 'b_send_home', 'c_call', 'd_wait']],
    F16: ['b_boundary', ['a_comply', 'b_boundary', 'c_adapter', 'd_quietly']],
    F18: ['a_call', ['a_call', 'b_pull', 'c_unplug', 'd_compressions']],
  };
  const margin = (it: Item) => {
    const right = it.choices.find((c) => c.id === it.correctId)!.text.length;
    return right - Math.max(...it.choices.filter((c) => c.id !== it.correctId).map((c) => c.text.length));
  };
  it('the right answer is never the longest choice by more than 40 characters', () => {
    assert.equal(ITEMS.length, 18);
    for (const it of ITEMS) assert.ok(margin(it) <= 40, `${it.id}: the right answer is ${margin(it)} characters longer than every other choice`);
  });
  it('the right answer is the longest choice in no more than half of the decisions', () => {
    const longest = ITEMS.filter((it) => margin(it) > 0).map((it) => it.id);
    assert.ok(longest.length <= 9, `longest in ${longest.length}: ${longest.join(', ')}`);
  });
  it('ids, order, right answers and the critical count are unchanged', () => {
    for (const [id, [right, ids]] of Object.entries(FLAGS)) {
      assert.deepEqual(item(id).choices.map((c) => c.id), ids, id);
      assert.equal(item(id).correctId, right, id);
    }
    assert.equal(ITEMS.filter((i) => i.critical).length, 12);
  });
  it('the dangerous flags of the nine decisions are unchanged', () => {
    const danger = (id: string) => item(id).choices.filter((c) => c.dangerous).map((c) => c.id);
    assert.deepEqual(danger('F02'), []);
    assert.deepEqual(danger('F04'), ['b_listen_test']);
    assert.deepEqual(danger('F08'), ['a_sign', 'c_after', 'd_half']);
    assert.deepEqual(danger('F11'), ['a_careful', 'b_chair_case', 'd_held']);
    assert.deepEqual(danger('F12'), ['a_pull_plug', 'c_extinguish', 'd_watch']);
    assert.deepEqual(danger('F14'), []);
    assert.deepEqual(danger('F15'), ['a_drink', 'b_send_home', 'd_wait']);
    assert.deepEqual(danger('F16'), ['a_comply', 'c_adapter', 'd_quietly']);
    assert.deepEqual(danger('F18'), ['b_pull', 'c_unplug', 'd_compressions']);
  });
  it('each lengthened wrong choice still opens with its wrong action, and its reason still answers it', () => {
    const pairs: [string, string, RegExp, RegExp][] = [
      ['F02', 'a_average', /^The average is about 91 dBA over 2\.5 hours,/, /cannot be averaged/],
      ['F02', 'b_break_resets', /^About 100%, but the long, quiet dinner break before the show resets it\./, /never erases the dose already taken/],
      ['F04', 'a_trim_finish', /^Pull the cue level down a little, .* finish the take/, /cause is still unknown/],
      ['F04', 'c_limiter', /^Add a limiter to the cue and carry on with the take\./, /the fault is still there/],
      ['F08', 'a_sign', /^Put a large, clear sign on the cases/, /A sign never replaces a clear required exit/],
      ['F08', 'd_half', /^Move half the cases now so that a person can squeeze past/, /squeeze gap is not a usable exit/],
      ['F11', 'a_careful', /^Use the ladder carefully for this one job:/, /Care does not repair a bent rail/],
      ['F11', 'd_held', /^Use the damaged ladder while a coworker stands at its base and holds both rails/, /Holding the ladder does not fix the damage/],
      ['F12', 'c_extinguish', /^Grab the nearest extinguisher and put it out yourself before telling anyone\./, /never before the alarm is raised/],
      ['F12', 'd_watch', /^Watch it for a minute to see whether it gets worse\./, /an emergency now/],
      ['F14', 'a_brace', /^Wear a wrist brace and keep the same setup\./, /Change the setup first/],
      ['F14', 'b_push_through', /^Push through\. Aches are normal in this job,/, /Strain builds up/],
      ['F15', 'a_drink', /^Give them a cold drink and let them rest in the shade\./, /should not be given drinks/],
      ['F15', 'd_wait', /^Wait to see whether it passes before calling anyone\./, /Delay is dangerous/],
      ['F16', 'a_comply', /^Use it\. The producer is in charge of the session/, /Authority does not remove the hazard/],
      ['F16', 'c_adapter', /^Plug it in as it is, just for tonight\./, /protective earth/],
      ['F18', 'b_pull', /^Pull them away from the rack by their clothes right away\./, /touching them or their clothing can put you in the path too/],
      ['F18', 'd_compressions', /^Start chest compressions immediately while they are still against the rack\./, /Scene safety comes first/],
    ];
    for (const [id, cid, text, why] of pairs) {
      const c = item(id).choices.find((x) => x.id === cid)!;
      assert.match(c.text, text, `${id} ${cid}`);
      assert.match(c.why, why, `${id} ${cid}`);
      assert.notEqual(cid, item(id).correctId);
    }
  });
  it('the right answers keep every safety-critical part (none was trimmed)', () => {
    assert.match(item('F04').choices.find((c) => c.id === 'd_mute')!.text, /^Mute the cue at once, .* with no one wearing the headphones, then bring the level back up gradually with the singer’s OK$/); // T4 2026-12-15: no final full stop on a choice
    assert.match(item('F12').choices.find((c) => c.id === 'b_alarm')!.text, /^Raise the alarm, get people away, and call emergency services/);
    assert.match(item('F18').choices.find((c) => c.id === 'a_call')!.text, /^Don’t touch them or the gear\. .* only once the power is confirmed off/);
  });
});

describe('pass-1 redo SD3 · 4. the screen guides', () => {
  const C = read(`${SP}safetyScreenGuidesC.ts`);
  const D = read(`${SP}safetyScreenGuidesD.ts`);
  it('S-TXT3-031: the 50% / 100% line says it starts from LOAD-IN alone', () => {
    assert.ok(C.includes("'With only LOAD-IN on the timeline, set it to 88 dBA for 2 h: TOTAL reads 50%. Add SHOW PEAK and set it to 94 dBA for 30 min: 100%.'"));
    assert.ok(!C.includes("'Set LOAD-IN to 88 dBA for 2 h"));
  });
  it('S-TXT3-021: the guide lists every state the sheet can show', () => {
    assert.ok(D.includes('“Hazard addressed in this exercise”, “Held: pending qualified confirmation”, “Not addressed” or “Stop: an unsafe action was chosen”. A normal item left alone reads “No apparent hazard: kept in normal use”.'));
    // …and those are the sheet's own words.
    const words = Object.values(INSPECT.SIM_WORDS as Record<string, string>).map((w) => w.toLowerCase().replace(/: /g, ' '));
    for (const w of ['hazard addressed in this exercise', 'held pending qualified confirmation', 'not addressed', 'no apparent hazard kept in normal use']) assert.ok(words.includes(w), w);
    assert.ok(words.includes('stop an unsafe action was chosen'));
  });
  it('S-TXT3-023: STOP WORK opens for a critical hazard, or an unsafe action on a normal item (the scoring rule)', () => {
    assert.ok(D.includes("'A critical hazard left unaddressed, or an unsafe action on a normal item, opens a STOP WORK box with the lesson that teaches it.'"));
    const studio = env('studio');
    const hp = studio.objects.find((o) => o.id === 'hot_cue')!;
    assert.ok(hp.hazard && !hp.critical);
    const unsafe = hp.controls.find((c) => c.unsafe)!;
    const out = INSPECT.evaluateObject(hp, { inspected: true, classification: 'hazard', controls: [unsafe.id], decision: 'hold' });
    assert.equal(out.state, 'unsafe');
    assert.equal(out.fails, false, 'an unsafe control on a hazard that is not critical opens no STOP WORK box');
    const normal = studio.objects.find((o) => !o.hazard && o.controls.some((c) => c.unsafe));
    if (normal) {
      const bad = normal.controls.find((c) => c.unsafe)!;
      assert.equal(INSPECT.evaluateObject(normal, { inspected: true, classification: 'normal', controls: [bad.id], decision: 'proceed' }).fails, true);
    }
  });
  it('S-TXT3-025: the tape exercise names every pick RECORD needs, and it does open the STOP WORK box', () => {
    assert.ok(D.includes("'In the Recording Studio, open the Keyboard amp power cord, classify it, choose the tape control and a decision, then tap RECORD THIS OBJECT. Read the STOP WORK box, then tap CHANGE MY ANSWERS.'"));
    assert.match(read(`${SP}pages/InspectorWorkbench.tsx`), /const ready = !!rec\?\.classification && !!rec\?\.decision;/);
    const cord = obj('studio', 'damaged_lead');
    assert.equal(INSPECT.evaluateObject(cord, { inspected: true, classification: 'hazard', controls: ['tape'], decision: 'hold' }).fails, true);
  });
  it('S-TXT3-024: RETRY MISSED ITEMS follows a HAZARD left unrecorded', () => {
    assert.ok(D.includes("'Finish a site with one hazard left unrecorded, read the DEBRIEF, then use RETRY MISSED ITEMS.'"));
    assert.ok(!D.includes('one object left unrecorded'));
  });
});
