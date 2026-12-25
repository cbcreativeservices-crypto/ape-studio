/**
 * Sound Envelope & Transients Lab (owner brief 2026-09-02) — how a sound
 * evolves over time at its source. Visual only: sliders redraw the envelope
 * instantly and a playhead can SWEEP the shape (slowed, badged); nothing is
 * ever played. Deliberately NOT about propagation (page 6 draws the line).
 *
 * Learning objectives from the brief, and where each lands:
 *   rise time        → p1 live readout + worked example, p3 markers, check 3
 *   transients       → p3 (sharp / soft / none + why they matter), check 1
 *   duration         → p4 numbered log timeline, impulse → continuous
 *   peak vs average  → p5 lines on the waveform + numbers, check 4
 *   dynamic range    → p5 worked example (four spans), check 5
 *   envelope ≠ propagation → p6, check 6
 *
 * FULL SCREEN (owner 2026-09-25 legibility pass): every chart sits in an
 * ExpandableFigure with the page's own controls docked under the enlarged
 * drawing — the SAME slider / button elements the page shows, so state is
 * shared and the learner adjusts while enlarged. Chart labels ≥ 9 pt.
 */
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../theme/tokens';
import {
  PRESETS, SPEECH_SYLLABLES, TRANSIENTS, DURATION_BANDS, DURATION_EXAMPLES, logTimePos, speechCurve, riseTimeMs, adsrTotalMs,
  envelopeAudio, PRESET_TONES, crestFactorDb, peakAbs, rms, toDb, type Adsr, type TransientKind,
} from '../../../features/envelope/envelopeModel';
import { PagedLab, type PageCtx, type PageDef } from '../kit/PagedLab';
import { ExpandableFigure } from '../kit/ExpandableFigure';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import { ControlSlider } from '../amp/kit';
import { CHART_HONESTY, EnvelopeChart } from './EnvelopeChart';
import { ENVELOPE_END_GUIDE, envelopePageGuide } from './envelopeScreenGuides';
import { envLogMs, envToLog, fmtEnvMs } from '../../../features/lab/sliderMaps';
import { termWithShort } from '../../../features/lab/plainTerms';

/** Preset handed from the gallery to the explorer (module-local, consumed once on arrival). */
let handoff: { name: string; adsr: Adsr } | null = null;

const DEFAULT: Adsr = { attackMs: 40, decayMs: 200, sustain: 0.6, releaseMs: 300, holdMs: 500 };

/** Words introduced where they are first needed (progressive disclosure):
 *  the four stages on page 1, transient + rise time on page 3, duration on page 4. */
const WORDS_ADSR: [string, string][] = [
  ['Envelope', 'the shape of a sound’s level over time, from silence back to silence'],
  ['Attack', 'the rise from silence to peak level'],
  ['Decay', 'the fall from peak toward the sustain level'],
  ['Sustain', 'the level held while energy keeps being supplied'],
  ['Release', 'the fall from the sustain level back to silence after the energy stops'],
];
const WORDS_TRANSIENT: [string, string][] = [
  ['Transient', 'the brief, fast-changing onset — the part the ear uses to place and identify a sound'],
  ['Rise time', 'how long the attack takes to climb from 10 % to 90 % of peak — always shorter than the attack itself'], // NEW COPY (definition extended)
];

/* ── shared helpers ─────────────────────────────────────────────────────── */

/** A fractional time below 10 ms keeps one decimal (the log lanes' 0.1 ms steps). */
const fmtMs = fmtEnvMs;
/** Never prints "-0.0 dB". */
const fmtDb = (v: number) => { const r = Math.round(v * 10) / 10; return `${r === 0 ? '0.0' : r.toFixed(1)} dB`; };

/**
 * Mark the page done ONCE per mount. `ctx.isDone` seen from inside the shared
 * ControlSlider's PanResponder is the mount-time value (the responder keeps
 * the first onChange it was handed), so a ref — not the ctx — guards it.
 */
function useTouch(ctx: PageCtx) {
  const touched = useRef(false);
  return () => {
    if (touched.current) return;
    touched.current = true;
    if (!ctx.isDone) ctx.markDone();
  };
}

function Words({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <Card>
      <Eyebrow>{title}</Eyebrow>
      {items.map(([t, d]) => <Text key={t} style={styles.gloss}><Text style={styles.term}>{t}</Text> — {d}</Text>)}
    </Card>
  );
}

/* ── page 1: explorer ───────────────────────────────────────────────────── */

