/**
 * FixSignal — EQ Lab lesson 15 (owner spec 2026-08-07): practical problems.
 * The scenario tells a STORY, not a frequency — the learner decides what needs
 * changing and how; nobody names the control. Same visual correction engine as
 * Find the Frequency (synthetic spectrum, labeled), scenario-flavored.
 *
 * RACK UNIT (APE_LAB_UX_PROPOSAL 2026-08-23): this module renders the RackUnit
 * frame itself. The signal-vs-reference plot PINS on the stage (size M — the
 * story needs the well); FREQ/GAIN/Q are dock faders (FREQ pre-bound — the
 * learner's first decision is WHERE); SCENARIO is an options tray; CHECK is a
 * key. The bezel reads CASE (name) · SCENARIO n/5 · RESULT. The story, the
 * audition bar, and the verdict + moral live in the well — deliberately: the
 * complaint is the brief you re-read while you work the lanes.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { eqResponseDb, type EqBandSpec, type ResponseCurve } from '../../../../features/lab/fxViz';
import { ResponseCurveGraph } from './eqResponseGraph';
import { EqAuditionBar, eqAuditionAvailable } from './eqAudition';
import { colors, fonts } from '../../../../theme/tokens';
import { baseSpectrumDb, bwOctFromQ, fFromNorm, fmtHz, gainColor, maxPosDb, normFromF } from './eqMath';
import { RackUnit } from '../../rack/RackUnit';
import type { BezelItem, DockParam } from '../../rack/rackTypes';
import { GlossaryText } from '../../../../features/glossary/glossaryLink';
import type { EqModuleComponentProps } from './registry';

type Scenario = {
  name: string;
  story: string;
  hidden: { f: number; g: number; q: number };
  moral: string;
};

const SCENARIOS: Scenario[] = [
  {
    name: 'BOOMY KICK',
    story: 'The kick drum sounds thick and boomy — it swallows the bass line.',
    hidden: { f: 250, g: 8, q: 1.4 },
    moral: 'Low-mid buildup around 200–300 Hz reads as “boomy/muddy” — a cut there cleans it up without losing punch.',
  },
  {
    name: 'HARSH VOCAL',
    story: 'The vocal gets painful when the singer pushes — listeners flinch.',
    hidden: { f: 3200, g: 7, q: 2 },
    moral: 'Harshness lives in the 2–5 kHz presence region, where the ear is most sensitive.',
  },
  {
    name: 'STAGE RUMBLE',
    story: 'Something is rumbling under everything — you feel it more than hear it.',
    hidden: { f: 60, g: 9, q: 1 },
    moral: 'Rumble below 100 Hz is the classic job for a low-cut filter, also called a high-pass filter (HPF). That is why so much gear has one.',
  },
  {
    name: 'HONKY GUITAR',
    story: 'The acoustic guitar sounds boxy and honky, like it’s in a cardboard tube.',
    hidden: { f: 800, g: 7, q: 1.4 },
    moral: '“Boxy/honky” usually points at the 400–1000 Hz mids.',
  },
  {
    name: 'SIBILANT VOCAL',
    story: 'Every S and T spits — the consonants slice through the mix.',
    hidden: { f: 6500, g: 6, q: 3 },
    moral: 'Sibilance sits around 5–8 kHz; narrow cuts (or a de-esser) tame it.',
  },
];

type UserBand = { f: number; g: number; q: number };

export function FixSignalModule(p: EqModuleComponentProps) {
  const [idx, setIdx] = useState(0);
  const [band, setBand] = useState<UserBand>({ f: 500, g: 0, q: 1.4 });
  const [checked, setChecked] = useState<null | { pass: boolean }>(null);
  // Work done (phase 3, owner's decision 1): the module counts once a case is FIXED.
  const { onDone } = p;
  useEffect(() => {
    if (checked?.pass) onDone?.();
  }, [checked, onDone]);

  const sc = SCENARIOS[idx];
  // The audition plays the scenario's HIDDEN problem + the user's correction —
  // fix it right and the complaint audibly goes away (owner 2026-08-10).
  const auditionBands = useMemo<EqBandSpec[]>(
    () => [
      { type: 'peak' as const, freq: sc.hidden.f, q: sc.hidden.q, gainDb: sc.hidden.g },
      ...(band.g !== 0 ? [{ type: 'peak' as const, freq: band.f, q: band.q, gainDb: band.g }] : []),
    ],
    [sc, band],
  );

  const goTo = useCallback((i: number) => {
    setIdx(i);
    setBand({ f: 500, g: 0, q: 1.4 });
    setChecked(null);
  }, []);

  const curves = useMemo<ResponseCurve[]>(
    () => [
      { at: (f: number) => baseSpectrumDb(f), emphasis: 'ref' },
      {
        at: (f: number) =>
          baseSpectrumDb(f) +
          eqResponseDb([{ type: 'peak', freq: sc.hidden.f, q: sc.hidden.q, gainDb: sc.hidden.g }], f) +
          (band.g !== 0 ? eqResponseDb([{ type: 'peak', freq: band.f, q: band.q, gainDb: band.g }], f) : 0),
        emphasis: 'main',
      },
    ],
    [sc, band],
  );

  // MIDI plot colour: warms with the remaining excess (owner 2026-08-07).
  const plotColor = gainColor(
    maxPosDb(
      (f) =>
        eqResponseDb([{ type: 'peak', freq: sc.hidden.f, q: sc.hidden.q, gainDb: sc.hidden.g }], f) +
        (band.g !== 0 ? eqResponseDb([{ type: 'peak', freq: band.f, q: band.q, gainDb: band.g }], f) : 0),
    ),
    12,
  );

  // Moving the band clears the last CHECK (bug pass 2026-09-30): the bezel kept
  // reading FIXED over a curve the learner had since pulled off the target.
  const moveBand = (f: (b: UserBand) => UserBand) => {
    setChecked(null);
    setBand(f);
  };

  const check = () => {
    const freqOk = Math.abs(Math.log2(band.f / sc.hidden.f)) <= 1 / 3;
    const gainOk = Math.abs(band.g + sc.hidden.g) <= 3 && band.g * sc.hidden.g < 0;
    setChecked({ pass: freqOk && gainOk });
  };

  const params: DockParam[] = [
    {
      kind: 'fader',
      id: 'freq',
      label: 'FREQ',
      value: normFromF(band.f),
      onChange: (t) => moveBand((b) => ({ ...b, f: fFromNorm(t) })),
      format: () => fmtHz(band.f),
    },
    {
      kind: 'fader',
      id: 'gain',
      label: 'GAIN',
      level: true,
      value: (band.g + 18) / 36,
      onChange: (t) => moveBand((b) => ({ ...b, g: Math.round((t * 36 - 18) * 2) / 2 })),
      home: 0.5, // 0 dB — the lane centre; double-tap returns to flat
      format: () => `${band.g >= 0 ? '+' : ''}${band.g.toFixed(1)} dB`,
      formatShort: () => `${band.g >= 0 ? '+' : ''}${band.g.toFixed(1)}`,
      tint: gainColor(band.g, 18),
    },
    {
      kind: 'fader',
      id: 'q',
      label: 'Q',
      value: Math.log(band.q / 0.3) / Math.log(12 / 0.3),
      onChange: (t) => moveBand((b) => ({ ...b, q: 0.3 * Math.pow(12 / 0.3, Math.max(0, Math.min(1, t))) })),
      format: () => `Q ${band.q.toFixed(2)} · ${bwOctFromQ(band.q).toFixed(2)} oct`,
      formatShort: () => `Q${band.q.toFixed(1)}`,
    },
    {
      kind: 'options',
      id: 'scenario',
      label: 'SCENARIO',
      // Phase 3 (owner's decision 2: no "N of total"): the scenario's own number, never "2/5".
      valueLabel: `#${idx + 1}`,
      // The scenario's story is its blurb — the mystery you just picked, readable
      // in the tray (the moral stays hidden until solved).
      options: SCENARIOS.map((s, i) => ({ id: String(i), label: `${i + 1} · ${s.name}`, blurb: s.story })),
      selectedId: String(idx),
      onSelect: (id) => goTo(Number(id)),
    },
    { kind: 'action', id: 'check', label: 'CHECK', onPress: check },
  ];

  const bezel: BezelItem[] = [
    { k: 'CASE', v: sc.name, flex: 2 },
    // Phase 3: "SCENARIO 2", not "2/5" (the CASE cell already names it).
    { k: 'SCENARIO', v: String(idx + 1) },
    {
      k: 'RESULT',
      v: checked ? (checked.pass ? 'FIXED' : 'NOT YET') : '—',
      tint: checked ? (checked.pass ? colors.green : '#ff8a5e') : '#7a7f8a',
    },
  ];

  return (
    <RackUnit
      initialParam="freq"
      params={params}
      stage={{
        size: 'M', // the story is half the lesson — leave the well room
        fullScreen: true, // legibility pass 2026-09-26 — the rack renders the dock inside
        // Legend + honesty, verbatim from the pre-rack panel head.
        badge: 'SIGNAL (bold) vs REFERENCE (dim) · SYNTHETIC',
        // Phase 3 (owner's decision 3): one plain sentence instead of an all-caps badge.
        modelNote: 'Bold is the signal, dim is the reference: a made-up spectrum, not a recording.',
        bezel,
        render: (w, h) => (
          <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
            <ResponseCurveGraph curves={curves} dbRange={24} width={w - 12} totalHeight={Math.max(94, h - 4)} mainColor={plotColor} band={{ f: band.f, q: band.q }} focusHz={[band.f]} />
          </View>
        ),
      }}
    >
      <View style={styles.well}>
        <View style={styles.scenario}>
          <Text style={styles.scenarioName}>{sc.name}</Text>
          <Text style={styles.body}>{sc.story}</Text>
        </View>

        <GlossaryText style={styles.body}>
          Real problems don’t announce their frequency. Read the complaint, look at the spectrum,
          decide what to change — and how much, and how wide. Then CHECK.
        </GlossaryText>

        {eqAuditionAvailable() ? (
          <EqAuditionBar bands={auditionBands} />
        ) : (
          <Text style={styles.honest}>Visual trainer on a synthetic spectrum — no audio playback.</Text>
        )}

        {checked && (
          <View style={[styles.result, checked.pass ? styles.resultPass : null]}>
            <Text style={[styles.resultHead, checked.pass ? styles.resultHeadPass : null]}>
              {checked.pass ? '✓ FIXED' : 'NOT YET'} — the problem was {sc.hidden.g > 0 ? 'a boost' : 'a hole'} around{' '}
              {fmtHz(sc.hidden.f)}.
            </Text>
            <Text style={styles.caption}>{sc.moral}</Text>
            {checked.pass && idx < SCENARIOS.length - 1 ? (
              <Pressable onPress={() => goTo(idx + 1)} accessibilityRole="button" accessibilityLabel="Next scenario">
                <Text style={styles.nextLink}>NEXT SCENARIO ›</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    </RackUnit>
  );
}

const styles = StyleSheet.create({
  well: { gap: 12 },
  body: { fontFamily: fonts.barlowRegular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  caption: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17, color: colors.textSub },
  honest: { fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15, color: colors.textSub },
  scenario: { borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,198,77,.35)', backgroundColor: '#17130a', padding: 12, gap: 4 },
  scenarioName: { fontFamily: fonts.oswaldSemiBold, fontSize: 13, letterSpacing: 1.2, color: colors.amber },
  result: { borderRadius: 10, borderWidth: 1, borderColor: '#3a3a42', backgroundColor: '#131316', padding: 12, gap: 4 },
  resultPass: { borderColor: 'rgba(55,224,95,.5)', backgroundColor: '#0c1a10' },
  resultHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 0.8, color: colors.textSecondary },
  resultHeadPass: { color: colors.green },
  nextLink: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1, color: colors.amber, marginTop: 6 },
});
