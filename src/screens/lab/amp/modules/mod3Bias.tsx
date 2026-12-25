/**
 * Module 3 — Bias, Conduction, and Push-Pull (spec Part 2 §4): operating
 * point, conduction angle, device handoff, and the crossover-notch task.
 *
 * RACK (2026-09-30): THREE rack steps in the spec's order — BIAS (the
 * single-device rig, BIAS on the lane), CONDUCTION ANGLE (the angle on the
 * lane, snapped to 360 / 270 / 180 / 90), PUSH-PULL (the handoff rig, the
 * output-stage BIAS on the lane, the zero-crossing zoom in the well).
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Svg, { Line, Polyline, Rect } from 'react-native-svg';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { colors, fonts } from '../../../../theme/tokens';
import {
  simulateSingleDeviceBias, conductionCurrent, simulateLinearClass, sineCycle, WAVE_N,
} from '../../../../features/amp/ampModel';
import { rigStatusBezel, type RigPicture } from '../AmpRig';
import { faderParam, optionsParam } from '../AmpRack';
import { AmpModuleSteps } from '../steps';
import { AMP_COLORS, Body, Card, ControlSlider, FigureDock, HonestyBadge, LearnMore, SectionTitle } from '../kit';

/** The zoom's drawing units — its ExpandableFigure aspect is ZOOM_W / ZOOM_H. */
export const ZOOM_W = 340;
export const ZOOM_H = 110;

/** Magnified view around the zero crossing of one output cycle (shared with
 *  Module 4). Drawn at (width, height) = the box ExpandableFigure hands it,
 *  which has the viewBox's ratio, so "none" stretches nothing. */
export function CrossoverZoom({ out, width, height }: { out: Float32Array; width: number; height: number }) {
  const W = ZOOM_W, H = ZOOM_H;
  const span = 22; // samples each side of the crossing at n/2
  const c = WAVE_N / 2;
  const pts: string[] = [];
  for (let i = c - span; i <= c + span; i++) {
    const x = ((i - (c - span)) / (2 * span)) * W;
    const y = H / 2 - out[i] * (H / 2 - 6) * 3.2; // ×3.2 magnification
    pts.push(`${x.toFixed(1)},${Math.max(4, Math.min(H - 4, y)).toFixed(1)}`);
  }
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width} height={height} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <Rect x={0} y={0} width={W} height={H} fill="#0a0a0c" />
      <Line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="rgba(255,255,255,0.12)" />
      <Line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="rgba(255,255,255,0.08)" strokeDasharray="3,3" />
      <Polyline points={pts.join(' ')} fill="none" stroke={AMP_COLORS.output} strokeWidth={2.2} />
    </Svg>
  );
}

