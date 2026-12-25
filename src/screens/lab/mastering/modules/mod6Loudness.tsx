/**
 * Module 6 — Loudness, dynamics and translation. LEARN (rack: the four
 * numbers, on the Visual Audio Analysis lab's own meters — PEAK, TRUE PK
 * and LUFS all on the bezel, all moving with GAIN) → LISTEN (rack: quieter
 * vs louder master at matched level, limiter drive on the lane) → LEARN
 * (read: normalization, translation checks) → EXPLORE (rack: translation —
 * the master as heard on other systems) → PRACTICE → REVIEW.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { colors, fonts } from '../../../../theme/tokens';
import { SText } from '../../stageScale';
import { requireVizMeters } from '../../meter/skiaGate';
import { SIGNAL_LABELS, db as linDb, peakOf, renderSignal, simulateLoudness, type SignalKey } from '../../meter/meterEngine';
import { VizUnavailableCard } from '../../foundations/bits';
import { powerSpectrumDb } from '../../../../features/ear/earDsp';
import { faderParam, flipFader, optionsParam } from '../MasteringRack';
import { ModuleSteps } from '../steps';
import { Body, Card, GoDeeper, KeyTerms, PlaybackStatus, Point, ScenarioDeck, SectionTitle, levelTint, lufsTint, matchBezel, measureBezel, unmatchedWarning } from '../kit';
import { KEY_TERMS, LOUDNESS_SCENARIOS } from '../masteringContent';
import { PLAYBACK_SYSTEMS, TRANSLATION_ASPECT, TranslationStage, WAVE_ASPECT, WaveOverviewStage } from '../stages';
import { programmeIfRendered, useDrawProgramme, useMasterPlayback, type MasterVariant } from '../useMasterPlayback';
import { drivePreview, matchPreview } from '../masteringEngine';
import { MODEL_BADGE, RENDER_BADGE, type ModuleProps } from './shared';

const CEILING = -1.0;
/** On the glass while the LOUDER picture is a drivePreview estimate (slider audit held item #20). */
const DRIVE_PREVIEW_NOTE = 'ESTIMATE · RENDERS WHEN YOU LET GO';
/** The LISTEN step's index in the steps below (pinned by test/perfDecisionsC_20261004). */
const LISTEN_STEP = 1;
const METER_SIGNALS: readonly { id: SignalKey; name: string; blurb: string }[] = [
  { id: 'music', name: SIGNAL_LABELS.music, blurb: 'A full mix: the peak sits about 10 dB above the loudness. A limiter makes that gap smaller.' },
  { id: 'speech', name: SIGNAL_LABELS.speech, blurb: 'Bursts and gaps: the integrated number sits well below the peaks.' },
  { id: 'kick', name: SIGNAL_LABELS.kick, blurb: 'Huge peak, low average. At GAIN 0 its peak is already over 0 dBFS, so it would clip: ride GAIN down to −2.0.' },
  { id: 'organ', name: SIGNAL_LABELS.organ, blurb: 'Sustained: the peak sits about 11 dB above the loudness, far closer than on Speech or Kick drum.' },
];

type MeterKind = 'peak' | 'loudness';
const METER_KINDS: readonly { key: MeterKind; label: string; short: string; blurb: string }[] = [
  { key: 'peak', label: 'Sample peak meter', short: 'PEAK', blurb: 'Shows the sample peak of each channel, one instant at a time, with an OVER lamp and a crest-factor line (peak minus average) underneath.' },
  { key: 'loudness', label: 'Loudness meter (BS.1770-style)', short: 'LUFS', blurb: 'Momentary, short-term and INTEGRATED loudness, plus loudness range — how loud the piece is, not how high its peak is. No target line: the right number depends on content and destination.' },
];

/** The Visual Audio Analysis lab's own meter on the glass — the peak meter or
 *  the loudness meter, full width (the loudness face needs the whole glass;
 *  at 390 wide two faces side by side would be unreadable, so the three
 *  numbers share the BEZEL instead). The loudness meter is drawn WITHOUT its
 *  −14 target line (targetLufs null) and WITH the lab's additive gain. */
