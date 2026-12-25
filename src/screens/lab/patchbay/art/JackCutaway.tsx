import { useEffect, type ReactNode } from 'react';
/**
 * JackCutaway — the inside of one normalled patch point, side cutaway
 * (spec §6 + the §21 X-ray insertion model). The single most important
 * animation of the lab: the learner drives the plug in with a slider and
 * WATCHES the tip spring leave the normal contact — the normal isn't
 * software, it's a metal switch being held open.
 *
 * Mechanism drawn truthfully: the source feeds the TIP SPRING (a steel leaf —
 * the metal IS the conductor, so the signal rides it as a thin marching
 * overlay). At rest the spring presses on the NORMAL CONTACT, which wires to
 * the destination. The leaf is FORMED with a contact finger that hangs into
 * the plug's path (clash sweep 2026-10-10: the plug used to stop 23 units
 * short of the leaf, which then rose with nothing touching it). The entering
 * plug's round nose ramps the finger up and the whole leaf pivots about its
 * anchor, lifting it off the normal contact (the normal BREAKS — descriptive
 * orange, per the lab's color doctrine); the finger now rides the plug and
 * the source rides the cord instead. Drawn lift is DERIVED from the plug's
 * surface under the finger, so the metal always touches what moves it.
 *
 * The exact insertion fraction where a real jack opens varies by design, so
 * the electrical threshold is the engine's CONTACT_OPEN_AT teaching constant,
 * the visible lift begins exactly THERE (never before — the picture must not
 * contradict the readout), and the panel carries a CONCEPTUAL MODEL badge.
 *
 * Two honesty notes under the body (wiring grade R3-PB-02, 2026-10-21):
 * ENLARGED — the body is drawn ≈ 76 × 39 mm at the plug's 3.46 units/mm,
 * larger than a real jack, so the parts are readable; and RING SPRING NOT
 * SHOWN — a TRS jack also switches the ring, but a ring leaf drawn honestly
 * would meet the passing tip first and open at a different depth than the
 * single CONTACT_OPEN_AT readout, so it is named and left out instead.
 */
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../../theme/tokens';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { CONTACT_OPEN_AT, contactsOpen } from '../engine/patchbay';
import { FlowPath, PB, useFlowPhase } from './PatchPairView';

const W = 340;
const H = 200;
const STEEL = '#8a8b93';
const STEEL_EDGE = '#b0b1ba';
const CONTACT_X = 172; // the spring's free end + anvil — right of the plug's reach

/** The plug's tip travel (viewBox x of the nose front − 1). */
const tipXAt = (insertion: number) => 26 + insertion * 122;
/** Where the leaf's contact finger meets the plug path, and its resting
 *  height (the dimple's underside). FINGER_X is placed so the nose first
 *  touches the dimple exactly at CONTACT_OPEN_AT (cognition pass 2026-09-10:
 *  the first visible separation must coincide with the declared break), and
 *  CONTACT_OPEN_AT is chosen so that at FULL insertion the dimple rests in
 *  the tip's neck groove (tipXAt(1) − 23 … − 15; wiring grade PB-R2-01,
 *  2026-10-20 — it used to end on the sleeve; re-derived for the ¼-inch plug,
 *  B-PB-01 2026-10-21: the dimple, ±2.4 wide, sits mid-groove at 0.85). */
const FINGER_REST_Y = 99;
const FINGER_X = tipXAt(CONTACT_OPEN_AT) + 1 - 9 * ((103 - FINGER_REST_Y) / 11) ** 2;
/** The plug's TOP surface at FINGER_X (or null when the plug is not under
 *  it): the round nose (y 92–103 over its last 9 units), the neck groove the
 *  spring rides at full insertion (y 96), the tip ball / ring / sleeve barrel
 *  (y 92). */
