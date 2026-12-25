/**
 * Module 3 — MONITORING SETUP. Stereo, stereo + sub or multichannel; speaker
 * and listener positions, heights, toe-in; nearfield / midfield; the
 * speaker-to-listener distances, listening angle, left/right symmetry and
 * clear placement conflicts, live. Drag on the plan or the side view, or
 * ride the lane. Distances and angles are CALCULATED.
 */
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { lanePos, laneVal } from '../../soundsystems/rackLayout';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import { BADGE, type RoomLabCtx } from '../labCtx';
import { CollapsibleSection } from '../../LabShell';
import { RoomRackLayout } from '../rackLayout';
import { RoomPlanView } from '../RoomPlanView';
import { RoomSideView } from '../RoomSideView';
import { Body, Caption, Chips, SAFETY_LEVEL_NOTE, TrayHeading } from '../bits';
import {
  bounds,
  editActiveLayout,
  channelGeometry,
  clampInside,
  fmtDelta,
  fmtHz,
  fmtLen,
  keepDesignInside,
  placementConflicts,
  SBIR_MAX_HZ,
  subBoundaries,
  surroundPosition,
  SYM_TOL,
  type Layout,
  type MonitoringConfig,
  type MonitoringField,
  type Pt,
  type RoomDesign,
  type Speaker,
  zCapAt,
} from '../roomModel';

const CONFIGS: { id: MonitoringConfig; label: string }[] = [
  { id: 'stereo', label: 'STEREO' },
  { id: 'stereo_sub', label: 'STEREO + SUB' },
  { id: 'multichannel', label: 'MULTICHANNEL' },
];
const FIELDS: { id: MonitoringField; label: string }[] = [
  { id: 'nearfield', label: 'NEARFIELD' },
  { id: 'midfield', label: 'MIDFIELD' },
  { id: 'other', label: 'OTHER' },
];
const TOES: { id: '0' | '15' | '30'; label: string }[] = [
  { id: '0', label: 'STRAIGHT' },
  { id: '15', label: 'TOE-IN 15°' },
  { id: '30', label: 'TOE-IN 30°' },
];
type HeightTarget = 'tweeter' | 'ears' | 'sub';
/** The lowest seated ear height any control may set, metres. */
const EAR_MIN = 0.6;

/** Rebuild the speaker list for a configuration, keeping L, R and the
 *  listener. The surrounds spawn on the ITU-R BS.775 circle (the L/R radius
 *  at ±110°, audio review 8); every spawn is clamped inside the polygon
 *  (cognitive review 2). */
export function applyConfig(d: RoomDesign, config: MonitoringConfig): RoomDesign {
  const b = bounds(d.room);
  const inside = (p: Pt) => clampInside(p, d.room, { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 });
  const layouts = d.layouts.map((l): Layout => {
    const L = l.speakers.find((s) => s.role === 'L') ?? { role: 'L' as const, ...inside({ x: b.minX + b.width * 0.3, y: b.minY + 0.9 }), z: 1.2, toeDeg: 30 };
    const R = l.speakers.find((s) => s.role === 'R') ?? { role: 'R' as const, ...inside({ x: b.maxX - b.width * 0.3, y: b.minY + 0.9 }), z: 1.2, toeDeg: 30 };
    const keep = (role: Speaker['role'], make: () => Speaker) => l.speakers.find((s) => s.role === role) ?? make();
    const spk: Speaker[] = [L, R];
    if (config !== 'stereo') spk.push(keep('SUB', () => ({ role: 'SUB', ...inside({ x: b.minX + 0.45, y: b.minY + 0.45 }), z: 0.25, toeDeg: 0 })));
    if (config === 'multichannel') {
      spk.push(keep('C', () => ({ role: 'C', ...inside({ x: (L.x + R.x) / 2, y: L.y }), z: L.z, toeDeg: 0 })));
      const base = { ...l, speakers: [L, R] };
      spk.push(keep('LS', () => ({ role: 'LS', ...surroundPosition(d.room, base, 'LS'), z: L.z, toeDeg: 0 })));
      spk.push(keep('RS', () => ({ role: 'RS', ...surroundPosition(d.room, base, 'RS'), z: R.z, toeDeg: 0 })));
    }
    return { ...l, speakers: spk };
  });
  return keepDesignInside({ ...d, layouts, monitoring: { ...d.monitoring, config } });
}

