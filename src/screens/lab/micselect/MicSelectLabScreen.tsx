/**
 * MicSelectLabScreen — Microphone Selection Lab (owner spec 2026-08-12).
 * "Types, Characteristics & Applications" — a SELECTION lab: the learner
 * finishes able to read an unfamiliar mic's characteristics, weigh the
 * application, and make a DEFENSIBLE choice. Deliberately not a physics lab
 * and not a technique lab (that material lives in the other mic labs).
 *
 * Shape: 9 short lessons + the Choose-the-Microphone challenge + an optional
 * Build-Your-Mic-Locker exercise, as a stepped progression on the SHARED
 * lab navigation (kit/LabNavBar, owner 2026-09-30: one strip, CONTENTS from
 * the readout, FINISH › opens the what's-left end screen; freely open,
 * nothing graded server-side). No audio, no engine — works on every build.
 *
 * Step position persists device-locally (ape:micSelStep); no-account
 * (anonymous) users always start at step 1 and never resume (owner
 * 2026-08-12 guest rule — same as Foundations).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canvas, Line as SkLine, Path as SkPath, Skia, vec } from '@shopify/react-native-skia';
import { GlassButton } from '../../../components/GlassButton';
import { useEntitlement } from '../../../features/commercial/EntitlementProvider';
import { markLabVisit, useLabVisits, useLabVisitsUnreadable } from '../../../features/lab/labVisits';
import { createLocalStore } from '../../../features/storage/localStore';
import { LabEndScreen } from '../kit/LabEndScreen';
import { LabHeader, LabNavBar, LabNavProvider, LabNextButton, LabNounProvider, useLabNav } from '../kit/LabNavBar';
import { colors, fonts } from '../../../theme/tokens';
import { MicCheck } from './micCheck';
import { MicPhotoLightbox, MicVisual } from './micArt';
import { PolarStage } from './polarStage';
// Screen Guide (2026-10-31): "this screen, explained" per step + the end screen.
import { ScreenGuideHost } from '../../../features/lab/screenGuide';
import { micSelScreenGuide } from './micSelectScreenGuides';
import {
  CHALLENGE_BASE,
  CHALLENGE_FACTORS,
  CHALLENGE_LESSON,
  CHALLENGE_MICS,
  CHALLENGE_VARIANTS,
  CHAR_GROUPS,
  CHAR_INTRO,
  CHARACTERISTICS,
  CLASS_NOTE,
  MIC_CLASS_NAMES,
  CURVE_LESSON,
  CURVES,
  ENV_LESSON,
  ENV_SCENARIOS,
  FORM_FACTORS,
  FORM_LESSON,
  JOB_FIT,
  JOB_GROUPS,
  JOBS_LESSON,
  LOCKER_JOBS,
  LOCKER_LESSON,
  LOCKER_MICS,
  LOCKER_SLOTS,
  MIC_PROFILES,
  MIC_TYPES,
  PATTERN_LESSON,
  PATTERN_REASONS,
  PATTERNS,
  polarR,
  POWER_CASES,
  POWER_NUANCE,
  SOURCE_TIERS,
  SPL_LESSON,
  SPL_MATCH,
  TYPES_TAP_LINE,
  type MicTypeCard,
  type PatternKey,
} from './micSelectData';
// Tablet (owner 2026-09-29): a page of rows/cards - capped at the card column
// and centred instead of stretching rows 990 pt wide. No-op on a phone.
import { cardColumn } from '../../../theme/readingColumn';
import { safeGoBack } from '../../../lib/safeGoBack';
import { LabUnderstandingBlock } from '../../../components/LabUnderstandingBlock';
import { useLabClearedUnits, useLabCompletionUnreadable } from '../../../features/lab/labCompletion';
import { UNDERSTANDING_UNIT, understandingFor } from '../../../features/lab/understanding';
import type { LabEndUnit } from '../kit/labEnd';
import { runSoon } from '../../../lib/afterInteractions';
import { revealDelta } from './reveal.ts';

const STEP_KEY = 'ape:micSelStep';
/** The resume point, on the shared safe store (pattern catalog 2026-10-02,
 *  wave 2): a read that THREW restores nothing and nothing is written over
 *  the stored place until a read succeeds (a step chosen meanwhile is written
 *  then); a read in flight across the account wipe lands nowhere. Stored as
 *  the bare number, as before. */
const stepStore = createLocalStore<number | null>({
  key: STEP_KEY,
  empty: () => null,
  parse: (p) => (typeof p === 'number' && Number.isInteger(p) && p >= 0 ? p : null),
  serialize: (n) => (n == null ? null : String(n)),
});

// ─────────────────────────────────────────────────────────────────────────────
// Small shared pieces

/**
 * WORK DONE (owner decision 1, 2026-11-14: "Done" = work done). A module
 * counts when its own goal is met, never when it is opened. Each module's
 * body reports its goal here; the host records it (labVisits, the same
 * store, so every module already counted stays counted).
 */
const GoalCtx = createContext<(key: string) => void>(() => {});
const useGoal = () => useContext(GoalCtx);
/** Calls the goal once `value` has taken `need` different values. */
function useSeenGoal(key: string, value: string | null, need: number) {
  const meet = useGoal();
  const seen = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (value == null) return;
    seen.current.add(value);
    if (seen.current.size >= need) meet(key);
  }, [value, key, need, meet]);
}
/** The goal each module asks for (the end screen's "still to do" line). */
export const MICSEL_GOALS: Readonly<Record<string, string>> = {
  types: 'open a second mic card, or compare two',
  chars: 'open three characteristic cards',
  patterns: 'pick a pattern and a reason that fits it',
  curves: 'answer its CHECK YOURSELF question',
  spl: 'try all three microphones against the sources',
  power: 'open all three power cases',
  form: 'read it to the end and press NEXT',
  env: 'open all three places (A, B and C)',
  jobs: 'answer its CHECK YOURSELF question',
  challenge: 'choose a mic and press CHECK MY REASONING',
  locker: 'cover all ten jobs',
};
/** Reading modules count on NEXT at their foot. */
const MICSEL_READING: ReadonlySet<string> = new Set(['form']);

/**
 * BRING THE CHANGED CARD INTO VIEW (beginner waves 2026-11-15, MS-02; owner:
 * "build waves 1 thru 3", D62 adoption plan). A mic photo, a characteristic
 * chip or CHECK MY REASONING changed a card below the fold with no scroll. A
 * <Reveal> around that card asks the lab's scroll to show it whenever `on`
 * changes (not when the module first opens) or, with `onMount`, as soon as it
 * appears. It only ever scrolls down, and only as far as needed (reveal.ts).
 */
