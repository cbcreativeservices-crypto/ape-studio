/**
 * Module 6 — Power Supplies, Limits, and Clipping (spec Part 2 §7): linear
 * vs switch-mode supply views, then the rail-limit rig where voltage
 * clipping, current limiting, supply sag and overcurrent protection are
 * computed separately (ampModel.simulateRailLimits — unit-tested) and drawn
 * distinctly.
 *
 * RACK (2026-09-30): ONE rack step. The rail-limit rig is pinned on the
 * glass; LEVEL rides the lane, RAIL is a second fader, LOAD and SUPPLY are
 * sticky trays (every one of them moves the rails, the ceiling or the sag on
 * the glass). The state word and the four numbers print on the bezel; the
 * supply-chain diagram (it follows the SUPPLY choice), the readout card, the
 * formulas and the safety list are the reading in the well.
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G, Line, Rect } from 'react-native-svg';
import { ExpandableFigure } from '../../kit/ExpandableFigure';
import { colors, fonts } from '../../../../theme/tokens';
import { simulateRailLimits, RAIL_V_FULL, RAIL_I_LIMIT, RAIL_I_PROTECT } from '../../../../features/amp/ampModel';
import { MISCONCEPTIONS, SAFETY_POINTS } from '../../../../features/amp/ampContent';
import type { RigPicture } from '../AmpRig';
import { faderParam, optionsParam } from '../AmpRack';
import { AmpModuleSteps } from '../steps';
import { AMP_COLORS, Body, BoxLabel, Card, FaultBanner, FigureDock, FormulaCard, HonestyBadge, LearnMore, MisconceptionCard, SectionTitle, SegRow } from '../kit';

/** Drawing units (legibility pass 2026-09-25: labels ≥ DIAGRAM_FONT, the SVG
 *  drawn at the width ExpandableFigure hands it, height = w / aspect). */
const CHAIN_W = 360;
const CHAIN_H = 52;

function ChainDiagram({ kind, width, height }: { kind: 'linear' | 'smps'; width: number; height: number }) {
  // Six boxes across 360 units leave 54 each — the longer names take two lines.
  const boxes: string[][] =
    kind === 'linear'
      ? [['AC IN'], ['TRANSFORMER'], ['RECTIFIER'], ['RESERVOIR'], ['DC RAILS']]
      : [['AC IN'], ['INPUT', 'CONV.'], ['HF', 'SWITCH'], ['HF', 'XFMR'], ['RECT. /', 'REG.'], ['DC RAILS']];
  const n = boxes.length;
  const gap = 6;
  const bw = (CHAIN_W - 6 - gap * (n - 1)) / n;
  const y = 8, bh = 36;
  return (
    <Svg accessibilityElementsHidden importantForAccessibility="no-hide-descendants" width={width} height={height} viewBox={`0 0 ${CHAIN_W} ${CHAIN_H}`}>
      {boxes.map((b, i) => {
        const x = 3 + i * (bw + gap);
        const last = i === n - 1;
        return (
          <G key={b.join(' ')}>
            <Rect x={x} y={y} width={bw} height={bh} rx={5} fill={last ? '#1f1a0e' : '#151518'} stroke={last ? AMP_COLORS.supply : colors.steelBorder} />
            <BoxLabel x={x + bw / 2} y={y + bh / 2 + 4} lines={b} fill={last ? AMP_COLORS.supply : colors.textSecondary} />
            {!last ? <Line x1={x + bw + 1} y1={y + bh / 2} x2={x + bw + gap - 1} y2={y + bh / 2} stroke={AMP_COLORS.supply} strokeWidth={1.5} /> : null}
          </G>
        );
      })}
    </Svg>
  );
}

const STATE_LABEL = {
  clean: 'CLEAN',
  'current-limit': 'CURRENT LIMITING',
  'voltage-clip': 'VOLTAGE CLIPPING (rails)',
  protect: 'PROTECT — OVERCURRENT (output muted)',
} as const;

/** The state word at bezel width (a cropped readout is a wrong readout). */
const STATE_SHORT = {
  clean: 'CLEAN',
  'current-limit': 'I-LIMIT',
  'voltage-clip': 'V-CLIP',
  protect: 'PROTECT',
} as const;