function plugTopAt(insertion: number): number | null {
  if (insertion <= 0.02) return null;
  const tipX = tipXAt(insertion);
  const rel = FINGER_X - tipX;
  if (rel > 1) return null;
  if (rel >= -8) return 103 - 11 * Math.sqrt(Math.max(0, Math.min(1, (1 - rel) / 9)));
  if (rel >= -23 && rel <= -15) return 96;
  return 92;
}
/** The dimple's underside: resting, or riding the plug. */
function fingerY(insertion: number): number {
  const top = plugTopAt(insertion);
  return top == null ? FINGER_REST_Y : Math.min(FINGER_REST_Y, top);
}
/** Leaf free-end height over the normal contact: the leaf is rigid about its
 *  anchor (x 292), so the contact end rises by the finger's lift scaled by
 *  their distances from the anchor. */
function leafTipY(insertion: number): number {
  const lift = FINGER_REST_Y - fingerY(insertion);
  return 104 - (lift * (292 - CONTACT_X)) / (292 - FINGER_X);
}

/** The front panel in section (x 38–44, cut above y 80 and below y 124) and
 *  the jack's bushing through it (x 42–62, y 80–124); the jack body starts
 *  at x 62. */
export const PANEL_X0 = 38;
export const BUSHING = { x0: 42, x1: 62, y0: 80, y1: 124 } as const;
/** Where the "S" (sleeve) label sits at an insertion (R5-PB-03): under the
 *  sleeve, left of the panel, while it clears it; past that (≈ 76 % in) in
 *  the pocket below the bushing — x 53, between the panel (44) and the jack
 *  body (62) — with its leader rising to the sleeve (x 53 is on the sleeve
 *  from ≈ 71 % to 100 %). `leaderTo` is the leader's lower end. */
export function sLabelAt(insertion: number): { x: number; y: number; leaderTo: number; pocket: boolean } {
  const out = Math.max(24, tipXAt(insertion) - 85);
  if (out + 3.5 < PANEL_X0 - 0.5) return { x: out, y: 128, leaderTo: 120, pocket: false };
  return { x: 53, y: 142, leaderTo: 133, pocket: true };
}

/** The cutaway's aspect (viewBox W ÷ H) — the rack glass fits it with StageFit. */
export const JACK_ASPECT = W / H;

/** The honesty badge (a CONCEPTUAL MODEL) — on the page card and, for a rack
 *  page, silk-screened under the glass. */
/** The two notes printed under the jack body (R3-PB-02). */
export const JACK_NOTES = ['ENLARGED — DRAWN LARGER THAN A REAL JACK', 'RING SPRING NOT SHOWN — IT SWITCHES THE SAME WAY'] as const;

export const JACK_BADGE = `CONCEPTUAL MODEL — in this drawing the contacts open when the plug is ${Math.round(CONTACT_OPEN_AT * 100)}% in. Real jacks also open before the plug is all the way in, but the exact point depends on the jack.`;

/** W16 (2026-09-18): Android-only live region; silent on iOS. `insertion` is a DRAG,
 *  so this keys on the derived boolean: the contacts opening is the event,
 *  not the millimetre. Nothing is said while sliding between states. */
export function useContactAnnounce(open: boolean) {
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(
      open ? 'Contacts open, normal broken' : 'Contacts touching, normal intact',
    );
  }, [open]);
}

/** The cutaway drawing alone at (w, h) — the Rack Unit's glass and the page
 *  figure both draw this. */
