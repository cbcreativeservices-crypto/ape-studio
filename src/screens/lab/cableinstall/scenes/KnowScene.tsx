/**
 * STAGE 2 — Know What You Are Installing (spec §9).
 *
 * (a) CABLE WORKBENCH — browsable reference cards for all 14 cable types:
 *     name, training tint, signal/application, permanent/temporary, and the
 *     primary installation concerns to check before routing. Browsing is
 *     encouraged and tracked (✓) but NEVER gated — no memorization test.
 * (b) SCENARIO DRILL — three real installations; the learner identifies the
 *     cable class, temporary vs permanent, the likely pathway and the key
 *     risk; the documentation need is then revealed (records ritual, §29).
 *
 * Completion (honesty rule, §38): all three scenarios fully answered →
 * onComplete({ routing, protection }) scored from the learner's own answers
 * (identification calls → routing, risk calls → protection).
 *
 * MOTION (owner 2026-08-24, motion.tsx kit): the workbench deals itself in on
 * a short capped STAGGER; opening a card TERMINATES its cable end (the jacket
 * strokes itself round, a fill washes out from the conductor) and the OPEN
 * card alone carries its class's signature idle — fiber's core carries light,
 * power breathes warm, network marches data round the pairs. Nothing else in
 * the 14-card list moves. In the drill the question stack ADVANCES: each next
 * call rises a beat after its verdict lands, so the learner's eye follows.
 *
 * Accessibility: every choice is a labeled button (no color-only state, no
 * drag); verdicts announce via VerdictBanner; targets ≥44dp.
 */
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { CableSection, CableSectionFigure, SECTION_ASPECT } from './knowArt';
import { colors, fonts } from '../../../../theme/tokens';
import { CiSection, RuleFeedback, announceComplete } from '../bits';
import { OptionChip, VerdictBanner } from '../../cable/lessons/bits';
import {
  ACircle,
  APath,
  Appear,
  CI_EASE,
  CI_MOTION,
  Stagger,
  cancelAnimation,
  useAnimatedProps,
  useCiMotion,
  useDrawIn,
  useFlow,
  usePulse,
  useSharedValue,
  withTiming,
} from '../motion';
import { CI_CABLE_TYPES, cableTypeById, type CiCableClass, type CiCableType } from '../data/cableTypes';
import { CI_CABLE_ART_ASPECT, CI_CABLE_TYPE_ART } from '../data/cableTypeArt';
import { LabPhoto } from '../../kit/LabPhoto';
import { CI_ID_SCENARIOS, type CiIdScenario } from '../data/scenarios';
import { clamp100, type CiDimScores } from '../engine/score';
import type { CiModuleProps } from '../registry';

/* ── drill authoring (display-side only — answers come from scenario data) ─ */

/** Four plausible cable-class options per scenario (correct one included;
 *  position varies so first-chip guessing never pays). */
const CLASS_CHOICES: Record<string, CiCableClass[]> = {
  'mic-perm': ['line', 'mic', 'multipair', 'unbalanced'],
  'foh-temp': ['multipair', 'tacfiber', 'snake', 'mic'],
  'dante-perm': ['network', 'coax', 'poe', 'control'],
};

/** Display order for the authored pathway/risk options (data keeps the
 *  correct answer first — reorder on screen so it isn't always chip #1). */
const OPT_ORDER: Record<string, { pathway: number[]; risk: number[] }> = {
  'mic-perm': { pathway: [1, 0, 2], risk: [2, 0, 1] },
  'foh-temp': { pathway: [0, 2, 1], risk: [1, 2, 0] },
  'dante-perm': { pathway: [2, 1, 0], risk: [1, 0, 2] },
};

