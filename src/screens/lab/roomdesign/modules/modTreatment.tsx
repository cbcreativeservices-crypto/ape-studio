/**
 * Module 5 — ADD TREATMENT. The Wave lab's absorption concepts attached to
 * the room model: absorbers at the modelled reflection points, corner bass
 * traps, a ceiling cloud, diffusers, a rug, freestanding panels. Adjust size
 * and thickness, switch each item off and on (A/B), and see which modelled
 * paths now meet treatment. Everything here is ESTIMATED.
 */
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { lanePos, laneVal } from '../../soundsystems/rackLayout';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import { BADGE, type RoomLabCtx } from '../labCtx';
import { RoomRackLayout } from '../rackLayout';
import { RoomPlanView, treatmentCentre } from '../RoomPlanView';
import { Body, Caption, TrayButton, TrayHeading } from '../bits';
import { PLAIN_TERMS } from '../../../../features/lab/plainTerms';
import { confirmDialog } from '../../../../lib/confirm';
import { clearTreatment, hasKind, RESET_TREATMENT, TOGGLE_HINT, toggleKind, type ToggleKind } from '../treatmentToggle';
import {
  analyze,
  basstrapAt,
  depthLimitHz,
  goboBeside,
  goboOutOfPlayLine,
  isReflexVertex,
  fmtHz,
  fmtLen,
  signedSeconds,
  moveTreatment,
  newId,
  reflectionSurfaceName,
  rt60Bands,
  treatmentAlpha,
  treatmentAtReflection,
  TREATMENT_INFO,
  type Pt,
  type Reflection,
  type RoomDesign,
  type Treatment,
} from '../roomModel';

const THICK_MIN = 0.025;
const THICK_MAX = 0.4;
const SIZE_MIN = 0.4;
const SIZE_MAX = 2.4;
const FLASH_MS = 1000;
/** THICK / SIZE with no item in the room (slider audit 2026-10-14). */
export const NO_ITEM_LOCK = 'nothing to resize yet — ADD a treatment item first';
/** The on/off key's own reason: it switches an item, it does not resize one. */
export const NO_ITEM_SWITCH = 'nothing to switch yet — ADD a treatment item first';

/** The reflection ABSORB NEXT would treat: the earliest untreated path the
 *  kit can reach (never the desk bounce), inside 20 ms first. */
export function nextReflectionToTreat(reflections: Reflection[]): Reflection | undefined {
  const treatable = reflections.filter((r) => !r.treatedBy && r.surface.kind !== 'desk');
  return treatable.find((r) => r.delayMs < 20) ?? treatable[0];
}

