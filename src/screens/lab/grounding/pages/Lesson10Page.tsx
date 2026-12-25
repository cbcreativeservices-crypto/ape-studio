/**
 * Lesson 10 — Recognizing hum, buzz and interference (Grounding & Electrical
 * Fundamentals, Phase 4, page group B). A Rack Unit page (PageDef `rack`),
 * built like the approved Lesson 1 pilot:
 *
 *   STAGE  the waveform over the spectrum (low end 0–300 Hz linear, full
 *          range 20 Hz–20 kHz log) with its KEY (art/humScope/scene.tsx),
 *          pinned; every trace is a seeded synthesized buffer and its FFT
 *          (engine/hum.ts: 1 s at 48 kHz → 1 Hz bins). The bezel's read-only
 *          readouts SHOWING, MAIN PEAK and REGION. FULL SCREEN on.
 *   WELL   the WRITTEN SYMPTOM (always shown: the lesson's own words for the
 *          sound) and the written peak list (the spectrum in words), the
 *          reading, TRY IT, three QUICK CHECKS (scored by choice id; never
 *          locking), the takeaway, the glossary's words, MORE DETAIL (closed).
 *   DOCK   SOUND (the lesson's nine sounds), REGION (60 Hz / 50 Hz), A / B,
 *          and LISTEN (Phase 5, owner "Start Phase 5", 2026-11-29): a tap
 *          plays the chosen example once (audio/humPlayer.ts: the gate, the
 *          fence, the ceiling, the stop hooks), a second tap stops it.
 *          Nothing plays on opening, on a question, or on a SOUND / REGION /
 *          A-B change (a change only STOPS). The written symptom and the
 *          spectrum carry the whole lesson without sound; a refused gate
 *          says so in one line (SOUND_OFF_NOTE) and never locks progress.
 *
 * Every word the learner reads about a sound comes from data/lesson10.ts;
 * the page adds the chrome and the peak list. Progress: the page marks itself
 * done (PagedLab manualDone) once every quick check is right AND SOUND has
 * once been set to “Transformer hum in the room” with A / B on “B · noisy”,
 * the state the guide asks for last (owner answers D1 + D5, 2026-12-15;
 * handsOnGoal.ts). It is read on the picture, so it works with the sound off.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { colors } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_10 } from '../data/lesson10';
import type { Interaction, SimState } from '../labTypes';
import { REGION_SOUNDS, fmtHz, humAnalysis, humRecipe } from '../engine/hum';
import { runSoon, type SoonHandle } from '../../../../lib/afterInteractions';
import { useLatchedPress } from '../../../../lib/latch';
import { useHumPlayer } from '../audio/humPlayer';
import { HumScopeStage, type HumStageState } from '../art/humScope/scene';
import { SOUND_IDS, SOUND_SHORT, START, peakList, type AB, type Region, type SoundId } from '../art/humScope/model';
import { LessonEnd, LessonReading, NowBox, TryIt, partStyles } from './groupBParts';
import { GROUNDING_WALKS } from './groundingGuides';
import { goalLine } from './handsOnGoal';
import { useGoalReached } from './useGoalReached';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = LESSON_10;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'sound' | 'region' | 'ab' | 'listen', Sim['controls'][number]>;
const WALK = GROUNDING_WALKS[10];

/** The one line the page says when the audio gate is declined (sound stays
 *  off; nothing is locked). */
export const SOUND_OFF_NOTE = 'Sound is off. The written symptom and the spectrum give the same information as the sound.';
/** The one line the page says when an example could not load. */
export const SOUND_FAILED_NOTE = 'This sound could not play. The written symptom and the spectrum give the same information as the sound.';

/** The one sentence the stage says about itself (charter §12). */
const MODEL_NOTE = 'Sounds made in the app, not recordings; a spectrum is evidence, never a diagnosis.';

function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(290, Math.min(360, Math.round(winH * 0.42)));
}

/** The states to analyze ahead of a tap (each is a 1 s buffer + its FFT,
 *  computed once and kept): the walk's sounds first, then the rest, the 50 Hz
 *  versions of the power-line sounds, and A. */
