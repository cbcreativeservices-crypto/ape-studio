/**
 * Lesson 1 — Electricity in professional audio (Grounding & Electrical
 * Fundamentals, Phase 4 pilot). A Rack Unit page (PageDef `rack`):
 *
 *   STAGE  the circuit drawing with its KEY (art/circuit/scene.tsx), pinned;
 *          the bezel's read-only readouts V · VOLTS, R · OHMS, I · AMPS (with
 *          mA) and P · WATTS, all from the Phase 3 engine (idealResistiveLoad
 *          → the Calculator Lab's ohmspower). FULL SCREEN on.
 *   WELL   what the display shows (the lesson's own state captions, live),
 *          then the reading: purpose, points, the drawing's caption, the
 *          simulator's intro, three QUICK CHECKS (scored by choice id; a wrong
 *          answer explains and never locks), the takeaway, the glossary's
 *          words, MORE DETAIL (closed), and the rack's in-flow NEXT / FINISH.
 *   DOCK   every control: VOLTS and RESISTANCE (sliders that follow the
 *          finger, D75; RESISTANCE on the E12 series = a log taper), SWITCH
 *          and VIEW (tap keys), SHORT (DEMO) (a toggle).
 *
 * Every word the learner reads comes from data/lesson01.ts; the page adds
 * only the chrome (section heads, button words). No sound on this page.
 * Progress: local only. The page marks itself done (PagedLab manualDone) once
 * every quick check is answered correctly; no labCompletion call yet (Phase 6).
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { useGlossaryOpener } from '../../../../features/glossary/glossaryLink';
import { WalkAnchor } from '../../../../features/lab/walkthrough/WalkAnchor';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { WalkBinding, WalkSetters } from '../../../../features/lab/walkthrough/types';
import { LESSON_01 } from '../data/lesson01';
import type { Interaction, QuickCheck, SimState } from '../labTypes';
import { idealResistiveLoad, lesson01StateId, shortCircuitDemo } from '../engine/idealResistiveLoad';
import { GroundingCircuitStage, type CircuitStageState } from '../art/circuit/scene';
import { OHM_STEPS, START, VOLT_STEPS, fmtAmps, fmtMilliamps, fmtOhms, fmtVolts, fmtWatts, laneOf, stepAt, type SwitchPos, type ViewId } from '../art/circuit/model';
import { STOP_RED, StopGlyph, cardStyles } from './DecisionCards';
import { GROUNDING_WALKS } from './groundingGuides';

type Sim = Extract<Interaction, { kind: 'simulator' }>;
const L = LESSON_01;
const SIM = L.interaction as Sim;
const STATE: Readonly<Record<string, SimState>> = Object.fromEntries(SIM.states.map((s) => [s.id, s]));
const CTL = Object.fromEntries(SIM.controls.map((c) => [c.id, c])) as Record<'volts' | 'resistance' | 'switch' | 'view' | 'short', Sim['controls'][number]>;
const WALK = GROUNDING_WALKS[1];

/** The one sentence the stage says about itself (charter §12: the
 *  simplification said once, in plain words). */
const MODEL_NOTE = 'A simplified model of a virtual circuit; the arrows show direction, not speed.';

/** Glass height on a tall phone (the drawing and its key share it); a phone
 *  under 760 pt keeps the rack's own rule. */
function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(290, Math.min(360, Math.round(winH * 0.42)));
}

