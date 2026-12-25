/**
 * Lesson 10 hum, buzz and interference — HOW IT LOOKS (charter §2 layer 3).
 * The Rack Unit's stage for Lesson 10: three panels over the drawing's KEY,
 * inline and in FULL SCREEN (owner rule 2026-11-12: a drawing always carries
 * its key).
 *
 *   WAVEFORM — the first 100 ms of the analyzed buffer on a real time base
 *     (ticks every 20 ms): A is the clean program, B the program plus the
 *     chosen noise. Every sample is drawn (geometry wavePathD).
 *   LOW END  — the spectrum 0–300 Hz, linear, 1 Hz bins (a 48 000-point FFT
 *     of the 1 s buffer, engine/hum.ts): 50, 60, 100 and 120 Hz are marked
 *     and the REGION key lights one pair (60 / 120 or 50 / 100); the peaks
 *     are labeled in text.
 *   FULL     — the spectrum 20 Hz–20 kHz on a log axis (whine, hiss, crackle).
 * Levels are dB re full scale, relative only: never a sound level, never a
 * diagnosis (the page's written symptom says what a peak is evidence of).
 * A static picture: it changes only when a key is tapped. No sound here.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { BlurMask, Canvas, DashPathEffect, Group, Line, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { useStageTextScale } from '../../../rack/stageAspect';
import { WalkAnchor } from '../../../../../features/lab/walkthrough/WalkAnchor';
import { splitStageFont, type Rect } from '../sharedB/fit';
import { INK, KeyStrip, Lbl, mk, type KeyCellSpec } from '../sharedB/parts';
import { ScopeGlass } from '../sharedB/finish';
import { fmtHz, humAnalysis, type HumAnalysis, type PeakKind } from '../../engine/hum';
import { KEY_SYMBOLS, SOUND_SHORT, keyHere, labeledPeaks, type AB, type KeySymbol, type Region, type SoundId } from './model';
import { DB_BOTTOM, LOG_MAX_HZ, LOG_TICKS, LOW_MAX_HZ, MARKERS, PEAK_LABEL_OFF, dbY, logSpecPathD, logX, lowSpecPathD, lowX, peakLabelRows, scopeLayout, scopeNeedH, wavePathD, type PeakLabelPlace, type ScopeLayout } from './geometry';

export type HumStageState = {
  sound: SoundId;
  region: Region;
  ab: AB;
  /** The sound's label in the lesson ("Power-line hum"). */
  soundLabel: string;
  /** The lesson's written symptom for the sound (its caption). */
  symptom: string;
  keyItems: readonly string[];
};

const TRACE = '#9fe8b0';
const WAVE_INK = { a: '#6fa8ff', b: '#ffc64d' } as const;
export const PEAK_INK: Readonly<Record<PeakKind, string>> = {
  power: '#ffc64d',
  ripple: '#6fa8ff',
  double: '#e9eaee',
  harmonic: '#e9eaee',
  tone: '#e9eaee',
  burst: '#e9eaee',
};

/** The waveform's title on B while SOUND is on Clean program (no noise is added). */
export const WAVE_TITLE_NO_NOISE = 'WAVEFORM · B: PROGRAM, NO NOISE PICKED';

export function humSummary(st: HumStageState, a: HumAnalysis): string {
  const peaks = labeledPeaks(st.sound, st.region, st.ab);
  return [
    `Waveform, 100 milliseconds across, and spectrum from 0 to 300 hertz and from 20 hertz to 20 kilohertz. Showing ${st.ab === 'a' ? 'A, the clean program' : st.sound === 'clean' ? 'B, the program with no noise picked' : `B, the program plus ${st.soundLabel.toLowerCase()}`}.`,
    peaks.length ? `Labeled peaks: ${peaks.map((p) => fmtHz(p.hz)).join(', ')}.` : st.ab === 'b' && a.recipe.broadband ? 'No single peak: broadband.' : 'No steady noise peak.',
    `The pair of marks for ${st.region} hertz power is lit.`,
    st.symptom,
  ].join(' ');
}

/* ── the stage ───────────────────────────────────────────────────────────── */

