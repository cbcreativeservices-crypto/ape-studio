/**
 * FilterSlopes — EQ Lab lesson 8 (owner spec 2026-08-07): dB/octave, seen
 * geometrically. The cutoff is HELD at 80 Hz and ONLY the slope changes —
 * 6 · 12 · 18 · 24 · 36 · 48 dB/oct — with every slope overlaid as a ghost so
 * the chosen one reads against the whole family.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): renders the RackUnit frame
 * itself (EqModuleScreen gives rack modules the full height, no host
 * ScrollView). The slope-family chart PINS on the stage with the Butterworth
 * honesty line as its badge; the geometry proof (the REAL attenuation one and
 * two octaves below the cutoff) reads live on the bezel. The SLOPE itself is
 * the teaching fader — ride the lane and watch the skirt swing through the
 * family; the sticky SLOPES tray gives the exact console values for A/B.
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type ResponseCurve } from '../../../../features/lab/fxViz';
import { ResponseCurveGraph } from './eqResponseGraph';
import { CheckQuestion, type CheckSpec } from '../../foundations/bits';
import { colors, fonts } from '../../../../theme/tokens';
import { RackUnit } from '../../rack/RackUnit';
import type { DockParam } from '../../rack/rackTypes';
import { butterworthHpDb, gainColor } from './eqMath';
import { GlossaryText } from '../../../../features/glossary/glossaryLink';
import type { EqModuleComponentProps } from './registry';

const CUTOFF = 80;
const SLOPES = [6, 12, 18, 24, 36, 48] as const;
/** Tray blurbs: what each steepness is FOR (owner 2026-08-28). EQL-03 (owner
 *  2026-11-15: "build waves 1 thru 3", D62): plain words, no "poles" (each +6
 *  dB/oct is one more filter order; the engineering name stays in this note). */
const SLOPE_BLURBS: Record<number, string> = {
  6: 'The gentlest tilt there is. Barely a filter: more like a tone control.',
  12: 'A common choice: enough to clean up rumble without sounding processed.',
  18: 'Noticeably firmer; a classic crossover slope on many PA systems.',
  24: 'Steep, like a wall. Common on crossovers, including subwoofer crossovers, where overlap between speakers causes trouble.',
  36: 'Very steep, and near the cutoff the timing shift (phase) grows with it.',
  48: 'As steep as a cliff. It gives the cleanest split at the cutoff, but also the most timing shift (phase).',
};
type Slope = (typeof SLOPES)[number];

const CHECK: CheckSpec = {
  question: '“24 dB per octave” describes…',
  options: [
    'How fast the cut deepens past the cutoff',
    'How much the filter boosts at the cutoff',
    'How wide the filter’s bell (its Q) is',
  ],
  correctIdx: 0,
  reveal:
    'Slope is how fast the attenuation grows past the cutoff: each octave beyond the cutoff loses roughly another 24 dB. Steeper slope = harder edge; gentler slope = more gradual.',
  /**
   * ⛔ "Q belongs to bells, not slopes" was the old hint, and it is false —
   * it taught the misconception it was trying to correct (owner 2026-09-21
   * bug pass). A pass filter has a Q: it sets how much the response peaks
   * right at the corner, which is what a resonant low-pass is. This app's own
   * engine says so — `Biquad.hpp:134` is commented "2nd-order low-pass (RBJ;
   * Q selectable, unlike the Butterworth highpass above)" — and the drawn
   * curve honours it too (`fxViz.tsx:110` passes `b.q` into `rbjLowPass`).
   * The teaching point survives without the false half: slope is a RATE, Q is
   * not what "per octave" measures.
   */
  // A reason per wrong option (phase 2, F5's `why`): names the mix-up, never the answer.
  why: {
    1: '“Per octave” is a rate, not a boost: it says how something changes from one octave to the next.',
    2: 'Q shapes the corner, but “per octave” is about how fast something changes, not a width.',
  },
  wrongHint:
    'Slope is a rate, not a width. A pass filter does have a Q — it sets how much the response peaks right at the corner — but that is not what “per octave” measures.',
};