export function Lesson01Page({ ctx, walkHost = false }: { ctx: PageCtx; walkHost?: boolean }) {
  const [volts, setVolts] = useState<number>(START.volts);
  const [ohms, setOhms] = useState<number>(START.ohms);
  const [sw, setSw] = useState<SwitchPos>(START.switchPos);
  const [view, setView] = useState<ViewId>(START.view);
  const [short, setShort] = useState<boolean>(START.short);
  // SHORT (DEMO) is a picture of the CIRCUIT with the loop complete. It is laid OVER the student's own SWITCH and
  // VIEW, which are never written by the demo, so both read as the student left them when the demo ends (audit
  // pass 2, G2-029: the demo used to set SWITCH to CLOSED and VIEW to CIRCUIT and leave them there).
  const closed = short || sw === 'closed';
  const shownView: ViewId = short ? 'circuit' : view;
  // Every pick is a change the guide sees: picking the option that is already selected reported none, so a step
  // that asked for it could not finish (audit pass 2, G2-001). `picks` counts the picks.
  const [picks, setPicks] = useState(0);
  const result = useMemo(() => idealResistiveLoad(volts, ohms, closed), [volts, ohms, closed]);
  const stateId = lesson01StateId({ volts, ohms, switchClosed: closed, short });
  const { height: winH } = useWindowDimensions();

  // Any other control ends the short demo, so nothing is ever moved silently.
  const endShort = () => setShort(false);
  const pickSwitch = (p: SwitchPos) => {
    endShort();
    setSw(p);
    setPicks((n) => n + 1);
  };
  const pickView = (v: ViewId) => {
    endShort();
    setView(v);
    setPicks((n) => n + 1);
  };
  // The demo never writes SWITCH or VIEW (see `closed` and `shownView` above).
  const toggleShort = () => setShort((on) => !on);

  const stageState: CircuitStageState = {
    volts,
    ohms,
    closed,
    view: shownView,
    short,
    result,
    shortAlert: STATE.short?.alert ?? shortCircuitDemo().message,
    keyItems: L.figure.key,
  };

  // ── readouts (read-only bezel) ─────────────────────────────────────────
  const bezel: BezelItem[] = short
    ? [
        { k: 'V · VOLTS', kNarrow: 'V', v: 'LIMITED', vA11y: 'Voltage: current-limited source', tint: colors.orange },
        { k: 'R · OHMS', kNarrow: 'R', v: 'BYPASSED', vA11y: 'Resistance: bypassed by the short' },
        { k: 'I · AMPS', kNarrow: 'I', v: 'WARNING', sub: 'no number', vA11y: 'Current: a warning, no number', tint: '#ff6b5e', flex: 1.2 },
        { k: 'P · WATTS', kNarrow: 'P', v: 'WARNING', sub: 'no number', vA11y: 'Power: a warning, no number', tint: '#ff6b5e' },
      ]
    : result.ok
      ? [
          { k: 'V · VOLTS', kNarrow: 'V', v: fmtVolts(result.sourceVolts), caption: 'the push' },
          { k: 'R · OHMS', kNarrow: 'R', v: fmtOhms(result.ohms), caption: 'opposes flow' },
          {
            k: 'I · AMPS',
            kNarrow: 'I',
            v: fmtAmps(result.amps),
            sub: fmtMilliamps(result.amps),
            vA11y: `${fmtAmps(result.amps)}, ${fmtMilliamps(result.amps)}`,
            tint: closed ? colors.amber : colors.textSub,
            flex: 1.2,
            caption: 'the flow',
          },
          { k: 'P · WATTS', kNarrow: 'P', v: fmtWatts(result.watts), tint: closed ? colors.amber : colors.textSub, caption: 'heat in R' },
        ]
      : [{ k: 'READOUT', v: 'NO VALUE', vA11y: result.message, tint: colors.orange }];

  // ── the dock (every control) ───────────────────────────────────────────
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'volts',
      label: CTL.volts.label,
      // The guide asks for this slider by name (lane:volts); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'volts',
      value: laneOf(VOLT_STEPS, volts),
      onChange: (v) => {
        endShort();
        setVolts(stepAt(VOLT_STEPS, v));
      },
      format: (v) => fmtVolts(stepAt(VOLT_STEPS, v)),
      steps: VOLT_STEPS.length,
    },
    {
      kind: 'fader',
      id: 'resistance',
      label: CTL.resistance.label,
      // The guide asks for this slider by name (lane:resistance); the rack binds a requested slider by `anchor` (S2-009).
      anchor: 'resistance',
      value: laneOf(OHM_STEPS, ohms),
      onChange: (v) => {
        endShort();
        setOhms(stepAt(OHM_STEPS, v));
      },
      format: (v) => fmtOhms(stepAt(OHM_STEPS, v)),
      steps: OHM_STEPS.length,
    },
    {
      kind: 'options',
      id: 'switch',
      label: CTL.switch.label,
      valueLabel: closed ? 'CLOSED' : 'OPEN',
      options: [
        { id: 'open', label: 'OPEN', blurb: STATE.open?.caption },
        { id: 'closed', label: 'CLOSED', blurb: STATE.closed?.caption },
      ],
      selectedId: closed ? 'closed' : 'open',
      onSelect: (id) => pickSwitch(id === 'closed' ? 'closed' : 'open'),
      sticky: true,
    },
    {
      kind: 'options',
      id: 'view',
      label: CTL.view.label,
      valueLabel: shownView === 'ac_dc' ? 'AC / DC' : 'CIRCUIT',
      options: [
        { id: 'circuit', label: 'CIRCUIT', blurb: 'The battery, switch, ammeter and resistor in one loop, with its readouts.' },
        { id: 'ac_dc', label: 'AC / DC', blurb: CTL.view.note?.replace(/^Tap key: CIRCUIT or AC \/ DC\. /, '') },
      ],
      selectedId: shownView,
      onSelect: (id) => pickView(id === 'ac_dc' ? 'ac_dc' : 'circuit'),
      sticky: true,
    },
    { kind: 'toggle', id: 'short', label: CTL.short.label, value: short, onToggle: toggleShort, labelLines: 2 },
  ];

  // ── the walkthrough's view of this page (real units, control ids from the data)
  // SWITCH and VIEW are reported as the student set them, never as the SHORT (DEMO) picture shows them.
  const walkState = useWalkState({ volts, resistance: ohms, switch: sw, view, short, picks });
  const walkSetters = useMemo<WalkSetters>(
    () => ({
      volts: { set: (v) => typeof v === 'number' && (setShort(false), setVolts(stepAt(VOLT_STEPS, laneOf(VOLT_STEPS, v)))), slider: true },
      resistance: { set: (v) => typeof v === 'number' && (setShort(false), setOhms(stepAt(OHM_STEPS, laneOf(OHM_STEPS, v)))), slider: true },
      switch: { set: (v) => (setShort(false), setSw(v === 'closed' ? 'closed' : 'open')) },
      view: { set: (v) => (setShort(false), setView(v === 'ac_dc' ? 'ac_dc' : 'circuit')) },
      // SHORT (DEMO) gets no setter: a hazard picture is always the learner's own tap.
    }),
    [],
  );
  const walk: WalkBinding = { walk: WALK, state: walkState, setters: walkSetters };

  // ── quick checks: local results, scored by choice id ───────────────────
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const allRight = L.checks.every((q) => (answers[q.id] ?? []).includes(q.correctId));
  useEffect(() => {
    if (allRight && !ctx.isDone) ctx.markDone();
    // ctx.markDone is stable per page; isDone guards a second mark
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allRight]);

  // ── what the display shows now (the lesson's own words) ────────────────
  const shown: SimState[] =
    shownView === 'ac_dc' ? [STATE.trace_dc, STATE.trace_ac].filter(Boolean) : stateId ? [STATE[stateId]].filter(Boolean) : [];

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => <GroundingCircuitStage w={w} h={h} st={stageState} />,
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel,
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: 'grounding.l01',
        }}
        params={params}
        initialParam="volts"
      >
        <View style={styles.well}>
          <View style={[styles.now, short && styles.nowAlert]} accessibilityLiveRegion="polite">
            <Text style={[styles.nowHead, short && { color: '#ff6b5e' }]}>WHAT THE DISPLAY SHOWS</Text>
            {shown.length === 0 && !result.ok ? <Text style={styles.nowText}>{result.message}</Text> : null}
            {shown.map((s) => (
              <View key={s.id} style={styles.nowItem}>
                <Text style={styles.nowLabel}>{s.label}</Text>
                <Text style={styles.nowText}>{s.caption}</Text>
                {s.alert ? (
                  <View style={styles.alert}>
                    <Text style={styles.alertHead}>⚠ WARNING</Text>
                    <Text style={styles.alertText}>{s.alert}</Text>
                  </View>
                ) : null}
              </View>
            ))}
          </View>

          <Section title="WHY THIS MATTERS">
            <Text style={styles.p}>{L.purpose}</Text>
          </Section>

          <Section title="KEY IDEAS">
            {L.points.map((p, i) => (
              <View key={i} style={styles.point}>
                <Text style={styles.bullet}>•</Text>
                <Text style={[styles.p, styles.pointText]}>{p}</Text>
              </View>
            ))}
          </Section>

          <Section title="THE DRAWING">
            <Text style={styles.p}>{L.figure.caption}</Text>
          </Section>

          <Section title="TRY IT">
            <Text style={styles.p}>{SIM.intro}</Text>
            <View style={styles.controls}>
              {SIM.controls.map((c) => (
                <View key={c.id} style={styles.controlRow}>
                  <Text style={styles.controlName}>{c.range ? `${c.label} · ${c.range}` : c.label}</Text>
                  {c.note ? <Text style={styles.controlNote}>{c.note}</Text> : null}
                </View>
              ))}
            </View>
            <Text style={styles.dockHint}>Every control is in the dock at the bottom of the screen.</Text>
          </Section>

          <WalkAnchor id="ge.01.checks" style={styles.checks}>
            <Text style={styles.sectionHead}>QUICK CHECKS</Text>
            {L.checks.map((q, i) => (
              <CheckCard
                key={q.id}
                n={i + 1}
                q={q}
                tried={answers[q.id] ?? []}
                onPick={(id) => setAnswers((a) => ({ ...a, [q.id]: [...(a[q.id] ?? []).filter((x) => x !== id), id] }))}
              />
            ))}
            {allRight ? <Text style={styles.allRight}>✓ Every quick check is answered correctly.</Text> : null}
          </WalkAnchor>

          <View style={styles.takeaway}>
            <Text style={styles.takeHead}>TAKEAWAY</Text>
            <Text style={styles.takeText}>{L.takeaway}</Text>
          </View>

          <GlossaryChips names={L.glossary} />

          {L.details?.length ? (
            <Section title="MORE DETAIL">
              {L.details.map((d) => (
                <DetailToggle key={d.title} title={d.title} body={d.body} />
              ))}
            </Section>
          ) : null}
        </View>
      </RackUnit>
      {walkHost ? <WalkthroughHost binding={walk} /> : null}
    </>
  );
}

