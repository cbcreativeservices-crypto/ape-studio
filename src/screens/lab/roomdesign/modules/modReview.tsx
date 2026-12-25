/**
 * Module 6 — REVIEW THE ROOM. Three sections, each tagged with its tier:
 * ROOM AND LAYOUT (calculated), LIKELY ACOUSTIC BEHAVIOR (estimated),
 * SUGGESTED NEXT STEPS. A measured-value entry compares a real RT60 or a
 * found resonance with the model (MEASURED). The saved-design library lives
 * here too: save, load, and compare a saved "before" with the current setup.
 * No single room score — observations and practical next steps.
 */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { confirmDialog } from '../../../../lib/confirm';
import { MAX_SAVED_DESIGNS } from '../../../../features/roomdesign/roomDesignStore';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { LabNextButton } from '../../kit/LabNavBar';
import { Body, Caption, Card, KV, NumField, SectionTitle, SuggestionRow, TierTag, TrayButton } from '../bits';
import { accountDesignsLine, BADGE, DELETE_FAILED, SAVE_FAILED, SAVE_NOT_YET, saveLine, STORE_UNREADABLE, type RoomLabCtx } from '../labCtx';
import { RoomPlanView } from '../RoomPlanView';
import { GoDeeper } from '../../foundations/GoDeeper';
import {
  analyze,
  bounds,
  compareMeasured,
  diffLayouts,
  earlyUntreatedWallReflections,
  firstModeName,
  fmtDelta,
  fmtHz,
  fmtLen,
  MEASURED_RANGE,
  placementConflicts,
  planIsRectangular,
  reflectionSurfaceName,
  rtImbalance,
  SBIR_MAX_HZ,
  SURFACES,
  SYM_TOL,
  type RoomDesign,
} from '../roomModel';
import { treatmentSummary } from './modTreatment';

/** The read-only picture over the behaviour card: reflections and treatment,
 *  no handles (cognitive review 16). Drawn through the shared ExpandableFigure
 *  (house rule: FULL SCREEN on every display, inline figures included) at the
 *  plan's own shape — the plan lays out in glass units, so every line and
 *  label zooms with the step and the explore badge rides along. */
