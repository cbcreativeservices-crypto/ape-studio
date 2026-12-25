/**
 * De-Esser & Sibilance Control Lab (owner brief 2026-09-02) — V1 of the
 * Smart Processors family. Eight teaching screens + connections on the
 * PagedLab shell. Visual only; every display is computed by deEsserModel
 * from a modelled phrase, labelled conceptual.
 *
 * Review pass 2026-09-02: one rack shared across pages and reset whenever
 * the lab is opened; each page states what to notice; every check sits on
 * the page that taught the idea, after its worked example, with the options
 * shuffled once per mount; gain reduction drawn orange (red = clipping only).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import {
  CONNECTIONS, DEFAULTS, FREQ_HINTS, FREQ_MAX, FREQ_MIN, OVER_STAGES, OVER_THRESHOLD_SPAN_DB, PATH_MAIN, PATH_SIDECHAIN, PATH_SPLIT, PHRASE,
  bandpassGain, detectorCurve, eqCut, meanSibilantDropDb, meanSibilantGr, overSettings, overStage, overStageName, processFrame, processPhrase, sFrameSpectrum, splitBandGain, toDb, vowelBrightnessLossDb,
  type Frame, type FreqHint, type Mode, type Settings,
} from '../../../features/deesser/deEsserModel';
import { navigationRef } from '../../../navigation/navigationRef';
import { PagedLab, type PageCtx, type PageDef } from '../kit/PagedLab';
import { ExpandableFigure } from '../kit/ExpandableFigure';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import { ControlSlider } from '../amp/kit';
import {
  BandSpectrum, Caption, DETECTOR_H, DetectorTrace, EQVS_H, EqVsStrips, FRAME_H, FrameStrip, PathDiagram, SPECTRUM_H, Title, VIZ_W,
} from './deEsserViz';
import { pathHeight, pathOrder } from './pathLayout';
// Screen Guide (owner 2026-10-31): one guide per page, kept in the lab's own
// content file (pageGuide), plus the what's-left screen's own (endGuide).
import { DEESSER_END_GUIDE, deEsserPageGuide } from './smartProcessorsScreenGuides';

/** Every drawing is a 340-unit viewBox drawn at the page width (h = w / aspect)
 *  inside ExpandableFigure, whose FULL SCREEN button sits under it and whose
 *  `controls` are THE SAME elements the page shows — docked under the enlarged
 *  drawing so the learner can adjust and watch (owner 2026-09-25). */
const ASPECT = { frame: VIZ_W / FRAME_H, eqvs: VIZ_W / EQVS_H, detector: VIZ_W / DETECTOR_H, spectrum: VIZ_W / SPECTRUM_H };
const CONCEPTUAL = 'Relative levels from a modeled phrase — conceptual, not a calibrated meter.';
const BAND_CAPTION = "Gold dashed line: the detector's band-pass — the part of this sound it can hear.";

/** The page's controls as they dock in full screen (the page draws them in
 *  its own column; here they get the screen's side margin). */
function Dock({ children }: { children: ReactNode }) {
  return <View style={styles.dock}>{children}</View>;
}

/** One rack: settings persist across pages while the lab is open. The
 *  module-level object is the source of truth; a page mirrors it into local
 *  state on mount (the shell mounts one page at a time) and every write goes
 *  through it, so a page never merges a patch into a stale copy. */
/** The Range control's travel, dB (slider audit hold #13, owner 2026-10-14):
 *  on the lab's phrase at its default threshold the gain computer never asks
 *  for more than about 7.5 dB, so a 0–24 dB lane did nothing over its top two
 *  thirds. 0–8 dB keeps every step live and still spans the 4–6 dB the copy
 *  calls natural. The over-de-essing page keeps its own wide-open range. */
const RANGE_MAX_DB = 8;
/** The model's defaults with Range inside the lab's 0–8 dB travel (the model's
 *  12 dB and 8 dB give identical results at the default threshold). */
const LAB_DEFAULTS: Settings = { ...DEFAULTS, rangeDb: Math.min(DEFAULTS.rangeDb, RANGE_MAX_DB) };
let rack: Settings = { ...LAB_DEFAULTS };
function useRack(): [Settings, (patch: Partial<Settings>) => void] {
  const [s, setS] = useState<Settings>(() => rack);
  const set = (patch: Partial<Settings>) => { rack = { ...rack, ...patch }; setS(rack); };
  return [s, set];
}

/** DES-01 (owner 2026-11-15: "build waves 1 thru 3", D62 adoption plan): The
 *  Detection Path (page 3) shows the plain wiring, the main path and the side
 *  chain's "ear", until the learner has reached Broadband vs Split-Band (page
 *  7), where split-band is taught. From then on page 3 follows the mode chosen
 *  there, so the BAND SPLIT and the SUM join the diagram after page 7. Reset,
 *  like the rack, every time the lab is opened. */
let modeTaught = false;

/** WORK DONE (phase 3, owner's decision 1, 2026-11-14): using a control no
 *  longer counts a page. A page with a check counts when its check is answered
 *  right (manualDone + onCorrect → ctx.markDone); a page with no check is a
 *  reading page that NEXT counts. Pages already counted keep their ✓. Kept as
 *  a named no-op so every control's call site reads the same. */
const touch = (_ctx: PageCtx) => {};

/** Indexes of the sibilant frames. */
const SIB = PHRASE.map((f, i) => (f.sibilant ? i : -1)).filter((i) => i >= 0);
const nextSib = (from: number) => SIB.find((i) => i > from) ?? SIB[0];
const kHz = (hz: number) => `${(hz / 1000).toFixed(1)} kHz`;

/** UnderstandingCheck with its options shuffled once per mount, so neither
 *  position nor authoring order can cue the answer. */
