/**
 * Rulings fix round (owner rulings 2026-12-02 on the toddler HOLDs), area
 * labsSound. Each ruling is pinned here: behaviour where the code is pure (or
 * runs on a fake AsyncStorage), the source line otherwise. Sources are read
 * with CRLF normalised (Windows checkouts).
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const g = globalThis as Record<string, unknown>;
const AS = new Map<string, string>();
g.__T3_AS__ = AS;
const FAKE_AS =
  'data:text/javascript,' +
  encodeURIComponent(
    `const s = globalThis.__T3_AS__;
     export default {
       async getItem(k) { return s.has(k) ? s.get(k) : null; },
       async multiGet(ks) { return ks.map((k) => [k, s.has(k) ? s.get(k) : null]); },
       async getAllKeys() { return [...s.keys()]; },
       async setItem(k, v) { s.set(k, v); },
       async removeItem(k) { s.delete(k); },
       async multiSet(rows) { for (const [k, v] of rows) s.set(k, v); },
       async multiRemove(ks) { for (const k of ks) s.delete(k); },
     };`,
  );
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@react-native-async-storage/async-storage') return { url: FAKE_AS, shortCircuit: true };
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      for (const ext of ['.ts', '.tsx']) {
        const candidate = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const LAB = 'src/screens/lab';

describe('Tuning (Top 5 #5 + START OVER)', () => {
  it('a damaged copy is set aside under :damaged and the lab starts fresh (saves still work)', async () => {
    const t = await import('../src/features/tuning/tuningProgress.ts');
    AS.set('ape:tuning:v1', '{not json');
    const p = await t.loadTuningProgress();
    assert.deepEqual(p.completed, []);
    assert.equal(t.isTuningProgressUnreadable(), false, 'damaged is not UNREADABLE: it never heals');
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(AS.get('ape:tuning:v1:damaged'), '{not json');
    await t.saveTuningProgress({ completed: [0], lastChapter: 0, done: false, mathView: false });
    assert.deepEqual(JSON.parse(AS.get('ape:tuning:v1')!).completed, [0]);
    assert.equal(t.parseTuning('null'), null);
    assert.equal(t.parseTuning('[1]'), null);
  });
  it('START OVER drops the chapters held this session (mathView and a sticky done stay held)', async () => {
    const t = await import('../src/features/tuning/tuningProgress.ts');
    const sc = await import('../src/features/lab/sessionCarry.ts');
    t.setTuningChapterCount(2);
    t.holdTuningProgress({ done: 0 });
    t.holdTuningProgress({ done: 1 });
    t.holdTuningProgress({ mathView: true });
    t.forgetHeldTuningChapters();
    const h = sc.peekSessionWork<{ completed: number[]; mathView?: boolean; done?: boolean }>('tuning');
    assert.deepEqual(h?.completed, []);
    assert.equal(h?.mathView, true);
    assert.equal(h?.done, true);
    assert.equal(t.withHeldTuning({ completed: [], lastChapter: 0, done: false, mathView: false }, h, true, 2).done, true);
    assert.match(read(`${LAB}/tuning/TuningLabScreen.tsx`), /forgetHeldTuningChapters\(\);\s*if \(base\) persist\(tuningResetForPractice/);
  });
  it('START OVER after a guest signed in stays reset on disk (no hand-off rewrite racing the save)', async () => {
    const t = await import('../src/features/tuning/tuningProgress.ts');
    const sc = await import('../src/features/lab/sessionCarry.ts');
    sc.__resetSessionCarryForTests();
    AS.delete('ape:tuning:v1');
    t.setTuningChapterCount(5);
    sc.noteSessionIdentity('');
    await sc.settleSessionCarry();
    t.holdTuningProgress({ done: 0 });
    t.holdTuningProgress({ done: 1 });
    t.holdTuningProgress({ mathView: true });
    sc.noteSessionIdentity('uid-t3');
    await sc.settleSessionCarry();
    assert.deepEqual(JSON.parse(AS.get('ape:tuning:v1')!).completed, [0, 1]);
    // the screen's doReset: forget, then save the practice reset
    t.forgetHeldTuningChapters();
    void t.saveTuningProgress(t.tuningResetForPractice(JSON.parse(AS.get('ape:tuning:v1')!), 0));
    await sc.flushSessionWork();
    await new Promise((r) => setTimeout(r, 20));
    const after = JSON.parse(AS.get('ape:tuning:v1')!);
    assert.deepEqual(after.completed, []);
    assert.equal(after.mathView, true);
    sc.__resetSessionCarryForTests();
  });
});

describe('DJ lab', () => {
  it('p10: CUE B BACK TO BAR 1 reloads deck B’s own track except while the fault is being fixed', () => {
    const s = read(`${LAB}/dj/pages/p10Tempo.tsx`);
    assert.match(s, /cueAtBar\(x, 'B', fault\.current\.on && !faultFixed \? \(x\.decks\.B\.track \?\? B_FIRST_TRACK\) : B_FIRST_TRACK, 1\)/);
    assert.match(s, /label="CUE B BACK TO BAR 1" selected=\{false\} onPress=\{onCueB\}/);
  });
  it('p14: the "−14 %" goal ticks at −14 % (prints −14.0 %), not −12 %', () => {
    const s = read(`${LAB}/dj/pages/p14Key.tsx`);
    assert.match(s, /const STRETCH_GOAL_PCT = -14;/);
    // every readout of the threshold prints 14 (deck toFixed(1), fader toFixed(2))
    assert.equal(Math.abs(-14).toFixed(1), '14.0');
    assert.equal((13.95).toFixed(1), '13.9', 'why −13.95 was wrong: it printed −13.9 %');
    assert.doesNotMatch(s, /B\.pitch <= -12\b/);
  });
  it('p01 / p04 / p16: goals never tick from START THE FAULT', () => {
    const p01 = read(`${LAB}/dj/pages/p01Welcome.tsx`);
    assert.match(p01, /staged\.current = \{ playA: true, phones: true \};/);
    assert.match(p01, /booth\.decks\.A\.playing && !staged\.current\.playA && !heardA/);
    // RESET after the fault puts LISTEN back to CROWD: not the learner's switch
    assert.match(p01, /staged\.current = \{ playA: false, phones: false \};\s*setBooth\(welcomeBooth/);
    const p04 = read(`${LAB}/dj/pages/p04Build.tsx`);
    assert.match(p04, /staged\.current = \{ players: true, phones: true, heard: true \};/);
    assert.match(p04, /playersIn && !staged\.current\.players,/);
    assert.match(p04, /phonesIn && !staged\.current\.phones,/);
    const p16 = read(`${LAB}/dj/pages/p16Laptop.tsx`);
    assert.match(p16, /staged\.current = \{ device: true, buffer: `512:\$\{lp0\.rate\}:\$\{lp0\.workload\}` \};/);
    assert.match(p16, /ready && !staged\.current\.device &&/);
  });
  it('p04: the power order is judged from the booth (any power path), the fault and UNWIRE re-baseline it', () => {
    const p04 = read(`${LAB}/dj/pages/p04Build.tsx`);
    assert.match(p04, /const liveSig = POWERED\.map\(\(d\) => \(deviceLive\(booth, d\) \? '1' : '0'\)\)\.join\(''\);/);
    assert.match(p04, /const thump = powerThump\(b, d\);/);
    assert.equal((p04.match(/rebasePower\(\);/g) ?? []).length, 2);
    // the tray no longer judges the order itself
    const onPower = p04.slice(p04.indexOf('const onPower = '), p04.indexOf('const liveSig'));
    assert.doesNotMatch(onPower, /setOnOk|setOffOk/);
  });
  it('p18: step 3 says what the model does with a dusty record (LOST, deck stops; INTERNAL)', () => {
    const s = read(`${LAB}/dj/pages/p18Dvs.tsx`);
    assert.match(s, /SIGNAL reads LOST and deck 1 stops/);
    assert.doesNotMatch(s, /in ABSOLUTE the music jumps with every skip/);
  });
  it('p24: TALK NOW says it needs music', () => {
    assert.match(read(`${LAB}/dj/pages/p24Capstone.tsx`), /label=\{musicOn\(b\) \? '● TALK NOW' : 'TALK NOW · PLAY MUSIC FIRST'\}/);
  });
});

describe('FM, guides, Modular, Harmonograph, Harmonic', () => {
  it('FM: no stick at 0 Hz', () => {
    assert.match(read(`${LAB}/FmLabScreen.tsx`), /if \(ff < 0\.5\) return;\s*out\.push\(\{ f: ff, a, fold \}\);/);
  });
  it('Noise / Oscillator / Harmonic CHECK guides name FINISH · SEE WHAT’S LEFT; no false header', async () => {
    for (const f of ['noise', 'oscillator', 'harmonic']) {
      const s = read(`${LAB}/${f}ScreenGuides.ts`);
      assert.doesNotMatch(s, /No what's-left page exists/);
    }
    const n = (await import('../src/screens/lab/noiseScreenGuides.ts')).NOISE_SCREEN_GUIDES;
    const o = (await import('../src/screens/lab/oscillatorScreenGuides.ts')).OSCILLATOR_SCREEN_GUIDES;
    for (const gd of [n, o]) assert.ok(gd.check.control.some((l: string) => l.includes('FINISH · SEE WHAT’S LEFT ›')));
    assert.match(read(`${LAB}/harmonicScreenGuides.ts`), /Below the questions, FINISH · SEE WHAT’S LEFT › opens the “Where you are” screen/);
  });
  it('Modular: PLUCK with SEQ OFF says one pluck, then silence', () => {
    const s = read(`${LAB}/ModularLabScreen.tsx`);
    assert.match(s, /Sequencer OFF with PLUCK — ▶ plucks the note once, then it falls silent/);
    assert.match(s, /env\.s > 0 \? 'Play the drone' : 'Pluck the note once'/);
  });
  it('Harmonograph: a RATIO that would put OSC 2 under 0.5 Hz is refused, OSC 1 kept, with the reason', () => {
    const s = read(`${LAB}/HarmonographLabScreen.tsx`);
    assert.match(s, /const ratioFits = \(r: \(typeof RATIOS\)\[number\]\) => n1 \* BASE_F0 \* \(r\.n2 \/ r\.n1\) >= OSC_F_MIN - 1e-9;/);
    assert.match(s, /if \(!ratioFits\(r\)\) return;/);
    assert.match(s, /OSC 2 can’t swing slower than/);
  });
  it('Harmonic: FINISH stops the sound AND closes the live mic', () => {
    assert.match(read(`${LAB}/HarmonicLabScreen.tsx`), /onOpen=\{stopSoundAndMic\}/);
    assert.match(read(`${LAB}/HarmonicsView.tsx`), /stopAllSound\(\);\s*if \(state === 'running' \|\| state === 'starting'\) stop\(\);/);
  });
});

describe('Ear Training', () => {
  it('pitch: a miss counts SEMITONES, not chips', async () => {
    const { M11_PITCH } = await import('../src/features/ear/modules/pitch.ts');
    for (let seed = 1; seed < 400; seed++) {
      const t = M11_PITCH.makeTrial(1, seed);
      if (!t.ordered) continue;
      assert.deepEqual(t.ordered.unit?.word, 'semitone');
      assert.deepEqual(t.ordered.unit?.at, [0, 7, 12]);
      return;
    }
    assert.fail('no interval trial drawn');
  });
  it('stereo: Wide and Narrow never earn half credit for each other', async () => {
    const { M6_STEREO } = await import('../src/features/ear/modules/spatial.ts');
    for (let seed = 1; seed < 200; seed++) assert.equal(M6_STEREO.makeTrial(2, seed).near, undefined);
  });
  it('guides: the score line says what the pill shows (last 20, or answers so far)', () => {
    const s = read(`${LAB}/eartraining/earTrainingScreenGuides.ts`);
    assert.doesNotMatch(s, /“last 20” score/);
    assert.match(s, /score \(last 20, or answers so far\)/);
  });
  it('compression copy matches the renders: spikier, not flatter', async () => {
    const { M10_COMPRESSION } = await import('../src/features/ear/modules/dynamics.ts');
    assert.doesNotMatch(M10_COMPRESSION.listenFor, /sit down flat|space between hits swell/);
    const t = M10_COMPRESSION.makeTrial(1, 3);
    assert.match(t.seeIt.caption as string, /tall, thin spike/);
    assert.doesNotMatch(read(`${LAB}/eartraining/earTrainingScreenGuides.ts`), /peaks flatten and the gaps between hits fill in/);
  });
  it('polarity: Normal sum at levels 2–3 names its comb notch', async () => {
    const { M12_POLARITY } = await import('../src/features/ear/modules/time.ts');
    const seen = new Set<string>();
    for (let seed = 1; seed < 300; seed++) {
      for (const lvl of [2, 3]) {
        const t = M12_POLARITY.makeTrial(lvl, seed);
        if (t.answers.length === 3 && t.correct === 0) seen.add(t.reveal);
      }
    }
    assert.ok([...seen].some((r) => r.includes('near 2.4 kHz')));
    assert.ok([...seen].some((r) => r.includes('near 1 kHz')));
  });
  it('band: no claim that Sub Bass and Air trials are marked; shelf comment states the real form', async () => {
    const { M3_BAND } = await import('../src/features/ear/modules/tone.ts');
    assert.doesNotMatch(M3_BAND.playbackNote, /trials are marked/);
    assert.match(read('src/features/ear/earDsp.ts'), /cookbook shelf at Q' = √\(q \/ 2\)/);
  });
});

describe('Amp lab', () => {
  it('module 6: clipped readouts are MEASURED from the wave (clean sine unchanged)', async () => {
    const M = await import('../src/features/amp/ampModel.ts');
    const clean = M.simulateRailLimits(0.5, 1, 8, 'linear');
    assert.ok(Math.abs(clean.vrms - (0.5 * 40 * 1.25) / Math.SQRT2) < 1e-3);
    const clip = M.simulateRailLimits(1, 1, 8, 'linear');
    assert.ok(clip.vrms > clip.railEff / Math.SQRT2 + 0.5, 'a flattened wave carries more rms than Vpeak ÷ √2');
    assert.ok(Math.abs(clip.vrms - M.cycleRms(clip.out) * 40) < 1e-9);
  });
  it('module 7: a stage at 0 % or a starved amp is never HEALTHY', async () => {
    const M = await import('../src/features/amp/ampModel.ts');
    assert.equal(M.evaluateGainStructure(0, 0.5, 0.5).starved, 'source');
    assert.equal(M.evaluateGainStructure(0, 0.5, 0.5).silent, true);
    assert.equal(M.evaluateGainStructure(0.5, 0.5, 0.1).starved, 'amp');
    assert.equal(M.evaluateGainStructure(0.5, 0.5, 0.5).starved, null);
    const s = read(`${LAB}/amp/modules/mod7RealWorld.tsx`);
    assert.match(s, /gs\.silent \? 'NO SIGNAL' : gs\.starved === 'amp' \? 'TOO LOW'/);
  });
  it('home: SEE WHAT’S LEFT says "Checking your account…" until the account is known', () => {
    assert.match(read(`${LAB}/amp/AmpLabHomeScreen.tsx`), /\{resolved \? \(\s*<LabEndLink label="SEE WHAT’S LEFT ›"[^]*?Checking your account…/);
  });
  it('the final row opens Module 8 at its last step (one-shot hand-off)', async () => {
    const E = await import('../src/features/amp/ampEnd.ts');
    E.requestAmpFinalStep();
    assert.equal(E.takeAmpFinalStep(), true);
    assert.equal(E.takeAmpFinalStep(), false);
    assert.match(read(`${LAB}/amp/AmpModuleScreen.tsx`), /setStepRaw\(stepCount - 1\);/);
  });
  it('module 8: a guest / preview summary does not claim "every module check … right"', () => {
    assert.match(read(`${LAB}/amp/modules/mod8Apply.tsx`), /Answers from the other modules are not kept here, so none are listed/);
  });
});

describe('De-Esser, EQ, Digital, Meter', () => {
  it('De-Esser: Range 0 names the range, not "Not working yet"', async () => {
    const D = await import('../src/features/deesser/deEsserModel.ts');
    assert.equal(D.overStageName(0, 0), 'Range at 0 dB: nothing can be turned down');
    assert.equal(D.overStageName(0, 12), 'Not working yet');
  });
  it('EQ: level 3 needs a narrow fix (Q); the BAND cell names its frequency', () => {
    const s = read(`${LAB}/eq/modules/FindFrequency.tsx`);
    assert.match(s, /const qOk = h\.q < 4 \|\| u\.q >= h\.q \/ 2;/);
    assert.match(s, /if \(!\(freqOk && gainOk && qOk\)\) allPass = false;/);
    for (const f of ['FindFrequency', 'MatchCurve']) assert.match(read(`${LAB}/eq/modules/${f}.tsx`), /\$\{bands\.length\} · \$\{fmtHz\(sel\.f\)\}/);
  });
  it('Digital: PLAY PREDICTED ALIAS is a tap, not a hold', () => {
    assert.doesNotMatch(read(`${LAB}/digital/modules/modAnalog.tsx`), /Hold PLAY PREDICTED ALIAS/);
  });
  it('Meter: X-Y caption true; 1.75 kHz everywhere; LIVING ROOM says when RIDGE names it; Detective unreadable face', () => {
    assert.doesNotMatch(read(`${LAB}/meter/modules/modMeterC.tsx`), /Riding WIDTH or PHASE switches X-Y mode on/);
    const b = read(`${LAB}/meter/modules/modMeterB.tsx`);
    assert.doesNotMatch(b.replace(/\/\/.*$/gm, ''), /1\.7 kHz|1\.7–1\.8/);
    assert.match(b, /which RIDGE names until DAMPING passes about 20 %/);
    const c = read(`${LAB}/meter/modules/modMeterC.tsx`);
    assert.match(c, /\{solvedRead === 'unreadable' \? <ProgressUnreadableNote \/> : null\}/);
    assert.match(c, /: \{ k: 'SOLVED', v: '—', helpKey: 'detective' \}/);
  });
});

describe('Cymatics', () => {
  it('decorative motion obeys Reduce animations', () => {
    assert.match(read(`${LAB}/cymatics/CymaticsHomeScreen.tsx`), /running=\{focused && decorative\}/);
    const intro = read(`${LAB}/cymatics/modules/modIntro.tsx`);
    assert.equal((intro.match(/running=\{focused && decorative\}/g) ?? []).length, 2);
    assert.match(read(`${LAB}/cymatics/modules/modSystems.tsx`), /\}, \[running, motion\]\);/);
    assert.match(read(`${LAB}/cymatics/modules/modHarmony.tsx`), /if \(!running \|\| !motion \|\| detune <= DETUNE_LOCK\) return;/);
  });
  it('liquid: the preset and the chooser stay on the FREQ lane (≥ 10 Hz); the first pattern is rings', async () => {
    const s = read(`${LAB}/cymatics/LiquidStudioScreen.tsx`);
    assert.match(s, /const laneModes = useMemo\(\(\) => modes\.filter\(\(m\) => 2 \* m\.hz >= F_MIN && 2 \* m\.hz <= F_MAX\), \[modes\]\);/);
    assert.match(s, /const modeOptions = laneModes\.slice\(0, 10\)/);
    const F = await import('../src/features/cymatics/faraday.ts');
    const { EXPERIMENTS } = await import('../src/features/cymatics/presets.ts');
    const ex = EXPERIMENTS.find((e: { id: string }) => e.id === 'liquid-first-pattern');
    const lp = ex.liquid;
    const lane = F.containerModes({ ...F.DEFAULT_LIQUID, ...lp.spec }).filter((m: { hz: number }) => 2 * m.hz >= 10 && 2 * m.hz <= 200);
    const m = lane[lp.driveMode];
    assert.ok(2 * m.hz >= 10);
    assert.equal(m.family, 'rings');
  });
  it('Sweep says PLAY FIRST and is refused with no drive; SAVED ✓ clears on a later edit; drive tone starts at the newest Hz', () => {
    for (const f of ['Plate', 'Liquid', 'Membrane']) {
      const s = read(`${LAB}/cymatics/${f}StudioScreen.tsx`);
      assert.match(s, /PLAY FIRST/);
      assert.match(s, /setSweeping\(\(s\) => \(s \? false : driving\)\)/);
      assert.match(s, /useEffect\(\(\) => \{\s*setSavedMsg\(null\);\s*\}, \[editKey\]\);/);
      assert.match(s, /editKeyRef\.current === keyAtSave/);
    }
    assert.match(read(`${LAB}/cymatics/useDriveTone.ts`), /const a = argsRef\.current;/);
  });
});

describe('D41 defensive: the mono generator labs write stereo spread / pair when they arm', () => {
  it('every listed lab arms with GEN_STEREO_OFF', async () => {
    const { GEN_STEREO_OFF } = await import('../src/screens/lab/fxStereoNeutral.ts');
    assert.deepEqual(GEN_STEREO_OFF, { stereoSpreadRad: 0, stereo: { on: false, fL: 440, fR: 440 } });
    for (const f of ['NoiseLabScreen.tsx', 'OscillatorLabScreen.tsx', 'FmLabScreen.tsx', 'SignalChainLabScreen.tsx', 'cymatics/useDriveTone.ts', 'eq/modules/eqAudition.tsx', 'digital/modules/modAnalog.tsx']) {
      assert.match(read(`${LAB}/${f}`), /ApeDsp\.genSet\(GEN_STEREO_OFF\);/, f);
    }
  });
});
