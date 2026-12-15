/**
 * Electronics Workbench lab — DEV CHECK of the two drawing kits (art/schematic,
 * art/panels): every sample sheet and every panel kind, drawn at phone width
 * and at the heights the kits' own tests prove, so the lead can LOOK at them
 * before a bench is built on them. `#labpreview/ElectronicsArtCheck`.
 *
 * ⏸ Dev harness only: never routed, never in a menu [MD:D89]. Not learner text.
 */
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { INK } from '../../grounding/art/sharedB/parts';
import { BlocksPanel } from '../art/panels/BlocksPanel';
import { GraphPanel } from '../art/panels/GraphPanel';
import { MeterPanel } from '../art/panels/MeterPanel';
import { ScopePanel } from '../art/panels/ScopePanel';
import { dbAxis, freqAxis, minHeight, PHONE_PANEL_W, timeAxis, linAxis } from '../art/panels/geometry';
import { SchematicPanel } from '../art/schematic/SchematicPanel';
import { SAMPLES } from '../art/schematic/samples';
import { LESSON_01_FIGURES } from '../art/benchScene';
import { LESSON_18_FIGURES } from '../art/solder';
import { sweep } from '../engine/filter';
import { renderWave } from '../engine/signal';

const W = PHONE_PANEL_W;
const TABS = ['LOOP', 'DIVIDER', 'OPAMP', 'LED', 'SCOPE', 'GRAPH', 'METER', 'BLOCKS', 'L1', 'L18', 'L18 A', 'L18 B'] as const;
const CARDS_18_A = ['e18_card_good', 'e18_card_bridge', 'e18_card_little', 'e18_card_ball'];
const CARDS_18_B = ['e18_card_lifted', 'e18_card_setup', 'e18_card_connectors', 'e18_card_test'];

function Box({ title, h, children }: { title: string; h: number; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={{ color: '#9aa', fontSize: 11, marginBottom: 2 }}>{`${title} · ${W} x ${h}`}</Text>
      <View style={{ width: W, height: h, backgroundColor: INK.glass, borderWidth: 1, borderColor: '#223' }}>{children}</View>
    </View>
  );
}

const wave = (peak: number, offset = 0, freq = 1000, wv: 'sine' | 'square' = 'sine') => {
  const r = renderWave({ wave: wv, freq, peak, offset }, 0, 0.01, 500);
  return r.ok ? r.samples : new Float64Array(500);
};