export function ReviewModule({ ctx }: { ctx: RoomLabCtx }) {
  const { design, update, analysis: a, units, guest, preview, account, resolved, saved, evicts, saveCurrent, loadSaved, deleteSaved: removeFromStore, unreadable } = ctx;
  const room = design.room;
  const lay = design.layouts[design.active] ?? design.layouts[0];
  const b = a.bounds;
  const st = a.stereo;
  const conflicts = placementConflicts(design, a);
  const measured = compareMeasured(design, a);
  const [savedMsg, setSavedMsg] = useState<{ text: string; ok: boolean; at: RoomDesign } | null>(null);
  // …and ends when that save is DELETED (toddler pass 3: SAVE, then DELETE on
  // the "(this one)" row, still read "Saved … on this device.").
  const savedLine = saveLine(savedMsg, design, saved.some((d) => d.id === design.id));
  const [compareId, setCompareId] = useState<string | null>(null);
  // A DELETE the device refused puts the row back; say so, never silence.
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);
  const deleteSaved = (id: string) => {
    setDeleteMsg(null);
    void removeFromStore(id).then((ok) => setDeleteMsg(ok ? null : DELETE_FAILED));
  };
  const planRect = planIsRectangular(room);
  // The mini plan's shape: the room's bounding box plus the plan's margin,
  // capped so a long narrow room still gets a usable height inline.
  const miniAspect = Math.max(1.4, Math.min(2.6, (b.width + 0.7) / (b.length + 0.7)));
  const firstCheck = a.suggestions.findIndex((s) => s.level === 'check');
  const before = saved.find((d) => d.id === compareId) ?? null;
  const beforeAfter = before ? compareDesigns(before, design) : null;
  const fmtU = (m: number) => fmtLen(m, units);
  const rt = (hz: number) => a.rt60.find((r) => r.hz === hz);
  const rtText = (hz: number) => {
    const r = rt(hz);
    return r && Number.isFinite(r.sabine) ? `${r.sabine.toFixed(2)} s (Eyring ${Number.isFinite(r.eyring) ? r.eyring.toFixed(2) : '—'} s)` : '—';
  };

  return (
    <View style={styles.doc}>
      {/* BEGINNER CORE FIRST (owner's decision 5, 2026-11-14; G1 Room 6:
          "the Review page buries its advice under tables"): SUGGESTED NEXT
          STEPS opens the page; the two tables fold under GO DEEPER ▾. */}
      <Card>
        <SectionTitle title="SUGGESTED NEXT STEPS" />
        <Caption>! look at this first · ▸ worth testing · ✓ as it should be · ⓘ normal, not a reason to move anything.</Caption>
        {a.suggestions.map((s, i) => (
          <SuggestionRow key={i} s={s} tag={i === firstCheck ? 'TRY FIRST' : undefined} />
        ))}
      </Card>

      <GoDeeper hint="The room and layout table, the modes, the reflections and the decay times.">
      <Card>
        <SectionTitle title="ROOM AND LAYOUT" tier="CALCULATED" />
        <KV k="Plan" v={`${room.shape === 'rect' ? 'rectangle' : room.shape} · ${fmtU(b.width)} × ${fmtU(b.length)}`} />
        <KV k="Ceiling" v={`${room.ceiling} · ${fmtU(room.height)}${room.ceiling === 'flat' ? '' : ` → ${fmtU(room.heightLow)}`}`} />
        <KV k="Area · volume" v={units === 'metric' ? `${a.area.toFixed(1)} m² · ${a.volume.toFixed(1)} m³` : `${(a.area / 0.09290304).toFixed(0)} ft² · ${(a.volume / 0.028316846592).toFixed(0)} ft³`} />
        <KV k="Surfaces" v={`${SURFACES[room.floor].label} / ${SURFACES[room.walls].label} / ${SURFACES[room.ceilingMat].label}`} />
        <KV k="Openings · objects" v={`${room.openings.length} · ${room.features.length}`} />
        <KV k="Monitoring" v={`${design.monitoring.config.replace('_', ' + ')} · ${design.monitoring.field}${design.monitoring.model ? ` · ${design.monitoring.model}` : ''}`} />
        <KV k="Layout" v={lay.name} />
        {lay.speakers.map((s) => (
          <KV key={s.role} k={`${s.role} speaker (x, y, h)`} v={`${fmtU(s.x - b.minX)}, ${fmtU(s.y - b.minY)}, ${fmtU(s.z)}`} />
        ))}
        <KV k="Listener (x, y, ears)" v={`${fmtU(lay.listener.x - b.minX)}, ${fmtU(lay.listener.y - b.minY)}, ${fmtU(lay.listener.earZ)}`} />
        {st ? (
          <>
            <KV k="Distances L / R" v={`${fmtU(st.distL)} / ${fmtU(st.distR)}`} />
            <KV k="L − R difference" v={fmtDelta(st.distL - st.distR, units)} tint={st.pathDiff > SYM_TOL ? '#ff5a48' : colors.green} />
            <KV k="Listening angle" v={`${st.angleDeg.toFixed(0)}°`} />
            <KV k="Off the center line" v={fmtLen(Math.abs(st.axisOffset), units, { small: true })} tint={Math.abs(st.axisOffset) > 0.1 ? colors.amber : colors.green} />
            <KV k="Side walls L / R" v={`${fmtU(st.wallL.side)} / ${fmtU(st.wallR.side)}`} />
            <KV k="Front wall L / R" v={`${fmtU(st.wallL.front)} / ${fmtU(st.wallR.front)}`} />
            <KV k="Tweeters vs ears" v={fmtDelta(st.heightDiff, units)} />
            <KV k="Listener to rear wall" v={fmtU(st.listenerRear)} />
          </>
        ) : null}
        {conflicts.length > 0 ? (
          <View style={{ gap: 4, marginTop: 4 }}>
            <Text style={styles.sub}>PLACEMENT OBSERVATIONS</Text>
            {conflicts.map((c, i) => (
              <Caption key={i}>{`! ${c.text}`}</Caption>
            ))}
          </View>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title="LIKELY ACOUSTIC BEHAVIOR" tier="ESTIMATED" />
        <ExpandableFigure
          aspect={miniAspect}
          title="THE PLAN AS REVIEWED"
          badge={a.rectangular ? BADGE.exploreRect : BADGE.exploreApprox}
          render={(w, h) => (
            <View style={[styles.miniPlan, { width: w, height: h }]}>
              <RoomPlanView w={w} h={h} design={design} analysis={a} layers={{ reflections: true, treatment: true, triangle: true, dims: false }} edit="none" />
            </View>
          )}
        />
        <Caption>The plan behind the results below: reflection paths colored by level, your treatment and the triangle. Edit it in the earlier modules.</Caption>
        <Caption>{a.rectangular ? 'The mode frequencies are CALCULATED (idealized, for this rectangular box); everything else on this card is ESTIMATED.' : 'Everything on this card is ESTIMATED — the mode frequencies included, because the room is not a rectangular box.'}</Caption>
        <Text style={styles.sub}>{a.rectangular ? 'ROOM MODES — IDEALIZED, CALCULATED FOR THIS RECTANGLE' : planRect ? `ROOM MODES — MEAN-HEIGHT ESTIMATE (${room.ceiling.toUpperCase()} CEILING: LESS RELIABLE)` : 'ROOM MODES — BOUNDING BOX ESTIMATE (NOT A RECTANGLE: LESS RELIABLE)'}</Text>
        <Caption>{`c = ${a.c.toFixed(1)} m/s at ${room.tempC} °C · dimensions used ${fmtU(a.modalDims.L)} × ${fmtU(a.modalDims.W)} × ${fmtU(a.modalDims.H)}${a.rectangular ? '' : planRect ? ' (mean ceiling height)' : ' (bounding box, mean ceiling height)'}.`}</Caption>
        {a.modes.slice(0, 12).map((m, i) => (
          <KV key={i} k={`${m.kind} (${m.nx},${m.ny},${m.nz})`} v={fmtHz(m.f)} tint={a.rectangular ? colors.cyanBright : colors.amber} />
        ))}
        {a.coincident.length > 0 ? <Caption>{`Near-coincident modes (at least one axial, both ≤ 150 Hz, within 5% of each other): ${a.coincident.slice(0, 3).map(([x, y]) => `${fmtHz(x.f)} & ${fmtHz(y.f)}`).join(' · ')} — expect a stronger buildup there.`}</Caption> : null}
        <Text style={styles.sub}>WHERE THE MODEL PREDICTS STRONGER OR WEAKER PRESSURE AT THE SEAT</Text>
        {a.listenerZones.map((z, i) => {
          const centred = !st || Math.abs(st.axisOffset) < 0.1;
          const note = z.mode.axis === 'W' && z.zone === 'null' && centred ? ' · center line: expected, keep it' : z.mode.axis === 'H' && z.zone === 'null' ? ' · ⓘ normal at seated ear height' : z.mode.axis === 'L' && z.zone !== 'between' ? ' · move forward or back to test' : '';
          const tint = z.mode.axis !== 'L' && z.zone === 'null' ? colors.textSub : z.zone === 'peak' ? '#ff5a48' : z.zone === 'null' ? '#2f74ff' : colors.green;
          return <KV key={i} k={firstModeName(z.mode)} v={`${Math.round(z.pressure * 100)}% — ${z.zone === 'peak' ? 'pressure peak' : z.zone === 'null' ? 'null' : 'between'}${note}`} tint={tint} />;
        })}
        <Caption>Mode shape only — not how strongly the speakers excite each mode. A centered pair barely drives the odd-numbered width modes; the length axis is the one worth moving along.</Caption>
        <Text style={styles.sub}>LIKELY EARLY REFLECTIONS (FIRST ORDER, IMAGE-SOURCE)</Text>
        {a.reflections.slice(0, 8).map((r, i) => (
          <KV key={i} k={`${r.speaker} → ${reflectionSurfaceName(r)}${r.treatedBy ? ' ✓ treated' : ''}`} v={`+${r.delayMs.toFixed(1)} ms · ${r.levelDb.toFixed(0)} dB`} tint={r.treatedBy ? colors.green : undefined} />
        ))}
        <Caption>Levels come from distance, surface absorption and a simple curve for how much sound the speaker sends in each direction, so toe-in changes them.</Caption>
        <Text style={styles.sub}>SURFACE AND TREATMENT ASSUMPTIONS</Text>
        <KV k="Treatment" v={treatmentSummary(design)} />
        <KV k="RT60 125 Hz · Sabine (indicative)" v={rtText(125)} />
        <KV k="RT60 500 Hz · Sabine" v={rtText(500)} />
        <KV k="RT60 2 kHz · Sabine" v={rtText(2000)} />
        <KV k="Schroeder frequency" v={Number.isFinite(a.schroeder) ? `≈ ${Math.round(a.schroeder)} Hz` : '—'} />
        <Caption>{`Absorption uses typical textbook values, not product data; Sabine and Eyring are two decay-time formulas. Both assume sound that arrives evenly from every direction (a diffuse field), and this room does not have that below its Schroeder frequency. Sabine also ignores air absorption. First cancellations at the seat (ESTIMATED, woofer band, below ~${SBIR_MAX_HZ} Hz, worked out from the woofer position): ${a.sbir.length ? a.sbir.slice(0, 4).map((s) => `${s.speaker}/${s.surface} ~${fmtHz(s.notchHz)}`).join(' · ') : 'none in that band'}.`}</Caption>
        <Text style={styles.sub}>WHAT THIS MAY MEAN FOR YOUR MIXES</Text>
        <Caption>
          {bassJudgement(a)} {imagingJudgement(a)} {translationJudgement(a)}
        </Caption>
      </Card>
      </GoDeeper>


      <Card>
        <SectionTitle title="MEASURE VERSUS ESTIMATE" tier="MEASURED" />
        <Caption>{`If you have measured the room — a decay time from a clap or sweep, or a resonance you found with a tone — enter it here and the lab compares it with the model. Leave blank if you have not. The model covers RT60 ${MEASURED_RANGE.rt60Mid.min}–${MEASURED_RANGE.rt60Mid.max} s and resonances ${MEASURED_RANGE.modeHz.min}–${MEASURED_RANGE.modeHz.max} Hz.`}</Caption>
        <View style={styles.numRow}>
          <NumField label="MEASURED RT60 (MID)" value={design.measured.rt60Mid ?? null} unit="s" placeholder="0.45" onCommit={(v) => update((d) => ({ ...d, measured: { ...d.measured, rt60Mid: v } }))} />
          <NumField label="RESONANCE FOUND" value={design.measured.modeHz ?? null} unit="Hz" placeholder="48" onCommit={(v) => update((d) => ({ ...d, measured: { ...d.measured, modeHz: v } }))} />
        </View>
        {design.measured.rt60Mid != null || design.measured.modeHz != null ? (
          <TrayButton label="CLEAR MEASURED VALUES" tint="dim" onPress={() => update((d) => ({ ...d, measured: {} }))} />
        ) : null}
        {measured.map((m, i) => (
          <View key={i} style={{ gap: 3 }}>
            <Caption>{m.text}</Caption>
            <TierTag tier="MEASURED" compact />
          </View>
        ))}
      </Card>

      <Card>
        <SectionTitle title="SAVED DESIGNS — BEFORE AND AFTER" />
        {guest ? (
          <Caption>
            {preview
              ? 'This lab is part of membership — designs made in a preview are not saved. You can keep working on this one.'
              : account
              ? accountDesignsLine(account)
              : 'You are not signed in, so designs are not saved yet. Keep working on this one — a design you SAVE in EXPLORE is kept for this session, and signing in before you close the app saves it on this device.'}
          </Caption>
        ) : (
          <>
            <TrayButton
              label="SAVE THIS DESIGN"
              tint="green"
              onPress={() => {
                // A failed device write was a bare "Not saved." (toddler
                // pass 2). Guests never see this button.
                const known = resolved;
                const gone = evicts?.name ?? null;
                // `at` is the design as filed: a clashing name comes back
                // numbered ("My room 2", toddler pass 3).
                void saveCurrent().then(({ ok, at }) =>
                  setSavedMsg({
                    ok,
                    at,
                    text: ok ? `Saved "${at.name}" on this device.${gone ? ` The library keeps ${MAX_SAVED_DESIGNS}: the oldest, "${gone}", was removed to make room.` : ''}` : !known ? SAVE_NOT_YET : SAVE_FAILED,
                  }),
                );
              }}
            />
            {savedLine ? <Caption>{savedLine}</Caption> : null}
            {deleteMsg ? <Caption>{deleteMsg}</Caption> : null}
            {saved.length === 0 ? <Caption>{unreadable ? STORE_UNREADABLE : 'No saved designs on this device yet.'}</Caption> : null}
            {saved.map((d) => {
              // The plan's width × length (toddler pass 2026-10-01): the far
              // corner's x / y read a room whose left or front wall had been
              // dragged in at its old size.
              const bb = bounds(d.room);
              return (
                <View key={d.id} style={styles.savedRow}>
                  <Text style={styles.savedName}>{`${d.name}${d.id === design.id ? ' (this one)' : ''} · ${fmtLen(bb.width, d.room.units)} × ${fmtLen(bb.length, d.room.units)} · ${new Date(d.updatedAt).toLocaleDateString()}`}</Text>
                  <View style={styles.btnRow}>
                    <TrayButton label={compareId === d.id ? 'COMPARING' : 'COMPARE AS "BEFORE"'} tint={compareId === d.id ? 'amber' : 'dim'} onPress={() => setCompareId(compareId === d.id ? null : d.id)} disabled={d.id === design.id} />
                    {/* LOAD replaces the design on screen, so it asks first like NEW ROOM
                        and DELETE (owner ruling 2026-12-02). */}
                    <TrayButton label="LOAD" tint="dim" onPress={() => confirmDialog('Load saved design?', `Replace the design on screen with "${d.name}". Save your current design first if you want to keep it.`, 'LOAD', () => loadSaved(d.id))} />
                    {/* One stray tap used to erase a saved design for good (bug pass
                        2026-10-01) — the delete asks first, like NEW ROOM. */}
                    <TrayButton label="DELETE" tint="dim" onPress={() => confirmDialog('Delete saved design?', `"${d.name}" is removed from this device. The design on screen is not touched.`, 'DELETE', () => deleteSaved(d.id), { destructive: true })} />
                  </View>
                </View>
              );
            })}
          </>
        )}
        {beforeAfter ? (
          <View style={{ gap: 4 }}>
            <Text style={styles.sub}>{`"${before?.name}" (BEFORE) → THIS DESIGN (AFTER)`}</Text>
            {beforeAfter.map((l, i) => (
              <Caption key={i}>{`• ${l}`}</Caption>
            ))}
          </View>
        ) : null}
        {design.layouts.length > 1 ? (
          <View style={{ gap: 4 }}>
            <Text style={styles.sub}>POSITIONS KEPT IN THIS DESIGN</Text>
            {design.layouts.slice(1).map((l, i) => (
              <View key={l.name} style={{ gap: 2 }}>
                <Caption>{`${design.layouts[0].name.toUpperCase()} → ${l.name.toUpperCase()}:`}</Caption>
                {diffLayouts(design, 0, i + 1).map((d, j) => (
                  <Caption key={j}>{`   • ${d.text}`}</Caption>
                ))}
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      <Body>
        There is no score here, on purpose: the goal is to understand your room, not to pass or fail it. Take the specific observations above into the real room — move the chair, test a panel at the marked point, measure — and let the measurement, not the model, have the last word.
      </Body>
      <LabNextButton />
    </View>
  );
}

/** What changed between a saved design and the current one, in plain words. */
export function compareDesigns(before: RoomDesign, after: RoomDesign): string[] {
  const out: string[] = [];
  const u = after.room.units;
  const ab = analyze(before);
  const aa = analyze(after);
  if (Math.abs(ab.bounds.width - aa.bounds.width) > 0.01 || Math.abs(ab.bounds.length - aa.bounds.length) > 0.01 || Math.abs(before.room.height - after.room.height) > 0.01) {
    out.push(`Room ${fmtLen(ab.bounds.width, u)} × ${fmtLen(ab.bounds.length, u)} × ${fmtLen(before.room.height, u)} → ${fmtLen(aa.bounds.width, u)} × ${fmtLen(aa.bounds.length, u)} × ${fmtLen(after.room.height, u)}.`);
  }
  if (before.room.floor !== after.room.floor || before.room.walls !== after.room.walls || before.room.ceilingMat !== after.room.ceilingMat) {
    out.push(`Surfaces ${SURFACES[before.room.floor].label}/${SURFACES[before.room.walls].label}/${SURFACES[before.room.ceilingMat].label} → ${SURFACES[after.room.floor].label}/${SURFACES[after.room.walls].label}/${SURFACES[after.room.ceilingMat].label}.`);
  }
  // Positions: run the layout diff over a merged design so the words match.
  const merged: RoomDesign = { ...after, layouts: [before.layouts[before.active] ?? before.layouts[0], after.layouts[after.active] ?? after.layouts[0]], active: 1 };
  for (const l of diffLayouts(merged, 0, 1)) if (!/are the same layout/.test(l.text)) out.push(l.text);
  const tb = treatmentSummary(before);
  const ta = treatmentSummary(after);
  if (tb !== ta) out.push(`Treatment: ${tb} → ${ta}.`);
  const mid = (x: ReturnType<typeof analyze>) => x.rt60.find((r) => r.hz === 500)?.sabine ?? NaN;
  if (Number.isFinite(mid(ab)) && Number.isFinite(mid(aa)) && Math.abs(mid(ab) - mid(aa)) > 0.005) out.push(`Mid-band RT60 estimate ${mid(ab).toFixed(2)} s → ${mid(aa).toFixed(2)} s (ESTIMATED).`);
  const tr = (x: ReturnType<typeof analyze>) => x.reflections.filter((r) => r.treatedBy).length;
  if (tr(ab) !== tr(aa)) out.push(`Reflection paths meeting treatment: ${tr(ab)} → ${tr(aa)} (ESTIMATED).`);
  if (out.length === 0) out.push('Nothing has changed between the two.');
  return out;
}

/** Only the LENGTH axis judges the bass (audio review 7, safety review 1):
 *  the centre-line width null and the seated-height null are inherent. */
function bassJudgement(a: ReturnType<typeof analyze>): string {
  const L = a.listenerZones.find((z) => z.mode.axis === 'L');
  if (L?.zone === 'peak') return `Bass judgment: the seat sits on the pressure peak of the first length mode (${fmtHz(L.mode.f)}) — bass there is likely to sound heavier than the mix really is, so your mix may sound thin in the bass elsewhere. Moving the seat forward or back changes it.`;
  if (L?.zone === 'null') return `Bass judgment: the seat sits in the null of the first length mode (${fmtHz(L.mode.f)}) — that frequency nearly vanishes there, and the temptation is to boost what the room is hiding. Moving the seat forward or back changes it; the width and height nulls at a centered, seated position are normal.`;
  return 'Bass judgment: the seat avoids the peak and null of the first length mode; the remaining unevenness comes from the higher modes and the speakers’ boundary cancellations. The width and height nulls at a centered, seated position are normal.';
}

function imagingJudgement(a: ReturnType<typeof analyze>): string {
  const s = a.stereo;
  if (!s) return '';
  // The same rule as SUGGESTED NEXT STEPS (earlyUntreatedWallReflections).
  const early = earlyUntreatedWallReflections(a.reflections).length;
  const sym = s.pathDiff <= SYM_TOL && Math.abs(s.wallL.side - s.wallR.side) <= 0.15;
  return `Stereo imaging: ${sym ? 'the geometry is matched left and right' : 'the two sides do not match'}${early > 0 ? `; ${early} untreated wall reflection${early > 1 ? 's' : ''} inside 15 ms will blur the image and widen the center` : '; the early wall reflections are treated, late or weak'}.`;
}

function translationJudgement(a: ReturnType<typeof analyze>): string {
  if (!Number.isFinite(a.rt60Mid)) return '';
  const imb = rtImbalance(a.rt60);
  if (imb && imb.ratio > 1.5 && a.rt60Mid <= 0.4) return `Mix translation: the mids and highs are damped but the bass still rings about ${imb.ratio.toFixed(1)}× longer (125 Hz ${imb.low.toFixed(2)} s vs 2 kHz ${imb.high.toFixed(2)} s) — a room that sounds dead yet boomy, where it is easy to misjudge the low end. Thicker treatment (corner traps, deeper panels) evens this out; more thin panels do not.`;
  if (a.rt60Mid > 0.5) return 'Mix translation: a lively decay like this adds the room to everything you hear, so it is easy to misjudge reverb and balance, and the mix tends to sound too dry elsewhere.';
  if (a.rt60Mid < 0.15) return 'Mix translation: a very dead room makes mixes feel dry here and wet everywhere else; keep some life in the room.';
  return 'Mix translation: the mid-band decay estimate is in or close to the 0.2–0.4 s range that small mix rooms aim for; what is left to work on is the bass and the early reflections above.';
}

const styles = StyleSheet.create({
  doc: { gap: 12 },
  sub: { fontFamily: fonts.oswaldSemiBold, fontSize: 10.5, letterSpacing: 1.3, color: colors.textSub, marginTop: 6 },
  miniPlan: { borderRadius: 8, overflow: 'hidden', backgroundColor: '#0b0c0f', borderWidth: 1, borderColor: '#1f1f24' },
  numRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  savedRow: { gap: 6, borderTopWidth: 1, borderTopColor: '#1f1f24', paddingTop: 6 },
  savedName: { fontFamily: fonts.barlowMedium, fontSize: 13, color: colors.textSecondary },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