const PREWARM: readonly [SoundId, Region, AB][] = [
  ...(['mains_hum', 'ripple', 'buzz', 'transformer_acoustic', 'whine', 'rf', 'hiss', 'crackle'] as SoundId[]).map((s) => [s, 60, 'b'] as [SoundId, Region, AB]),
  ...REGION_SOUNDS.map((s) => [s, 50, 'b'] as [SoundId, Region, AB]),
  ['clean', 60, 'a'],
];

const asSound = (v: unknown): SoundId | null => (typeof v === 'string' && (SOUND_IDS as readonly string[]).includes(v) ? (v as SoundId) : null);
const asRegion = (v: unknown): Region => (v === 50 || v === '50' ? 50 : 60);

export function Lesson10Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [sound, setSound] = useState<SoundId>(START.sound);
  const [region, setRegion] = useState<Region>(START.region);
  const [ab, setAb] = useState<AB>(START.ab);
  // Every pick is a change the guide sees: picking the option that is already selected reported none, so a step
  // that asked for it could not finish (audit pass 2, G2-001). `picks` counts the picks.
  const [picks, setPicks] = useState(0);
  const bump = () => setPicks((n) => n + 1);
  const { height: winH } = useWindowDimensions();
  const st = STATE[sound];
  const hum = useHumPlayer();
  const listenOn = hum.playing || hum.pending;
  // LISTEN is the ONLY way a sound starts (a press; latched while its gate
  // ask and load are in flight). A second tap stops it.
  const startListen = useLatchedPress(() => hum.play(sound, region, ab));

  // A SOUND / REGION / A-B change only ever STOPS the example (never plays):
  // the next LISTEN press plays the new state.
  const { stop: stopHum } = hum;
  const heard = `${sound}|${region}|${ab}`;
  const heardRef = useRef(heard);
  useEffect(() => {
    if (heardRef.current === heard) return;
    heardRef.current = heard;
    stopHum();
  }, [heard, stopHum]);

  // Pre-warm the other states one at a time, off the render path, when the
  // phone is idle (runSoon with an idle timeout), so a tap draws at once.
  useEffect(() => {
    let i = 0;
    let h: SoonHandle | null = null;
    const step = () => {
      const next = PREWARM[i++];
      if (!next) return;
      humAnalysis(next[0], next[1], next[2]);
      h = runSoon(step, { idleTimeoutMs: 400 });
    };
    h = runSoon(step, { idleTimeoutMs: 800 });
    return () => h?.cancel();
  }, []);
  const recipe = humRecipe(sound, region);
  const noNoise = sound === 'clean';

  // The written symptom follows A / B: on A the display shows the clean program, so the words are the clean
  // program's own, never the picked noise's (audit pass 2 again, G2-C-001).
  const onGlass = ab === 'a' ? (STATE.clean ?? st) : st;

  const stageState: HumStageState = { sound, region, ab, soundLabel: st?.label ?? sound, symptom: onGlass?.caption ?? '', keyItems: L.figure.key };

  // ── readouts (read-only bezel) ─────────────────────────────────────────
  const main = ab === 'a' ? 'NONE' : recipe.main ? fmtHz(recipe.main.hz) : recipe.broadband ? 'BROADBAND' : 'NONE';
  const bezel: BezelItem[] = [
    // With SOUND on Clean program no noise is added, so B is never called noisy (audit pass 2, G2-013).
    { k: 'SHOWING', v: ab === 'a' ? 'A · CLEAN' : noNoise ? 'B · NO NOISE' : 'B · NOISY', vA11y: ab === 'a' ? 'Showing A, the clean program' : noNoise ? 'Showing B, the program with no noise picked' : `Showing B, the program plus ${(st?.label ?? '').toLowerCase()}`, caption: 'which signal' },
    {
      k: 'MAIN PEAK',
      kNarrow: 'PEAK',
      v: main,
      sub: ab === 'b' && recipe.main && recipe.main.kind === 'power' ? 'power line' : ab === 'b' && recipe.main?.kind === 'ripple' ? 'ripple' : undefined,
      vA11y: `Main noise peak: ${main === 'NONE' ? 'none' : main}`,
      tint: main === 'NONE' ? colors.textSub : colors.amber,
      flex: 1.2,
      caption: 'loudest noise',
    },
    { k: 'REGION', v: `${region} Hz`, sub: region === 60 ? 'US' : undefined, vA11y: `Region: ${region} hertz power`, caption: 'power line' },
  ];

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'sound',
      label: CTL.sound.label,
      valueLabel: SOUND_SHORT[sound],
      valueA11y: st?.label,
      options: SOUND_IDS.map((s) => ({ id: s, label: STATE[s]?.label ?? s, blurb: STATE[s]?.caption })),
      selectedId: sound,
      onSelect: (id) => {
        const s = asSound(id);
        if (s) setSound(s);
        bump();
      },
      sticky: true,
    },
    {
      kind: 'options',
      id: 'region',
      label: CTL.region.label,
      valueLabel: `${region} Hz`,
      options: [
        { id: '60', label: '60 Hz (US)', blurb: 'Lights the 60 and 120 Hz pair: US 120 V / 60 Hz power.' },
        { id: '50', label: '50 Hz', blurb: 'Lights the 50 and 100 Hz pair: 230 V / 50 Hz power in many other regions.' },
      ],
      selectedId: String(region),
      onSelect: (id) => (bump(), setRegion(asRegion(id))),
      sticky: true,
    },
    {
      kind: 'options',
      id: 'ab',
      label: CTL.ab.label,
      valueLabel: ab === 'a' ? 'A CLEAN' : noNoise ? 'B NO NOISE' : 'B NOISY',
      valueA11y: ab === 'a' ? 'A, the clean program' : noNoise ? 'B, the clean program with no noise picked' : 'B, the clean program plus the chosen noise',
      options: [
        { id: 'a', label: 'A · clean', blurb: 'A is the clean program alone.' },
        { id: 'b', label: 'B · noisy', blurb: 'B adds the chosen noise to the clean program.' },
      ],
      selectedId: ab,
      onSelect: (id) => (bump(), setAb(id === 'a' ? 'a' : 'b')),
      sticky: true,
    },
    { kind: 'toggle', id: 'listen', label: CTL.listen.label, value: listenOn, onToggle: () => (listenOn ? hum.stop() : startListen()) },
  ];

  // ── the walkthrough's view of this page (control ids from the data; region a number)
  const walkState = useWalkState({ sound, region, ab, listen: listenOn ? 'on' : 'off', picks });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      sound: {
        set: (v) => {
          const s = asSound(v);
          if (s) setSound(s);
        },
      },
      region: { set: (v) => setRegion(asRegion(v)) },
      ab: { set: (v) => setAb(v === 'a' ? 'a' : 'b') },
      // LISTEN gets no setter: a sound is always the learner's own press.
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };
  // The hands-on part of "done" (owner answers D1 + D5): the state the guide asks for last, reached once.
  const goalReached = useGoalReached(WALK, walkState);

  const shown: SimState[] = onGlass ? [onGlass] : [];
  const peaks = peakList(sound, region, ab);

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <HumScopeStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel,
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l10',
        }}
        params={params}
        initialParam="sound"
      >
        <View style={partStyles.well}>
          {hum.declined || hum.failed ? (
            <Text style={partStyles.small} accessibilityRole="alert">
              {hum.declined ? SOUND_OFF_NOTE : SOUND_FAILED_NOTE}
            </Text>
          ) : null}
          <WalkAnchor id="ge.10.symptom">
            <NowBox
              shown={shown}
              extra={
                <View>
                  <Text style={partStyles.listHead}>{`PEAK LIST · ${ab === 'a' ? 'A' : 'B'} · ${region} Hz REGION`}</Text>
                  {peaks.map((line) => (
                    <Text key={line} style={partStyles.listItem}>
                      {`• ${line}`}
                    </Text>
                  ))}
                </View>
              }
            />
          </WalkAnchor>

          <LessonReading lesson={L} />

          <TryIt intro={SIM.intro} rows={SIM.controls.map((c) => ({ name: c.range ? `${c.label} · ${c.range}` : c.label, note: c.note }))} />

          <LessonEnd lesson={L} ctx={ctx} checksAnchor="ge.10.checks" goalReached={goalReached} goalLeft={goalReached || ctx.isDone ? null : goalLine(WALK, walkState)} />
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}