export function MonitoringModule({ ctx }: { ctx: RoomLabCtx }) {
  const { design, update, analysis, units } = ctx;
  const room = design.room;
  const lay = design.layouts[design.active] ?? design.layouts[0];
  const b = analysis.bounds;
  const [view, setView] = useState<'plan' | 'side'>('plan');
  const [selected, setSelected] = useState<string | null>('listener');
  const [heightPick, setHeightTarget] = useState<HeightTarget>('tweeter');
  const st = analysis.stereo;
  const conflicts = placementConflicts(design, analysis);
  const multi = design.monitoring.config === 'multichannel';
  const channels = multi ? channelGeometry(lay, units).filter((c) => c.role !== 'L' && c.role !== 'R') : [];

  // Every write — plan drag, FRONT / LISTENER lanes included — ends under the
  // LOCAL ceiling where the speaker or the ears now stand (toddler pass 2:
  // only the side drag and HEIGHT were capped, so a plan drag under a sloped
  // ceiling left a tweeter above the drawn ceiling).
  const setLayout = (fn: (l: Layout) => Layout) => update((d) => editActiveLayout(d, fn));
  const L = lay.speakers.find((s) => s.role === 'L');
  const R = lay.speakers.find((s) => s.role === 'R');
  const SUB = lay.speakers.find((s) => s.role === 'SUB');
  const subGain = SUB ? subBoundaries(room, SUB) : null;
  // SETUP → STEREO removes the sub while HEIGHT may still be on it: the lane
  // then wrote to nothing and the chooser had no matching row (bug pass
  // 2026-10-01). Without a sub the lane falls back to the tweeters.
  const heightTarget: HeightTarget = heightPick === 'sub' && !SUB ? 'tweeter' : heightPick;
  const spread = L && R ? Math.hypot(R.x - L.x, R.y - L.y) : 1.6;
  const front = L && R ? (L.y + R.y) / 2 - b.minY : 1;
  const listenY = lay.listener.y - b.minY;

  const onDrag = (id: string, p: Pt) => {
    setLayout((l) => {
      if (id === 'listener') return { ...l, listener: { ...l.listener, ...clampInside(p, room, l.listener) } };
      return { ...l, speakers: l.speakers.map((s) => (s.role === id ? { ...s, ...clampInside(p, room, s) } : s)) };
    });
  };
  // Heights stop at the LOCAL ceiling (toddler pass 2026-10-01): the cap was
  // the high point, so under a sloped or vaulted ceiling a tweeter could be
  // dragged through the drawn ceiling line, and its ceiling bounce silently
  // left the model.
  const onSideDrag = (id: string, p: { y: number; z: number }) => {
    setLayout((l) => {
      if (id === 'listener') {
        const q = clampInside({ x: l.listener.x, y: p.y }, room, l.listener);
        return { ...l, listener: { ...l.listener, ...q, earZ: Math.max(EAR_MIN, Math.min(zCapAt(room, q.y), p.z)) } };
      }
      return {
        ...l,
        speakers: l.speakers.map((s) => {
          if (s.role !== id) return s;
          const q = clampInside({ x: s.x, y: p.y }, room, s);
          return { ...s, ...q, z: Math.max(0.1, Math.min(zCapAt(room, q.y), p.z)) };
        }),
      };
    });
  };

  const bezel: BezelItem[] = st
    ? [
        { k: 'VIEW', v: view === 'plan' ? 'PLAN' : 'SIDE' },
        { k: 'DIST L', v: fmtLen(st.distL, units), flex: 1.1 },
        { k: 'DIST R', v: fmtLen(st.distR, units), flex: 1.1 },
        // No triangle when the seat is not in front of both speakers: the
        // angle between two speakers behind the head is not a listening angle.
        st.inFront ? { k: 'ANGLE', v: `${st.angleDeg.toFixed(0)}°` } : { k: 'ANGLE', v: 'NONE', tint: '#ff5a48' },
        { k: 'L−R', v: fmtDelta(st.distL - st.distR, units), tint: st.pathDiff > SYM_TOL ? '#ff5a48' : colors.green, flex: 1.1 },
      ]
    : [{ k: 'VIEW', v: view === 'plan' ? 'PLAN' : 'SIDE' }];

  const heightVal = heightTarget === 'ears' ? lay.listener.earZ : heightTarget === 'sub' ? (SUB?.z ?? 0.25) : (L?.z ?? 1.2);
  const setHeight = (z: number) =>
    setLayout((l) => {
      // Ears never under 0.6 m — the side drag's floor (toddler pass 2: the
      // lane's bottom put seated ears 10 cm off the floor).
      if (heightTarget === 'ears') return { ...l, listener: { ...l.listener, earZ: Math.max(EAR_MIN, Math.min(z, zCapAt(room, l.listener.y))) } };
      const roles: Speaker['role'][] = heightTarget === 'sub' ? ['SUB'] : ['L', 'R', 'C', 'LS', 'RS'];
      return { ...l, speakers: l.speakers.map((s) => (roles.includes(s.role) ? { ...s, z: Math.min(z, zCapAt(room, s.y)) } : s)) };
    });
  const H_MAX = Math.max(1.2, room.height - 0.1);

  const params: DockParam[] = [
    // A plain SIDE VIEW switch in the dock (owner 2026-10-10: the bezel's VIEW
    // cell was too easy to miss) — the same switch the Miking lessons use.
    // Two lines: one line cut it to "SIDE …" on a 411 dp phone.
    { kind: 'toggle', id: 'view', label: 'SIDE VIEW', labelLines: 2, value: view === 'side', onToggle: () => setView((v) => (v === 'plan' ? 'side' : 'plan')) },
    {
      kind: 'fader',
      id: 'spread',
      label: 'SPREAD',
      value: lanePos(spread, 0.6, Math.max(1.2, b.width - 0.4)),
      onChange: (v) => {
        const s = laneVal(v, 0.6, Math.max(1.2, b.width - 0.4), 0.01);
        setLayout((l) => {
          const l0 = l.speakers.find((x) => x.role === 'L');
          const r0 = l.speakers.find((x) => x.role === 'R');
          if (!l0 || !r0) return l;
          // SPREAD sets the PAIR symmetrically about the room's centre line,
          // level with each other (Android pass 2026-10-14: it kept the pair's
          // own midpoint, so after one speaker was dragged no lane could bring
          // it back to centre). Level, the lane's value IS the L–R distance.
          const mx = (b.minX + b.maxX) / 2;
          const y = (l0.y + r0.y) / 2;
          // Every lane write lands inside the polygon (cognitive review 2).
          return { ...l, speakers: l.speakers.map((x) => (x.role === 'L' ? { ...x, ...clampInside({ x: mx - s / 2, y }, room, x) } : x.role === 'R' ? { ...x, ...clampInside({ x: mx + s / 2, y }, room, x) } : x)) };
        });
      },
      format: (v) => `${fmtLen(laneVal(v, 0.6, Math.max(1.2, b.width - 0.4), 0.01), units)} between L and R`,
      formatShort: (v) => fmtLen(laneVal(v, 0.6, Math.max(1.2, b.width - 0.4), 0.01), units),
    },
    {
      kind: 'fader',
      id: 'front',
      label: 'FRONT',
      value: lanePos(front, 0.2, Math.max(0.6, b.length - 1)),
      onChange: (v) => {
        const y = b.minY + laneVal(v, 0.2, Math.max(0.6, b.length - 1), 0.01);
        setLayout((l) => ({ ...l, speakers: l.speakers.map((x) => (x.role === 'L' || x.role === 'R' || x.role === 'C' ? { ...x, ...clampInside({ x: x.x, y }, room, x) } : x)) }));
      },
      format: (v) => `${fmtLen(laneVal(v, 0.2, Math.max(0.6, b.length - 1), 0.01), units)} from the front wall`,
      formatShort: (v) => fmtLen(laneVal(v, 0.2, Math.max(0.6, b.length - 1), 0.01), units),
    },
    {
      kind: 'fader',
      id: 'listen',
      // SEAT, not LISTENER: a fader key fits ~7 characters on a 411 dp phone
      // and "LISTENE…" was cut (Android pass 2026-10-14).
      label: 'SEAT',
      value: lanePos(listenY, 0.4, Math.max(0.8, b.length - 0.3)),
      onChange: (v) => {
        const y = b.minY + laneVal(v, 0.4, Math.max(0.8, b.length - 0.3), 0.01);
        setLayout((l) => ({ ...l, listener: { ...l.listener, ...clampInside({ x: l.listener.x, y }, room, l.listener) } }));
      },
      format: (v) => `${fmtLen(laneVal(v, 0.4, Math.max(0.8, b.length - 0.3), 0.01), units)} from the front wall`,
      formatShort: (v) => fmtLen(laneVal(v, 0.4, Math.max(0.8, b.length - 0.3), 0.01), units),
      tint: colors.green,
    },
    {
      kind: 'fader',
      id: 'height',
      label: 'HEIGHT',
      value: lanePos(heightVal, 0.1, H_MAX),
      onChange: (v) => {
        // A height is invisible on the plan: riding HEIGHT shows the side
        // view, where the tweeters (or the ears) follow the finger.
        if (view === 'plan') setView('side');
        setHeight(laneVal(v, 0.1, H_MAX, 0.01));
      },
      format: (v) => `${heightTarget === 'ears' ? 'ears' : heightTarget === 'sub' ? 'sub driver' : 'tweeters'} ${fmtLen(laneVal(v, 0.1, H_MAX, 0.01), units)}`,
      formatShort: (v) => fmtLen(laneVal(v, 0.1, H_MAX, 0.01), units),
      chooser: {
        title: 'WHICH HEIGHT',
        options: [
          { id: 'tweeter', label: 'Tweeter height (all speakers)', blurb: 'The acoustic center of each monitor. Most makers design for the tweeter at or just above ear height.' },
          { id: 'ears', label: 'Seated ear height', blurb: 'Where your ears are when you sit to mix — measure it; typical seated ear height is 1.1–1.3 m.' },
          ...(SUB ? [{ id: 'sub', label: 'Subwoofer driver height', blurb: 'A sub usually sits on the floor; below 80 Hz its height barely matters for aiming (it still changes which height modes it drives).' }] : []),
        ],
        selectedId: heightTarget,
        onSelect: (id) => setHeightTarget(id as HeightTarget),
      },
    },
    {
      kind: 'group',
      id: 'setup',
      label: 'SETUP',
      valueLabel: design.monitoring.config === 'stereo' ? 'STEREO' : design.monitoring.config === 'stereo_sub' ? '2.1' : 'MULTI',
      render: () => <SetupTray ctx={ctx} />,
    },
  ];

  const stage = (w: number, h: number) =>
    view === 'plan' ? (
      <RoomPlanView w={w} h={h} design={design} analysis={analysis} layers={{ triangle: true, boundaries: true, dims: true, treatment: false }} edit="monitoring" selected={selected} onSelect={setSelected} onDrag={onDrag} />
    ) : (
      <RoomSideView w={w} h={h} design={design} analysis={analysis} edit selected={selected} onSelect={setSelected} onDrag={onSideDrag} showReflections={false} />
    );

  const sbirL = analysis.sbir.filter((s) => s.speaker === 'L');
  const sbirLine =
    sbirL.length > 0
      ? `First cancellations at the seat from the L speaker (ESTIMATED, woofer band): ${sbirL.map((s) => `${s.surface} ${fmtLen(s.distance, units, { small: true })} → ~${fmtHz(s.notchHz)}`).join(' · ')}. Only cancellations under ~${SBIR_MAX_HZ} Hz are listed, because there the woofer radiates in every direction. Each one repeats at odd multiples of its frequency. Distances are measured to the front of the speaker, where the woofer is.`
      : `No boundary cancellation below ~${SBIR_MAX_HZ} Hz at the seat (ESTIMATED).`;

  return (
    <RoomRackLayout
      rack={{ stage, badge: BADGE.monitoring, bezel, params, initialParam: 'spread', hideDragTag: true }}
      caption="Drag the speakers and the listener on the plan (tap SIDE VIEW for heights), or slide SPREAD (it sets the pair evenly about the room's center line), FRONT, SEAT (the listener) and HEIGHT (HEIGHT opens the side view). SETUP picks stereo, stereo + sub or multichannel, the listening distance (nearfield or midfield), and toe-in. The distance name is printed under the listening angle and turns amber when the speakers sit outside that distance."
      captionFirst
      wellTop={
        <View style={{ gap: 6 }}>
          {st && !st.inFront ? (
            <Text style={styles.warn}>
              {`No stereo triangle: the listener is not far enough in front of both speakers (L ${fmtLen(st.distL, units)} · R ${fmtLen(st.distR, units)} from the ears). Slide SEAT farther into the room, or FRONT toward the front wall, until the seat is ahead of the speakers.`}
            </Text>
          ) : st ? (
            <Text style={styles.line}>
              {`Listening angle ${st.angleDeg.toFixed(0)}° · L ${fmtLen(st.distL, units)} · R ${fmtLen(st.distR, units)} · difference ${fmtLen(st.pathDiff, units, { small: true })} ${st.pathDiff > SYM_TOL ? '— beyond the ' + fmtLen(SYM_TOL, units, { small: true }) + ' tolerance, so the center image pulls to one side' : '— within tolerance'}.`}
            </Text>
          ) : null}
          {st ? (
            <Text style={styles.line}>
              {`Listener ${fmtLen(Math.abs(st.axisOffset), units, { small: true })} ${Math.abs(st.axisOffset) < 0.02 ? 'from' : st.axisOffset > 0 ? 'right of' : 'left of'} the center line · side walls L ${fmtLen(st.wallL.side, units)} / R ${fmtLen(st.wallR.side, units)} · front wall (to the woofer) L ${fmtLen(st.wallL.front, units)} / R ${fmtLen(st.wallR.front, units)} · tweeters ${fmtDelta(st.heightDiff, units)} vs ears.`}
            </Text>
          ) : null}
          {channels.length > 0 ? (
            <Text style={styles.line}>
              {`Surround layout check (ITU-R BS.775) · ${channels.map((c) => `${c.role} ${c.angleDeg.toFixed(0)}° ${fmtLen(c.distance, units)}${c.flags.length ? ` ! ${c.flags.join(', ')}` : ' ✓'}`).join(' · ')}. Surrounds belong at ±100–120°, with all speakers the same distance from the ears or delayed to match.`}
            </Text>
          ) : null}
          {subGain ? (
            <Text style={styles.line}>
              {subGain.count > 0
                ? `SUB boundary gain (ESTIMATED): close to ${subGain.count} boundar${subGain.count === 1 ? 'y' : 'ies'} (${subGain.names.join(', ')}). That gives up to about +6 dB per boundary in the low bass, well below ~190 Hz. A floor sub gets gain from its boundaries, not a notch.`
                : 'SUB away from every boundary: no boundary gain, and a sub toward the middle of the room drives the first modes only weakly (ESTIMATED).'}
            </Text>
          ) : null}
          <Caption>{sbirLine}</Caption>
          {conflicts.length > 0 ? (
            <View style={styles.conflicts}>
              <Text style={styles.conflictHead}>PLACEMENT CONFLICTS</Text>
              {conflicts.map((c, i) => (
                <Text key={i} style={styles.conflict}>
                  {`! ${c.text}`}
                </Text>
              ))}
            </View>
          ) : (
            <Text style={styles.ok}>No placement conflicts in the model.</Text>
          )}
        </View>
      }
    >
      <Body>
        A good starting point, not a law: the two speakers and your head form an equilateral triangle (a 60° listening angle), the two speakers sit at the same distance from their side walls and from the front wall, and the listening position is on the room's center line. Matched left and right geometry is what the makers of monitors ask for first, because the early reflections from the left and right sides then match, and the center image stays put.
      </Body>
      <Caption>A stand must be rated for the monitor's weight and must have a wide or weighted base. Midfields, and anything on a wall bracket, must be fastened into the structure of the building (studs or masonry) with rated hardware. Route cables along the wall; if one must cross a walkway, use a cable ramp or tape it flat.</Caption>
      <Caption>{SAFETY_LEVEL_NOTE}</Caption>
      {/* owner 2026-11-21: "build the second-pass collapse fixes too": the method behind the task starts CLOSED, one tap away, every word kept. */}
      <CollapsibleSection title="MORE DETAIL · DISTANCE, HEIGHT AND THE CANCELLATION GUIDE" startOpen={false}>
        <Body>
          Nearfield monitors are meant to be heard from about 1–1.5 m, midfields from about 2–4 m; farther away the room takes over from the speaker. Most people begin with the tweeters at or slightly above ear height and the speakers toed in so their axes cross at or just behind your head. Then they listen, and move things.
        </Body>
        <Caption>{`The cancellation guide above compares the two paths to the seat. The bounce travels farther than the direct sound by Δ = path − direct, and it cancels where Δ is half a wavelength: f = c ÷ (2 × Δ). That becomes the familiar c ÷ (4 × distance) only when you sit straight out from the wall, in line with the speaker.`}</Caption>
      </CollapsibleSection>
    </RoomRackLayout>
  );
}

