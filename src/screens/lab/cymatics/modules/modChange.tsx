/**
 * Module — Change One Thing (spec §3 item 9, Phase 3), on the RACK (judge
 * panel 2026-09-17: the lab's central discovery had its two plates 500 px
 * below the chips that change them). Two plates share ONE pinned glass at
 * the SAME locked drive frequency; VARY picks the one thing that differs,
 * its prediction question is the tray's own blurb (read while both plates
 * are in view), A and B are sticky trays so you flick B across the options
 * while A holds, and the bezel prints both plates' resonance states. No
 * fader — the drive is locked on purpose (the Echo-module precedent).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../../theme/tokens';
import { DEFAULT_PLATE, effectiveQ, plateModes, plateRefQ, readResonance, sampleField, type PlateShape, type PlateSpec } from '../../../../features/cymatics/plateModes';
import { formatHz } from '../../../../features/cymatics/music';
import type { DockParam } from '../../rack/rackTypes';
import type { PlateViewMode } from '../vizPlate';
import type { CymaticsModuleProps } from '../CymaticsModuleScreen';
import { requireVizPlate, skiaAvailable } from '../skiaGate';
import { CymaticsRackLayout } from './rackLayout';
import { P, useGlassUnits } from './shared';
import { RES_TINT } from '../../../../features/cymatics/resTint';

type VarId = 'material' | 'size' | 'thickness' | 'shape' | 'driver' | 'support' | 'damping';
type Variable = { id: VarId; label: string; short: string; question: string; options: { label: string; short: string; patch: Partial<PlateSpec> }[] };

const VARIABLES: Variable[] = [
  { id: 'material', label: 'Material', short: 'Mat', question: 'Same size, same tone — a different material. Does the figure survive?', options: [
    { label: 'Aluminum', short: 'Al', patch: { material: 'aluminum' } }, { label: 'Steel', short: 'Steel', patch: { material: 'steel' } }, { label: 'Brass', short: 'Brass', patch: { material: 'brass' } }, { label: 'Acrylic', short: 'Acryl', patch: { material: 'acrylic' } }, { label: 'Glass', short: 'Glass', patch: { material: 'glass' } }, { label: 'Solid wood', short: 'Wood', patch: { material: 'wood' } },
  ] },
  { id: 'size', label: 'Size', short: 'Size', question: 'Same tone — a bigger plate. Where does the resonance go?', options: [
    { label: '160 mm', short: '160', patch: { sizeMm: 160 } }, { label: '240 mm', short: '240', patch: { sizeMm: 240 } }, { label: '320 mm', short: '320', patch: { sizeMm: 320 } }, { label: '400 mm', short: '400', patch: { sizeMm: 400 } },
  ] },
  { id: 'thickness', label: 'Thickness', short: 'Thick', question: 'Same tone — a thicker plate. Does the resonance go up, go down, or stay the same?', options: [
    { label: '0.5 mm', short: '0.5', patch: { thicknessMm: 0.5 } }, { label: '1 mm', short: '1mm', patch: { thicknessMm: 1 } }, { label: '2 mm', short: '2mm', patch: { thicknessMm: 2 } }, { label: '4 mm', short: '4mm', patch: { thicknessMm: 4 } },
  ] },
  { id: 'shape', label: 'Shape', short: 'Shape', question: 'Same tone, same size — a different outline. Same family of figures?', options: [
    { label: 'Square', short: 'Sq', patch: { shape: 'square' } }, { label: 'Disc', short: 'Disc', patch: { shape: 'circle', exciter: { x: 0.85, y: 0.5 } } }, { label: 'Triangle', short: 'Tri', patch: { shape: 'triangle' as PlateShape } }, { label: 'Hexagon', short: 'Hex', patch: { shape: 'hexagon' as PlateShape } }, { label: 'Violin', short: 'Viol', patch: { shape: 'violin' as PlateShape } },
  ] },
  { id: 'driver', label: 'Driver position', short: 'Drvr', question: 'Same tone, same plate — the driver moves. Which modes can it wake?', options: [
    { label: 'Center', short: 'Ctr', patch: { exciter: { x: 0.5, y: 0.5 } } }, { label: 'Edge', short: 'Edge', patch: { exciter: { x: 0.9, y: 0.5 } } }, { label: 'Corner', short: 'Cnr', patch: { exciter: { x: 0.85, y: 0.85 } } }, { label: 'Off-center', short: 'Off', patch: { exciter: { x: 0.62, y: 0.5 } } },
  ] },
  { id: 'support', label: 'Support', short: 'Supp', question: 'Same tone — the plate is held differently. What does a clamp do?', options: [
    { label: 'Free on the post', short: 'Free', patch: { support: null, edge: 'free' } }, { label: 'Clamped center', short: 'ClpC', patch: { support: { x: 0.5, y: 0.5 }, edge: 'free' } }, { label: 'Supported edge', short: 'Supp', patch: { support: null, edge: 'supported' } }, { label: 'Clamped edge', short: 'ClpE', patch: { support: null, edge: 'clamped' } },
  ] },
  { id: 'damping', label: 'Damping', short: 'Damp', question: 'Same tone, same plate — more damping. Does the resonance MOVE, or blur?', options: [
    { label: 'Low', short: 'Low', patch: { damping: 0.1 } }, { label: 'Medium', short: 'Med', patch: { damping: 0.4 } }, { label: 'High', short: 'High', patch: { damping: 0.85 } },
  ] },
];
// Each choice carries a one-line meaning (owner 2026-11-15, D62 SH-76), in the Plate studio's words.
const VIEWS: { id: PlateViewMode; label: string; short: string; blurb: string }[] = [
  { id: 'overlay', label: 'Sand + heat', short: 'Sand+heat', blurb: 'Both at once: the heat map under the sand.' },
  { id: 'heat', label: 'Heat map', short: 'Heat', blurb: 'How much each point moves: dark = still, red = the most.' },
  { id: 'nodes', label: 'Node lines', short: 'Nodes', blurb: 'The still lines of the nearest mode, where sand would gather.' },
  { id: 'particles', label: 'Sand', short: 'Sand', blurb: 'Sand on the plate, settling on the still lines.' },
];
const BASE: PlateSpec = { ...DEFAULT_PLATE };

const N = 44;

function useSide(spec: PlateSpec, hz: number) {
  return useMemo(() => {
    const modes = plateModes(spec, 16);
    const Q = effectiveQ(spec.material, spec.damping);
    const res = readResonance(hz, modes, Q, plateRefQ(spec.material)); // fixed reference: damping weakens (fix-first 15)
    return { res, Q, grid: sampleField(spec, modes, hz, Q, N) };
  }, [spec, hz]);
}

/** Two plates side by side on one glass. FULL SCREEN (D35): the gutter and the
 *  A / B tags are laid out in glass units and scaled with the picture (each
 *  plate scales itself through vizPlate). */
