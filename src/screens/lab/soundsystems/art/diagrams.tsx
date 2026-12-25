/**
 * Sound Systems Lab — the teaching diagrams that put a page's text in
 * context (owner standard 2026-09-26: a visual should orient the learner
 * before the prose, and every control must change something visible).
 *
 *   ChannelStrip      · a channel drawn top-to-bottom like the real strip,
 *                       the mute, the pre and post tap points and where each
 *                       send leaves
 *   FeedbackLoop      · a plan of performer, microphone, its polar pattern,
 *                       the wedge in or out of the null, and the loop
 *   PatchPanel        · the stagebox's output sockets and the bus on each
 *   StageboxStrip     · stagebox input LEDs over console channel meters —
 *                       the two readings a line check compares
 *   SplitDiagram      · analog split vs digital gain sharing, and what a
 *                       gain move at one console does to the other
 *   SubFeedRouter     · which channels reach the subwoofer under each feed
 *   ArrivalTimeline   · the mains' and the delays' arrivals at a back-row ear
 *
 * Pure react-native-svg. Tap targets carry accessibilityLabel (the one
 * accessibility prop rn-svg elements accept). Colours always pair with words.
 */
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../../../../theme/tokens';
import { GearInSvg, INK } from './gearArt';
import { Wedge2WayPlan, wedgeJackY } from './planArt';
import { HeadIconSvg } from '../../../../features/lab/headIconsSvg';
// (figure V2, wave 7 of D78: the performer is a cast member, the approved top view in SVG)
import { PersonAboveSvg } from '../../../../features/lab/figureV2Svg';
import { castFor } from '../../miking/lessons/shared/figureV2/cast';
import { CABLE_COLORS } from './VenueView';

const W = 354;
/** Every word on a diagram, in diagram units. The diagrams are 354 wide and
 *  draw at ≥ 0.963 px per unit on a 375-wide phone (341 px of glass), so 9.6
 *  units is ≥ 9.2 pt — the floor the owner set on 2026-09-25. A diagram is
 *  sized so its height never makes the glass the limit instead. */
const FS = 9.6;

function Arrow({ x1, y1, x2, y2, color, dashed, width = 1.6 }: { x1: number; y1: number; x2: number; y2: number; color: string; dashed?: boolean; width?: number }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const hx = x2 - ux * 4;
  const hy = y2 - uy * 4;
  return (
    <G>
      <Line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={width} strokeDasharray={dashed ? '3 3' : undefined} strokeLinecap="round" />
      <Polygon points={`${x2},${y2} ${hx - uy * 3},${hy + ux * 3} ${hx + uy * 3},${hy - ux * 3}`} fill={color} />
    </G>
  );
}

/** A cable as a wiring drawing runs it: square turns eased by a small bend
 *  (owner 2026-10-10 — every cable its own line, run professionally). */
function sqPath(pts: readonly { x: number; y: number }[], r = 5): string {
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const c = pts[i];
    const b = pts[i + 1];
    const lin = Math.hypot(c.x - a.x, c.y - a.y);
    const lout = Math.hypot(b.x - c.x, b.y - c.y);
    const rr = Math.min(r, lin / 2, lout / 2);
    if (rr <= 0) continue;
    d += ` L ${c.x - ((c.x - a.x) / lin) * rr} ${c.y - ((c.y - a.y) / lin) * rr} Q ${c.x} ${c.y} ${c.x + ((b.x - c.x) / lout) * rr} ${c.y + ((b.y - c.y) / lout) * rr}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L ${z.x} ${z.y}`;
}

function Box({ x, y, w, h, label, on, tone = '#2b2f37', onPress, a11y, dashed }: { x: number; y: number; w: number; h: number; label: string; on?: boolean; tone?: string; onPress?: () => void; a11y?: string; dashed?: boolean }) {
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} rx={4} fill={on ? '#0f1a22' : '#14161b'} stroke={on ? colors.cyanBright : tone} strokeWidth={on ? 1.4 : 0.9} strokeDasharray={dashed ? '3 2' : undefined} />
      <SvgText x={x + w / 2} y={y + h / 2 + FS * 0.36} fontSize={FS} fill={on ? colors.cyanBright : colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>{label}</SvgText>
      {onPress ? <Rect x={x - 4} y={y - 4} width={w + 8} height={h + 8} fill="transparent" onPress={onPress} accessibilityLabel={a11y ?? label} /> : null}
    </G>
  );
}

function Frame({ h, a11y, children }: { h: number; a11y: string; children: React.ReactNode }) {
  return (
    <View style={styles.wrap} accessible accessibilityRole="image" accessibilityLabel={a11y}>
      <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width="100%" viewBox={`0 0 ${W} ${h}`} style={{ aspectRatio: W / h }}>
        <Rect x={0} y={0} width={W} height={h} rx={12} fill="#0e1015" stroke={colors.hairline} strokeWidth={0.8} />
        {children}
      </Svg>
    </View>
  );
}

/* ── 1 · the channel strip, top to bottom ────────────────────────────────── */

export type StripStation = 'input' | 'hpf' | 'eq' | 'insert' | 'fader' | 'sends' | 'assign' | 'direct';

export const STRIP_H = 250;

/** The strip is drawn as wide as the glass allows (354 × 250, aspect 1.42)
 *  so its words read at 9 pt on a phone. The explanatory sub-captions that
 *  used to sit under each block ("mic level → line level", "wedges — the
 *  fader cannot touch it"…) live in the selected station's card in the well
 *  (pagesRoute STATIONS), which already carries each of them. */
