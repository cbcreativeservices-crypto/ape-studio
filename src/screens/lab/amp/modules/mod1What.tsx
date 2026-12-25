/**
 * Module 1 — What an Amplifier Actually Does (spec Part 2 §2).
 * Predict → adjust → observe → explain: the input steers, the supply pays.
 *
 * RACK (2026-09-30): ONE rack step. The rig (input / output against the
 * rails) is pinned on the glass, INPUT LEVEL rides the lane, the supply /
 * heat / efficiency / load numbers print on the bezel. The signal-path
 * diagram, the prediction, the explanation, the formulas and the applied
 * comparison are the reading in the well.
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Svg, { G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { colors, fonts } from '../../../../theme/tokens';
import {
  sineCycle, amplify, isClipping, cycleRms, simulateLinearClass, sineVrms, resistivePower,
} from '../../../../features/amp/ampModel';
import { rigStatusBezel, type RigPicture } from '../AmpRig';
import { faderParam } from '../AmpRack';
import { AmpModuleSteps } from '../steps';
import { SpeakerCabinet } from '../ampSymbols';
import { DBU_REF_V } from '../../calc/calcUnits';
import {
  AMP_COLORS, Body, BoxLabel, Card, ControlSlider, DIAGRAM_FONT, FaultBanner, FigureDock, FormulaCard, HonestyBadge, LearnMore, SectionTitle, SegRow,
} from '../kit';

const GAIN = 1.5;
const RAIL = 1.0;
/** Pro nominal line level (dBu) for the applied comparison. */
const LINE_NOMINAL_DBU = 4;

/** Drawing units (legibility pass 2026-09-25: every label ≥ DIAGRAM_FONT,
 *  the SVG drawn at the width ExpandableFigure hands it, height = w / aspect). */
const PATH_W = 360;
const PATH_H = 92;

/** Input → Input Stage → Voltage Gain → Driver/Output → Load, supply below. */
function SignalPathDiagram({ level, clipping, width, height }: { level: number; clipping: boolean; width: number; height: number }) {
  const boxes: string[][] = [['INPUT'], ['INPUT STAGE'], ['VOLT. GAIN'], ['DRIVER /', 'OUTPUT'], ['LOAD']];
  const bw = 66, gap = 6, x0 = 3, y = 6, bh = 34;
  const centre = (i: number) => x0 + i * (bw + gap) + bw / 2;
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width} height={height} viewBox={`0 0 ${PATH_W} ${PATH_H}`}>
      {boxes.map((b, i) => {
        const x = x0 + i * (bw + gap);
        const isLoad = i === 4;
        return (
          <G key={b.join(' ')}>
            {isLoad ? (
              // The load is a loudspeaker, drawn (round 3), not a box.
              <>
                <SpeakerCabinet cx={x + bw / 2} y={2} h={38} color={AMP_COLORS.output} />
                <SvgText x={x + bw / 2} y={54} fontSize={DIAGRAM_FONT} fill={AMP_COLORS.output} textAnchor="middle" fontFamily={fonts.oswaldMedium}>LOAD</SvgText>
              </>
            ) : (
              <>
                <Rect x={x} y={y} width={bw} height={bh} rx={5} fill="#151518" stroke={colors.steelBorder} strokeWidth={1} />
                <BoxLabel x={x + bw / 2} y={y + bh / 2 + 4} lines={b} fill={colors.textSecondary} />
              </>
            )}
            {i < 4 ? <Path d={`M${x + bw + 1} ${y + bh / 2} l${gap - 2} 0`} stroke={i === 0 ? AMP_COLORS.input : AMP_COLORS.output} strokeWidth={1.5} /> : null}
          </G>
        );
      })}
      {/* power supply feeding the gain and output stages */}
      <Rect x={130} y={58} width={150} height={28} rx={5} fill="#1f1a0e" stroke={AMP_COLORS.supply} strokeWidth={1} />
      <SvgText x={205} y={76} fontSize={DIAGRAM_FONT} fill={AMP_COLORS.supply} textAnchor="middle" fontFamily={fonts.oswaldMedium}>POWER SUPPLY  (+rail / −rail)</SvgText>
      <Line x1={centre(2)} y1={58} x2={centre(2)} y2={y + bh + 1} stroke={AMP_COLORS.supply} strokeWidth={1.5} strokeDasharray="3,2" />
      <Line x1={centre(3)} y1={58} x2={centre(3)} y2={y + bh + 1} stroke={AMP_COLORS.supply} strokeWidth={1.5} strokeDasharray="3,2" />
      <SvgText x={PATH_W - 4} y={76} fontSize={DIAGRAM_FONT} fill={clipping ? colors.red : colors.textMuted} textAnchor="end" fontFamily={fonts.barlowMedium}>
        {clipping ? 'LIMIT REACHED' : `${Math.round(level * 100)}% drive`}
      </SvgText>
    </Svg>
  );
}

