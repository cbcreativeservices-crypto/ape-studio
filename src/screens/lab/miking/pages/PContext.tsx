/**
 * Page 4 — STUDIO OR LIVE (blueprint §7 row 4; lesson L51-L69).
 *
 * REBUILT 2026-10-04 (reviews: audio M2, cognitive M1/M7/M8):
 *   • the MONITORS stay where a stage puts them (typical positions); the
 *     learner AIMS THE MIC (left–right, up–down) and picks its PATTERN — "aim
 *     nulls according to the actual pattern" (L68). Moving the monitor round
 *     the mic taught the opposite move.
 *   • The mic is OUTSIDE the front head (the "just outside" starting point),
 *     where free-field reasoning is defensible. The downstage wedge faces the
 *     mic's rear: a null can help. The drummer's own fill sits in FRONT of the
 *     mic: no null reaches it, and the drum itself lies in that path — the
 *     readout says so (solidOnPath) instead of printing a free-field number.
 *   • A null never prints a number: "deep null" (M3/M8).
 *   • STUDIO is a real activity: the decision card for the studio column.
 *   • Try before tell: a prediction first; the NULL cell reads "?" until the
 *     learner has predicted and turned the mic; the explanation follows.
 * Feedback is never provoked (L69).
 * Credit: the downstage wedge within ±15° (illustrative tolerance) of a null
 * BY THE LEARNER'S AIM OR PATTERN, in LIVE + the studio card + two checks.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import type { MicPattern, MicPose, PatternId, ViewBox, ViewId, Vec3 } from '../engine/model/types.ts';
import { useRig, type Rig } from '../engine/scene/useRig.ts';
import { previewMemo, stopWordOf } from '../engine/scene/placementDock.ts';
import { PlacementScene, type PlacementSceneProps } from '../engine/scene/PlacementScene';
import { PatternInset, patternInsetBadge } from '../engine/scene/PatternInset';
import { sceneLabel } from '../engine/scene/sceneWords.ts';
import { solidOnPath } from '../engine/geometry/collision.ts';
import { arrivalAngle, gainDb, nearNull, nullAngles } from '../engine/physics/polar.ts';
import { fmtAngle, fmtDb, fmtIdealPickup, isDeepNull } from '../engine/model/units.ts';
import { PageSteps, type MikingStep } from '../engine/steps';
import { Body, Card, Landing, Note, Point, PredictCard, ScenarioList } from '../engine/kit';
import type { PageProps } from './pageTypes';
import { copyOf } from '../engine/model/copy.ts';
import { viewToggle } from '../engine/scene/viewToggle.ts';

const NULL_TOL = 15; // deg: "in the null" tolerance (the lab's, ruling §16.4)
/** A mic this steep turns on its own axis under LEFT–RIGHT (cos 80° of the
 *  move, none at 90°): the aim barely moves, so only tilt is offered. Read off
 *  the mic's real start: useRig tilts a mic clear of a part it would start
 *  inside, so the zone's own angle can be 30° steeper than the mic (C11). */
const TILT_ONLY_EL = 60;

/** The same pose in every field the readouts use. */
export function samePose(a: MicPose, b: MicPose): boolean {
  'worklet';
  return a.az === b.az && a.el === b.el && a.p.x === b.p.x && a.p.y === b.p.y && a.p.z === b.p.z;
}

/**
 * The pose as an "Aim the rejection" page SHOWS it while AIM rides: whole
 * degrees, whole millimetres (round 2 M1, owner 2026-11-25). The lane itself
 * moves in whole degrees, but a far tap's glide reaches the shared pose in
 * fractional sub-steps, one per frame; rounded, those collapse into the
 * degrees the cells can show (OFF AXIS in 5° steps, PICKUP to 0.1 dB), so
 * React hears only of a pose the page would show differently.
 */
export function shownPose(p: MicPose): MicPose {
  'worklet';
  return { p: { x: Math.round(p.p.x), y: Math.round(p.p.y), z: Math.round(p.p.z) }, az: Math.round(p.az), el: Math.round(p.el) };
}