export function ChannelStrip({ selected, onTap }: { selected: StripStation; onTap: (s: StripStation) => void }) {
  const X = 16;
  const BW = 134;
  const BH = 20;
  const cx = X + BW / 2;
  // Signal order matches the engine (features/soundsystems/console.ts
  // sendContribution, finding SS-03 2026-10-20): THIS console's MUTE sits
  // ABOVE the pre-fader tap, so a mute silences the monitor sends too; the
  // fader and pan sit below it, between the PRE and POST taps.
  const rows: { id: StripStation; y: number; label: string }[] = [
    { id: 'input', y: 6, label: 'INPUT · PREAMP GAIN' },
    { id: 'hpf', y: 32, label: 'HIGH-PASS' },
    { id: 'eq', y: 58, label: 'CHANNEL EQ' },
    { id: 'insert', y: 84, label: 'INSERT · THROUGH' },
    { id: 'fader', y: 150, label: 'FADER · PAN' },
    { id: 'assign', y: 192, label: 'ASSIGN' },
  ];
  /** MUTE's own small block. pagesRoute STATIONS has no 'mute' station (its
   *  card is the fader's "Fader, pan and mute"), so tapping MUTE selects
   *  'fader' and MUTE lights with the fader block. */
  const MW = 70;
  const muteY = 110;
  const muteH = 18;
  const line = (y1: number, y2: number) => <Line x1={cx} y1={y1} x2={cx} y2={y2} stroke={CABLE_COLORS.line} strokeWidth={2} />;
  const sel = (id: StripStation) => selected === id;
  const preY = 139;
  const postY = 181;
  const RX = 198;
  const RW = 140;
  /** The two control boxes (no audio in them) and where the mute line drops. */
  const ctlLevelY = 50;
  const ctlMuteY = 80;
  const ctlDropX = 174;
  return (
    <Frame h={STRIP_H} a11y="A channel strip in signal order from the top: input and preamp gain, high-pass filter, channel EQ, insert (this console puts the insert after the EQ; most compact analog mixers put it before), then the mute (on this console the mute also silences the pre-fader sends; that depends on the console), then the pre-fader tap point where the monitor, announce and in-ear sends leave, the fader with pan, the post-fader tap point where the reverb and sub sends leave, and the assignment to the main bus or a group. The direct output is pre- or post-fader by setting. Off to the side, controls with no audio in them: a DCA's level acts on the fader; a DCA's mute and a mute group act on the mute. Tap a block to read about it; the mute is explained together with the fader.">
      {line(26, 32)}
      {line(52, 58)}
      {line(78, 84)}
      {line(104, muteY)}
      {line(muteY + muteH, 150)}
      {line(170, 192)}
      {line(212, 218)}
      {rows.map((r) => (
        <Box key={r.id} x={X} y={r.y} w={BW} h={BH} label={r.label} on={sel(r.id)} onPress={() => onTap(r.id)} a11y={`${r.label}${sel(r.id) ? ', selected' : ''}`} />
      ))}
      <Box x={cx - MW / 2} y={muteY} w={MW} h={muteH} label="MUTE" on={sel('fader')} onPress={() => onTap('fader')} a11y={`Mute, before the pre-fader tap: on this console it silences the monitor sends too. It is explained together with the fader${sel('fader') ? ', selected' : ''}`} />
      {/* the two tap points */}
      <Circle cx={cx} cy={preY} r={4} fill="#0e1015" stroke={sel('sends') ? colors.cyanBright : CABLE_COLORS.line} strokeWidth={1.4} />
      <SvgText x={cx - 9} y={preY + 3.4} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={1}>PRE</SvgText>
      <Circle cx={cx} cy={postY} r={4} fill="#0e1015" stroke={sel('sends') || sel('direct') ? colors.cyanBright : CABLE_COLORS.line} strokeWidth={1.4} />
      <SvgText x={cx - 9} y={postY + 3.4} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={1}>POST</SvgText>
      {/* sends leave as copies */}
      <Arrow x1={cx + 4} y1={preY} x2={RX - 2} y2={preY} color={sel('sends') ? colors.cyanBright : CABLE_COLORS.line} />
      <Box x={RX} y={preY - 10} w={RW} h={BH} label="AUX 1–4, 7–10 · PRE" on={sel('sends')} onPress={() => onTap('sends')} a11y={`Pre-fader aux sends: the wedges, the announce feed and the in-ears${sel('sends') ? ', selected' : ''}`} />
      <Arrow x1={cx + 4} y1={postY} x2={RX - 2} y2={postY} color={sel('sends') ? colors.cyanBright : CABLE_COLORS.line} />
      <Box x={RX} y={postY - 10} w={RW} h={BH} label="AUX 5–6 · POST" on={sel('sends')} onPress={() => onTap('sends')} a11y={`Post-fader aux sends to the reverb and the subs${sel('sends') ? ', selected' : ''}`} />
      {/* The direct out tees off the post-fader send line PAST the strip
          (clash sweep 2026-10-10: the old curve left the POST node and cut
          through the ASSIGN block on its way down). */}
      <Path d={`M ${X + BW + 20} ${postY} C ${X + BW + 30} ${postY} ${X + BW + 28} ${postY + 28} ${RX - 2} ${postY + 28}`} stroke={sel('direct') ? colors.cyanBright : CABLE_COLORS.line} strokeWidth={1.6} fill="none" strokeDasharray="3 3" />
      <Box x={RX} y={postY + 18} w={RW} h={BH} label="DIRECT OUT · PRE/POST" on={sel('direct')} onPress={() => onTap('direct')} a11y={`Direct output, pre- or post-fader by setting${sel('direct') ? ', selected' : ''}`} dashed />
      {/* controls with no audio in them — split by what they act on
          (round-2 grade SS-R2-10, owner-approved art 2026-10-20): a DCA's
          LEVEL is a hand on the FADER; a DCA's MUTE and a mute group work
          the channel MUTE, which on this console is above the PRE tap. */}
      <Box x={RX} y={ctlLevelY} w={RW} h={BH} label="DCA LEVEL" on={false} tone="#3a3f4a" dashed />
      <Box x={RX} y={ctlMuteY} w={RW} h={BH} label="DCA MUTE · MUTE GROUP" on={false} tone="#3a3f4a" dashed />
      {/* DCA level → fader, down the right margin and in BETWEEN the two
          send boxes (clash sweep 2026-10-10: a diagonal crossed the PRE send
          arrow). */}
      <Path d={`M ${RX + RW} ${ctlLevelY + BH / 2} L ${RX + RW + 8} ${ctlLevelY + BH / 2} L ${RX + RW + 8} 160 L ${RX - 4} 160`} stroke="#5a5f6a" strokeWidth={1.2} fill="none" strokeDasharray="3 3" />
      <Arrow x1={RX - 4} y1={160} x2={X + BW + 4} y2={160} color="#5a5f6a" dashed width={1.2} />
      {/* DCA mute + mute group → MUTE: out of the box's left, down the gap
          beside the strip (clear of INSERT's right edge) and into MUTE. */}
      <Path d={sqPath([{ x: RX, y: ctlMuteY + BH / 2 }, { x: ctlDropX, y: ctlMuteY + BH / 2 }, { x: ctlDropX, y: muteY + muteH / 2 }, { x: cx + MW / 2 + 8, y: muteY + muteH / 2 }])} stroke="#5a5f6a" strokeWidth={1.2} fill="none" strokeDasharray="3 3" />
      <Arrow x1={cx + MW / 2 + 8} y1={muteY + muteH / 2} x2={cx + MW / 2 + 2} y2={muteY + muteH / 2} color="#5a5f6a" dashed width={1.2} />
      {/* assignment outputs: one or the other */}
      <Line x1={X + 31} y1={218} x2={X + 103} y2={218} stroke={CABLE_COLORS.line} strokeWidth={2} />
      <Line x1={X + 31} y1={218} x2={X + 31} y2={224} stroke={CABLE_COLORS.line} strokeWidth={2} />
      <Line x1={X + 103} y1={218} x2={X + 103} y2={224} stroke={CABLE_COLORS.line} strokeWidth={2} />
      <Box x={X} y={224} w={62} h={BH} label="L/R MAIN" on={sel('assign')} onPress={() => onTap('assign')} a11y="Assigned direct to the main bus" />
      <Box x={X + 72} y={224} w={62} h={BH} label="GROUP" on={sel('assign')} onPress={() => onTap('assign')} a11y="Assigned to a subgroup, which then feeds main" />
    </Frame>
  );
}

