/**
 * Module 2 — Nodes, Antinodes & Modes (spec §4), on the RACK (judge panel
 * 2026-09-17: the same plate as the studio was driven by six rows of chips
 * that scrolled it off screen). The plate PINS on the glass; FREQ rides the
 * lane with a sticky JUMP TO A MODE chooser so modes can be A/B'd while the
 * figure re-forms; SHAPE and VIEW are sticky trays; PLAY / SILENT are dock
 * toggles. Riding the lane between modes shows the figure dissolve — the
 * Intro's point, now in the learner's thumb.
 */
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { DEFAULT_PLATE, effectiveQ, plateRefQ, readResonance, sampleField, type PlateSpec } from '../../../../features/cymatics/plateModes';
import { formatHz, formatHzPrecise, nearestNote } from '../../../../features/cymatics/music';
import { makeFreqFader } from '../../../../features/cymatics/freqFader';
import { bezelModeLabel } from '../../../../features/cymatics/plateBezel';
import type { DockParam } from '../../rack/rackTypes';
import type { PlateViewMode } from '../vizPlate';
import type { CymaticsModuleProps } from '../CymaticsModuleScreen';
import { requireVizPlate, skiaAvailable } from '../skiaGate';
import { useDriveTone } from '../useDriveTone';
import { CymaticsRackLayout } from './rackLayout';
import { P } from './shared';
import { nodesModeLists } from './modeMath';
import { RES_TINT } from '../../../../features/cymatics/resTint';
import { START_LEVEL_01 } from '../../../../features/audio/startLevel';

const F_MIN = 30;
const F_MAX = 3000;
const N = 48;
const VIEWS: { id: PlateViewMode; label: string; short: string; blurb: string }[] = [
  { id: 'nodes', label: 'Node lines', short: 'Nodes', blurb: 'The still lines of the nearest mode — the Chladni figure that would form. Fades between resonances.' },
  { id: 'phase', label: 'Phase', short: 'Phase', blurb: 'Amber rises while violet falls — neighbors across a nodal line move in opposite directions. These two colors show direction, not how much the surface moves.' },
  { id: 'heat', label: 'Heat map', short: 'Heat', blurb: 'How far each point moves, shown in color: black = still, red = the most. Dark between resonances.' },
  { id: 'particles', label: 'Sand', short: 'Sand', blurb: 'Sand walks off the moving regions and settles on the still lines.' },
  { id: 'plate3d', label: '3D plate', short: '3D', blurb: 'The motion is exaggerated and slowed to a few hertz so you can see it.' },
];


