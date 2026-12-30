/**
 * Electronics Workbench lab — the ONE page every simulator lesson runs on
 * (Lessons 2 to 17 and 19). A Rack Unit page (PageDef `rack`), to the
 * Grounding lab's approved lesson layout:
 *
 *   STAGE  the lesson's drawing with its KEY (bench/BenchStage), pinned; the
 *          bezel's read-only readouts; the one MODEL line as the display's
 *          honesty note; FULL SCREEN on.
 *   WELL   WHAT THE DISPLAY SHOWS (the lesson's own state captions, live; a
 *          refusal in words), YOUR TASK, the reading, three QUICK CHECKS, the
 *          takeaway, the glossary's words, MORE DETAIL (closed), and the
 *          rack's in-flow NEXT / FINISH.
 *   DOCK   every control (charter: controls live in the bottom dock only).
 *          3 to 4 positions = a tap key; a range = the shared slider. A
 *          control that changes the circuit is LOCKED while POWER is ON, with
 *          the reason in words.
 *
 * The page holds NO lesson: the lesson's `LessonBench` (benches/*.ts) gives
 * the starting settings, the controls and the pure `view` from settings to
 * display; every word comes from the lesson's data file. No sound (default
 * E12). Progress: this device's PagedLab copy; the page marks itself done
 * once the task is done and every quick check is answered correctly.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import type { PageCtx } from '../../kit/PagedLab';
import { WalkthroughHost } from '../../../../features/lab/walkthrough/WalkthroughHost';
import { useWalkState } from '../../../../features/lab/walkthrough/useWalkState';
import type { Walk, WalkBinding, WalkSetters, WalkValue } from '../../../../features/lab/walkthrough/types';
import type { Interaction, SimState } from '../labTypes';
import { BenchStage } from '../bench/BenchStage';
import { POWER_LOCK_REASON, fromLane, isPowered, stepFromLane, stepToLane, toLane, type BenchValues, type DockControl, type LessonBench } from '../bench/benchTypes';
import { lessonScope, useEwMemory } from './pageMemory';
import { End, MODEL_NOTE, NowBox, Reading, TaskBox, ewAnchor, partStyles, taskDone, useChecks } from './lessonParts';

type Sim = Extract<Interaction, { kind: 'simulator' }>;

/** The glass height on a tall phone (the Grounding lab's rule): a schematic with its key needs the room. */
export function glassHeight(winH: number): number | undefined {
  if (!(winH >= 760)) return undefined;
  return Math.max(300, Math.min(390, Math.round(winH * 0.45)));
}

/** The reason a control is locked now, or undefined. */
export function lockReason(c: DockControl, v: BenchValues): string | undefined {
  if (c.circuit && isPowered(v)) return POWER_LOCK_REASON;
  return c.lockedWhen?.(v) ?? undefined;
}