/* ── pieces ──────────────────────────────────────────────────────────────── */

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionHead}>{title}</Text>
      {children}
    </View>
  );
}

/** One quick check. Choices are scored by id. Every choice picked shows its
 *  "why"; a wrong pick explains and the question stays open (never locks);
 *  once the right one is picked, every choice's "why" shows. */
function CheckCard({ n, q, tried, onPick }: { n: number; q: QuickCheck; tried: string[]; onPick: (id: string) => void }) {
  const right = tried.includes(q.correctId);
  const last = tried[tried.length - 1];
  return (
    <View style={[styles.check, right && styles.checkRight]}>
      <Text style={styles.checkNum}>{right ? `✓ CHECK ${n}` : `CHECK ${n}`}</Text>
      <Text style={styles.checkPrompt}>{q.prompt}</Text>
      {q.choices.map((c) => {
        const picked = tried.includes(c.id);
        const isRight = c.id === q.correctId;
        const showWhy = picked || right;
        // A choice the lesson marks dangerous is a STOP WORK answer, never an ordinary "Not quite." (audit pass 2, G2-008).
        const stop = picked && !isRight && !!c.dangerous;
        const tone = picked ? (isRight ? 'right' : stop ? 'stop' : 'wrong') : 'idle';
        return (
          <View key={c.id} style={styles.choiceWrap}>
            <Pressable
              onPress={() => onPick(c.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: last === c.id }}
              accessibilityLabel={`${c.text.replace(/\.$/, '')}${picked ? (isRight ? '. Correct.' : stop ? '. Stop work.' : '. Not quite.') : ''}`}
              style={({ pressed }) => [styles.choice, tone === 'right' && styles.choiceRight, tone === 'wrong' && styles.choiceWrong, tone === 'stop' && cardStyles.choiceStop, pressed && styles.choicePressed]}
            >
              <Text style={[styles.choiceMark, tone === 'right' && { color: colors.green }, tone === 'wrong' && { color: colors.orange }, tone === 'stop' && { color: STOP_RED }]}>{tone === 'right' ? '✓' : tone === 'wrong' || tone === 'stop' ? '✕' : '○'}</Text>
              <Text style={styles.choiceText}>{c.text}</Text>
            </Pressable>
            {showWhy ? (
              stop ? (
                <View style={cardStyles.stopBox} accessibilityLiveRegion={last === c.id ? 'polite' : 'none'}>
                  <View style={cardStyles.stopHeadRow}>
                    <StopGlyph size={15} />
                    <Text style={cardStyles.stopHead}>STOP WORK</Text>
                  </View>
                  <Text style={cardStyles.stopText}>{c.why}</Text>
                </View>
              ) : (
                <Text style={[styles.why, isRight ? styles.whyRight : picked ? styles.whyWrong : null]} accessibilityLiveRegion={last === c.id ? 'polite' : 'none'}>
                  {/* the data's own "Right." already says it: never "Correct. Right." (audit pass 2, G2-006) */}
                  {isRight ? (/^Right\b/.test(c.why) ? '' : 'Correct. ') : picked ? 'Not quite. ' : ''}
                  {c.why}
                </Text>
              )
            ) : null}
          </View>
        );
      })}
      {!right && last ? <Text style={styles.tryAgain}>Try another answer.</Text> : null}
    </View>
  );
}