function Check({ question, options, correct, explain, onCorrect }: { question: string; options: string[]; correct: number; explain: string; onCorrect?: () => void }) {
  const s = useMemo(() => {
    const idx = options.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return { options: idx.map((i) => options[i]), correct: idx.indexOf(correct) };
    // Options are literals at every call site: shuffle once per mount, never per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <UnderstandingCheck question={question} options={s.options} correct={s.correct} explain={explain} onCorrect={onCorrect} />;
}

/** Keeps a one-glyph button at a 44-pt minimum width. */
function Wide({ children }: { children: ReactNode }) {
  return <View style={{ minWidth: 48 }}>{children}</View>;
}

/* ── 1 what is sibilance ───────────────────────────────────────────────── */

function PageWhat({ ctx }: { ctx: PageCtx }) {
  const [sel, setSel] = useState<number>(11);
  const f = PHRASE[sel];
  const sp = sFrameSpectrum(f, 48);
  const pick = (i: number) => { setSel((i + PHRASE.length) % PHRASE.length); touch(ctx); };
  const gap = f.label === '·';
  // One set of frame controls: on the page, and docked under either figure in
  // full screen — where the live readout leads the dock (parity pass 2026-09-26).
  const read = <Text style={styles.read}>frame {sel + 1} · “{f.label}”</Text>;
  const navBtns = (
    <>
      <Wide><Btn label="‹" onPress={() => pick(sel - 1)} a11y="Previous frame" /></Wide>
      <Wide><Btn label="›" onPress={() => pick(sel + 1)} a11y="Next frame" /></Wide>
      <Btn label="JUMP TO AN S" onPress={() => pick(nextSib(sel))} a11y="Jump to the next sibilant frame" />
    </>
  );
  const nav = <Row>{navBtns}{read}</Row>;
  const navDock = <Dock>{read}<Row>{navBtns}</Row></Dock>;
  return (
    <View style={{ gap: 12 }}>
      {/* NEW COPY: S vs SH placement made explicit so the 2–10 kHz band is explained, not asserted. */}
      <Lead>Sibilance is the hiss of S, Z, SH and CH — air turbulence at the teeth. An S sits mostly between 4 and 10 kHz; SH and CH sit lower, nearer 2–5 kHz. The ear is very sensitive across that whole 2–10 kHz region, and bright microphones boost the sound most there.</Lead>
      <Prompt>Tap a frame in the strip. Notice where its energy sits — vowels low, sibilants high.</Prompt>
      <Title>A SPOKEN PHRASE · FRAME BY FRAME</Title>
      <ExpandableFigure
        aspect={ASPECT.frame}
        title="PHRASE"
        badge={CONCEPTUAL}
        controls={navDock}
        render={(w, h) => <FrameStrip width={w} height={h} frames={PHRASE} selected={sel} onSelect={pick} a11y={`The phrase ${PHRASE.map((p) => p.label).join(' ')} as frames; the sibilant frames carry the hiss. Frame ${sel + 1}, ${f.label}, is selected.`} />}
      />
      {nav}
      <Title>{`FRAME “${f.label.toUpperCase()}” · SPECTRUM`}</Title>
      <ExpandableFigure
        aspect={ASPECT.spectrum}
        title="SPECTRUM"
        badge={CONCEPTUAL}
        controls={navDock}
        render={(w, h) => <BandSpectrum width={w} height={h} hz={sp.hz} mag={sp.mag} band={[2000, 10000]} a11y={f.sibilant ? `Spectrum of ${f.label}: energy concentrated around ${f.hissHz} hertz.` : gap ? 'Spectrum of a gap between words: almost nothing.' : f.voiced ? `Spectrum of ${f.label}: energy mostly below 1 kilohertz.` : `Spectrum of ${f.label}: a small burst of hiss around ${f.hissHz} hertz, with a little less energy below it.`} />}
      />
      <Card>
        <Body>{f.sibilant
          ? `A sibilant frame: most of its energy is hiss near ${kHz(f.hissHz)}, with less voice body under it.`
          : gap
            ? 'A gap between words: almost nothing in either band — the de-esser has nothing to decide here.'
            : f.voiced
              ? 'A voiced frame: energy in the low and mid range — the body of the voice — with only a trace of hiss.'
              : `A short puff of air, made without the voice: a little hiss near ${kHz(f.hissHz)} and not much body. It is not a sibilant.`} The de-esser's whole job is to tell the sibilant frames from all the others and act only on the sibilant ones.</Body>
        {/* NEW COPY: compression clause corrected — it lifts the S's relative to the vowels; it does not "raise quiet sounds". */}
        <Body>Why sibilance becomes a problem: close mic placement, bright condenser mics, a presence boost in the EQ, and heavy compression (which brings the S’s up relative to the vowels) all push the S’s out of proportion.</Body>
      </Card>
    </View>
  );
}

/* ── 2 EQ vs de-esser ─────────────────────────────────────────────────── */

function PageEqVs({ ctx }: { ctx: PageCtx }) {
  const [which, setWhich] = useState<'eq' | 'de'>('eq');
  const cut = 8;
  const eq = eqCut(PHRASE, cut);
  const de = processPhrase(PHRASE, { ...DEFAULTS, thresholdDb: -12, rangeDb: cut });
  const out = which === 'eq' ? eq : de;
  const loss = vowelBrightnessLossDb(PHRASE, out);
  // How far the S's hiss DROPS, the quantity the strips draw (owner 2026-11-25,
  // round 2 checker): in split-band an off-centre S drops less than the gain
  // reduction at the band centre.
  const sGr = which === 'eq' ? cut : meanSibilantDropDb(de);
  // The live readout — shown in the card on the page and at the top of the dock in full screen.
  const lossRead = <Text style={styles.read}>brightness taken from everything that is not an S: {loss.toFixed(1)} dB · S’s reduced by about {sGr.toFixed(1)} dB</Text>;
  const toggle = (
    <Row>
      <Btn label={`STATIC EQ CUT · −${cut} dB`} tone={which === 'eq' ? 'primary' : 'plain'} selected={which === 'eq'} onPress={() => { setWhich('eq'); touch(ctx); }} />
      <Btn label="DE-ESSER" tone={which === 'de' ? 'primary' : 'plain'} selected={which === 'de'} onPress={() => { setWhich('de'); touch(ctx); }} />
    </Row>
  );
  return (
    <View style={{ gap: 12 }}>
      <Lead>An EQ cut is always on. A de-esser is on only while there is an S. That one difference is the whole reason it exists.</Lead>
      <Prompt>Switch between the two and watch the non-S frames in the dB strip: does their hiss band drop as well?</Prompt>
      {toggle}
      <Title>{which === 'eq' ? 'OUTPUT · STATIC EQ (input as ghost)' : 'OUTPUT · DE-ESSER (input as ghost)'}</Title>
      <ExpandableFigure
        aspect={ASPECT.eqvs}
        title={which === 'eq' ? 'STATIC EQ' : 'DE-ESSER'}
        badge={CONCEPTUAL}
        controls={<Dock>{lossRead}{toggle}</Dock>}
        render={(w, h) => <EqVsStrips width={w} height={h} frames={PHRASE} output={out} a11y={which === 'eq' ? `With a static EQ cut every frame loses the same amount of hiss — vowels included. On a decibel scale every frame's hiss band drops by ${cut} dB, vowels and gaps included.` : `With the de-esser only the sibilant frames are reduced; the vowels are untouched. On a decibel scale only the sibilant frames drop, by up to ${cut} dB; every other frame is unchanged.`} />}
      />
      <Caption>Top: body and hiss per frame. Bottom: the hiss band alone on a dB scale, where an 8 dB loss is the same height on a vowel as on an S.</Caption>
      <Card tone={which === 'eq' ? 'warn' : 'ok'}>
        <Eyebrow>{which === 'eq' ? 'WHAT THE EQ DID' : 'WHAT THE DE-ESSER DID'}</Eyebrow>
        {/* NEW COPY: "vowels" → "everything that is not an S" (the measure includes TH and P). */}
        {lossRead}
        <Body>{which === 'eq'
          ? 'The S’s are tamed — and so is every vowel, every breath and the air of the whole recording. A cut deep enough to fix the S’s leaves the whole voice dull.'
          : 'The S’s are tamed and the vowels keep every bit of their brightness, because the gain only moves while the detector hears hiss.'}</Body>
      </Card>
      {/* NEW COPY: check rewritten with length-balanced options. */}
      <Check
        question="Why is a static EQ cut a poor de-esser?"
        options={['It cannot cut deeply enough to tame a loud S', 'It is on all the time, so the vowels lose brightness too', 'EQ bands cannot be placed as high as 6 kHz', 'It adds noise to the recording every time it cuts']}
        correct={1}
        explain="The cut never switches off, so every vowel, breath and bit of air loses the same 8 dB. A de-esser acts only while the detector hears hiss."
        onCorrect={() => ctx.markDone()}
      />
    </View>
  );
}

/* ── 3 detection path ──────────────────────────────────────────────────── */

function PagePath({ ctx }: { ctx: PageCtx }) {
  const [rackS] = useRack();
  // DES-01: the plain wiring until page 7 has taught split-band; then the rack's mode.
  const mode: Mode = modeTaught ? rackS.mode : 'broadband';
  // Split-band adds the band split and the sum to the walk (DE-R2-01).
  const ORDER = pathOrder(mode);
  const split = mode === 'split';
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (!auto || ctx.reduceMotion) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % ORDER.length), 1600);
    return () => clearInterval(id);
  }, [auto, ctx.reduceMotion, ORDER.length]);
  const active = ORDER[idx % ORDER.length];
  const block = [...PATH_MAIN, ...PATH_SPLIT, ...PATH_SIDECHAIN].find((b) => b.id === active)!;
  // The block reader + its buttons: on the page, and docked under the diagram
  // in full screen so a tapped block can still be read there.
  const reader = (
    <View style={{ gap: 10 }}>
      <Card tone="math">
        <Eyebrow>{(idx % ORDER.length) + 1} · {block.name.toUpperCase()}</Eyebrow>
        <Body>{block.what}</Body>
      </Card>
      <Row>
        <Btn label="NEXT BLOCK ›" tone="primary" onPress={() => { setIdx((i) => (i + 1) % ORDER.length); setAuto(false); touch(ctx); }} />
        {!ctx.reduceMotion ? <Btn label={auto ? 'STOP' : 'WALK THE SIGNAL'} onPress={() => { setAuto((a) => !a); touch(ctx); }} a11y={auto ? 'Stop walking the signal' : 'Walk the signal through every block automatically'} /> : null}
      </Row>
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      {/* NEW COPY (DE-R2-01, 2026-10-21): the split-band wording; the broadband wording is unchanged. */}
      <Lead>{split
        ? 'A de-esser is a compressor with a filtered ear. In split-band mode the voice is split in two: only the hiss band goes through a gain element, the rest of the voice goes straight past it, and the two are added back together. A filtered copy of the voice decides how much that gain element turns down.'
        : 'A de-esser is a compressor with a filtered ear. The voice goes straight through a gain element; a filtered copy decides how much that gain element turns down.'}</Lead>
      <Prompt>{split
        ? 'Tap each block, or walk the signal. Notice that the side chain’s band-pass only listens — and that the gain element only ever sees the hiss band.'
        : 'Tap each block, or walk the signal. Notice that the voice itself never passes through the filter.'}</Prompt>
      <ExpandableFigure
        aspect={VIZ_W / pathHeight(mode)}
        title="SIGNAL PATH"
        controls={<Dock>{reader}</Dock>}
        render={(w, h) => <PathDiagram width={w} height={h} active={active} mode={mode} freqHz={rackS.freqHz} onSelect={(id) => { setIdx(Math.max(0, (ORDER as string[]).indexOf(id))); setAuto(false); touch(ctx); }} />}
      />
      {reader}
      <Body>{split
        ? 'The side chain’s band-pass filter is the smart part: it is NOT in the main path. It only shapes what the detector hears, so the decision is made on the hiss alone. The band split in the main path is a different job: it decides which part of the voice the gain element may turn down. With no reduction, the two bands add back up to the voice as it came in. This lab’s de-esser listens through a band-pass; many de-essers offer a high-pass instead, or a switch between the two.'
        : 'The band-pass filter is the smart part: it is NOT in the main path. It only shapes what the detector hears, so the decision is made on the hiss alone while the whole voice passes through untouched until the gain moves. This lab’s de-esser listens through a band-pass; many de-essers offer a high-pass instead, or a switch between the two.'}</Body>
      {/* NEW COPY: check rewritten with length-balanced options. */}
      <Check
        question="In this lab's de-esser, where does the band-pass filter sit?"
        options={['In the main path, cutting the highs from the whole voice', 'In the side chain, shaping only what the detector listens to', 'After the gain element, cleaning up whatever is left over', 'Nowhere — the detector hears the whole voice, unfiltered']}
        correct={1}
        explain="The filter is in the side chain: it shapes what the detector hears, not the voice itself. Without it, the detector would react to loud vowels as well as to hiss."
        onCorrect={() => ctx.markDone()}
      />
    </View>
  );
}