export function TreatmentModule({ ctx }: { ctx: RoomLabCtx }) {
  const { design, update, analysis, units } = ctx;
  const room = design.room;
  const [selId, setSelId] = useState<string | null>(design.treatment[0]?.id ?? null);
  const sel = design.treatment.find((t) => t.id === selId) ?? design.treatment[0] ?? null;
  // A just-added item wears a ring for a second (answers the learner's tap).
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (flashTimer.current) clearTimeout(flashTimer.current);
  }, []);
  const flashItem = (id: string) => {
    setFlash(`tr_${id}`);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  };

  const setItems = (fn: (ts: Treatment[]) => Treatment[]) => update((d) => ({ ...d, treatment: fn(d.treatment) }));
  /** Select + ring what an ADD put in. When the add was dropped as a duplicate
   *  (sameSpot), select the twin already there: the dropped id matched nothing,
   *  so the selection fell back to the FIRST item and THICK / SIZE then shaped
   *  a different panel than the one just tapped in (night pass 2, 2026-10-01). */
  const selectAdded = (t: Treatment) => {
    const twin = design.treatment.find((x) => sameSpot(x, t));
    const id = twin ? twin.id : t.id;
    setSelId(id);
    flashItem(id);
  };
  const patchSel = (patch: Partial<Treatment>) => {
    if (!sel) return;
    setItems((ts) => ts.map((t) => (t.id === sel.id ? { ...t, ...patch } : t)));
  };

  // With-and-without: the same room with every item switched off.
  const bare = rt60Bands(room, []);
  const now = analysis.rt60;
  const mid = (bands: typeof now) => bands.find((b) => b.hz === 500)?.sabine ?? NaN;
  const low = (bands: typeof now) => bands.find((b) => b.hz === 125)?.sabine ?? NaN;
  const treated = analysis.reflections.filter((r) => r.treatedBy).length;
  const total = analysis.reflections.length;

  // Through the model's moveTreatment (toddler pass 2026-10-01): a rug,
  // cloud or gobo followed the finger off the plan and out of reach.
  const onDrag = (id: string, p: Pt) => {
    const tid = id.replace(/^tr_/, '');
    setItems((ts) => ts.map((t) => (t.id === tid ? moveTreatment(t, p, room) : t)));
  };

  const next = nextReflectionToTreat(analysis.reflections);
  const nextLabel = next
    ? next.surface.kind === 'wall'
      ? `ABSORB NEXT: ${next.speaker} → WALL ${next.surface.edge + 1} (+${next.delayMs.toFixed(1)} ms)`
      : next.surface.kind === 'ceiling'
        ? `ABSORB NEXT: CEILING CLOUD (+${next.delayMs.toFixed(1)} ms)`
        : `ABSORB NEXT: FLOOR RUG (+${next.delayMs.toFixed(1)} ms)`
    : 'ABSORB NEXT: NO MORE SPOTS TO TREAT';
  const addAtNextReflection = () => {
    if (!next) return;
    const t = treatmentAtReflection(next, room);
    if (!t) return;
    // Judged against the LATEST list, not this render's: a double tap used to
    // stack two identical panels on the same reflection point (bug pass
    // 2026-10-01).
    setItems((ts) => (ts.some((x) => sameSpot(x, t)) ? ts : [...ts, t]));
    selectAdded(t);
  };
  /** In the room → tap takes every item of that kind out; not in the room →
   *  it goes in (owner 2026-12-11). Judged on the LATEST list, so a fast
   *  double tap is in-then-out, never two items stacked (bug pass 2026-10-01). */
  const toggle = (kind: ToggleKind, make: (ts: Treatment[]) => Treatment[], first?: Treatment) => {
    const adding = !hasKind(design.treatment, kind);
    setItems((ts) => toggleKind(ts, kind, make));
    if (adding && first) {
      setSelId(first.id);
      flashItem(first.id);
    }
  };
  const addTraps = () => {
    // Never on an outside (270 degree) corner (the alcove's inner one): a corner
    // trap cannot sit there. Four traps as before, so the RT60 (which reads
    // each trap's area, not its corner) is unchanged (checker 2026-11-25).
    const fresh = room.vertices.map((_, i) => i).filter((i) => !isReflexVertex(room.vertices, i)).slice(0, 4).map((i) => basstrapAt(room, i));
    toggle('basstrap', () => fresh, fresh[0]);
  };
  const resetTreatment = () =>
    confirmDialog(RESET_TREATMENT.title, RESET_TREATMENT.body, RESET_TREATMENT.yes, () => {
      update(clearTreatment);
      setSelId(null);
      setFlash(null);
    }, { destructive: true });
  const kindButton = (label: string, kind: ToggleKind, onPress: () => void) => {
    const inRoom = hasKind(design.treatment, kind);
    return <TrayButton key={kind} label={`${inRoom ? '●' : '○'} ${label}`} tint={inRoom ? 'green' : 'amber'} onPress={onPress} />;
  };
  const addKind = (kind: ToggleKind) => {
    const lay = design.layouts[design.active] ?? design.layouts[0];
    const lis = lay.listener;
    const L = lay.speakers.find((s) => s.role === 'L') ?? lis;
    let t: Treatment;
    if (kind === 'cloud') t = { id: newId('tr'), kind, x: (analysis.bounds.minX + analysis.bounds.maxX) / 2, y: (L.y + lis.y) / 2, width: 1.2, height: 1.2, thickness: 0.1, z: room.height - 0.25, enabled: true };
    else if (kind === 'rug') t = { id: newId('tr'), kind, x: (analysis.bounds.minX + analysis.bounds.maxX) / 2, y: (L.y + lis.y) / 2, width: 1.6, height: 1.6, thickness: 0.01, z: 0, enabled: true };
    else if (kind === 'diffuser') {
      // The rear wall: the edge whose midpoint is furthest along +y.
      let rear = 0;
      let best = -Infinity;
      room.vertices.forEach((v, i) => {
        const q = room.vertices[(i + 1) % room.vertices.length];
        const my = (v.y + q.y) / 2;
        if (my > best) {
          best = my;
          rear = i;
        }
      });
      t = { id: newId('tr'), kind, wall: rear, pos: 0.5, width: 1.2, height: 1.2, thickness: 0.15, z: 1.2, enabled: true };
    } else if (kind === 'gobo') {
      // Beside the left speaker, inside the walls even when L is near one; a
      // 1.6 m-tall face (GOBO_FACE, checker 2026-11-25). It always faces down
      // the room: the model has no rotation.
      t = goboBeside(room, lay);
    }
    else return;
    toggle(kind, () => [t], t);
  };

  const bezel: BezelItem[] = [
    { k: 'TREATED', v: `${treated}/${total}`, tint: treated === total && total > 0 ? colors.green : undefined },
    { k: 'RT60 500', v: Number.isFinite(mid(now)) ? `${mid(now).toFixed(2)} s` : '—' },
    // "≈": indicative only — 125 Hz sits under the Schroeder frequency (audio review 13).
    { k: 'RT60 125 ≈', v: Number.isFinite(low(now)) ? `${low(now).toFixed(2)} s` : '—' },
    // The 500 Hz decay against the same room with NO treatment. Rounded
    // first, so a tiny negative never prints "−0.00" (Android pass
    // 2026-10-14); an unchanged room reads "±0.00 s".
    { k: 'VS BARE', v: Number.isFinite(mid(now)) && Number.isFinite(mid(bare)) ? signedSeconds(mid(now) - mid(bare)) : '—' },
  ];
  const fmtS = (x: number) => (Number.isFinite(x) ? `${x.toFixed(2)} s` : '—');

  // A rug is modelled at ONE thickness (with underlay: RUG_ALPHA), so THICK on
  // a rug moved the number in the lane and nothing else — not α, not the
  // RT60, not the picture (toddler pass 3). A selected rug has SIZE only.
  const rugSel = sel?.kind === 'rug';
  const thickParam: DockParam = {
    kind: 'fader',
    id: 'thick',
    label: 'THICK',
    value: lanePos(sel?.thickness ?? 0.1, THICK_MIN, THICK_MAX),
    onChange: (v) => patchSel({ thickness: laneVal(v, THICK_MIN, THICK_MAX, 0.005) }),
    format: (v) => {
      const th = laneVal(v, THICK_MIN, THICK_MAX, 0.005);
      if (!sel) return 'ADD an item first';
      // A diffuser scatters; its depth sets how low it works (audio review 14).
      // One lane line: keep it under ~40 characters so it clears the lane's label.
      const down = `≈${Math.round(depthLimitHz(th, analysis.c))} Hz`;
      if (sel.kind === 'diffuser') return `${TREATMENT_INFO[sel.kind].short} ${fmtLen(th, units, { small: true })} deep · scatters to ${down}`;
      return `${TREATMENT_INFO[sel.kind].short} ${fmtLen(th, units, { small: true })} · α125 ${treatmentAlpha({ kind: sel.kind, thickness: th }, 0).toFixed(2)} · full to ${down}`;
    },
    formatShort: (v) => fmtLen(laneVal(v, THICK_MIN, THICK_MAX, 0.005), units, { small: true }),
    // Nothing to resize until an item exists: LOCKED with its reason, not a
    // lane that moves and changes nothing (slider audit 2026-10-14).
    locked: sel ? undefined : NO_ITEM_LOCK,
  };

  const params: DockParam[] = [
    ...(rugSel ? [] : [thickParam]),
    {
      kind: 'fader',
      id: 'size',
      label: 'SIZE',
      value: lanePos(sel?.width ?? 0.6, SIZE_MIN, SIZE_MAX),
      onChange: (v) => {
        const w = laneVal(v, SIZE_MIN, SIZE_MAX, 0.05);
        patchSel(sel && (sel.kind === 'cloud' || sel.kind === 'rug') ? { width: w, height: w } : { width: w });
      },
      format: (v) => (sel ? `${TREATMENT_INFO[sel.kind].short} ${fmtLen(laneVal(v, SIZE_MIN, SIZE_MAX, 0.05), units)} wide` : 'ADD an item first'),
      formatShort: (v) => fmtLen(laneVal(v, SIZE_MIN, SIZE_MAX, 0.05), units),
      locked: sel ? undefined : NO_ITEM_LOCK,
    },
    {
      kind: 'group',
      id: 'add',
      label: 'ADD',
      valueLabel: `${design.treatment.length} ${design.treatment.length === 1 ? 'ITEM' : 'ITEMS'}`,
      render: () => (
        <View style={{ gap: 8 }}>
          <TrayHeading>ADD TREATMENT</TrayHeading>
          <View style={styles.btnRow}>
            <TrayButton label={nextLabel} tint="green" onPress={addAtNextReflection} disabled={!next} />
            {kindButton('BASS TRAPS IN THE CORNERS', 'basstrap', addTraps)}
            {kindButton('CEILING CLOUD', 'cloud', () => addKind('cloud'))}
            {kindButton('RUG', 'rug', () => addKind('rug'))}
            {kindButton('DIFFUSER (REAR WALL)', 'diffuser', () => addKind('diffuser'))}
            {kindButton('FREESTANDING PANEL', 'gobo', () => addKind('gobo'))}
          </View>
          <Caption>{TOGGLE_HINT}</Caption>
          <View style={styles.btnRow}>
            <TrayButton label={RESET_TREATMENT.button} tint="dim" onPress={resetTreatment} disabled={design.treatment.length === 0} />
          </View>
          {/* G1 module 5 (lab fix round 2026-11-14): after the traps "TREATED
              stays 0/14" read as "it didn't work". TREATED counts reflection
              paths that land on a panel; corner traps rarely sit on one. */}
          {design.treatment.some((t) => t.kind === 'basstrap') ? (
            <Caption>{`Bass traps work on the low notes: watch the RT60 125 ≈ readout go down. TREATED counts only the reflection paths that land on a panel or pass through a freestanding one (now ${treated}/${total}); corner traps rarely sit on one, so TREATED may not move.`}</Caption>
          ) : null}
          <Caption>{`The suggested spots follow your speaker and listening positions: the model works out where the first reflections hit, and the absorber goes there. ABSORB NEXT names its target${next ? ` — now ${next.speaker} → ${reflectionSurfaceName(next)}` : ''}. ABSORB NEXT skips the desk bounce, because no panel mounts on a desk top. A freestanding panel in that path still counts. Drag any item afterwards.`}</Caption>
        </View>
      ),
    },
    {
      kind: 'toggle',
      id: 'ab',
      label: sel ? (sel.enabled ? 'ITEM ON' : 'ITEM OFF') : 'ADD FIRST',
      // Two short lines: on one line "ADD FIRST" was cut to "ADD FI…" on a
      // 411 dp phone (Android pass 2026-10-14).
      labelLines: 2,
      value: !!sel?.enabled,
      // No item, nothing to switch: LOCKED with its reason, like THICK and SIZE.
      locked: !sel ? NO_ITEM_SWITCH : undefined,
      // Flip the LATEST state: a fast double tap read the same render twice
      // and landed one toggle instead of two (bug pass 2026-10-01).
      onToggle: () => {
        if (!sel) return;
        setItems((ts) => ts.map((t) => (t.id === sel.id ? { ...t, enabled: !t.enabled } : t)));
      },
    },
    {
      kind: 'group',
      id: 'items',
      label: 'ITEMS',
      valueLabel: sel ? TREATMENT_INFO[sel.kind].short : '—',
      render: () => (
        <View style={{ gap: 8 }}>
          <TrayHeading>TREATMENT IN THIS ROOM</TrayHeading>
          {design.treatment.length === 0 ? <Caption>Nothing yet — use ADD.</Caption> : null}
          {design.treatment.map((t) => {
            const c = treatmentCentre(t, room);
            const on = sel?.id === t.id;
            return (
              <View key={t.id} style={[styles.itemRow, on && styles.itemRowOn, flash === `tr_${t.id}` && styles.itemRowNew]}>
                <Text style={[styles.itemText, !t.enabled && styles.itemOff]}>
                  {`${TREATMENT_INFO[t.kind].label} · ${fmtLen(t.width, units)} × ${fmtLen(t.height, units)} · ${fmtLen(t.thickness, units, { small: true })} thick${c ? ` · at ${fmtLen(c.x - analysis.bounds.minX, units)}, ${fmtLen(c.y - analysis.bounds.minY, units)}` : ''}${t.enabled ? '' : ' · OFF'}`}
                </Text>
                <View style={styles.btnRow}>
                  <TrayButton label={on ? 'SELECTED' : 'SELECT'} tint={on ? 'amber' : 'dim'} onPress={() => setSelId(t.id)} />
                  <TrayButton label={t.enabled ? 'SWITCH OFF' : 'SWITCH ON'} tint="dim" onPress={() => setItems((ts) => ts.map((x) => (x.id === t.id ? { ...x, enabled: !x.enabled } : x)))} />
                  <TrayButton label="REMOVE" tint="dim" onPress={() => setItems((ts) => ts.filter((x) => x.id !== t.id))} />
                </View>
              </View>
            );
          })}
          {design.treatment.length > 0 ? (
            <View style={styles.btnRow}>
              <TrayButton label="ALL OFF (COMPARE)" tint="dim" onPress={() => setItems((ts) => ts.map((t) => ({ ...t, enabled: false })))} />
              <TrayButton label="ALL ON" tint="dim" onPress={() => setItems((ts) => ts.map((t) => ({ ...t, enabled: true })))} />
              <TrayButton label={RESET_TREATMENT.button} tint="dim" onPress={resetTreatment} />
            </View>
          ) : null}
        </View>
      ),
    },
  ];

  const stage = (w: number, h: number) => (
    <RoomPlanView w={w} h={h} design={design} analysis={analysis} layers={{ reflections: true, treatment: true, dims: false }} edit="treatment" selected={sel ? `tr_${sel.id}` : null} onSelect={(id) => setSelId(id.replace(/^tr_/, ''))} onDrag={onDrag} highlight={flash} />
  );

  // One of the two IS the design on screen — the host's analysis (toddler
  // pass 2: three full analyses ran on every drag frame of a panel).
  const withoutSel = sel ? (!sel.enabled ? analysis : analyze({ ...design, treatment: design.treatment.map((t) => (t.id === sel.id ? { ...t, enabled: false } : t)) })) : null;
  const withSel = sel ? (sel.enabled ? analysis : analyze({ ...design, treatment: design.treatment.map((t) => (t.id === sel.id ? { ...t, enabled: true } : t)) })) : null;

  return (
    <RoomRackLayout
      // The lane must bind a fader (the rack's contract), so the landing keeps
      // THICK bound and says "ADD an item first" until there is an item.
      rack={{ stage, badge: BADGE.treatment, bezel, params, initialParam: rugSel ? 'size' : 'thick', hideDragTag: true }}
      caption="ABSORB NEXT places an absorber at the next untreated reflection point the model found (its button names it); the ADD tray also has bass traps in the corners, a cloud, a rug, a diffuser and a freestanding panel (gobo). Drag items on the plan; THICK and SIZE shape the selected one; ITEM ON/OFF compares with and without it. A ✓ on a path means it meets treatment. Keep panels clear of outlets, lights and heaters."
      wellTop={
        sel ? (
          <View style={{ gap: 4 }}>
            <Text style={styles.line}>{`${TREATMENT_INFO[sel.kind].label}: ${TREATMENT_INFO[sel.kind].blurb}`}</Text>
            {/* A gobo in the direct sound or on a speaker / the seat treats nothing (checker 2026-11-25). */}
            {goboOutOfPlayLine(sel, design.layouts[design.active] ?? design.layouts[0]) ? <Text style={styles.line}>{goboOutOfPlayLine(sel, design.layouts[design.active] ?? design.layouts[0])}</Text> : null}
            {withSel && withoutSel ? (
              <Text style={styles.line}>
                {sel.kind === 'diffuser'
                  ? `Paths that meet treatment: ${withSel.reflections.filter((r) => r.treatedBy).length} of ${withSel.reflections.length} with it, ${withoutSel.reflections.filter((r) => r.treatedBy).length} without it. At ${fmtLen(sel.thickness, units, { small: true })} deep, it scatters sound down to ≈ ${fmtHz(depthLimitHz(sel.thickness, analysis.c))}. The sound is scattered, not absorbed, so the RT60 barely moves (mid ≈ ${fmtS(mid(withSel.rt60))}).`
                  : `Paths that meet treatment: ${withSel.reflections.filter((r) => r.treatedBy).length} of ${withSel.reflections.length} with it, ${withoutSel.reflections.filter((r) => r.treatedBy).length} without it. Mid RT60: ≈ ${fmtS(mid(withSel.rt60))} with it, ≈ ${fmtS(mid(withoutSel.rt60))} without it. α at 125 Hz ${treatmentAlpha(sel, 0).toFixed(2)}, at 500 Hz ${treatmentAlpha(sel, 2).toFixed(2)}, at 2 kHz ${treatmentAlpha(sel, 4).toFixed(2)}${sel.kind === 'rug' ? '. A rug is modeled at one thickness (pile with underlay), so it has SIZE but no THICK' : ` · works fully down to ≈ ${fmtHz(depthLimitHz(sel.thickness, analysis.c))} and still helps below that`}.`}
              </Text>
            ) : null}
            <Text style={styles.safety}>{`Safety: ${TREATMENT_INFO[sel.kind].safety}`}</Text>
          </View>
        ) : (
          <Text style={styles.line}>No treatment yet. ADD an item first — THICK and SIZE shape the selected item, and ITEM ON/OFF compares with and without it.</Text>
        )
      }
    >
      <Body>
        What counts is how many square meters of treatment absorb sound at the frequencies that need it. A thin panel absorbs the highs anywhere; only thickness reaches the bass, and the best place for a thick absorber is a corner, where every mode has its pressure maximum. The first-reflection points, including the ceiling over the desk, are where the mids and highs need help; the corners are where the bass does.
      </Body>
      {/* RO-03 (owner 2026-11-15, "build waves 1 thru 3", D62): RT60 said once, in
          the ONE shared sentence (plainTerms.ts); the paragraph is shorter to make room. */}
      <Body>
        {PLAIN_TERMS.rt60.sentence} Do not cover everything: a room with absorbers on every wall sounds dead and tiring. Switch each item off and on, read the RT60 estimate and the treated-path count, and keep the items that make a difference. On the rear wall, a diffuser that scatters the sound often works better than an absorber.
      </Body>
      <Caption>Mount heavy items (bass traps, clouds, wood diffusers) into the building structure (studs, joists or masonry) with rated hardware, and add a safety cable to anything that hangs overhead; use fire-rated materials; never block an exit, a heater or a ventilation grille; keep panels clear of outlets and lights, and never hang a cloud under or over a smoke detector, sprinkler head or light fixture. If in doubt about a mounting, ask someone qualified.</Caption>
      <Caption>{`ESTIMATED throughout: typical textbook absorption values (broadband), and a Sabine/Eyring decay time. Both formulas assume a diffuse field (sound arriving evenly from all directions), which a small room does not have below its Schroeder frequency (≈ ${Number.isFinite(analysis.schroeder) ? Math.round(analysis.schroeder) : '—'} Hz here), so treat the 125 Hz figure as a rough guide only. Sabine also ignores air absorption, which matters above a few kHz in a large room. Measure the real room before and after.`}</Caption>
    </RoomRackLayout>
  );
}