export function Mod3Bias() {
  const [bias, setBias] = useState(0.5);
  const [angle, setAngle] = useState(360);
  const [ppBias, setPpBias] = useState(0.1);

  const single = useMemo(() => simulateSingleDeviceBias(1, bias), [bias]);
  const cond = useMemo(() => conductionCurrent(angle), [angle]);
  const audio = useMemo(() => sineCycle(1), []);
  const smallAudio = useMemo(() => sineCycle(0.5), []);
  const noNeg = useMemo(() => new Float32Array(WAVE_N), []);
  const singleDevices = useMemo(() => ({ iPos: single.iDev, iNeg: noNeg }), [single, noNeg]);
  const condDevices = useMemo(() => ({ iPos: cond.iDev, iNeg: noNeg }), [cond, noNeg]);
  const pp = useMemo(() => simulateLinearClass('AB', 1, ppBias), [ppBias]);

  const taskSolved = !pp.crossoverNotch && pp.idleCurrent <= 0.08;
  const tooHot = pp.idleCurrent > 0.08;
  // IDLE shows one decimal so the readout agrees with the 0.08 test above:
  // at BIAS 84% idle is 8.064%, which a whole-number readout showed as "8%"
  // beside OVERBIAS (BIAS snaps to 1% steps, so 8.0% is always within the limit).
  const idlePct = (pp.idleCurrent * 100).toFixed(1);

  // The live region tags: under the display on the page (in the well).
  const singleRead = (
    <Text style={[styles.regionTag, { color: single.region === 'linear' ? colors.green : colors.gold }]}>
      {single.region === 'cutoff' ? 'TOO LITTLE BIAS' : single.region === 'saturation' ? 'EXCESSIVE BIAS' : 'APPROPRIATE LINEAR BIAS'}
    </Text>
  );
  const ppRead = (
    <Text style={[styles.regionTag, { color: taskSolved ? colors.green : tooHot ? colors.gold : colors.red }]}>
      {taskSolved
        ? '✓ CLEAN HANDOFF, MODEST IDLE CURRENT'
        : tooHot
          ? 'CLEAN — BUT INTO THE EXCESSIVE-HEAT REGION'
          : 'CROSSOVER NOTCH PRESENT'}
      {` · idle ${idlePct}%`}
    </Text>
  );
  // The zoom figure's control for ITS full-screen dock — the same bias the
  // lane sets; docked under the zoom there, never drawn on the page.
  const ppBiasSlider = <ControlSlider label="BIAS · output-stage overlap" value={ppBias} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={setPpBias} />;

  const singlePic: RigPicture = {
    input: smallAudio,
    devices: singleDevices,
    // One device, 0..1 of full conduction: full scale ≈ 1 so the operating
    // point, its swing and the clip at cutoff / saturation can be SEEN
    // (at the 2.1 default the trace sat near-flat in the top half).
    deviceYMax: 1.05,
    output: single.out,
    supplyFlow: Math.min(1, single.idleCurrent * 0.9 + 0.1),
    heat: single.heat,
    deviceTitle: 'DEVICE CURRENT (gold) — from 0 to full conduction',
    a11ySummary: `Bias ${Math.round(bias * 100)} percent: ${single.region} region. Output is ${single.distorted ? 'distorted — part of the swing is lost' : 'clean'}. Relative idle heat ${Math.round(single.heat * 100)} percent.`,
  };
  const condPic: RigPicture = {
    input: audio,
    devices: condDevices,
    supplyFlow: angle / 360,
    heat: 0.15 + (angle / 360) * 0.5,
    deviceTitle: `DEVICE CURRENT — conducts for ${angle}° of the cycle`,
    a11ySummary: `Conduction angle ${angle} degrees: the device passes current for ${angle} degrees of each 360 degree cycle.`,
  };
  const ppPic: RigPicture = {
    input: audio,
    devices: { iPos: pp.iPos, iNeg: pp.iNeg },
    output: pp.out,
    supplyFlow: 0.5 + pp.idleCurrent * 3,
    heat: pp.heat,
    a11ySummary: `Push-pull bias ${Math.round(ppBias * 100)} percent. ${pp.crossoverNotch ? 'A crossover notch is visible at zero crossing.' : 'The handoff is clean.'} Relative idle current ${idlePct} percent, relative heat ${Math.round(pp.heat * 100)} percent.`,
  };

  return (
    <AmpModuleSteps
      steps={[
        {
          key: 'bias',
          title: 'Bias',
          kind: 'rack',
          rack: {
            rig: singlePic,
            bezel: [
              { k: 'REGION', v: single.region === 'cutoff' ? 'CUTOFF' : single.region === 'saturation' ? 'SATUR.' : 'LINEAR', tint: single.region === 'linear' ? colors.green : colors.gold },
              { k: 'IDLE', v: `${Math.round(single.idleCurrent * 100)}%`, tint: AMP_COLORS.pos, caption: 'at rest' },
              ...rigStatusBezel(singlePic, ['supply', 'heat']),
            ],
            params: [faderParam({ id: 'bias', label: 'BIAS', value: bias, min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%`, onChange: setBias })],
            initialParam: 'bias',
          },
          well: (
            <>
              <Body>
                Before the amplifier classes make sense, you need three ideas: where a device is <Text style={{ color: colors.gold }}>biased</Text> to
                sit (how much current it passes with no signal), how much of the cycle it <Text style={{ color: colors.gold }}>conducts</Text>, and what happens when two devices{' '}
                <Text style={{ color: colors.gold }}>hand off</Text> the waveform to each other.
              </Body>

              <SectionTitle>1 · BIAS — THE OPERATING POINT</SectionTitle>
              <Card tone="accent">
                {singleRead}
                <Body>
                  {single.region === 'cutoff'
                    ? 'The operating point sits near cutoff: the negative half of the swing would need less than zero current, so some or all of it is cut off. Idle current and heat are low — but the waveform is missing a piece.'
                    : single.region === 'saturation'
                      ? 'The operating point sits near full conduction: the positive half runs out of room and flattens. Idle current and heat are high even before any signal.'
                      : 'The device idles in the middle of its range, so the whole swing fits. It draws a steady idle current and runs hottest with no signal — this is the trade Class A makes on purpose.'}
                </Body>
                <Text style={styles.note}>No single bias value suits every amplifier — the right point depends on the device, the circuit, and the class of operation.</Text>
              </Card>
            </>
          ),
        },
        {
          key: 'angle',
          title: 'Conduction angle',
          kind: 'rack',
          rack: {
            rig: condPic,
            bezel: [
              { k: 'ANGLE', v: `${angle}°`, tint: AMP_COLORS.pos },
              { k: 'CLASS', v: angle === 360 ? 'A' : angle === 180 ? 'B' : angle === 270 ? 'AB' : 'C', tint: colors.textSecondary },
              ...rigStatusBezel(condPic, ['supply', 'heat']),
            ],
            // The four taught angles, so the explanation below always
            // describes the picture on the glass. An options key, not a fader
            // (slider pass 2026-10-14): four values on a lane gave the two
            // ends half the travel of the middle two.
            params: [
              optionsParam<number>({
                id: 'angle',
                label: 'ANGLE',
                value: angle,
                options: [
                  // One-line meanings (SH-76, owner 2026-11-15: "build waves 1 thru 3").
                  { key: 90, label: '90° · C', short: '90°', blurb: 'On for a quarter of each cycle: short pulses, the least energy drawn.' },
                  { key: 180, label: '180° · B', short: '180°', blurb: 'On for half of each cycle; a second device has to carry the other half.' },
                  { key: 270, label: '270° · AB', short: '270°', blurb: 'On for more than half the cycle, so two devices overlap around the handoff.' },
                  { key: 360, label: '360° · A', short: '360°', blurb: 'On for the whole cycle: never switches off, the most energy drawn.' },
                ],
                onChange: setAngle,
              }),
            ],
            initialParam: 'angle',
          },
          well: (
            <>
              <SectionTitle>2 · CONDUCTION ANGLE</SectionTitle>
              <Body>One full sine cycle is 360°. For how much of it does the device actually pass current?</Body>
              <Card>
                <Body>
                  {angle === 360
                    ? '360° — the device never switches off. Full-cycle conduction is the Class A arrangement: there is no handoff at all, and it makes the most heat when idle.'
                    : angle === 180
                      ? '180° — the device carries only the positive half. On its own that is half a waveform; add a second device for the negative half and you have Class B push-pull.'
                      : angle === 270
                        ? 'Between 180° and 360° — the device conducts past the zero crossing into the other half. Two devices like this OVERLAP: the Class AB arrangement.'
                        : 'Under 180° — short pulses near the peak only. On its own this cannot reproduce audio; Class C relies on a tuned circuit to ring between pulses.'}
                </Body>
                <Text style={styles.note}>Class D is not described by conduction angle — it switches; Module 5 covers it on its own terms.</Text>
              </Card>
            </>
          ),
        },
        {
          key: 'pushpull',
          title: 'Push-pull',
          kind: 'rack',
          rack: {
            rig: ppPic,
            bezel: [
              // OVERBIAS, not HOT: the handoff IS clean there — the stage is
              // over-biased, and the HEAT cell beside it already says hot.
              { k: 'HANDOFF', v: taskSolved ? 'CLEAN' : tooHot ? 'OVERBIAS' : 'NOTCH', tint: taskSolved ? colors.green : tooHot ? colors.gold : colors.red },
              { k: 'IDLE', v: `${idlePct}%`, tint: tooHot ? colors.gold : AMP_COLORS.pos, caption: 'at rest' },
              ...rigStatusBezel(ppPic, ['supply', 'heat']),
            ],
            params: [faderParam({ id: 'ppbias', label: 'BIAS', value: ppBias, min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%`, onChange: setPpBias })],
            initialParam: 'ppbias',
          },
          well: (
            <>
              <SectionTitle>3 · PUSH-PULL AND THE HANDOFF</SectionTitle>
              <Body>
                Two complementary devices share the work: one drives the <Text style={{ color: AMP_COLORS.pos }}>positive</Text> direction,
                the other the <Text style={{ color: AMP_COLORS.neg }}>negative</Text>. Their currents combine across the load. Watch the
                zero crossing, where one device stops and the other starts. That is where problems show up.
              </Body>
              <Text style={styles.task}>YOUR TASK: raise the bias until the notch is gone — but stop before the excessive-heat region (keep IDLE at 8% or less).</Text>
              <Card>
                <HonestyBadge label="Zero-crossing zoom · ×3.2 vertical magnification" />
                <ExpandableFigure
                  aspect={ZOOM_W / ZOOM_H}
                  title="ZERO CROSS"
                  badge="Zero-crossing zoom · ×3.2 vertical magnification"
                  controls={<FigureDock>{ppRead}{ppBiasSlider}</FigureDock>}
                  render={(w, h) => <CrossoverZoom width={w} height={h} out={pp.out} />}
                />
                {ppRead}
                <Body>
                  {taskSolved
                    ? `Just enough overlap: both devices conduct around zero, the notch is gone, and the relative idle current stays at ${idlePct}%. This is the Class AB sweet spot.`
                    : tooHot
                      ? `The notch is gone, but the relative idle current is ${idlePct}% — extra overlap now adds nothing except heat. Lower the bias until IDLE is 8% or less, but not so far that the notch comes back.`
                      : 'Insufficient bias: each device waits for the signal to climb past its threshold, so neither device conducts around zero. That gap is crossover distortion. It is easiest to hear at LOW levels, where it is a large part of the signal.'}
                </Body>
              </Card>

              <LearnMore>
                <Body>
                  Crossover distortion is easier to miss than clipping. Clipping gets worse as the level goes up, but the notch stays the same size, so it matters most when the music is quiet. The bias point drifts as the devices heat up, which is why real output stages use bias-tracking components mounted on the heatsink.
                </Body>
              </LearnMore>
            </>
          ),
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  regionTag: { fontFamily: fonts.oswaldMedium, fontSize: 12, letterSpacing: 1.5 },
  note: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12, lineHeight: 16 },
  task: { color: colors.cyanBright, fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 18 },
});
