/**
 * Module 8 — Putting it all together: the fictional "Night Signal" EP.
 * 1 review the brief and mix files (read) → 2 identify what mastering can
 * address (practice, per track) → 3 choose listening checks and tools
 * (multi-select with a key) → 4 sequence the tracks and plan the delivery
 * (rack: the running order on the glass with the three transitions zoomed,
 * GAP on the lane) → 5 the final QC checklist (read; completes the module).
 *
 * The ticked checks and QC lines are handed to the host (onProjectState) so
 * they persist under the guest rule and survive a remount.
 */
import { useContext, useMemo, useRef, useState } from 'react';
import { Text } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { faderParam, optionsParam } from '../MasteringRack';
import { ModuleSteps } from '../steps';
import { Body, Card, Checklist, FieldRows, KeyButton, KeyTerms, Point, RecordedAnswersContext, ScenarioDeck, SectionTitle, levelTint, lufsTint } from '../kit';
import { KEY_TERMS, PROJECT_BRIEF, PROJECT_CHECKS, PROJECT_QC, PROJECT_SEQUENCES, PROJECT_TRACKS } from '../masteringContent';
import { XF_OVERLAP_SEC, layoutSequence, maxLoudnessStep, type SeqTrack } from '../masteringEngine';
import { SEQ_ASPECT, SequenceStage } from '../stages';
import type { ModuleProps } from './shared';
import type { DockParam } from '../../rack/rackTypes';

