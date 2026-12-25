/**
 * Early-lab audit, group G2 (2026-11-05): five effect-lab controls that did not
 * show what they promise. fxLabConfigs and fxAnim cannot be imported under node
 * (React Native, Skia), so their own functions are lifted out and RUN here, the
 * screenGuide_reverb idiom: the words and bands are checked, not just found.
 * (wording updated 2026-12-24, text audit)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
const CFG = read('src/screens/lab/fxLabConfigs.tsx');
const ANIM = read('src/screens/lab/fxAnim.tsx');
const INDEX = read('modules/ape-dsp/index.ts');

/** The source of `function name(…) {…}`, with its type annotations removed. */
function lift(src: string, name: string): string {
  const m = src.match(new RegExp(`(?:export )?function ${name}\\([\\s\\S]*?\\n\\}\\n`));
  assert.ok(m, `${name} not found`);
  return m[0]
    .replace(/^export /, '')
    .replace(/v: Record<number, number>/, 'v')
    .replace(/\): (number|string) \{/, ') {')
    .replace(/:\s*number/g, '');
}

/** The real param ids, read from the engine map rather than restated. */
const num = (name: string) => Number(INDEX.match(new RegExp(`\\b${name}: (\\d+),`))?.[1]);
const P = {
  widthPct: num('widthPct'),
  pan: num('pan'),
  monoFold: num('monoFold'),
  bassMonoHz: num('bassMonoHz'),
  eqBand: (band: number, field: 'type' | 'freq' | 'q' | 'gain') => 100 + band * 10 + { type: 0, freq: 1, q: 2, gain: 3 }[field],
};
const OFF = Number(INDEX.match(/EQ_BAND_TYPES = \{\s*off: (\d+)/)?.[1]);

const configOf = (name: string) => {
  const from = CFG.indexOf(`const ${name}: FxLabConfig = {`);
  assert.ok(from >= 0, name);
  return CFG.slice(from, CFG.indexOf('\n};\n', from));
};
const run = <T,>(body: string, ...args: [string, unknown][]): T =>
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  new Function(...args.map((a) => a[0]), body)(...args.map((a) => a[1])) as T;

describe('1. Equalizer Lab: the curve is the whole filter', () => {
  it('start switches off every band an EQ audition can leave behind', () => {
    const m = CFG.match(/const EQ_OTHER_BANDS_OFF = ([^;]+);/);
    assert.ok(m, 'the list of bands to switch off');
    assert.match(configOf('eqConfig'), /\n {2}fixed: EQ_OTHER_BANDS_OFF,/);
    const fixed = run<{ paramId: number; value: number }[]>(`return ${m[1]};`, ['P', P], ['EQ_BAND_TYPES', { off: OFF }]);

    // The engine as an audition leaves it (pushBands: six live peaks), then the
    // lab's start: `fixed`, then its own band 0 (FxLabScreen pushAllParams).
    const engine = new Map<number, number>();
    for (let b = 0; b < 6; b++) engine.set(P.eqBand(b, 'type'), 1);
    for (const f of fixed) engine.set(f.paramId, f.value);
    engine.set(P.eqBand(0, 'type'), 1);

    const live = [0, 1, 2, 3, 4, 5].filter((b) => engine.get(P.eqBand(b, 'type')) !== OFF);
    assert.deepEqual(live, [0], 'only the band the curve draws may stay live');
  });
});

describe('2 + 5. Stereo Imaging Lab: BASS-MONO and PAN are said and shown', () => {
  const body = configOf('stereoConfig').match(/heroCaption: \(v\) =>\n([\s\S]*?stereoCaptionExtras\(v\)),\n/)?.[1];
  assert.ok(body, 'the caption ends with its extras');
  const caption = run<(v: Record<number, number>) => string>(`${lift(CFG, 'stereoCaptionExtras')}\nreturn (v) => ${body};`, ['P', P]);
  const vals = (width: number, pan: number, bass: number, fold: number) => ({ [P.widthPct]: width, [P.pan]: pan, [P.bassMonoHz]: bass, [P.monoFold]: fold });

  it('off and centred, the caption is the one it always was', () => {
    assert.equal(caption(vals(100, 0, 0, 0)), 'More WIDTH sounds bigger, but more of the sound is lost in mono.');
  });
  it('BASS-MONO on tells the truth about what can change', () => {
    const c = caption(vals(100, 0, 120, 0));
    // 2026-12-05 (Stereo guide): the high-pass also shifts the SIDE's timing a little above 120 Hz, so the
    // 440 Hz tone does change (its L and R come out about 3 dB apart; test/walkthroughStereo re-runs it).
    assert.match(c, /BASS-MONO 120 Hz: the SIDE is turned down below 120 Hz, and the lower the frequency, the more it is turned down\./);
    assert.match(c, /At frequencies above 120 Hz, the filter also shifts the timing of the SIDE slightly, so on the 440 Hz tone L and R come out about 3 dB apart\./);
    assert.doesNotMatch(c, /nothing changes on the 440 Hz tone|only content below/);
    assert.match(c, /PINK NOISE · STEREO on headphones/);
    assert.match(c, /a phone speaker cannot play lows this deep/);
  });
  it('with no SIDE left, BASS-MONO does not promise a change', () => {
    for (const v of [vals(0, 0, 120, 0), vals(100, 0, 120, 1)]) {
      const c = caption(v);
      assert.match(c, /BASS-MONO changes nothing here/);
      assert.doesNotMatch(c, /headphones/);
    }
  });
  it('PAN off centre says the goniometer does not show it, both ways', () => {
    for (const pan of [-1, 1]) assert.match(caption(vals(100, pan, 0, 0)), /shows WIDTH only, not PAN; watch the display at the top for PAN/);
    assert.doesNotMatch(caption(vals(100, 0, 0, 0)), /the pan|\bPAN\b/);
  });
  it('the setting reaches the bezel and the stage', () => {
    const c = configOf('stereoConfig');
    // Phase 2, lab fix round (owner 2026-11-14): a bezel cell may carry its first-visit caption.
    assert.match(c, /\{ k: 'BASS', paramId: P\.bassMonoHz(?:, caption: '[^']*')? \}/);
    assert.match(c, /bassMonoHz: v\[P\.bassMonoHz\],/);
    assert.match(ANIM, /bassMonoHz=\{model\.bassMonoHz\}/);
    // 2026-12-05: the stage SHOWS it (StereoFlow; numbers from stereoScope.ts). The graph's line is drawn
    // with BASS, its 120 mark lights while BASS is on, and both OUT traces take the SIDE through the
    // high-pass. The old words on the stage (BASS-MONO 120 Hz, TONE 440 Hz: NO CHANGE) are gone.
    assert.match(ANIM, /const bassOn = bassMonoHz > 0;/);
    assert.match(ANIM, /const pts = stereoCurve\(src, widthPct, monoFold, bassMonoHz, /);
    assert.match(ANIM, /f === STEREO_BASS_HZ && bassOn && !noSide \? flowStyles\.stripTxt : flowStyles\.stripDim/);
    assert.equal((ANIM.match(/const bg = bassG\.value;/g) ?? []).length, 2, 'both OUT traces');
    assert.doesNotMatch(ANIM, /TONE 440 Hz: NO CHANGE|text=\{`BASS-MONO \$\{bassMonoHz\} Hz`\}/);
  });
});

describe('3. Compression and Limiter: a steady source points at CLICK', () => {
  const noteBody = ANIM.match(/(sigKind === 1\n\s+\? mode === 'gate'[\s\S]*?BPM`);/)?.[1];
  const hit = (mode: string, sigKind: number) => {
    assert.ok(noteBody);
    return run<string>(`return ${noteBody.replace(/;$/, '')};`, ['mode', mode], ['sigKind', sigKind], ['ping', false], ['periodMs', 500]);
  };
  it('the glass note says TRY CLICK for the compressor and limiter, on both steady sources', () => {
    for (const mode of ['compressor', 'limiter']) for (const k of [1, 2]) assert.match(hit(mode, k), /TRY CLICK$/);
  });
  it('the note stays short enough to stop before the stage bar', () => {
    for (const mode of ['compressor', 'limiter']) for (const k of [1, 2]) assert.ok(hit(mode, k).length <= 17, hit(mode, k));
  });
  it('the gate keeps its own words, and a click is not told to try a click', () => {
    assert.equal(hit('gate', 1), 'STEADY TONE · −20 dBFS');
    assert.equal(hit('gate', 2), 'NOISE · PEAKS ≈ −20 dBFS');
    assert.doesNotMatch(hit('compressor', 0), /TRY CLICK/);
  });
  it('the words under the display name the transient, keyed on the real source labels', () => {
    // owner 2026-11-15: "build waves 1 thru 3" (D62 adoption plan, item CMP-02): the Compression key is SPEED.
    for (const [name, control] of [['compConfig', 'SPEED']] as const) {
      const c = configOf(name);
      for (const label of ['SINE 440 Hz', 'PINK NOISE']) {
        const line = c.match(new RegExp(`'${label}': '([^']+)'`))?.[1];
        assert.ok(line, `${name} ${label}`);
        assert.ok(line.includes(control), line);
        // Owner 2026-12-02 ("Yes, use BURST"): the compressor points at its 50 ms BURST, the limiter at the CLICK.
        assert.match(line, /a sound that starts and stops: choose the SOUND EVENT\./);
      }
      // `SINE ${hz} Hz` is what the screen looks the caption up by.
      assert.match(c, /sources: \[.*srcSine\(440\)/);
    }
    // 2026-12-04 (the Limiter built to the Compression standard): the Limiter has its own SOUND EVENT (a loud
    // start, then a held part), so its steady tone points there, in a line per source (captionExtra), as the Gate's do.
    const lim = configOf('limiterConfig');
    assert.match(lim, /'SINE 440 Hz: a steady tone at −20 dBFS\. GR stays at the amount the tone is over the ceiling, so RLS has nothing to show\. Pick SOUND EVENT 1 kHz to see RLS work\.'/);
    assert.match(lim, /sources: \[.*srcSine\(440\)/);
    assert.doesNotMatch(lim, /exploreCaptionBySource|transient|dotted outline/);
    assert.match(CFG, /label: `SINE \$\{hz\} Hz`/);
  });
  it('the source orders stay as recorded', () => {
    // Owner 2026-12-02 ("Yes, use BURST"): the Compression lab opens on its 50 ms BURST.
    assert.match(configOf('compConfig'), /sources: \[SRC_BURST_1K, srcClick\(120\), srcSine\(440\), SRC_PINK\]/);
    // owner 2026-11-15: "build waves 1 thru 3" (D62 adoption plan, item LIM-05): the Limiter now opens on CLICK 120.
    // 2026-12-04 (the Compression standard): its own SOUND EVENT comes first; CLICK 120 is next, one tap away.
    assert.match(configOf('limiterConfig'), /sources: \[SRC_LIMIT_EVENT, \{ \.\.\.srcClick\(120\), blurb: LIMIT_CLICK_BLURB \}, \{ \.\.\.srcSine\(440\), blurb: LIMIT_SINE_BLURB \}, \{ \.\.\.SRC_PINK, blurb: LIMIT_PINK_BLURB \}\]/);
  });
});

describe('4. Delay Lab: DAMP is said in dB', () => {
  const phrase = run<(hz: number, fb: number) => string>(`${lift(CFG, 'onePoleLossDb')}\n${lift(CFG, 'delayDampPhrase')}\nreturn delayDampPhrase;`);
  const loss = run<(fc: number, f: number) => number>(`${lift(CFG, 'onePoleLossDb')}\nreturn onePoleLossDb;`);
  const gain = run<(fc: number, f: number) => number>(`${lift(ANIM, 'onePoleGain')}\nreturn onePoleGain;`);

  it('the number is the one the hero draws from', () => {
    for (const fc of [2000, 6000, 20000]) for (const f of [1000, 6000]) {
      assert.ok(Math.abs(loss(fc, f) + 20 * Math.log10(gain(fc, f))) < 1e-9, `${fc}/${f}`);
    }
  });
  it('DARK 2k and TAPE 6k state the real loss, and higher frequencies do lose more', () => {
    assert.match(phrase(2000, 0.5), /each repeat after the first loses another 1\.0 dB at 1 kHz/);
    assert.match(phrase(6000, 0.5), /each repeat after the first loses another 0\.1 dB at 1 kHz/);
    assert.match(phrase(2000, 0.5), /Higher frequencies lose more than that, so the damping is easier to hear on PINK/);
    assert.ok(loss(2000, 8000) > loss(2000, 1000));
  });
  it('says nothing when damping is off, and is honest with no feedback', () => {
    assert.equal(phrase(20000, 0.5), '');
    assert.match(phrase(2000, 0), /needs FEEDBACK/);
  });
  it('rides the hero caption, and fxAnim stays out of the config file at runtime', () => {
    assert.match(configOf('delayConfig'), /delayDampPhrase\(v\[P\.dampHz\], v\[P\.delayFeedback\]\)/);
    assert.match(CFG, /import type \{ DynSignal, FxSrc \} from '\.\/fxAnim';/);
    assert.doesNotMatch(CFG, /^import \{[^}]*\} from '\.\/fxAnim';/m);
  });
});