/**
 * The pose an "Aim the rejection" page reads its inset's amber dot and its
 * OFF AXIS / PICKUP / REJECTION cells from (fix-first 15 item 4, owner
 * 2026-11-25). The AIM lane is a PREVIEW lane: it writes the rig's shared
 * pose (rig.pose.A) and commits on release, so a number read from the SAVED
 * pose stood still while the mic turned. This mirrors the same shared pose
 * the Placement page's live strip and the two-mic comb read, through the same
 * reaction the live strip uses on web (PlacementScene useLiveText): it reaches
 * React only while the lane rides (ride → rest) and only when the SHOWN pose
 * changes (shownPose: whole degrees), so the page re-renders at most once per
 * degree, never per glide frame. A release during a far tap's glide keeps the
 * mirror (still following the glide) until the commit lands, i.e. until
 * rig.version changes (round 2 M2), so the numbers never jump back to the old
 * saved pose for a moment. At rest it is the saved pose, exactly as before;
 * the release still commits the saved pose (rig.commit), unchanged.
 */
export function useAimRide(rig: Rig): { pose: MicPose; ride: () => void; rest: () => void } {
  const sv = rig.pose.A;
  const riding = useRef(false);
  // rig.version at the release, while its commit has not landed yet (M2).
  const owed = useRef<number | null>(null);
  const [seen, setSeen] = useState<MicPose | null>(null);
  const see = useCallback((p: MicPose) => {
    if (riding.current || owed.current != null) setSeen((q) => (q && samePose(q, p) ? q : p));
  }, []);
  // Deduped on the SHOWN pose (whole degrees), but the RAW pose is sent: the
  // cells are worked out from the pose itself, as the saved pose is at rest,
  // so a cell near its edge (IN NULL at ±15°) cannot flip at the release.
  useAnimatedReaction(
    () => sv.value,
    (p, prev) => {
      if (!prev || !samePose(shownPose(p), shownPose(prev))) scheduleOnRN(see, p);
    },
    [sv, see],
  );
  const ride = useCallback(() => {
    riding.current = true;
  }, []);
  const version = rig.version;
  // The version this render saw, for a lane holding an older onCommit.
  const shownVersion = useRef(version);
  shownVersion.current = version;
  // A second release before the first commit lands (a double-tap home
  // during a far tap's glide) keeps the FIRST owed version; the mirror drops
  // only once a later version has landed and no lane is riding.
  const rest = useCallback(() => {
    riding.current = false;
    if (owed.current == null) owed.current = shownVersion.current;
  }, []);
  useEffect(() => {
    if (owed.current != null && version > owed.current && !riding.current) {
      owed.current = null;
      setSeen(null);
    }
  }, [version]);
  const saved = (rig.mics.find((m) => m.slot === 'A') ?? rig.mics[0]).pose;
  return { pose: seen ?? saved, ride, rest };
}

/** Equal props: a fresh `rig` object compares field by field (each field is
 *  state, a memo or a callback), an array element by element. */
export function sameSceneProps(a: PlacementSceneProps, b: PlacementSceneProps): boolean {
  const same = (x: unknown, y: unknown): boolean => Object.is(x, y) || (Array.isArray(x) && Array.isArray(y) && x.length === y.length && x.every((v, i) => Object.is(v, y[i])));
  const ka = Object.keys(a) as (keyof PlacementSceneProps)[];
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => {
    if (k !== 'rig') return same(a[k], b[k]);
    const ra = a.rig as unknown as Record<string, unknown>;
    const rb = b.rig as unknown as Record<string, unknown>;
    const kr = Object.keys(ra);
    return ra === rb || (kr.length === Object.keys(rb).length && kr.every((q) => Object.is(ra[q], rb[q])));
  });
}

/**
 * The read-only scene of an "Aim the rejection" page, skipped when nothing it
 * draws from changed (fix-first 15 item 4): while AIM rides the page
 * re-renders once a degree for its numbers, and the scene's mic already
 * follows the shared pose on the UI thread, so the drawing need not re-render.
 */
export const SteadyScene = memo(PlacementScene, sameSceneProps);

