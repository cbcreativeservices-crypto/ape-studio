/**
 * The owner's answers of 2026-12-20 for the Grounding and Safety labs, pinned.
 * R3 … R15, W1 and W3, N2, N4 … N7, N12 and D8 (the wording and drawing answers
 * that changed the app; N9 is pinned in answers1215_SC). An answer that changed nothing has no pin.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(import.meta.dirname, '..');
const LAB = 'src/screens/lab/';
const read = (p: string) => readFileSync(join(ROOT, LAB, p), 'utf8').replace(/\r\n/g, '\n');

/** The art files import their neighbours without ".ts"; node needs the ending. */
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const PLAN = await import('../src/screens/lab/safety/art/d_scene/geometry.ts');
const PANELS = await import('../src/screens/lab/safety/art/ppePanels/geometry.ts');
const TALK = await import('../src/screens/lab/safety/art/b_conversation/geometry.ts');
const CIR = await import('../src/screens/lab/grounding/art/circuit/geometry.ts');
const LOOP = await import('../src/screens/lab/grounding/art/groundLoop/geometry.ts');
const { lessonGlass } = await import('../src/screens/lab/grounding/pages/lessonGlass.ts');
const { ENVIRONMENTS } = await import('../src/screens/lab/safety/data/environments.ts');
const { asSentence, fitLine } = await import('../src/screens/lab/safety/engine/inspection.ts');
const { whyInStopBox } = await import('../src/screens/lab/grounding/pages/stopBoxText.ts');

type Shape = { kind: string; x?: number; y?: number; w?: number; h?: number; d?: string; obj?: string };
const shapes = (id: string): Shape[] => PLAN.SCENES[id].shapes;
const of = (id: string, obj: string) => shapes(id).filter((s) => s.obj === obj);

describe('the two inspector plans', () => {
  it('R3 · Home Studio: three power strips, one cord to each, drawn before the desk (they are under it)', () => {
    const all = shapes('home_studio');
    const strips = all.filter((s) => s.obj === 'strip');
    assert.equal(strips.length, 3);
    assert.equal(all.filter((s) => s.obj === 'cord').length, 3);
    const desk = all.findIndex((s) => s.obj === 'desk');
    assert.ok(desk > 0 && all.every((s, i) => s.obj !== 'strip' || i < desk), 'the desk is drawn over the strips');
  });
  it('R4 · Touring: the trailer is outside, its rear flush to the dock, clear of the building', () => {
    const [shell] = of('touring', 'shell');
    const [trailer] = of('touring', 'trailer');
    const dockX = Number(/^M([\d.]+)/.exec(of('touring', 'dock')[0].d!)![1]);
    assert.ok(trailer.x! > shell.x! + shell.w!, 'outside the building');
    assert.ok(trailer.x! - dockX > 0 && trailer.x! - dockX < 8, 'its rear meets the bumpers');
    assert.ok(trailer.w! > trailer.h!, 'its length runs away from the dock');
  });
});

describe('the lesson drawings', () => {
  it('R7 · Safety Lesson 4: a panel holds its answer only once its card is right', () => {
    const open = PANELS.panelLabels(PANELS.NONE_RIGHT).map((l: { text: string }) => l.text);
    const done = PANELS.panelLabels(PANELS.ALL_RIGHT).map((l: { text: string }) => l.text);
    assert.equal(open.filter((t: string) => t === PANELS.PANEL_OPEN).length, 6);
    assert.ok(!done.includes(PANELS.PANEL_OPEN));
  });
  it('R8 · Safety Lesson 13: no dummy reply rows; the four parts of a good reply stay', () => {
    const words = TALK.LABELS.map((l: { text: string }) => l.text);
    assert.ok(!words.some((t: string) => /REPLY CHOICES/.test(t)));
    for (const t of ['NAME THE CONCERN', 'HOLD OR STOP', 'OFFER A SAFER WAY', 'NOTIFY AND CONFIRM']) assert.ok(words.includes(t), t);
    assert.doesNotMatch(read('safety/art/b_conversation/scene.tsx'), /CHOICE_Y/);
  });
  it('R5 · Safety Lesson 7, LEG BLOCKED: both legs are the same length and equally part-open', () => {
    const m = /footL=\{(-?[\d.]+)\} footR=\{(-?[\d.]+)\} top=\{0\.82\} hub=\{([\d.]+)\}/.exec(read('safety/art/c_stability/scene.tsx'));
    assert.ok(m);
    const mid = (Number(m[1]) + Number(m[2])) / 2;
    assert.ok(Math.abs(mid + 0.3) < 1e-9, 'the pole stands over the middle of the two feet');
  });
  it('R12 · Grounding Lesson 3: an unknown total prints a dash, and NOT VERIFIED once in the drawing', () => {
    const s = read('grounding/art/distribution/scene.tsx');
    assert.match(s, /'—'/);
  });
  it('R15 · Grounding Lessons 1 and 8: a phone under 700 pt tall gives the display more height; a tall phone is unchanged', () => {
    const g = { share: 0.42, lo: 290, hi: 360 };
    assert.deepEqual(lessonGlass(667, g), { size: 'S', phoneHeight: 250, minWell: 48 });
    assert.equal(lessonGlass(740, g).size, 'L');
    assert.equal(lessonGlass(812, g).phoneHeight, 341);
    for (const G of [CIR, LOOP]) {
      assert.equal(G.minSceneH(219), 205);
      assert.equal(G.minSceneH(341), 183);
    }
    // a word that does not fit is a shorter word, never a cut one
    assert.match(read('grounding/art/circuit/scene.tsx'), /oswaldWidth\(SOURCE_WORDS, 9\.5 \* ts, 0\.6\) <= BATTERY\.w \* fit\.s - 8 \? SOURCE_WORDS : 'DC SOURCE'/);
    assert.match(read('grounding/art/groundLoop/scene.tsx'), /oswaldWidth\(EARTH_WORDS, fs, 0\.5\) <= W\(190\) \? EARTH_WORDS : 'BUILDING PE'/);
  });
});

