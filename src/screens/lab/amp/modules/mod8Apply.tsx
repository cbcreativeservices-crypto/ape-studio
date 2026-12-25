/**
 * Module 8 — Diagnose and Apply (spec Part 2 §9 + Part 3 §10–11): waveform
 * diagnosis, application selection, myth review, the final system challenge
 * scored across six dimensions, the final assessment drawn from the scored
 * pool, and the completion summary with links back into the modules.
 *
 * RACK (2026-09-30): FOUR steps. DIAGNOSIS pins each picture on the glass
 * (the readings are the well); CHOOSE & MYTHS reads; SYSTEM CHALLENGE pins
 * the challenge rig with SOURCE / MIXER / AMP IN as faders and the setup
 * choices in a SETUP tray; FINAL & SUMMARY reads. The module stays mounted
 * across the steps, so scores and answers survive moving between them.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, fonts } from '../../../../theme/tokens';
import type { RootStackParamList } from '../../../../navigation/types';
import {
  sineCycle, amplify, simulateLinearClass, simulateClassD, evaluateRig, evaluateGainStructure, WAVE_N,
  shuffledIndices, hashSeed, type FaultId,
} from '../../../../features/amp/ampModel';
import {
  AMP_CHECKS, AMP_MODULES, FAULT_COPY, MISCONCEPTIONS, WAVE_KINDS, APP_SCENARIOS, APP_CHOICES, MYTH_REVIEW_IDS,
  type WaveKind, type AppClassChoice, type AmpModuleId,
} from '../../../../features/amp/ampContent';
import { isAmpProgressUnreadable, loadAmpProgress, updateAmpProgress, type AmpProgressState } from '../../../../features/amp/ampProgress';
import { ProgressUnreadableNote } from '../../kit/ProgressUnreadableNote';
import { useLabEndGuest } from '../../kit/LabEndScreen';
import { useEntitlement } from '../../../../features/commercial/EntitlementProvider';
import { rigStatusBezel, type RigPicture, type RigTrace } from '../AmpRig';
import { faderParam } from '../AmpRack';
import { AmpModuleSteps } from '../steps';
import { levelColor } from '../../../../features/tools/levelColor';
import { AMP_COLORS, Body, Card, FaultBanner, HonestyBadge, SectionTitle, SegRow } from '../kit';
import type { AmpModuleProps } from './index';

/** Mirrors the Scenarios screen's feedback tiers — the app has no global pass rule. */
export const FINAL_STRONG_PCT = 70;
const FINAL_ITEMS = 12;

/* ── waveform diagnosis renders (from the model) ────────────────────────── */

function waveFor(kind: WaveKind): { out: Float32Array; clipAt?: number; nominalRailAt?: number; extra?: RigTrace[] } {
  const x = sineCycle(1);
  switch (kind) {
    case 'clean': return { out: amplify(x, 0.7, 1), clipAt: 1 };
    case 'voltage-clip': return { out: amplify(x, 1.5, 1), clipAt: 1 };
    case 'crossover': return { out: simulateLinearClass('B', 0.8, 0).out, clipAt: 1 };
    case 'current-limit': return { out: amplify(x, 1.5, 0.7), clipAt: 1, extra: [{ data: new Float32Array(WAVE_N).fill(0.7), color: colors.gold, dash: '2,3', label: 'current-limit ceiling' }] };
    // Sag: the rails have moved INWARD — the faint outer lines are where they
    // idle. Without that reference this picture was identical to voltage
    // clipping at a lower rail and could not be told apart.
    case 'sag': return { out: amplify(x, 1.2, 0.6), clipAt: 0.6, nominalRailAt: 1 };
    case 'classd-raw': return { out: simulateClassD(0.7).pwm };
    case 'classd-filtered': return { out: simulateClassD(0.7).recovered, clipAt: 1 };
    case 'protect': return { out: new Float32Array(WAVE_N), clipAt: 1 };
  }
}

/** The fault word at bezel width (a cropped readout is a wrong readout). */
const FAULT_SHORT: Record<FaultId, string> = {
  short: 'SHORT', 'bad-bridge': 'BRIDGE', 'load-below-min': 'LOAD', overcurrent: 'OVER-I', 'dc-protect': 'DC',
  'thermal-shutdown': 'TH-SHUT', 'thermal-limiting': 'TH-LIM', 'output-clipping': 'CLIP', 'upstream-clipping': 'UP-CLIP', 'poor-gain-structure': 'GAIN',
};
// ≤ 7 characters: the challenge bezel holds FIVE cells, and on a 390-wide
// phone a five-cell window fits 7 mono characters (BezelReadouts: 368 / 5 −
// 16 pad ÷ 8.1 px per char). THERM-LIM (9) was being ellipsized — the one
// thing a bezel readout promises never happens (review 2026-09-30).

const DIAG_ORDER: WaveKind[] = ['voltage-clip', 'classd-raw', 'crossover', 'protect', 'current-limit', 'clean', 'sag', 'classd-filtered'];
const DIAG_PASS = 6;

