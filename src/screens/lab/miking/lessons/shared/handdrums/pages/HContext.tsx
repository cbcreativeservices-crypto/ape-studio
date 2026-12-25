/**
 * HAND DRUMS · STUDIO OR LIVE (LESSON_JOURNEY §6 stage 6), the family's
 * version of pages/PContext.tsx (its review fixes kept):
 *   • the MONITORS stay where a stage puts them; the learner AIMS THE MIC and
 *     picks its PATTERN — "position the monitors with respect to the actual
 *     pattern". The mic starts at the drum's far edge, aimed back across the
 *     head; the player's own floor wedge sits in front of the drums facing
 *     them, BELOW and in front of the mic. A cardioid's null (straight
 *     behind) points up into the air; the off-axis nulls of a supercardioid
 *     or a hypercardioid can reach the wedge with a modest tilt.
 *   • A null never prints a number ("deep null"); try before tell.
 *   • STUDIO is a decision card.
 * Feedback is never provoked.
 * Credit: the wedge within ±15° (the lab's tolerance) of a null by the
 * learner's aim or pattern, in LIVE + the studio card + the checks.
 */
import { useEffect, useMemo, useState } from 'react';
import type { BezelItem, DockParam } from '../../../../../rack/rackTypes';
import type { MicPattern, MicPose, PatternId, ViewBox, ViewId, Vec3 } from '../../../../engine/model/types.ts';
import { useRig } from '../../../../engine/scene/useRig.ts';
import { previewMemo, stopWordOf } from '../../../../engine/scene/placementDock.ts';
import { SteadyScene, useAimRide } from '../../../../pages/PContext';
import { PatternInset, patternInsetBadge } from '../../../../engine/scene/PatternInset';
import { sceneLabel } from '../../../../engine/scene/sceneWords.ts';
import { arrivalAngle, gainDb, nearNull, nullAngles } from '../../../../engine/physics/polar.ts';
import { fmtAngle, fmtDb, fmtIdealPickup, isDeepNull } from '../../../../engine/model/units.ts';
import { PageSteps, type MikingStep } from '../../../../engine/steps';
import { Body, Card, Landing, Note, Point, PredictCard, ScenarioList } from '../../../../engine/kit';
import type { PageProps } from '../../../../pages/pageTypes';
import { handOf, viewKeyLabels } from '../family.ts';
import { viewToggle } from '../../../../engine/scene/viewToggle.ts';

const NULL_TOL = 15;
const AZ_MAX = 45;
const EL_MIN = -80;
const EL_MAX = 10;
const PATTERNS: { id: PatternId; label: string; typeId: string }[] = [
  { id: 'cardioid', label: 'cardioid', typeId: 'hdDynCard' },
  { id: 'supercardioid', label: 'supercardioid', typeId: 'hdDynHyper' },
  { id: 'hypercardioid', label: 'hypercardioid', typeId: 'hdDynHyper' },
];