export function JackCutawayDrawing({ insertion, reduceMotion, showConductors, w, h }: {
  insertion: number;
  reduceMotion: boolean;
  showConductors?: boolean;
  w: number;
  h: number;
}) {
  const open = contactsOpen(insertion);
  const tipX = tipXAt(insertion); // plug tip travel; max 148 — under the contact finger
  const leafY = leafTipY(insertion);
  const fy = fingerY(insertion);
  // The formed finger: from the leaf's free end, cranked up and back over the
  // plug path, then a rounded dimple whose underside sits at `fy`.
  const fingerShape =
    `M ${CONTACT_X + 1} ${leafY - 2.4} L ${FINGER_X + 6} ${fy - 6.2} Q ${FINGER_X + 3.5} ${fy - 7.4} ${FINGER_X + 2.4} ${fy - 4}` +
    ` Q ${FINGER_X} ${fy + 0.6} ${FINGER_X - 2.4} ${fy - 4} Q ${FINGER_X - 3.4} ${fy - 6.6} ${FINGER_X - 1.4} ${fy - 8.4}` +
    ` L ${FINGER_X + 1.2} ${fy - 9.6} L ${CONTACT_X + 1} ${leafY + 1.6} Z`;
  const phase = useFlowPhase(true, reduceMotion);

  const a11y = `Jack cutaway, enlarged; the ring spring is not shown. The plug is ${Math.round(insertion * 100)} percent of the way in. ` +
    (open
      ? 'The plug has lifted the tip spring off the normal contact: the normal is broken, and the signal now goes out through the patch cord.'
      : 'The tip spring is resting on the normal contact: the normal path to the destination is intact.');

  // Steel leaf spring: a closed tapered shape from the anchor block to the
  // free end above the anvil, plus a thin signal overlay along its centerline.
  const leafShape = `M 292 57 Q 226 ${leafY - 15} ${CONTACT_X} ${leafY - 2.6} L ${CONTACT_X} ${leafY + 2.6} Q 228 ${leafY - 7} 292 66 Z`;
  const leafCenter = `M 292 61 Q 227 ${leafY - 11} ${CONTACT_X} ${leafY}`;

  return (
      <View style={{ width: w, height: h }} accessible accessibilityRole="image" accessibilityLabel={a11y}>
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={w} height={h} viewBox={`0 0 ${W} ${H}`}>
        {/* jack body + front bushing */}
        <Rect x={62} y={30} width={262} height={134} rx={8} fill="#101013" stroke="#34353b" strokeWidth={1.4} />
        <Rect x={42} y={80} width={20} height={44} rx={3} fill="#1a1b1f" stroke="#3d3e44" strokeWidth={1.4} />
        {/* the bay's FRONT PANEL in section (art grading 2026-10-16: the
            bushing used to float in space): a cut steel plate with the jack's
            bushing through its hole — the jack hangs from the panel, the
            plug enters from the front */}
        {[[8, 80], [124, 192]].map(([y0, y1]) => (
          <G key={y0}>
            <Rect x={38} y={y0} width={6} height={y1 - y0} fill="#3a3b41" stroke="#55565e" strokeWidth={0.8} />
            {Array.from({ length: Math.floor((y1 - y0) / 6) }, (_, k) => (
              <Line key={k} x1={38} y1={y0 + 6 + k * 6} x2={44} y2={y0 + k * 6} stroke="#6a6b73" strokeWidth={0.6} />
            ))}
          </G>
        ))}
        <SvgText x={31} y={22} fontSize={9} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.oswaldMedium} letterSpacing={0.4}>FRONT</SvgText>
        <SvgText x={31} y={33} fontSize={9} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.oswaldMedium} letterSpacing={0.4}>PANEL</SvgText>
        {/* Labels kept OFF the metal they name (clash sweep 2026-10-10): the
            title moved left of the source label, the source label clear of
            the anchor block, TIP SPRING below the leaf (it sat on it), and
            "← PLUG OUT" above the bushing (it ran across it). */}
        <SvgText x={146} y={44} fontSize={9} fill={colors.textMuted} textAnchor="middle" fontFamily={fonts.oswaldMedium} letterSpacing={1.6}>INSIDE THE JACK — CUTAWAY</SvgText>
        {/* the honesty notes, under the body and clear of the panel and the
            plug's cord (R3-PB-02) */}
        {JACK_NOTES.map((t, i) => (
          <SvgText key={t} x={62} y={178 + i * 12} fontSize={9} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} letterSpacing={0.8}>{t}</SvgText>
        ))}

        {/* SOURCE feed from the rear into the spring anchor block */}
        <FlowPath d={`M 326 61 L 298 61`} flowing phase={phase} reduceMotion={reduceMotion} color={PB.source} width={2.4} />
        <SvgText x={320} y={49} fontSize={9} fill={PB.source} textAnchor="end" fontFamily={fonts.oswaldMedium} letterSpacing={1}>FROM SOURCE · REAR</SvgText>
        <Rect x={290} y={54} width={10} height={14} rx={2} fill={STEEL} stroke={STEEL_EDGE} strokeWidth={0.8} />

        {/* TIP SPRING — steel leaf with a leader-line callout (no label overlap) */}
        <Path d={fingerShape} fill={STEEL} stroke={STEEL_EDGE} strokeWidth={0.8} />
        <Path d={leafShape} fill={STEEL} stroke={STEEL_EDGE} strokeWidth={0.8} />
        <Circle cx={CONTACT_X} cy={leafY} r={3.2} fill={STEEL} stroke={STEEL_EDGE} strokeWidth={0.8} />
        {/* the signal rides the metal: thin marching overlay along the leaf */}
        <FlowPath d={leafCenter} flowing phase={phase} reduceMotion={reduceMotion} color={open ? PB.cord : PB.flow} width={1.6} />
        {/* label above the leaf's middle, clear of the source label and of
            NORMAL BROKEN below (leader to the leaf's top edge) */}
        <SvgText x={196} y={68} fontSize={9} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} letterSpacing={1}>TIP SPRING</SvgText>
        <Line x1={244} y1={66} x2={250} y2={74} stroke="#5a5b63" strokeWidth={1} />

        {/* NORMAL CONTACT anvil + wire to the destination */}
        <Rect x={CONTACT_X - 8} y={108} width={16} height={8} rx={2} fill={open ? '#3a3b41' : STEEL} stroke={open ? '#4a4b52' : STEEL_EDGE} strokeWidth={0.8} />
        <Line x1={CONTACT_X - 8} y1={108.6} x2={CONTACT_X + 8} y2={108.6} stroke={open ? '#55565e' : '#d3d4db'} strokeWidth={0.9} />
        {!open ? <FlowPath d={`M ${CONTACT_X} 109 L ${CONTACT_X} 150`} flowing phase={phase} reduceMotion={reduceMotion} width={2.4} /> : <Line x1={CONTACT_X} y1={116} x2={CONTACT_X} y2={150} stroke={PB.idle} strokeWidth={2} strokeDasharray="2 5" />}
        <Path d={`M ${CONTACT_X - 5} 145 L ${CONTACT_X} 155 L ${CONTACT_X + 5} 145`} fill="none" stroke={open ? PB.idle : PB.flow} strokeWidth={2} strokeLinecap="round" />
        <SvgText x={CONTACT_X + 14} y={114} fontSize={9} fill={open ? colors.textMuted : PB.flow} fontFamily={fonts.oswaldMedium} letterSpacing={1}>NORMAL CONTACT</SvgText>
        <SvgText x={CONTACT_X + 14} y={155} fontSize={9} fill={PB.dest} fontFamily={fonts.oswaldMedium} letterSpacing={1}>TO DESTINATION · REAR</SvgText>

        {/* the broken gap ✕ — descriptive orange, confined to the gap zone
            above the anvil, clear of the plug tip (which stops left of it) */}
        {open ? (
          <G>
            {/* the ✕ is a fixed-size mark on the gap (the honest gap is a few
                units — a real normal opens by about a millimetre) */}
            <Line x1={CONTACT_X - 4.5} y1={(leafY + 108) / 2 - 4.5} x2={CONTACT_X + 4.5} y2={(leafY + 108) / 2 + 4.5} stroke={PB.break} strokeWidth={2.2} strokeLinecap="round" />
            <Line x1={CONTACT_X + 4.5} y1={(leafY + 108) / 2 - 4.5} x2={CONTACT_X - 4.5} y2={(leafY + 108) / 2 + 4.5} stroke={PB.break} strokeWidth={2.2} strokeLinecap="round" />
            <SvgText x={CONTACT_X + 14} y={128} fontSize={9} fill={PB.break} fontFamily={fonts.oswaldSemiBold} letterSpacing={1.2}>NORMAL BROKEN</SvgText>
          </G>
        ) : null}

        {/* the plug: a ¼-inch TRS patch plug, matching the bay's ¼-inch jacks
            (B-PB-01, 2026-10-21; it used to be drawn as TT/bantam) — tip,
            insulator, ring, insulator, sleeve — riding the insertion slider.
            True proportions at ≈ 3.46 units per mm: the 6.35 mm shaft is 22
            units across, 32 mm (111 units) from nose to the handle face, tip
            6.9 mm (ball + neck groove), insulators 2.9 mm, ring 4.9 mm, sleeve
            14.4 mm. The plug is ALWAYS a whole patch-cord plug: shaft, then its
            molded handle (≈ 10.7 mm across), the cord running off the frame to
            the left — never a bar in space. The handle face stops on the front
            panel at full insertion. */}
        {insertion > 0.02 ? (
        <G>
            <Rect x={Math.max(-6, tipX - 110)} y={92} width={Math.max(0, tipX - 60 - Math.max(-6, tipX - 110))} height={22} rx={4} fill="#63656d" stroke="#7d7f88" strokeWidth={1} />
            <Rect x={tipX - 60} y={92.4} width={10} height={21.2} fill="#141518" stroke="#3d3e44" strokeWidth={0.8} />
            <Rect x={tipX - 50} y={92} width={17} height={22} fill="#c8a24a" />
            <Rect x={tipX - 33} y={92.4} width={10} height={21.2} fill="#141518" stroke="#3d3e44" strokeWidth={0.8} />
            {/* the tip (art pass 2026-10-10): a ball nose behind which the
                neck groove narrows — the groove the tip spring rides */}
            <Path d={`M ${tipX - 23} 96 L ${tipX - 15} 96 Q ${tipX - 14} 92 ${tipX - 11} 92 L ${tipX - 8} 92 Q ${tipX + 1} 92 ${tipX + 1} 103 Q ${tipX + 1} 114 ${tipX - 8} 114 L ${tipX - 11} 114 Q ${tipX - 14} 114 ${tipX - 15} 110 L ${tipX - 23} 110 Z`} fill={PB.cord} />
            {/* round-bar shading: a lit band along the top, core shadow below
                (sleeve to ring; the groove is never shaded over). The dark
                insulators carry a thin edge so the shaft reads as one piece. */}
            <Rect x={Math.max(-6, tipX - 110)} y={95} width={Math.max(0, tipX - 33 - Math.max(-6, tipX - 110))} height={3} fill="#ffffff" opacity={0.22} />
            <Rect x={Math.max(-6, tipX - 110)} y={107} width={Math.max(0, tipX - 33 - Math.max(-6, tipX - 110))} height={6} fill="#000000" opacity={0.22} />
            {showConductors && insertion > 0.3 ? (
              <G>
                <SvgText x={tipX - 9} y={128} fontSize={9} fill={PB.cord} textAnchor="middle" fontFamily={fonts.oswaldMedium}>T</SvgText>
                <Line x1={tipX - 9} y1={116} x2={tipX - 9} y2={120} stroke={PB.cord} strokeWidth={1} />
                <SvgText x={tipX - 41} y={128} fontSize={9} fill="#c8a24a" textAnchor="middle" fontFamily={fonts.oswaldMedium}>R</SvgText>
                <Line x1={tipX - 41} y1={116} x2={tipX - 41} y2={120} stroke="#c8a24a" strokeWidth={1} />
                {/* S (R5-PB-03): on the sleeve left of the panel while it
                    is out there; once that spot would touch the panel the
                    label drops into the clear pocket UNDER the bushing,
                    right of the panel, with a leader up to the sleeve */}
                {(() => {
                  const s = sLabelAt(insertion);
                  return (
                    <G>
                      <SvgText x={s.x} y={s.y} fontSize={9} fill="#9a9ca4" textAnchor="middle" fontFamily={fonts.oswaldMedium}>S</SvgText>
                      <Line x1={s.x} y1={116} x2={s.x} y2={s.leaderTo} stroke="#9a9ca4" strokeWidth={1} />
                    </G>
                  );
                })()}
              </G>
            ) : null}
          <Path d={`M ${tipX - 110 - 140} 84.5 L ${tipX - 114} 84.5 Q ${tipX - 110} 84.5 ${tipX - 110} 89 L ${tipX - 110} 117 Q ${tipX - 110} 121.5 ${tipX - 114} 121.5 L ${tipX - 110 - 140} 121.5 Z`} fill="#1d1e22" stroke={PB.cord} strokeWidth={1.2} />
          <Rect x={tipX - 110 - 140} y={88} width={136} height={3} fill="#ffffff" opacity={0.08} />
        </G>
        ) : (
          <G>
            <SvgText x={31} y={142} fontSize={9} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.oswaldMedium} letterSpacing={0.4}>PLUG</SvgText>
            <SvgText x={31} y={153} fontSize={9} fill={colors.textMuted} textAnchor="end" fontFamily={fonts.oswaldMedium} letterSpacing={0.4}>OUT</SvgText>
          </G>
        )}
      </Svg>
      </View>
  );
}

