/**
 * Toddler bug-test pass 1, area labsSound (2026-12-01 night). Each fix is
 * pinned here: behaviour where the code is pure, the source line otherwise.
 * Sources are read with CRLF normalised (Windows checkouts).
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// The ear modules import their siblings without an extension (Metro style).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const LAB = 'src/screens/lab';

describe('DJ lab', () => {
  it('21: every booth key stops the take first (one sound at a time, both ways)', () => {
    const s = read(`${LAB}/dj/pages/p21Rec.tsx`);
    assert.match(s, /const trOne: Transport = \{ \.\.\.tr, toggle: \(d\) => \{ player\.stop\(\); tr\.toggle\(d\); \}, play: \(d\) => \{ player\.stop\(\); tr\.play\(d\); \}, stopAll: \(\) => \{ player\.stop\(\); tr\.stopAll\(\); \} \};/);
    assert.match(s, /<RecTray tr=\{trOne\}/);
    assert.match(s, /stopKey\(trOne\),/);
    assert.doesNotMatch(s, /stopKey\(tr\),/);
    assert.match(s, /onArm=\{\(t\) => \{ player\.stop\(\); armedHere\.current = t; \}\}/);
  });
  it('21: a FULL take disarms the recorder', () => {
    assert.match(read(`${LAB}/dj/booth/takeStore.ts`), /export function writeChunk\(r: EventRender\): boolean \{[\s\S]*closeTake\(take\.armedAt \+ TAKE_MAX_S\);\n    return true;/);
    assert.match(read(`${LAB}/dj/pages/p21Rec.tsx`), /if \(isEventRender\(r\) && writeChunk\(r\)\) updateBooth\(\(x\) => withRec\(x, \{ armedAt: null \}\)\);/);
  });
  it('7: "Hear it in your headphones" needs deck B playing and cued', () => {
    assert.match(read(`${LAB}/dj/pages/p07Cue.tsx`), /booth\.perspective === 'PHONES' && cueSig && booth\.decks\.B\.playing && booth\.ch\[2\]\.cue && booth\.ch\[2\]\.fader <= 0\.05 && \(hearL \|\| hearR\),/);
  });
  it('22: the clock fault is fixed only when a tempo arrives', () => {
    assert.match(read(`${LAB}/dj/pages/p22Hybrid.tsx`), /fixed=\{dm\.sync === 'EXT' && bpm != null/);
  });
  it('10: two copies of one track at pitch 0 do not earn "match the tempo"', () => {
    assert.match(read(`${LAB}/dj/pages/p10Tempo.tsx`), /const hits = \[tempoOk && A\.track !== B\.track, aligned,/);
  });
  it('23: nothing on air = no verdict; "connect with CH 2 down" reads the fader', () => {
    const s = read(`${LAB}/dj/pages/p23Changeover.tsx`);
    assert.match(s, /const on = programOn\(b\); setPredictIdle\(!on\); setVerdict\(on \? gradePrediction\(b, marked\) : null\);/);
    assert.match(s, /ev\.lap2\.usb && booth\.ch\[2\]\.input === 'USB' && !hotSeen\.current && booth\.ch\[2\]\.fader <= 0\.05/);
  });
  it('18: INTERNAL while the platter turns restarts a deck the failing signal stopped', () => {
    assert.match(read(`${LAB}/dj/pages/p18Dvs.tsx`), /return id === 'INT' && y\.tt\.playing && !!A\.track && !A\.playing \? \{ \.\.\.y, decks: \{ \.\.\.y\.decks, A: \{ \.\.\.A, playing: true, at: t \} \} \} : y;/);
  });
  it('17 / 18: a needle skip waits SKIP_GAP_S of booth time', () => {
    for (const f of ['p17Vinyl', 'p18Dvs']) {
      const s = read(`${LAB}/dj/pages/${f}.tsx`);
      assert.match(s, /const SKIP_GAP_S = 3;/, f);
      assert.match(s, /if \(boothNow\(\) - lastSkipAt\.current < SKIP_GAP_S\) return;/, f);
    }
  });
  it('the fault card stays fixed for its run', () => {
    const s = read(`${LAB}/dj/bits.tsx`);
    assert.match(s, /fixed: fixedNow,/);
    assert.match(s, /const fixed = fixedNow \|\| \(on && fired\.current\);\n\s*const step = faultStep\(armed\.current, on, fixed\);/);
  });
  it('every screen setup takes the Stage 2 units back out first', () => {
    const s = read(`${LAB}/dj/booth/setup.ts`);
    assert.match(s, /const cur = withoutStage2Units\(getBooth\(\)\);/);
    assert.match(s, /const \{ keyShift: _k, stems: _s, stemFrom: _f, tempoRange, \.\.\.rest \} = d;/);
    assert.match(s, /const \{ fx: _fx, vinyl: _v, dvs: _d, laptop: _l, \.\.\.rest \} = b;/);
  });
});

describe('Ear training', () => {
  it('the drill clip is fenced (armFence on focus) around the gate ask', () => {
    const s = read(`${LAB}/eartraining/EarModuleScreen.tsx`);
    assert.match(s, /fence = armFence\(\(\) => navigation\.isFocused\(\)\);\n\s*okOut = await requestAudioOutput\(\);/);
    assert.match(s, /if \(!okOut \|\| !aliveRef\.current \|\| busyRef\.current\) return;\n\s*if \(!fence \|\| fence\(\) !== null\) return;/);
  });
  it('FINISH shows only once the ladder has been read', () => {
    assert.match(read(`${LAB}/eartraining/EarTrainingLabScreen.tsx`), /\{progress \? <LabEndLink onPress=\{\(\) => setEnding\(true\)\} \/> : null\}/);
  });
  it('M2: level 1 never asks the (always-Boost) direction question; shelves really play from level 3', async () => {
    const { M2_EQ } = await import('../src/features/ear/modules/tone.ts');
    for (let s = 0; s < 40; s++) assert.notEqual(M2_EQ.makeTrial(1, 1000 + s * 7, {}).question, 'Is B boosted or cut?');
    let shelves = 0;
    for (let s = 0; s < 60; s++) if (/shelf/.test(M2_EQ.makeTrial(3, 5000 + s * 13, {}).reveal)) shelves++;
    assert.ok(shelves >= 3, `shelves at L3: ${shelves} of 60`);
  });
  it('defects: hiss lasts the bed; the ground loop rectifies a pure line sine', () => {
    const s = read('src/features/ear/modules/defects.ts');
    assert.match(s, /onBed: \(b, rng, mix\) => addUnder\(b, hissSig\(rng, b\.length \/ SR\), mix\),/);
    assert.match(s, /const h = hum\(seconds, mains, 1\);/);
  });
});

describe('Synthesis and pitch labs', () => {
  it('FM: STRIKE is offered only where the FM voice exists', () => {
    assert.match(read(`${LAB}/FmLabScreen.tsx`), /\.\.\.\(fmReady \? \[\{ kind: 'action', id: 'strike', label: 'STRIKE', onPress: \(\) => void strike\(\) \} as const\] : \[\]\),/);
  });
  it('Bass: an old recording stops before the model note sounds', () => {
    assert.match(read(`${LAB}/BassLabScreen.tsx`), /sampleStop\(\);\n    setSource\('model'\);/);
  });
  it('Autotune: the pitch dot is live only while a note sounds', () => {
    const s = read(`${LAB}/AutotuneLabScreen.tsx`);
    assert.match(s, /const sounding = playing && activeNote >= 0;/);
    assert.match(s, /<CentsGrid [^>]*playing=\{sounding\}/);
  });
});

describe('Tuning, Cymatics', () => {
  it('Tuning ch2: the MARKER readout shows the snapped value the marker takes', () => {
    const s = read(`${LAB}/tuning/chapters/ch2Landmarks.tsx`);
    assert.match(s, /format: \(p\) => `\$\{snapToLandmark\(p \* 1200, 9\)\.toFixed\(2\)\} ¢`,/);
    assert.match(s, /formatShort: \(p\) => `\$\{Math\.round\(snapToLandmark\(p \* 1200, 9\)\)\} ¢`,/);
  });
  // F6 (damaged text → UNREADABLE) was REVERTED by the independent checker: damaged JSON never
  // heals, so the lab refused every save forever under a "come back to try again" note.
  it('Cymatics art board: no "saved ✓" before a write', () => {
    const s = read(`${LAB}/cymatics/GalleryArt.tsx`);
    assert.match(s, /useState<'idle' \| 'saved' \| 'saving' \| 'failed'>\('idle'\)/);
    assert.match(s, /\{saveState === 'idle' \? null : <LabChip/);
  });
  it('Cymatics experiments: a failed tick read re-renders (useReadState)', () => {
    assert.match(read(`${LAB}/cymatics/ExperimentWell.tsx`), /const ticksReady = ticksStore\.useReadState\(\) !== 'loading';/);
  });
  it('Liquid preset: onset is set from the threshold AT the landed frequency', () => {
    const s = read(`${LAB}/cymatics/LiquidStudioScreen.tsx`);
    assert.match(s, /if \(preset\.driveMode != null && \(!landedF\.current \|\| freq !== landedHz\.current\)\) return;/);
    assert.match(s, /\}, \[preset, fr\.thresholdG, freq\]\);/);
  });
  it('Membrane: JUMP TO only offers stages the FREQ lane can drive', () => {
    assert.match(read(`${LAB}/cymatics/MembraneStudioScreen.tsx`), /\.filter\(\(o\) => o\.hz >= F_MIN && o\.hz <= F_MAX\);/);
  });
});

describe('Amp, Meter', () => {
  it('Amp what is left: a submitted final is never asked for again', async () => {
    const { ampModuleLeft } = await import('../src/features/amp/ampEnd.ts');
    const base = { modules: {}, final: null, bestFinal: null } as never;
    assert.match(ampModuleLeft(base, 'apply')!, /submit the final/);
    const sent = { modules: {}, final: { scorePct: 80, passed: true }, bestFinal: { scorePct: 80, passed: true } } as never;
    assert.equal(ampModuleLeft(sent, 'apply'), 'Still to do: tap MARK COMPLETE › at the end of the module.');
  });
  it('Amp classes: B / AB inside the dead zone read NO OUT, not CLEAN', () => {
    const s = read(`${LAB}/amp/modules/mod4Classes.tsx`);
    assert.match(s, /const deadOut = cls !== 'A' && cls !== 'C' && effDrive > 0 && sim\.conductionDeg === 0;/);
    assert.match(s, /const distortionWord = deadOut \? 'NO OUT' :/);
  });
  it('Signal Detective: PREVIOUS goes to the previous case’s LAST question; a carried full deck banks the PASS', () => {
    const s = read(`${LAB}/meter/modules/modMeterC.tsx`);
    assert.match(s, /goCase\(idx - 1\);\n\s*setStep\(qCount - 1\);/);
    assert.match(s, /if \(solvedRef\.current\.size >= CASES\.length \* qCount\) markLabUnit\('af_signal_detective', PASS_UNIT\);/);
  });
  it('Meter home guide quotes the current SNARE numbers (−3.1 / −24.5)', () => {
    const s = read(`${LAB}/meter/meterScreenGuides.ts`);
    assert.match(s, /PEAK reads −3\.1, yet NDL MAX \(the needle’s highest reading\) is only −24\.5\./);
    assert.doesNotMatch(s, /−23\.0/);
  });
});