export function NodesModule({ width, focused, help }: CymaticsModuleProps) {
  const [shape, setShape] = useState<PlateSpec['shape']>('square');
  const spec = useMemo<PlateSpec>(() => ({ ...DEFAULT_PLATE, shape, exciter: shape === 'circle' ? { x: 0.85, y: 0.5 } : { x: 0.5, y: 0.5 } }), [shape]);
  // ONE list (D41 #21): the tray, the resonance read, the field and the FREQ
  // warp all read the same modes, so every tray entry lands AT RESONANCE.
  const { all: allModes, tray: modes } = useMemo(() => nodesModeLists(spec), [spec]);
  const Q = useMemo(() => effectiveQ(spec.material, spec.damping), [spec]);
  // Warped around each mode, as on the Plate Studio (freqFader.ts; slider
  // pass 2026-10-14): the plain log lane stepped over every resonance — 0 of
  // 301 lane positions read AT RESONANCE on the square plate.
  const fader = useMemo(() => makeFreqFader(F_MIN, F_MAX, allModes, Q), [allModes, Q]);
  const [hz, setHz] = useState(() => Math.round((modes[0]?.hz ?? 300) * 10) / 10);
  const [view, setView] = useState<PlateViewMode>('nodes');
  const [silent, setSilent] = useState(false);
  const tone = useDriveTone(hz, null, START_LEVEL_01);
  // RESPONSE against the studio's fixed reference (plateRefQ; checker Y5, fix-first 15).
  const res = useMemo(() => readResonance(hz, allModes, Q, plateRefQ(spec.material)), [hz, allModes, Q, spec.material]);
  const grid = useMemo(() => sampleField(spec, allModes, hz, Q, N), [spec, allModes, hz, Q]);
  const viz = skiaAvailable ? requireVizPlate() : null;
  const note = nearestNote(hz);
  const land = (f: number) => setHz(Math.round(f * 10) / 10);
  // When the shape changes the modes move: land on the first one again.
  const pickShape = (s: PlateSpec['shape']) => {
    setShape(s);
    const { tray } = nodesModeLists({ ...DEFAULT_PLATE, shape: s, exciter: s === 'circle' ? { x: 0.85, y: 0.5 } : { x: 0.5, y: 0.5 } });
    if (tray[0]) land(tray[0].hz);
  };

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freq',
      label: 'FREQ',
      // Not rounded to 0.1 Hz: inside a mode's zone that is half the bandwidth.
      value: fader.posOf(hz),
      onChange: (v) => setHz(fader.hzAt(v)),
      format: () => `${formatHzPrecise(hz)} · ${note.label} ${note.centsLabel}`,
      formatShort: () => (hz >= 1000 ? `${(hz / 1000).toFixed(1)}k` : `${Math.round(hz)}Hz`),
      helpKey: 'modes',
      chooser: {
        title: 'JUMP TO A MODE',
        sticky: true,
        options: modes.map((m, k) => ({ id: m.id, label: `${k + 1} · ${formatHz(m.hz)} · ${m.label}`, blurb: `${m.nodalLines} nodal line${m.nodalLines === 1 ? '' : 's'}. Tap to land on it, then move FREQ away from it and watch the figure dissolve.` })),
        selectedId: res.state === 'at' && res.dominant ? res.dominant.id : null,
        onSelect: (id) => {
          const m = modes.find((x) => x.id === id);
          if (m) land(m.hz);
        },
        // Land on the next mode up (readResonance's `next`) — was a tap on the RES bezel cell (owner
        // rule 2026-10-10: the bezel is read-only; controls dock).
        onReset: res.state !== 'at' && res.next ? { label: `LAND ON ${res.next.label} · ${formatHz(res.next.hz)}`, onPress: () => land(res.next!.hz) } : undefined,
      },
    },
    {
      kind: 'options',
      id: 'shape',
      label: 'SHAPE',
      valueLabel: shape === 'circle' ? 'Disc' : 'Sq',
      options: [
        { id: 'square', label: 'Square plate', blurb: 'The classic crossed and diagonal figures. Two modes that share one frequency (a degenerate pair) add or subtract to make some of them.' },
        { id: 'circle', label: 'Circular plate', blurb: 'The still lines are circles and diameters (Bessel modes). The plate is driven near its edge so that the diameter modes respond too.' },
      ],
      selectedId: shape,
      onSelect: (id) => pickShape(id as PlateSpec['shape']),
      sticky: true,
      helpKey: 'shape',
    },
    {
      kind: 'options',
      id: 'view',
      label: 'VIEW',
      valueLabel: VIEWS.find((v) => v.id === view)!.short,
      options: VIEWS.map((v) => ({ id: v.id, label: v.label, blurb: v.blurb })),
      selectedId: view,
      onSelect: (id) => setView(id as PlateViewMode),
      sticky: true,
      helpKey: 'display',
    },
    ...(tone.engineReady ? [{ kind: 'toggle', id: 'play', label: 'PLAY', value: tone.running, onToggle: () => (tone.running ? tone.stop() : void tone.start()) } as DockParam] : []),
    { kind: 'toggle', id: 'silent', label: 'SILENT', value: silent, onToggle: () => setSilent((s) => !s), helpKey: 'silent' },
  ];

  return (
    <CymaticsRackLayout
      rack={{
        size: 'M',
        badge: `SIMULATION · APPROXIMATED — ${shape === 'circle' ? 'Bessel disc modes, edge-driven' : 'Ritz square-plate modes, center-driven'}`,
        // Plain words, no "Ritz" or "Bessel" (owner 2026-11-15, D62 CY-03).
        modelNote: shape === 'circle' ? 'An approximate simulation of a round plate, driven from the edge.' : 'An approximate simulation of a square plate, driven from the center.',
        onHelp: help,
        onGuide: () => help('display'),
        initialParam: 'freq',
        hideDragTag: true,
        bezel: [
          { k: 'MODE', v: res.state === 'at' && res.dominant ? bezelModeLabel(res.dominant.label) : '—', helpKey: 'modes', flex: 1.5, caption: 'which pattern' },
          { k: 'DRIVE', v: formatHz(hz), helpKey: 'frequency', caption: 'tone fed in' },
          { k: 'LINES', v: res.state === 'at' && res.dominant ? `${res.dominant.nodalLines}` : '—', helpKey: 'modes', flex: 0.8, caption: 'still lines' },
          {
            k: 'RES',
            caption: 'on a mode?',
            v: res.state.toUpperCase(),
            tint: RES_TINT[res.state],
            helpKey: 'resonance',
            // Read-only (owner rule 2026-10-10): LAND ON is in the FREQ tray.
            flex: 1.2,
          },
        ],
        stage: (w, h) =>
          viz ? (
            <viz.PlateView
              width={w}
              height={h}
              spec={spec}
              grid={grid}
              N={N}
              strength={res.strength}
              near={res.near}
              amplitude={0.8}
              view={view}
              // Silent drive kept simulating on a hidden page (bug hunt 2026-09-29).
              running={focused && (tone.running || silent)}
              slowMo={view === 'plate3d'}
              particleCount={1800}
              particleSize={0.4}
              friction={0.4}
              resetToken={0}
              sectionY={0.5}
              dragTarget={null}
            />
          ) : (
            <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={P.caption}>The live plate can’t be drawn on this device.</Text>
            </View>
          ),
        params,
      }}
      caption="Ride FREQ onto a mode and watch the figure snap in; ride away and watch it dissolve. Or open FREQ and tap LAND ON to land on the next mode up."
    >
      <Text style={P.body}>
        Each stable Chladni figure is one <Text style={P.strong}>normal mode</Text> of the plate. Nodal lines are where the plate does not move; the regions between them move — and neighbors across a line move in opposite directions.
      </Text>
      <Text style={P.h}>WHAT TO NOTICE</Text>
      <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>Higher modes generally have more nodal lines, so the figure has more lobes and finer detail.</Text></View>
      <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>Change the shape and the whole family changes: a disc’s modes are nodal circles and diameters; a square’s are the classic crossed and diagonal figures.</Text></View>
      <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>Between two modes no clear figure forms: the RES readout says BETWEEN and the heat map goes dark. A pattern belongs to a resonance, not to a frequency.</Text></View>
      <View style={P.bullet}><Text style={P.dot}>•</Text><Text style={[P.body, { flex: 1 }]}>The same ideas are used to study violin and guitar plates, bells, gongs, cymbals, and engineering structures.</Text></View>
      <Text style={P.caption}>
        {tone.engineReady ? 'PLAY drives the plate with the tone you hear; SILENT drives it without sound.' : 'The tone can’t play on this device; SILENT still drives the plate.'} Nothing moves without a drive.
      </Text>
      {/* A start that failed is SAID (hunt 7): PLAY just stayed off, no word. */}
      {tone.error ? <Text style={[P.caption, { color: '#ff6b5e' }]}>{tone.error}</Text> : null}
    </CymaticsRackLayout>
  );
}