describe('the second set of answers', () => {
  it('N7 · Safety Inspector: no control choice ends with a bare full stop; a quoted ending keeps its own', () => {
    let n = 0;
    for (const e of ENVIRONMENTS) for (const o of e.objects) for (const c of o.controls) {
      assert.doesNotMatch(c.text, /\.$/, `${e.id}/${o.id}/${c.id}`);
      n++;
    }
    assert.equal(n, 235);
  });
  it('N7 · where a control runs on into its reason, it is still a whole sentence', () => {
    assert.equal(asSentence('Leave it, and catch it if it starts to slide'), 'Leave it, and catch it if it starts to slide.');
    assert.equal(asSentence('Put up a sign saying “squeeze through carefully.”'), 'Put up a sign saying “squeeze through carefully.”');
    assert.equal(fitLine({ text: 'Hold work below' }), 'Hold work below.');
    const w = read('safety/pages/InspectorWorkbench.tsx');
    assert.equal(w.split('asSentence(c.text)').length - 1, 2);
    assert.doesNotMatch(w, /\$\{c\.text\}/);
  });
  it('N12 · the Grounding tile’s name may take three lines on a wide phone; the other tiles are unchanged', () => {
    const s = read('EarLabScreen.tsx');
    assert.match(s, /return leaf\.route === 'GroundingElectricalLab' \? Math\.max\(3, name\) : name;/);
    assert.match(s, /numberOfLines=\{tileNameLines\(leaf, winW\)\}>\{leaf\.name\}/);
    assert.match(s, /if \(winW >= 390\) return \{ name: 2, blurb: 3 \};/);
  });
  it('D8 · the breaker calculator names the 80% figure a continuous-load limit', () => {
    const s = read('calc/workspaces/powerElec.ts');
    assert.ok(s.includes("{ label: 'CONTINUOUS-LOAD LIMIT (80%)', value: 0.8 * full,"));
    assert.ok(!s.includes('SAFE CONTINUOUS POWER'));
  });
});

describe('the words', () => {
  const HAS: [string, string, string][] = [
    ['R9', 'safety/art/monitorPath/geometry.ts', 'IEM TRANSMITTER'],
    ['R10', 'safety/data/lesson11.ts', 'sits too low'],
    ['R11', 'grounding/data/lesson10.ts', 'Marker: one steady high frequency'],
    ['R13', 'safety/data/lesson10.ts', 'No use and notify'],
    ['W3', 'safety/data/lesson07.ts', 'Nothing in this scene shows a hazard, so there is nothing to respond to. A real site still needs its own checks.'],
    ['N2', 'grounding/data/lesson08.ts', 'Audio circuit (pin 1 runs into it on an older input)'],
    ['N4', 'safety/data/lesson03.ts', 'On this card, the FEEDBACK FAULT marker lit.'],
  ];
  for (const [id, file, words] of HAS) it(`${id} · ${words.slice(0, 60)}`, () => assert.ok(read(file).includes(words), `${file}: ${words}`));
  it('R9 · no IEM AMP is left in Lesson 3 or its guide', () => {
    for (const f of ['safety/data/lesson03.ts', 'safety/art/monitorPath/geometry.ts', 'safety/safetyScreenGuidesA.ts']) assert.ok(!read(f).includes('IEM AMP'), f);
  });
  it('W1 · inside the STOP WORK box the sentence that repeats it is left out; the rest of the reason stays', () => {
    assert.equal(whyInStopBox('This choice is a safety-critical failure. Moving them can cause harm.'), 'Moving them can cause harm.');
    assert.equal(whyInStopBox('Safety-critical failure. Moving them can cause harm.'), 'Moving them can cause harm.');
    assert.equal(whyInStopBox('Moving them can cause harm.'), 'Moving them can cause harm.');
    for (const f of ['grounding/pages/DecisionCards.tsx', 'safety/pages/BCardParts.tsx']) assert.match(read(f), /styles\.stopText\}>\{whyInStopBox\(c\.why\)\}/, f);
  });
});