export function ElectronicsArtCheckScreen() {
  const resp = sweep('low_pass', 1000, 100e-9);
  const points = resp.ok ? resp.points.map((p) => ({ x: p.freq, y: p.db })) : [];
  const fc = resp.ok ? resp.cutoffHz : 1000;
  const charge = Array.from({ length: 51 }, (_, i) => ({ x: i * 10, y: 5 * (1 - Math.exp(-(i * 10) / 100)) }));
  // A browser keeps only about a dozen WebGL canvases alive at once, so the check shows one kit part at a time.
  const [tab, setTab] = useState<(typeof TABS)[number]>('LOOP');
  const on = (t: (typeof TABS)[number]) => tab === t;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#050608' }} contentContainerStyle={{ padding: 8, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
        {TABS.map((t) => (
          <Pressable key={t} accessibilityRole="button" accessibilityLabel={`show ${t}`} onPress={() => setTab(t)} style={{ paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: on(t) ? '#fc6' : '#345' }}>
            <Text style={{ color: on(t) ? '#fc6' : '#9aa', fontSize: 12 }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {on('L1') ? <View style={{ padding: 8 }}>{LESSON_01_FIGURES.figure()}</View> : null}
      {on('L18') ? <View style={{ padding: 8 }}>{LESSON_18_FIGURES.figure()}</View> : null}
      {(on('L18 A') ? CARDS_18_A : on('L18 B') ? CARDS_18_B : []).map((id) => (
        <View key={id} style={{ width: 359, alignSelf: 'center', marginBottom: 10 }}>
          <Text style={{ color: INK.dim, fontSize: 11 }}>{id}</Text>
          {LESSON_18_FIGURES.cardFigure?.(id)}
        </View>
      ))}
      {Object.entries(SAMPLES).filter(([name]) => on(name.toUpperCase() as (typeof TABS)[number])).flatMap(([name, sheet]) =>
        [150, 200, 280].map((h) => (
          <Box key={`${name}-${h}`} title={`SCHEMATIC ${name}`} h={h}>
            <SchematicPanel w={W} h={h} ts={1} sheet={sheet} />
          </Box>
        )),
      )}
      {on('SCOPE') && [minHeight('scope'), 180, 260].map((h) => (
        <Box key={`scope-${h}`} title="SCOPE two traces" h={h}>
          <ScopePanel
            w={W}
            h={h}
            ts={1}
            timePerDiv={0.001}
            traces={[
              { id: 'in', label: 'CH1 INPUT', samples: wave(1), voltsPerDiv: 0.5, zeroDiv: 1, ink: 'a' },
              { id: 'out', label: 'CH2 OUTPUT', samples: wave(5, 1, 1000, 'square'), voltsPerDiv: 1, zeroDiv: -1, ink: 'b', dashed: true },
            ]}
            trigger={{ levelDiv: 1, armed: true }}
            caption="1 kHz SINE"
          />
        </Box>
      ))}
      {on('SCOPE') && (
      <Box title="SCOPE not triggered, with a note" h={180}>
        <ScopePanel w={W} h={180} ts={1} timePerDiv={0.0002} traces={[{ id: 'in', label: 'CH1 OUTPUT', samples: wave(0.2), voltsPerDiv: 0.1, zeroDiv: 0, ink: 'a' }]} trigger={{ levelDiv: 3, armed: false }} note="CLIP ON REFERENCE" />
      </Box>
      )}
      {on('GRAPH') && [minHeight('graph'), 180, 260].map((h) => (
        <Box key={`graph-${h}`} title="GRAPH low-pass response" h={h}>
          <GraphPanel
            w={W}
            h={h}
            ts={1}
            x={freqAxis()}
            y={dbAxis(-24, 3, [3, 0, -3, -6, -12, -18, -24])}
            curves={[{ id: 'out', label: 'OUTPUT', points, ink: 'a' }]}
            marker={{ x: fc, y: -3.0103, label: '1.59 kHz · −3.0 dB' }}
            bands={[
              { x0: 20, x1: fc, label: 'PASSED' },
              { x0: fc, x1: 20000, label: 'REDUCED' },
            ]}
          />
        </Box>
      ))}
      {on('GRAPH') && (
      <Box title="GRAPH capacitor charging (linear axes)" h={180}>
        <GraphPanel w={W} h={180} ts={1} x={timeAxis(0, 500, [0, 100, 200, 300, 400, 500], 'ms')} y={linAxis(0, 5, [0, 1, 2, 3, 4, 5], 'VOLTS (V)')} curves={[{ id: 'vc', label: 'CAPACITOR', points: charge, ink: 'b' }]} marker={{ x: 100, y: 3.16, label: '100 ms · 3.16 V' }} title="CHARGE" />
      </Box>
      )}
      {on('METER') && (
        [
          { mode: 'vdc', display: '707.1 mV', sub: 'DC VOLTS', redJack: 'v_ohm' },
          { mode: 'ohms', display: 'OL', sub: 'OHMS', redJack: 'v_ohm' },
          { mode: 'adc', display: '----', sub: 'DC AMPS', redJack: 'amp', refused: true },
          { mode: 'beep', display: '0.3 Ω', sub: 'CONTINUITY', redJack: 'v_ohm', beep: true },
        ] as const
      ).map((m) => (
        <Box key={m.mode} title={`METER ${m.mode}`} h={minHeight('meter')}>
          <MeterPanel w={W} h={minHeight('meter')} ts={1} mode={m.mode} display={m.display} sub={m.sub} redJack={m.redJack} refused={'refused' in m ? m.refused : false} beep={'beep' in m ? m.beep : false} />
        </Box>
      ))}
      {on('BLOCKS') && (
      <Box title="BLOCKS four in a row, fault and probe" h={minHeight('blocks')}>
        <BlocksPanel
          w={W}
          h={minHeight('blocks')}
          ts={1}
          blocks={[
            { id: 'gen', label: 'GENERATOR', sub: '1 kHz' },
            { id: 'att', label: 'ATTENUATOR' },
            { id: 'gain', label: 'GAIN STAGE' },
            { id: 'out', label: 'OUTPUT STAGE' },
          ]}
          taps={[
            { id: 'tp1', after: 0, label: 'TP1' },
            { id: 'tp2', after: 1, label: 'TP2' },
            { id: 'tp3', after: 2, label: 'TP3' },
            { id: 'tp4', after: 3, label: 'TP4' },
          ]}
          probeAt="tp3"
          fault="out"
          dimAfter="tp3"
        />
      </Box>
      )}
      {on('BLOCKS') && (
      <Box title="BLOCKS eight in two rows" h={200}>
        <BlocksPanel
          w={W}
          h={200}
          ts={1}
          blocks={['INPUT', 'FILTER', 'SAMPLER', 'CONVERTER', 'CLOCK', 'PROCESSING', 'CONVERTER', 'OUTPUT'].map((label, i) => ({ id: `b${i}`, label }))}
          taps={[{ id: 't1', after: 3, label: 'TP1' }]}
          active="b2"
        />
      </Box>
      )}
    </ScrollView>
  );
}