export function PContext({ lesson, art, answers, onAnswered, onInteractive, interactiveDone, variant: shared }: PageProps) {
  const C = copyOf(lesson);
  const X = C.context;
  // A lesson may fix this page's drum (the toms: the rack pair under a crash).
  const variant = X.variant ?? shared;
  const AZ_MAX = X.azMax; // deg: the mic still faces its head
  const EL_MAX = X.elMax;
  const PLAN: ViewBox = X.plan;
  const SIDE: ViewBox = X.side;
  const PATTERNS = X.patterns;
  /** The drum parts that shield a mic (its shell and heads). */
  const DRUM_PARTS = X.shield;
  const z = lesson.zones.find((q) => q.id === X.zone) ?? lesson.zones[0];
  const startPattern: PatternId = PATTERNS.find((p) => p.typeId === X.typeId)?.id ?? 'supercardioid';
  const rig = useRig(lesson, { variant, mics: [{ slot: 'A', typeId: X.typeId, pattern: startPattern, pose: z.start }] });
  useEffect(() => {
    if (rig.variant !== variant) rig.setVariant(variant);
  }, [variant, rig]);
  const [live, setLive] = useState(true);
  const [pattern, setPattern] = useState<PatternId>(startPattern);
  const [wedgeId, setWedgeId] = useState(lesson.live.wedges.find((w) => w.id === X.target)?.id ?? lesson.live.wedges[0]?.id ?? '');
  const [view, setView] = useState<ViewId>('top');
  const [tiltOnly] = useState(() => Math.abs(rig.mics[0].pose.el) >= TILT_ONLY_EL);
  const [aimAxis, setAimAxis] = useState<'az' | 'el'>(tiltOnly ? 'el' : 'az');
  const [predicted, setPredicted] = useState<string | null>(null);
  const [aimed, setAimed] = useState(false);
  const pose = rig.mics[0].pose;
  const wedge = lesson.live.wedges.find((w) => w.id === wedgeId) ?? lesson.live.wedges[0];
  const src: Vec3 = useMemo(() => ({ x: wedge.p.x, y: wedge.p.y - wedge.lift, z: wedge.p.z }), [wedge]);

  const theta = arrivalAngle(pose, src);
  const db = gainDb(pattern, theta);
  const inNull = nearNull(pattern, theta, NULL_TOL);
  const nulls = nullAngles(pattern);
  // While AIM rides: the inset's dot and the OFF AXIS / PICKUP / REJECTION
  // cells follow the mic (fix-first 15 item 4). The credit, the notes and the
  // read-aloud label keep the saved pose, as before.
  const aimLive = useAimRide(rig);
  const thetaNow = arrivalAngle(aimLive.pose, src);
  const dbNow = gainDb(pattern, thetaNow);
  const inNullNow = nearNull(pattern, thetaNow, NULL_TOL);
  const wedgeArt = useMemo(() => (live ? { at: wedge.p, faces: wedge.faces, src, glyph: wedge.glyph } : null), [live, wedge, src]);
  const shield = useMemo(() => solidOnPath(rig.scene, pose.p, src, DRUM_PARTS), [rig.scene, pose.p, src]);
  const tried = predicted != null && aimed;
  useEffect(() => {
    if (live && wedge.id === X.target && inNull && !shield && aimed && !interactiveDone.has('wedgeInNull')) onInteractive('wedgeInNull');
  }, [live, wedge.id, X.target, inNull, shield, aimed, interactiveDone, onInteractive]);

  const choosePattern = (id: PatternId) => {
    setPattern(id);
    setAimed(true);
    const t = PATTERNS.find((p) => p.id === id)!.typeId;
    if (rig.mics[0].typeId !== t) rig.setType('A', t);
    rig.setPattern('A', id as MicPattern);
  };
  // setType resets the pattern to the type's own: keep the chosen ideal one.
  useEffect(() => {
    if (rig.mics[0].pattern !== pattern) rig.setPattern('A', pattern as MicPattern);
  }, [pattern, rig]);

  // The fader turns the mic about its starting aim (the kick's starts at 0, 0).
  const a0 = aimAxis === 'az' ? z.start.az : z.start.el;
  const a = Math.round((aimAxis === 'az' ? pose.az : pose.el) - a0);
  const lim = aimAxis === 'az' ? AZ_MAX : EL_MAX;
  const aimHeld = previewMemo();
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'aim',
      label: 'AIM',
      value: (a + lim) / (2 * lim),
      home: 0.5,
      // Preview while the finger rides the lane, commit on release (the
      // engine's fader contract, 2026-10-06: no page re-render per move).
      onChange: (v) => {
        const ang = a0 + Math.round((v * 2 - 1) * lim);
        const to: MicPose = aimAxis === 'az' ? { ...pose, az: ang } : { ...pose, el: ang };
        aimLive.ride();
        aimHeld.note(v, rig.preview('A', to));
      },
      onCommit: () => {
        aimLive.rest();
        rig.commit('A');
        setAimed(true);
      },
      // Short: the lane prints this beside its label. While the finger rides,
      // where the mic really turned to (a stop first), not the finger.
      format: (v) => {
        const h = aimHeld.at(v);
        const sw = h ? stopWordOf(rig, h.blocked) : '';
        const x = h ? Math.round((aimAxis === 'az' ? h.pose.az : h.pose.el) - a0) : Math.round((v * 2 - 1) * lim);
        return `${sw ? `${sw} · ` : ''}${x === 0 ? C.words.facing : `${fmtAngle(Math.abs(x))} ${aimAxis === 'az' ? (x > 0 ? 'right' : 'left') : x > 0 ? 'up' : 'down'}`}`;
      },
      formatShort: () => fmtAngle(a),
      ...(tiltOnly
        ? {}
        : {
            chooser: {
              title: 'TURN THE MIC',
              selectedId: aimAxis,
              onSelect: (id: string) => setAimAxis(id as 'az' | 'el'),
              options: [
                { id: 'az', label: 'LEFT–RIGHT', blurb: X.aimBlurb },
                { id: 'el', label: 'UP–DOWN', blurb: `Tilt the front up to ${EL_MAX}° up or down.` },
              ],
            },
          }),
    },
    {
      kind: 'options',
      id: 'pattern',
      label: 'PATTERN',
      // Lab 7b group 1: figure-8 and omni patterns on this page (a lip ribbon,
      // an interview omni) — each named, and an omni's "no null" said.
      valueLabel: pattern === 'cardioid' ? 'CARDIOID' : pattern === 'supercardioid' ? 'SUPER' : pattern === 'figure8' ? 'FIGURE-8' : pattern === 'omni' ? 'OMNI' : 'HYPER',
      selectedId: pattern,
      onSelect: (id) => choosePattern(id as PatternId),
      sticky: true,
      options: PATTERNS.map((p) => ({ id: p.id, label: p.label, blurb: nullAngles(p.id).length ? `${X.micNoun} with a ${p.id === 'figure8' ? 'figure-8' : p.id} pattern, drawn as a simplified shape. Its null sits at ≈ ${Math.round(nullAngles(p.id)[0])}° off the front axis.` : `${X.micNoun} with an ${p.id} pattern hears every direction about equally, so it has no null to aim.` })),
    },
    {
      kind: 'options',
      id: 'wedge',
      label: 'MONITOR',
      valueLabel: wedge.short,
      selectedId: wedge.id,
      onSelect: setWedgeId,
      sticky: true,
      options: lesson.live.wedges.map((w) => ({ id: w.id, label: w.label, blurb: w.note })),
    },
    { kind: 'toggle', id: 'scenario', label: live ? 'LIVE' : 'STUDIO', value: live, onToggle: () => setLive((x) => !x) },
    ...viewToggle({ view: view, setView: setView, stage: 'single' }),
  ];

  const pickupCell: BezelItem = shield
    ? { k: 'PICKUP', v: 'SHIELDED', sub: C.words.shield, flex: 1.15 }
    : isDeepNull(dbNow)
      ? { k: 'PICKUP', v: 'DEEP NULL', flex: 1.15 }
      : { k: 'PICKUP', v: fmtDb(dbNow), flex: 1.15 };
  const bezel: BezelItem[] = live
    ? [
        { k: 'OFF AXIS', v: `≈ ${Math.round(thetaNow / 5) * 5}°`, sub: wedge.glyph === 'none' ? wedge.short.toLowerCase() : X.targetWord, flex: 1 },
        pickupCell,
        // An omni has no null (nullAngles → []): say NONE, as PMicrophone does.
        { k: 'NULL', v: !nulls.length ? 'NONE' : tried ? `≈ ${Math.round(nulls[0])}°` : '?', flex: 0.8 },
        { k: 'REJECTION', v: inNullNow && !shield ? 'IN NULL' : 'NO', tint: inNullNow && !shield ? '#5bff85' : undefined, flex: 1.15 },
      ]
    : [
        { k: 'SCENARIO', v: 'STUDIO' },
        { k: 'PATTERN', v: pattern.toUpperCase().replace('FIGURE8', 'FIGURE-8') },
      ];
  const label = sceneLabel(
    rig,
    view,
    ['A'],
    live
      ? `${wedge.label}, ${Math.round(theta)} degrees off the mic's front axis: ${shield ? `the direct path is blocked by the ${shield.label.replace(/^the /, '')}, and this open-air pattern ignores that` : fmtIdealPickup(db)}${inNull && !shield ? ', in the rejection region' : ''}.`
      : 'Studio: no monitor.',
  );
  const pred = lesson.predictions.context;
  const studioCard = lesson.scenarios.filter((s) => s.id === X.studioId);

  const steps: MikingStep[] = [
    {
      key: 'live',
      title: 'Aim the rejection',
      kind: 'LIVE',
      layout: 'rack',
      rack: {
        render: (w, h) => (
          <PatternInset w={w} h={h} typeId={rig.mics[0].typeId} pattern={pattern} view={view} box={view === 'top' ? PLAN : SIDE} avoid={live ? [pose.p, wedge.glyph === 'none' ? src : wedge.p] : [pose.p]} angle={live ? thetaNow : 0} source={live ? (wedge.glyph === 'none' ? wedge.short : 'MONITOR') : null}>
            {(sceneW) => (
              <SteadyScene
                rig={rig}
                art={art}
                view={view}
                w={sceneW}
                h={h}
                slots={['A']}
                showZones={false}
                interactive={false}
                boxOverride={view === 'top' ? PLAN : SIDE}
                wedge={wedgeArt}
                showLabels={false}
                accessibilityLabel={label}
              />
            )}
          </PatternInset>
        ),
        badge: live ? `${patternInsetBadge(true, wedge.glyph === 'none' ? wedge.short : undefined)} · IN NULL means within ±${NULL_TOL}° of a null · ${X.badgeWhere ?? 'monitors where a stage often puts them'}` : patternInsetBadge(false),
        bezel,
        params,
        initialParam: 'aim',
      },
      well: live ? (
        <>
          {pred ? <PredictCard p={pred} value={predicted} onPick={setPredicted} /> : null}
          <Landing looking={`${X.looking} · ${wedge.short.toLowerCase()}`} prompt={X.prompt} />
          <Body>{`Activity: ${interactiveDone.has('wedgeInNull') ? X.activityDone : 'not yet'}.`}</Body>
          {shield ? (
            <Note tone="warn">{`The sound from this source has to pass the ${shield.label.replace(/^the /, '')} to reach the mic. ${wedge.note} The pattern shown is for open air, with nothing in the way. It ignores that shielding, so no pickup number is shown.`}</Note>
          ) : X.frontIds.includes(wedge.id) ? (
            <Note tone="warn">{wedge.note}</Note>
          ) : null}
          {isDeepNull(db) && !shield ? <Note>{X.deepNull}</Note> : null}
          {tried ? (
            pattern === 'cardioid' ? (
              <Note tone="ok">{X.cardioidReveal}</Note>
            ) : !nulls.length ? (
              // Omni: no null at all, so the generic "rejects most at …" line would print NaN.
              <Note tone="ok">{`What you just saw: an omni hears every direction about equally (${fmtDb(gainDb(pattern, 180))} straight behind, the same as in front) — it has no null to aim, so turning it rejects nothing. Use distance and placement to keep unwanted sound down instead.`}</Note>
            ) : pattern === 'figure8' ? (
              // Figure-8: the null is at the SIDES (90°) and the rear lobe is full pickup.
              <Note tone="ok">{`What you just saw: a figure-8 rejects most at its sides (≈ ${Math.round(nulls[0])}° off the front axis), and its rear hears as much as its front (${fmtDb(gainDb(pattern, 180))} there). Its rear is not a rejection zone.`}</Note>
            ) : (
              <Note tone="ok">{`What you just saw: a ${pattern} rejects most at ≈ ${Math.round(nulls[0])}° — toward the rear but OFF the axis — and has a pickup lobe directly behind (${fmtDb(gainDb(pattern, 180))} there). So straight behind is not always where a mic hears least.`}</Note>
            )
          ) : null}
          <Note>{X.shieldNote}</Note>
        </>
      ) : (
        <>
          <Landing looking="Studio · no monitor" prompt={X.studioPrompt} />
          <ScenarioList items={studioCard} answers={answers} onAnswered={onAnswered} />
          <Note>{X.studioNote}</Note>
        </>
      ),
    },
    {
      key: 'learn',
      title: 'Studio and live',
      kind: 'LEARN',
      layout: 'read',
      body: (
        <>
          <Body>{X.learn.intro}</Body>
          <Card>
            {X.learn.points.map((p) => (
              <Point key={p.title} title={p.title}>
                {p.text}
              </Point>
            ))}
          </Card>
          {X.learn.body ? <Body>{X.learn.body}</Body> : null}
          <Note tone="warn">{X.learn.warn}</Note>
        </>
      ),
    },
    {
      key: 'check',
      title: 'Check',
      kind: 'CHECK',
      layout: 'read',
      body: <ScenarioList items={lesson.scenarios.filter((s) => s.page === 'context' && s.id !== X.studioId)} answers={answers} onAnswered={onAnswered} />,
    },
  ];
  return <PageSteps steps={steps} />;
}