/* ── 4 threshold ───────────────────────────────────────────────────────── */

function PageThreshold({ ctx }: { ctx: PageCtx }) {
  const [s, set] = useRack();
  const out = processPhrase(PHRASE, s);
  const overSib = out.filter((p) => p.grDb > 0 && p.frame.sibilant).length;
  const overOther = out.filter((p) => p.grDb > 0 && !p.frame.sibilant).length;
  const over = overSib + overOther;
  const thr = <ControlSlider level label="Threshold" value={s.thresholdDb} min={-40} max={0} step={1} format={(v) => `${v.toFixed(0)} dB`} onChange={(v) => { set({ thresholdDb: v }); touch(ctx); }} />;
  const count = <Text style={styles.read}>{overSib} of {SIB.length} sibilants above threshold · other sounds crossing: {overOther}</Text>;
  return (
    <View style={{ gap: 12 }}>
      {/* DES-03 (owner 2026-11-15, D62): "(in this hard-knee model)" left the plain sentence. */}
      <Lead>The threshold is the level the hiss must reach before anything happens. Above it, the de-esser turns the sound down; below it, the de-esser does nothing at all.</Lead>
      <Prompt>Drag the threshold up until nothing crosses, then down until the gaps cross. Find the settings in between where only orange labels sit above the line.</Prompt>
      {thr}
      <ExpandableFigure
        aspect={ASPECT.detector}
        title="DETECTOR"
        badge={CONCEPTUAL}
        controls={<Dock>{count}{thr}</Dock>}
        render={(w, h) => <DetectorTrace width={w} height={h} processed={out} thresholdDb={s.thresholdDb} rangeDb={s.rangeDb} a11y={`Detector trace across the phrase with the threshold at ${s.thresholdDb} dB; ${overSib} of ${SIB.length} sibilants and ${overOther} of the other sounds are above it and being reduced.`} />}
      />
      <Card tone={overOther > 0 ? 'warn' : over === 0 ? 'plain' : 'ok'}>
        {count}
        {/* NEW COPY: the first non-sibilant sounds to cross are TH and P, not vowels; a partial-catch state added. */}
        <Body>{over === 0
          ? 'Too high: no S reaches the threshold, so the de-esser does nothing at all.'
          : overOther > 0
            ? 'Too low: sounds that were never the problem are crossing too, such as TH, P, vowels or even the gaps between words. The voice ducks (dips in level) where there is no hiss to remove. Raise the threshold until only the S’s are above the line.'
            : overSib < SIB.length
              ? `Catching the loudest S’s only: ${overSib} of ${SIB.length}. Fine if only the worst ones bother you — lower the threshold a little to catch the softer ones as well.`
              : 'About right: every sibilant crosses the line and nothing else does. The gain moves on S’s and nowhere else.'}</Body>
      </Card>
      {/* NEW COPY: misconception check — "more reduction is better". */}
      <Check
        question="You lower the threshold until reduction appears under the vowels as well as the S’s. What is the de-esser doing now?"
        options={['Working harder, which is what a bright voice needs', 'Ducking the voice on sounds that were never the problem', 'Nothing extra — vowels sit below 2 kHz and cannot trigger it', 'Adding hiss to the vowels to balance the S’s']}
        correct={1}
        explain="Reduction under a vowel means the detector heard enough energy in the band to cross the line. Now the voice dips where there was no hiss to remove — raise the threshold until only the S’s cross."
        onCorrect={() => ctx.markDone()}
      />
    </View>
  );
}