function MetersStage({ width, height, signal, gainDb, kind, truePeakDbtp }: { width: number; height: number; signal: SignalKey; gainDb: number; kind: MeterKind; truePeakDbtp?: number }) {
  const viz = requireVizMeters();
  const focused = useIsFocused();
  if (!viz) return <View style={{ width, height, justifyContent: 'center' }}><VizUnavailableCard /></View>;
  return <MetersStageInner viz={viz} width={width} height={height} signal={signal} gainDb={gainDb} focused={focused} kind={kind} truePeakDbtp={truePeakDbtp} />;
}
function MetersStageInner({ viz, width, height, signal, gainDb, focused, kind, truePeakDbtp }: { viz: NonNullable<ReturnType<typeof requireVizMeters>>; width: number; height: number; signal: SignalKey; gainDb: number; focused: boolean; kind: MeterKind; truePeakDbtp?: number }) {
  const phase = viz.usePhaseClock(focused, 0.6);
  return (
    <View style={{ width, height }}>
      {kind === 'peak' ? (
        <viz.PeakMeterView width={width} height={height} signal={signal} gain={Math.pow(10, gainDb / 20)} phase={phase} />
      ) : (
        // The face's TP reads the bezel's TRUE PK (F4/F6 fix round 2026-11-14:
        // Kick's face said −5.0 dBTP beside the bezel's corrected value).
        <viz.LoudnessView width={width} height={height} signal={signal} phase={phase} targetLufs={null} gainDb={gainDb} truePeakDbtp={truePeakDbtp} />
      )}
    </View>
  );
}