/** Per-scenario verdict explanations (2–4 sentence rhythm, §23). */
const DRILL_COPY: Record<string, { use: string; pathway: string; risk: string }> = {
  'mic-perm': {
    use: 'Installed for the building’s life — pathway choice, space rating and records all follow from that.',
    pathway: 'A permanent low-level line lives in the building’s cabling pathways, rated for every space it crosses.',
    risk: 'Mic level is the most vulnerable signal in the building. The whole installation is planned to keep interference out and the shield intact.',
  },
  'foh-temp': {
    use: 'The run is out for one night: laid down, protected from the show’s traffic, then struck (taken down). Temporary work uses different methods, but it needs the same care.',
    pathway: 'Follow the perimeter first, and use a protected crossing only where one is truly unavoidable. That keeps the walking routes clear.',
    risk: 'Feet, carts and doors are tonight’s hazard — mechanical protection outranks every other concern for this run.',
  },
  'dante-perm': {
    use: 'Permanent network infrastructure — installed, documented and serviceable like any telecom run.',
    pathway: 'Data rides the telecom pathway system the project designed — not another trade’s pipes or ducts.',
    risk: 'The shape and twist of the pairs set how well the cable performs. Crushing the cable or pulling it too hard degrades the link long before anything looks broken.',
  },
};

/** One beat between a verdict landing and the next call rising — short enough
 *  that the next chip is never more than a breath away. */
const QSTEP = 130;

type DrillAnswers = { cls?: CiCableClass; use?: 'permanent' | 'temporary'; pathway?: string; risk?: string };

const allAnswered = (a: Record<string, DrillAnswers>) =>
  CI_ID_SCENARIOS.every((s) => {
    const g = a[s.id];
    return g?.cls != null && g.use != null && g.pathway != null && g.risk != null;
  });

/** Identification calls (what / how long / where) → routing; risk calls → protection. */
function drillScore(a: Record<string, DrillAnswers>) {
  let idc = 0;
  let riskc = 0;
  for (const s of CI_ID_SCENARIOS) {
    const g = a[s.id] ?? {};
    if (g.cls === s.cable) idc++;
    if (g.use === s.use) idc++;
    if (g.pathway === s.pathway) idc++;
    if (g.risk === s.keyRisk) riskc++;
  }
  const dims: CiDimScores = { routing: clamp100((idc / 9) * 100), protection: clamp100((riskc / 3) * 100) };
  return { idc, riskc, dims };
}

const perScenarioScore = (s: CiIdScenario, g: DrillAnswers) =>
  (g.cls === s.cable ? 1 : 0) + (g.use === s.use ? 1 : 0) + (g.pathway === s.pathway ? 1 : 0) + (g.risk === s.keyRisk ? 1 : 0);

const useLabel = (u: CiCableType['use']) => (u === 'permanent' ? 'PERMANENT' : u === 'temporary' ? 'TEMPORARY' : 'PERM · TEMP');

/* ── the swatch as a CABLE END (motion that identifies the class) ────────
 * The tint chip is drawn as an honest cable cross-section: jacket ring +
 * conductor. Opening a card TERMINATES that end — the jacket strokes itself
 * round and a fill washes out from the core — and then the OPEN card only
 * (never the 14-card list) carries its class's signature idle. All primitive
 * props (cx/cy/r/opacity/strokeDashoffset) per motion.tsx's hard rule. */
const RING_D = 'M17 10 A7 7 0 1 1 3 10 A7 7 0 1 1 17 10';
const RING_LEN = 44;

/** What each class IS, said in motion — not decoration:
 *   light  the core carries light      (fiber, tactical fiber)
 *   breath mains power, slow and warm  (AC cable, portable cord)
 *   flow   data marching round the pairs (ethernet, PoE) */
const SIGNATURE: Partial<Record<CiCableClass, 'light' | 'breath' | 'flow'>> = {
  fiber: 'light',
  tacfiber: 'light',
  power: 'breath',
  extension: 'breath',
  network: 'flow',
  poe: 'flow',
};

/** The jacket strokes itself round the end — a termination, not a fade. */
function SwatchTerminate({ tint }: { tint: string }) {
  const { animatedProps, dashArray, restOffset } = useDrawIn(RING_LEN, { duration: CI_MOTION.settle });
  return (
    <APath
      d={RING_D}
      fill="none"
      stroke={tint}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeDasharray={dashArray}
      strokeDashoffset={restOffset}
      animatedProps={animatedProps}
    />
  );
}