/* ── 5 frequency selection ────────────────────────────────────────────── */

function PageFrequency({ ctx }: { ctx: PageCtx }) {
  const [s, set] = useRack();
  const [pick, setPick] = useState<number>(SIB[3]);
  const [hint, setHint] = useState<FreqHint | null>(null);
  const f: Frame = PHRASE[pick];
  const sp = sFrameSpectrum(f, 48);
  const dc = detectorCurve(s, 48);
  // The fraction of THIS sibilant's hiss the band-pass lets through (not
  // scaled by how loud the hiss is — a centred band on a soft SH is still 100 %).
  const heard = bandpassGain(f.hissHz, s.freqHz, s.q);
  const pct = Math.round(heard * 100);
  const logMin = Math.log(FREQ_MIN), logMax = Math.log(FREQ_MAX);
  // The aiming controls: on the page, and docked under the spectrum in full screen.
  const aim = (
    <View style={{ gap: 12 }}>
      <ControlSlider label="Detector frequency" value={Math.log(s.freqHz)} min={logMin} max={logMax} step={0.01} format={(v) => kHz(Math.exp(v))} onChange={(v) => { set({ freqHz: Math.round(Math.exp(v) / 50) * 50 }); setHint(null); touch(ctx); }} />
      <ControlSlider label="Band width" value={s.q} min={0.7} max={4} step={0.1} format={(v) => `Q ${v.toFixed(1)} · ${v < 1.2 ? 'wide' : v < 2.5 ? 'medium' : 'narrow'}`} onChange={(v) => { set({ q: v }); touch(ctx); }} />
      <Row>
        {SIB.map((i) => <Btn key={i} label={`“${PHRASE[i].label}” · ${(PHRASE[i].hissHz / 1000).toFixed(1)}k`} tone={pick === i ? 'primary' : 'plain'} selected={pick === i} onPress={() => { setPick(i); touch(ctx); }} a11y={`Sibilant ${PHRASE[i].label}, hiss near ${PHRASE[i].hissHz} hertz`} />)}
      </Row>
    </View>
  );
  const hears = <Text style={styles.read}>the detector hears {pct}% of the hiss in this “{f.label}”</Text>;
  return (
    <View style={{ gap: 12 }}>
      <Lead>Every voice hisses at its own frequency. Aim the detector there: too low and it hears the voice, too high and it misses the S.</Lead>
      <Prompt>Pick a sibilant, then move the detector until the gold band sits on its hiss. Try the SH — it lives lower than the S’s.</Prompt>
      {aim}
      <Title>{`“${f.label.toUpperCase()}” SPECTRUM · DETECTOR AT ${kHz(s.freqHz)}`}</Title>
      <ExpandableFigure
        aspect={ASPECT.spectrum}
        title="SPECTRUM"
        badge={BAND_CAPTION}
        controls={<Dock>{hears}{aim}</Dock>}
        render={(w, h) => <BandSpectrum width={w} height={h} hz={sp.hz} mag={sp.mag} curve={dc.mag} band={[2000, 10000]} a11y={`Spectrum of ${f.label} with hiss near ${f.hissHz} hertz; the detector band is centered at ${s.freqHz} hertz and passes ${pct} percent of that hiss.`} />}
      />
      <Caption>{BAND_CAPTION}</Caption>
      <Card tone={heard > 0.7 ? 'ok' : heard > 0.4 ? 'plain' : 'warn'}>
        {hears}
        <Body>{heard > 0.7 ? 'On target: the band sits on the hiss, so a modest threshold catches it cleanly.' : heard > 0.4 ? 'Partly: it will catch loud S’s and miss quiet ones. Move the frequency toward the hiss or widen the band.' : 'Missing it: the S passes through untouched — the detector is listening somewhere else.'}</Body>
      </Card>
      <Eyebrow>STARTING POINTS</Eyebrow>
      <Row>
        {FREQ_HINTS.map((h) => <Btn key={h.id} label={`${h.name} · ${(h.hz / 1000).toFixed(1)}k`} tone={hint?.id === h.id ? 'primary' : 'plain'} onPress={() => { set({ freqHz: h.hz }); setHint(h); touch(ctx); }} a11y={`${h.name}: ${h.note}`} />)}
      </Row>
      {/* NEW COPY: hint notes disclosed one at a time instead of all five in a footnote. */}
      {hint ? (
        <Card tone="math">
          <Eyebrow>{hint.name.toUpperCase()} · {kHz(hint.hz)}</Eyebrow>
          <Body>{hint.note} This is only a starting point. Now move the detector until it sits on this voice's hiss.</Body>
        </Card>
      ) : (
        <Text style={styles.foot}>Starting points, not answers — every voice is different. The spectrum above tells you where this one hisses.</Text>
      )}
      {/* NEW COPY: check rewritten with length-balanced options; the broadband distractor replaced (not taught yet). */}
      <Check
        question="The gain-reduction meter moves on nearly every word, not just the S’s. What is the most likely fix?"
        options={['Increase the range so it can work harder on each word', 'Raise the threshold or re-aim the detector frequency', 'Turn the output gain down so the meter moves less', 'Add an EQ boost above the band so the S’s stand out more']}
        correct={1}
        explain="Reduction on non-sibilant words means the detector is hearing the voice, not the hiss: the threshold is too low or the band is in the wrong place. Range only limits how hard it acts once triggered."
        onCorrect={() => ctx.markDone()}
      />
    </View>
  );
}