/** Module 1's status readouts besides OUTPUT (AMPL-02/06): the supply only. */
export const MOD1_BEZEL: ('supply' | 'heat' | 'eff' | 'load')[] = ['supply'];

export function Mod1What() {
  const [level, setLevel] = useState(0.4);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [compare, setCompare] = useState<'line' | 'amp'>('amp');

  const sim = useMemo(() => {
    const input = sineCycle(level);
    const output = amplify(input, GAIN, RAIL);
    const clipping = isClipping(input, GAIN, RAIL);
    const outRms = cycleRms(output);
    const cls = simulateLinearClass('AB', Math.min(1, level * GAIN), 0.5);
    return {
      input, output, clipping, outRms,
      supplyFlow: Math.min(1, 0.06 + outRms * 1.2),
      heat: Math.min(1, 0.12 + outRms * 0.7 + (clipping ? 0.15 : 0)),
      eff: cls.efficiencyPct,
    };
  }, [level]);

  const limitLevel = RAIL / GAIN; // 0.667
  const crossed = level > limitLevel;

  // Applied comparison: line out vs power amp into an 8 Ω resistive teaching load.
  // R3-AM-01 (wiring round 3): pro nominal line level is +4 dBu, computed
  // from the one shared dBu reference (≈ 1.23 V rms), never a hard-coded volt.
  const lineVrms = Math.pow(10, LINE_NOMINAL_DBU / 20) * DBU_REF_V;
  const linePower = resistivePower(lineVrms, 8)!; // ≈ 0.19 W into 8 Ω
  const ampVrms = sineVrms(20)!; // 20 V peak from the amplifier
  const ampPower = resistivePower(ampVrms, 8)!; // 25 W

  // The signal-path figure's control for ITS full-screen dock (the same level
  // the lane sets) — docked under the figure there, never drawn on the page.
  const levelSlider = (
    <ControlSlider level label="LEVEL · input level" value={level} min={0} max={1} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={setLevel} />
  );

  const pic: RigPicture = {
    input: sim.input,
    output: sim.output,
    clipAt: RAIL,
    supplyFlow: sim.supplyFlow,
    heat: sim.heat,
    efficiencyPct: sim.eff,
    speaker: true,
    faulted: sim.clipping,
    a11ySummary: sim.clipping
      ? `Input ${Math.round(level * 100)} percent. Output is clipping at the supply rails. Supply draw and heat are high.`
      : `Input ${Math.round(level * 100)} percent. Output is clean and follows the input at ${GAIN} times its size. Supply draw rises with output.`,
  };

  return (
    <AmpModuleSteps
      steps={[
        {
          key: 'rig',
          title: 'The rig',
          kind: 'rack',
          rack: {
            rig: pic,
            // AMPL-02 + AMPL-06 (owner 2026-11-15: "build waves 1 thru 3"): only the
            // readouts this lesson uses, OUTPUT (clean or clip) and SUPPLY (the
            // supply pays). HEAT, EFFIC. and LOAD come in later modules.
            bezel: [
              { k: 'OUTPUT', v: sim.clipping ? 'CLIP' : 'CLEAN', tint: sim.clipping ? colors.red : colors.green },
              ...rigStatusBezel(pic, MOD1_BEZEL),
            ],
            params: [
              faderParam({ id: 'level', label: 'LEVEL', value: level, min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%`, onChange: setLevel, level: true }),
            ],
            initialParam: 'level',
          },
          well: (
            <>
              {/* AMPL-06: the guess-first prompt is the first thing in the well;
                  the steer-and-pay paragraph follows it. */}
              <SectionTitle>PREDICT, THEN TRY</SectionTitle>
              <Body>The output can only swing as far as the supply rails: the highest and lowest voltages the power supply provides. What happens when you push the input past that point? Pick one, then raise LEVEL with the fader below the display.</Body>
              <SegRow<string>
                options={[
                  { key: 'grow', label: 'Output keeps growing' },
                  { key: 'flat', label: 'Peaks flatten at the rails' },
                  { key: 'quiet', label: 'Input gets quieter' },
                ]}
                value={prediction ?? ''}
                onChange={setPrediction}
              />

              <Body>
                An amplifier does not enlarge the input signal, and it does not create energy. The input
                signal <Text style={{ color: AMP_COLORS.input }}>steers</Text>; the power supply{' '}
                <Text style={{ color: AMP_COLORS.supply }}>pays</Text>; the output stage hands that energy
                to the load in the shape the input asked for. The amplifier’s voltage gain is how many times bigger the output is than the input: the output
                volts divided by the input volts.
              </Body>

              <FaultBanner primary={sim.clipping ? 'output-clipping' : null} />

              {crossed ? (
                <Card tone="accent">
                  <Text style={styles.explainTitle}>WHAT HAPPENED</Text>
                  <Body>
                    {/* NEW COPY: the card now appears whether or not a prediction was
                        made (it used to stay hidden if the learner skipped the
                        prediction — the explanation is the lesson, the prediction is
                        the hook) and the heat sentence no longer asserts a mechanism
                        the model does not carry. */}
                    {prediction === 'flat'
                      ? 'You called it. '
                      : prediction === 'grow'
                        ? 'Not this time — nothing lets the output exceed its rails. '
                        : prediction === 'quiet'
                          ? 'The input is unaffected — the limit is at the OUTPUT. '
                          : 'You skipped the prediction. Make one next time: guessing first helps you remember the answer. '}
                    Past about {Math.round(limitLevel * 100)}% input, the requested output ({GAIN}× the input) exceeds the
                    rail limit (±{RAIL} on this lab’s scale), so the peaks flatten. The output stopped following the input the moment the supply
                    could not deliver more voltage. Supply draw is now at its ceiling, and the flattened peaks carry
                    harmonic energy the original signal never had.
                  </Body>
                </Card>
              ) : null}

              <Card>
                <HonestyBadge label="Functional path — conceptual" />
                <ExpandableFigure
                  aspect={PATH_W / PATH_H}
                  title="SIGNAL PATH"
                  badge="Functional path — conceptual"
                  controls={<FigureDock>{levelSlider}</FigureDock>}
                  render={(w, h) => <SignalPathDiagram width={w} height={h} level={level} clipping={sim.clipping} />}
                />
              </Card>

              <SectionTitle>APPLIED COMPARISON</SectionTitle>
              <SegRow<'line' | 'amp'>
                options={[
                  { key: 'line', label: 'Line out → speaker' },
                  { key: 'amp', label: 'Line out → power amp → speaker' },
                ]}
                value={compare}
                onChange={setCompare}
              />
              <Card>
                <HonestyBadge label="8 Ω resistive teaching example — real speakers are reactive" />
                {compare === 'line' ? (
                  <>
                    <Text style={styles.compareBig}>≈ {linePower.toFixed(2)} W</Text>
                    <Body>
                      A pro line output sits at a nominal +{LINE_NOMINAL_DBU} dBu, about {lineVrms.toFixed(2)} V rms (its peaks can swing
                      much higher), and it is built to feed high-impedance inputs with almost no current.
                      Into an 8 Ω speaker that is a fraction of a watt — and in practice the output stage cannot even
                      source that current cleanly. The cone barely moves.
                    </Body>
                  </>
                ) : (
                  <>
                    <Text style={styles.compareBig}>≈ {ampPower.toFixed(0)} W</Text>
                    <Body>
                      The power amplifier takes the same line signal and, using its supply, swings 20 V peak with amps of
                      current behind it: about {ampPower.toFixed(0)} W. Same shape as the input; the energy came from the rails.
                    </Body>
                  </>
                )}
              </Card>

              {/* AMPL-01 (owner 2026-11-15: "build waves 1 thru 3"): the formulas
                  live here, one tap away, not in the main card. */}
              <LearnMore>
                <FormulaCard
                  title="Three kinds of gain"
                  lines={['Voltage gain   Av = Vout / Vin', 'Current gain   Ai = Iout / Iin', 'Power gain     Ap = Pout / Pin']}
                  note="In decibels: voltage/current gain use 20·log10(ratio); power gain uses 10·log10(ratio). A power amplifier delivers current gain and power gain as well as voltage gain."
                />
                <Body>
                  The watts above, worked out (8 Ω resistive teaching load): P = Vrms²/R. Line out: {lineVrms.toFixed(2)}² ÷ 8 ≈{' '}
                  {linePower.toFixed(3)} W. Power amp: {ampVrms.toFixed(1)}² ÷ 8 = {ampPower.toFixed(0)} W.
                </Body>
                <Body>
                  Voltage gain alone does not mean more power: a step-up transformer gives voltage gain
                  while its available current drops. Real amplification means the output can deliver MORE power than the
                  input carried — and that extra power has exactly one source, the supply.
                </Body>
                <Body>
                  Gain in decibels: Av = 100 is 40 dB (20·log10 100). Ap = 100 is 20 dB (10·log10 100). The two dB
                  formulas agree only when input and output impedances match.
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
  explainTitle: { color: colors.green, fontFamily: fonts.oswaldMedium, fontSize: 11, letterSpacing: 2 },
  compareBig: { color: colors.textPrimary, fontFamily: fonts.oswaldSemiBold, fontSize: 24 },
});