/* ── 2 · the feedback loop, in plan ──────────────────────────────────────── */

const LOOP_H = 168;

/** Cardioid polar radius, 0..1, at `deg` off the front axis. */
const cardioid = (deg: number) => (1 + Math.cos((deg * Math.PI) / 180)) / 2;

export function FeedbackLoop({ wedge, ringing, sendDb, compact, notched }: { wedge: 'null' | 'live'; ringing: boolean; sendDb: number; compact?: boolean; /** A narrow notch is in this wedge's send: tagged on the console → amplifier line. */ notched?: boolean }) {
  const H = compact ? 118 : LOOP_H;
  const S = compact ? 0.72 : 1;
  const mic = { x: 128 * S + (compact ? 10 : 0), y: 64 * S + 6 };
  const perf = { x: mic.x - 34 * S, y: mic.y };
  const R = 54 * S;
  // polar plot: front axis toward the performer (−x); θ measured from it
  const pts: string[] = [];
  for (let d = 0; d <= 360; d += 6) {
    const r = R * cardioid(d);
    const a = ((180 - d) * Math.PI) / 180; // θ = 0 → −x
    pts.push(`${mic.x + Math.cos(a) * r},${mic.y + Math.sin(a) * r}`);
  }
  // the wedge's baffle faces the singer's microphone (owner 2026-10-10)
  const wPos = wedge === 'null' ? { x: mic.x + 58 * S, y: mic.y } : { x: mic.x + 24 * S, y: mic.y + 52 * S };
  const aim = { x: mic.x - 6 * S - wPos.x, y: mic.y - wPos.y };
  const wedgeAt = { ...wPos, rot: (Math.atan2(aim.x, -aim.y) * 180) / Math.PI };
  /** the rear input connector, in plot coordinates (front = local −y) */
  const WEDGE_W = 24;
  const jr = wedgeJackY(WEDGE_W);
  const ra = (wedgeAt.rot * Math.PI) / 180;
  const wJack = { x: wedgeAt.x - jr * Math.sin(ra), y: wedgeAt.y + jr * Math.cos(ra) };
  const loopColor = ringing ? colors.red : colors.textMuted;
  const con = { x: 286, y: compact ? 30 : 34 };
  const amp = { x: 286, y: compact ? 76 : 104 };
  /** Centred on the console → amplifier line, in the gap between the two. */
  const notchY = (con.y + amp.y) / 2;
  return (
    <Frame h={H} a11y={`Plan view: the performer at the microphone, the microphone’s cardioid pattern drawn around it, the wedge ${wedge === 'null' ? 'directly behind the microphone in its null' : 'off to the side, inside the microphone’s live angle'}. The loop runs from the microphone to the console, the amplifier and the wedge, then through the air back to the microphone.${notched ? ' A narrow notch sits in the send, between the console and the amplifier.' : ''} ${ringing ? 'The loop is ringing.' : `Send at ${sendDb} dB; the loop is stable.`}`}>
      {/* polar pattern: live lobe amber, the null dark */}
      <Polygon points={pts.join(' ')} fill={colors.amber} opacity={0.12} stroke={colors.amber} strokeWidth={0.8} strokeOpacity={0.5} />
      <SvgText x={mic.x - R * 0.55} y={mic.y - R * 0.62} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>LIVE ANGLE</SvgText>
      <SvgText x={mic.x + 18 * S} y={mic.y + 16 * S} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} letterSpacing={0.6}>NULL</SvgText>
      {/* the performer, from above, facing the microphone (+x): the house
          plan figure (shoulders, arms and head — art fix 2026-10-16, was a
          lone head icon) at the wedge's own scale (a 600 mm wedge is
          WEDGE_W units across) */}
      <PersonAboveSvg x={perf.x - 2 * S} y={perf.y} pxPerMm={WEDGE_W / 600} facingDeg={-90} who={castFor('monitor.performer')} />
      {/* the microphone, pointing at the performer */}
      <Line x1={mic.x + 14 * S} y1={mic.y} x2={mic.x - 4 * S} y2={mic.y} stroke={INK.metalHi} strokeWidth={3.2 * S} strokeLinecap="round" />
      <Circle cx={mic.x - 6 * S} cy={mic.y} r={4 * S} fill={INK.metalMid} stroke="#000" strokeWidth={0.5} />
      {/* the wedge */}
      <G transform={`translate(${wedgeAt.x} ${wedgeAt.y}) rotate(${wedgeAt.rot})`}>
        <Wedge2WayPlan w={WEDGE_W} stroke={ringing ? colors.red : '#000'} />
      </G>
      <SvgText x={wedgeAt.x} y={wedgeAt.y + 23} fontSize={FS} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>WEDGE</SvgText>
      {/* the loop: mic → console → amp → wedge → (air) → mic */}
      <Path d={`M ${mic.x + 14 * S} ${mic.y - 3} C ${mic.x + 60} ${mic.y - 40 * S} ${con.x - 60} ${con.y} ${con.x - 22} ${con.y}`} stroke={CABLE_COLORS.mic} strokeWidth={1.6} fill="none" />
      <GearInSvg kind="console" id="fl-con" x={con.x} y={con.y} size={compact ? 30 : 38} />
      <Line x1={con.x} y1={con.y + (compact ? 14 : 18)} x2={amp.x} y2={amp.y - (compact ? 12 : 16)} stroke={CABLE_COLORS.line} strokeWidth={1.6} />
      <GearInSvg kind="amp" id="fl-amp" x={amp.x} y={amp.y} size={compact ? 30 : 38} />
      {notched ? (
        <G>
          <Rect x={amp.x - 21} y={notchY - 8} width={42} height={16} rx={3} fill="#0f1a22" stroke={colors.cyanBright} strokeWidth={1.2} />
          <SvgText x={amp.x} y={notchY + FS * 0.36} fontSize={FS} fill={colors.cyanBright} fontFamily={fonts.oswaldSemiBold} textAnchor="middle" letterSpacing={0.6}>NOTCH</SvgText>
        </G>
      ) : null}
      <Path d={`M ${amp.x - 20} ${amp.y} C ${amp.x - 60} ${amp.y} ${wJack.x + 28} ${wJack.y + 6} ${wJack.x} ${wJack.y}`} stroke={CABLE_COLORS.speaker} strokeWidth={1.6} fill="none" />
      {/* the acoustic return: the part of the loop the room owns */}
      <Path d={`M ${wedgeAt.x - 10} ${wedgeAt.y - 4} C ${wedgeAt.x - 30} ${wedgeAt.y - 14 * S} ${mic.x + 20 * S} ${mic.y + 8 * S} ${mic.x + 4 * S} ${mic.y + 3}`} stroke={loopColor} strokeWidth={ringing ? 2 : 1.2} fill="none" strokeDasharray="2 3" />
      {ringing ? <Circle cx={mic.x - 6 * S} cy={mic.y} r={11 * S} fill="none" stroke={colors.red} strokeWidth={1.2} opacity={0.8} /> : null}
      {ringing ? <Circle cx={mic.x - 6 * S} cy={mic.y} r={18 * S} fill="none" stroke={colors.red} strokeWidth={0.8} opacity={0.45} /> : null}
      <SvgText x={W - 8} y={H - 6} fontSize={FS} fill={loopColor} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={0.6}>{ringing ? 'LOOP GAIN OVER UNITY — RINGING' : `LOOP STABLE · SEND ${sendDb > 0 ? '+' : ''}${sendDb} dB`}</SvgText>
    </Frame>
  );
}