/* ── 6 gain reduction display ─────────────────────────────────────────── */

function PageGr({ ctx }: { ctx: PageCtx }) {
  const [s, set] = useRack();
  const out = processPhrase(PHRASE, s);
  const max = Math.max(...out.map((p) => p.grDb));
  const mean = meanSibilantGr(out);
  const knobs = (
    <View style={{ gap: 12 }}>
      <ControlSlider label="Range (maximum reduction)" value={s.rangeDb} min={0} max={RANGE_MAX_DB} step={0.5} format={(v) => `${v.toFixed(1)} dB`} onChange={(v) => { set({ rangeDb: v }); touch(ctx); }} />
      <ControlSlider level label="Threshold" value={s.thresholdDb} min={-40} max={0} step={1} format={(v) => `${v.toFixed(0)} dB`} onChange={(v) => { set({ thresholdDb: v }); touch(ctx); }} />
    </View>
  );
  const peak = <Text style={styles.read}>peak gain reduction {max.toFixed(1)} dB · average gain reduction on S’s {mean.toFixed(1)} dB · stage: {overStageName(mean, s.rangeDb)}</Text>;
  return (
    <View style={{ gap: 12 }}>
      {/* NEW COPY: "the only honest meter" → "the one essential display". */}
      <Lead>The gain-reduction meter is the de-esser's one essential display: it shows how much the sound is turned down, and when. Use it to answer two questions: is the de-esser working only on the S’s, and is it turning them down by a sensible amount?</Lead>
      <Prompt>Watch two things: WHERE the bars appear (only under orange labels) and HOW TALL they get (never past the range).</Prompt>
      {knobs}
      <ExpandableFigure
        aspect={ASPECT.detector}
        title="GAIN REDUCTION"
        badge={CONCEPTUAL}
        controls={<Dock>{peak}{knobs}</Dock>}
        render={(w, h) => <DetectorTrace width={w} height={h} processed={out} thresholdDb={s.thresholdDb} rangeDb={s.rangeDb} a11y={`Gain reduction across the phrase: maximum ${max.toFixed(1)} dB, average on sibilants ${mean.toFixed(1)} dB, range ${s.rangeDb} dB.`} />}
      />
      <Card>
        {peak}
        {/* NEW COPY: range is a cap, not a dose — the old line said 10 dB of range was "lisp territory whatever the threshold says". */}
        <Body>Range is the safety rail: however far above threshold an S goes, the gain never drops more than this. Most voices stay natural with the range at 4–6 dB. Open it wide and only the threshold and the ratio (fixed at 4:1 in this lab) decide how hard it works — which is how a de-esser ends up making a voice lisp.</Body>
        <Body>These meters are conceptual — relative gain, not calibrated level.</Body>
      </Card>
    </View>
  );
}