export function Mod6Loudness({ onAnswered }: ModuleProps) {
  const [signal, setSignal] = useState<SignalKey>('music');
  const [meterGain, setMeterGain] = useState(0);
  const [meterKind, setMeterKind] = useState<MeterKind>('peak');
  const [drive, setDrive] = useState(6);
  const [matched, setMatched] = useState(true);
  const [systemId, setSystemId] = useState('mains');
  const variants = useMemo<MasterVariant[]>(
    () => [
      { id: 'quiet', label: 'QUIETER', process: { driveDb: 0, ceilingDb: CEILING }, matchGroup: 'g' },
      { id: 'loud', label: 'LOUDER', process: { driveDb: drive, ceilingDb: CEILING }, matchGroup: 'g' },
    ],
    [drive],
  );
  // LISTEN_STEP: the index of the step below whose display plays `pb` —
  // landing there pre-renders quietly (perf decisions 2026-10-04).
  const pb = useMasterPlayback(variants, matched, LISTEN_STEP);
  const shown = pb.active ?? pb.pending ?? 'loud';
  const m = pb.measured[shown];
  const q = pb.measured.quiet;
  const l = pb.measured.loud;
  // A fader change keeps the last render on the glass until the next one,
  // so pb.measured can belong to an EARLIER setting; only a READY render is
  // this one. The volume warning used to quote that stale step (e.g. 0 dB
  // measured at DRIVE 0, then DRIVE 14 and MATCH off: a ~10 dB jump).
  const fresh = pb.status === 'ready';
  // The MEASURES (peak, LUFS, PLR) belong to the DRIVE they were rendered
  // at; only the match gains change with MATCH. After a DRIVE move the bezel
  // read the old drive's numbers beside the new fader, and after MATCH off
  // the glass still said "played at −x dB · matched" (toddler pass 2).
  const current = pb.current;
  // DRIVE PREVIEW (slider audit held item #20): between a DRIVE move and its render the
  // glass drew the OLD drive's waveform. While the shown LOUDER is stale it
  // is estimated from the undriven QUIETER render (same limiter, same
  // ceiling) — it follows the fader at the lane's own rate (the rack hands
  // over ≤ 1 value per frame, same-step moves dropped) and is labelled.
  // With MATCH on, the real LOUDER render is drawn turned down to the
  // QUIETER's loudness, so the estimate is too — else the glass showed tall
  // bars at the ceiling while dragging and dropped to the matched size on
  // release (live emulator check 2026-10-14). The match gain is estimated
  // from the two pictures' energy, like the estimate itself.
  const preview = useMemo(() => {
    if (current || shown !== 'loud' || !q?.overview) return null;
    const est = drivePreview(q.overview, q.grDb, drive, CEILING);
    return matched ? matchPreview(est, q.overview) : est;
  }, [current, shown, q, drive, matched]);
  const system = PLAYBACK_SYSTEMS.find((s) => s.id === systemId) ?? PLAYBACK_SYSTEMS[0];
  // The teaching signal's three numbers for the LEARN bezel — the same
  // simulations the meters draw, offset by GAIN, so PEAK, TRUE PK and LUFS
  // are read together and move together.
  const teach = useMemo(() => {
    const sim = simulateLoudness(signal);
    const peak = linDb(peakOf(renderSignal(signal)));
    // True peak is the waveform reconstructed BETWEEN the samples, so it can
    // never read below the sample peak. TRUE PK used to be the loudness
    // story's own number, built on a different peak from the PEAK beside it:
    // Kick read PEAK +1.6 / TRUE PK −5.0, Organ −5.7 / −8.8, Speech −2.6 /
    // −7.6 (novice audit G4, 2026-11-14). The story's inter-sample overshoot
    // now rides on the sample peak this bezel shows.
    const overshoot = Math.max(0, sim.truePeakDbtp - sim.samplePeakDbfs);
    return { peak, tp: peak + overshoot, lufs: sim.integratedLufs };
  }, [signal]);
  // The programme's third-octave-ish spectrum for the translation picture —
  // free if a LISTEN page already rendered it; DRAW MIX renders it on request
  // (no audio, no gate); never at mount.
  const [drawn, setDrawn] = useState(0);
  const spectrum = useMemo(() => {
    const p = programmeIfRendered();
    if (!p) return [] as { f: number; db: number }[];
    const { freqs, db } = powerSpectrumDb(p.l, 8192, Math.round(p.l.length / 3));
    const out: { f: number; db: number }[] = [];
    let ref = -Infinity;
    for (let f = 25; f <= 18000; f *= 1.19) {
      let acc = 0;
      let n = 0;
      for (let i = 0; i < freqs.length; i++) if (freqs[i] >= f / 1.09 && freqs[i] < f * 1.09) { acc += Math.pow(10, db[i] / 10); n++; }
      const v = n ? 10 * Math.log10(acc / n) : -90;
      out.push({ f, db: v });
      if (f > 150 && f < 3000 && v > ref) ref = v;
    }
    return out.map((o) => ({ f: o.f, db: o.db - ref - 3 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pb.status, drawn]);
  const draw = useDrawProgramme(() => setDrawn((d) => d + 1));

  return (
    <ModuleSteps
      steps={[
        {
          key: 'numbers', title: 'The four numbers', kind: 'LEARN', layout: 'rack',
          rack: {
            render: (w, h) => <MetersStage width={w} height={h} signal={signal} gainDb={meterGain} kind={meterKind} truePeakDbtp={teach.tp} />,
            aspect: 360 / 230,
            size: 'L',
            badge: 'SYNTHESIZED TEACHING SIGNAL · MODEL meters (Visual Audio Analysis lab)',
            bezel: [
              { k: 'PEAK', v: `${(teach.peak + meterGain).toFixed(1)}`, tint: levelTint(teach.peak + meterGain), caption: 'highest sample' },
              { k: 'TRUE PK', v: `${(teach.tp + meterGain).toFixed(1)}`, tint: levelTint(teach.tp + meterGain), caption: 'waveform peak' },
              { k: 'LUFS', v: `${(teach.lufs + meterGain).toFixed(1)}`, tint: lufsTint(teach.lufs + meterGain), caption: 'how loud' },
              { k: 'GAIN', v: `${meterGain > 0 ? '+' : ''}${meterGain.toFixed(1)} dB`, tint: colors.amber },
              { k: 'FACE', v: meterKind === 'peak' ? 'PEAK' : 'LUFS' },
            ],
            params: [
              faderParam({ id: 'gain', label: 'GAIN', value: meterGain, min: -12, max: 6, step: 0.5, format: (v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} dB`, onChange: setMeterGain, home: 0, level: true }),
              optionsParam({ id: 'meter', label: 'FACE', value: meterKind, options: METER_KINDS.map((k) => ({ key: k.key, label: k.label, short: k.short, blurb: k.blurb })), onChange: setMeterKind }),
              flipFader({ id: 'sig', label: 'SIGNAL', items: METER_SIGNALS, selectedId: signal, onSelect: (id) => setSignal(id as SignalKey), name: (s) => s.name, blurb: (s) => s.blurb, title: 'TEACHING SIGNAL', sticky: true }),
            ],
            initialParam: 'gain',
          },
          well: (
            <>
              <Body>These are the Visual Audio Analysis lab's own meters. Ride GAIN: the PEAK, TRUE PK and LUFS readouts all move by the same amount, so the gap between them stays the same, and the meter face moves with them. Switch FACE between the sample peak meter and the loudness meter; change SIGNAL to see how the GAP between peak and loudness depends on the material (a limiter makes that gap smaller). The loudness meter here draws no target line on purpose.</Body>
              <Card>
                <Point title="Peak level (dBFS)">The highest sample. It tells you about one instant, not about how loud the piece is.</Point>
                <Point title="True peak (dBTP)">An estimate of the reconstructed waveform BETWEEN samples (oversampled). It can be higher than the sample peak, and converters and lossy encoders have to handle it.</Point>
                <Point title="Integrated loudness (LUFS / LKFS)">An average of the whole program that is gated (very quiet parts are left out) and frequency-weighted (closer to how we hear). It follows the shared standard, ITU-R BS.1770, and gives one number for how loud the piece is.</Point>
                <Point title="Dynamic range">In a finished song, dynamic range can mean two things: how far the peaks sit above the average (PLR, crest factor), and how much the loudness moves over time (loudness range). Limiting mostly reduces the first, and compression reduces the second. For equipment, the same words mean the distance from the noise floor to the loudest clean level.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'listen', title: 'Quieter and louder, matched', kind: 'LISTEN', layout: 'rack',
          rack: {
            render: (w, h) => (
              <WaveOverviewStage width={w} height={h} ov={preview ? preview.ov : (m?.overview ?? null)} grDb={preview ? preview.grDb : m?.grDb} maxGrDb={preview ? preview.maxGrDb : m?.maxGrDb} ceilingDb={CEILING} unit={{ kind: 'limiter', driveDb: shown === 'loud' ? drive : 0, ceilingDb: CEILING }} drawnGainDb={preview ? ((preview as { matchDb?: number }).matchDb ?? 0) : m?.matchDb} label={variants.find((v) => v.id === shown)?.label ?? ''} matchDb={fresh ? m?.matchDb : undefined} previewNote={preview ? DRIVE_PREVIEW_NOTE : undefined} progress={pb.progress} playing={pb.active != null} pending={pb.pending != null} preparing={pb.preparing} onTap={() => (pb.active || pb.pending ? pb.stop() : pb.play(shown))} />
            ),
            aspect: WAVE_ASPECT,
            size: 'L',
            badge: RENDER_BADGE,
            bezel: [
              ...measureBezel(current ? m : undefined, CEILING),
              matchBezel(matched, fresh ? l?.matchDb : undefined, 'LOUDER'),
            ],
            params: [
              faderParam({ id: 'drive', label: 'DRIVE', value: drive, min: 0, max: 14, step: 0.5, format: (v) => `+${v.toFixed(1)} dB into the limiter`, formatShort: (v) => `+${v.toFixed(1)} dB`, onChange: setDrive, home: 0, level: true }),
              { kind: 'toggle', id: 'match', label: 'MATCH LEVEL', value: matched, onToggle: () => setMatched((v) => !v) },
              { kind: 'action', id: 'a', label: '▶ QUIETER', onPress: () => pb.play('quiet') },
              { kind: 'action', id: 'b', label: '▶ LOUDER', onPress: () => pb.play('loud') },
              { kind: 'action', id: 'stop', label: '■ STOP', onPress: pb.stop, tint: colors.green },
            ],
            initialParam: 'drive',
            soundOffLine: 'Sound off? Push DRIVE and watch GR and PLR change; the comparison by ear needs sound.',
          },
          well: (
            <>
              <PlaybackStatus versions={variants} active={pb.active} pending={pb.pending} failed={pb.failed} rendering={pb.status === 'rendering'} matched={matched} matchDb={m?.matchDb} labels="▶ QUIETER or ▶ LOUDER" />
              {/* MA-01 (owner 2026-11-15: "build waves 1 thru 3", D62): the
                  plain habit and what to listen for lead; the loudness-estimate
                  mechanics, the measured numbers and the three faceplate /
                  honesty notes fold under GO DEEPER (Module 1 step 3's pattern).
                  Every word is kept; only the order and the fold change. */}
              <Card tone="accent">
                <Point title="There is no fixed target in this lab">The correct loudness depends on the content and the destination. A dense rock mix and a solo piano piece do not share a number; destinations publish their requirements and change them. The lab shows you the trade-off; the destination's current spec gives you the number.</Point>
              </Card>
              <Body>DRIVE pushes the mix into a peak limiter whose ceiling is {CEILING} dBFS. QUIETER is the same limiter with no drive. With MATCH LEVEL on, both are played at the loudness of the quieter one, so what remains is the dynamics.</Body>
              <Card tone="warn">
                <Point title="Before you switch MATCH off">{unmatchedWarning(current ? q?.lufs : undefined, current ? l?.lufs : undefined, 'LOUDER')} With MATCH off, nothing replays by itself after a DRIVE change. Press ▶ each time.</Point>
              </Card>
              <GoDeeper title="HOW THIS COMPARISON WORKS">
              <Body>With MATCH LEVEL on, the louder version is turned down by the difference between the two loudness estimates (BS.1770-style, K-weighted), in LU (1 LU = 1 dB). The gain-reduction strip shows where the limiter worked; TRUE PK shows what a sample-peak ceiling lets through between samples.</Body>
              {fresh && q && l ? (
                <Card tone="accent">
                  <SText style={{ color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 13.5, lineHeight: 18 }}>
                    QUIETER <SText style={{ color: lufsTint(q.lufs) }}>{q.lufs.toFixed(1)} LUFS</SText>, PLR {q.plr.toFixed(1)} · LOUDER <SText style={{ color: lufsTint(l.lufs) }}>{l.lufs.toFixed(1)} LUFS</SText>, PLR {l.plr.toFixed(1)}, true peak {l.truePeakDb.toFixed(1)} dBTP, max GR {l.maxGrDb.toFixed(1)} dB.{matched ? ` Matched: LOUDER plays at ${l.matchDb.toFixed(1)} dB.` : ' Unmatched.'}
                  </SText>
                </Card>
              ) : null}
              <Card>
                <Point title="The faceplate on the display">The limiter at the settings the shown version used: INPUT is DRIVE (0 dB for QUIETER), CEILING {CEILING} dBFS, RELEASE 80 ms; GR lights to the deepest gain reduction.</Point>
                <Point title="What this lab's limiter leaves out">This is a very simple limiter: a plain sample-peak clamp with no look-ahead. It watches only the samples, which is why TRUE PK can read over the ceiling. Most mastering limiters add look-ahead and true-peak detection (oversampling), often as a mode you switch on — that is what holds a −1 dBTP ceiling in practice.</Point>
              </Card>
              </GoDeeper>
            </>
          ),
        },
        {
          key: 'normal', title: 'Normalization and translation', kind: 'LEARN', layout: 'read',
          body: (
            <>
              <SectionTitle>PLAYBACK LOUDNESS NORMALIZATION</SectionTitle>
              <Card>
                <Body>Many services and players turn every track to a similar playback loudness. Careful mastering still matters, because normalization only turns the playback level up or down. Aggressive processing still changes the dynamics and the sound. A heavily limited master can end up playing at the same loudness as a dynamic one, or even quieter. In that case, it lost its transients for nothing. Services also differ on whether they turn quiet masters up.</Body>
              </Card>
              <SectionTitle>TRANSLATION CHECKS</SectionTitle>
              <Card>
                <Point title="Headphones, small speakers, a car, a phone">Each one can reveal something the room did not: a bass problem, a width problem, or a vocal that disappears. They are translation CHECKS — observations to carry back to the accurate room, where the decision is made.</Point>
                <Point title="Not substitutes">None of them replaces an accurate monitoring room. A master "fixed" on earbuds is a master made only for earbuds.</Point>
              </Card>
              <Body>Measuring loudness and knowing how each service plays music back are part of the job. Neither one gives you a single target that fits every release.</Body>
            </>
          ),
        },
        {
          key: 'translate', title: 'As heard elsewhere', kind: 'EXPLORE', layout: 'rack',
          rack: {
            render: (w, h) => <TranslationStage width={w} height={h} system={system} programmeDb={spectrum} />,
            aspect: TRANSLATION_ASPECT,
            badge: MODEL_BADGE,
            bezel: [
              { k: 'SYSTEM', v: system.name.toUpperCase().split(' (')[0], flex: 2 },
              { k: 'FOLD', caption: 'one speaker?', v: system.mono ? 'MONO' : 'STEREO', tint: system.mono ? colors.orange : colors.green },
            ],
            params: [
              flipFader({ id: 'sys', label: 'SYSTEM', items: PLAYBACK_SYSTEMS, selectedId: systemId, onSelect: setSystemId, name: (s) => s.name, short: (s) => s.name.split(' ')[0].toUpperCase(), blurb: (s) => s.note, title: 'PLAYBACK SYSTEM', sticky: true }),
              ...(!spectrum.length ? [{ kind: 'action' as const, id: 'draw', label: draw.drawing ? '… DRAWING' : '▶ DRAW MIX', onPress: draw.draw }] : []),
            ],
            initialParam: 'sys',
            hideDragTag: true,
          },
          well: (
            <>
              <Body>Ride SYSTEM. The dashed line is the program's spectrum as mastered (measured from the render); the solid line is a MODEL of how a typical system of that kind presents it: its bandwidth and its boosts. FOLD tells you when left and right are summed to mono; the line does not show what that sum cancels. On the main monitors the two coincide, so only the solid line is drawn. Illustrative shapes, not measurements of any product.</Body>
              <Card tone="accent">
                <Point title={system.name}>{system.note}</Point>
              </Card>
              {!spectrum.length ? <Card><Point title="Nothing drawn yet">Press ▶ DRAW MIX in the dock: the lab renders the client's mix once (no sound) and measures its spectrum for this picture. Playing a version on a LISTEN page does the same.</Point></Card> : null}
            </>
          ),
        },
        {
          key: 'practice', title: 'Loudness decisions', kind: 'PRACTICE', layout: 'read',
          body: <ScenarioDeck scenarios={LOUDNESS_SCENARIOS} onAnswered={onAnswered} />,
        },
        {
          key: 'review', title: 'Review', kind: 'REVIEW', layout: 'read',
          body: (
            <>
              <SectionTitle>KEY IDEAS</SectionTitle>
              <Card>
                <Body>• Peak, true peak, integrated loudness and dynamic range answer four different questions.</Body>
                <Body>• The right loudness depends on content and destination; verify the current spec.</Body>
                <Body>• Normalization only changes the playback level. Limiting changes the dynamics permanently.</Body>
                <Body>• Use translation checks to find problems, then go back to your accurate room to make the decision.</Body>
              </Card>
              <KeyTerms terms={KEY_TERMS.loudness} />
            </>
          ),
        },
      ]}
    />
  );
}
