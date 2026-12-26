/**
 * Electronics Workbench lab — the DIGITAL MULTIMETER panel (Lessons 1 to 5,
 * 10, 12, 17 …). A drawn handheld meter at a real handheld's proportion
 * (1 : 1.8), no maker and no logo:
 *
 *   • the display window (a gray-green LCD) with the reading as large as the
 *     window allows (Share Tech Mono, never under 9 pt) and the `sub` line
 *     under it ("DC VOLTS");
 *   • `refused`: dashes and the word REFUSED beside them (the engine refused
 *     the reading, as a real meter shows no number);
 *   • `beep`: a small sounding mark and the word BEEP (no sound is played);
 *   • the selector at `mode` (OFF, V DC, A DC, Ω, BEEP, every position
 *     labeled);
 *   • three jacks A, COM, VΩ: the black lead always in COM, the red lead in
 *     the jack `redJack` names; each lead its own lane to its probe stub,
 *     labeled RED / BLACK in words.
 * Every number is the engine's (engine/meter.ts reads, fmt.ts formats).
 * Static. Layout: geometry.ts meterLayout.
 *
 *   <MeterPanel w={w} h={h} ts={ts} mode="vdc" display={r.display} sub="DC VOLTS" redJack="v_ohm" />
 */
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { Canvas, Circle, Group, Line, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import { INK, mk } from '../../../grounding/art/sharedB/parts';
import { Body, Jacket, Knob, Recess, RoundRecess, Screw } from '../../../grounding/art/sharedB/finish';
import { METER, MIN_PT, STROKE, meterLayout, type LabelBox, type MeterLayout, type MeterMode, type RedJack } from './geometry';
import { PANEL_INK, PanelWords } from './swatches';

export type MeterPanelProps = {
  w: number;
  h: number;
  ts: number;
  mode: MeterMode;
  /** the reading, formatted by the engine ("707.1 mV", "OL"); ignored when refused */
  display: string;
  /** the line under the reading ("DC VOLTS") */
  sub?: string;
  redJack: RedJack;
  refused?: boolean;
  beep?: boolean;
  /** OPTIONAL: the leads leave the panel's top edge at these x (panel px) to probes drawn in the panel above; no probe
   *  stubs and no RED / BLACK words here (geometry.ts MeterOpts.leadsUp). Unset: the meter exactly as before. */
  leadsUp?: { red: number; black: number };
};

function wordColor(l: LabelBox): string {
  switch (l.role) {
    case 'sub':
    case 'beep':
      return PANEL_INK.lcdInk;
    case 'refused':
      return PANEL_INK.lcdRefused;
    case 'leadRed':
      return PANEL_INK.redWord;
    case 'leadBlack':
      return PANEL_INK.blackWord;
    default:
      return PANEL_INK.dialWord;
  }
}

export function MeterPanel({ w, h, ts, mode, display, sub, redJack, refused, beep, leadsUp }: MeterPanelProps) {
  const upRed = leadsUp?.red;
  const upBlack = leadsUp?.black;
  const L = useMemo<MeterLayout>(
    () => meterLayout(w, h, ts, { mode, display, sub, redJack, refused, beep, ...(upRed !== undefined && upBlack !== undefined ? { leadsUp: { red: upRed, black: upBlack } } : {}) }),
    [w, h, ts, mode, display, sub, redJack, refused, beep, upRed, upBlack],
  );
  const { s, body, face, win, dial } = L;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const picked = mode;
  const v = L.value;
  const vfs = Math.max(MIN_PT, v.fs);
  return (
    <View style={{ width: w, height: h }} pointerEvents="none">
      <Canvas style={{ width: w, height: h }}>
        {/* the holster and the face plate */}
        <Body x={body.x} y={body.y} w={body.w} h={body.h} r={METER.BODY_R * s} ramp={PANEL_INK.holster} />
        <RoundedRect x={face.x} y={face.y} width={face.w} height={face.h} r={METER.FACE_R * s}>
          <LinearGradient start={vec(face.x, face.y)} end={vec(face.x + face.w * 0.4, face.y + face.h)} colors={['#30333a', '#24262c', '#1b1c21']} />
        </RoundedRect>
        <RoundedRect x={face.x} y={face.y} width={face.w} height={face.h} r={METER.FACE_R * s} style="stroke" strokeWidth={0.6} color="#0b0c0f" />
        <Screw x={face.x + METER.SCREW_INSET * s} y={face.y + face.h - METER.SCREW_INSET * s} r={Math.max(1, METER.SCREW_R * s)} />
        <Screw x={face.x + face.w - METER.SCREW_INSET * s} y={face.y + face.h - METER.SCREW_INSET * s} r={Math.max(1, METER.SCREW_R * s)} />

        {/* the display window: a recess with the LCD glass in it */}
        <Recess x={win.x - METER.RECESS_GROW * s} y={win.y - METER.RECESS_GROW * s} w={win.w + 2 * METER.RECESS_GROW * s} h={win.h + 2 * METER.RECESS_GROW * s} r={METER.RECESS_R * s} />
        <RoundedRect x={win.x} y={win.y} width={win.w} height={win.h} r={METER.WIN.r * s}>
          <LinearGradient start={vec(win.x, win.y)} end={vec(win.x, win.y + win.h)} colors={[...PANEL_INK.lcd]} />
        </RoundedRect>
        <Line p1={vec(win.x + 3 * s, win.y + 1)} p2={vec(win.x + win.w - 3 * s, win.y + 1)} color="rgba(0,0,0,0.25)" strokeWidth={1} />

        {/* BEEP's sounding mark: a small speaker and two arcs */}
        {L.beepMark ? (
          <Group>
            <Path
              path={mk(
                `M${L.beepMark.x} ${L.beepMark.y + L.beepMark.h * 0.32} h${L.beepMark.w * 0.18} l${L.beepMark.w * 0.22} ${-L.beepMark.h * 0.3} v${L.beepMark.h * 0.96} l${-L.beepMark.w * 0.22} ${-L.beepMark.h * 0.3} h${-L.beepMark.w * 0.18} Z`,
              )}
              color={PANEL_INK.lcdInk}
            />
            {[0.62, 0.9].map((f) => {
              const cx = L.beepMark!.x + L.beepMark!.w * 0.4;
              const cy = L.beepMark!.y + L.beepMark!.h / 2;
              const r = L.beepMark!.w * (f - 0.4);
              return <Path key={f} path={mk(`M${cx + r * Math.cos(-0.9)} ${cy + r * Math.sin(-0.9)} A${r} ${r} 0 0 1 ${cx + r * Math.cos(0.9)} ${cy + r * Math.sin(0.9)}`)} style="stroke" strokeWidth={0.9 * ts} strokeCap="round" color={PANEL_INK.lcdInk} />;
            })}
          </Group>
        ) : null}

        {/* the selector: position dots (the chosen one lit), the knob pointing at it */}
        {dial.dots.map((d) => (
          <Circle key={d.mode} cx={d.x} cy={d.y} r={d.mode === picked ? d.r * 1.5 : d.r} color={d.mode === picked ? PANEL_INK.dialPicked : INK.steel} />
        ))}
        <Circle cx={dial.cx} cy={dial.cy} r={dial.knob * 1.08} color="#111215" />
        <Knob x={dial.cx} y={dial.cy} r={dial.knob} angle={rad(L.pointerDeg)} pointer={PANEL_INK.dialPicked} />
        {/* the pointer drawn bold on top (the knob's own is thin) */}
        <Line
          p1={vec(dial.cx + Math.sin(rad(L.pointerDeg)) * dial.knob * 0.3, dial.cy - Math.cos(rad(L.pointerDeg)) * dial.knob * 0.3)}
          p2={vec(dial.cx + Math.sin(rad(L.pointerDeg)) * dial.knob * 0.92, dial.cy - Math.cos(rad(L.pointerDeg)) * dial.knob * 0.92)}
          color={PANEL_INK.dialPicked}
          strokeWidth={Math.max(1, dial.knob * STROKE.pointer)}
          strokeCap="round"
        />

        {/* the jacks: a ring, the hole */}
        {L.jacks.map((j) => (
          <Group key={j.id}>
            <Circle cx={j.x} cy={j.y} r={j.ring} color={j.id === 'com' ? '#202226' : '#3a1513'} />
            <Circle cx={j.x} cy={j.y} r={j.ring} style="stroke" strokeWidth={0.6} color="#0b0c0f" />
            <RoundRecess cx={j.x} cy={j.y} r={j.hole} />
          </Group>
        ))}

        {/* the leads: each cable in its own lane, its plug's boot over the jack, its probe stub */}
        {L.leads.map((ld) => {
          const ink = ld.color === 'red' ? PANEL_INK.red : PANEL_INK.black;
          const j = ld.pts[0];
          const st = ld.stub;
          return (
            <Group key={ld.color}>
              <Jacket d={ld.d} w={L.cableW} ink={ink} />
              <Circle cx={j.x} cy={j.y} r={L.plugR} color={ink.base} />
              <Circle cx={j.x - L.plugR * 0.3} cy={j.y - L.plugR * 0.3} r={L.plugR * 0.45} color={ink.lite} opacity={0.35} />
              <Circle cx={j.x} cy={j.y} r={L.plugR} style="stroke" strokeWidth={0.7} color={ink.edge} />
              {/* the probe: a molded handle, a finger guard, the metal tip (none with leadsUp: the probes are drawn above) */}
              {L.leadsUp ? null : (
              <Group>
              <RoundedRect x={st.x} y={st.y} width={st.w * METER.PROBE.handle} height={st.h} r={st.h / 2}>
                <LinearGradient start={vec(st.x, st.y)} end={vec(st.x, st.y + st.h)} colors={[ink.lite, ink.base, ink.edge]} />
              </RoundedRect>
              <RoundedRect x={st.x + st.w * METER.PROBE.guardAt} y={st.y - st.h * 0.2} width={st.h * METER.PROBE.guardW} height={st.h * METER.PROBE.guardH} r={st.h * 0.2} color={ink.base} />
              <RoundedRect x={st.x + st.w * METER.PROBE.guardAt} y={st.y - st.h * 0.2} width={st.h * METER.PROBE.guardW} height={st.h * METER.PROBE.guardH} r={st.h * 0.2} style="stroke" strokeWidth={0.5} color={ink.edge} />
              <Line p1={vec(st.x + st.w * METER.PROBE.guardAt + st.h * METER.PROBE.guardW, st.y + st.h / 2)} p2={vec(ld.tip.x, ld.tip.y)} color="#c8ccd4" strokeWidth={Math.max(1, st.h * 0.22)} strokeCap="round" />
              </Group>
              )}
            </Group>
          );
        })}
      </Canvas>

      {/* the reading: as large as the window allows, right-aligned on the LCD (fitValue: one line, never under 9 pt) */}
      {v.text ? (
        <Text allowFontScaling={false}
          {...fitValue(vfs)}
          style={{
            position: 'absolute',
            left: v.box.x + v.box.w - Math.max(v.box.w, 1) - v.fs,
            top: v.box.y,
            width: Math.max(v.box.w, 1) + v.fs,
            textAlign: 'right',
            color: refused ? PANEL_INK.lcdRefused : PANEL_INK.lcdInk,
            fontFamily: fonts.mono,
            fontSize: vfs,
            lineHeight: Math.max(v.box.h, vfs * 1.12),
          }}
        >
          {v.text}
        </Text>
      ) : null}
      <PanelWords labels={L.labels} color={wordColor} />
    </View>
  );
}