/* ── 7 broadband vs split-band ────────────────────────────────────────── */

function PageMode({ ctx }: { ctx: PageCtx }) {
  const [s, set] = useRack();
  // DES-05 (owner 2026-11-15, D62): open on the first S (frame 3, “s”), not on
  // “th”, which has no reduction, so the first mode switch shows the difference.
  const [step, setStep] = useState(SIB[0]);
  const [auto, setAuto] = useState(false);
  // DES-01: split-band has now been taught; The Detection Path follows the mode from here on.
  useEffect(() => { modeTaught = true; }, []);
  useEffect(() => {
    if (!auto || ctx.reduceMotion) return;
    const id = setInterval(() => setStep((i) => (i + 1) % PHRASE.length), 700);
    return () => clearInterval(id);
  }, [auto, ctx.reduceMotion]);
  const f = PHRASE[step];
  const out = processPhrase(PHRASE, s);
  const p = out[step];
  const inSp = sFrameSpectrum(f, 48);
  const g = Math.pow(10, -p.grDb / 20);
  const outMag = new Float64Array(inSp.mag.length);
  // The exact split-band gain at each frequency (splitBandGain), the same the
  // frame strip's hiss takes; broadband: everything × g.
  for (let i = 0; i < outMag.length; i++) {
    outMag[i] = inSp.mag[i] * (s.mode === 'broadband' ? g : splitBandGain(inSp.hz[i], s, g));
  }
  const go = (i: number) => { setStep((i + PHRASE.length) % PHRASE.length); setAuto(false); touch(ctx); };
  const gr = p.grDb.toFixed(1);
  // Split-band's cut on THIS frame's hiss, at its own frequency (audit B11): the
  // band's −gr dB is at its centre; an off-centre hiss loses less.
  const splitHissDb = (toDb(f.hiss) - toDb(processFrame(f, { ...s, mode: 'split' }).outHiss)).toFixed(1);
  const specCaption = s.mode === 'split' ? 'Gray: before · color: after · gold dashed: the band being turned down.' : 'Gray: before · color: after — the whole spectrum moves together.';
  // Mode + frame controls: on the page, and docked under either figure in full screen.
  const modeRow = (
    <Row>
      <Btn label="BROADBAND" tone={s.mode === 'broadband' ? 'primary' : 'plain'} selected={s.mode === 'broadband'} onPress={() => { set({ mode: 'broadband' }); touch(ctx); }} />
      <Btn label="SPLIT-BAND" tone={s.mode === 'split' ? 'primary' : 'plain'} selected={s.mode === 'split'} onPress={() => { set({ mode: 'split' }); touch(ctx); }} />
    </Row>
  );
  const stepRead = <Text style={styles.read}>frame {step + 1} · “{f.label}” · {p.grDb > 0 ? `−${gr} dB gain reduction` : 'no reduction'}</Text>;
  const stepBtns = (
    <>
      <Wide><Btn label="‹" onPress={() => go(step - 1)} a11y="Previous frame" /></Wide>
      <Wide><Btn label="›" onPress={() => go(step + 1)} a11y="Next frame" /></Wide>
      {/* NEW COPY: "PLAY" → "AUTO-STEP" (nothing plays in this lab). */}
      {!ctx.reduceMotion ? <Btn label={auto ? 'STOP' : 'AUTO-STEP'} onPress={() => { setAuto((a) => !a); touch(ctx); }} a11y={auto ? 'Stop stepping through the frames' : 'Step through the frames automatically'} /> : null}
      <Btn label="JUMP TO AN S" onPress={() => go(nextSib(step))} a11y="Jump to the next sibilant frame" />
    </>
  );
  const stepRow = <Row>{stepBtns}{stepRead}</Row>;
  // In full screen the readout leads the dock (parity pass 2026-09-26).
  const modeDock = <Dock>{stepRead}{modeRow}<Row>{stepBtns}</Row></Dock>;
  return (
    <View style={{ gap: 12 }}>
      <Lead>When the hiss crosses the threshold, what gets turned down? In broadband it is everything; in split-band it is only the hiss band. Both modes make the same decision but act differently.</Lead>
      {/* Checker fix (D62 DES-05): the page now opens on an S. */}
      <Prompt>Switch the mode on this S and watch the cyan body bar. Whether it drops with the hiss is the whole difference.</Prompt>
      {modeRow}
      <Title>{`OUTPUT · ${s.mode === 'split' ? 'SPLIT-BAND' : 'BROADBAND'} (input as ghost)`}</Title>
      <ExpandableFigure
        aspect={ASPECT.frame}
        title={s.mode === 'broadband' ? 'BROADBAND' : 'SPLIT-BAND'}
        badge={CONCEPTUAL}
        controls={modeDock}
        render={(w, h) => <FrameStrip width={w} height={h} frames={PHRASE} output={out} selected={step} onSelect={go} a11y={s.mode === 'broadband' ? 'Broadband: on each sibilant frame both the body and the hiss drop.' : 'Split-band: on each sibilant frame only the hiss drops; the body is unchanged.'} />}
      />
      {stepRow}
      <Title>THIS FRAME · BEFORE (GHOST) AND AFTER</Title>
      <ExpandableFigure
        aspect={ASPECT.spectrum}
        title="THIS FRAME"
        badge={specCaption}
        controls={modeDock}
        render={(w, h) => <BandSpectrum width={w} height={h} hz={inSp.hz} mag={outMag} ghost={inSp.mag} curve={s.mode === 'split' ? detectorCurve(s, 48).mag : undefined} band={[2000, 10000]} a11y={p.grDb > 0 ? (s.mode === 'broadband' ? `Broadband: the whole spectrum of ${f.label} drops by ${gr} dB.` : `Split-band: only the band around ${s.freqHz} hertz of ${f.label} drops by ${gr} dB.`) : `No reduction on ${f.label}.`} />}
      />
      <Caption>{specCaption}</Caption>
      <Card>
        <Eyebrow>{s.mode === 'broadband' ? 'BROADBAND' : 'SPLIT-BAND'} · THIS FRAME</Eyebrow>
        {/* NEW COPY: side-by-side worked example for the current frame, so both modes are compared without toggling from memory. */}
        <Text style={styles.read}>{p.grDb > 0
          ? `broadband: body −${gr} dB, hiss −${gr} dB · split-band: body 0 dB, hiss −${splitHissDb} dB`
          : 'no reduction on this frame — both modes pass it untouched'}</Text>
        <Body>{s.mode === 'broadband'
          ? 'Simple and natural-sounding in small doses: the whole S gets quieter, as if the talker backed off the mic for a moment. Push it too far and the whole voice ducks on every S, and you hear the level pump up and down.'
          : 'Surgical: only the hiss band is attenuated, so the body of the S and the voice around it stay put. Push it and the S’s turn into TH’s while everything else stays bright.'}</Body>
      </Card>
      {/* NEW COPY: check rewritten with four parallel, same-shape options. */}
      <Check
        question="Split-band versus broadband — which statement is true?"
        options={['Broadband turns down only the hiss band; split-band takes the whole voice down', 'Split-band turns down only the hiss band; broadband takes the whole voice down', 'Both turn down only the hiss band; they differ in how fast they react', 'Both take the whole voice down; they differ in where the detector listens']}
        correct={1}
        explain="Both modes make the same decision. Broadband then ducks the whole voice for a moment, while split-band turns down only the band it was listening to."
        onCorrect={() => ctx.markDone()}
      />
    </View>
  );
}