/** A one-shot fill washing from the conductor out to the jacket. */
function SwatchFill({ tint }: { tint: string }) {
  const m = useCiMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(t);
    if (m.reduce) {
      t.value = 1;
      return;
    }
    t.value = withTiming(1, { duration: CI_MOTION.settle, easing: CI_EASE.out });
    return () => cancelAnimation(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.reduce]);
  const p = useAnimatedProps(() => ({ r: 2.4 + 3.8 * t.value, opacity: 0.5 * (1 - t.value) }));
  return <ACircle cx={10} cy={10} r={2.4} opacity={0} fill={tint} animatedProps={p} />;
}

/** FIBER — the core is carrying light. */
function SwatchLight({ tint }: { tint: string }) {
  const { t } = usePulse({ period: 1900 });
  const p = useAnimatedProps(() => ({ r: 2.4 + 1.6 * t.value, opacity: 0.55 * (1 - t.value) }));
  return <ACircle cx={10} cy={10} r={2.4} opacity={0.55} fill={tint} animatedProps={p} />;
}

/** POWER — a slow warm breath around the jacket. */
function SwatchBreath({ tint }: { tint: string }) {
  const { t } = usePulse({ period: 2600 });
  const p = useAnimatedProps(() => ({ r: 8 + 1.3 * t.value, opacity: 0.06 + 0.2 * t.value }));
  return <ACircle cx={10} cy={10} r={8} opacity={0.06} fill="none" stroke={tint} strokeWidth={2} animatedProps={p} />;
}

/** NETWORK — data marching round the pairs. */
function SwatchFlow({ tint }: { tint: string }) {
  const { animatedProps, dashArray } = useFlow({ speed: 2400, dash: 2.6, gap: 3.2 });
  return (
    <APath d={RING_D} fill="none" stroke={tint} strokeWidth={1.1} strokeDasharray={dashArray} animatedProps={animatedProps} />
  );
}

function CableSwatch({ t, open }: { t: CiCableType; open: boolean }) {
  const m = useCiMotion();
  const sig = SIGNATURE[t.id];
  return (
    <View style={styles.swatchBox} pointerEvents="none">
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={26} height={26} viewBox="0 0 20 20">
        {/* the type's real construction, end-on (knowArt) — not a ring-and-dot */}
        <CableSection cls={t.id} tint={t.tint} cx={10} cy={10} R={8.6} fine={false} />
        {open ? <SwatchFill tint={t.tint} /> : null}
        {open ? <SwatchTerminate tint={t.tint} /> : null}
        {open && m.loops && sig === 'light' ? <SwatchLight tint={t.tint} /> : null}
        {open && m.loops && sig === 'breath' ? <SwatchBreath tint={t.tint} /> : null}
        {open && m.loops && sig === 'flow' ? <SwatchFlow tint={t.tint} /> : null}
      </Svg>
    </View>
  );
}