/* ── 3 · the output patch panel ──────────────────────────────────────────── */

export type PatchSocket = { id: string; name: string; short: string; bus: string | null; ok: boolean | null };

export const PATCH_H = 160;

/** The patch at a readable size: each column is 44.9 units wide, so every
 *  word in it is one short line — the bus on the tape, OUT n, the
 *  destination split onto two lines at its "·" (PROC 1 / L). Whether a
 *  patch is right is the tape's colour AND a ✓ / ✗ on the cable; the words
 *  for it (PLAYS ITS FEED, WRONG FEED, UNPATCHED) are the bezel's FED FROM,
 *  the SOCKET list and the verdict lines in the well. */
export function PatchPanel({ sockets, active, onTap }: { sockets: readonly PatchSocket[]; active: string | null; onTap: (id: string) => void }) {
  const H = PATCH_H;
  const n = sockets.length;
  const gap = (W - 40) / n;
  return (
    <Frame h={H} a11y={`The stagebox's output sockets. ${sockets.map((s) => `${s.name}: ${s.bus ? `${s.bus}${s.ok ? ', correct' : ', wrong'}` : 'unpatched'}`).join('. ')}. Tap a socket to patch it.`}>
      <Rect x={12} y={30} width={W - 24} height={62} rx={3} fill="#1a1d24" stroke="#000" strokeWidth={0.8} />
      <SvgText x={20} y={43} fontSize={FS} fill={INK.tape} fontFamily={fonts.oswaldSemiBold} letterSpacing={1}>STAGEBOX · LINE OUTPUTS</SvgText>
      {sockets.map((s, i) => {
        const x = 20 + gap * (i + 0.5);
        const sel = active === s.id;
        const col = s.bus == null ? '#3a3f4a' : s.ok ? colors.greenBright : colors.red;
        const [dest, role] = s.short.split(' · ');
        return (
          <G key={s.id}>
            {/* the bus tape above the socket */}
            <Rect x={x - gap / 2 + 2} y={6} width={gap - 4} height={18} rx={2} fill={s.bus ? (s.ok ? '#0f2416' : '#241012') : '#101216'} stroke={sel ? colors.cyanBright : col} strokeWidth={sel ? 1.4 : 0.8} />
            <SvgText x={x} y={18.5} fontSize={FS} fill={s.bus ? col : colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle">{s.bus ? s.bus.toUpperCase() : '—'}</SvgText>
            {/* XLR out */}
            <Circle cx={x} cy={62} r={7} fill="#0a0b0d" stroke={sel ? colors.cyanBright : INK.amber} strokeWidth={sel ? 1.6 : 0.9} />
            <Circle cx={x - 2.6} cy={60.4} r={1.1} fill={INK.metalHi} />
            <Circle cx={x + 2.6} cy={60.4} r={1.1} fill={INK.metalHi} />
            <Circle cx={x} cy={65} r={1.1} fill={INK.metalHi} />
            <SvgText x={x} y={86} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle">{`OUT ${i + 1}`}</SvgText>
            {/* the cable down to its destination, marked right or wrong */}
            <Line x1={x} y1={92} x2={x} y2={116} stroke={s.bus ? CABLE_COLORS.line : '#2a2e38'} strokeWidth={s.bus ? 2 : 1} strokeDasharray={s.bus ? undefined : '2 3'} />
            {s.bus ? (
              <>
                <Circle cx={x} cy={104} r={6.5} fill="#0e1015" stroke={col} strokeWidth={0.9} />
                <SvgText x={x} y={107.4} fontSize={FS} fill={col} fontFamily={fonts.oswaldSemiBold} textAnchor="middle">{s.ok ? '✓' : '✗'}</SvgText>
              </>
            ) : null}
            <Rect x={x - gap / 2 + 2} y={116} width={gap - 4} height={38} rx={3} fill={sel ? '#0f1a22' : '#14161b'} stroke={sel ? colors.cyanBright : '#2b2f37'} strokeWidth={sel ? 1.4 : 0.8} />
            <SvgText x={x} y={role ? 131 : 138} fontSize={FS} fill={sel ? colors.cyanBright : colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.3}>{dest}</SvgText>
            {role ? <SvgText x={x} y={145} fontSize={FS} fill={sel ? colors.cyanBright : colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.3}>{role}</SvgText> : null}
            <Rect x={x - gap / 2 + 1} y={4} width={gap - 2} height={H - 8} fill="transparent" onPress={() => onTap(s.id)} accessibilityLabel={`${s.name}: ${s.bus ? `patched from ${s.bus}${s.ok ? ', correct' : ', wrong'}` : 'unpatched'}${sel ? ', selected' : ''} — tap to choose its bus`} />
          </G>
        );
      })}
    </Frame>
  );
}

/* ── 4 · stagebox LEDs over console meters (the line check) ──────────────── */

export type LineReading = { id: string; short: string; led: boolean; meter: boolean; revealed: boolean };

export function StageboxStrip({ inputs, title = 'STAGEBOX INPUT LEDs', lower = 'CONSOLE CHANNEL METERS', selectedId }: { inputs: readonly LineReading[]; title?: string; lower?: string; /** The line under the probe (the dock's LINE fader) — drawn with a cyan frame. */ selectedId?: string | null }) {
  const H = 118;
  const n = inputs.length;
  const gap = (W - 40) / n;
  return (
    <Frame h={H} a11y={`${title} over ${lower}. ${inputs.map((r) => `${r.short}: ${r.revealed ? (title === 'STAGEBOX INPUT LEDs' ? `stagebox LED ${r.led ? 'lit' : 'dark'}, channel meter ${r.meter ? 'moving' : 'flat'}` : `${title.toLowerCase()}: ${r.led ? 'yes' : 'no'}; ${lower.toLowerCase()}: ${r.meter ? 'yes' : 'no'}`) : 'not checked yet'}`).join('. ')}`}>
      <Rect x={12} y={17} width={W - 24} height={40} rx={3} fill="#1a1d24" stroke="#000" strokeWidth={0.8} />
      <SvgText x={16} y={13} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} letterSpacing={0.8}>{title}</SvgText>
      <SvgText x={16} y={69} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} letterSpacing={0.8}>{lower}</SvgText>
      {inputs.map((r, i) => {
        const x = 20 + gap * (i + 0.5);
        const led = r.revealed ? r.led : false;
        const sel = selectedId === r.id;
        return (
          <G key={r.id}>
            {sel ? <Rect x={x - gap / 2 + 1} y={20} width={gap - 2} height={H - 24} rx={3} fill={colors.cyanBright} opacity={0.08} stroke={colors.cyanBright} strokeWidth={0.8} /> : null}
            <Circle cx={x} cy={34} r={6} fill="#0a0b0d" stroke={INK.metalHi} strokeWidth={0.8} />
            <Circle cx={x} cy={23.5} r={2.4} fill={led ? INK.green : '#2a2d33'} stroke="#000" strokeWidth={0.4} />
            {led ? <Circle cx={x} cy={23.5} r={4.6} fill={INK.green} opacity={0.25} /> : null}
            <SvgText x={x} y={53} fontSize={FS} fill={INK.tape} fontFamily={fonts.mono} textAnchor="middle">{i + 1}</SvgText>
            {/* the channel meter */}
            <Rect x={x - 5} y={74} width={10} height={30} rx={1.5} fill="#050609" stroke="#1f2229" strokeWidth={0.6} />
            {r.revealed && r.meter ? (
              <>
                <Rect x={x - 3.5} y={86} width={7} height={16.5} rx={1} fill={colors.greenBright} opacity={0.9} />
                <Rect x={x - 3.5} y={82} width={7} height={4} rx={1} fill={colors.gold} opacity={0.9} />
              </>
            ) : r.revealed ? (
              <Rect x={x - 3.5} y={101} width={7} height={1.5} fill="#3a3f4a" />
            ) : (
              <SvgText x={x} y={93} fontSize={FS} fill="#4a505c" fontFamily={fonts.oswaldSemiBold} textAnchor="middle">?</SvgText>
            )}
            <SvgText x={x} y={114} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.2}>{r.short}</SvgText>
          </G>
        );
      })}
    </Frame>
  );
}