export function JackCutaway({ insertion, reduceMotion, showConductors, controls }: {
  insertion: number;
  reduceMotion: boolean;
  /** §23 (Phase B): label the plug's TIP / RING / SLEEVE bands — the reveal
   *  that "one line" has been a balanced circuit all along. */
  showConductors?: boolean;
  /** The page's PLUG INSERTION slider (+ goal chips), docked under the
   *  drawing in FULL SCREEN so the plug can be driven there (D35,
   *  full-screen pass 2026-09-30). The % / contacts readout rides on top. */
  controls?: ReactNode;
}) {
  const open = contactsOpen(insertion);

  useContactAnnounce(open);
  const badge = JACK_BADGE;
  // The readout row is the figure's READOUT: under the drawing on the page
  // and at the top of the docked controls in full screen — one element.
  const readout = (
    <View style={styles.readoutRow}>
      <Text style={styles.pct}>{Math.round(insertion * 100)}%</Text>
      <Text style={[styles.state, { color: open ? PB.break : PB.flow }]} accessibilityLiveRegion="polite">
        {open ? 'CONTACTS OPEN — NORMAL BROKEN' : 'CONTACTS TOUCHING — NORMAL INTACT'}
      </Text>
    </View>
  );

  return (
    <View style={styles.wrap}>
      {/* The accessible image node is the DRAWING, not the card: an accessible
          card would flatten the FULL SCREEN button (and the docked slider)
          away from screen readers. */}
      <ExpandableFigure
        aspect={W / H}
        title="INSIDE THE JACK"
        badge={badge}
        controls={
          <View style={styles.dock}>
            {readout}
            {controls}
          </View>
        }
        render={(w, h) => <JackCutawayDrawing insertion={insertion} reduceMotion={reduceMotion} showConductors={showConductors} w={w} h={h} />}
      />
      {readout}
      <Text style={styles.badge}>{badge}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', gap: 5, borderRadius: 12, borderWidth: 1, borderColor: colors.hairline, backgroundColor: '#0d0d10', padding: 10 },
  readoutRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dock: { paddingHorizontal: 12, gap: 8 },
  pct: { color: colors.textPrimary, fontFamily: fonts.mono, fontSize: 15 },
  state: { fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1 },
  badge: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
});