const waveKind = (k: WaveKind) => WAVE_KINDS.find((w) => w.key === k)!;
/** Every reading that is correct for this picture (the key itself plus any it cannot be told from). */
const acceptedFor = (k: WaveKind): WaveKind[] => [k, ...(waveKind(k).alsoAccept ?? [])];

/* ── deterministic pick of final items ──────────────────────────────────── */

function pickFinal(seed: number) {
  const pool = AMP_CHECKS.filter((c) => c.scored);
  return shuffledIndices(pool.length, seed).slice(0, FINAL_ITEMS).map((i) => pool[i]);
}

/* ── final system challenge ─────────────────────────────────────────────── */

type Dim = 'signal' | 'load' | 'connections' | 'thermal' | 'headroom' | 'mode';
const DIM_LABEL: Record<Dim, string> = {
  signal: 'Signal integrity', load: 'Load safety', connections: 'Connections',
  thermal: 'Thermal condition', headroom: 'Headroom', mode: 'Operating mode',
};

/** The rig ARRIVES misconfigured (hot source, 2 Ω on a 4 Ω amplifier, blocked
 *  vents): the previous defaults passed all six dimensions before the learner
 *  touched anything, so "SCORE" was a free pass. */
const CH_START = { source: 0.8, mixer: 0.5, amp: 0.5, mode: 'stereo' as const, supply: 'healthy' as const, load: 2 as const, vent: 'blocked' as const };