/** Two items in the same place (same kind, same wall spot or same floor /
 *  ceiling point) — the duplicate a double tap on ABSORB NEXT made. */
export function sameSpot(a: Treatment, b: Treatment): boolean {
  if (a.kind !== b.kind) return false;
  if (a.wall != null || b.wall != null) return a.wall === b.wall && Math.abs((a.pos ?? 0) - (b.pos ?? 0)) < 0.02;
  return Math.abs((a.x ?? 0) - (b.x ?? 0)) < 0.05 && Math.abs((a.y ?? 0) - (b.y ?? 0)) < 0.05;
}

export function treatmentSummary(d: RoomDesign): string {
  const live = d.treatment.filter((t) => t.enabled);
  if (live.length === 0) return 'no treatment';
  const counts = new Map<string, number>();
  for (const t of live) counts.set(TREATMENT_INFO[t.kind].label, (counts.get(TREATMENT_INFO[t.kind].label) ?? 0) + 1);
  return [...counts.entries()].map(([k, n]) => `${n} × ${k.toLowerCase()}`).join(', ');
}

const styles = StyleSheet.create({
  line: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  safety: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17, color: '#ff8a5c' },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  itemRow: { gap: 6, borderTopWidth: 1, borderTopColor: '#1f1f24', paddingTop: 6 },
  itemRowOn: { borderLeftWidth: 2, borderLeftColor: colors.amber, paddingLeft: 8 },
  itemRowNew: { backgroundColor: '#1d1709', borderRadius: 6 },
  itemText: { fontFamily: fonts.barlowRegular, fontSize: 12.5, color: colors.textSecondary },
  itemOff: { color: colors.textSub },
});