/** The lesson's glossary words: each opens the in-place glossary popup. Only
 *  the names the lesson lists (verified live names). */
function GlossaryChips({ names }: { names: readonly string[] }) {
  const open = useGlossaryOpener();
  if (!names.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.sectionHead}>GLOSSARY · TAP A WORD</Text>
      <View style={styles.chips}>
        {names.map((name) => (
          <Pressable
            key={name}
            onPress={open ? () => open(name) : undefined}
            disabled={!open}
            accessibilityRole="button"
            accessibilityLabel={`${name}: open its glossary card`}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
          >
            <Text style={styles.chipText}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/** A "More detail" block: closed until the learner opens it. */
function DetailToggle({ title, body }: { title: string; body: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.detail}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.detailHead}>
        <Text style={styles.detailMark}>{open ? '▾' : '▸'}</Text>
        <Text style={styles.detailTitle}>{title}</Text>
      </Pressable>
      {open ? body.map((b, i) => <Text key={i} style={styles.p}>{b}</Text>) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  well: { gap: 14, paddingBottom: 8 },
  now: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(111,168,255,0.5)', backgroundColor: 'rgba(111,168,255,0.07)', padding: 10, gap: 6 },
  nowAlert: { borderColor: 'rgba(255,107,94,0.6)', backgroundColor: 'rgba(255,107,94,0.06)' },
  nowHead: { color: '#9fd0ff', fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.4 },
  nowItem: { gap: 3 },
  nowLabel: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.6 },
  nowText: { color: colors.textPrimary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  alert: { marginTop: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,107,94,0.75)', backgroundColor: 'rgba(40,10,8,0.6)', padding: 9, gap: 3 },
  alertHead: { color: '#ff6b5e', fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2 },
  alertText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  section: { gap: 8 },
  sectionHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.6 },
  p: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 14.5, lineHeight: 21 },
  point: { flexDirection: 'row', gap: 8 },
  bullet: { color: colors.amber, fontFamily: fonts.barlowSemiBold, fontSize: 14.5, lineHeight: 21 },
  pointText: { flex: 1 },
  controls: { gap: 6 },
  controlRow: { borderLeftWidth: 2, borderLeftColor: colors.amber, paddingLeft: 9, gap: 1 },
  controlName: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.8 },
  controlNote: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19 },
  dockHint: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 13, lineHeight: 18 },
  checks: { gap: 10 },
  check: { borderRadius: 12, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#0f0f12', padding: 12, gap: 8 },
  checkRight: { borderColor: 'rgba(55,224,95,0.55)' },
  checkNum: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 1.4 },
  checkPrompt: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 21 },
  choiceWrap: { gap: 5 },
  choice: { flexDirection: 'row', gap: 9, alignItems: 'flex-start', borderRadius: 9, borderWidth: 1, borderColor: '#34343c', backgroundColor: '#121216', paddingHorizontal: 10, paddingVertical: 10, minHeight: 44 },
  choiceRight: { borderColor: colors.green, backgroundColor: '#0f2416' },
  choiceWrong: { borderColor: 'rgba(255,138,30,0.7)', backgroundColor: 'rgba(255,138,30,0.07)' },
  choicePressed: { opacity: 0.75 },
  choiceMark: { color: colors.textMuted, fontFamily: fonts.oswaldSemiBold, fontSize: 14, lineHeight: 20, width: 14, textAlign: 'center' },
  choiceText: { flex: 1, color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 14.5, lineHeight: 20 },
  why: { color: colors.textSub, fontFamily: fonts.barlowRegular, fontSize: 13.5, lineHeight: 19, paddingLeft: 33, paddingRight: 4 },
  whyRight: { color: '#bdf5cb' },
  whyWrong: { color: '#ffd0a6' },
  tryAgain: { color: colors.orange, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
  allRight: { color: colors.green, fontFamily: fonts.barlowSemiBold, fontSize: 14, lineHeight: 20 },
  takeaway: { borderLeftWidth: 3, borderLeftColor: colors.amber, paddingLeft: 11, paddingVertical: 2, gap: 4 },
  takeHead: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.6 },
  takeText: { color: colors.textPrimary, fontFamily: fonts.barlowSemiBold, fontSize: 15, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: '#34343c', paddingHorizontal: 12, paddingVertical: 6, minHeight: 44, justifyContent: 'center' },
  chipPressed: { borderColor: colors.cyanBright, backgroundColor: 'rgba(127,212,255,0.08)' },
  chipText: { color: '#9fbede', fontFamily: fonts.barlowMedium, fontSize: 14 },
  detail: { borderRadius: 10, borderWidth: 1, borderColor: '#26262c', backgroundColor: '#0d0d10', paddingHorizontal: 10, paddingVertical: 4, gap: 8 },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  detailMark: { color: colors.amber, fontFamily: fonts.oswaldMedium, fontSize: 14, width: 14 },
  detailTitle: { flex: 1, color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 13.5, letterSpacing: 0.6 },
});