export function HumScopeStage({ w, h, st }: { w: number; h: number; st: HumStageState }) {
  const ts = useStageTextScale();
  const S = useMemo(() => splitStageFont(w, h, ts, KEY_SYMBOLS.length, st.keyItems, scopeNeedH(ts)), [w, h, ts, st.keyItems]);
  const a = useMemo(() => humAnalysis(st.sound, st.region, st.ab), [st.sound, st.region, st.ab]);
  const cells = useMemo<KeyCellSpec[]>(() => KEY_SYMBOLS.map((sym) => keyCell(sym, st)), [st]);
  return (
    <View style={{ width: w, height: h, backgroundColor: INK.glass }}>
      <View accessible accessibilityRole="image" accessibilityLabel={humSummary(st, a)} style={{ width: w, height: S.scene.h }}>
        <ScopeScene w={w} h={S.scene.h} ts={ts} st={st} a={a} />
      </View>
      <WalkAnchor id="ge.10.key" style={{ width: w, height: S.key.shown }}>
        <KeyStrip w={w} layout={S.layout} shown={S.key.shown} ts={ts} items={st.keyItems} cells={cells} note="DIM LINES: NOT IN THIS SOUND" />
      </WalkAnchor>
    </View>
  );
}

function ScopeScene({ w, h, ts, st, a }: { w: number; h: number; ts: number; st: HumStageState; a: HumAnalysis }) {
  const L = useMemo<ScopeLayout>(() => scopeLayout({ x: 0, y: 0, w, h }, ts), [w, h, ts]);
  const wave = useMemo(() => mk(wavePathD(L.wave, a.wave)), [L, a]);
  const low = useMemo(() => mk(lowSpecPathD(L.low, a.db)), [L, a]);
  const full = useMemo(() => mk(logSpecPathD(L.full, a.db)), [L, a]);
  const dash = useMemo(() => [3 * ts, 3 * ts], [ts]);
  const fs = 9.5 * ts;
  const lit = MARKERS[st.region];
  const dim = MARKERS[st.region === 60 ? 50 : 60];
  const peaks = labeledPeaks(st.sound, st.region, st.ab);
  const lowPeaks = peaks.filter((p) => p.hz <= LOW_MAX_HZ);
  const fullPeaks = peaks.filter((p) => p.hz > LOW_MAX_HZ && p.hz <= LOG_MAX_HZ);
  // Where each peak's words go: right of its triangle, or left of it when they would run into the label
  // before them or off the panel (geometry placePeakLabels).
  const labels = peakLabelRows(L, peaks, ts);
  const kindOf = (hz: number): PeakKind => peaks.find((p) => p.hz === hz)?.kind ?? 'tone';
  const broadband = st.ab === 'b' && a.recipe.broadband;
  const waveInk = st.ab === 'a' ? WAVE_INK.a : WAVE_INK.b;
  return (
    <View style={{ width: w, height: h }}>
      <Canvas style={{ width: w, height: h }} pointerEvents="none">
        {[L.wave, L.low, L.full].map((p, k) => (
          <Panel key={k} p={p} ts={ts} />
        ))}
        {/* waveform: time ticks every 20 ms, the zero line, the trace */}
        {L.waveTicks.map((t) => (
          <Line key={t.ms} p1={vec(t.x, L.wave.y)} p2={vec(t.x, L.wave.y + L.wave.h)} color="rgba(120,210,150,0.13)" strokeWidth={1} />
        ))}
        <Line p1={vec(L.wave.x, L.wave.y + L.wave.h / 2)} p2={vec(L.wave.x + L.wave.w, L.wave.y + L.wave.h / 2)} color="rgba(235,235,240,0.4)" strokeWidth={1}>
          <DashPathEffect intervals={dash} />
        </Line>
        <Path path={wave} style="stroke" strokeWidth={4 * ts} strokeJoin="round" color={waveInk} opacity={0.22}>
          <BlurMask blur={2.4 * ts} style="normal" />
        </Path>
        <Path path={wave} style="stroke" strokeWidth={1.1 * ts} strokeJoin="round" color={waveInk} />

        {/* low end: the four marked frequencies, the region's pair lit */}
        {dim.map((f) => (
          <Line key={`d${f}`} p1={vec(lowX(L.low, f), L.low.y)} p2={vec(lowX(L.low, f), L.low.y + L.low.h)} color="rgba(166,168,176,0.35)" strokeWidth={1}>
            <DashPathEffect intervals={dash} />
          </Line>
        ))}
        {lit.map((f) => (
          <Line key={`l${f}`} p1={vec(lowX(L.low, f), L.low.y)} p2={vec(lowX(L.low, f), L.low.y + L.low.h)} color="rgba(255,198,77,0.55)" strokeWidth={1.3} />
        ))}
        <Path path={low} style="stroke" strokeWidth={4 * ts} strokeJoin="round" color={TRACE} opacity={0.22}>
          <BlurMask blur={2.4 * ts} style="normal" />
        </Path>
        <Path path={low} style="stroke" strokeWidth={1.3 * ts} strokeJoin="round" color={TRACE} />
        {lowPeaks.map((p) => (
          <PeakMark key={p.hz} x={lowX(L.low, p.hz)} y={dbY(L.low, a.db[Math.round(p.hz)])} kind={p.kind} ts={ts} />
        ))}

        {/* full range: decade ticks, the trace */}
        {LOG_TICKS.map((f) => (
          <Line key={f} p1={vec(logX(L.full, f), L.full.y)} p2={vec(logX(L.full, f), L.full.y + L.full.h)} color="rgba(120,210,150,0.13)" strokeWidth={1} />
        ))}
        <Path path={full} style="stroke" strokeWidth={4 * ts} strokeJoin="round" color={TRACE} opacity={0.22}>
          <BlurMask blur={2.4 * ts} style="normal" />
        </Path>
        <Path path={full} style="stroke" strokeWidth={1.1 * ts} strokeJoin="round" color={TRACE} />
        {fullPeaks.map((p) => (
          <PeakMark key={p.hz} x={logX(L.full, p.hz)} y={dbY(L.full, peakDb(a, p.hz))} kind={p.kind} ts={ts} />
        ))}
      </Canvas>

      {/* the walk's two spots: the waveform and the spectrum (both panels) */}
      <WalkAnchor id="ge.10.waveform" style={{ position: 'absolute', left: 0, top: L.titles.wave - L.titleH / 2, width: w, height: L.axis.wave + 6 * ts - (L.titles.wave - L.titleH / 2) }}>
        {null}
      </WalkAnchor>
      <WalkAnchor id="ge.10.spectrum" style={{ position: 'absolute', left: 0, top: L.titles.low - L.titleH / 2, width: w, height: L.axis.full + 6 * ts - (L.titles.low - L.titleH / 2) }}>
        {null}
      </WalkAnchor>

      {/* titles. SOUND on Clean program adds no noise: B is never titled "PROGRAM + CLEAN" (audit pass 2, G2-013) */}
      <Lbl x={L.wave.x} y={L.titles.wave} fs={fs} color={waveInk} align="left" width={L.wave.w - 40 * ts} value>
        {st.ab === 'a' ? 'WAVEFORM · A: CLEAN PROGRAM' : st.sound === 'clean' ? WAVE_TITLE_NO_NOISE : `WAVEFORM · B: PROGRAM + ${SOUND_SHORT[st.sound]}`}
      </Lbl>
      <Lbl x={L.wave.x + L.wave.w} y={L.titles.wave} fs={fs} color={INK.dim} align="right" width={40 * ts} face="mono">
        100 ms
      </Lbl>
      <Lbl x={L.low.x} y={L.titles.low} fs={fs} color={TRACE} align="left" width={L.low.w - 70 * ts} value>
        SPECTRUM · 0–300 Hz (LINEAR)
      </Lbl>
      <Lbl x={L.low.x + L.low.w} y={L.titles.low} fs={fs} color={INK.amber} align="right" width={70 * ts}>
        {`REGION ${st.region} Hz`}
      </Lbl>
      <Lbl x={L.full.x} y={L.titles.full} fs={fs} color={TRACE} align="left" width={L.full.w} value>
        SPECTRUM · 20 Hz–20 kHz (LOG)
      </Lbl>

      {/* the y scales, in the gutter */}
      <Lbl x={L.gutter / 2} y={L.wave.y + L.wave.h * 0.12} fs={9 * ts} color={INK.print} width={L.gutter}>
        +
      </Lbl>
      <Lbl x={L.gutter / 2} y={L.wave.y + L.wave.h / 2} fs={9 * ts} color={INK.dim} width={L.gutter}>
        0
      </Lbl>
      <Lbl x={L.gutter / 2} y={L.wave.y + L.wave.h * 0.88} fs={9 * ts} color={INK.print} width={L.gutter}>
        −
      </Lbl>
      {[L.low, L.full].flatMap((p, k) => [
        <Lbl key={`t${k}`} x={L.gutter / 2} y={p.y + 5 * ts} fs={9 * ts} color={INK.dim} face="mono" width={L.gutter}>
          0 dB
        </Lbl>,
        <Lbl key={`b${k}`} x={L.gutter / 2} y={p.y + p.h - 5 * ts} fs={9 * ts} color={INK.dim} face="mono" width={L.gutter}>
          {String(DB_BOTTOM).replace('-', '−')}
        </Lbl>,
      ])}

      {/* the time axis */}
      {L.waveTicks.map((t, k) => (
        <Lbl key={t.ms} x={t.x} y={L.axis.wave} fs={9 * ts} color={INK.dim} face="mono" width={34 * ts} align={k === L.waveTicks.length - 1 ? 'right' : k === 0 ? 'left' : 'center'}>
          {k === L.waveTicks.length - 1 ? `${t.ms} ms` : String(t.ms)}
        </Lbl>
      ))}

      {/* the low end's marked frequencies: 50 and 100 on one row, 60 and 120 on the next */}
      {[50, 100, 60, 120].map((f) => {
        const isLit = (lit as readonly number[]).includes(f);
        const row = f === 50 || f === 100 ? 0 : 1;
        return (
          <Lbl key={f} x={lowX(L.low, f)} y={L.axis.low[row]} fs={9 * ts} color={isLit ? INK.amber : INK.faint} face="mono" width={30 * ts}>
            {String(f)}
          </Lbl>
        );
      })}
      <Lbl x={L.low.x + L.low.w} y={L.axis.low[0]} fs={9 * ts} color={INK.dim} face="mono" align="right" width={44 * ts}>
        300 Hz
      </Lbl>
      <Lbl x={L.low.x} y={L.axis.low[0]} fs={9 * ts} color={INK.dim} face="mono" align="left" width={16 * ts}>
        0
      </Lbl>
      {LOG_TICKS.map((f) => (
        <Lbl key={f} x={logX(L.full, f)} y={L.axis.full} fs={9 * ts} color={INK.dim} face="mono" width={30 * ts}>
          {f >= 1000 ? `${f / 1000}k` : String(f)}
        </Lbl>
      ))}

      {/* the peaks, labeled in text */}
      {labels.low.map((p) => (
        <PeakLabel key={p.hz} at={p} y={dbY(L.low, a.db[Math.round(p.hz)])} top={L.low.y} kind={kindOf(p.hz)} ts={ts} />
      ))}
      {labels.full.map((p) => (
        <PeakLabel key={p.hz} at={p} y={dbY(L.full, peakDb(a, p.hz))} top={L.full.y} kind={kindOf(p.hz)} ts={ts} />
      ))}
      {broadband ? (
        <>
          <Lbl x={L.low.x + L.low.w - 4 * ts} y={L.low.y + 8 * ts} fs={9 * ts} color={INK.print} align="right" width={L.low.w * 0.7} value>
            BROADBAND · NO SINGLE PEAK
          </Lbl>
          <Lbl x={L.full.x + L.full.w - 4 * ts} y={L.full.y + 8 * ts} fs={9 * ts} color={INK.print} align="right" width={L.full.w * 0.7} value>
            BROADBAND · NO SINGLE PEAK
          </Lbl>
        </>
      ) : null}
    </View>
  );
}

