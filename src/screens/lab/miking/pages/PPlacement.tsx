/**
 * PLACEMENT STUDIO (blueprint §5, §7 row 3; lesson L19-L41) — stage 5 of the
 * journey: GUIDED, THEN FREE (LESSON_JOURNEY §6).
 *
 * WATCH (rack, worked example): the mic is placed FOR the learner at a
 * suggested starting point, on its own rig (it earns nothing), and STEP
 * reads that position piece by piece — where to begin, the head it is
 * measured from, the distance, the line, the aim, the clearance — with the
 * bezel cell for the current piece lit and the piece marked on the drawing
 * (workedMark). Then the help FADES:
 * TRY BEFORE TELL (review M1): PLACE comes next, with a prediction; LEARN
 * follows as "what you just did".
 * PLACE (rack): drag the mic in the side or top view (the other is the
 * inset); POSITION and AIM place it with no drag; SETUP picks the mic type,
 * the front head and the head distances are read from; ZONE jumps to a
 * suggested starting point's pose. Collisions stop the mic and say what it
 * would hit. The zone's tendency is written in words.
 * LEARN (read): how the starting points work — where we suggest you
 * begin, measured from a named head; clearance comes first. Owner ruling
 * 2026-10-04: no source names and no SOURCED / TRIAL marks on screen.
 * CHECK (read): three scenarios.
 * Credit: the mic RESTS, clear of every part, in two different suggested
 * zones (on release) + the checks.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import { tapsWhenFew } from '../engine/rack/fewStops.ts';
import type { RefLine, Shape3, Vec3, ViewId } from '../engine/model/types.ts';
import type { ArtLabel, LessonArt } from '../engine/scene/sceneTypes.ts';
import { zonesAvailable } from '../engine/geometry/zones.ts';
import { guideFor, type Guide } from '../engine/geometry/guides.ts';
import { useRig } from '../engine/scene/useRig.ts';
import { DualView } from '../engine/scene/DualView';
import { nowText, readoutWords, sceneLabel } from '../engine/scene/sceneWords.ts';
import { placementBezel, stopShortOf } from '../engine/scene/readoutText.ts';
import { placementParams, type AimAxis, type PosAxis } from '../engine/scene/placementDock.ts';
import { PageSteps, type MikingStep } from '../engine/steps';
import { Body, Card, Landing, Note, NowLine, Point, PredictCard, ScenarioList, ZoneCard } from '../engine/kit';
import { MIC_TYPES, micType } from '../data/micTypes';
import { copyOf } from '../engine/model/copy.ts';
import type { PageProps } from './pageTypes';
import { viewToggle } from '../engine/scene/viewToggle.ts';
import { roleWords, typeForZone, zoneInVariant } from '../engine/setups.ts';
import { useSetups } from './PSetups';
import { zoneActivityLine } from '../engine/progress/zoneActivity.ts';

/** "{line}" / "{head}" / "{tol}" in a copy line. */
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');

/** The nearest point of a reference line (or plane) to `p`: where the worked
 *  example's OFF THE LINE piece is read from. */
export function lineFoot(l: RefLine, p: Vec3): Vec3 {
  const d = { x: p.x - l.point.x, y: p.y - l.point.y, z: p.z - l.point.z };
  const raw = d.x * l.dir.x + d.y * l.dir.y + d.z * l.dir.z;
  if (l.plane) return { x: p.x - l.dir.x * raw, y: p.y - l.dir.y * raw, z: p.z - l.dir.z * raw };
  const k = l.segment != null ? Math.max(-l.segment, Math.min(l.segment, raw)) : raw;
  return { x: l.point.x + l.dir.x * k, y: l.point.y + l.dir.y * k, z: l.point.z + l.dir.z * k };
}

/** The clearance piece's words: on the middle of a box-shaped keep-out; else on
 *  the mic, worded for the mic, or the leader says to keep clear OF the mic. */