/* ── workbench card ─────────────────────────────────────────────────────── */
function TypeCard({ t, open, viewed, onPress }: { t: CiCableType; open: boolean; viewed: boolean; onPress: () => void }) {
  /** Body rows arrive top-down so the eye reads signal → note → concerns in
   *  the order an installer checks them. */
  const noteRows = t.useNote ? 1 : 0;
  const art = CI_CABLE_TYPE_ART[t.id];
  return (
    // Only the HEAD toggles the card: the open body holds its own press
    // targets (photo, FULL SCREEN) and a nested press fired both.
    <View style={[styles.typeCard, viewed && styles.typeCardSeen]}>
      <Pressable
        style={styles.typeHead}
        onPress={onPress}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        accessibilityLabel={`${t.name}, ${useLabel(t.use).toLowerCase()}${viewed ? ', reviewed' : ''}`}
      >
        <CableSwatch t={t} open={open} />
        <Text style={[styles.typeName, viewed && { color: colors.textPrimary }]} numberOfLines={1}>
          {viewed ? '✓ ' : ''}
          {t.name}
        </Text>
        <Text style={styles.useChip}>{useLabel(t.use)}</Text>
      </Pressable>
      {open ? (
        <View style={styles.typeBody}>
          {/* The photograph (owner 2026-09-25) opens with the card: the real
              cable, cut back, above the words about it. */}
          {art ? (
            <Stagger index={0}>
              <LabPhoto source={art} aspect={CI_CABLE_ART_ASPECT} label={`${t.name}, cut back to show its construction`} />
            </Stagger>
          ) : null}
          {/* The drawing sits ALONGSIDE the photograph (D23): the photo shows
              the real thing, the section names what is inside it. */}
          <Stagger index={0}>
            <ExpandableFigure
              aspect={SECTION_ASPECT}
              title="SECTION"
              render={(fw, fh) => <CableSectionFigure cls={t.id} tint={t.tint} w={fw} h={fh} />}
            />
          </Stagger>
          <Stagger index={0}>
            <Text style={styles.typeSignal}>{t.signal}</Text>
          </Stagger>
          {t.useNote ? (
            <Stagger index={1}>
              <Text style={styles.typeNote}>{t.useNote}</Text>
            </Stagger>
          ) : null}
          <Stagger index={1 + noteRows}>
            <Text style={styles.concernHead}>CHECK BEFORE ROUTING</Text>
          </Stagger>
          {t.concerns.map((c, ci) => (
            <Stagger key={c} index={2 + noteRows + ci}>
              <Text style={styles.concern}>·  {c}</Text>
            </Stagger>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ── the scene ──────────────────────────────────────────────────────────── */
export function KnowScene({ completed, onComplete, openSources }: CiModuleProps) {
  const [openId, setOpenId] = useState<CiCableClass | null>(null);
  const [viewed, setViewed] = useState<Set<CiCableClass>>(() => new Set(completed ? CI_CABLE_TYPES.map((t) => t.id) : []));

  // W16 (2026-09-18): Android-only live region; on iOS the browse count never
  // reached a screen reader. One tap at a time, so safe to speak verbatim.
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(
      `Cable types reviewed: ${viewed.size}`,
    );
  }, [viewed.size]);
  const [ans, setAns] = useState<Record<string, DrillAnswers>>({});
  // Synchronous mirrors (bug hunt 2026-09-29): the lock read the render-time
  // `ans`, so two taps in one frame both passed it — the second replaced a
  // locked answer (or dropped a sibling field) and could fire onComplete twice.
  const ansRef = useRef(ans);
  const firedRef = useRef(completed);

  const pick = <K extends keyof DrillAnswers>(sid: string, field: K, value: DrillAnswers[K]) => {
    const cur = ansRef.current[sid] ?? {};
    if (cur[field] != null) return; // each call locks once made
    const next = { ...ansRef.current, [sid]: { ...cur, [field]: value } };
    ansRef.current = next;
    setAns(next);
    if (!firedRef.current && allAnswered(next)) {
      firedRef.current = true;
      const { dims } = drillScore(next);
      announceComplete('Stage 2 complete. Installation method follows cable type and use case.');
      onComplete(dims);
    }
  };

  const done = allAnswered(ans);
  const summary = done ? drillScore(ans) : null;

  return (
    <View style={{ gap: 14 }}>
      <CiSection title={`THE CABLE WORKBENCH — ${CI_CABLE_TYPES.length} TYPES, TAP TO BROWSE`}>
        <Text style={styles.tintNote}>Training visualization colors — actual field cable colors vary.</Text>
        <View style={{ gap: 7 }}>
          {CI_CABLE_TYPES.map((t, ti) => (
            /* 14 cards: the stagger step is short and CAPPED so nothing below
               the fold is ever waiting on an animation to become tappable. */
            <Stagger key={t.id} index={Math.min(ti, 7) * 0.7} from={8}>
              <TypeCard
                t={t}
                open={openId === t.id}
                viewed={viewed.has(t.id)}
                onPress={() => {
                  setOpenId(openId === t.id ? null : t.id);
                  setViewed((s) => new Set(s).add(t.id));
                }}
              />
            </Stagger>
          ))}
        </View>
        <Text style={styles.browseLine} accessibilityLiveRegion="polite">
          {viewed.size} reviewed — browse freely; the drill below is what completes the stage.
        </Text>
      </CiSection>

      <CiSection title="SCENARIO DRILL — WHAT ARE YOU INSTALLING?">
        <Text style={styles.lead}>
          {/* Why it locks, said (CI-02, owner 2026-11-15: "build waves 1 thru 3"):
              the first call is what the stage scores; the card then shows the
              right one. Scoring is unchanged. */}
          {'Three runs land on your bench. For each: what is it, how long does it stay, where does it go, and what can hurt it? Your first call on each question is the one that scores, so it locks; the card then shows the right call.'}
        </Text>
        {CI_ID_SCENARIOS.map((s, i) => {
          const g = ans[s.id] ?? {};
          const copy = DRILL_COPY[s.id];
          const correctType = cableTypeById(s.cable);
          const order = OPT_ORDER[s.id];
          return (
            <Stagger key={s.id} index={i}>
            <View style={styles.scnCard}>
              <Text style={styles.scnTag}>INSTALLATION {i + 1}</Text>
              <Text style={styles.scnPrompt}>{s.prompt}</Text>

              <Text style={styles.q}>1 · WHAT CABLE IS THIS?</Text>
              <View style={styles.chipWrap}>
                {CLASS_CHOICES[s.id].map((cid) => {
                  const t = cableTypeById(cid);
                  return (
                    <OptionChip
                      key={cid}
                      label={t.name}
                      active={g.cls === cid}
                      disabled={g.cls != null && g.cls !== cid}
                      onPress={() => pick(s.id, 'cls', cid)}
                    />
                  );
                })}
              </View>
              {g.cls != null ? (
                <VerdictBanner verdict={g.cls === s.cable ? 'correct' : 'wrong'} text={`${correctType.name}: ${correctType.signal}.`} />
              ) : null}

              {g.cls != null ? (
                /* The stack advances: the next call rises a beat AFTER the
                   verdict lands, so the learner's eye follows the drill. */
                <Appear delay={QSTEP} style={styles.qGroup}>
                  <Text style={styles.q}>2 · TEMPORARY OR PERMANENT?</Text>
                  <View style={styles.chipWrap}>
                    {(['permanent', 'temporary'] as const).map((u) => (
                      <OptionChip
                        key={u}
                        label={u.toUpperCase()}
                        active={g.use === u}
                        disabled={g.use != null && g.use !== u}
                        onPress={() => pick(s.id, 'use', u)}
                      />
                    ))}
                  </View>
                  {g.use != null ? (
                    <VerdictBanner
                      verdict={g.use === s.use ? 'correct' : 'wrong'}
                      text={`${g.use === s.use ? '' : `This run is ${s.use.toUpperCase()}. `}${copy.use}`}
                    />
                  ) : null}
                </Appear>
              ) : null}

              {g.use != null ? (
                <Appear delay={QSTEP} style={styles.qGroup}>
                  <Text style={styles.q}>3 · THE LIKELY PATHWAY?</Text>
                  <View style={styles.chipCol}>
                    {order.pathway.map((oi) => {
                      const label = s.pathwayOptions[oi];
                      return (
                        <OptionChip
                          key={label}
                          label={label}
                          active={g.pathway === label}
                          disabled={g.pathway != null && g.pathway !== label}
                          onPress={() => pick(s.id, 'pathway', label)}
                        />
                      );
                    })}
                  </View>
                  {g.pathway != null ? (
                    <VerdictBanner
                      verdict={g.pathway === s.pathway ? 'correct' : 'wrong'}
                      text={`${g.pathway === s.pathway ? '' : `The right call: “${s.pathway}.” `}${copy.pathway}`}
                    />
                  ) : null}
                </Appear>
              ) : null}

              {g.pathway != null ? (
                <Appear delay={QSTEP} style={styles.qGroup}>
                  <Text style={styles.q}>4 · THE KEY RISK?</Text>
                  <View style={styles.chipCol}>
                    {order.risk.map((oi) => {
                      const label = s.keyRiskOptions[oi];
                      return (
                        <OptionChip
                          key={label}
                          label={label}
                          active={g.risk === label}
                          disabled={g.risk != null && g.risk !== label}
                          onPress={() => pick(s.id, 'risk', label)}
                        />
                      );
                    })}
                  </View>
                  {g.risk != null ? (
                    <VerdictBanner
                      verdict={g.risk === s.keyRisk ? 'correct' : 'wrong'}
                      text={`${g.risk === s.keyRisk ? '' : `The key risk: “${s.keyRisk}.” `}${copy.risk}`}
                    />
                  ) : null}
                </Appear>
              ) : null}

              {g.risk != null ? (
                <Appear delay={QSTEP} style={styles.docBlock}>
                  <Text style={styles.docHead}>{perScenarioScore(s, g)}/4 CALLS RIGHT · NOW THE PAPERWORK</Text>
                  <RuleFeedback ruleId="label-both-ends" verdict="info" short={s.doc} openSources={openSources} />
                </Appear>
              ) : null}
            </View>
            </Stagger>
          );
        })}

        {done && summary ? (
          <Appear delay={CI_MOTION.quick} style={styles.lessonCard}>
            <Text style={styles.lessonHead}>INSTALLATION METHOD FOLLOWS CABLE TYPE AND USE CASE</Text>
            <Text style={styles.lessonBody}>
              {'Identify what the cable is, what it carries, and how long it stays — the pathway, the protection and the paperwork all follow from those three answers. Even in the same room, a different cable or a different length of time calls for a different installation.'}
            </Text>
            <Text style={styles.lessonScore}>
              Correct calls: {summary.idc + summary.riskc}. Missed: {12 - summary.idc - summary.riskc}. Replay any time.
            </Text>
          </Appear>
        ) : null}
      </CiSection>
    </View>
  );
}

const styles = StyleSheet.create({
  tintNote: { fontFamily: fonts.barlowItalic, fontSize: 12, lineHeight: 16, color: colors.textSub },
  lead: { fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  browseLine: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: colors.textSub },
  /* workbench */
  typeCard: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', paddingVertical: 12, paddingHorizontal: 12, gap: 8 },
  typeCardSeen: { borderColor: 'rgba(55,224,95,.3)' },
  typeHead: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  swatchBox: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  typeName: { flex: 1, fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.textSecondary },
  useChip: { fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1, color: colors.textSub, borderWidth: 1, borderColor: '#2c2c33', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  typeBody: { gap: 5, borderTopWidth: 1, borderTopColor: '#222228', paddingTop: 8 },
  typeSignal: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textPrimary },
  typeNote: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.amberLabel },
  concernHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.2, color: colors.textSub, marginTop: 2 },
  concern: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18.5, color: colors.textSecondary },
  /* drill */
  scnCard: { gap: 10, borderRadius: 12, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#131316', padding: 12 },
  scnTag: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.5, color: colors.amberLabel },
  scnPrompt: { fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20, color: colors.textPrimary },
  q: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.2, color: colors.textSecondary, marginTop: 2 },
  /** Carries the scenario card's own row gap into the animated group. */
  qGroup: { gap: 10 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chipCol: { gap: 7 },
  docBlock: { gap: 6, marginTop: 2 },
  docHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.3, color: colors.textSub },
  /* lesson */
  lessonCard: { gap: 6, borderRadius: 10, borderLeftWidth: 3, borderLeftColor: colors.amber, backgroundColor: '#151310', padding: 12 },
  lessonHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.4, color: colors.amber },
  lessonBody: { fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  lessonScore: { fontFamily: fonts.mono, fontSize: 12.5, color: colors.amberLabel },
});