function PageExplorer({ ctx }: { ctx: PageCtx }) {
  const [loaded, setLoaded] = useState(() => { const h = handoff; handoff = null; return h; });
  const [adsr, setAdsr] = useState<Adsr>(() => loaded?.adsr ?? DEFAULT);
  const touch = useTouch(ctx);
  // FUNCTIONAL updates only: the shared ControlSlider's PanResponder keeps the
  // FIRST onChange it was given, so `{ ...adsr, [k]: v }` here would silently
  // reset every OTHER slider to its mount value on each drag.
  const set = (k: keyof Adsr) => (v: number) => { setAdsr((prev) => ({ ...prev, [k]: v })); touch(); };
  // Log sliders with an honest zero: position 0 IS 0 ms (a snare has no
  // release at all), then 1 ms … 2000 ms. Without it a gallery preset with
  // release 0 showed "1 ms" on the slider and "0 ms" in the readout.
  // Below 10 ms the value keeps 0.1 ms resolution (slider pass 2026-10-14):
  // whole ms snapped the thumb to 0 and read "1 ms" against a "0 ms" value.
  const logMs = envLogMs;
  const toLog = envToLog;
  const laneMs = (v: number) => { const m = logMs(v); return m < 1000 ? fmtEnvMs(m) : `${m} ms`; };
  const rise = riseTimeMs(adsr);
  const snap = adsr.attackShape === 'exponential';
  const natural = adsr.decayShape === 'exponential';
  // The four A / D / S / R sliders — on the page under the chart AND docked
  // under it in full screen (same elements, one state). Hold and the curve
  // toggles stay on the page: with them the dock outgrew a 812-tall phone.
  // The live readout: in the card on the page and at the top of the
  // full-screen dock (parity pass 2026-09-26) — one element, one state.
  const explorerRead = <Text style={styles.read}>attack {fmtMs(adsr.attackMs)} → rise time (10→90 %) {rise.toFixed(1)} ms · total duration {fmtMs(adsrTotalMs(adsr))}</Text>;
  const adsrSliders = (
    <>
      <ControlSlider label="Attack" value={toLog(adsr.attackMs)} min={0} max={3.3} step={0.02} format={laneMs} onChange={(v) => set('attackMs')(logMs(v))} />
      <ControlSlider label="Decay" value={toLog(adsr.decayMs)} min={0} max={3.5} step={0.02} format={laneMs} onChange={(v) => set('decayMs')(logMs(v))} />
      <ControlSlider level label="Sustain level" value={adsr.sustain} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)} %`} onChange={set('sustain')} />
      <ControlSlider label="Release" value={toLog(adsr.releaseMs)} min={0} max={3.5} step={0.02} format={laneMs} onChange={(v) => set('releaseMs')(logMs(v))} />
    </>
  );
  return (
    <View style={{ gap: 12 }}>
      <Lead>Every sound has a shape in time. Move the sliders and watch the envelope — and the waveform inside it — redraw instantly.</Lead>
      {/* ENV-04 (owner 2026-11-15, "build waves 1 thru 3"): say what the learner should notice
          ("starts at once", not "snap": ATTACK: SNAP below is a different control, the curve shape). */}
      <Prompt>Try it: drag ATTACK all the way left and the sound starts at once; drag it right and it fades in slowly. That rise is the attack.</Prompt>
      {loaded ? <Text style={styles.loaded}>LOADED FROM THE GALLERY · {loaded.name.toUpperCase()}</Text> : null}{/* NEW COPY */}
      <EnvelopeChart adsr={adsr} showRise sweep reduceMotion={ctx.reduceMotion} title="ENVELOPE · A / D / S / R (waveform shaped by it)" controls={adsrSliders} readout={explorerRead} />
      {adsrSliders}
      <ControlSlider label="Hold (energy still supplied)" value={adsr.holdMs} min={0} max={2000} step={10} format={(v) => `${v} ms`} onChange={set('holdMs')} />
      <Row>
        <Btn label={snap ? 'ATTACK: SNAP' : 'ATTACK: LINEAR'} a11y={`Attack curve: ${snap ? 'snap' : 'linear'}. Tap to switch.`} onPress={() => { setAdsr((p) => ({ ...p, attackShape: p.attackShape === 'exponential' ? 'linear' : 'exponential' })); touch(); }} />
        <Btn label={natural ? 'DECAY: NATURAL' : 'DECAY: LINEAR'} a11y={`Decay curve: ${natural ? 'natural' : 'linear'}. Tap to switch.`} onPress={() => { setAdsr((p) => ({ ...p, decayShape: p.decayShape === 'exponential' ? 'linear' : 'exponential' })); touch(); }} />
        <Btn label="RESET" a11y="Reset the sliders to the starting shape" onPress={() => { setAdsr(DEFAULT); setLoaded(null); }} />
      </Row>
      <Card>
        <Eyebrow>READOUT · FROM THE DRAWN SHAPE</Eyebrow>
        {explorerRead}
        {/* NEW COPY — live worked example for rise time */}
        <Body>{adsr.attackMs <= 0
          ? 'An attack of 0 ms is an instant jump that no real source can make. There is no climb to measure, so the rise time is 0, and both gold dots sit on the straight-up edge at the left. Raise ATTACK and watch them spread apart along the climb.'
          : `Rise time (${rise.toFixed(1)} ms) is shorter than the attack (${fmtMs(adsr.attackMs)}) because it skips the first and last 10 % of the climb${snap ? ' — and a snap attack does most of its climbing early, so its rise time is shorter still' : ''}.`}</Body>
        <Body>{adsr.attackMs < 15 ? 'A fast attack like this IS a transient: the onset is over before the ear can follow it.' : adsr.attackMs < 120 ? 'A medium attack sounds like a quick rise, not a click.' : 'A slow attack has no real transient; the sound swells in.'} {adsr.sustain === 0 ? 'With zero sustain the sound is percussive: it can only decay.' : adsr.holdMs === 0 ? 'Hold is at 0 ms, so the sound never stays at the sustain level: the release starts as soon as the decay ends.' : 'With sustain above zero the sound holds as long as energy keeps coming.'}</Body>
      </Card>
      <Words title="THE WORDS · THE FOUR STAGES" items={WORDS_ADSR} />
    </View>
  );
}

/* ── page 2: gallery ────────────────────────────────────────────────────── */

function PageGallery({ ctx }: { ctx: PageCtx }) {
  const [sel, setSel] = useState<string>('snare');
  const touch = useTouch(ctx);
  const preset = PRESETS.find((p) => p.id === sel);
  const pick = (id: string) => { setSel(id); touch(); };
  // The preset buttons: on the page (with SPEECH) and docked under the chart
  // in full screen (presets only — SPEECH swaps the chart out).
  const presetBtns = PRESETS.map((p) => <Btn key={p.id} label={p.name} tone={sel === p.id ? 'primary' : 'plain'} onPress={() => pick(p.id)} a11y={`${p.name}, ${p.kind}`} />);
  // The preset's four times: in the card and at the top of the full-screen dock.
  const galleryRead = preset ? <Text style={styles.read}>{preset.name.toUpperCase()} · attack {preset.adsr.attackMs} ms · decay {preset.adsr.decayMs} ms · sustain {Math.round(preset.adsr.sustain * 100)} % · release {preset.adsr.releaseMs} ms</Text> : null;
  return (
    <View style={{ gap: 12 }}>
      <Lead>Simplified envelope shapes for common sounds. These are teaching shapes — real instruments vary with playing technique, register and room.</Lead>
      <Prompt>Compare a percussive shape with a sustained one: where does each spend most of its time — falling, or held?</Prompt>{/* NEW COPY */}
      <Row>
        {presetBtns}
        <Btn label="Speech" tone={sel === 'speech' ? 'primary' : 'plain'} onPress={() => pick('speech')} a11y="Speech, a sequence of syllables" />
      </Row>
      {preset ? (
        <>
          <EnvelopeChart adsr={preset.adsr} tone={PRESET_TONES[preset.id]} sweep reduceMotion={ctx.reduceMotion} title={`${preset.name.toUpperCase()} · ${preset.kind.toUpperCase()} · TEACHING SHAPE`} fullTitle="GALLERY" controls={<Row>{presetBtns}</Row>} readout={galleryRead} />
          <Card>
            <Body>{preset.notice}</Body>
            {preset.bullets.map((b) => <Text key={b} style={styles.gloss}>• {b}</Text>)}
            {galleryRead}
            <Btn
              label="LOAD INTO THE EXPLORER ›"
              tone="primary"
              a11y={`Load ${preset.name} into the explorer in module 1`}
              onPress={() => { handoff = { name: preset.name, adsr: preset.adsr }; if (ctx.goTo) ctx.goTo(0); }}
            />
            {!ctx.goTo ? <Body>Then go back one module — the explorer opens with this shape loaded.</Body> : null}
          </Card>
        </>
      ) : (
        <>
          <SpeechChart />
          <Card>
            <Body>Spoken language is a sequence of changing transients and sustained sounds: many consonants are short bursts and stops, and vowels are the sustained parts. Each syllable has its own small envelope, with near-silence between many of them — which is why speech needs its onsets intact to stay intelligible.</Body>
            <Body>Notice the gaps: those near-silences, and the sharp onsets that follow them, help a listener understand the words. If a fast, heavy compressor squashes the onsets, or a boomy room smears them, the words run together.</Body>{/* NEW COPY */}
            <Text style={styles.read}>{SPEECH_SYLLABLES.map((s) => s.label).join(' · ')} — {SPEECH_SYLLABLES.length} syllable envelopes</Text>
          </Card>
        </>
      )}
    </View>
  );
}

function SpeechChart() {
  const { t, v, marks } = speechCurve(400);
  const W = 340, H = 130, top = 16, bottom = H - 24;
  const total = t[t.length - 1];
  const x = (ms: number) => 10 + (ms / total) * (W - 20);
  const pts = Array.from(t, (ms, i) => `${x(ms).toFixed(1)},${(bottom - v[i] * (bottom - top)).toFixed(1)}`).join(' ');
  return (
    <View style={{ gap: 4 }}>
      <Text style={styles.chartTitle}>SPEECH · “PRO-FES-SION-AL AU-DI-O” · {marks.length} SYLLABLE ENVELOPES</Text>
      <ExpandableFigure aspect={W / H} title="SPEECH" badge={CHART_HONESTY} render={(w, h) => (
      <View accessible accessibilityRole="image" accessibilityLabel={`Speech: ${marks.length} syllables over ${Math.round(total)} milliseconds, each a short envelope with near-silence between. Illustrative model.`} style={{ width: w, height: h }}>
        <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={h} viewBox={`0 0 ${W} ${H}`}>
          <Rect x={0} y={0} width={W} height={H} rx={8} fill="#0a0a0c" stroke={colors.hairline} />
          {marks.map((m, i) => (
            <G key={m.label}>
              <Rect x={x(m.startMs)} y={top - 4} width={Math.max(1, x(m.endMs) - x(m.startMs))} height={bottom - top + 8} fill="#ffffff" opacity={i % 2 ? 0.05 : 0.03} />
              <SvgText x={(x(m.startMs) + x(m.endMs)) / 2} y={H - 8} fontSize={9.5} fill={colors.textSecondary} textAnchor="middle" fontFamily={fonts.oswaldMedium}>{m.label}</SvgText>
            </G>
          ))}
          <Line x1={10} y1={bottom} x2={W - 10} y2={bottom} stroke="rgba(255,255,255,0.12)" />
          <Polyline points={pts} fill="none" stroke={colors.cyanBright} strokeWidth={2} />
          <SvgText x={W - 8} y={12} fontSize={9} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.barlowMedium}>{Math.round(total)} ms →</SvgText>
        </Svg>
      </View>
      )} />
      <Text style={styles.caption}>{CHART_HONESTY} Syllable timing is typical, not a recording.</Text>
    </View>
  );
}

/* ── page 3: transients ─────────────────────────────────────────────────── */

const WHY: [string, string][] = [
  ['Percussion', 'the transient is the hit itself; remove the onset and a snare becomes a burst of noise with no hit'],
  ['Speech intelligibility', 'many consonants are transients; when they are lost or smeared, words blur together'],
  ['Instrument identification', 'the first tens of milliseconds help you tell a piano from a guitar more than the rest of the note does'],
  ['Compression', 'a compressor’s attack time decides whether the transient passes through or gets flattened'],
  ['Limiters', 'peak limiters exist because transients are where the peaks are'],
  ['Loudspeaker performance', 'reproducing a transient cleanly needs a driver that starts and stops fast — and an amplifier with the current to do it'],
];

function PageTransients({ ctx }: { ctx: PageCtx }) {
  const [kind, setKind] = useState<TransientKind>('sharp');
  const touch = useTouch(ctx);
  const t = TRANSIENTS[kind];
  // The three onsets: on the page and docked under the chart in full screen.
  const riseRead = <Text style={styles.read}>{t.name.toUpperCase()} · rise time (10→90 %) {riseTimeMs(t.adsr).toFixed(1)} ms · attack {fmtMs(t.adsr.attackMs)}</Text>;
  const onsets = (
    <Row>
      {(Object.keys(TRANSIENTS) as TransientKind[]).map((k) => <Btn key={k} label={TRANSIENTS[k].name} tone={kind === k ? 'primary' : 'plain'} onPress={() => { setKind(k); touch(); }} />)}
    </Row>
  );
  return (
    <View style={{ gap: 12 }}>
      <Lead>The transient is the onset — the first moments of a sound, often only a few milliseconds. Short as it is, it tells your ear a lot about what made the sound.</Lead>
      <Prompt>Step through the three onsets and watch the rise-time readout jump from about a millisecond to hundreds. Same peak each time; the onset is the big change, though each also settles to a different level.</Prompt>{/* NEW COPY */}
      {onsets}
      <EnvelopeChart adsr={t.adsr} showRise sweep reduceMotion={ctx.reduceMotion} title={`${t.name.toUpperCase()} · TEACHING SHAPE`} fullTitle="TRANSIENT" controls={onsets} readout={riseRead} />
      <Card>
        <Body>{t.note}</Body>
        {riseRead}
      </Card>
      <Words title="THE WORDS · ONSETS" items={WORDS_TRANSIENT} />
      <Eyebrow>WHY TRANSIENTS MATTER</Eyebrow>
      <Card>
        {WHY.map(([k, d]) => <Text key={k} style={styles.gloss}><Text style={styles.term}>{k}</Text> — {d}</Text>)}
      </Card>
    </View>
  );
}

/* ── page 4: duration ───────────────────────────────────────────────────── */

function PageDuration({ ctx }: { ctx: PageCtx }) {
  const [sel, setSel] = useState<number | null>(null);
  const touch = useTouch(ctx);
  const W = 340, H = 150, AXIS = 104, PAD = 12;
  const x = (msv: number) => PAD + logTimePos(msv) * (W - 2 * PAD);
  const chosen = sel != null ? DURATION_EXAMPLES[sel] : null;
  const pick = (i: number) => { setSel(i); touch(); };
  // The selected marker's name is the only label drawn in the chart: seven
  // names on a log axis collided in three staggered rows, so the markers are
  // numbered and the numbered buttons below carry the names.
  const lx = chosen ? x(chosen.ms) : 0;
  const anchor: 'start' | 'middle' | 'end' = lx < 70 ? 'start' : lx > W - 70 ? 'end' : 'middle';
  const labelX = anchor === 'start' ? Math.max(PAD, lx - 8) : anchor === 'end' ? Math.min(W - PAD, lx + 8) : lx;
  // The numbered buttons: on the page and docked under the timeline in full screen.
  const picks = (
    <Row>
      {DURATION_EXAMPLES.map((e, i) => <Btn key={e.name} label={`${i + 1} · ${e.name}`} tone={sel === i ? 'primary' : 'plain'} onPress={() => pick(i)} a11y={`${i + 1}, ${e.name}, about ${fmtMs(e.ms)}, ${e.category}`} />)}
    </Row>
  );
  return (
    <View style={{ gap: 12 }}>
      <Lead>Sounds last from a few milliseconds to many seconds. To fit them all on one line, the timeline is logarithmic.</Lead>
      <Prompt>Tap a numbered marker, or its button. Notice how far apart 12 ms and 12 s sit: each equal step to the right along the axis multiplies the time by ten.</Prompt>{/* NEW COPY */}
      <View style={{ gap: 4 }}>
        <Text style={styles.chartTitle}>DURATION · IMPULSE → CONTINUOUS · LOG TIME</Text>
        <ExpandableFigure aspect={W / H} title="DURATION" badge="Typical values, for illustration, not measured." controls={<View style={styles.dock}>{picks}</View>} render={(w, h) => (
        <View accessible accessibilityRole="image" accessibilityLabel={`Duration timeline on a logarithmic axis from 1 millisecond to 20 seconds: ${DURATION_EXAMPLES.map((e, i) => `${i + 1}, ${e.name}, about ${fmtMs(e.ms)}, ${e.category}`).join('; ')}.${chosen ? ` Selected: ${chosen.name}.` : ''} Typical values, illustrative.`} style={{ width: w, height: h }}>
          <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={h} viewBox={`0 0 ${W} ${H}`}>
            <Rect x={0} y={0} width={W} height={H} rx={8} fill="#0a0a0c" stroke={colors.hairline} />
            {DURATION_BANDS.map((b, i) => (
              <G key={b.category}>
                <Rect x={x(b.fromMs)} y={32} width={Math.max(1, x(b.toMs) - x(b.fromMs))} height={AXIS - 32} fill="#ffffff" opacity={i % 2 ? 0.05 : 0.025} />
                <SvgText x={(x(b.fromMs) + x(b.toMs)) / 2} y={26} fontSize={9} fill={chosen?.category === b.category ? colors.cyanBright : colors.textSub} textAnchor="middle" fontFamily={fonts.oswaldMedium}>{b.category.toUpperCase()}</SvgText>
              </G>
            ))}
            <Line x1={PAD} y1={AXIS} x2={W - PAD} y2={AXIS} stroke={colors.textSub} />
            {[1, 10, 100, 1000, 10000].map((tick) => (
              <G key={tick}>
                <Line x1={x(tick)} y1={AXIS} x2={x(tick)} y2={AXIS + 4} stroke={colors.textSub} />
                <SvgText x={x(tick)} y={AXIS + 15} fontSize={10} fill={colors.textMuted} textAnchor={tick === 1 ? 'start' : 'middle'} fontFamily={fonts.barlowMedium}>{tick >= 1000 ? `${tick / 1000} s` : `${tick} ms`}</SvgText>
              </G>
            ))}
            {chosen ? (
              <G>
                <Line x1={lx} y1={AXIS - 9} x2={lx} y2={54} stroke={colors.cyanBright} strokeWidth={1} />
                <SvgText x={labelX} y={50} fontSize={9.5} fill={colors.cyanBright} textAnchor={anchor} fontFamily={fonts.oswaldMedium}>{chosen.name.toUpperCase()} · {fmtMs(chosen.ms)}</SvgText>
              </G>
            ) : null}
            {DURATION_EXAMPLES.map((e, i) => {
              const on = sel === i;
              const cx = x(e.ms);
              return (
                <G key={e.name} onPress={() => pick(i)}>
                  {/* invisible hit area — the numbered buttons below are the 44 pt targets */}
                  <Rect x={cx - 13} y={AXIS - 24} width={26} height={44} fill="#000000" fillOpacity={0.01} />
                  <Circle cx={cx} cy={AXIS} r={on ? 8 : 6.5} fill={on ? colors.cyanBright : '#0a0a0c'} stroke={on ? colors.cyanBright : colors.textSub} strokeWidth={1.2} />
                  <SvgText x={cx} y={AXIS + 3.4} fontSize={9} fill={on ? colors.black : colors.textSecondary} textAnchor="middle" fontFamily={fonts.oswaldMedium}>{i + 1}</SvgText>
                </G>
              );
            })}
            <SvgText x={W - 8} y={H - 8} fontSize={10} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.barlowMedium}>log time →</SvgText>
          </Svg>
        </View>
        )} />
        <Text style={styles.caption}>Typical values, for illustration, not measured; real sounds vary.</Text>{/* NEW COPY */}
      </View>
      {picks}
      <Card>
        {chosen ? (
          <>
            <Eyebrow>{chosen.name.toUpperCase()} · {chosen.category.toUpperCase()}</Eyebrow>
            <Body>About {fmtMs(chosen.ms)} — {DURATION_BANDS.find((b) => b.category === chosen.category)!.label}. {chosen.category === 'continuous' ? 'Its envelope is all sustain.' : chosen.category === 'impulse' ? 'Over before the ear can follow it — an impulse is almost pure transient.' : 'Long enough to have a clear onset, body and tail.'}</Body>
          </>
        ) : (
          <Body>Tap an example to place it on the timeline. Typical values — real sounds vary.</Body>
        )}
        {/* NEW COPY */}
        <Body>Why duration matters: the shorter a sound, the less time any processor has to react — an impulse is over before a slow compressor can turn it down, which is why many digital limiters look ahead. The longer a sound lasts, the more the meter reading depends on its body, not its onset.</Body>
      </Card>
    </View>
  );
}

/* ── page 5: peak vs average ────────────────────────────────────────────── */

function PagePeakAverage({ ctx }: { ctx: PageCtx }) {
  const [id, setId] = useState<'snare' | 'trumpet'>('snare');
  const touch = useTouch(ctx);
  const preset = PRESETS.find((p) => p.id === id)!;
  // The SAME source the chart draws (real pitch + the snare's wire noise).
  const wave = envelopeAudio(preset.adsr, PRESET_TONES[preset.id]);
  const pk = peakAbs(wave), av = rms(wave);
  const crest = crestFactorDb(wave);
  // The two shapes: on the page and docked under the chart in full screen.
  const crestRead = (
    <Text style={styles.read}>
      <Text style={{ color: colors.textPrimary }}>peak {fmtDb(toDb(pk))}</Text> · <Text style={{ color: colors.purple }}>average (RMS) {fmtDb(toDb(av))}</Text> · crest factor {crest.toFixed(1)} dB
    </Text>
  );
  const shapes = (
    <Row>
      <Btn label="Percussive (snare)" tone={id === 'snare' ? 'primary' : 'plain'} onPress={() => { setId('snare'); touch(); }} />
      <Btn label="Sustained (trumpet)" tone={id === 'trumpet' ? 'primary' : 'plain'} onPress={() => { setId('trumpet'); touch(); }} />
    </Row>
  );
  return (
    <View style={{ gap: 12 }}>
      <Lead>Two meters can disagree about the same sound: a peak meter follows the transient, and an average meter follows the body.</Lead>
      <Prompt>Switch between the two shapes and watch the gap between the PEAK line and the AVERAGE line. That gap is the crest factor.</Prompt>{/* NEW COPY */}
      {shapes}
      {/* ENV-01 (owner 2026-11-15, "build waves 1 thru 3"): the plain meaning comes BEFORE the dB
          numbers, and dB is glossed once with the shared words (plainTerms.ts). The chart's own
          "relative to full scale" caption went: the card's eyebrow already says it (a line out). */}
      <EnvelopeChart adsr={preset.adsr} tone={PRESET_TONES[preset.id]} showRegions={false} showPeakAvg title={`${preset.name.toUpperCase()} · PEAK VS AVERAGE`} fullTitle="PEAK / AVG" controls={shapes} readout={crestRead} />
      <Card>
        <Eyebrow>COMPUTED FROM THE DRAWN WAVEFORM · RELATIVE TO FULL SCALE</Eyebrow>
        <Body>{`A big gap between the lines means a spiky sound, like a drum; a small gap, a steady sound, like a trumpet. The numbers are in ${termWithShort('db')}.`}</Body>
        {crestRead}
        <Body>{id === 'snare' ? 'The percussive sound spends almost all its time far below its peak: a big crest factor. A peak meter reads it high; an average meter barely moves.' : 'The sustained sound sits near its peak most of the time: a small crest factor. Peak and average meters nearly agree.'}</Body>
      </Card>
      <Card>
        <Eyebrow>WORKED EXAMPLE · TWO LEVELS, TWO SPANS</Eyebrow>
        {/* NEW COPY — dynamic range was a single clause before; the brief lists it as an objective */}
        <Body><Text style={styles.term}>Peak</Text> — the highest level the sound reaches. Here {fmtDb(toDb(pk))}.</Body>
        <Body><Text style={styles.term}>Average (RMS)</Text> — a kind of average level over the whole sound. Here {fmtDb(toDb(av))}.</Body>
        <Body><Text style={styles.term}>Crest factor</Text> = peak − average = {crest.toFixed(1)} dB. It belongs to ONE sound.</Body>
        <Body><Text style={styles.term}>Dynamic range</Text> = loudest − quietest. It belongs to a whole performance (a whisper at −50 dB against a shout at 0 dB is 50 dB of dynamic range) or to a system (its clipping point down to its noise floor). Crest factor and dynamic range are different spans, but they are connected: a signal with strong transients needs more of a system’s range, because its peaks sit so far above its average.</Body>
      </Card>
      <Card>
        <Eyebrow>WHY IT MATTERS</Eyebrow>
        {/* NEW COPY */}
        <Body>Peak limiters watch peaks, because that is where clipping happens. Loudness targets and VU-style meters watch averages, because that is closer to what the ear calls loud. If you set your levels by the average alone, the transients can clip. If you set them by the peaks alone, the program can sound quiet.</Body>
      </Card>
    </View>
  );
}

/* ── page 6: envelope vs propagation ───────────────────────────────────── */

function PageScope({ ctx }: { ctx: PageCtx }) {
  return (
    <View style={{ gap: 12 }}>
      <Lead>These two ideas are easy to mix up, so this module keeps them apart.</Lead>
      <Card>
        <Eyebrow>SOUND ENVELOPE · THIS LAB</Eyebrow>
        <Body>How a sound changes over time AT ITS SOURCE: attack, transient, decay, sustain, release, duration, peak versus average level.</Body>
      </Card>
      <Card>
        <Eyebrow>WAVE PROPAGATION · THE WAVE PHYSICS LAB</Eyebrow>
        <Body>How sound travels through a medium and meets the environment: speed of sound, distance, reflection, absorption, diffraction, refraction, coverage.</Body>
      </Card>
      <Body>ADSR does not describe propagation. A snare’s envelope at the source is the same whether you stand at one meter or twenty — what changes with distance and the room is propagation. You can study that in the Wave Physics Laboratory, in Audio Fundamentals.</Body>
      <Body>The classic mix-up: a long reverb tail is NOT a long release. Release is the source stopping; the tail is the room still sending back energy after the source has stopped.</Body>{/* NEW COPY */}
      {/* The button used to vanish with no word of what it did (novice audit
          2026-11-14): the page now says it is done. */}
      {!ctx.isDone ? <Btn label="GOT IT ›" tone="primary" onPress={ctx.markDone} /> : <Text style={styles.loaded}>✓ THIS MODULE IS DONE · TAP NEXT TO MOVE ON</Text>}
    </View>
  );
}

/* ── page 7: checks ─────────────────────────────────────────────────────── */

/** Correct answers deliberately land on different positions (2,0,1,3,1,2) and
 *  distractors are written to similar lengths — no position or length cue.
 *  Each check targets a named misconception; the explanation names it. */
const CHECKS: { q: string; options: string[]; correct: number; explain: string; wrong?: (string | undefined)[] }[] = [
  {
    q: 'Which part of an envelope is the transient?',
    options: ['The steady sustain', 'The fading release', 'The fast-changing onset', 'The silence between notes'], // NEW COPY (rebalanced)
    correct: 2,
    explain: 'The transient is the brief, fast-changing onset — the part the ear uses to place and identify the sound.',
    // Fix round 2026-11-14 (S2 rule): a reason per wrong option; never the answer.
    wrong: ['The sustain is the held part, where little changes. On the Transient Explorer, where does the shape change fastest?', 'The release is the fade at the end, after the energy stops. Look at the other end of the shape.', undefined, 'Silence has no sound to place or identify. Look for the part of the shape that changes fastest.'],
  },
  {
    q: 'Which of these describes a piano note?',
    options: ['No true sustain — it can only decay', 'A long, true sustain', 'No decay at all', 'A slow, swelling attack'], // NEW COPY (rebalanced)
    correct: 0,
    explain: 'A struck string can only lose energy. The pedal lets that decay run longer, but nothing keeps supplying energy the way a bow does.', // NEW COPY
    // Fix round 2026-11-14 (S2 rule): a reason per wrong option; never the answer.
    wrong: [undefined, 'A true sustain needs energy supplied the whole time, like a bow. Once the hammer strikes, does anything keep feeding the string?', 'Look at the Piano shape in Common Sound Shapes: after the hit, the level never holds flat.', 'A hammer hits the string in an instant. Compare the Piano and Violin shapes in Common Sound Shapes.'],
  },
  {
    // NEW COPY — rise time objective
    q: 'A drawn attack takes 40 ms from silence to peak. Its rise time (10→90 %) is…',
    options: ['Zero — rise time only applies to percussion', 'Less than 40 ms — it skips the first and last 10 % of the climb', 'Exactly 40 ms — rise time and attack time are the same thing', 'More than 40 ms — it includes the decay as well'],
    correct: 1,
    explain: 'Rise time is measured between the 10 % and 90 % crossings, so it is always shorter than the attack: about 32 ms for a linear 40 ms attack, shorter still for a snap. Attack time and rise time are related but not the same.',
    // Fix round 2026-11-14 (S2 rule): a reason per wrong option; never the answer.
    wrong: ['Rise time applies to any onset, not just percussion. Look at the two gold dots on the Explorer chart.', undefined, 'Watch the two gold dots on the Explorer: they do not sit at silence and at the peak.', 'Rise time ends before the peak, so the decay never enters it. Look where the second gold dot sits.'],
  },
  {
    q: 'Why can a peak meter and an average meter disagree about a snare hit?',
    options: ['One of the two meters must be miscalibrated', 'Both read the same level, just on different scales', 'Average meters are built to ignore percussion', 'The hit sets the peak; the short body keeps the average low'], // NEW COPY (rebalanced)
    correct: 3,
    explain: 'The hit spends almost all its time far below its peak — a large crest factor — so the peak reads high while the average stays low. Both meters are right; they measure different things.', // NEW COPY
    // Fix round 2026-11-14 (S2 rule): a reason per wrong option; never the answer.
    wrong: ['Nothing is broken: on Peak vs Average both lines come from the same snare. Look at how far apart they sit.', 'They do not read the same level: on a snare the peak line and the average line sit far apart.', 'An average meter counts every sound. Compare where most of the snare’s time is spent with its peak.', undefined],
  },
  {
    // NEW COPY — dynamic range objective
    q: 'Crest factor and dynamic range are…',
    options: ['Two names for the same span, used by different manufacturers', 'Two different spans — one sound’s peak-to-average versus loudest-to-quietest overall', 'Two ways of reading the same peak meter, in dBFS and in VU', 'Two settings on a compressor — the ratio and the threshold'],
    correct: 1,
    explain: 'Crest factor is peak minus average of ONE sound. Dynamic range is loudest minus quietest — across a performance, or from a system’s clipping point down to its noise floor.',
    // Fix round 2026-11-14 (S2 rule): a reason per wrong option; never the answer.
    wrong: ['They answer different questions: one is about a single sound, the other about a whole performance or system.', undefined, 'dBFS and VU are meter scales. This question is about two spans of level, not two meters.', 'Ratio and threshold are compressor controls. These two terms describe the sound itself, not a processor.'],
  },
  {
    q: 'Does ADSR describe how sound travels through a room?',
    options: ['Only for percussive sounds, where the room matters most', 'Yes — the release stage is the room’s decay, which is why long halls sound sustained', 'No — ADSR describes the source over time; travel through space is propagation', 'Only outdoors, where there are no reflections to shape it'], // NEW COPY (rebalanced)
    correct: 2,
    explain: 'ADSR, transients and duration describe the sound at its source. The room’s decay is reverberation. That is part of propagation, the subject of the Wave Physics lab. A snare’s release at the source is the same in any room.', // NEW COPY
    // Fix round 2026-11-14 (S2 rule): a reason per wrong option; never the answer.
    wrong: ['Percussive or not, ADSR describes the sound at its source. The Envelope vs Propagation module keeps the two subjects apart.', 'A hall’s long ring comes after the source has stopped. Reread Envelope vs Propagation.', undefined, 'With or without reflections, an envelope describes the sound at its source. Reread Envelope vs Propagation to see what an envelope leaves out.'],
  },
];

function PageChecks({ ctx }: { ctx: PageCtx }) {
  const got = useRef(new Set<number>());
  const [n, setN] = useState(0);
  const complete = ctx.isDone || n >= CHECKS.length;
  const onCorrect = (i: number) => () => {
    got.current.add(i);
    setN(got.current.size);
    if (got.current.size >= CHECKS.length && !ctx.isDone) ctx.markDone();
  };
  return (
    <View style={{ gap: 12 }}>
      <Lead>Six checks — one per idea in this lab. If you pick a wrong answer, you get a hint and can try again.</Lead>{/* NEW COPY */}
      <Card tone={complete ? 'ok' : 'plain'}>
        <Eyebrow>{n >= CHECKS.length ? 'ALL CORRECT' : `${CHECKS.length - n} STILL TO GET RIGHT`}</Eyebrow>
        <Body>{complete ? (ctx.isDone && n < CHECKS.length ? 'This module is already complete — answer again for practice.' : 'All six — this module is complete.') : 'This module completes when all six are answered correctly.'}</Body>{/* NEW COPY — evening hunt 1 (2026-10-02): FINISH is never locked and records nothing (kit/PagedLab: the what's-left screen lists this page until it is done); the old lines said FINISH "unlocks" and "records it", and called the LAB complete when only this page was. */}
      </Card>
      {CHECKS.map((c, i) => <UnderstandingCheck key={i} question={c.q} options={c.options} correct={c.correct} explain={c.explain} wrong={c.wrong} onCorrect={onCorrect(i)} />)}
    </View>
  );
}

const PAGES: PageDef[] = [
  // Phase 3 (owner decision 1, 2026-11-14: "done = work done"): each module says
  // its kind. Modules 1–5 count when a control is used (useTouch); NEXT alone
  // no longer counts them. Envelope vs Propagation has nothing to do but read.
  { title: 'The Envelope Explorer', short: 'Explorer', Component: PageExplorer, manualDone: true },
  { title: 'Common Sound Shapes', short: 'Gallery', Component: PageGallery, manualDone: true },
  { title: 'Transient Explorer', short: 'Transients', Component: PageTransients, manualDone: true },
  { title: 'How Long Does a Sound Last?', short: 'Duration', Component: PageDuration, manualDone: true },
  { title: 'Peak vs Average Level', short: 'Peak/Avg', Component: PagePeakAverage, manualDone: true },
  { title: 'Envelope vs Propagation', short: 'Scope', Component: PageScope, reading: true },
  { title: 'Check Yourself', short: 'Check', Component: PageChecks, manualDone: true },
];

/** WHAT'S LEFT: each hands-on module names its own missing piece (S2 §4). */
export const ENVELOPE_STILL_TO_DO: Record<number, string> = {
  0: 'Still to do: move any slider, or switch a curve.',
  1: 'Still to do: tap one of the sound shapes.',
  2: 'Still to do: tap one of the transient types.',
  3: 'Still to do: tap one of the numbered sounds.',
  4: 'Still to do: tap Percussive (snare) or Sustained (trumpet).',
  6: 'Still to do: get all six questions in this module right.',
};

export function EnvelopeLabScreen() {
  return (
    <PagedLab
      labId="envelope"
      title="Sound Envelope & Transients Lab"
      subtitle="How a sound evolves over time — at its source."
      pages={PAGES}
      // Screen Guide (owner 2026-10-31): the ⓘ on every page, the appended
      // check included, and on the what's-left screen (WHERE YOU ARE).
      pageGuide={envelopePageGuide}
      endGuide={ENVELOPE_END_GUIDE}
      // WHAT'S LEFT (fix round 2026-11-14, S2 §4): the one hands-on page names
      // what is missing; reading pages get the shared NEXT rule once.
      pageDetail={(i) => ENVELOPE_STILL_TO_DO[i]}
      // A CONCEPT lab (owner rule 2026-10-31): visual only, nothing is
      // measured — every chart carries its own ILLUSTRATIVE MODEL badge — so
      // no accuracy note; the ⓘ takes its spot.
      accuracy={false}
    />
  );
}

const styles = StyleSheet.create({
  read: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
  gloss: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  term: { color: colors.textPrimary, fontFamily: fonts.barlowMedium },
  loaded: { color: colors.green, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.5 },
  chartTitle: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1.5 },
  caption: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 9.5, letterSpacing: 1, lineHeight: 13 },
  dock: { paddingHorizontal: 12, paddingBottom: 4, gap: 10 },
});