const keepOutLabel = (shape: Shape3 | null, mic: Vec3) =>
  shape && shape.kind === 'box' ? { text: 'KEEP CLEAR', at: { x: (shape.min.x + shape.max.x) / 2, y: (shape.min.y + shape.max.y) / 2, z: (shape.min.z + shape.max.z) / 2 } } : { text: 'KEEP THE MIC CLEAR', at: mic };

export type WorkedMark = { showZones: boolean; guides: boolean; highlight: string | null; pathsFrom: Vec3 | null; label: { text: string; at: Vec3; align?: 'left' | 'center' | 'right' } | null };

/**
 * What each piece of the worked example marks ON THE DRAWING (the STEP fader's
 * whole job). Words with a leader and the guides keep their size on the
 * screen, so they read on a 20 m site as on a snare; `highlight` and
 * `pathsFrom` are drawn in millimetres, so on a site they are too fine to see
 * and never the only mark for a piece.
 */
export function workedMark(step: number, x: { mic: Vec3; head: string; headPart: string | null; guide: Guide | null; line: { label: string; foot: Vec3 } | null; envelope: { id: string; shape: Shape3 } | null }): WorkedMark {
  const none: WorkedMark = { showZones: false, guides: false, highlight: null, pathsFrom: null, label: null };
  // Words that end at a line's far end sit past it, off the arrow.
  const past = (p: Vec3) => (p.x >= x.mic.x ? 'left' : 'right');
  switch (step) {
    case 0:
      return { ...none, showZones: true, label: { text: 'START HERE', at: x.mic } };
    case 1:
      return { ...none, highlight: x.headPart, label: { text: `FROM ${x.head.toUpperCase()}`, at: x.guide?.foot ?? x.mic } };
    case 2:
      return { ...none, highlight: x.headPart, guides: true };
    case 3:
      return x.line ? { ...none, pathsFrom: x.line.foot, label: { text: `OFF ${x.line.label.toUpperCase()}`, at: x.line.foot } } : { ...none, highlight: x.headPart, guides: true, label: { text: 'NO LINE NAMED', at: x.mic } };
    case 4:
      return { ...none, guides: true, pathsFrom: x.guide?.aimEnd ?? null, label: { text: 'THE AIM', at: x.guide?.aimEnd ?? x.mic, align: past(x.guide?.aimEnd ?? x.mic) } };
    default:
      return { ...none, highlight: x.envelope?.id ?? null, label: keepOutLabel(x.envelope?.shape ?? null, x.mic) };
  }
}