/* ── 5 · FOH / monitor split ─────────────────────────────────────────────── */

export function SplitDiagram({ mode, gainMove, gainDb = 6 }: { mode: 'analog' | 'digital'; gainMove: boolean; /** The size of the monitor engineer's gain move, dB (the dock fader). */ gainDb?: number }) {
  const H = 160;
  const foh = { x: 292, y: 44 };
  const mon = { x: 292, y: 120 };
  const mid = { x: 168, y: 82 };
  return (
    <Frame h={H} a11y={mode === 'analog' ? `Analog split: three microphones go into a transformer splitter with two outputs for each microphone: one to the front-of-house console and one to the monitor console. Each console has its own preamps. ${gainMove ? `The monitor engineer raises a preamp ${gainDb} dB: front of house is unaffected — it has its own preamp.` : ''}` : `Digital gain sharing: three microphones into one stagebox with one preamp each, one network to both consoles. The monitor console owns the gain. ${gainMove ? `The monitor engineer raises the preamp ${gainDb} dB: gain compensation applies a −${gainDb} dB trim at front of house so its mix does not move.` : ''}`}>
      {[30, 82, 134].map((y, i) => (
        <G key={y}>
          <GearInSvg kind={i === 1 ? 'di' : 'vocalMic'} id={`sp-src-${i}`} x={34} y={y} size={30} />
          {/* each microphone on its own line into its own input: square turns, no shared run */}
          <Path d={sqPath([{ x: 52, y }, { x: 112, y }, { x: 112, y: mid.y + (i - 1) * (mode === 'analog' ? 10 : 6) }, { x: mid.x - (mode === 'analog' ? 28 : 22), y: mid.y + (i - 1) * (mode === 'analog' ? 10 : 6) }])} stroke={CABLE_COLORS.mic} strokeWidth={1.6} fill="none" />
        </G>
      ))}
      {mode === 'analog' ? (
        <>
          <Rect x={mid.x - 28} y={mid.y - 22} width={56} height={44} rx={4} fill="#1a1d24" stroke="#2b2f37" strokeWidth={0.9} />
          {/* transformer symbol */}
          <Path d="M 152 72 q 4 -5 8 0 q 4 5 8 0 q 4 -5 8 0" stroke={INK.metalHi} strokeWidth={1.2} fill="none" />
          <Line x1={150} y1={80} x2={186} y2={80} stroke={INK.metalHi} strokeWidth={0.8} />
          <Line x1={150} y1={83} x2={186} y2={83} stroke={INK.metalHi} strokeWidth={0.8} />
          <Path d="M 152 92 q 4 -5 8 0 q 4 5 8 0 q 4 -5 8 0" stroke={INK.metalHi} strokeWidth={1.2} fill="none" />
          <SvgText x={mid.x} y={mid.y + 30} fontSize={FS} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>ISOLATED SPLITTER</SvgText>
          <Path d={sqPath([{ x: mid.x + 28, y: mid.y - 8 }, { x: 230, y: mid.y - 8 }, { x: 230, y: foh.y }, { x: foh.x - 22, y: foh.y }])} stroke={CABLE_COLORS.mic} strokeWidth={1.6} fill="none" />
          <Path d={sqPath([{ x: mid.x + 28, y: mid.y + 8 }, { x: 230, y: mid.y + 8 }, { x: 230, y: mon.y }, { x: mon.x - 22, y: mon.y }])} stroke={CABLE_COLORS.mic} strokeWidth={1.6} fill="none" />
          <SvgText x={foh.x} y={foh.y - 24} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>OWN PREAMP</SvgText>
          <SvgText x={W - 8} y={mon.y - 24} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={0.6}>OWN PREAMP{gainMove ? ` · +${gainDb} dB` : ''}</SvgText>
          {gainMove ? <SvgText x={foh.x} y={foh.y + 34} fontSize={FS} fill={colors.greenBright} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>UNCHANGED</SvgText> : null}
        </>
      ) : (
        <>
          <GearInSvg kind="stagebox" id="sp-box" x={mid.x} y={mid.y} size={44} />
          <SvgText x={mid.x} y={mid.y + 32} fontSize={FS} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>ONE PREAMP PER MIC</SvgText>
          <Path d={sqPath([{ x: mid.x + 22, y: mid.y - 6 }, { x: 230, y: mid.y - 6 }, { x: 230, y: foh.y }, { x: foh.x - 22, y: foh.y }])} stroke={CABLE_COLORS.digital} strokeWidth={1.6} fill="none" strokeDasharray="3 3" />
          <Path d={sqPath([{ x: mid.x + 22, y: mid.y + 6 }, { x: 230, y: mid.y + 6 }, { x: 230, y: mon.y }, { x: mon.x - 22, y: mon.y }])} stroke={CABLE_COLORS.digital} strokeWidth={1.6} fill="none" strokeDasharray="3 3" />
          <SvgText x={W - 8} y={mon.y - 24} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={0.6}>OWNS THE GAIN{gainMove ? ` · +${gainDb} dB` : ''}</SvgText>
          <SvgText x={W - 8} y={foh.y - 24} fontSize={FS} fill={gainMove ? colors.cyanBright : colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={0.6}>{gainMove ? `GAIN COMP · TRIM −${gainDb} dB` : 'GAIN COMPENSATION ON'}</SvgText>
          {gainMove ? <SvgText x={foh.x} y={foh.y + 34} fontSize={FS} fill={colors.greenBright} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>MIX UNCHANGED</SvgText> : null}
        </>
      )}
      <GearInSvg kind="console" id="sp-foh" x={foh.x} y={foh.y} size={40} />
      <SvgText x={foh.x} y={foh.y + 22} fontSize={FS} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>FOH CONSOLE</SvgText>
      <GearInSvg kind="console" id="sp-mon" x={mon.x} y={mon.y} size={40} />
      <SvgText x={mon.x} y={mon.y + 22} fontSize={FS} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>MONITOR CONSOLE</SvgText>
    </Frame>
  );
}

/* ── 6 · the subwoofer feed router ───────────────────────────────────────── */

export type SubFeedMode = 'crossover' | 'aux' | 'matrix';

const SUB_CHANNELS: readonly { id: string; name: string; low: boolean }[] = [
  { id: 'kick', name: 'Kick', low: true },
  { id: 'bass', name: 'Bass', low: true },
  { id: 'keys', name: 'Keys', low: true },
  { id: 'gtr', name: 'Guitar', low: false },
  { id: 'vox', name: 'Vocal', low: false },
  { id: 'pb', name: 'Playback', low: false },
];

export function SubFeedRouter({ mode, vocalSend }: { mode: SubFeedMode; vocalSend: boolean }) {
  const H = 176;
  const chY = (i: number) => 22 + i * 24;
  const busX = 150;
  const procX = 240;
  /** Half the processor's width — wide enough for its name at FS. */
  const PW = 30;
  const subY = 60;
  const topY = 130;
  const reaches = (c: (typeof SUB_CHANNELS)[number]) => (mode === 'crossover' || mode === 'matrix' ? true : c.low || (c.id === 'vox' && vocalSend));
  const subColor = '#2f74ff';
  const wrong = mode === 'aux' && vocalSend;
  return (
    <Frame h={H} a11y={`Sub feed router, ${mode}-fed. ${SUB_CHANNELS.map((c) => `${c.name} ${reaches(c) ? 'reaches' : 'does not reach'} the subwoofer`).join('; ')}.${wrong ? ' The vocal reaches the subwoofer by mistake.' : ''}`}>
      {SUB_CHANNELS.map((c, i) => {
        const y = chY(i);
        const on = reaches(c);
        const bad = c.id === 'vox' && wrong;
        // every channel goes to MAIN; the aux path is a second copy
        return (
          <G key={c.id}>
            <SvgText x={12} y={y + 3.4} fontSize={FS} fill={bad ? colors.orange : on ? colors.textPrimary : colors.textMuted} fontFamily={fonts.oswaldMedium}>{c.name.toUpperCase()}</SvgText>
            <Line x1={66} y1={y} x2={busX - 12} y2={topY} stroke={CABLE_COLORS.line} strokeWidth={1.2} opacity={0.6} />
            {mode === 'aux' && on ? <Line x1={66} y1={y} x2={busX - 12} y2={subY} stroke={bad ? colors.orange : subColor} strokeWidth={1.6} /> : null}
          </G>
        );
      })}
      {/* the buses */}
      <Box x={busX - 12} y={topY - 11} w={56} h={22} label="MAIN L/R" />
      {mode === 'aux' ? <Box x={busX - 12} y={subY - 11} w={56} h={22} label="AUX 6" on /> : null}
      {mode === 'matrix' ? <Box x={busX - 12} y={subY - 11} w={56} h={22} label="MATRIX 1" on /> : null}
      {mode === 'matrix' ? <Arrow x1={busX + 14} y1={topY - 11} x2={busX + 14} y2={subY + 11} color={subColor} /> : null}
      {/* the processor: crossover or plain LOW input */}
      <Rect x={procX - PW} y={34} width={PW * 2} height={120} rx={4} fill="#14161b" stroke="#2b2f37" strokeWidth={0.9} />
      <SvgText x={procX} y={48} fontSize={FS} fill={colors.textSecondary} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>PROCESSOR</SvgText>
      {mode === 'crossover' ? (
        <>
          <Arrow x1={busX + 44} y1={topY} x2={procX - PW} y2={96} color={CABLE_COLORS.line} />
          <Path d={`M ${procX - 14} 84 C ${procX - 6} 84 ${procX - 4} 64 ${procX + 4} 64 C ${procX + 12} 64 ${procX + 14} 84 ${procX + 16} 84`} stroke={INK.blue} strokeWidth={1} fill="none" />
          <SvgText x={procX} y={104} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.4}>XOVER</SvgText>
          <SvgText x={procX} y={116} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.2}>80–120 Hz</SvgText>
          <Arrow x1={procX + PW} y1={80} x2={302} y2={subY} color={subColor} />
          <SvgText x={procX + PW + 6} y={60} fontSize={FS} fill={subColor} fontFamily={fonts.oswaldMedium} letterSpacing={0.6}>LOW</SvgText>
          <Arrow x1={procX + PW} y1={112} x2={302} y2={topY} color={CABLE_COLORS.line} />
          <SvgText x={procX + PW + 6} y={139} fontSize={FS} fill={colors.amberLabel} fontFamily={fonts.oswaldMedium} letterSpacing={0.6}>HIGH</SvgText>
        </>
      ) : (
        <>
          <Arrow x1={busX + 44} y1={subY} x2={procX - PW} y2={subY} color={wrong ? colors.orange : subColor} />
          <SvgText x={procX} y={subY + 17} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.4}>LOW · LPF</SvgText>
          <Arrow x1={procX + PW} y1={subY} x2={302} y2={subY} color={wrong ? colors.orange : subColor} />
          <Arrow x1={busX + 44} y1={topY} x2={procX - PW} y2={topY} color={CABLE_COLORS.line} />
          <SvgText x={procX} y={topY + 17} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.4}>HIGH · HPF</SvgText>
          <Arrow x1={procX + PW} y1={topY} x2={302} y2={topY} color={CABLE_COLORS.line} />
        </>
      )}
      <GearInSvg kind="passiveSub" id="sfr-sub" x={324} y={subY} size={36} />
      <GearInSvg kind="passiveSpeaker" id="sfr-top" x={324} y={topY} size={34} />
      {wrong ? (
        <>
          <SvgText x={324} y={subY + 32} fontSize={FS} fill={colors.orange} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>△ VOCAL</SvgText>
          <SvgText x={324} y={subY + 44} fontSize={FS} fill={colors.orange} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.6}>IN THE SUBS</SvgText>
        </>
      ) : null}
    </Frame>
  );
}