/* ── 8 over-de-essing ─────────────────────────────────────────────────── */

function PageOver({ ctx }: { ctx: PageCtx }) {
  const [amount, setAmount] = useState(0);
  const [rackS, set] = useRack();
  const s = overSettings(amount, rackS.mode);
  const out = processPhrase(PHRASE, s);
  // The stage reads the gain-reduction meter (the progression's scale); the S's
  // own drop is what the strip draws (owner 2026-11-25, round 2 checker).
  const mean = meanSibilantGr(out);
  const drop = meanSibilantDropDb(out);
  const stage = overStage(mean);
  const hard = <ControlSlider label="How hard" value={amount} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}% · threshold ${-Math.round(v * OVER_THRESHOLD_SPAN_DB)} dB`} onChange={(v) => { setAmount(v); touch(ctx); }} />;
  const stageLine = <Eyebrow>{stage.name.toUpperCase()} · ABOUT {mean.toFixed(0)} dB GAIN REDUCTION · S’S DOWN ABOUT {drop.toFixed(0)} dB</Eyebrow>;
  return (
    <View style={{ gap: 12 }}>
      {/* NEW COPY: lead names what the stages are. */}
      <Lead>More is not better. Move the How hard slider up and watch the S’s go from tamed to missing. Each stage tells you what you would hear.</Lead>
      <Prompt>Find the last stage before the S’s start disappearing — then back off a little.</Prompt>
      {hard}
      <Title>{`OUTPUT · ${stage.name.toUpperCase()} (input as ghost)`}</Title>
      <ExpandableFigure
        aspect={ASPECT.frame}
        title="OUTPUT"
        badge={CONCEPTUAL}
        controls={<Dock>{stageLine}{hard}</Dock>}
        render={(w, h) => <FrameStrip width={w} height={h} frames={PHRASE} output={out} a11y={`At this setting the gain reduction on the sibilants is about ${mean.toFixed(0)} dB and their hiss drops about ${drop.toFixed(0)} dB: ${stage.name}. ${stage.symptoms}`} />}
      />
      <Card tone={stage.id === 'transparent' || stage.id === 'controlled' ? 'ok' : stage.id === 'off' ? 'plain' : 'warn'}>
        {stageLine}
        <Body>{stage.symptoms}</Body>
      </Card>
      <Eyebrow>THE PROGRESSION</Eyebrow>
      <Card>
        {OVER_STAGES.map((o) => (
          <Text key={o.id} style={[styles.stage, o.id === stage.id && { color: colors.textPrimary, fontFamily: fonts.barlowMedium }]} accessibilityLabel={`${o.name}${o.maxGrDb === Infinity ? '' : `, up to ${o.maxGrDb} dB`}${o.id === stage.id ? ', current' : ''}`}>
            {o.id === stage.id ? '▶ ' : '   '}{o.name}{o.maxGrDb === Infinity ? '' : ` · up to ${o.maxGrDb} dB`}
          </Text>
        ))}
      </Card>
      <Body>Rule of thumb: set it so you can only just hear it working on the worst S, then back off a little. If the gain-reduction meter is dancing on every word, the threshold is too low or the frequency is wrong — not the range.</Body>
      {/* NEW COPY: misconception check — a lisp is over-reduction, not a missed S. */}
      <Check
        question="After de-essing, the singer sounds as if they have a lisp. What happened?"
        options={['The range is too small, so the S’s were never caught', 'Too much reduction — the S’s are being removed, not tamed', 'The detector band is too wide and heard the vowels', 'The microphone was too far away for the detector']}
        correct={1}
        explain="A lisp is the sound of S’s with their hiss taken away. Back off: raise the threshold or lower the range until the S’s are softened, not deleted."
        onCorrect={() => ctx.markDone()}
      />
      <Row><Btn label="RESET RACK TO DEFAULTS" onPress={() => { set({ ...LAB_DEFAULTS }); setAmount(0); }} a11y="Reset every de-esser setting to its default" /></Row>
    </View>
  );
}

/* ── 9 connections + capstone check ───────────────────────────────────── */

function PageConnections({ ctx }: { ctx: PageCtx }) {
  return (
    <View style={{ gap: 12 }}>
      {/* NEW COPY */}
      <Lead>The ideas behind a de-esser come up in other labs too. Each link says what to look for there.</Lead>
      <Card>
        {CONNECTIONS.map((c) => (
          <View key={c.name} style={styles.linkRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.linkName}>{c.name}</Text>
              <Text style={styles.linkWhy}>{c.why}</Text>
            </View>
            <Btn label="OPEN ›" onPress={() => navigationRef.navigate(c.route as never)} a11y={`Open ${c.name}`} />
          </View>
        ))}
      </Card>
      {/* NEW COPY: capstone retrieval — the one-sentence definition the whole lab builds. */}
      <Check
        question="Which description of a de-esser is right?"
        options={['An EQ that cuts around 6 kHz whenever the voice gets loud', 'A compressor whose detector listens through a hiss filter', 'A gate that opens only while an S sound is present', 'A limiter set to the level of the loudest S in the take']}
        correct={1}
        explain="It is a compressor's detector, threshold and how-much step with one addition: the detector listens to a filtered copy of the voice, so mostly hiss triggers it."
        onCorrect={() => ctx.markDone()}
      />
    </View>
  );
}

const PAGES: PageDef[] = [
  // Work done (phase 3): a page with a check counts when it is answered right
  // (manualDone); the two pages with no check are reading pages (NEXT counts).
  { title: 'What Sibilance Is', short: 'Sibilance', Component: PageWhat, reading: true },
  { title: 'Why EQ Is Not Enough', short: 'EQ vs de-esser', Component: PageEqVs, manualDone: true },
  { title: 'The Detection Path', short: 'Path', Component: PagePath, manualDone: true },
  { title: 'Threshold', short: 'Threshold', Component: PageThreshold, manualDone: true },
  { title: 'Choosing the Frequency', short: 'Frequency', Component: PageFrequency, manualDone: true },
  { title: 'Reading Gain Reduction', short: 'GR', Component: PageGr, reading: true },
  { title: 'Broadband vs Split-Band', short: 'Mode', Component: PageMode, manualDone: true },
  { title: 'Over-De-Essing', short: 'Too much', Component: PageOver, manualDone: true },
  { title: 'Connections & Check', short: 'Check', Component: PageConnections, manualDone: true },
];

/** WHAT'S LEFT: each unfinished page's own goal (checker K1; S2 `pageDetail`).
 *  Index = PAGES order. Pages 1 and 6 are reading pages: the shared NEXT rule,
 *  printed once above the list, is their line (no row of their own). */
export const DEESSER_STILL_TO_DO: Readonly<Record<number, string>> = {
  1: 'Still to do: answer its check on why a static EQ cut is a poor de-esser.',
  2: 'Still to do: answer its check on where the band-pass filter sits.',
  3: 'Still to do: answer its check on a threshold set too low.',
  4: 'Still to do: answer its check on a meter that moves on every word.',
  6: 'Still to do: answer its check on split-band versus broadband.',
  7: 'Still to do: answer its check on a singer who now lisps.',
  8: 'Still to do: answer its closing question on what a de-esser is.',
};

export function DeEsserLabScreen() {
  // A fresh rack every time the lab is opened: settings persist across pages,
  // not across visits (the initializer runs before any page mounts).
  useState(() => { rack = { ...LAB_DEFAULTS }; return true; });
  // DES-01: page 3 shows the plain wiring again until page 7 is reached on this visit.
  useState(() => { modeTaught = false; return true; });
  return (
    <PagedLab
      labId="deesser"
      title="De-Esser & Sibilance Control"
      subtitle="A compressor that listens only to the hiss — one of the Smart Processors."
      pages={PAGES}
      pageGuide={deEsserPageGuide}
      endGuide={DEESSER_END_GUIDE}
      // D41 K8: the certificate credit is the Smart Processors check — the
      // what's-left screen lists it and draws it, so LAB COMPLETE waits for it.
      // One progress word (phase 3, owner's decision 3): this lab's units are pages.
      unitNoun="page"
      pageDetail={(i) => DEESSER_STILL_TO_DO[i]}
      creditCheckLabId="smart-processors"
      creditCheckTitle="Smart Processors Lab"
      // ACCURACY CHIP RULE (owner 2026-10-31): the measurement note stays only
      // on live-mic tools and labs showing real-world measurement numbers.
      // This is a CONCEPT lab — every display is computed from a modelled
      // phrase, nothing plays, and each figure already carries its own
      // "conceptual, not a calibrated meter" badge — so the note leaves every
      // page and the header ⓘ guide key stands in its place.
      accuracy={false}
    />
  );
}

const styles = StyleSheet.create({
  read: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13, flexShrink: 1 },
  dock: { paddingHorizontal: 12, paddingBottom: 4, gap: 10 },
  foot: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  stage: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 20 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  linkName: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 13.5 },
  linkWhy: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