export function HContext({ lesson, art, answers, onAnswered, onInteractive, interactiveDone, variant }: PageProps) {
  const H = handOf(lesson);
  const rig = useRig(lesson, { variant, mics: [{ slot: 'A', typeId: 'hdDynCard', pattern: 'cardioid', pose: H.context.pose }] });
  useEffect(() => {
    if (rig.variant !== variant) rig.setVariant(variant);
  }, [variant, rig]);
  const [live, setLive] = useState(true);
  const [pattern, setPattern] = useState<PatternId>('cardioid');
  const [wedgeId, setWedgeId] = useState(lesson.live.wedges[0]?.id ?? '');
  // A lesson may draw this page in one view only (H.context.only).
  const [view, setView] = useState<ViewId>(H.context.only ?? 'side');
  const [predicted, setPredicted] = useState<string | null>(null);
  const [aimed, setAimed] = useState(false);
  const [aimAxis, setAimAxis] = useState<'az' | 'el'>('el');
  const pose = rig.mics[0].pose;
  const wedge = lesson.live.wedges.find((w) => w.id === wedgeId) ?? lesson.live.wedges[0];
  // Monitors stand on the floor of the current setup.
  const floorY = rig.scene.yFloor;
  const at: Vec3 = useMemo(() => ({ x: wedge.p.x, y: floorY, z: wedge.p.z }), [wedge, floorY]);
  const src: Vec3 = useMemo(() => ({ x: at.x, y: at.y - wedge.lift, z: at.z }), [at, wedge]);
  const theta = arrivalAngle(pose, src);
  const db = gainDb(pattern, theta);
  const inNull = nearNull(pattern, theta, NULL_TOL);
  const nulls = nullAngles(pattern);
  // While AIM rides: the inset's dot and the OFF AXIS / PICKUP / REJECTION
  // cells follow the mic (fix-first 15 item 4, pages/PContext useAimRide).
  // The credit and the read-aloud label keep the saved pose, as before.
  const aimLive = useAimRide(rig);
  const thetaNow = arrivalAngle(aimLive.pose, src);
  const dbNow = gainDb(pattern, thetaNow);
  const inNullNow = nearNull(pattern, thetaNow, NULL_TOL);
  const wedgeArt = useMemo(() => (live ? { at, faces: wedge.faces, src } : null), [live, at, wedge, src]);
  const tried = predicted != null && aimed;
  const first = lesson.live.wedges[0]?.id;
  useEffect(() => {
    if (live && wedge.id === first && inNull && aimed && !interactiveDone.has('wedgeInNull')) onInteractive('wedgeInNull');
  }, [live, wedge.id, first, inNull, aimed, interactiveDone, onInteractive]);

  const choosePattern = (id: PatternId) => {
    setPattern(id);
    setAimed(true);
    const t = PATTERNS.find((p) => p.id === id)!.typeId;
    if (rig.mics[0].typeId !== t) rig.setType('A', t);
    rig.setPattern('A', id as MicPattern);
  };
  useEffect(() => {
    if (rig.mics[0].pattern !== pattern) rig.setPattern('A', pattern as MicPattern);
  }, [pattern, rig]);

  // LEFT–RIGHT turns about the model's aim home (M04a's mic faces the
  // player along −z, az = −90°; every other hand drum's home is 0).
  const az0 = lesson.model.aimHome?.az ?? 0;
  const a = aimAxis === 'az' ? pose.az : pose.el;
  const lo = aimAxis === 'az' ? az0 - AZ_MAX : EL_MIN;
  const hi = aimAxis === 'az' ? az0 + AZ_MAX : EL_MAX;
  const aimHeld = previewMemo();
  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'aim',
      label: 'AIM',
      value: (a - lo) / (hi - lo),
      // Home = where this lane's OWN axis started (slider audit 2026-10-14:
      // the LEFT–RIGHT lane's double-tap used the tilt's home and swung the
      // mic to the wrong place).
      home: ((aimAxis === 'az' ? H.context.pose.az : H.context.pose.el) - lo) / (hi - lo),
      // Preview while the finger rides the lane, commit on release (the
      // engine's fader contract, 2026-10-06: no page re-render per move).
      onChange: (v) => {
        const ang = Math.round(lo + v * (hi - lo));
        const to: MicPose = aimAxis === 'az' ? { ...pose, az: ang } : { ...pose, el: ang };
        aimLive.ride();
        aimHeld.note(v, rig.preview('A', to));
      },
      onCommit: () => {
        aimLive.rest();
        rig.commit('A');
        setAimed(true);
      },
      format: (v) => {
        // Where the mic really turned to (a stop first), not the finger.
        const h = aimHeld.at(v);
        const sw = h ? stopWordOf(rig, h.blocked) : '';
        const x = (h ? Math.round(aimAxis === 'az' ? h.pose.az : h.pose.el) : Math.round(lo + v * (hi - lo))) - (aimAxis === 'az' ? az0 : 0);
        return (sw ? `${sw} · ` : '') + (aimAxis === 'el' ? (Math.abs(x) < 2.5 ? 'level' : `tilted ${x <= 0 ? 'down' : 'up'} ${fmtAngle(Math.abs(x))}`) : x === 0 ? 'straight back across the head' : `${fmtAngle(Math.abs(x))} ${x > 0 ? 'right' : 'left'}`);
      },
      formatShort: () => fmtAngle(aimAxis === 'az' ? a - az0 : a),
      chooser: {
        title: 'TURN THE MIC',
        selectedId: aimAxis,
        onSelect: (id) => setAimAxis(id as 'az' | 'el'),
        options: [
          { id: 'el', label: 'UP–DOWN', blurb: `Tilt the front as far as ${-EL_MIN}° down or ${EL_MAX}° up — it still faces the drum.` },
          { id: 'az', label: 'LEFT–RIGHT', blurb: `Turn the mic’s front up to ${AZ_MAX}° either way.` },
        ],
      },
    },
    {
      kind: 'options',
      id: 'pattern',
      label: 'PATTERN',
      valueLabel: pattern === 'cardioid' ? 'CARDIOID' : pattern === 'supercardioid' ? 'SUPER' : 'HYPER',
      selectedId: pattern,
      onSelect: (id) => choosePattern(id as PatternId),
      sticky: true,
      options: PATTERNS.map((p) => ({ id: p.id, label: p.label, blurb: `A compact dynamic with a ${p.id} pattern, drawn as a simplified shape. Its null sits at ≈ ${Math.round(nullAngles(p.id)[0])}° off the front axis.` })),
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
    ...viewToggle({ view: view, setView: setView, stage: 'single', labels: viewKeyLabels(H), ...(H.context.only ? { both: false } : {}) }),
  ];
  const pickupCell: BezelItem = isDeepNull(dbNow) ? { k: 'PICKUP', v: 'DEEP NULL', flex: 1.15 } : { k: 'PICKUP', v: fmtDb(dbNow), flex: 1.15 };
  const bezel: BezelItem[] = live
    ? [
        { k: 'OFF AXIS', v: `≈ ${Math.round(thetaNow / 5) * 5}°`, sub: 'monitor', flex: 1 },
        pickupCell,
        { k: 'NULL', v: tried ? `≈ ${Math.round(nulls[0])}°` : '?', flex: 0.8 },
        { k: 'REJECTION', v: inNullNow ? 'IN NULL' : 'NO', tint: inNullNow ? '#5bff85' : undefined, flex: 1.15 },
      ]
    : [
        { k: 'SCENARIO', v: 'STUDIO' },
        { k: 'PATTERN', v: pattern.toUpperCase() },
      ];
  const m = lesson.model.views;
  const box: ViewBox = useMemo(
    () => (view === 'top' ? { u0: m.top!.u0, u1: Math.max(m.top!.u1, wedge.p.x + 420), v0: Math.min(m.top!.v0, wedge.p.z - 420), v1: Math.max(m.top!.v1, wedge.p.z + 420) } : { u0: m.side!.u0, u1: Math.max(m.side!.u1, wedge.p.x + 360), v0: m.side!.v0, v1: m.side!.v1 }),
    [view, m, wedge],
  );
  const label = sceneLabel(rig, view, ['A'], live ? `${wedge.label}, ${Math.round(theta)} degrees off the mic's front axis: ${fmtIdealPickup(db)}${inNull ? ', in the rejection region' : ''}.` : 'Studio: no monitor.');
  const pred = lesson.predictions.context;
  const studioCard = lesson.scenarios.filter((s) => s.page === 'context' && /\.studio$/.test(s.id));

  const steps: MikingStep[] = [
    {
      key: 'live',
      title: 'Aim the rejection',
      kind: 'LIVE',
      layout: 'rack',
      rack: {
        render: (w, h) => (
          <PatternInset w={w} h={h} typeId={rig.mics[0].typeId} pattern={pattern} view={view} box={box} avoid={live ? [pose.p, at] : [pose.p]} angle={live ? thetaNow : 0} source={live ? 'MONITOR' : null}>
            {(sceneW) => <SteadyScene rig={rig} art={art} view={view} w={sceneW} h={h} slots={['A']} showZones={false} interactive={false} boxOverride={box} wedge={wedgeArt} showLabels={false} accessibilityLabel={label} />}
          </PatternInset>
        ),
        badge: live ? `${patternInsetBadge(true)} · within ±${NULL_TOL}° counts as in the null · the monitor where a stage often puts it` : patternInsetBadge(false),
        bezel,
        params,
        initialParam: 'aim',
      },
      well: live ? (
        <>
          {pred ? <PredictCard p={pred} value={predicted} onPick={setPredicted} /> : null}
          <Landing looking={H.context.looking} prompt={H.context.prompt} />
          <Body>{`Activity: ${interactiveDone.has('wedgeInNull') ? 'done — your aim or pattern put the wedge in a null' : 'not yet'}.`}</Body>
          {wedge.id !== first ? <Note tone="warn">{wedge.note}</Note> : null}
          {isDeepNull(db) ? <Note>On this simplified pattern a null looks infinitely deep. Real microphones reject far less there, and often least at low frequencies. Use the null to help you aim the mic, but do not expect silence.</Note> : null}
          {tried ? (
            pattern === 'cardioid' ? (
              <Note tone="ok">What you just saw: a cardioid rejects the most sound from directly behind it (180°). When the mic is aimed at the drum, its back points up into the air — not at a wedge on the floor in front.</Note>
            ) : (
              <Note tone="ok">{`What you just saw: a ${pattern} rejects most at ≈ ${Math.round(nulls[0])}° — toward the rear but OFF the axis — with a pickup lobe directly behind (${fmtDb(gainDb(pattern, 180))} there). With a modest tilt, that off-axis null can face the wedge while the front still faces the drum.`}</Note>
            )
          ) : null}
          <Note>Real patterns change with frequency and the stage reflects sound, so treat this picture as a rough idea, not a prediction. Check the real setup at a controlled level with the system operator, and avoid uncontrolled feedback.</Note>
        </>
      ) : (
        <>
          <Landing looking="Studio · no monitor" prompt="A studio session has no wedge to reject. Now the question is different: how much of the room do you want to hear?" />
          <ScenarioList items={studioCard} answers={answers} onAnswered={onAnswered} />
          <Note>In the studio, you have time to try many placements. Stop the player before each move. Switch back to LIVE for the monitor exercise.</Note>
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
          <Body>These are examples to compare, not rules.</Body>
          <Card>
            {H.context.learn.map((p) => (
              <Point key={p.title} title={p.title}>
                {p.text}
              </Point>
            ))}
          </Card>
          <Note tone="warn">{H.context.closing}</Note>
        </>
      ),
    },
    {
      key: 'check',
      title: 'Check',
      kind: 'CHECK',
      layout: 'read',
      body: <ScenarioList items={lesson.scenarios.filter((s) => s.page === 'context' && !/\.studio$/.test(s.id))} answers={answers} onAnswered={onAnswered} />,
    },
  ];
  return <PageSteps steps={steps} />;
}