/** The strongest bin within ±30 Hz of a peak (the whine drifts a little). */
function peakDb(a: HumAnalysis, hz: number): number {
  let best = -Infinity;
  for (let k = Math.max(0, Math.round(hz) - 30); k <= Math.min(a.db.length - 1, Math.round(hz) + 30); k++) best = Math.max(best, a.db[k]);
  return best;
}

function Panel({ p, ts }: { p: Rect; ts: number }) {
  // The analyzer's screen: bezel, glass, level lines at quarters (the time
  // and frequency lines are drawn by the scene on their true positions).
  return <ScopeGlass x={p.x} y={p.y} w={p.w} h={p.h} r={4 * ts} divX={1} divY={4} bezel={2 * ts} minor={false} />;
}

/** A small triangle above a peak: its color names its kind (also in words). */
function PeakMark({ x, y, kind, ts }: { x: number; y: number; kind: PeakKind; ts: number }) {
  const s = 3.2 * ts;
  const top = y - 3 * ts;
  return <Path path={mk(`M${x - s} ${top - s * 1.4} L${x + s} ${top - s * 1.4} L${x} ${top} Z`)} color={PEAK_INK[kind]} />;
}

function PeakLabel({ at, y, top, kind, ts }: { at: PeakLabelPlace; y: number; top: number; kind: PeakKind; ts: number }) {
  const fs = 9 * ts;
  // above the triangle, kept inside the panel
  const ly = Math.max(top + fs * 0.75, y - 11 * ts);
  const off = PEAK_LABEL_OFF * ts;
  return (
    <Lbl x={at.align === 'left' ? at.x + off : at.x - off} y={ly} fs={fs} color={PEAK_INK[kind]} face="mono" align={at.align} width={56 * ts}>
      {at.text}
    </Lbl>
  );
}