/* ── 7 · arrival timeline at a back-row ear ──────────────────────────────── */

export function ArrivalTimeline({ needMs, setMs }: { needMs: number; setMs: number }) {
  // Every word at FS (bug hunt 2026-09-29: the labels were 5–6.5 units, about
  // 5 pt on a phone). Re-laid out to fit: two label rows over the pulses, the
  // listener lowered beside the axis, and each label clamped inside the frame.
  const H = 120;
  const span = Math.max(needMs, setMs) + 40;
  const x0 = 60;
  const x1 = W - 16;
  const tx = (ms: number) => x0 + (ms / span) * (x1 - x0);
  const err = setMs - needMs;
  const fused = Math.abs(err) <= 2;
  const yBase = 88;
  /** Keep a centred label of about `chars` characters inside the frame. */
  const inside = (x: number, chars: number, unit = 4.6) => {
    const half = (chars * unit) / 2 + 4;
    return Math.max(8 + half, Math.min(W - 8 - half, x));
  };
  // 20 ms ticks, thinned to 40 ms when a long span would crowd the numbers.
  const step = span > 160 ? 40 : 20;
  const ticks = Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
  const pulse = (ms: number, h: number) => `M ${tx(ms) - 5} ${yBase} L ${tx(ms) - 1.5} ${yBase - h} L ${tx(ms) + 1.5} ${yBase - h} L ${tx(ms) + 5} ${yBase} Z`;
  const apart = `${Math.abs(err).toFixed(1)} ms apart`;
  return (
    <Frame h={H} a11y={`Arrivals at a back-row listener: the mains' sound arrives ${needMs.toFixed(1)} milliseconds after the delay tower's would with no delay set; the delay tower is set to ${setMs} milliseconds. ${fused ? 'The two arrivals fuse into one event.' : `They are ${Math.abs(err).toFixed(1)} milliseconds apart — two events.`}`}>
      {/* the listener — the owner's head icon (head fix 2026-10-08) */}
      <HeadIconSvg view="above" x={26} y={58} size={28} color={INK.metalHi} minStroke={1.3} />
      <SvgText x={28} y={yBase + 2} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.3}>BACK ROW</SvgText>
      {/* time axis */}
      <Line x1={x0} y1={yBase} x2={x1} y2={yBase} stroke="#3a3f4a" strokeWidth={0.8} />
      {ticks.map((t) => (
        <G key={t}>
          <Line x1={tx(t)} y1={yBase} x2={tx(t)} y2={yBase + 3} stroke="#3a3f4a" strokeWidth={0.8} />
          <SvgText x={tx(t)} y={yBase + 13} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.mono} textAnchor="middle">{t}</SvgText>
        </G>
      ))}
      <SvgText x={x1} y={yBase + 26} fontSize={FS} fill={colors.textMuted} fontFamily={fonts.oswaldMedium} textAnchor="end" letterSpacing={0.3}>ms AFTER THE TOWER’S SOUND WOULD ARRIVE (NO DELAY)</SvgText>
      {fused ? (
        <>
          <Path d={pulse(needMs, 40)} fill={colors.greenBright} opacity={0.9} />
          <SvgText x={inside(tx(needMs), 32)} y={26} fontSize={FS} fill={colors.greenBright} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.4}>ONE EVENT — MAINS + DELAYS FUSED</SvgText>
        </>
      ) : (
        <>
          <Path d={pulse(needMs, 40)} fill={colors.amber} opacity={0.9} />
          <Path d={pulse(setMs, 30)} fill={colors.cyanBright} opacity={0.9} />
          <SvgText x={inside(tx(needMs), 12)} y={14} fontSize={FS} fill={colors.amber} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.4}>MAINS ARRIVE</SvgText>
          <SvgText x={inside(tx(setMs), 13)} y={27} fontSize={FS} fill={colors.cyanBright} fontFamily={fonts.oswaldMedium} textAnchor="middle" letterSpacing={0.4}>DELAYS ARRIVE</SvgText>
          <Line x1={tx(Math.min(needMs, setMs))} y1={33} x2={tx(Math.max(needMs, setMs))} y2={33} stroke={colors.orange} strokeWidth={0.9} />
          <SvgText x={inside((tx(needMs) + tx(setMs)) / 2, apart.length, 5.8)} y={45} fontSize={FS} fill={colors.orange} fontFamily={fonts.mono} textAnchor="middle">{apart}</SvgText>
        </>
      )}
    </Frame>
  );
}

/** The orientation line printed over a diagram or plot — what am I looking at. */
export function Orient({ children }: { children: string }) {
  return <Text style={styles.orient}>{children}</Text>;
}

const styles = StyleSheet.create({
  wrap: { width: '100%' },
  orient: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 17 },
});