export function PPlacement({ lesson, art, answers, onAnswered, onInteractive, interactiveDone, variant, setVariant, hidden, startFrom, chooseStart }: PageProps) {
  const C = copyOf(lesson);
  // The worked example's zone for a variant (the lesson's choice; else the
  // first zone available in it).
  const workedFor = (v: string) => lesson.zones.find((q) => q.id === C.placement.workedZone[v]) ?? lesson.zones.find((q) => !q.requires || ((!q.requires.variant || q.requires.variant === v) && (!q.requires.variants || q.requires.variants.includes(v)))) ?? lesson.zones[0];
  // START FROM (owner restructure 2026-10-06): the Placement Studio begins
  // at the starting setup the learner last looked at (its first mic), and
  // the learner moves it from there.
  const setups = useSetups(lesson, variant);
  const fromSetup = setups.find((s) => s.id === startFrom) ?? setups[0] ?? null;
  const start = useMemo(() => {
    if (fromSetup) return { typeId: fromSetup.mics[0].typeId, pattern: fromSetup.mics[0].pattern, pose: fromSetup.mics[0].pose };
    const z = workedFor(variant);
    const typeId = z.requires?.micTypeIds?.[0] ?? lesson.micTypeIds[0];
    return { typeId, pattern: micType(typeId).patterns[0].id, pose: z.start };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const variantShort = C.variantShort[variant] ?? (lesson.model.variants.find((v) => v.id === variant)?.label ?? '').toLowerCase();
  const rig = useRig(lesson, { variant, mics: [{ slot: 'A', typeId: start.typeId, pattern: start.pattern, pose: start.pose }] });
  useEffect(() => {
    if (rig.variant !== variant) rig.setVariant(variant);
  }, [variant, rig]);
  // A START FROM pick: the type first (its body changes the collision), then
  // the setup's pose and its reference surface.
  const [fromId, setFromId] = useState<string | null>(null);
  // The rig versions a START pick produces (its type change and its jump):
  // given poses, never counted (see CREDIT below).
  const givenVersion = useRef(-1);
  const wanted = fromId ? setups.find((s) => s.id === fromId) ?? null : null;
  useEffect(() => {
    if (!wanted) return;
    const m = wanted.mics[0];
    if (rig.mics[0].typeId !== m.typeId) {
      givenVersion.current = rig.version + 1;
      rig.setType('A', m.typeId);
      return;
    }
    rig.setPattern('A', m.pattern);
    givenVersion.current = rig.version + 1;
    rig.jumpTo('A', m.pose, m.zoneId ?? undefined);
    if (rig.surfaceId !== m.surfaceId) rig.setSurfaceId(m.surfaceId);
    setFromId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted?.id, rig.mics[0].typeId]);
  const [fromShown, setFromShown] = useState<string | null>(fromSetup?.id ?? null);
  const fromNow = setups.find((s) => s.id === fromShown) ?? null;
  const [view, setView] = useState<ViewId>('side');
  const [posAxis, setPosAxis] = useState<PosAxis>('x');
  const [aimAxis, setAimAxis] = useState<AimAxis>('el');
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set());
  const [predicted, setPredicted] = useState<string | null>(null);
  const mic = rig.mics[0];
  const t = micType(mic.typeId);

  /* ── WATCH: the worked example, on its own rig (never credit) ── */
  const exZone = workedFor(variant);
  const exType = exZone.requires?.micTypeIds?.[0] ?? lesson.micTypeIds[0];
  const ex = useRig(lesson, { variant, mics: [{ slot: 'A', typeId: exType, pattern: micType(exType).patterns[0].id, pose: exZone.start }] });
  const [exView, setExView] = useState<ViewId>('side');
  const [exStep, setExStep] = useState(0);
  useEffect(() => {
    if (ex.variant !== variant) ex.setVariant(variant);
    if (ex.mics[0].typeId !== exType) ex.setType('A', exType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, exType]);
  // Once the rig has the new variant and type (its scene recompiled), place
  // the mic at the zone's validated start and read from the zone's head.
  useEffect(() => {
    if (ex.variant !== variant || ex.mics[0].typeId !== exType) return;
    ex.jumpTo('A', exZone.start, exZone.id);
    if (ex.surfaceId !== exZone.refSurface) ex.setSurfaceId(exZone.refSurface);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ex.variant, ex.mics[0].typeId, exZone.id]);
  const exShown = ex.shown('A');
  const exHead = lesson.model.surfaces.find((q) => q.id === exZone.refSurface)?.label ?? 'its head';
  const exLine = exZone.radial ? lesson.model.lines.find((l) => l.id === exZone.radial!.line)?.label ?? 'its line' : null;
  // The line the bezel's OFF cell reads: the zone's own, else the rig's, which
  // prints a distance whether or not this starting point names a line. Words
  // and mark follow that cell, so a card never says "no line" beside "8.5 cm".
  const exRefLine = exZone.radial ? lesson.model.lines.find((l) => l.id === exZone.radial!.line) ?? null : null;
  const exReadLine = exRefLine ?? lesson.model.lines.find((l) => l.id === ex.lineId) ?? null;
  const worked: { title: string; text: string; cell: number }[] = [
    { title: 'WHERE TO BEGIN', text: `${exZone.label}. After our research, this is one place we suggest you begin with this kind of mic — a starting point, not a rule, and not a promise of a certain sound.`, cell: 3 },
    { title: C.terms?.refTitle ?? (C.words.workedHead ? 'THE SURFACE' : `THE ${C.words.reference.toUpperCase()}`), text: C.words.workedHead ? fill(C.words.workedHead, { head: exHead }) : `The distance is measured from ${exHead}. ${C.terms?.otherRef ?? `The same number measured from anywhere else would put the mic in a different place.`}`, cell: 0 },
    { title: 'THE DISTANCE', text: `${exZone.band} The readout measures to the mic’s FRONT. Distances under 1 m are rounded to about 5 mm, and longer ones to bigger steps. Here the distance falls inside the suggested range.${micType(exType).body.fore ? ' This mic is a shotgun, so its distance is read to the capsule behind the tip, not to the tip.' : ''}`, cell: 0 },
    { title: 'OFF THE LINE', text: exLine ? fill(C.placement.workedLine, { line: exLine }) : exReadLine ? `This starting point sets no distance from ${exReadLine.label}. The lit readout only shows how far the mic is from that line in this example; the distance from ${exHead} is what places the mic.` : `This starting point names no line to measure from, so only the distance from ${exHead} places the mic.`, cell: 1 },
    { title: 'THE AIM', text: exZone.aim || exZone.aimAt ? fill(C.placement.workedAim, { head: exHead, tol: `${exZone.aim?.maxOffAxis ?? ''}` }) : C.terms?.noAim ?? C.words.workedNoAim ?? `This starting point gives no aim, so the mic simply faces the ${C.words.instrument}. Distance, height and angle are still separate things to try.`, cell: 2 },
    { title: 'CLEARANCE', text: C.placement.workedClear, cell: 3 },
  ];
  const wk = worked[exStep];
  // The piece being read is marked ON THE DRAWING too (owner, Pixel
  // 2026-10-06: "sliders not working" — this STEP fader only lit a bezel
  // cell, so the picture never moved): every piece, see workedMark.
  const exHeadPart = lesson.model.surfaces.find((q) => q.id === exZone.refSurface)?.partId ?? null;
  const exEnvelope = lesson.model.envelopes.find((e) => !e.variants || e.variants.includes(variant)) ?? null;
  const exPose = ex.mics[0].pose;
  const exSurface = lesson.model.surfaces.find((q) => q.id === exZone.refSurface) ?? null;
  const exMark = workedMark(exStep, { mic: exPose.p, head: exHead, headPart: exHeadPart, guide: exSurface ? guideFor(exSurface, exPose) : null, line: exReadLine ? { label: exReadLine.label, foot: lineFoot(exReadLine, exPose.p) } : null, envelope: exEnvelope });
  const exLabel = exMark.label;
  const exArt = useMemo<LessonArt>(() => {
    if (!exLabel) return art;
    const { text, at, align = 'center' } = exLabel;
    return {
      ...art,
      // The mark's words are often on the mic, and the mic is not moving here:
      // yielding to it would hide them.
      labelsYieldToMic: false,
      labels: (v, vr) => {
        const here = { u: at.x, v: v === 'side' ? at.y : at.z };
        const mark: ArtLabel & { priority: 1 } = { id: 'worked.mark', text, ...here, point: here, align, priority: 1 };
        return [mark, ...art.labels(v, vr)];
      },
    };
  }, [art, exLabel?.text, exLabel?.align, exLabel?.at.x, exLabel?.at.y, exLabel?.at.z]); // eslint-disable-line react-hooks/exhaustive-deps
  const exBezel: BezelItem[] = placementBezel(exShown, readoutWords(ex, 'A'), exZone, stopShortOf(lesson.model)).map((c, i) => (i === wk.cell ? { ...c, k: `▸ ${c.k}`, tint: '#ffc64d' } : c));
  const exParams: DockParam[] = [
    tapsWhenFew(
      {
        kind: 'fader',
        id: 'piece',
        label: 'PIECE',
        value: exStep / (worked.length - 1),
        onChange: (v) => setExStep(Math.round(v * (worked.length - 1))),
        format: () => `${wk.title.toLowerCase()}`,
        formatShort: () => `${exStep + 1}`,
      },
      worked.length,
      exStep,
      (i) => `${i + 1} · ${worked[i].title}`,
      setExStep,
    ),
    ...viewToggle({ view: exView, setView: setExView, stage: 'dual' }),
  ];

  // Distances are read from the head the active zone names (lesson L39), else from
  // the head chosen in SETUP.
  const r0 = rig.readouts('A');
  const zone = r0.zoneId ? lesson.zones.find((z) => z.id === r0.zoneId) ?? null : null;
  useEffect(() => {
    if (zone && zone.refSurface !== rig.surfaceId) rig.setSurfaceId(zone.refSurface);
  }, [zone, rig]);
  const r = rig.readouts('A');
  // What every readout PRINTS (bezel, NOW line, strip): the same pose, the
  // same reference head and line, plus the stop reason (readoutText.ts).
  const shown = rig.shown('A');

  // CREDIT: a clear resting pose inside a suggested zone, counted on release.
  const lastVersion = useRef(-1);
  useEffect(() => {
    if (rig.version === lastVersion.current) return;
    const given = lastVersion.current < 0 || rig.version <= givenVersion.current;
    lastVersion.current = rig.version;
    // ONE rule in every Placement Studio (fix round 2026-11-14, checker C4):
    // the pose the studio opens at, and a START pick, are GIVEN, never rested;
    // only the learner's own moves (drag, fader, ZONE, SETUP) count.
    if (given) return;
    if (r.zoneId && !r.blocked) setVisited((prev) => (prev.has(r.zoneId!) ? prev : new Set([...prev, r.zoneId!])));
  }, [rig.version, r.zoneId, r.blocked]);
  useEffect(() => {
    if (visited.size >= 2 && !interactiveDone.has('twoZones')) onInteractive('twoZones');
  }, [visited, interactiveDone, onInteractive]);

  const available = zonesAvailable(lesson.zones, variant, mic.typeId, t.mount);
  // EVERY zone of the lesson in the ZONE key (fix round 2026-11-14, F9 phase
  // 2): a mic type often has one zone only (E07, M10, I01d, A03, F03, F05,
  // F07, F09, B10, B11), so the two-zone activity could not be done from the
  // key. A zone for another mic type, or for another variant, switches the
  // SETUP first, then the mic lands in that zone and counts.
  const pickable = lesson.zones.filter((z) => lesson.micTypeIds.some((id) => lesson.model.variants.some((v) => zonesAvailable([z], v.id, id, MIC_TYPES[id].mount).length > 0)));
  const ready = (z: (typeof lesson.zones)[number]) => available.some((q) => q.id === z.id);
  const [pendingZone, setPendingZone] = useState<string | null>(null);
  useEffect(() => {
    if (!pendingZone) return;
    const z = lesson.zones.find((q) => q.id === pendingZone);
    if (!z) return setPendingZone(null);
    if (!zoneInVariant(z, variant) || rig.variant !== variant) return; // the host and the rig are changing the variant
    if (!available.some((q) => q.id === z.id)) {
      const need = typeForZone(lesson, z, MIC_TYPES);
      if (rig.mics[0].typeId !== need) rig.setType('A', need);
      else setPendingZone(null); // nothing more to switch: give up quietly
      return;
    }
    rig.jumpTo('A', z.start, z.id);
    if (rig.surfaceId !== z.refSurface) rig.setSurfaceId(z.refSurface);
    setPendingZone(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingZone, variant, rig.variant, rig.mics[0].typeId]);
  const zoneSwitch = (z: (typeof lesson.zones)[number]): string => {
    const words: string[] = [];
    if (!zoneInVariant(z, variant)) words.push(lesson.model.variants.find((v) => zoneInVariant(z, v.id))?.label ?? '');
    const need = typeForZone(lesson, z, MIC_TYPES);
    if (!(z.requires?.micTypeIds ?? lesson.micTypeIds).includes(mic.typeId) || !ready(z)) words.push(MIC_TYPES[need]?.label ?? need);
    return words.filter(Boolean).join(', ');
  };
  const params: DockParam[] = [
    ...placementParams({ rig, slot: 'A', posAxis, setPosAxis, aimAxis, setAimAxis }),
    ...(setups.length
      ? [
          {
            kind: 'options' as const,
            id: 'from',
            label: 'START',
            valueLabel: fromNow ? roleWords(fromNow).split(' ')[0] : 'CHOOSE',
            selectedId: fromShown,
            onSelect: (id: string) => {
              setFromShown(id);
              setFromId(id);
              chooseStart?.(id);
            },
            options: setups.map((s) => ({ id: s.id, label: `${roleWords(s)} · ${s.title}`, blurb: s.mics.length > 1 ? `Starts with only the first of its two mics. ${s.line}` : s.line })),
          },
        ]
      : []),
    ...viewToggle({ view: view, setView: setView, stage: 'dual' }),
    {
      kind: 'group',
      id: 'setup',
      label: 'SETUP',
      valueLabel: t.short,
      render: () => (
        <View style={styles.tray}>
          <Text style={styles.trayHead}>MIC TYPE</Text>
          <View style={styles.chips}>
            {lesson.micTypeIds.map((id) => (
              <Chip key={id} on={id === mic.typeId} label={MIC_TYPES[id].label} onPress={() => rig.setType('A', id)} />
            ))}
          </View>
          <Text style={styles.trayHead}>{C.variantKey}</Text>
          <View style={styles.chips}>
            {lesson.model.variants.map((v) => (
              <Chip key={v.id} on={v.id === variant} label={v.label} onPress={() => setVariant(v.id)} />
            ))}
          </View>
          <Text style={styles.trayHead}>MEASURE FROM (when not in a zone)</Text>
          <View style={styles.chips}>
            {lesson.model.surfaces
              .filter((s) => !s.variants || s.variants.includes(variant))
              .map((s) => (
                <Chip key={s.id} on={s.id === rig.surfaceId} label={s.label} onPress={() => rig.setSurfaceId(s.id)} />
              ))}
          </View>
        </View>
      ),
    },
    {
      kind: 'options',
      id: 'zone',
      label: 'ZONE',
      valueLabel: zone ? 'IN ZONE' : 'GO TO',
      selectedId: zone?.id ?? null,
      onSelect: (id) => {
        const z = lesson.zones.find((q) => q.id === id);
        if (!z) return;
        if (ready(z)) {
          rig.jumpTo('A', z.start, z.id);
          return;
        }
        setPendingZone(id);
        if (!zoneInVariant(z, variant)) {
          const v = lesson.model.variants.find((q) => zoneInVariant(z, q.id));
          if (v) setVariant(v.id);
        }
      },
      // The zones this mic can take first; the others say what they switch.
      // One zone in the whole lesson: say so, so the key is never read as dead.
      options: [...pickable.filter(ready), ...pickable.filter((z) => !ready(z))].map((z) => {
        const sw = ready(z) ? '' : zoneSwitch(z);
        return { id: z.id, label: sw ? `${z.label} · ${sw}` : z.label, blurb: pickable.length === 1 ? `${z.band} This is the only suggested starting point here.` : sw ? `${z.band} Picking it switches SETUP to: ${sw}.` : z.band };
      }),
    },
  ];

  const bezel: BezelItem[] = placementBezel(shown, readoutWords(rig, 'A'), zone, stopShortOf(lesson.model));

  const labelFor = (v: ViewId) => sceneLabel(rig, v, ['A']);
  const pred = lesson.predictions.placement;
  const tried = predicted != null && visited.size >= 2;
  const steps: MikingStep[] = [
    {
      key: 'watch',
      title: 'Worked example',
      kind: 'WATCH',
      layout: 'rack',
      rack: {
        render: (w, h) => <DualView rig={ex} art={exArt} view={exView} setView={setExView} w={w} h={h} slots={['A']} interactive={false} showZones={exMark.showZones} zoneIds={[exZone.id]} guides={exMark.guides} pathsFrom={exMark.pathsFrom} highlight={exMark.highlight} labelFor={(v) => sceneLabel(ex, v, ['A'], `A worked example: the mic is placed for you.${exLabel ? ` Marked on the drawing: ${exLabel.text.toLowerCase()}.` : ''}`)} />,
        badge: 'WORKED EXAMPLE · placed for you · blue = suggested starting point · dashed lobe = pattern shape',
        bezel: exBezel,
        params: exParams,
        initialParam: 'piece',
      },
      well: (
        <>
          <Landing looking={`Worked example · ${micType(exType).short} · ${variantShort}`} prompt="Use PIECE to read this starting point one piece at a time. The lit readout and the mark on the drawing show the piece being read." />
          <Card>
            <Point title={`${exStep + 1} · ${wk.title}`}>{wk.text}</Point>
          </Card>
          {exStep === worked.length - 1 ? <Note tone="ok">{`That is how to read a starting point: where to begin, the ${C.words.reference}, the distance, the line, the aim and the clearance. On the next step you place the mic yourself — in two different zones.`}</Note> : null}
        </>
      ),
    },
    {
      key: 'place',
      title: 'Place the mic',
      kind: 'PLACE',
      layout: 'rack',
      rack: {
        render: (w, h) => <DualView rig={rig} art={art} view={view} setView={setView} w={w} h={h} slots={['A']} interactive={!hidden} labelFor={labelFor} />,
        badge: 'Blue = suggested starting points · keep-clear areas show as a mic comes near · dashed lobe = pattern shape · pinch to zoom',
        bezel,
        params,
        initialParam: 'pos',
      },
      well: (
        <>
          {pred ? <PredictCard p={pred} value={predicted} onPick={setPredicted} /> : null}
          {fromNow ? <Body>{`START FROM · ${roleWords(fromNow).toLowerCase()}: ${fromNow.title}${fromNow.mics.length > 1 ? ' (its first mic)' : ''}. Choose another in START.`}</Body> : null}
          <Landing looking={`${t.short} · ${variantShort}`} prompt="Move the mic from its starting setup: drag it (or use POSITION and AIM; drag the amber ring to turn it). Rest it in two different blue zones — then move it around and read what changes." />
          <NowLine text={nowText(rig, ['A'])} />
          {shown.blocked?.partId === 'clamp' ? <Note tone="warn">The mic is already as far as its clip or mount lets it reach, so it stops there.</Note> : shown.blocked ? <Note tone="warn">{`The mic would touch the ${shown.blocked.label.replace(/^the /, '')}, so it stops there.${t.mount === 'stand' && C.placement.blocked[variant] ? ` ${C.placement.blocked[variant]?.trim()}` : ''}`}</Note> : null}
          {zone ? <ZoneCard z={zone} /> : <Body>{`Not at a suggested starting point. ${C.placement.availableLead}: ${available.map((z) => z.label).join('; ') || `none — try another mic type, or a different choice under ${C.variantKey}`}.`}</Body>}
          <Body>{zoneActivityLine([...visited].map((id) => lesson.zones.find((z) => z.id === id)?.label ?? id))}</Body>
          {tried && C.placement.reveal ? <Note tone="ok">{`You predicted “${predicted}”. ${C.placement.reveal}`}</Note> : null}
          {C.placement.typeNotes[mic.typeId] ? <Note>{C.placement.typeNotes[mic.typeId]}</Note> : null}
          <Note>{C.placement.note}</Note>
        </>
      ),
    },
    {
      key: 'learn',
      title: 'How zones work',
      kind: 'LEARN',
      layout: 'read',
      body: (
        <>
          <Body>{C.placement.learn.intro}</Body>
          <Body>{C.placement.learn.separate}</Body>
          <Note tone="warn">{C.placement.learn.clearance}</Note>
          <Body>{C.placement.learn.tendencies}</Body>
        </>
      ),
    },
    {
      key: 'check',
      title: 'Check',
      kind: 'CHECK',
      layout: 'read',
      body: <ScenarioList items={lesson.scenarios.filter((s) => s.page === 'placement')} answers={answers} onAnswered={onAnswered} />,
    },
  ];
  return <PageSteps steps={steps} />;
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={label}>
      <Text style={[styles.chipText, on && { color: colors.amber }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tray: { gap: 6, paddingVertical: 4 },
  trayHead: { color: colors.amberLabel, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: '#2c2c33', backgroundColor: '#101114' },
  chipOn: { borderColor: colors.amber, backgroundColor: '#1d1709' },
  chipText: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 13 },
});