export function FilterSlopesModule(p: EqModuleComponentProps) {
  const [slope, setSlope] = useState<Slope>(12);
  const order = slope / 6;

  const curves = useMemo<ResponseCurve[]>(
    () => [
      // The whole family stays overlaid (ghosts) — the spec's key visual.
      ...SLOPES.filter((s) => s !== slope).map((s) => ({
        at: (f: number) => butterworthHpDb(CUTOFF, f, s / 6),
        emphasis: 'ghost' as const,
      })),
      { at: (f: number) => butterworthHpDb(CUTOFF, f, order), emphasis: 'main' },
    ],
    [slope, order],
  );

  const atOctBelow = butterworthHpDb(CUTOFF, CUTOFF / 2, order);
  const atTwoOct = butterworthHpDb(CUTOFF, CUTOFF / 4, order);

  const slopeIdx = SLOPES.indexOf(slope);
  const params: DockParam[] = [
    {
      // ONE key (owner 2026-08-30). These were two keys driving the SAME
      // value: the lane swept the family, the tray picked exact console
      // numbers. Now the key opens the exact-value menu and the lane sweeps —
      // sticky, so the family can still be A/B'd while the curves react, and
      // the lane binds when the tray closes.
      kind: 'fader',
      id: 'slope',
      label: 'SLOPE',
      // The lane steps through the discrete family — snap to the nearest.
      value: slopeIdx / (SLOPES.length - 1),
      onChange: (t) => {
        const i = Math.round(Math.max(0, Math.min(1, t)) * (SLOPES.length - 1));
        setSlope(SLOPES[i]);
      },
      format: () => `${slope} dB/OCT`,
      formatShort: () => `${slope}`,
      chooser: {
        title: 'SLOPE',
        selectedId: String(slope),
        onSelect: (id) => setSlope(Number(id) as Slope),
        sticky: true, // exact console values, A/B while the family reacts
        options: SLOPES.map((s) => ({ id: String(s), label: `${s} dB/OCT`, blurb: SLOPE_BLURBS[s] })),
      },
    },
  ];

  return (
    <RackUnit
      initialParam="slope"
      params={params}
      stage={{
        size: 'M', // teaching chart
        fullScreen: true, // legibility pass 2026-09-26 — the rack renders the dock inside
        // EQL-03 (D62): one plain sentence instead of "Butterworth response — n poles".
        badge: `Far below ${CUTOFF} Hz, each octave down is about ${slope} dB quieter.`,
        bezel: [
          { k: 'SLOPE', caption: 'how steep', v: `${slope} dB/OCT` },
          { k: 'CUTOFF', caption: 'cut starts', v: `${CUTOFF} Hz` },
          // Geometry proof: the REAL computed attenuation at 40 and 20 Hz.
          { k: '@40 Hz', v: `${atOctBelow.toFixed(1)} dB` },
          { k: '@20 Hz', v: `${atTwoOct.toFixed(1)} dB` },
        ],
        render: (w, h) => (
          <View style={{ width: w, height: h, justifyContent: 'center', paddingHorizontal: 6, paddingTop: 4 }}>
            {/* A slope is pure attenuation (all ≤0 dB) → MIDI blue (owner 2026-08-07). */}
            <ResponseCurveGraph curves={curves} dbRange={48} width={w - 12} totalHeight={Math.max(84, h - 10)} mainColor={gainColor(0)} />
          </View>
        ),
      }}
    >
      <View style={styles.well}>
        <GlossaryText style={styles.body}>
          Same filter, same 80 Hz cutoff — only the SLOPE changes. Slope describes how quickly
          attenuation increases once you are past the cutoff, in dB per octave. Slide the
          SLOPE fader through all six settings. The faint curves are the other slopes.
        </GlossaryText>

        <Text style={styles.caption}>
          Watch the two readouts. They show how much the filter cuts one octave below
          the cutoff (40 Hz) and two octaves below it (20 Hz), and they follow the slope you choose.
        </Text>

        <Text style={styles.caption}>
          Gentle slopes (6–12 dB/oct) sound transparent and are common on channel low-cuts; steep
          slopes (24–48 dB/oct) carve harder and appear in crossovers and surgical cleanup. Watch how
          the −3 dB point (the cutoff) stays put while the slope beyond it swings.
        </Text>

        {/* Work done (phase 3, owner's decision 1): this module counts when its check is answered right. */}
        <CheckQuestion spec={CHECK} onSolved={p.onDone} />
      </View>
    </RackUnit>
  );
}

const styles = StyleSheet.create({
  well: { gap: 12 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
});