export function Mod8Project({ onAnswered, onQcComplete, savedChecks, savedQc, onProjectState }: ModuleProps & {
  onQcComplete: (complete: boolean) => void;
  savedChecks?: readonly string[];
  savedQc?: readonly string[];
  onProjectState?: (checks: string[], qc: string[]) => void;
}) {
  const [checks, setChecks] = useState<Set<string>>(() => new Set(savedChecks ?? []));
  const [revealed, setRevealed] = useState(false);
  const [seqId, setSeqId] = useState(PROJECT_SEQUENCES[0].id);
  const [gap, setGap] = useState(2);
  const [crossfade, setCrossfade] = useState(false);
  const [qc, setQc] = useState<Set<string>>(() => new Set(savedQc ?? []));
  const seq = PROJECT_SEQUENCES.find((s) => s.id === seqId) ?? PROJECT_SEQUENCES[0];
  const tracks = useMemo<SeqTrack[]>(
    () => seq.order.map((id) => {
      const t = PROJECT_TRACKS.find((x) => x.id === id)!;
      return { id: t.id, title: t.title, seconds: t.seconds, lufs: t.lufsEstimate, fadeOutSec: t.id === 'p2' ? 12 : 5 };
    }),
    [seq],
  );
  const laid = useMemo(() => layoutSequence(tracks, gap, crossfade), [tracks, gap, crossfade]);
  const step = maxLoudnessStep(tracks);
  // The latest lists live in refs and the host is told OUTSIDE the state
  // updaters: an updater can be re-run by React (and a queued one runs during
  // this component's render), so the host setState + store write inside it
  // fired during render / twice, and a fast double-tap reported a stale list
  // (bug pass 2026-10-01).
  const checksRef = useRef(checks);
  const qcRef = useRef(qc);
  const toggleCheck = (id: string) => {
    const n = new Set(checksRef.current);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    checksRef.current = n;
    setChecks(n);
    onProjectState?.([...n], [...qcRef.current]);
  };
  const toggleQc = (id: string) => {
    const n = new Set(qcRef.current);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    qcRef.current = n;
    setQc(n);
    onQcComplete(n.size === PROJECT_QC.length);
    onProjectState?.([...checksRef.current], [...n]);
  };
  const checkScore = PROJECT_CHECKS.filter((c) => checks.has(c.id) === c.needed).length;
  const recorded = useContext(RecordedAnswersContext);
  const openDecisions = PROJECT_TRACKS.filter((t) => !(t.issue.id in recorded)).length;
  const qcDone = qc.size === PROJECT_QC.length;

  return (
    <ModuleSteps
      steps={[
        {
          key: 'brief', title: 'The brief and the mix files', kind: 'LEARN', layout: 'read',
          body: (
            <>
              <Card tone="accent">
                <Point title={`${PROJECT_BRIEF.title} — ${PROJECT_BRIEF.artist}`}>{PROJECT_BRIEF.from}</Point>
                {PROJECT_BRIEF.lines.map((l) => <Body key={l}>“{l}”</Body>)}
              </Card>
              <SectionTitle>THE MIX FILES, AS INSPECTED</SectionTitle>
              <FieldRows rows={PROJECT_TRACKS.map((t) => ({ field: t.title, value: `${Math.floor(t.seconds / 60)}:${String(t.seconds % 60).padStart(2, '0')} · ${t.note}` }))} />
              <Card>
                {PROJECT_TRACKS.map((t) => (
                  <Text key={t.id} style={{ color: colors.textSecondary, fontFamily: fonts.mono, fontSize: 12 }}>
                    {t.title.padEnd(14)} <Text style={{ color: lufsTint(t.lufsEstimate) }}>{t.lufsEstimate.toFixed(1)} LUFS</Text>  <Text style={{ color: levelTint(t.truePeakDb) }}>{t.truePeakDb.toFixed(1)} dBTP</Text>
                  </Text>
                ))}
                <Body>These numbers come from the inspection: the estimated integrated loudness and the true peak of each approved mix. The color of the true-peak number shows how close it is to 0 dBTP. "Night Signal" is now v8, not the v7 you inspected in Module 5. All four files are stereo 24-bit / 48 kHz WAV.</Body>
              </Card>
            </>
          ),
        },
        {
          key: 'problems', title: 'What can mastering address?', kind: 'PRACTICE', layout: 'read',
          body: (
            <ScenarioDeck scenarios={PROJECT_TRACKS.map((t) => t.issue)} keepOrder onAnswered={onAnswered} intro="One question per track. Decide whether the next step is a mastering adjustment, a mix revision, or asking the client first." />
          ),
        },
        {
          key: 'checks', title: 'Listening checks and tools', kind: 'PRACTICE', layout: 'read',
          body: (
            <>
              <Body>Select the checks and tools this EP needs. Then reveal the key: the point is the reasoning, not the score.</Body>
              <Checklist items={PROJECT_CHECKS} chosen={checks} onToggle={toggleCheck} reveal={revealed} />
              <Card tone="accent">
                <Point title={revealed ? (checkScore === PROJECT_CHECKS.length ? 'Every line matches the key' : `${PROJECT_CHECKS.length - checkScore} line${PROJECT_CHECKS.length - checkScore === 1 ? '' : 's'} to look at again`) : 'Ready?'}>
                  {revealed ? 'Read the reason under each line: it explains the decision the EP needed.' : 'Tap REVEAL THE KEY when your list is complete.'}
                </Point>
                {!revealed ? <KeyButton label="REVEAL THE KEY ›" onPress={() => setRevealed(true)} tint={colors.green} /> : null}
              </Card>
            </>
          ),
        },
        {
          key: 'sequence', title: 'Sequence and delivery plan', kind: 'EXPLORE', layout: 'rack',
          rack: {
            render: (w, h) => <SequenceStage width={w} height={h} blocks={laid.blocks} totalSec={laid.totalSec} maxStepLu={step} crossfade={crossfade} gapSec={gap} />,
            aspect: SEQ_ASPECT,
            size: 'L',
            badge: 'PLAN · fictional EP, loudness estimates',
            bezel: [
              { k: 'ORDER', v: seq.short, flex: 1.8 },
              { k: 'GAP', caption: 'between songs', v: crossfade ? 'XF' : `${gap.toFixed(1)} s`, tint: crossfade ? colors.cyan : colors.amber },
              { k: 'MAX STEP', caption: 'biggest jump', v: `${step.toFixed(1)} LU`, tint: step > 6 ? colors.amber : colors.green },
              { k: 'TOTAL', v: `${Math.floor(laid.totalSec / 60)}:${String(Math.round(laid.totalSec % 60)).padStart(2, '0')}` },
            ],
            params: [
              {
                ...faderParam({ id: 'gap', label: 'GAP', value: gap, min: 0, max: 6, step: 0.5, format: (v) => (crossfade ? `crossfade on — ${XF_OVERLAP_SEC} s overlap, gap 0` : `${v.toFixed(1)} s between tracks`), formatShort: (v) => (crossfade ? 'XF' : `${v.toFixed(1)} s`), onChange: setGap, home: 2 }),
                // Slider audit held item #16 (owner 2026-10-14): with CROSSFADE on there is no gap to set.
                locked: crossfade ? 'CROSSFADE is on — the tracks overlap, so there is no gap to set. Turn CROSSFADE off to ride GAP.' : undefined,
              } as DockParam,
              optionsParam({ id: 'order', label: 'ORDER', value: seqId, options: PROJECT_SEQUENCES.map((s) => ({ key: s.id, label: s.label, short: s.short, blurb: s.why })), onChange: setSeqId }),
              { kind: 'toggle', id: 'xf', label: 'CROSSFADE', value: crossfade, onToggle: () => setCrossfade((v) => !v) },
            ],
            initialParam: 'gap',
          },
          well: (
            <>
              <Body>Choose an ORDER, ride GAP, try CROSSFADE. The top strip shows the running order to scale: the length of a block is the track length, its height and color show its loudness, and the wedge is its fade-out. The lower strip zooms in on the three transitions, 15 seconds on each side, so you can see the gap, the fade wedge and any crossfade overlap. The gap opens or closes as you move GAP. With CROSSFADE on, the gap is 0 and the next track starts inside the fade. MAX STEP is the largest loudness step between neighboring tracks; steps over 6 LU are flagged. Here the quiet song makes a step that the client asked for, so choose the gap around it on purpose.</Body>
              <Card tone="accent">
                <Point title={seq.label}>{seq.why}</Point>
              </Card>
              <SectionTitle>THE DELIVERY PLAN</SectionTitle>
              <Card>
                <Point title="Digital distribution first">Confirm the distributor's current file spec and the services' current loudness / true-peak guidance; deliver masters plus the instrumentals, named to the agreed convention, with ISRCs and titles. Dither the 24-bit files too: going from floating point to 24-bit still reduces the bit depth. Most mastering engineers do, though it matters far less than at 16-bit.</Point>
                <Point title="CD a month later">Red Book: sample-rate conversion from 48 to 44.1 kHz first, dither to 16-bit as the very last step; the plant's accepted master format (often a DDP image — confirm); an ISRC per track and the UPC/EAN; CD-Text if wanted; the approved gaps and order.</Point>
                <Point title={'Vinyl "maybe"'}>Ask the cutting engineer before promising anything: side lengths, whether a less limited pre-master is preferred, bass centering, and which song sits at the inner groove.</Point>
                <Point title="Document it">Write a delivery note that lists what you sent, where you sent it, and the measured numbers.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'qc', title: 'Final QC checklist', kind: 'PRACTICE', layout: 'read',
          body: (
            <>
              <Body>The exports are rendered. Work through the checklist on the files themselves. The module is complete when every line is checked and the four track decisions on step 2 are answered. Your check marks are kept.</Body>
              <Checklist items={PROJECT_QC} chosen={qc} onToggle={toggleQc} />
              {/* "Delivered — a mastering job finished" only when it IS: with
                  every QC line ticked but a track decision still open, the
                  card claimed the job done while the credit line below said
                  otherwise (toddler pass 2; pass 1 fixed only the intro). */}
              <Card tone={qcDone && openDecisions === 0 ? 'accent' : 'plain'}>
                <Point title={!qcDone ? `${PROJECT_QC.length - qc.size} line${PROJECT_QC.length - qc.size === 1 ? '' : 's'} left to check` : openDecisions === 0 ? 'Delivered' : 'QC complete'}>
                  {!qcDone
                    ? 'QC happens on the files you send, not on the session that made them.'
                    : openDecisions === 0
                      ? 'Every file reopened, measured, named and documented. That is a mastering job finished.'
                      : `Every file checked. ${openDecisions} track ${openDecisions === 1 ? 'decision' : 'decisions'} on step 2 ${openDecisions === 1 ? 'is' : 'are'} still open — answer ${openDecisions === 1 ? 'it' : 'them'} to finish the module.`}
                </Point>
              </Card>
              <KeyTerms terms={KEY_TERMS.project} />
            </>
          ),
        },
      ]}
    />
  );
}