export function BenchLessonPage({ bench, ctx, walk, walkHost = false }: { bench: LessonBench; ctx: PageCtx; walk?: Walk; walkHost?: boolean }) {
  const L = bench.lesson;
  const SIM = L.interaction as Sim;
  const STATE = useMemo<Readonly<Record<string, SimState>>>(() => Object.fromEntries(SIM.states.map((s) => [s.id, s])), [SIM]);
  const LABEL = useMemo<Readonly<Record<string, string>>>(() => Object.fromEntries(SIM.controls.map((c) => [c.id, c.label])), [SIM]);

  // The bench, the YOUR TASK lines and the quick checks are as the learner left them (HOLD 9, owner 2026-12-16:
  // "Remember the bench"; pageMemory.ts says for how long and for whom).
  const scope = lessonScope(L.num);
  const [v, setV] = useEwMemory<BenchValues>(scope, 'bench', bench.start);
  // Every pick is a change the guide sees, also a pick of the option that is already selected.
  const [picks, setPicks] = useState(0);
  const [seen, setSeen] = useEwMemory<ReadonlySet<string>>(scope, 'seen', () => new Set());
  const { height: winH } = useWindowDimensions();

  const view = useMemo(() => bench.view(v), [bench, v]);
  const shown = useMemo(() => view.states.map((id) => STATE[id]).filter((s): s is SimState => !!s), [view.states, STATE]);
  const stateKey = view.states.join('|');
  useEffect(() => {
    setSeen((prev) => {
      const add = view.states.filter((id) => !prev.has(id));
      if (!add.length) return prev;
      const next = new Set(prev);
      add.forEach((id) => next.add(id));
      return next;
    });
    // the ids are in stateKey
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateKey]);

  const change = useCallback(
    (id: string, value: string | number) => {
      setV((cur) => {
        const next = { ...cur, [id]: value };
        return bench.settle ? bench.settle(next, id) : next;
      });
    },
    [bench],
  );
  /** The guide's "Show me" changes a control only where the dock would: a control its lock holds (POWER is ON, a
   *  view it does not work in) is left as it is, checked against the values at the moment of the change, and the
   *  card's "First, …" lines say what to do (bug hunt 2, 2026-12-16: Show me fitted a part with POWER ON). */
  const guidedChange = useCallback(
    (c: DockControl, value: string | number) => {
      setV((cur) => {
        if (lockReason(c, cur)) return cur;
        const next = { ...cur, [c.id]: value };
        return bench.settle ? bench.settle(next, c.id) : next;
      });
    },
    [bench],
  );

  // ── the dock ───────────────────────────────────────────────────────────
  const params: DockParam[] = bench.controls.map((c): DockParam => {
    const label = LABEL[c.id] ?? c.id.toUpperCase();
    const locked = lockReason(c, v);
    if (c.kind === 'keys') {
      const sel = String(v[c.id] ?? '');
      return {
        kind: 'options',
        id: c.id,
        label,
        valueLabel: c.options.find((o) => o.id === sel)?.label ?? '',
        options: c.options.map((o) => ({ id: o.id, label: o.label, blurb: o.blurb })),
        selectedId: sel,
        onSelect: (id) => {
          change(c.id, id);
          setPicks((n) => n + 1);
        },
        sticky: true,
        locked,
      };
    }
    if (c.kind === 'steps') {
      return {
        kind: 'fader',
        id: c.id,
        label,
        value: stepToLane(c, String(v[c.id] ?? '')),
        onChange: (t) => change(c.id, stepFromLane(c, t).id),
        format: (t) => stepFromLane(c, t).label,
        formatShort: (t) => stepFromLane(c, t).short ?? stepFromLane(c, t).label,
        steps: c.options.length,
        locked,
      };
    }
    if (c.kind === 'slider') {
      const x = typeof v[c.id] === 'number' ? (v[c.id] as number) : c.min;
      return {
        kind: 'fader',
        id: c.id,
        label,
        value: toLane(c, x),
        onChange: (t) => change(c.id, fromLane(c, t)),
        format: (t) => c.format(fromLane(c, t)),
        formatShort: c.formatShort ? (t) => c.formatShort!(fromLane(c, t)) : undefined,
        steps: c.steps,
        locked,
      };
    }
    return { kind: 'action', id: c.id, label: c.label, onPress: () => setPicks((n) => n + 1), disabled: !!locked };
  });

  // ── the walkthrough's view of this page ────────────────────────────────
  const walkState = useWalkState({ ...(v as Record<string, WalkValue>), state: view.states[0] ?? '', refused: !!view.refused, picks });
  const walkSetters = useMemo<WalkSetters>(() => {
    const out: Record<string, { set: (x: WalkValue) => void; slider?: boolean; pos?: (x: number) => number }> = {};
    for (const c of bench.controls) {
      if (c.kind === 'keys') out[c.id] = { set: (x) => guidedChange(c, String(x)) };
      else if (c.kind === 'steps') out[c.id] = { set: (x) => guidedChange(c, String(x)), slider: true };
      else if (c.kind === 'slider') out[c.id] = { set: (x) => guidedChange(c, Number(x)), slider: true, pos: (x) => toLane(c, x) };
    }
    return out;
  }, [bench, guidedChange]);
  // NO `blocked` LIST FOR THE GUIDE. The guide's `blocked` is for a control that cannot be used at all (▶ on the
  // web): the card prints the reason on EVERY step whose rule names that control, and offers NEXT past the step.
  // This lab's locks are ones the student lifts (POWER OFF), and a step's rule also names the settings it keeps.
  // Seen in the browser on 2026-12-15, Lesson 2 step 6 "Tap SWITCH and pick CLOSED": the card added "POWER is ON.
  // Set POWER to OFF before you change the circuit.", because the kept WIRING is locked while POWER is ON, though
  // the step is done WITH the power on. A locked key says its own reason when it is tapped (the rack's lock note).

  const done = taskDone(L.task, seen);
  const workDone = done.every(Boolean);
  const { answers, allRight, pick } = useChecks(L.checks, ctx, workDone, scope);
  const binding: WalkBinding | null = walk ? { walk, state: walkState, setters: walkSetters } : null;

  return (
    <>
      <RackUnit
        stage={{
          render: (w, h) => (
            <BenchStage w={w} h={h} panels={view.panels} summary={view.summary} keyItems={L.figure.key} keyCells={bench.keyCells} keyHere={view.keyHere} keyAnchor={ewAnchor(L.num, 'key')} />
          ),
          size: 'L',
          phoneHeight: glassHeight(winH),
          minWell: 96,
          bezel: [...view.bezel],
          modelNote: MODEL_NOTE,
          fullScreen: true,
          captionsId: `electronics.l${String(L.num).padStart(2, '0')}`,
        }}
        params={params}
        initialParam={bench.initialParam ?? bench.controls[0]?.id}
      >
        <View style={partStyles.well}>
          <NowBox shown={shown} alertHead={view.refused ? 'THE BENCH DOES NOT ALLOW THIS' : '⚠ WARNING'} />
          {L.task?.length ? <TaskBox num={L.num} task={L.task} done={done} /> : null}
          <Reading L={L} intro={SIM.intro} controls={SIM.controls} />
          <End L={L} answers={answers} allRight={allRight} workDone={workDone} onPick={pick} />
        </View>
      </RackUnit>
      {walkHost && binding ? <WalkthroughHost binding={binding} /> : null}
    </>
  );
}