const RevealCtx = createContext<(node: View | null) => void>(() => {});
function Reveal({ on, onMount = false, style, children }: { on: string | null; onMount?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const ref = useRef<View>(null);
  const reveal = useContext(RevealCtx);
  const first = useRef(true);
  useEffect(() => {
    const skip = first.current && !onMount;
    first.current = false;
    if (skip || on == null) return;
    // After this commit's layout, so the card is measured as it now is.
    const h = runSoon(() => reveal(ref.current));
    return () => h.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by what the card shows
  }, [on]);
  return (
    <View ref={ref} collapsable={false} style={style}>
      {children}
    </View>
  );
}

function LessonBanner({ text }: { text: string }) {
  return (
    <View style={styles.banner}>
      <Text style={styles.bannerText}>{text}</Text>
    </View>
  );
}

/** Mount-stable presentation shuffle (learning pass 2026-08-31): the correct
 *  challenge factors were rows 1-3 of a fixed list and the correct pattern
 *  reason was row 1 — top-clicking scored without reading. Permutation cached
 *  per array reference; correctness stays keyed by item, never position. */
const PERM = new WeakMap<readonly unknown[], number[]>();
function useShuffledRows<T>(arr: readonly T[]): T[] {
  return useMemo(() => {
    let idx = PERM.get(arr);
    if (!idx) {
      idx = arr.map((_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [idx[i], idx[j]] = [idx[j], idx[i]];
      }
      PERM.set(arr, idx);
    }
    return idx.map((i) => arr[i]);
  }, [arr]);
}

function Chip({ label, active, onPress, dim }: { label: string; active: boolean; onPress: () => void; dim?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 8, bottom: 8 }}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      style={[styles.chip, active && styles.chipActive, dim && { opacity: 0.55 }]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <Text style={styles.stars}>
      <Text style={{ color: colors.amber }}>{'★'.repeat(n)}</Text>
      <Text style={{ color: '#4a4b52' }}>{'☆'.repeat(5 - n)}</Text>
    </Text>
  );
}

function useWidth(): [number, (e: { nativeEvent: { layout: { width: number } } }) => void] {
  const [w, setW] = useState(0);
  return [w, (e) => setW(Math.round(e.nativeEvent.layout.width))];
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 1 — Types

function TypesStep() {
  const [sel, setSel] = useState<string | null>('dynamic');
  const [compare, setCompare] = useState(false);
  const [pair, setPair] = useState<string[]>([]);
  useSeenGoal('types', sel, 2);
  useSeenGoal('types', pair.length === 2 ? 'pair' : null, 1);

  const toggleCompare = () => {
    if (!compare) {
      setPair(sel ? [sel] : []);
      setCompare(true);
      return;
    }
    if (pair.length) setSel(pair[pair.length - 1]);
    setPair([]);
    setCompare(false);
  };
  const tap = (key: string) => {
    if (!compare) {
      setSel(key);
      return;
    }
    setPair((p) => (p.includes(key) ? p.filter((k) => k !== key) : [...p.slice(-1), key]));
  };

  const Detail = ({ k }: { k: string }) => {
    const t = MIC_TYPES.find((m) => m.key === k);
    if (!t) return null;
    return (
      <View style={styles.detailCol}>
        {/* The full-size, ZOOMABLE photo (bug hunt 2026-09-29). The grid
            thumbnails are zoomable={false} because they sit inside buttons, on
            the promise (micArt.tsx) that the lightbox is reachable from here —
            but this panel drew no photo, so no Lesson-1 mic could be enlarged. */}
        <View style={styles.detailPhoto}>
          <MicVisual kind={t.kind} w={64} h={96} />
        </View>
        <Text style={styles.detailName}>{t.name}</Text>
        <Text style={styles.detailKlass}>{MIC_CLASS_NAMES[t.klass]}</Text>
        <Text style={styles.detailHead}>WHAT IT IS</Text>
        <Text style={styles.body}>{t.what}</Text>
        <Text style={styles.detailHead}>MAJOR CHARACTERISTICS</Text>
        {t.traits.map((tr) => (
          <Text key={tr} style={styles.bullet}>{`•  ${tr}`}</Text>
        ))}
        <Text style={styles.detailHead}>TYPICAL APPLICATIONS</Text>
        <Text style={styles.body}>{t.apps}</Text>
        <Text style={styles.detailHead}>IMPORTANT LIMITATION</Text>
        <Text style={[styles.body, { color: '#e8b062' }]}>{t.limitation}</Text>
      </View>
    );
  };

  // MS-04 (2026-11-15): the photo grid comes first, in its two groups, under
  // one plain line; the "not equivalent categories" note follows the card.
  const group = (klass: MicTypeCard['klass']) => (
    <View key={klass} style={styles.stepGapTight}>
      <Text accessibilityRole="header" style={styles.panelEyebrow}>{MIC_CLASS_NAMES[klass]}</Text>
      <View style={styles.micGrid}>
        {MIC_TYPES.filter((m) => m.klass === klass).map((m) => {
          const active = compare ? pair.includes(m.key) : sel === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => tap(m.key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              aria-pressed={active}
              accessibilityLabel={m.name}
              style={[styles.micCell, active && styles.micCellActive]}
            >
              <MicVisual kind={m.kind} w={44} h={66} zoomable={false} />
              {/* SH-49 / SH-27 (2026-11-15): three lines, so "Large-Diaphragm
                  Condenser" and "Shotgun / Interference-Tube" are never cut. */}
              <Text style={styles.micCellName} numberOfLines={3}>
                {m.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.stepGap}>
      <View style={styles.rowBetween}>
        <Text style={[styles.body, styles.rowLead]}>{TYPES_TAP_LINE}</Text>
        {/* COMPARE keeps the mic on show as the first pick, and COMPARING
            goes back to the last one picked (fix round 2026-11-14, F9 item 6:
            it used to empty the card and drop the current mic). */}
        <Chip label={compare ? 'COMPARING' : 'COMPARE'} active={compare} onPress={() => toggleCompare()} />
      </View>
      {group('transducer')}
      {group('form')}
      {/* MS-02 (2026-11-15): the card a tap changes scrolls into view. */}
      <Reveal on={compare ? `pair:${pair.join('|')}` : sel}>
        {compare ? (
          pair.length === 2 ? (
            <View style={styles.compareRow}>
              <Detail k={pair[0]} />
              <View style={styles.compareDivider} />
              <Detail k={pair[1]} />
            </View>
          ) : (
            <Text style={styles.hint}>{pair.length === 1 ? `Pick one more microphone to place beside the ${MIC_TYPES.find((m) => m.key === pair[0])?.name ?? 'first'} mic.` : 'Pick two microphones to place them side by side.'}</Text>
          )
        ) : sel ? (
          <View style={styles.detailCard}>
            <Detail k={sel} />
          </View>
        ) : null}
      </Reveal>
      <LessonBanner text={CLASS_NOTE} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 2 — Characteristics

function CharsStep() {
  const [sel, setSel] = useState(CHARACTERISTICS[0].key);
  useSeenGoal('chars', sel, 3);
  const c = CHARACTERISTICS.find((x) => x.key === sel)!;
  return (
    <View style={styles.stepGap}>
      <Text style={styles.body}>{CHAR_INTRO}</Text>
      <View style={styles.charHub}>
        <MicVisual kind="condenser" w={48} h={72} />
        {/* flex:1 (P0 fix 2026-08-31): without it this wrap laid all 16 chips
            on ONE unwrapped row — five rendered off-screen, unreachable.
            MS-01 (2026-11-15): the chips sit in four small labeled groups. */}
        <View style={[styles.stepGapTight, { flex: 1 }]}>
          {CHAR_GROUPS.map((g) => (
            <View key={g.title} style={styles.stepGapTight}>
              <Text accessibilityRole="header" style={styles.groupEyebrow}>{g.title}</Text>
              <View style={styles.chipWrap}>
                {/* In the group's own order: its first chips are the ones the next modules cover. */}
                {g.keys.flatMap((k) => CHARACTERISTICS.filter((x) => x.key === k)).map((x) => (
                  <Chip key={x.key} label={x.name} active={sel === x.key} onPress={() => setSel(x.key)} />
                ))}
              </View>
            </View>
          ))}
        </View>
      </View>
      {/* MS-01 + MS-02 (2026-11-15): a chip's card scrolls into view. */}
      <Reveal on={sel} style={styles.detailCard}>
        <Text style={styles.detailName}>{c.name}</Text>
        {c.why.map((wl) => (
          <Text key={wl} style={styles.body}>
            {wl}
          </Text>
        ))}
        {c.flag ? <LessonBanner text={c.flag} /> : null}
      </Reveal>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 3 — Polar pattern selection

function PatternsStep() {
  const [pattern, setPattern] = useState<PatternKey>('cardioid');
  const [reason, setReason] = useState<string | null>(null);
  const [w, onLayout] = useWidth();
  // The polar stage (art fix 2026-10-16): drawn neighbours on a ring outside
  // the full-pickup circle, so it needs the height for its tags.
  const H = Math.round(Math.min(380, Math.max(330, w * 0.98)));

  // Verdict encodes the OUTCOME, not the pickup-state (fix 2026-08-31): HVAC
  // (unwanted) used to show "picked up" in GREEN. Wanted+picked and
  // unwanted+rejected are the good outcomes.
  const verdictFor = (angleDeg: number, wanted: boolean): { v: string; c: string } => {
    const rr = polarR(pattern, (angleDeg * Math.PI) / 180);
    const picked = rr >= 0.6;
    const partial = rr >= 0.25 && rr < 0.6;
    if (partial) return { v: wanted ? '△ partial' : '△ partial', c: colors.amber };
    if (picked) return wanted ? { v: '✓ picked up', c: colors.green } : { v: '⚠ picked up', c: '#ff8a6b' };
    return wanted ? { v: '⚠ missed', c: '#ff8a6b' } : { v: '✓ rejected', c: colors.green };
  };

  const reasonRows = useShuffledRows(PATTERN_REASONS);
  const chosenReason = PATTERN_REASONS.find((r) => r.key === reason);
  const reasonGood = chosenReason?.goodFor.includes(pattern) ?? false;
  useSeenGoal('patterns', reasonGood ? 'good' : null, 1);
  const reasonAlt = chosenReason ? PATTERNS.find((p) => chosenReason.goodFor.includes(p.key))?.name : null;

  return (
    <View style={styles.stepGap}>
      <View style={styles.chipWrap}>
        {PATTERNS.map((p) => (
          <Chip key={p.key} label={p.name} active={pattern === p.key} onPress={() => { setPattern(p.key); setReason(null); }} />
        ))}
      </View>
      {/* The stage from above: the mic, its pattern and its neighbours, drawn. */}
      <View onLayout={onLayout} style={[styles.stageBox, { height: H }]}>
        {w > 0 ? <PolarStage w={w} h={H} pattern={pattern} verdictFor={verdictFor} /> : null}
      </View>
      <Text style={styles.stageCaption}>
        Each dashed line runs from the mic toward one sound source. Where it crosses the pattern’s outline shows how much of that source the
        mic hears; the dotted ring is full pickup.
      </Text>
      <View style={styles.detailCard}>
        <Text style={styles.detailHead}>{`WHY WOULD YOU CHOOSE ${PATTERNS.find((p) => p.key === pattern)!.name.toUpperCase()}?`}</Text>
        {reasonRows.map((r) => (
          <Pressable
            key={r.key}
            onPress={() => setReason(r.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: reason === r.key }}
            aria-pressed={reason === r.key}
            style={[styles.reasonRow, reason === r.key && styles.reasonRowActive]}
          >
            <Text style={styles.reasonText}>{r.text}</Text>
          </Pressable>
        ))}
        {chosenReason ? (
          <Text style={[styles.body, { color: reasonGood ? colors.green : colors.amber }]}>
            {reasonGood
              ? 'Exactly — that is what this pattern is FOR.'
              : `That reasoning points toward ${reasonAlt ?? 'a different pattern'} instead — try it above and watch the coverage change.`}
          </Text>
        ) : null}
      </View>
      <LessonBanner text={PATTERN_LESSON} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 4 — Frequency response

function CurvesStep() {
  const meetGoal = useGoal();
  const [sel, setSel] = useState('a');
  const [w, onLayout] = useWidth();
  const H = 150;
  const c = CURVES.find((x) => x.key === sel)!;

  const path = useMemo(() => {
    if (w <= 0) return null;
    const yOf = (db: number) => 12 + ((8 - db) / 22) * (H - 24);
    const pts = c.pts.map(([x, db]) => [10 + x * (w - 20), yOf(db)] as const);
    const p = Skia.PathBuilder.Make();
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      p.quadTo(pts[i][0], pts[i][1], mx, my);
    }
    p.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    return p.build();
  }, [w, c]);

  const zeroY = 12 + (8 / 22) * (H - 24);

  return (
    <View style={styles.stepGap}>
      <Text style={styles.body}>
        Every curve below is fictional but realistic — read the SHAPE, not a brand. Select one and ask: what does it
        emphasize, what does it attenuate, and where is that useful?
      </Text>
      <View style={styles.chipWrap}>
        {CURVES.map((x) => (
          <Chip key={x.key} label={(x.name.split('·')[1] ?? x.name).trim()} active={sel === x.key} onPress={() => setSel(x.key)} />
        ))}
      </View>
      <View onLayout={onLayout} style={[styles.stageBox, { height: H }]}>
        {w > 0 && path ? (
          <Canvas style={{ width: w, height: H }}>
            <SkLine p1={vec(10, zeroY)} p2={vec(w - 10, zeroY)} color="#33343c" strokeWidth={1} />
            <SkPath path={path} style="stroke" strokeWidth={2.5} strokeJoin="round" strokeCap="round" color={colors.amber} />
          </Canvas>
        ) : null}
        <Text style={[styles.axisText, { left: 10, bottom: 4 }]}>20 Hz</Text>
        {/* 1 kHz on the log 20 Hz → 20 kHz axis sits at x = log10(1000/20)/3 ≈ 0.566, not the centre (632 Hz) */}
        {w > 0 ? (
          <Text
            style={[
              styles.axisText,
              { left: 10 + (Math.log10(1000 / 20) / 3) * (w - 20) - 20, width: 40, textAlign: 'center', bottom: 4 },
            ]}
          >
            1 kHz
          </Text>
        ) : null}
        <Text style={[styles.axisText, { right: 10, bottom: 4 }]}>20 kHz</Text>
        <Text style={[styles.axisText, { left: 10, top: 4 }]}>{c.name}</Text>
      </View>
      <View style={styles.detailCard}>
        <Text style={styles.detailHead}>EMPHASIZES</Text>
        <Text style={styles.body}>{c.emphasize}</Text>
        <Text style={styles.detailHead}>ATTENUATES</Text>
        <Text style={styles.body}>{c.attenuate}</Text>
        <Text style={styles.detailHead}>WHERE THAT IS USEFUL</Text>
        <Text style={styles.body}>{c.useful}</Text>
      </View>
      {/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      {/* Per-option reasons and balanced options (fix round 2026-11-14, F9
          phase 2): the right answer was the longest and said why. */}
      <MicCheck
        onSolved={() => meetGoal('curves')}
        spec={{
          question: 'A lectern mic keeps picking up stage rumble under the speech. Which response curve helps?',
          options: ['A low-frequency rolloff', 'A presence peak around 5 kHz', 'A perfectly flat curve, since flat is best'],
          correctIdx: 0,
          reveal:
            'The rumble sits below the useful voice band, so a curve that rolls off the lows removes the problem without touching the speech. A flat curve is not always best: here it would reproduce the rumble too.',
          why: {
            1: 'A presence peak lifts the band where speech is understood. Look at where the rumble sits on the axis: far below it.',
            2: 'A flat curve passes everything as it is, so the rumble stays in the sound.',
          },
          hint: 'Look at where rumble lives on the frequency axis versus where speech does.',
        }}
      />
      <LessonBanner text={CURVE_LESSON} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 5 — Sensitivity, noise & SPL

function SplStep() {
  const [mic, setMic] = useState('cond');
  useSeenGoal('spl', mic, 3);
  const [tier, setTier] = useState<string | null>(null);
  const profile = MIC_PROFILES.find((m) => m.key === mic)!;
  return (
    <View style={styles.stepGap}>
      <Text style={styles.body}>{SPL_LESSON}</Text>
      <View style={styles.profileRow}>
        {MIC_PROFILES.map((m) => (
          <Pressable
            key={m.key}
            onPress={() => setMic(m.key)}
            accessibilityRole="button"
            accessibilityState={{ selected: mic === m.key }}
            aria-pressed={mic === m.key}
            accessibilityLabel={m.name}
            style={[styles.profileCell, mic === m.key && styles.micCellActive]}
          >
            <MicVisual kind={m.kind} w={36} h={54} zoomable={false} />
            <Text style={styles.micCellName} numberOfLines={2}>
              {m.name}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>{profile.traits}</Text>
      <Text accessibilityRole="header" style={styles.panelEyebrow}>THE SOURCE SCALE — QUIET AT THE TOP. TAP A SOURCE.</Text>
      {SOURCE_TIERS.map((t) => {
        const m = SPL_MATCH[t.key][mic];
        const open = tier === t.key;
        const vc = m.v === 'good' ? colors.green : m.v === 'watch' ? colors.amber : '#ff8a6b';
        return (
          <Pressable
            key={t.key}
            onPress={() => setTier(open ? null : t.key)}
            accessibilityRole="button"
            style={[styles.tierRow, open && styles.reasonRowActive]}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.tierLabel}>{t.label}</Text>
              <Text style={[styles.tierVerdict, { color: vc }]}>
                {m.v === 'good' ? '✓ good match' : m.v === 'watch' ? '△ depends' : '⚠ caution'}
              </Text>
            </View>
            <Text style={styles.tierExamples}>{t.examples}</Text>
            {open ? <Text style={[styles.body, { marginTop: 4 }]}>{m.note}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 6 — Power

function PowerStep() {
  const [sel, setSel] = useState('dyn');
  useSeenGoal('power', sel, 3);
  const pc = POWER_CASES.find((p) => p.key === sel)!;
  return (
    <View style={styles.stepGap}>
      <View style={styles.chipWrap}>
        {POWER_CASES.map((p) => (
          <Chip key={p.key} label={p.name} active={sel === p.key} onPress={() => setSel(p.key)} />
        ))}
      </View>
      <View style={styles.powerDiagram}>
        <MicVisual kind={pc.kind} w={44} h={66} />
        <View style={styles.cableLine} />
        <View style={styles.preampBox}>
          <Text style={styles.preampText}>PREAMP</Text>
          <View style={[styles.phantomBadge, pc.powered && styles.phantomBadgeOn]}>
            <Text style={[styles.phantomText, pc.powered && { color: '#1a1409' }]}>48 V</Text>
          </View>
        </View>
      </View>
      <View style={styles.detailCard}>
        <Text style={styles.detailName}>{pc.name}</Text>
        {pc.lines.map((l) => (
          <Text key={l} style={styles.body}>
            {l}
          </Text>
        ))}
      </View>
      <LessonBanner text={POWER_NUANCE} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 7 — Form factors

function FormStep() {
  return (
    <View style={styles.stepGap}>
      <Text style={styles.body}>
        Imagine the same capsule in each of these bodies. Each one would be a different tool for a different job.
      </Text>
      {FORM_FACTORS.map((f) => (
        <View key={f.key} style={styles.formRow}>
          <MicVisual kind={f.kind} w={40} h={60} />
          <View style={{ flex: 1 }}>
            <Text style={styles.detailName}>{f.name}</Text>
            <Text style={styles.tierExamples}>{f.apps.join(' · ')}</Text>
          </View>
        </View>
      ))}
      <LessonBanner text={FORM_LESSON} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 8 — Environment

function EnvStep() {
  const [sel, setSel] = useState('studio');
  useSeenGoal('env', sel, 3);
  const sc = ENV_SCENARIOS.find((s) => s.key === sel)!;
  return (
    <View style={styles.stepGap}>
      <Text style={styles.body}>The SAME human voice in three different places. Watch how the priorities change.</Text>
      <View style={styles.chipWrap}>
        {ENV_SCENARIOS.map((s) => (
          <Chip key={s.key} label={s.chip} active={sel === s.key} onPress={() => setSel(s.key)} />
        ))}
      </View>
      <View style={styles.detailCard}>
        <Text style={styles.detailName}>{sc.title}</Text>
        <Text style={styles.tierExamples}>{sc.sub}</Text>
        <Text style={styles.detailHead}>PRIORITIES</Text>
        {sc.priorities.map((p) => (
          <Text key={p} style={styles.bullet}>{`•  ${p}`}</Text>
        ))}
      </View>
      <LessonBanner text={ENV_LESSON} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Lesson 9 — Application explorer

function JobsStep() {
  const meetGoal = useGoal();
  const [group, setGroup] = useState('voice');
  const [job, setJob] = useState('livevocal');
  const g = JOB_GROUPS.find((x) => x.key === group)!;
  const j = g.jobs.find((x) => x.key === job) ?? g.jobs[0];
  return (
    <View style={styles.stepGap}>
      <View style={styles.chipWrap}>
        {JOB_GROUPS.map((x) => (
          <Chip
            key={x.key}
            label={x.name}
            active={group === x.key}
            onPress={() => {
              setGroup(x.key);
              setJob(x.jobs[0].key);
            }}
          />
        ))}
      </View>
      <View style={styles.chipWrap}>
        {g.jobs.map((x) => (
          <Chip key={x.key} label={x.name} active={j.key === x.key} onPress={() => setJob(x.key)} />
        ))}
      </View>
      <View style={styles.detailCard}>
        <Text style={styles.detailName}>{j.name}</Text>
        {j.ratings.map(([name, n]) => (
          <View key={name} style={styles.rowBetween}>
            <Text style={styles.body}>{name}</Text>
            <Stars n={n} />
          </View>
        ))}
        <Text style={[styles.body, { marginTop: 6 }]}>{j.note}</Text>
        <Text style={[styles.detailHead, { marginTop: 4 }]}>WHICH MICROPHONE CHARACTERISTICS SATISFY THESE REQUIREMENTS?</Text>
        {/* The question now has its follow-up (fix round 2026-11-14, F9
            item 6): think first, then SHOW WHAT FITS lists, per requirement,
            the characteristic and the lesson that shows it. */}
        <JobFit key={j.key} ratings={j.ratings} />
      </View>
      {/* Retrieval (learning pass 2026-08-31) — NEW COPY, owner review. */}
      <MicCheck
        onSolved={() => meetGoal('jobs')}
        spec={{
          question: 'Two mics: one labeled "vocal", one labeled "instrument". Which is right for a loud guitar cab?',
          options: ['Whichever one’s specs suit the level and the tone', 'The "instrument" one, because its label says instruments', 'Not the "vocal" one: vocal mics never work on instruments'],
          correctIdx: 0,
          reveal:
            'Marketing labels describe common use, not capability. The spec sheet decides: max SPL, pattern, response. Plenty of "vocal" mics are studio staples on cabs, so check the specs before you decide.',
          why: {
            1: 'A label describes common use, not what a mic can take. Which characteristics does a loud cab need?',
            2: 'Plenty of mics sold for vocals sit on loud cabs every day. What on the card above decides it?',
          },
          hint: 'The card above rates CHARACTERISTICS, not labels — which characteristics does a loud cab need?',
        }}
      />
      <LessonBanner text={JOBS_LESSON} />
    </View>
  );
}

/** Lesson 9's answer, behind one tap so the learner thinks first. */
function JobFit({ ratings }: { ratings: [string, number][] }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <View style={styles.stepGap}>
        <Text style={styles.body}>Think of one for each line, then check.</Text>
        <Chip label="SHOW WHAT FITS ▾" active={false} onPress={() => setOpen(true)} />
      </View>
    );
  }
  return (
    <View style={{ gap: 4 }}>
      {ratings.map(([name, n]) => (
        <Text key={name} style={styles.bullet}>{n <= 2 ? `•  ${name} (rated low) → it matters little for this job, or is not wanted` : `•  ${name} → ${JOB_FIT[name] ?? 'see Module 2’s list of characteristics'}`}</Text>
      ))}
      <Text style={[styles.body, { marginTop: 4 }]}>Several microphones can meet the same list. Next, the challenge asks you to choose one and defend it.</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Final challenge

function ChallengeStep() {
  const [scenario, setScenario] = useState<'base' | string>('base');
  const [pick, setPick] = useState<string | null>(null);
  const [factors, setFactors] = useState<Set<string>>(new Set());
  const [checked, setChecked] = useState(false);
  const [variantsDone, setVariantsDone] = useState<Set<string>>(new Set());
  // The variants stay hidden until the base brief has been answered once —
  // they rendered before the first pick and invited skipping it (2026-08-31).
  const [baseTried, setBaseTried] = useState(false);
  useSeenGoal('challenge', checked && pick ? 'checked' : null, 1);

  const variant = CHALLENGE_VARIANTS.find((v) => v.key === scenario);
  const spec = variant ?? CHALLENGE_BASE;
  const correctPick = pick === spec.correct;
  const acceptedPick = pick != null && spec.accept.includes(pick);

  const switchScenario = (key: 'base' | string) => {
    setScenario(key);
    setPick(null);
    setFactors(new Set());
    setChecked(false);
  };

  const factorRows = useShuffledRows(CHALLENGE_FACTORS);
  const factorScore = CHALLENGE_FACTORS.filter((f) => f.correct && factors.has(f.key)).length;
  const factorWrong = CHALLENGE_FACTORS.filter((f) => !f.correct && factors.has(f.key)).length;

  return (
    <View style={styles.stepGap}>
      <View style={styles.detailCard}>
        <Text style={styles.detailName}>{variant ? `${CHALLENGE_BASE.title} — changed` : CHALLENGE_BASE.title}</Text>
        {variant ? (
          <Text style={[styles.body, { color: colors.amber }]}>{variant.prompt}</Text>
        ) : (
          CHALLENGE_BASE.conditions.map((cd) => (
            <Text key={cd} style={styles.bullet}>{`•  ${cd}`}</Text>
          ))
        )}
      </View>

      <Text accessibilityRole="header" style={styles.panelEyebrow}>CHOOSE THE MICROPHONE</Text>
      {CHALLENGE_MICS.map((m) => (
        <Pressable
          key={m.key}
          onPress={() => {
            setPick(m.key);
            setChecked(false);
            setFactors(new Set()); // a new pick deserves fresh reasoning
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: pick === m.key }}
          aria-pressed={pick === m.key}
          accessibilityLabel={m.label}
          style={[styles.formRow, pick === m.key && styles.micCellActive]}
        >
          <MicVisual kind={m.kind} w={36} h={54} zoomable={false} />
          <View style={{ flex: 1 }}>
            <Text style={styles.detailName}>{m.label}</Text>
            <Text style={styles.tierExamples}>{m.specs.join(' · ')}</Text>
          </View>
        </Pressable>
      ))}

      {pick != null && !variant ? (
        <>
          <Text accessibilityRole="header" style={styles.panelEyebrow}>WHY? SELECT THE FACTORS THAT DROVE YOUR CHOICE</Text>
          {factorRows.map((f) => {
            const on = factors.has(f.key);
            return (
              <Pressable
                key={f.key}
                onPress={() => {
                  setChecked(false);
                  setFactors((s) => {
                    const n = new Set(s);
                    if (n.has(f.key)) n.delete(f.key);
                    else n.add(f.key);
                    return n;
                  });
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                style={[styles.reasonRow, on && styles.reasonRowActive]}
              >
                <Text style={styles.reasonText}>{`${on ? '☑' : '☐'}  ${f.label}`}</Text>
              </Pressable>
            );
          })}
          <GlassButton
            label="CHECK MY REASONING"
            tint="green"
            height={48}
            onPress={() => {
              setChecked(true);
              setBaseTried(true);
            }}
          />
        </>
      ) : null}
      {pick != null && variant ? (
        <GlassButton
          label="CHECK"
          tint="green"
          height={48}
          onPress={() => {
            setChecked(true);
            // Completion mark moved out of render (was a setState-during-render IIFE).
            if (pick === spec.correct || spec.accept.includes(pick)) {
              setVariantsDone((prev) => new Set(prev).add(variant.key));
            }
          }}
        />
      ) : null}

      {checked && pick != null ? (
        // MS-02 (2026-11-15): the verdict scrolls into view as it appears.
        <Reveal on={`${scenario}:${pick}`} onMount style={styles.detailCard}>
          <Text style={[styles.detailName, { color: correctPick ? colors.green : acceptedPick ? colors.amber : '#ff8a6b' }]}>
            {correctPick
              ? '✓ A defensible professional choice.'
              : acceptedPick
                ? '△ Also defensible — see the tradeoff below.'
                : '✗ Not the strongest choice — which factors does this brief actually stress? Try again.'}
          </Text>
          {!variant && (correctPick || acceptedPick) ? (
            <Text style={styles.body}>
              {`Reasoning: ${factorScore === 3 ? 'every key factor picked' : factorScore === 0 ? 'no key factor picked yet' : `key factors still missing: ${3 - factorScore}`}${factorWrong > 0 ? `; you also picked ${factorWrong} that ${factorWrong === 1 ? 'doesn’t' : 'don’t'} matter for this job` : ''}. The ones that matter: directionality, working distance, wind protection.`}
            </Text>
          ) : null}
          {/* The full rationale names the right mic — printing it on a WRONG
              pick spoiled the retry (learning pass 2026-08-31). It now waits
              for a defensible answer. */}
          {correctPick || acceptedPick ? <Text style={styles.body}>{spec.explain}</Text> : null}
        </Reveal>
      ) : null}

      {baseTried || variantsDone.size > 0 ? (
        <>
      <Text accessibilityRole="header" style={styles.panelEyebrow}>CHANGE ONE VARIABLE</Text>
      <View style={styles.chipWrap}>
        <Chip label="Original brief" active={scenario === 'base'} onPress={() => switchScenario('base')} />
        {CHALLENGE_VARIANTS.map((v) => (
          <Chip
            key={v.key}
            label={variantsDone.has(v.key) ? `✓ ${v.prompt.split('.')[0]}` : v.prompt.split('.')[0]}
            active={scenario === v.key}
            onPress={() => switchScenario(v.key)}
          />
        ))}
      </View>
        </>
      ) : null}
      <LessonBanner text={CHALLENGE_LESSON} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Optional — mic locker

function LockerStep() {
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const covered = useMemo(() => {
    const s = new Set<string>();
    for (const key of chosen) {
      const m = LOCKER_MICS.find((x) => x.key === key);
      m?.covers.forEach((j) => s.add(j));
    }
    return s;
  }, [chosen]);
  useSeenGoal('locker', covered.size >= LOCKER_JOBS.length ? 'all' : null, 1);
  return (
    <View style={styles.stepGap}>
      <Text style={styles.body}>
        {`You have ${LOCKER_SLOTS} microphone slots and ten jobs this week. Build the most VERSATILE locker you can.`}
      </Text>
      <View style={styles.rowBetween}>
        <Text accessibilityRole="header" style={styles.panelEyebrow}>{`SLOTS USED: ${chosen.size}/${LOCKER_SLOTS}`}</Text>
        <Text accessibilityRole="header" style={[styles.panelEyebrow, { color: covered.size >= 9 ? colors.green : colors.amber }]}>
          {`${covered.size} ${covered.size === 1 ? 'JOB COVERED' : 'JOBS COVERED'}`}
        </Text>
      </View>
      {LOCKER_MICS.map((m) => {
        const on = chosen.has(m.key);
        const full = !on && chosen.size >= LOCKER_SLOTS;
        return (
          <Pressable
            key={m.key}
            onPress={() => {
              if (full) return;
              setChosen((s) => {
                const n = new Set(s);
                if (n.has(m.key)) n.delete(m.key);
                else n.add(m.key);
                return n;
              });
            }}
            // `disabled` (not just the early return in onPress) so the state
            // actually reaches the web build: RNW's Pressable emits its OWN
            // aria-disabled AFTER spreading props, overwriting a caller's value
            // — so an unselectable row announced as available. Behaviourally
            // identical, since onPress already returns early when full, and
            // `full` is false whenever this row is the one selected, so
            // DESELECTING at capacity still works.
            disabled={full}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on, disabled: full }}
            aria-checked={on}
            aria-disabled={full}
            accessibilityLabel={m.name}
            style={[styles.formRow, on && styles.micCellActive, full && { opacity: 0.45 }]}
          >
            <MicVisual kind={m.kind} w={30} h={45} zoomable={false} />
            <View style={{ flex: 1 }}>
              <Text style={styles.detailName}>{`${on ? '☑' : '☐'}  ${m.name}`}</Text>
              <Text style={styles.tierExamples}>
                {`Covers: ${m.covers.map((c) => LOCKER_JOBS.find((j) => j.key === c)?.name).join(' · ')}`}
              </Text>
            </View>
          </Pressable>
        );
      })}
      <View style={styles.detailCard}>
        <Text style={styles.detailHead}>THIS WEEK’S JOBS</Text>
        {LOCKER_JOBS.map((j) => (
          <View key={j.key} style={styles.rowBetween}>
            <Text style={styles.body}>{j.name}</Text>
            <Text style={{ color: covered.has(j.key) ? colors.green : '#4a4b52', fontFamily: fonts.oswaldSemiBold }}>
              {covered.has(j.key) ? '✓ covered' : '—'}
            </Text>
          </View>
        ))}
      </View>
      <LessonBanner text={LOCKER_LESSON} />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// The stepped shell

type StepDef = { key: string; tag: string; title: string; intro: string; Body: () => React.JSX.Element };

const STEPS: StepDef[] = [
  {
    key: 'types',
    tag: 'MODULE 1',
    title: 'MEET THE MICROPHONE TYPES',
    intro: 'What kinds of mics are there? Get to know the main types and how they differ in use.',
    Body: TypesStep,
  },
  {
    key: 'chars',
    tag: 'MODULE 2',
    title: 'CHARACTERISTICS THAT MATTER',
    intro: 'Learn what makes one microphone different from another. Every later choice builds on this.',
    Body: CharsStep,
  },
  {
    key: 'patterns',
    tag: 'MODULE 3',
    title: 'POLAR PATTERN SELECTION',
    intro: 'Where should the microphone listen — and what should it refuse to hear?',
    Body: PatternsStep,
  },
  {
    key: 'curves',
    tag: 'MODULE 4',
    title: 'FREQUENCY RESPONSE & TONAL CHARACTER',
    intro: 'Learn to read a response curve and see how a mic will shape the sound.',
    Body: CurvesStep,
  },
  {
    key: 'spl',
    tag: 'MODULE 5',
    title: 'SENSITIVITY, NOISE & SPL',
    intro: 'Can this microphone capture this source cleanly?',
    Body: SplStep,
  },
  {
    key: 'power',
    tag: 'MODULE 6',
    title: 'ACTIVE VS. PASSIVE / POWER',
    intro: 'What power does the microphone need from the rig (the mixer, recorder or interface it plugs into)?',
    Body: PowerStep,
  },
  {
    key: 'form',
    tag: 'MODULE 7',
    title: 'FORM FACTOR MATTERS',
    intro: 'What physical design fits the job? A mic’s body can matter as much as its specs.',
    Body: FormStep,
  },
  {
    key: 'env',
    tag: 'MODULE 8',
    title: 'SELECTING FOR THE ENVIRONMENT',
    intro: 'How the surroundings change the decision before any spec is read.',
    Body: EnvStep,
  },
  {
    key: 'jobs',
    tag: 'MODULE 9',
    title: 'APPLICATION EXPLORER',
    intro: 'Pick a job first. Its priorities point to the characteristics the mic needs.',
    Body: JobsStep,
  },
  {
    key: 'challenge',
    tag: 'CHALLENGE',
    title: 'CHOOSE THE MICROPHONE',
    intro: 'Read a realistic brief, choose a mic and say why. Then one condition changes.',
    Body: ChallengeStep,
  },
  {
    key: 'locker',
    tag: 'OPTIONAL',
    title: 'BUILD YOUR MIC LOCKER',
    intro: 'Fill six slots with mics that cover ten jobs. Versatility is a characteristic too.',
    Body: LockerStep,
  },
];

export function MicSelectLabScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [step, setStep] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  // MS-02 (2026-11-15): the scroll's window box and offset, so a changed card
  // can be brought into view (Reveal, reveal.ts).
  const viewportRef = useRef<View>(null);
  const scrollY = useRef(0);
  const reveal = useCallback((node: View | null) => {
    const vp = viewportRef.current;
    if (!node || !vp) return;
    vp.measureInWindow((_vx, vy, _vw, vh) => {
      node.measureInWindow((_nx, ny, _nw, nh) => {
        const d = revealDelta({ y: ny, h: nh }, { y: vy, h: vh });
        if (d > 0) scrollRef.current?.scrollTo({ y: scrollY.current + d, animated: true });
      });
    });
  }, []);

  // Guest rule (owner 2026-08-12): anonymous users neither restore nor persist
  // their place — every open starts at the first lesson.
  const { entitlement, resolved } = useEntitlement();
  // `resolved` REQUIRED (entitlement roll-out 2026-09-11): the provider boots
  // at 'anonymous', and the restore effect below runs on MOUNT — so without it
  // a signed-in user reopening this lab was treated as a guest and dumped back
  // on the first lesson instead of the page they left off on. Unknown ⇒ not a
  // guest; the real guest rule applies the moment the tier is known.
  const noAccountRef = useRef(resolved && entitlement === 'anonymous');
  noAccountRef.current = resolved && entitlement === 'anonymous';
  const navigatedRef = useRef(false);

  // ⛔ WAIT FOR `resolved` (bug pass 3, 2026-09-30; the kit/PagedLab fix):
  // a read that landed before the tier was known saw noAccountRef false, so a
  // signed-out device restored the previous account's lesson. `resolved`
  // flips once, bounded — a signed-in learner is not held.
  useEffect(() => {
    if (!resolved) return;
    void stepStore.hydrate().then(() => {
      if (navigatedRef.current || noAccountRef.current || !stepStore.isHydrated()) return;
      const n = stepStore.get();
      if (n != null && n > 0 && n < STEPS.length) setStep(n);
    });
  }, [resolved]);

  // Double taps (bug hunt 2026-09-29: a doubled NEXT on the second-to-last
  // lesson used to land on DONE ✓ and leave the lab) are the kit's job now:
  // useLabNav holds the one 400 ms tap lock for START / PREV / NEXT / FINISH.
  const goTo = useCallback((n: number) => {
    navigatedRef.current = true;
    setEnding(false);
    setStep(n);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    scrollY.current = 0;
    if (!noAccountRef.current) void stepStore.set(n);
  }, []);

  /**
   * THE LAST LESSON ENDS ON THE WHAT'S-LEFT SCREEN (owner 2026-09-29: "every
   * lab ends with a 'what's left' screen"; always allow review and redo).
   * DONE ✓ used to just go back. This lab banks no credit, so it now remembers
   * which lessons were OPENED (labVisits — progress, never credit; guests keep
   * it for this session only, the lab's own guest rule) and FINISH › opens
   * LabEndScreen: lessons not yet opened, a jump to each, PRACTISE AGAIN from
   * Lesson 1 (clears nothing) and DONE.
   */
  const [ending, setEnding] = useState(false);
  const [met, setMet] = useState<ReadonlySet<string>>(() => new Set());
  const meetGoal = useCallback((key: string) => setMet((m) => (m.has(key) ? m : new Set([...m, key]))), []);
  const finish = useCallback(() => setEnding(true), []);
  const unEnd = useCallback(() => setEnding(false), []);
  const visited = useLabVisits('micselect');
  // A failed read of the visits is said, never shown as all left (owner 2026-10-03, "do 2").
  const visitsUnreadable = useLabVisitsUnreadable();
  // THE CHECK IS A UNIT (D41 #8/#9, owner 2026-11-01): the understanding check
  // is what completes this lab for certificates, so it is the end screen's last
  // row (kind 'check', the PagedLab pattern) and LAB COMPLETE can never show
  // above an unpassed check. Read from the banked record, never cleared by a
  // practice run. The mic locker row is labelled Optional but still counts
  // (owner ruling 2026-10-31), so it is NOT `optional: true`.
  const bankedUnits = useLabClearedUnits('micselect');
  const completionUnreadable = useLabCompletionUnreadable();
  const hasCheck = !!understandingFor('micselect');
  // Either record unread = the end screen's note, never "all left" (D51).
  const progressUnreadable = visitsUnreadable || (hasCheck && completionUnreadable);
  const endUnits = useMemo(() => micSelEndUnits(hasCheck), [hasCheck]);
  const endCleared = useMemo(() => micSelEndCleared(visited, bankedUnits), [visited, bankedUnits]);
  useEffect(() => {
    // Wait for the tier (bug hunt 2026-09-30 pass 2 — the Tube lab's fix): the
    // provider boots at 'anonymous'-but-unresolved, so a cold-start guest's
    // first lesson was PERSISTED before the guest rule could apply. Re-runs
    // when the tier lands, so that lesson is still recorded.
    // WORK DONE (owner decision 1, 2026-11-14): a module is recorded when its
    // goal is met (MICSEL_GOALS), no longer when it is opened.
    if (!resolved) return;
    for (const key of met) markLabVisit('micselect', key, { persist: !noAccountRef.current });
  }, [met, resolved, entitlement]);

  const s = STEPS[step];

  // The shared strip (kit/LabNavBar): the lessons as MODULES, ✓ for the ones
  // already opened (labVisits — progress, never credit).
  const navUnits = useMemo(() => STEPS.map((st) => ({ id: st.key, title: st.title, done: visited.has(st.key) })), [visited]);
  const nav = useLabNav({
    units: navUnits,
    index: step,
    ending,
    go: goTo,
    finish,
    unEnd,
    // A reading module counts on NEXT (or FINISH) at its foot.
    beforeAdvance: () => {
      if (MICSEL_READING.has(STEPS[step].key)) meetGoal(STEPS[step].key);
    },
    reset: { label: 'START OVER (PRACTICE)', run: () => goTo(0) },
  });

  return (
    <MicPhotoLightbox>
    {/* ONE unit noun, said once (owner decision 3, 2026-11-14; S2's API): module. */}
    <LabNounProvider value="module">
    <LabNavProvider value={nav}>
    <View style={[styles.root, { paddingTop: insets.top + 10 }]}>
      {/* The guide overlay is the root's last child; a step change closes an
          open guide. No Rack Unit here, so no regions. */}
      <ScreenGuideHost resetKey={ending ? 'end' : s.key} regions={false}>
      {/* A CONCEPT lab (teaching models, no live mic, no measured numbers):
          the ⓘ takes the accuracy chip's spot (owner rule 2026-10-31); the
          "teaching models, not measurements" point lives in the guides. */}
      <LabHeader
        title="MICROPHONE SELECTION LAB"
        subtitle="Types, Characteristics & Applications"
        guide={micSelScreenGuide(s.key, ending)}
        guideTitle={ending ? 'MICROPHONE SELECTION LAB' : s.title}
      />
      <LabNavBar nav={nav} />

      {ending ? (
        <LabEndScreen
          labId="micselect"
          labTitle="Microphone Selection Lab"
          units={endUnits}
          cleared={endCleared}
          unreadable={progressUnreadable}
          mode="progress"
          // The CHECK row stays here: the check is drawn on this screen (extra).
          onJump={(id) => { if (id !== UNDERSTANDING_UNIT) goTo(Math.max(0, STEPS.findIndex((st) => st.key === id))); }}
          // D41 K6: the CHECK row moves the screen to the check drawn here (extra).
          shownHereId={UNDERSTANDING_UNIT}
          howItCounts={MICSEL_HOW_IT_COUNTS}
          onPracticeAgain={() => goTo(0)}
          onDone={() => safeGoBack(navigation)}
          bottomInset
          // Certificate credit (owner 2026-10-13): the understanding check, shown
          // only once questions are authored for this lab.
          extra={<LabUnderstandingBlock labId="micselect" labTitle="Microphone Selection Lab" />}
        />
      ) : (
      <View ref={viewportRef} collapsable={false} style={styles.viewport}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, cardColumn, { paddingBottom: 30 + insets.bottom }]}
        scrollEventThrottle={32}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
        }}
      >
        <Text style={styles.coreQ}>What microphone should I choose for this job — and why?</Text>
        <Text style={styles.tag}>{s.tag}</Text>
        <Text style={styles.stepTitle}>{s.title}</Text>
        <Text style={styles.body}>{s.intro}</Text>
        <GoalCtx.Provider value={meetGoal}>
          <RevealCtx.Provider value={reveal}>
            <s.Body key={s.key} />
          </RevealCtx.Provider>
        </GoalCtx.Provider>
        <LabNextButton nav={nav} />
      </ScrollView>
      </View>
      )}
      </ScreenGuideHost>
    </View>
    </LabNavProvider>
    </LabNounProvider>
    </MicPhotoLightbox>
  );
}

/** The end screen's units: every lesson in order (the mic locker labelled
 *  Optional but still counted — owner 2026-10-31), then the understanding
 *  check as a CHECK row when questions are authored for this lab. */
export function micSelEndUnits(hasCheck: boolean): LabEndUnit[] {
  const units: LabEndUnit[] = STEPS.map((st) => ({ id: st.key, label: st.title, detail: MICSEL_MISSING[st.key] }));
  if (hasCheck) units.push({ id: UNDERSTANDING_UNIT, label: 'Check your understanding', kind: 'check', detail: 'Get every answer right — retry as often as you need.' });
  return units;
}

/** Each unfinished row's own line: what that lesson asks of you (fix round
 *  2026-11-14, F9 phase 2, the S2 end-screen rule). The rule every row
 *  shares is said once, in MICSEL_HOW_IT_COUNTS. */
export const MICSEL_MISSING: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(MICSEL_GOALS).map(([k, g]) => [k, `${k === 'locker' ? 'Optional, but it still counts toward LAB COMPLETE. ' : ''}Still to do: ${g}.`]),
);
export const MICSEL_HOW_IT_COUNTS = 'A module counts once you meet its goal. A reading module counts once you press NEXT at the bottom. Just opening a module is not enough. The check counts once every answer is right.';

/** Lessons opened (device progress) plus the check once it is banked. */
export function micSelEndCleared(visited: ReadonlySet<string>, banked: ReadonlySet<string>): ReadonlySet<string> {
  const out = new Set(visited);
  if (banked.has(UNDERSTANDING_UNIT)) out.add(UNDERSTANDING_UNIT);
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.screenBg },
  viewport: { flex: 1 },
  coreQ: {
    fontFamily: fonts.barlowMediumItalic,
    fontSize: 13,
    color: colors.amberLabel,
  },

  scroll: { padding: 16, paddingTop: 10, paddingBottom: 30, gap: 10 },
  tag: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.6, color: colors.amberLabel },
  stepTitle: { fontFamily: fonts.oswaldSemiBold, fontSize: 18, letterSpacing: 1, color: colors.textPrimary },
  stepGap: { gap: 10 },
  stepGapTight: { gap: 6 },
  /** The line that shares a row with a chip: takes the room, wraps. */
  rowLead: { flex: 1, paddingRight: 10 },

  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  bullet: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  hint: { fontFamily: fonts.barlowItalic, fontSize: 12.5, color: colors.textSub },
  panelEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.4, color: colors.textSecondary },
  /** A chip group's small label (MS-01): quieter than a panel heading. */
  groupEyebrow: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1.3, color: colors.amberLabel },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  banner: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,180,0,.45)',
    backgroundColor: '#1a1409',
    padding: 11,
  },
  bannerText: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18.5, color: colors.textSecondary },

  chip: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#26262c',
    backgroundColor: '#131316',
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  chipActive: { borderColor: 'rgba(255,198,77,.65)', backgroundColor: '#1a1409' },
  chipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11.5, letterSpacing: 0.7, color: colors.textSecondary },
  chipTextActive: { color: colors.amber },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },

  micGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  micCell: {
    width: '23%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  micCellActive: { borderColor: 'rgba(255,198,77,.7)', backgroundColor: '#17140c' },
  // 11 pt (fix round 2026-11-14, F9 item 6): the photo names were 9 px, the
  // floor itself; lab text at 390 wide reads at 9 pt or more, with room.
  micCellName: {
    fontFamily: fonts.oswaldSemiBold,
    fontSize: 11,
    letterSpacing: 0.4,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  detailCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    padding: 12,
    gap: 6,
  },
  detailCol: { flex: 1, gap: 5 },
  detailPhoto: { alignSelf: 'flex-start', marginBottom: 2 },
  compareRow: {
    flexDirection: 'row',
    gap: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    padding: 12,
  },
  compareDivider: { width: 1, backgroundColor: '#26262c' },
  detailName: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 0.6, color: colors.textPrimary },
  detailKlass: { fontFamily: fonts.oswaldSemiBold, fontSize: 9.5, letterSpacing: 1.4, color: colors.amberLabel },
  detailHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.3, color: colors.amberLabel, marginTop: 4 },

  charHub: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },

  stageBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#0c0d11',
    overflow: 'hidden',
  },
  stageCaption: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18, color: '#8d8f99', marginTop: -6 },
  reasonRow: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#131316',
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  reasonRowActive: { borderColor: 'rgba(255,198,77,.6)', backgroundColor: '#17140c' },
  reasonText: { fontFamily: fonts.barlowMedium, fontSize: 13.5, color: colors.textSecondary },

  axisText: { position: 'absolute', fontFamily: fonts.oswaldSemiBold, fontSize: 9, letterSpacing: 0.8, color: '#5a5b63' },

  profileRow: { flexDirection: 'row', gap: 8 },
  profileCell: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    paddingVertical: 8,
  },
  tierRow: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    padding: 11,
  },
  tierLabel: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.8, color: colors.textPrimary },
  tierVerdict: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 0.6 },
  tierExamples: { fontFamily: fonts.barlowRegular, fontSize: 12, color: colors.textSub, marginTop: 1 },

  powerDiagram: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  cableLine: { flex: 1, height: 3, borderRadius: 2, backgroundColor: '#2a2c33' },
  preampBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2c2c33',
    backgroundColor: '#131316',
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 5,
  },
  preampText: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSecondary },
  phantomBadge: {
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3a3a44',
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  phantomBadgeOn: { borderColor: colors.amber, backgroundColor: colors.amber },
  phantomText: { fontFamily: fonts.oswaldSemiBold, fontSize: 10, letterSpacing: 1, color: '#5a5b63' },

  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#232329',
    backgroundColor: '#101014',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },

  stars: { fontSize: 13, letterSpacing: 1 },

  navRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
});