/** Module 6's plain line before the formulas (AMPL-01). */
export const MOD6_LOAD_PLAIN =
  'Halve the load’s impedance and the same voltage pulls twice the current. That is why a 2 Ω load reaches a limit before an 8 Ω load does.';

export function Mod6Supply() {
  const [supply, setSupply] = useState<'linear' | 'smps'>('linear');
  const [drive, setDrive] = useState(0.5);
  const [rail, setRail] = useState(1);
  const [loadZ, setLoadZ] = useState<8 | 4 | 2>(8);

  const sim = useMemo(() => simulateRailLimits(drive, rail, loadZ, supply), [drive, rail, loadZ, supply]);
  const state = STATE_LABEL[sim.state];
  const stateColor = sim.state === 'clean' ? colors.green : sim.state === 'current-limit' ? colors.gold : colors.red;
  const sagged = sim.sagV > 0.5;
  const ceiling = useMemo(() => new Float32Array(sim.out.length).fill(sim.iLimitNorm), [sim.out.length, sim.iLimitNorm]);

  // The chain figure's control for ITS full-screen dock — the same supply
  // choice the dock tray makes; docked under the figure there.
  const supplySeg = (
    <SegRow<'linear' | 'smps'>
      options={[
        { key: 'linear', label: 'Linear supply' },
        { key: 'smps', label: 'Switch-mode supply' },
      ]}
      value={supply}
      onChange={setSupply}
    />
  );
  // The state word + the four numbers, on the page under the display.
  const stateRead = (
    <Text style={[styles.state, { color: stateColor }]} numberOfLines={2}>
      {`${state} · rails ±${sim.railEff.toFixed(0)} V · ${sim.vrms.toFixed(1)} Vrms · ${sim.irms.toFixed(1)} A · ${sim.p.toFixed(0)} W`}
    </Text>
  );

  const pic: RigPicture = {
    input: sim.input,
    output: sim.out,
    clipAt: sim.clipAtNorm,
    nominalRailAt: sagged ? sim.nominalNorm : undefined,
    extraOut:
      sim.state === 'current-limit'
        ? [{ data: ceiling, color: colors.gold, dash: '2,3', width: 1, label: 'current-limit ceiling (below the rails)' }]
        : undefined,
    supplyFlow: sim.supplyFlow,
    heat: sim.heat,
    speaker: true,
    faulted: sim.primary != null,
    a11ySummary: `Rails ±${Math.round(sim.railNominal)} volts nominal${sagged ? (sim.state === 'protect' ? `, which would sag to ±${Math.round(sim.railEff)} volts at the current the load asked for` : `, sagging to ±${Math.round(sim.railEff)} volts under load`) : ''}. State: ${state}. ${sim.state === 'protect' ? `Output muted; the load demanded ${sim.iDemand.toFixed(1)} amps rms into ${loadZ} ohms.` : `Output ${sim.vrms.toFixed(1)} volts rms, ${sim.irms.toFixed(1)} amps rms into ${loadZ} ohms, ${sim.p.toFixed(0)} watts.`}`,
  };

  return (
    <AmpModuleSteps
      steps={[
        {
          key: 'rails',
          title: 'The rails',
          kind: 'rack',
          rack: {
            rig: pic,
            bezel: [
              { k: 'STATE', v: STATE_SHORT[sim.state], tint: stateColor },
              { k: 'RAILS', v: `±${sim.railEff.toFixed(0)} V`, tint: sagged ? colors.gold : AMP_COLORS.supply },
              { k: 'OUTPUT', v: `${sim.vrms.toFixed(1)} V`, tint: AMP_COLORS.output },
              { k: 'CURRENT', v: `${sim.irms.toFixed(1)} A`, tint: sim.state === 'protect' ? colors.red : sim.irms >= RAIL_I_LIMIT - 1e-6 ? colors.gold : AMP_COLORS.output },
              { k: 'POWER', v: `${sim.p.toFixed(0)} W`, tint: colors.textSecondary },
            ],
            params: [
              faderParam({ id: 'drive', label: 'LEVEL', value: drive, min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%`, onChange: setDrive, level: true }),
              faderParam({ id: 'rail', label: 'RAIL', value: rail, min: 0.3, max: 1, step: 0.01, format: (v) => `±${Math.round(v * RAIL_V_FULL)} V`, onChange: setRail, tint: AMP_COLORS.supply }),
              optionsParam<8 | 4 | 2>({
                id: 'load',
                label: 'LOAD',
                value: loadZ,
                options: [
                  { key: 8, label: '8 Ω', blurb: 'An easy load: the amplifier reaches its voltage limit first.' },
                  { key: 4, label: '4 Ω', blurb: 'Twice the current for the same voltage — the current limit moves closer.' },
                  { key: 2, label: '2 Ω', blurb: 'Four times the current: current limiting, and then protection, come before voltage clipping.' },
                ],
                onChange: setLoadZ,
              }),
              optionsParam<'linear' | 'smps'>({
                id: 'supply',
                label: 'SUPPLY',
                value: supply,
                options: [
                  { key: 'linear', label: 'Linear supply', short: 'LINEAR', blurb: 'Transformer, rectifier, reservoir: the reservoir droops under sustained load, so the rails sag.' },
                  { key: 'smps', label: 'Switch-mode supply', short: 'SMPS', blurb: 'Often regulated: the rails hold up better under load — less sag, so clipping begins closer to the nominal rail voltage.' },
                ],
                onChange: setSupply,
              }),
            ],
            initialParam: 'drive',
            // Four keys plus RUN: SLOW would make six, so the transport is
            // the single RUN key here.
            transport: 'run',
          },
          well: (
            <>
              <Body>
                An amplifier’s output can never exceed what its supply rails hold — and the rails are not constant. Sustained
                current makes them sag, the output stage limits the current, and protection steps in above that limit. Each limit looks different.
              </Body>

              <SectionTitle>TWO WAYS TO MAKE RAILS</SectionTitle>
              <Card>
                <HonestyBadge label="Conceptual chain" />
                <ExpandableFigure
                  aspect={CHAIN_W / CHAIN_H}
                  title="SUPPLY"
                  badge="Conceptual chain"
                  controls={<FigureDock>{supplySeg}</FigureDock>}
                  render={(w, h) => <ChainDiagram width={w} height={h} kind={supply} />}
                />
                <Body>
                  {supply === 'linear'
                    ? 'The transformer steps the AC power to the voltage the rails need. The rectifier makes the current flow one way, and the reservoir capacitors smooth it into DC rails. This supply is simple but heavy, and the reservoir voltage droops under sustained load. That droop is the sag you will see on the display.'
                    : 'AC power is rectified first, chopped at high frequency, passed through a small high-frequency transformer that steps it down and isolates the rails from the AC power, then rectified again and often regulated. This supply is lighter, and when regulated it holds the rails up better under load. Neither type is automatically superior — each has a place.'}
                </Body>
              </Card>

              <SectionTitle>THE RAILS SET THE LIMIT</SectionTitle>
              <Body>Try it in this order: raise LEVEL at 8 Ω until the peaks flatten. Turn LEVEL back down, switch to 2 Ω, and raise LEVEL again to find which limit you reach first. Then keep raising it until protection mutes the output.</Body>
              <Card tone="accent">
                {stateRead}
                <View style={styles.readoutRow}>
                  <Readout label="RAILS" value={`±${sim.railNominal.toFixed(0)} V`} sub={sagged && sim.state === 'protect' ? `would sag to ±${sim.railEff.toFixed(0)} V at the current the load asked for` : sagged ? `sag −${sim.sagV.toFixed(1)} V → ±${sim.railEff.toFixed(0)} V` : 'no sag'} />
                  <Readout label="OUTPUT" value={`${sim.vrms.toFixed(1)} Vrms`} sub={sim.state === 'protect' ? 'muted' : undefined} />
                  <Readout
                    label="CURRENT"
                    value={`${sim.irms.toFixed(1)} A`}
                    sub={sim.state === 'protect' ? `demand ${sim.iDemand.toFixed(1)} A` : sim.state === 'current-limit' ? `peaks held at ${(RAIL_I_LIMIT * Math.SQRT2).toFixed(1)} A` : undefined}
                    tone={sim.state === 'protect' ? 'fault' : sim.irms >= RAIL_I_LIMIT - 1e-6 ? 'warn' : undefined}
                  />
                  <Readout label="POWER" value={`${sim.p.toFixed(0)} W`} sub="resistive example" />
                </View>
                <Body>
                  {sim.state === 'clean'
                    ? 'The requested swing fits inside the rails and the current stays within what the output stage can pass. Choose a LOAD with fewer ohms or raise LEVEL, and watch which limit you reach first.'
                    : sim.state === 'voltage-clip'
                      ? `The output wants to swing further than ±${sim.railEff.toFixed(0)} V. The peaks flatten exactly at the rail — that flat top is the supply’s limit.${sagged ? ' The faint outer lines show the rails with no load. The rails sagged under load, so clipping began earlier than their nominal voltage suggests.' : ''}`
                      : sim.state === 'current-limit'
                        ? `Into ${loadZ} Ω the output stage hits its current limit BEFORE the voltage reaches the rails: it holds the current peaks at ${(RAIL_I_LIMIT * Math.SQRT2).toFixed(1)} A (${RAIL_I_LIMIT} A rms on a clean sine). The peaks flatten below the rail line — a different limit with a different cause. Voltage was available; current was not.`
                        : `The load asked for ${sim.iDemand.toFixed(1)} A — past the ${RAIL_I_PROTECT} A protection threshold — so the amplifier muted its output: a flat line with the input still present. This is what happens at a high level when the load impedance is too low. Reduce the level or raise the load impedance, then let protection reset.`}
                </Body>
              </Card>
              <FaultBanner primary={sim.primary} />

              {/* AMPL-01 (owner 2026-11-15: "build waves 1 thru 3"): the plain idea
                  first; the formulas sit one tap away under LEARN MORE. */}
              <Body>{MOD6_LOAD_PLAIN}</Body>
              <LearnMore title="THE FORMULAS">
                <FormulaCard
                  title="What the rails and load decide"
                  lines={['Vrms = Vpeak / √2', 'I = V / R', 'P = Vrms² / R']}
                  note={`Resistive example. A lower-impedance load draws more current at the same voltage: ${sim.irms > 0 ? `${loadZ} Ω at ${sim.vrms.toFixed(1)} Vrms draws ${sim.irms.toFixed(1)} A.` : '10 Vrms puts 1.25 A through 8 Ω, but 5 A through 2 Ω.'} A real loudspeaker’s impedance varies with frequency, so its current demand does too.${sim.state === 'voltage-clip' || sim.state === 'current-limit' ? ' Vpeak ÷ √2 is true for a clean sine only. A flattened wave spends longer near its peaks, so the readouts here are measured from the wave itself. They read higher than the formula.' : ''}`}
                />
              </LearnMore>

              <LearnMore title="WHY THE LIMITS LOOK DIFFERENT">
                <Body>
                  Voltage clipping flattens peaks at the rail line and gets worse as the rails sag. Current limiting flattens peaks BELOW the rails — the supply had voltage to give, but the output stage would not pass the current. Overcurrent protection does not reshape the wave at all: it mutes the output. Thermal limiting (Module 7) reduces level over time. Knowing which one you are seeing tells you what to fix.
                </Body>
              </LearnMore>

              <MisconceptionCard m={MISCONCEPTIONS.find((m) => m.id === 'clip-harmless')!} />

              <Card>
                <Text style={styles.safetyTitle}>⚠ BEFORE THE REAL-WORLD MODULE</Text>
                {SAFETY_POINTS.slice(0, 4).map((s) => (
                  <Text key={s} style={styles.safetyLine}>• {s}</Text>
                ))}
                <Text style={styles.safetyNote}>The full safety list opens Module 7.</Text>
              </Card>
            </>
          ),
        },
      ]}
    />
  );
}

function Readout({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'warn' | 'fault' }) {
  return (
    <View style={{ minWidth: 70, flex: 1 }}>
      <Text style={styles.rLabel}>{label}</Text>
      <Text style={[styles.rValue, tone === 'warn' && { color: colors.gold }, tone === 'fault' && { color: colors.red }]}>{value}</Text>
      {sub ? <Text style={styles.rSub}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.5 },
  readoutRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  rLabel: { color: colors.textMuted, fontFamily: fonts.oswaldMedium, fontSize: 10.5, letterSpacing: 1.2 },
  rValue: { color: colors.textPrimary, fontFamily: fonts.oswaldSemiBold, fontSize: 17 },
  rSub: { color: colors.textMutedDeep, fontFamily: fonts.barlowRegular, fontSize: 10.5 },
  safetyTitle: { color: colors.gold, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.5 },
  safetyLine: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  safetyNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 12 },
});