export function Mod8Apply({ onFinalSubmitted }: AmpModuleProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [progress, setProgress] = useState<AmpProgressState | null>(null);
  // The stored progress could NOT BE READ (hunt 8, 2026-10-03; owner "do 2",
  // D51): the completion summary below drew the empty stand-in as the
  // learner's record — every module ○, "RIGHT ON THE FIRST PICK · 0" (then labelled as mastered) and "Nothing
  // flagged — every module check you answered was right". Kept as a flag
  // because the submit path copies the state (the copy is not the marked one).
  const [unreadable, setUnreadable] = useState(false);
  // Summary links PUSH the module (bug hunt 2026-09-30): navigate() to the
  // current route name only swapped params on this screen, so the learner
  // landed at Module 8's deep scroll offset inside another module and BACK
  // skipped the summary. A push needs its own double-tap lock.
  const lastOpenRef = useRef(0);
  const openModule = (id: AmpModuleId) => {
    const now = Date.now();
    if (now - lastOpenRef.current < 700) return;
    lastOpenRef.current = now;
    navigation.push('AmpModule', { id });
  };

  // Wait for the tier (bug pass 3, 2026-09-30; see AmpModuleScreen).
  const { resolved } = useEntitlement();
  /** A guest or a preview: the other modules' answers are not kept, so the
   *  summary cannot list them (owner ruling 2026-12-02, labsSound [LEAD]). */
  const notKept = useLabEndGuest();
  useEffect(() => {
    if (!resolved) return;
    let alive = true;
    void loadAmpProgress().then((s) => {
      if (!alive) return;
      setUnreadable(isAmpProgressUnreadable(s));
      setProgress(s);
    });
    return () => {
      alive = false;
    };
  }, [resolved]);

  /* waveform diagnosis */
  const [diagIdx, setDiagIdx] = useState(0);
  const [diagPick, setDiagPick] = useState<WaveKind | null>(null);
  const [diagScore, setDiagScore] = useState<{ right: number; total: number }>({ right: 0, total: 0 });
  const diagScoredRef = useRef(-1);
  const diagKind = DIAG_ORDER[diagIdx];
  const diagWave = useMemo(() => waveFor(diagKind), [diagKind]);
  const diagInput = useMemo(() => sineCycle(1), []);
  const diagAccepted = acceptedFor(diagKind);
  const diagRight = diagPick != null && diagAccepted.includes(diagPick);

  /* application selection */
  const [appIdx, setAppIdx] = useState(0);
  const [appPick, setAppPick] = useState<AppClassChoice | null>(null);
  const app = APP_SCENARIOS[appIdx];

  /* myth review */
  const [mythIdx, setMythIdx] = useState(0);
  const [mythPick, setMythPick] = useState<'true' | 'false' | 'depends' | null>(null);
  const myth = MISCONCEPTIONS.find((m) => m.id === MYTH_REVIEW_IDS[mythIdx])!;

  /* final system challenge */
  const [chSource, setChSource] = useState(CH_START.source);
  const [chMixer, setChMixer] = useState(CH_START.mixer);
  const [chAmp, setChAmp] = useState(CH_START.amp);
  const [chMode, setChMode] = useState<'stereo' | 'bridge'>(CH_START.mode);
  const [chSupply, setChSupply] = useState<'healthy' | 'sagging'>(CH_START.supply);
  const [chLoad, setChLoad] = useState<8 | 4 | 2>(CH_START.load);
  const [chVent, setChVent] = useState<'clear' | 'blocked'>(CH_START.vent);
  const [chSubmitted, setChSubmitted] = useState(false);

  const challenge = useMemo(() => {
    const railLimit = chSupply === 'healthy' ? 1 : 0.6;
    const rig = evaluateRig({
      sourceLevel: chSource, mixerLevel: chMixer, ampInput: chAmp, railLimit, loadZ: chLoad,
      minLoadZ: 4, bridged: chMode === 'bridge', bridgeSupported: true,
      ventBlocked: chVent === 'blocked' ? 1 : 0, instrumentCable: false, shorted: false,
    });
    const gs = evaluateGainStructure(chSource, chMixer, chAmp, railLimit);
    const outLevel = Math.min(gs.levels.amp, 1) * railLimit; // fraction of full output
    const dims: Record<Dim, { ok: boolean; why: string }> = {
      signal: {
        ok: !rig.upstreamClips && !rig.outputClips,
        why: rig.upstreamClips ? 'A stage BEFORE the amplifier is clipping — fix the source/mixer levels.' : rig.outputClips ? 'The amplifier output is clipping at the rails — reduce the amplifier input or upstream level.' : 'No stage is clipping.',
      },
      load: {
        ok: (rig.effectiveLoadZ ?? 0) >= 4,
        why: (rig.effectiveLoadZ ?? 0) >= 4 ? `Effective load ${rig.effectiveLoadZ} Ω per channel meets the 4 Ω minimum.` : `Effective load ${rig.effectiveLoadZ} Ω per channel is below the 4 Ω minimum${chMode === 'bridge' ? ' (bridge mode halves it)' : ''}.`,
      },
      connections: {
        ok: chMode === 'stereo' || chLoad >= 8,
        why: chMode === 'bridge' && chLoad < 8 ? 'This load is below the 8 Ω minimum for bridge mode, so the connection is not supported.' : 'Wiring matches a supported configuration.',
      },
      thermal: {
        ok: rig.thermal < 0.75,
        why: rig.thermal < 0.75 ? 'The amplifier is running at a safe temperature.' : chVent === 'blocked' ? 'Blocked ventilation is driving the amplifier toward thermal limiting — clear the vents.' : 'Sustained current into this load is heating the amplifier — raise the load impedance or lower the level.',
      },
      headroom: {
        ok: outLevel >= 0.5 && outLevel <= 0.85,
        why: outLevel < 0.5 ? `Output is only ${Math.round(outLevel * 100)}% of full — this lab’s target is 50–85% so peaks have room without wasting the amplifier.` : outLevel > 0.85 ? `Output at ${Math.round(outLevel * 100)}% leaves no headroom for peaks — back off toward 50–85%.` : `Output at ${Math.round(outLevel * 100)}% — healthy headroom.`,
      },
      mode: {
        ok: !(chMode === 'bridge' && chLoad < 8) && !(chSupply === 'sagging' && chMode === 'bridge'),
        why: chSupply === 'sagging' && chMode === 'bridge' ? 'Bridge mode doubles the demand on a supply that is already sagging. Run in stereo until the supply problem is fixed.' : chMode === 'bridge' && chLoad < 8 ? 'Bridge mode is not appropriate for this load.' : 'Operating mode suits the load and supply.',
      },
    };
    const passed = (Object.keys(dims) as Dim[]).filter((d) => dims[d].ok).length;
    return { rig, gs, outLevel, dims, passed, railLimit };
  }, [chSource, chMixer, chAmp, chMode, chSupply, chLoad, chVent]);
  // THE WAVEFORM FOLLOWS THE CHAIN (review 2026-09-30). The picture used to be
  // a clean sine driven to `levels.amp` whatever clipped upstream — so with
  // FAULT reading UP-CLIP the glass showed a clean output below the rails,
  // the opposite of Module 7's lesson ("the CLIP light stays dark while the
  // sound is harsh"). Now each stage flat-tops at its own ceiling and the
  // next stage amplifies THAT: a hot source arrives at the amplifier already
  // squared off, and the output carries those flat tops BELOW the rail lines.
  // Peaks agree with evaluateGainStructure exactly: the amp's input peaks at
  // min(levels.mixer, 1) and the output at min(levels.amp, 1) × rail.
  const chInput = useMemo(
    () => amplify(amplify(sineCycle(1), challenge.gs.levels.source, 1), chMixer * 1.6, 1),
    [challenge.gs.levels.source, chMixer],
  );
  const chOutput = useMemo(
    () => amplify(chInput, chAmp * 1.6, challenge.railLimit),
    [chInput, chAmp, challenge.railLimit],
  );

  /* final assessment */
  const [finalSeed, setFinalSeed] = useState(() => Date.now());
  const finalItems = useMemo(() => pickFinal(finalSeed), [finalSeed]);
  // Presentation order per item — dealt once per draw, judged by authored index.
  const finalOrder = useMemo(
    () => Object.fromEntries(finalItems.map((c) => [c.id, c.keepOrder ? c.options.map((_, i) => i) : shuffledIndices(c.options.length, finalSeed ^ hashSeed(c.id))])) as Record<string, number[]>,
    [finalItems, finalSeed],
  );
  const [finalAnswers, setFinalAnswers] = useState<Record<string, number>>({});
  const [finalSubmitted, setFinalSubmitted] = useState(false);
  const finalRight = finalItems.filter((c) => finalAnswers[c.id] === c.correct).length;
  const finalPct = Math.round((finalRight / finalItems.length) * 100);

  const submitFinal = useCallback(() => {
    setFinalSubmitted(true);
    const result = {
      scorePct: finalPct,
      passed: finalPct >= FINAL_STRONG_PCT,
      at: Date.now(),
      dimensions: chSubmitted
        ? Object.fromEntries((Object.keys(challenge.dims) as Dim[]).map((d) => [d, challenge.dims[d].ok]))
        : undefined,
    };
    onFinalSubmitted?.();
    // Merged into the CURRENT stored state (not a copy loaded at mount), so
    // the checks answered on this screen survive the final's write.
    void updateAmpProgress((s) => {
      s.final = result;
      if (!s.bestFinal || result.scorePct > s.bestFinal.scorePct) s.bestFinal = result;
    }).then((s) => {
      setUnreadable(isAmpProgressUnreadable(s));
      setProgress({ ...s });
    });
  }, [finalPct, chSubmitted, challenge, onFinalSubmitted]);

  const retakeFinal = () => {
    setFinalSeed(Date.now());
    setFinalAnswers({});
    setFinalSubmitted(false);
  };

  /* completion summary data */
  const summary = useMemo(() => {
    const mods = AMP_MODULES.map((m) => ({ ...m, done: !!progress?.modules[m.id]?.done }));
    const mastered: string[] = [];
    const review: { q: string; moduleId: AmpModuleId }[] = [];
    for (const c of AMP_CHECKS) {
      const r = progress?.modules[c.moduleId]?.checks[c.id];
      if (r === true) mastered.push(c.q);
      else if (r === false) review.push({ q: c.q, moduleId: c.moduleId });
    }
    // Items missed on the final just taken belong on the review list too.
    if (finalSubmitted) {
      for (const c of finalItems) {
        if (finalAnswers[c.id] !== c.correct && !review.some((r) => r.q === c.q)) review.push({ q: c.q, moduleId: c.moduleId });
      }
    }
    return { mods, mastered, review };
  }, [progress, finalSubmitted, finalItems, finalAnswers]);

  const finalDone = Object.keys(finalAnswers).length;

  // The challenge rig's setup choices — a GROUP tray on the dock (mode,
  // supply, load, ventilation are four selectors; the strip holds five keys).
  // Every one of them changes the picture, the fault word or the heat.
  const unsubmit = () => setChSubmitted(false);
  const chSetup = () => (
    <View style={{ gap: 10 }}>
      <SegRow<'stereo' | 'bridge'> label="Operating mode" options={[{ key: 'stereo', label: 'Stereo' }, { key: 'bridge', label: 'Bridge' }]} value={chMode} onChange={(v) => { setChMode(v); unsubmit(); }} />
      <SegRow<'healthy' | 'sagging'> label="Supply condition" options={[{ key: 'healthy', label: 'Healthy' }, { key: 'sagging', label: 'Sagging (weak AC power)' }]} value={chSupply} onChange={(v) => { setChSupply(v); unsubmit(); }} />
      <SegRow<8 | 4 | 2> label="Speaker load (nominal)" options={[{ key: 8, label: '8 Ω' }, { key: 4, label: '4 Ω' }, { key: 2, label: '2 Ω' }]} value={chLoad} onChange={(v) => { setChLoad(v); unsubmit(); }} />
      <SegRow<'clear' | 'blocked'> label="Ventilation" options={[{ key: 'clear', label: 'Clear' }, { key: 'blocked', label: 'Blocked' }]} value={chVent} onChange={(v) => { setChVent(v); unsubmit(); }} />
    </View>
  );
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const faultWord = challenge.rig.primary ? FAULT_SHORT[challenge.rig.primary] : 'NONE';

  const diagPic: RigPicture = {
    input: diagInput,
    output: diagWave.out,
    clipAt: diagWave.clipAt,
    nominalRailAt: diagWave.nominalRailAt,
    extraOut: diagPick ? diagWave.extra : undefined,
    outputTitle: 'OUTPUT — what is this amplifier doing?',
    supplyFlow: 0,
    heat: 0,
    a11ySummary: 'Diagnosis waveform. Identify the condition from the output shape relative to the rail lines.',
  };
  const chPic: RigPicture = {
    input: chInput,
    output: chOutput,
    clipAt: challenge.railLimit,
    nominalRailAt: chSupply === 'sagging' ? 1 : undefined,
    supplyFlow: challenge.rig.currentDemand,
    heat: challenge.rig.thermal,
    speaker: true,
    faulted: challenge.rig.primary != null,
    // Mode, load and vent leave the wave alone, so the stage says it instead.
    stageStatus: true,
    faultTag: faultWord,
    a11ySummary: `System challenge. Output ${Math.round(challenge.outLevel * 100)} percent of full. ${challenge.rig.primary ? `Fault: ${FAULT_COPY[challenge.rig.primary].title.toLowerCase()}.` : 'No fault.'} Current demand ${Math.round(challenge.rig.currentDemand * 100)} percent. Relative heat ${Math.round(challenge.rig.thermal * 100)} percent.`,
  };

  return (
    <AmpModuleSteps
      steps={[
        {
          key: 'diagnose',
          title: 'Diagnosis',
          kind: 'rack',
          rack: {
            rig: diagPic,
            badge: 'Simplified pictures — read the output against the rail lines',
            // No supply / heat cells here: for a diagnosis they would be
            // decoys, not information.
            bezel: [
              // Position only, never "N of total" (owner's decision 2, phase 3).
              { k: 'PICTURE', v: `${diagIdx + 1}`, tint: colors.textSecondary },
              { k: 'SCORE', v: `${diagScore.right} right`, tint: diagScore.total && diagScore.right === diagScore.total ? colors.green : AMP_COLORS.supply },
              { k: 'READING', v: diagPick ? (diagRight ? 'RIGHT' : 'WRONG') : '—', tint: diagPick ? (diagRight ? colors.green : colors.red) : colors.textSub },
            ],
            params: [],
            initialParam: '',
          },
          well: (
            <>
              <Body>Everything so far was practice. Now use it: read waveforms, choose amplifiers, bust some myths, set up a system, and take the final assessment.</Body>

              {/* ── 1 waveform diagnosis ── */}
              <SectionTitle>1 · WAVEFORM DIAGNOSIS · PICTURE {diagIdx + 1}</SectionTitle>
              <Body>Read the output against the rail lines. Some pictures have two correct readings, and either one counts as right.</Body>
              <View style={{ gap: 6 }}>
                {WAVE_KINDS.map((k) => {
                  const isAnswer = diagPick != null && (k.key === diagKind || (diagRight && k.key === diagPick));
                  const isWrong = diagPick === k.key && !diagRight;
                  return (
                    <Pressable
                      key={k.key}
                      disabled={diagPick != null}
                      onPress={() => {
                        // One scored pick per waveform (bug hunt 2026-09-30 day): a
                        // same-frame double tap lands before `disabled` re-renders and
                        // counted the waveform twice ("5 of 4").
                        if (diagScoredRef.current === diagIdx) return;
                        diagScoredRef.current = diagIdx;
                        setDiagPick(k.key);
                        setDiagScore((s) => ({ right: s.right + (diagAccepted.includes(k.key) ? 1 : 0), total: s.total + 1 }));
                      }}
                      style={[styles.opt, isAnswer && styles.optRight, isWrong && styles.optWrong]}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: diagPick != null }}
                      aria-disabled={diagPick != null}
                      accessibilityLabel={k.label}
                    >
                      <Text style={[styles.optText, isAnswer && { color: colors.green }, isWrong && { color: colors.red }]}>{k.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {diagPick ? (
                <Card tone="accent">
                  <Text style={[styles.verdict, { color: diagRight ? colors.green : colors.gold }]}>
                    {diagPick === diagKind
                      ? '✓ CORRECT'
                      : diagRight
                        ? `✓ ALSO CORRECT — ${waveKind(diagPick).label.toUpperCase()} AND ${waveKind(diagKind).label.toUpperCase()} ARE THE SAME PICTURE HERE`
                        : `NOT QUITE — THIS IS ${waveKind(diagKind).label.toUpperCase()}`}
                  </Text>
                  <Body>Evidence: {waveKind(diagKind).evidence}</Body>
                  {diagIdx < DIAG_ORDER.length - 1 ? (
                    <Pressable style={styles.nextBtn} onPress={() => { setDiagIdx(diagIdx + 1); setDiagPick(null); }} accessibilityRole="button" accessibilityLabel="Next waveform">
                      <Text style={styles.nextText}>NEXT WAVEFORM ›</Text>
                    </Pressable>
                  ) : (
                    <>
                      <Text style={styles.score}>Diagnosis round: {diagScore.right} right, {diagScore.total - diagScore.right} missed — {diagScore.right >= DIAG_PASS ? 'you can tell these faults apart by their waveform shape.' : 'revisit Modules 3, 5 and 6 for the ones that fooled you.'}</Text>
                      <Pressable style={styles.nextBtn} onPress={() => { diagScoredRef.current = -1; setDiagIdx(0); setDiagPick(null); setDiagScore({ right: 0, total: 0 }); }} accessibilityRole="button" accessibilityLabel="Repeat the diagnosis round">
                        <Text style={styles.nextText}>REPEAT THE ROUND ›</Text>
                      </Pressable>
                    </>
                  )}
                </Card>
              ) : null}
            </>
          ),
        },
        {
          key: 'choose',
          title: 'Choices & myths',
          kind: 'read',
          body: (
            <>
              {/* ── 2 application selection ── */}
              <SectionTitle>2 · CHOOSE AN AMPLIFIER · JOB {appIdx + 1}</SectionTitle>
              <Card>
                <Text style={styles.appTitle}>{app.title}</Text>
                <Body>{app.brief}</Body>
              </Card>
              <SegRow<AppClassChoice>
                options={APP_CHOICES.map((c) => ({ key: c.key, label: c.label }))}
                value={appPick ?? ('' as AppClassChoice)}
                onChange={(v) => setAppPick(v)}
              />
              {appPick ? (
                <Card tone="accent">
                  <Text style={[styles.verdict, { color: app.accepted.includes(appPick) ? colors.green : colors.gold }]}>
                    {app.accepted.includes(appPick) ? '✓ DEFENSIBLE CHOICE' : 'HARD TO DEFEND HERE'}
                  </Text>
                  <Body>{app.accepted.includes(appPick) ? app.reasoning[appPick] : app.rejected[appPick]}</Body>
                  {app.accepted.length > 1 ? (
                    <Text style={styles.note}>{app.accepted.includes(appPick) ? 'Also defensible' : 'Defensible here'}: {app.accepted.filter((a) => a !== appPick).map((a) => APP_CHOICES.find((c) => c.key === a)!.label).join(', ') || '—'}.</Text>
                  ) : null}
                  {appIdx < APP_SCENARIOS.length - 1 ? (
                    <Pressable style={styles.nextBtn} onPress={() => { setAppIdx(appIdx + 1); setAppPick(null); }} accessibilityRole="button" accessibilityLabel="Next scenario">
                      <Text style={styles.nextText}>NEXT SCENARIO ›</Text>
                    </Pressable>
                  ) : (
                    <Text style={styles.score}>Selection round complete. Notice how often more than one class was defensible — the job decides, not the class letter.</Text>
                  )}
                </Card>
              ) : null}

              {/* ── 3 myth review ── */}
              <SectionTitle>3 · MYTH REVIEW · MYTH {mythIdx + 1}</SectionTitle>
              <Card>
                <Text style={styles.mythStatement}>“{myth.statement}”</Text>
              </Card>
              <SegRow<'true' | 'false' | 'depends'>
                options={[
                  { key: 'true', label: 'True' },
                  { key: 'false', label: 'False' },
                  { key: 'depends', label: 'It depends' },
                ]}
                value={mythPick ?? ('' as 'true')}
                onChange={setMythPick}
              />
              {mythPick ? (
                <Card tone="accent">
                  <Text style={[styles.verdict, { color: mythPick === myth.verdict ? colors.green : colors.gold }]}>
                    {mythPick === myth.verdict ? '✓ RIGHT' : `THE ANSWER IS: ${myth.verdict === 'false' ? 'FALSE' : 'IT DEPENDS'}`}
                  </Text>
                  <Body>{myth.correction} {myth.detail}</Body>
                  {mythIdx < MYTH_REVIEW_IDS.length - 1 ? (
                    <Pressable style={styles.nextBtn} onPress={() => { setMythIdx(mythIdx + 1); setMythPick(null); }} accessibilityRole="button" accessibilityLabel="Next statement">
                      <Text style={styles.nextText}>NEXT STATEMENT ›</Text>
                    </Pressable>
                  ) : null}
                </Card>
              ) : null}
            </>
          ),
        },
        {
          key: 'challenge',
          title: 'System challenge',
          kind: 'rack',
          rack: {
            rig: chPic,
            bezel: [
              { k: 'OUTPUT', v: pct(challenge.outLevel), tint: levelColor(challenge.outLevel) },
              { k: 'FAULT', v: faultWord, tint: challenge.rig.primary ? colors.red : colors.green },
              ...rigStatusBezel(chPic, ['heat', 'load']),
              { k: 'SCORE', v: chSubmitted ? `${challenge.passed} / 6` : '—', tint: chSubmitted ? (challenge.passed === 6 ? colors.green : colors.gold) : colors.textSub },
            ],
            params: [
              faderParam({ id: 'src', label: 'SOURCE', value: chSource, min: 0, max: 1, step: 0.01, format: pct, onChange: (v) => { setChSource(v); unsubmit(); }, level: true }),
              faderParam({ id: 'mix', label: 'MIXER', value: chMixer, min: 0, max: 1, step: 0.01, format: pct, onChange: (v) => { setChMixer(v); unsubmit(); }, level: true }),
              faderParam({ id: 'amp', label: 'AMP IN', value: chAmp, min: 0, max: 1, step: 0.01, format: pct, onChange: (v) => { setChAmp(v); unsubmit(); }, level: true }),
              { kind: 'group', id: 'setup', label: 'SETUP', valueLabel: `${chMode === 'bridge' ? 'BR' : 'ST'}·${chLoad}Ω`, render: chSetup },
            ],
            initialParam: 'src',
            // Three faders + the setup tray + RUN: five keys.
            transport: 'run',
          },
          well: (
            <>
              {/* ── 4 final system challenge ── */}
              <SectionTitle>4 · FINAL SYSTEM CHALLENGE</SectionTitle>
              <Body>
                This rig arrives misconfigured. Bring it to a clean output between 50% and 85% of full, within load limits, with correct connections and no thermal or protection faults. The amplifier needs a load of at least 4 Ω per channel in stereo and
                8 Ω bridged. Score it as often as you like — every area that fails tells you what to change.
              </Body>
              <Text style={styles.note}>SOURCE, MIXER and AMP IN are the faders below the display; mode, supply, load and ventilation are under SETUP.</Text>
              <FaultBanner primary={challenge.rig.primary} secondary={challenge.rig.secondary} />
              <Pressable style={styles.checkBtn} onPress={() => setChSubmitted(true)} accessibilityRole="button" accessibilityLabel="Score my configuration">
                <Text style={styles.checkBtnText}>SCORE THIS CONFIGURATION</Text>
              </Pressable>
              {chSubmitted ? (
                <Card tone="accent">
                  <Text style={[styles.verdict, { color: challenge.passed === 6 ? colors.green : colors.gold }]}>
                    {challenge.passed === 6 ? 'EVERY AREA PASSES — SYSTEM READY' : `${6 - challenge.passed} AREA${6 - challenge.passed === 1 ? ' STILL FAILS' : 'S STILL FAIL'}`}
                  </Text>
                  {(Object.keys(challenge.dims) as Dim[]).map((d) => (
                    <View key={d} style={styles.dimRow}>
                      <Text style={[styles.dimMark, { color: challenge.dims[d].ok ? colors.green : colors.red }]}>{challenge.dims[d].ok ? '✓' : '✗'}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.dimLabel}>{DIM_LABEL[d]}</Text>
                        <Text style={styles.dimWhy}>{challenge.dims[d].why}</Text>
                      </View>
                    </View>
                  ))}
                </Card>
              ) : null}
            </>
          ),
        },
        {
          key: 'final',
          title: 'Final & summary',
          kind: 'read',
          body: (
            <>
              {/* ── 5 final assessment ── */}
              <SectionTitle>5 · FINAL ASSESSMENT ({FINAL_ITEMS} ITEMS)</SectionTitle>
              <HonestyBadge label="Drawn from a larger pool — a retake draws a different set" />
              {finalItems.map((c, i) => {
                const picked = finalAnswers[c.id];
                return (
                  <Card key={c.id} tone="accent">
                    <Text style={styles.qNum}>{i + 1}.</Text>
                    <Text style={styles.q}>{c.q}</Text>
                    <View style={{ gap: 6 }}>
                      {(finalOrder[c.id] ?? c.options.map((_, oi) => oi)).map((oi) => {
                        const o = c.options[oi];
                        const isRight = finalSubmitted && oi === c.correct;
                        const isWrongPick = finalSubmitted && picked === oi && oi !== c.correct;
                        return (
                          <Pressable
                            key={oi}
                            disabled={finalSubmitted}
                            onPress={() => setFinalAnswers((prev) => ({ ...prev, [c.id]: oi }))}
                            style={[styles.opt, picked === oi && !finalSubmitted && styles.optPicked, isRight && styles.optRight, isWrongPick && styles.optWrong]}
                            accessibilityRole="button"
                            accessibilityState={{ selected: picked === oi, disabled: finalSubmitted }}
                            aria-pressed={picked === oi}
                            aria-disabled={finalSubmitted}
                            accessibilityLabel={o}
                          >
                            <Text style={[styles.optText, isRight && { color: colors.green }, isWrongPick && { color: colors.red }]}>{o}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {finalSubmitted ? <Text style={[styles.explain, { color: picked === c.correct ? colors.green : colors.gold }]}>{c.explain}</Text> : null}
                  </Card>
                );
              })}
              {!finalSubmitted ? (
                <>
                  <Pressable
                    style={[styles.checkBtn, finalDone < finalItems.length && { opacity: 0.45 }]}
                    disabled={finalDone < finalItems.length}
                    onPress={submitFinal}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: finalDone < finalItems.length }}
                    aria-disabled={finalDone < finalItems.length}
                    accessibilityLabel={finalDone < finalItems.length ? 'Answer every item to submit' : 'Submit the final assessment'}
                  >
                    <Text style={styles.checkBtnText}>SUBMIT FINAL</Text>
                  </Pressable>
                  {finalDone < finalItems.length ? (
                    <Text style={styles.note}>Answer all {finalItems.length} items to submit ({finalDone} done).</Text>
                  ) : null}
                </>
              ) : (
                <Card>
                  <Text style={[styles.bigScore, { color: finalPct >= FINAL_STRONG_PCT ? colors.green : colors.gold }]}>{finalPct}%</Text>
                  <Body>
                    {finalPct >= 90 ? 'Outstanding work.' : finalPct >= FINAL_STRONG_PCT ? 'Strong round.' : finalPct >= 50 ? 'Good progress.' : 'Keep going.'}{' '}
                    {finalRight} correct, {finalItems.length - finalRight} missed.
                  </Body>
                  <Pressable style={styles.nextBtn} onPress={retakeFinal} accessibilityRole="button" accessibilityLabel="Retake with a different set">
                    <Text style={styles.nextText}>REPEAT WITH A NEW SET ›</Text>
                  </Pressable>
                </Card>
              )}

              {/* ── 6 completion summary ── */}
              <SectionTitle>6 · COMPLETION SUMMARY</SectionTitle>
              <Card>
                {/* Unreadable: the shared note stands for the record — the
                    modules stay listed to open, with no ✓ / ○ claim. */}
                {unreadable ? <ProgressUnreadableNote /> : null}
                <Text style={styles.sumLabel}>MODULES</Text>
                {summary.mods.map((m) => (
                  <Pressable key={m.id} onPress={() => openModule(m.id)} style={styles.sumRow} accessibilityRole="button" accessibilityLabel={`Open module ${m.num}, ${m.title}`}>
                    <Text style={[styles.sumMark, { color: m.done && !unreadable ? colors.green : colors.textMuted }]}>{unreadable ? '·' : m.done ? '✓' : '○'}</Text>
                    <Text style={styles.sumText}>{m.num}. {m.title}</Text>
                    <Text style={styles.sumLink}>open ›</Text>
                  </Pressable>
                ))}
                {unreadable ? null : (
                <>
                <Text style={styles.sumLabel}>RIGHT ON THE FIRST PICK · {summary.mastered.length}</Text>
                {summary.mastered.slice(0, 6).map((q) => (
                  <Text key={q} style={styles.sumSmall}>✓ {q}</Text>
                ))}
                {summary.mastered.length > 6 ? <Text style={styles.sumSmall}>…and {summary.mastered.length - 6} more</Text> : null}
                <Text style={styles.sumLabel}>NEEDS REVIEW · {summary.review.length}</Text>
                {summary.review.length === 0 ? (
                  <Text style={styles.sumSmall}>
                    {notKept
                      ? `Answers from the other modules are not kept here, so none are listed${finalSubmitted ? '. You got every answer right on the final you just took' : ''}.`
                      : `Nothing flagged — every module check you answered was right on the first pick${finalSubmitted ? ', and you got every answer right on the final' : ''}.`}
                  </Text>
                ) : null}
                {summary.review.map((r) => (
                  <Pressable key={r.q} onPress={() => openModule(r.moduleId)} style={styles.sumRow} accessibilityRole="button" accessibilityLabel={`Review in module: ${r.q}`}>
                    <Text style={[styles.sumSmall, { color: colors.gold, flex: 1 }]}>↺ {r.q}</Text>
                  </Pressable>
                ))}
                <Text style={styles.sumLabel}>FINAL</Text>
                <Text style={styles.sumText}>
                  {progress?.final ? `Latest ${Math.round(progress.final.scorePct)}% · best ${Math.round((progress.bestFinal ?? progress.final).scorePct)}%` : 'Not submitted yet'}
                </Text>
                </>
                )}
              </Card>
            </>
          ),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  opt: { minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.hairline, justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#101013' },
  optPicked: { borderColor: colors.cyan },
  optRight: { borderColor: colors.green, backgroundColor: '#0f2416' },
  optWrong: { borderColor: colors.red, backgroundColor: '#241012' },
  optText: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5 },
  verdict: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.5 },
  nextBtn: { marginTop: 6, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.green, alignItems: 'center', justifyContent: 'center', backgroundColor: '#173021' },
  nextText: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.5 },
  score: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 13.5, marginTop: 4 },
  appTitle: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 15 },
  note: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  mythStatement: { color: colors.textPrimary, fontFamily: fonts.barlowMediumItalic, fontSize: 15 },
  checkBtn: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.green, backgroundColor: '#173021', alignItems: 'center', justifyContent: 'center' },
  checkBtnText: { color: colors.green, fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.5 },
  dimRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  dimMark: { fontFamily: fonts.oswaldSemiBold, fontSize: 16, width: 18 },
  dimLabel: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 13.5 },
  dimWhy: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  qNum: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1 },
  q: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14, lineHeight: 19 },
  explain: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  bigScore: { fontFamily: fonts.oswaldSemiBold, fontSize: 34 },
  sumLabel: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 2, marginTop: 8 },
  sumRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  sumMark: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, width: 16 },
  sumText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 13.5 },
  sumLink: { color: colors.cyanBright, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1 },
  sumSmall: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