/* ── the KEY's swatches ──────────────────────────────────────────────────── */

function keyCell(sym: KeySymbol, st: HumStageState): KeyCellSpec {
  const here = keyHere(sym, st.sound, st.region, st.ab);
  switch (sym) {
    case 'waveform': {
      let d = '';
      for (let i = 0; i <= 40; i++) d += `${i ? 'L' : 'M'}${(1.5 + (i / 40) * 21).toFixed(2)} ${(6 - Math.sin((i / 40) * 2 * Math.PI * 2) * 4).toFixed(2)} `;
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={0} y={0} width={24} height={12} r={1.5} color="#060a08" />
            <Path path={mk(d)} style="stroke" strokeWidth={1.1} color={st.ab === 'a' ? WAVE_INK.a : WAVE_INK.b} />
          </Group>
        ),
      };
    }
    case 'spectrum':
      return {
        here,
        swatch: (
          <Group>
            <RoundedRect x={0} y={0} width={24} height={12} r={1.5} color="#060a08" />
            <Path path={mk('M1 10.5 L5 10 L7 3 L9 10 L13 9.6 L15 6 L17 9.8 L23 10.2')} style="stroke" strokeWidth={1} color={TRACE} />
          </Group>
        ),
      };
    case 'region':
      return {
        here,
        swatch: (
          <Group>
            <Line p1={vec(6, 0.5)} p2={vec(6, 11.5)} color="rgba(255,198,77,0.85)" strokeWidth={1.3} />
            <Line p1={vec(16, 0.5)} p2={vec(16, 11.5)} color="rgba(255,198,77,0.85)" strokeWidth={1.3} />
            <Line p1={vec(4, 0.5)} p2={vec(4, 11.5)} color="rgba(166,168,176,0.5)" strokeWidth={0.9}>
              <DashPathEffect intervals={[1.5, 1.5]} />
            </Line>
            <Line p1={vec(13, 0.5)} p2={vec(13, 11.5)} color="rgba(166,168,176,0.5)" strokeWidth={0.9}>
              <DashPathEffect intervals={[1.5, 1.5]} />
            </Line>
          </Group>
        ),
      };
    case 'power':
    case 'ripple':
      return {
        here,
        swatch: (
          <Group>
            <Path path={mk('M2 11 L10 11 L12 4 L14 11 L22 11')} style="stroke" strokeWidth={1} color={TRACE} />
            <Path path={mk('M9.5 0.5 L14.5 0.5 L12 3 Z')} color={PEAK_INK[sym]} />
          </Group>
        ),
      };
    case 'harmonic':
      return {
        here,
        swatch: (
          <Group>
            <Path path={mk('M1 11 L3 11 L4 3 L5 11 L8 11 L9 5 L10 11 L13 11 L14 6.5 L15 11 L18 11 L19 8 L20 11 L23 11')} style="stroke" strokeWidth={0.9} color={TRACE} />
            <Path path={mk('M7.5 0.5 L10.5 0.5 L9 2.6 Z M12.5 1.5 L15.5 1.5 L14 3.6 Z')} color={PEAK_INK.harmonic} />
          </Group>
        ),
      };
    case 'broadband':
      return {
        here,
        swatch: <Path path={mk('M1 6 L2 4.5 L3 6.5 L4 5 L5 6.2 L6 4.2 L7 6.4 L8 5.1 L9 5.9 L10 4.4 L11 6.3 L12 5 L13 6.1 L14 4.6 L15 6.5 L16 5.2 L17 5.8 L18 4.3 L19 6.2 L20 5 L21 6 L22 4.8 L23 5.6')} style="stroke" strokeWidth={0.9} color={TRACE} />,
      };
    case 'tone':
      return {
        here,
        swatch: (
          <Group>
            <Path path={mk('M2 11 L15 11 L17 4 L19 11 L22 11')} style="stroke" strokeWidth={1} color={TRACE} />
            <Path path={mk('M14.5 0.5 L19.5 0.5 L17 3 Z')} color={PEAK_INK.tone} />
          </Group>
        ),
      };
    case 'ab':
    default:
      return { here, swatch: <Group />, letter: 'A/B', letterColor: INK.amber };
  }
}