function SetupTray({ ctx }: { ctx: RoomLabCtx }) {
  const { design, update } = ctx;
  const lay = design.layouts[design.active] ?? design.layouts[0];
  const L = lay.speakers.find((s) => s.role === 'L');
  const toe = String(L?.toeDeg ?? 30) as '0' | '15' | '30';
  const toeOn = TOES.some((t) => t.id === toe) ? toe : null;
  return (
    <View style={{ gap: 10 }}>
      <TrayHeading>CONFIGURATION</TrayHeading>
      <Chips items={CONFIGS} value={design.monitoring.config} onPick={(id) => update((d) => applyConfig(d, id))} />
      <Caption>Stereo + sub adds a subwoofer you can drag anywhere; multichannel adds a center and two surrounds. The sub's position changes which room modes it drives — try it in a corner and in the middle and compare. Two subs in mirrored positions often even the bass out. With one sub, try the sub crawl: put the sub at the seat, play a bass loop and crawl around the floor to find where the bass sounds most even. Then put the sub there.</Caption>
      <Caption>Set the sub's crossover, polarity and phase/delay by measuring at the seat — the wrong polarity makes a hole at the crossover frequency.</Caption>
      <Caption>ITU-R BS.775 is a standard layout for surround speakers: center 0°, L/R ±30°, surrounds ±100–120°, all the same distance from the ears or delayed to match. The surrounds start on that circle; the readouts above flag an angle or a distance that drifts.</Caption>
      <Caption>After calibrating, leave the monitors' own gain alone and set level at the monitor controller; if a monitor's red clip light comes on, turn the level down. Treating the room will not fix clipping.</Caption>
      <TrayHeading>LISTENING DISTANCE CLASS</TrayHeading>
      <Chips items={FIELDS} value={design.monitoring.field} onPick={(id) => update((d) => ({ ...d, monitoring: { ...d.monitoring, field: id } }))} />
      <TrayHeading>TOE-IN</TrayHeading>
      <Chips
        items={TOES}
        value={toeOn}
        onPick={(id) => {
          const deg = Number(id);
          update((d) => ({ ...d, layouts: d.layouts.map((l) => ({ ...l, speakers: l.speakers.map((s) => (s.role === 'SUB' ? s : { ...s, toeDeg: s.role === 'C' ? 0 : deg })) })) }));
        }}
      />
      <TrayHeading>MONITOR MODEL (OPTIONAL)</TrayHeading>
      <TextInput
        style={styles.input}
        value={design.monitoring.model}
        onChangeText={(t) => update((d) => ({ ...d, monitoring: { ...d.monitoring, model: t.slice(0, 40) } }))}
        placeholder="e.g. 5-inch two-way nearfield"
        placeholderTextColor="#55575f"
        accessibilityLabel="Monitor model or type"
      />
      <Caption>Just a label for your notes — the model does not look up speaker data.</Caption>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  warn: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: '#ff8a5c' },
  conflicts: { gap: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,90,72,0.45)', backgroundColor: '#1a1110', padding: 8 },
  conflictHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.3, color: '#ff8a5c' },
  conflict: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  ok: { fontFamily: fonts.barlowMedium, fontSize: 12.5, color: colors.green },
  input: { fontFamily: fonts.barlowMedium, fontSize: 14, color: colors.textPrimary, borderWidth: 1, borderColor: '#2c2c33', borderRadius: 8, backgroundColor: '#0c0c0f', paddingHorizontal: 10, paddingVertical: 8 },
});