function PairStage({ w, h, tagA, tagB, plateA, plateB }: { w: number; h: number; tagA: string; tagB: string; plateA: (w: number, h: number) => ReactNode; plateB: (w: number, h: number) => ReactNode }) {
  const { s } = useGlassUnits(w, h);
  const gap = 6 * s;
  const half = Math.floor((w - gap) / 2);
  const tag = { left: 6 * s, top: 4 * s, fontSize: 12 * s, letterSpacing: 1.1 * s, paddingHorizontal: 4 * s, borderRadius: 3 * s };
  return (
    <View style={{ width: w, height: h, flexDirection: 'row', gap }}>
      <View style={{ width: half, height: h }}>
        {plateA(half, h)}
        <Text style={[styles.tag, tag]}>{tagA}</Text>
      </View>
      <View style={{ width: half, height: h }}>
        {plateB(half, h)}
        <Text style={[styles.tag, tag]}>{tagB}</Text>
      </View>
    </View>
  );
}

export function ChangeModule({ focused, help }: CymaticsModuleProps) {
  const [varId, setVarId] = useState<VarId>('material');
  const variable = VARIABLES.find((v) => v.id === varId)!;
  const [a, setA] = useState(0);
  const [b, setB] = useState(1);
  /**
   * Has B actually been moved? (2026-09-18, design review #17.)
   *
   * REVEAL used to unlock on arrival, so the explanation could be read before a
   * single comparison had been made — and this module's entire value is the
   * moment B goes dark unexpectedly. The explanation getting there first
   * replaces a felt prediction-error with a paragraph, which is the cheap
   * version of the same information and the one with no retention.
   */
  const [bMoved, setBMoved] = useState(false);
  const [view, setView] = useState<PlateViewMode>('overlay');
  const [revealed, setRevealed] = useState(false);
  const specA = useMemo<PlateSpec>(() => ({ ...BASE, ...variable.options[Math.min(a, variable.options.length - 1)].patch }), [variable, a]);
  const specB = useMemo<PlateSpec>(() => ({ ...BASE, ...variable.options[Math.min(b, variable.options.length - 1)].patch }), [variable, b]);
  // The drive is LOCKED to plate A's second excitable mode and never follows B.
  const hz = useMemo(() => {
    const ex = plateModes(specA, 16).filter((m) => m.drive > 0.05);
    return Math.round((ex[1]?.hz ?? ex[0]?.hz ?? 300) * 10) / 10;
  }, [specA]);
  const A = useSide(specA, hz);
  const B = useSide(specB, hz);
  const viz = skiaAvailable ? requireVizPlate() : null;
  const pick = (id: VarId) => {
    setVarId(id);
    setA(0);
    setB(1);
    setRevealed(false);
    // A new variable is a new comparison: B has to move again before REVEAL
    // unlocks (bug hunt 2026-09-29).
    setBMoved(false);
  };
  const optA = variable.options[a];
  const optB = variable.options[b];

  const params: DockParam[] = [
    {
      kind: 'options',
      id: 'vary',
      label: 'VARY',
      valueLabel: variable.short,
      // The prediction question IS the tray blurb: read it while both plates are on the glass.
      options: VARIABLES.map((v) => ({ id: v.id, label: v.label, blurb: v.question })),
      selectedId: varId,
      onSelect: (id) => pick(id as VarId),
      helpKey: 'change_one',
    },
    { kind: 'options', id: 'a', label: 'A', valueLabel: optA.short, options: variable.options.map((o, i) => ({ id: `${i}`, label: o.label })), selectedId: `${a}`, onSelect: (id) => setA(Number(id)), sticky: true, helpKey: 'change_one' },
    { kind: 'options', id: 'b', label: 'B', valueLabel: optB.short, options: variable.options.map((o, i) => ({ id: `${i}`, label: o.label })), selectedId: `${b}`, onSelect: (id) => { setB(Number(id)); setBMoved(true); }, sticky: true, helpKey: 'change_one' },
    { kind: 'options', id: 'view', label: 'VIEW', valueLabel: VIEWS.find((v) => v.id === view)!.short, options: VIEWS.map((v) => ({ id: v.id, label: v.label, blurb: v.blurb })), selectedId: view, onSelect: (id) => setView(id as PlateViewMode), sticky: true, helpKey: 'display' },
  ];

  const plate = (w: number, h: number, spec: PlateSpec, side: ReturnType<typeof useSide>) =>
    viz ? (
      <viz.PlateView width={w} height={h} spec={spec} grid={side.grid} N={N} strength={side.res.strength} near={side.res.near} amplitude={0.8} view={view} running={focused} slowMo={false} particleCount={1100} particleSize={0.4} friction={0.4} resetToken={0} sectionY={0.5} dragTarget={null} />
    ) : (
      <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={P.caption}>This plate can’t be drawn on this device.</Text>
      </View>
    );

  return (
    <CymaticsRackLayout
      rack={{
        size: 'L',
        badge: 'SIMULATION · one locked tone, two plates — APPROXIMATED (Ritz / Bessel) · CALCULATED (solved shapes)',
        modelNote: 'A simulation of one locked tone on two plates. Some shapes are calculated; others are approximate.',
        onHelp: help,
        onGuide: () => help('change_one'),
        initialParam: 'a', // no fader: the drive is locked on purpose
        bezel: [
          { k: 'LOCKED', v: formatHz(hz), helpKey: 'change_one', flex: 1.1, caption: 'the one tone' },
          { k: `A · ${optA.short}`, v: A.res.state.toUpperCase(), tint: RES_TINT[A.res.state], helpKey: 'resonance', flex: 1.2, caption: 'plate A' },
          { k: `B · ${optB.short}`, v: B.res.state.toUpperCase(), tint: RES_TINT[B.res.state], helpKey: 'resonance', flex: 1.2, caption: 'plate B' },
        ],
        stage: (w, h) => (
          <PairStage w={w} h={h} tagA={`A · ${optA.label.toUpperCase()}`} tagB={`B · ${optB.label.toUpperCase()}`} plateA={(pw, ph) => plate(pw, ph, specA, A)} plateB={(pw, ph) => plate(pw, ph, specB, B)} />
        ),
        params,
      }}
      caption="Open VARY, pick what changes and make a prediction. Then step B through its options while A stays the same. The tone does not change when you change B — the A and B readouts say whether each plate is on resonance."
    >
      <Text style={P.body}>
        Two plates, one tone. The frequency is locked to a resonance of plate A and <Text style={P.strong}>does not change</Text> when you change plate B. The one thing that
        differs between A and B is yours to choose. Everything else is the same, except that under Shape the Disc is driven near its edge instead of at its center.
      </Text>
      <View style={[P.card, { borderColor: 'rgba(127,212,255,.5)' }]}>
        <Text style={[P.badge, { color: '#7fd4ff' }]}>PREDICT FIRST · {variable.label.toUpperCase()}</Text>
        <Text style={P.strong}>{variable.question}</Text>
      </View>
      {revealed && bMoved ? (
        <>
          <Text style={P.h}>READ IT</Text>
          <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>AT with sand on the lines: that plate has a mode at the locked frequency (its heat map is bright unless damping has lowered the peak). BETWEEN with a dark map: that plate has no mode near the locked frequency, so it barely moves.</Text></View>
          <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>If B goes dark, remember that the frequency stayed the same and only the plate changed. That is the main idea of this lab.</Text></View>
          <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>Damping is different: it does not move the resonance, but it blurs and weakens it. Steel is a near miss. It is about three times stiffer and three times denser than aluminum, so its modes land only about 1% below aluminum’s. The resonance is so sharp that the tone still misses it, and B goes dark.</Text></View>
        </>
      ) : (
        <Pressable
          onPress={() => setRevealed(true)}
          disabled={!bMoved}
          style={[styles.reveal, !bMoved && styles.revealLocked]}
          accessibilityRole="button"
          accessibilityState={{ disabled: !bMoved }}
          accessibilityLabel={
            bMoved
              ? 'Reveal how to read the comparison'
              : 'Change plate B first, then the explanation unlocks'
          }
        >
          <Text style={[styles.revealText, !bMoved && styles.revealTextLocked]}>
            {bMoved ? 'REVEAL HOW TO READ IT ›' : 'CHANGE B FIRST — THEN READ IT'}
          </Text>
        </Pressable>
      )}
      <Text style={P.caption}>Both plates run whenever this module is open. The tone is locked, so there is no frequency to set; you only compare. For material, size and thickness, the scaling law (the rule for how far each one shifts the resonance) is exact.</Text>
    </CymaticsRackLayout>
  );
}

const styles = StyleSheet.create({
  tag: { position: 'absolute', left: 6, top: 4, fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: colors.amber, backgroundColor: 'rgba(11,11,16,0.7)', paddingHorizontal: 4, borderRadius: 3 },
  reveal: { alignSelf: 'flex-start', borderRadius: 8, borderWidth: 1, borderColor: '#3a3a44', paddingHorizontal: 12, paddingVertical: 7 },
  revealText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1.1, color: colors.amber },
  revealLocked: { borderColor: '#2a2a32', opacity: 0.75 },
  revealTextLocked: { color: colors.textSub },
});
