/**
 * Advanced Mixing — pages 6–10 (owner brief 2026-09-11; sections: Parallel &
 * Multibus Mixing · Advanced EQ & Masking · Advanced Dynamics · Phase,
 * Polarity & Alignment · Advanced Depth & Spatial Design). ALL COPY IS NEW —
 * owner ratification pending (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { AbPlayer, ConceptList, GoDeeper, GoalChips, useMixPlayback, useVisitGoals, type MixVariant } from './kit';
import { combNotchesHz, combPeaksHz } from './engine/advanced.ts';
import type { MixSettings } from './audio/mixAudio.ts';
import { ParallelArt, type ParallelMode } from './advFigures';
import { CombPlot, DecayPlot, DuckArt, EqPlot, type EqCurve } from './advPlots';

const DRUMS_ONLY: MixSettings = { bass: { mute: true }, gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true } };

/* ════ 6 · PARALLEL & MULTIBUS MIXING ═════════════════════════════════════ */

function PageParallel({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'dry', label: 'KIT DRY', settings: DRUMS_ONLY },
      {
        id: 'insert',
        label: 'INSERT COMP',
        settings: { ...DRUMS_ONLY, kick: { comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, lookaheadMs: 10 } }, snare: { comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, lookaheadMs: 10 } }, perc: { comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, lookaheadMs: 10 } } },
        matchTo: 'dry',
      },
      {
        id: 'parallel',
        label: 'PARALLEL (NY)',
        settings: { ...DRUMS_ONLY, kick: { comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, parallelBlendDb: -6, lookaheadMs: 10 } }, snare: { comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, parallelBlendDb: -6, lookaheadMs: 10 } }, perc: { comp: { thresholdDb: -30, ratio: 8, attackMs: 1, releaseMs: 90, parallelBlendDb: -6, lookaheadMs: 10 } } },
        matchTo: 'dry',
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  // The drawing follows the picked variant at once (art fix 2026-10-16).
  const [mode, setMode] = useState<ParallelMode>('dry');
  const m = pb.measured[mode];
  const heardAll = ['dry', 'insert', 'parallel'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Hear dry, insert, parallel', hit: heardAll },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Parallel processing lets you have it both ways: you keep the untouched signal and blend a HEAVILY processed copy in underneath it, to taste. New York drum compression is the classic case.</Lead>
      <Card>
        <Eyebrow>INSERT VS PARALLEL, HEARD</Eyebrow>
        <Prompt>Hear the kit three ways, level-matched: dry, with heavy compression (the “crush”) as an INSERT that replaces the signal, and with the same crush in PARALLEL, blended 6 dB under the dry kit. (Here each drum has its own crushed copy. The classic New York move runs one crushed copy of the whole KIT bus.)</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setMode(id as ParallelMode)} note="As an insert, the crushed sound is all you hear. In parallel, the dry drums keep their punch, and the crushed copy thickens the sound underneath." />
        <ParallelArt mode={mode} />
        <Text style={styles.combLine}>
          {m ? `AS HEARD (level-matched): PEAK ${fmtDb(m.peakDb)} · RMS ${fmtDb(m.rmsDb)} · CREST ${(m.peakDb - m.rmsDb).toFixed(1)} dB` : 'Play a version to measure its peak, RMS and crest factor.'}
        </Text>
        {m ? <Body>The loudness is the same, but the shape is different. The crest factor (how far the peak is above RMS) shows how much punch there is. The insert crush flattens it; the parallel blend keeps the dry peaks on top.</Body> : null}
        <Body>It is drawn here as a split inside the insert. On a mixer or in a DAW, the same move is just as often a send to a bus with its own compressor, or the compressor’s own MIX knob.</Body>
      </Card>
      <Card tone="note">
        <Eyebrow>MULTIBUS THINKING</Eyebrow>
        <Body>You can use the same idea across a whole mix: a drum bus, a music bus, a vocal bus and parallel paths. Each path has its own processing, and they all meet at the mix bus. A bus lets you make one decision for many tracks at once.</Body>
      </Card>
      <UnderstandingCheck
        question="Your parallel drum crush sounds huge — until the mix bus clips. What did the parallel path change that an insert would not have?"
        options={['Nothing — parallel and insert load the bus identically', 'It ADDED a second copy’s energy, so the summed level rose', 'Parallel compression always removes level', 'The clip means the compressor is broken']}
        correct={1}
        explain="Parallel means dry PLUS wet. The two signals add up to more level, which does not happen with an insert. Each time you blend in a parallel path, check the bus headroom again."
        wrong={[
          'They do not load the bus the same way. An insert replaces the signal. What does a parallel path do?',
          undefined,
          'A parallel path keeps the dry signal and blends a copy in. Which way does the total level go?',
          'The compressor did its job; the SUM of two paths is what crossed the ceiling.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 7 · ADVANCED EQ & MASKING ══════════════════════════════════════════ */

/** The variants' own EQ moves, drawn (art fix 2026-10-16). CROWDED has no
 *  EQ at all — one flat line stands for all three, never three merged ones. */
const CROWDED_CURVES: readonly EqCurve[] = [{ label: 'KEYS · GTR · LEAD — NO EQ', color: '#9aa3b5', bands: [] }];
const COMPL_CURVES: readonly EqCurve[] = [
  { label: 'KEYS −5 dB', color: '#5b8fe0', bands: [{ hz: 2600, gainDb: -5, q: 1.1 }] },
  { label: 'GTR −4 dB', color: '#3fae7a', bands: [{ hz: 2600, gainDb: -4, q: 1.1 }] },
  { label: 'LEAD +2 dB', color: '#ffc64d', bands: [{ hz: 2600, gainDb: 2, q: 1.3 }], bold: true },
];

const fmtDb = (db: number) => `${db.toFixed(1)} dB`.replace('-', '−');

function PageAdvEq({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'clash', label: 'CROWDED', settings: { keys: { faderDb: 2 }, gtr: { faderDb: 2 } } },
      {
        id: 'compl',
        label: 'COMPLEMENTARY',
        settings: {
          keys: { faderDb: 2, eq: { hz: 2600, gainDb: -5, q: 1.1 } },
          gtr: { faderDb: 2, eq: { hz: 2600, gainDb: -4, q: 1.1 } },
          lead: { eq: { hz: 2600, gainDb: 2, q: 1.3 } },
        },
        matchTo: 'clash',
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const [eqView, setEqView] = useState<'clash' | 'compl'>('clash');
  const conceptItems = [
    { id: 'compl', name: 'Complementary EQ', blurb: 'Cut the competing parts in the range where the lead lives, and lift the lead gently in that same range. The two opposite moves make room for the lead.' },
    { id: 'dyneq', name: 'Dynamic EQ', blurb: 'This EQ band cuts only WHEN the part that masks the lead gets loud. The rest of the time, it leaves that part alone. (The EQ Lab covers this in more detail.)' },
    { id: 'ms', name: 'Mid/side EQ', blurb: 'Use different EQ for the center and the sides. For example, add air to the sides without making the centered vocal harsher.' },
    { id: 'lowmgmt', name: 'Low-frequency management', blurb: 'Below about 120 Hz, almost every part fights for space. Decide which parts own that range (often kick and bass), high-pass the others, and check in mono.' },
  ] as const;
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const goals = [
    { label: 'Hear crowded vs complementary', hit: pb.heard.includes('clash') && pb.heard.includes('compl') },
    { label: 'Open all four tools', hit: seen.size >= conceptItems.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>In Beginning Mixing, EQ cleared up one clash. Advanced EQ manages the WHOLE SPECTRUM: complementary moves, bands that cut only when needed, different tone for the center and the sides, and a firm hand on the low end.</Lead>
      <Card>
        <Eyebrow>COMPLEMENTARY EQ, HEARD</Eyebrow>
        <Prompt>Keys and guitar crowd the lead’s presence range. COMPLEMENTARY cuts both of them at 2.6 kHz and lifts the lead 2 dB at the same frequency. Three small moves make room for the lead.</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setEqView(id as 'clash' | 'compl')} note="Level-matched. Notice the lead comes forward without a fader move — the space around it changed." />
        <EqPlot
          curves={eqView === 'compl' ? COMPL_CURVES : CROWDED_CURVES}
          band={{ lo: 2000, hi: 4000, label: 'LEAD’S PRESENCE' }}
          a11y={
            eqView === 'compl'
              ? 'EQ curves, complementary: keys cut 5 dB and guitar cut 4 dB at 2.6 kilohertz, the lead lifted 2 dB at the same frequency.'
              : 'EQ curves, crowded: no EQ on keys, guitar or lead — all three flat, all at full level inside the lead’s 2 to 4 kilohertz presence range.'
          }
        />
      </Card>
      <Card>
        <GoDeeper title="THE ADVANCED TOOLKIT" openWhen={latched[0]} note="The check below draws on this list. The list opens by itself once you have played every version above.">
          <ConceptList items={conceptItems.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
        </GoDeeper>
      </Card>
      <UnderstandingCheck
        question="The acoustic guitar masks the vocal — but only in the chorus, when it strums hard. What is the most precise tool?"
        options={['A static EQ cut on the guitar, all song long', 'A dynamic EQ band on the guitar, triggered by its level', 'Mute the guitar in every chorus section', 'Raise the vocal’s fader for every chorus']}
        correct={1}
        explain="The clash happens only SOME of the time, so the cut should too. Dynamic EQ dips the guitar’s band only while the strumming is loud, so the verses keep the full guitar."
        wrong={[
          'A static cut stays on for the whole song, so the verses lose some of the guitar’s body for no reason.',
          undefined,
          'Muting stops the masking, but the chorus loses the whole guitar part. Keep the part and fix only the range that clashes.',
          'A fader ride can help, but it raises the WHOLE vocal to fix a clash in one band. That is a bigger move than the problem needs.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 8 · ADVANCED DYNAMICS ══════════════════════════════════════════════ */

function PageAdvDynamics({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'plain', label: 'NO DUCK', settings: { gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true }, snare: { mute: true }, perc: { mute: true } } },
      {
        id: 'duck',
        label: 'KICK DUCKS BASS',
        settings: { gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true }, snare: { mute: true }, perc: { mute: true }, bass: { comp: { thresholdDb: -26, ratio: 8, attackMs: 2, releaseMs: 110, sidechainFrom: 'kick' } } },
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const [ducked, setDucked] = useState(false);
  const toolItems = [
    { id: 'serial', name: 'Serial compression', blurb: 'Use two gentle stages instead of one working hard. The second catches what the first lets through, and neither one grabs so hard that you hear it.' },
    { id: 'multiband', name: 'Multiband compression', blurb: 'Compression per frequency band — tame a boomy low end without touching the mids. Powerful, and easy to overuse.' },
    { id: 'expansion', name: 'Expansion & gating', blurb: 'These do the opposite of compression: they make quiet sounds quieter. Use them to reduce bleed and deepen the space between hits.' },
    { id: 'transient', name: 'Transient shaping', blurb: 'This tool gives you one control for attack and one for sustain, usually with no threshold. It can sharpen a snare or soften a pluck, whether the sound is loud or quiet.' },
    { id: 'deess', name: 'Advanced de-essing', blurb: 'This is compression that acts only on the band where harsh S sounds sit. The De-Esser lab covers it in depth.' },
  ] as const;
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const goals = [
    { label: 'Hear the kick duck the bass', hit: pb.heard.includes('plain') && pb.heard.includes('duck') },
    { label: 'Open all five tools', hit: seen.size >= toolItems.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Advanced dynamics uses compression for MORE than level control. You can chain gentle stages, compress one band alone, or let ANOTHER signal trigger the compressor. That lets you design how the mix moves.</Lead>
      <Card>
        <Eyebrow>SIDECHAIN, HEARD</Eyebrow>
        <Prompt>Kick and bass only. In KICK DUCKS BASS, the bass compressor’s detector listens to the KICK — every kick hit turns the bass down for a moment, then lets it come back. The kick and bass take turns instead of clashing.</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setDucked(id === 'duck')} note="These two versions are NOT level-matched, on purpose: the dip in the bass is what you are listening for. Notice that the kick has room even though you did not touch the bass fader. The bass dips only when the kick hits, then comes right back." />
      </Card>
      <Card>
        <Eyebrow>THE KEY, DRAWN FROM THE REAL KICK</Eyebrow>
        <Prompt>Here are two bars of the real kick track. Underneath is the gain the bass compressor applies, worked out by the same detector that shapes what you hear.</Prompt>
        <DuckArt ducking={ducked} />
      </Card>
      <Card>
        <GoDeeper title="THE ADVANCED TOOLKIT" openWhen={latched[0]} note="The check below draws on this list. The list opens by itself once you have played every version above.">
          <ConceptList items={toolItems.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
        </GoDeeper>
      </Card>
      <UnderstandingCheck
        question="Why do engineers often prefer two compressors doing 3 dB each over one doing 6 dB?"
        options={['Two plugins always sound better than one plugin', 'Each stage works gently, so neither is audibly grabbing', 'It uses the computer more efficiently', 'The second one fixes the first one’s mistakes automatically']}
        correct={1}
        explain="Two compressors in a row can each work gently. You get the same total control, with far less of the pumping you hear when one compressor works hard."
        wrong={[
          'More plugins do not always sound better. Think about how hard each stage has to work.',
          undefined,
          'It costs MORE CPU, not less. The benefit is in the sound.',
          'Nothing automatic happens between the two stages.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 9 · PHASE, POLARITY & ALIGNMENT ════════════════════════════════════ */

const COMB_CHOICES = [0.5, 1, 2, 4] as const;

const fmtHzSpoken = (f: number) => (f >= 1000 ? `${(f / 1000).toFixed(1).replace(/\.0$/, '')} kilohertz` : `${Math.round(f)} hertz`);

function PagePhase({ ctx }: { ctx: PageCtx }) {
  const [ms, setMs] = useState<number | null>(null);
  const [checkDone, setCheckDone] = useState(false);
  const [explored, setExplored] = useState<Set<number>>(new Set());
  const goals = [
    { label: 'Explore two comb delays', hit: explored.size >= 2 },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  const notches = ms != null ? combNotchesHz(ms, 3) : null;
  const peaks = ms != null ? combPeaksHz(ms, 3) : null;
  return (
    <View style={styles.page}>
      <Lead>The same sound reaches two microphones at different times. When the two mics are summed, some frequencies cancel and some get stronger. The canceled ones form a row of notches, like the teeth of a COMB, so this is called comb filtering. This page gives you the math that predicts where the notches land.</Lead>
      <Card>
        <Eyebrow>THE COMB CALCULATOR</Eyebrow>
        <Prompt>Pick the delay between two paths and read where the notches land. First notch in Hz = 1 / (2 × delay in seconds).</Prompt>
        <Row>
          {COMB_CHOICES.map((c) => (
            <Btn
              key={c}
              label={`${c} ms`}
              tone={ms === c ? 'primary' : 'plain'}
              selected={ms === c}
              onPress={() => {
                setMs(c);
                setExplored((s) => new Set(s).add(c));
                // iOS VoiceOver never hears the result line (LiveRegion is
                // Android-only) — announce it (design pass P1-4).
                const n = combNotchesHz(c, 3);
                AccessibilityInfo.announceForAccessibility?.(
                  `Delay ${c} milliseconds. Notches at ${n.map(fmtHzSpoken).join(', ')}. First peak at ${fmtHzSpoken(combPeaksHz(c, 1)[0])}.`,
                );
              }}
              a11y={`Delay ${c} milliseconds`}
            />
          ))}
        </Row>
        <CombPlot ms={ms} />
        {notches && peaks ? (
          <Text style={styles.combLine} accessibilityLiveRegion="polite">
            NOTCHES: {notches.map((f) => (f >= 1000 ? `${(f / 1000).toFixed(1)}k` : Math.round(f))).join(' · ')} Hz — PEAKS: {peaks.map((f) => (f >= 1000 ? `${(f / 1000).toFixed(1)}k` : Math.round(f))).join(' · ')} Hz
          </Text>
        ) : null}
        {ms != null ? <Body>{ms <= 1 ? 'Shorter delays put the first notch higher: 1 kHz at 0.5 ms, 500 Hz at 1 ms.' : 'Longer delays pull the first notch down into the body of the sound, so it sounds thinner.'} Moving a mic about 34 cm changes the delay by about 1 ms.</Body> : null}
      </Card>
      <Card tone="note">
        <Eyebrow>POLARITY IS NOT DELAY</Eyebrow>
        <Body>The Ø button flips the waveform UPSIDE DOWN, like a mirror image. It can perfectly fix a mis-wired cable, and it costs nothing to try on any multi-mic pair. A TIME offset needs alignment (nudge or delay) instead, because a polarity flip cannot undo a delay. To check a pair, sum it to mono and choose the setting that sounds FULLER. Then confirm on the correlation meter: near +1 is good, near −1 means trouble.</Body>
      </Card>
      <UnderstandingCheck
        question="Snare top and bottom mics: summed, the drum goes thin and papery. Flipping Ø on the bottom mic makes it full again. Why did that work?"
        options={['The bottom mic was broken and the flip repaired it', 'The two mics picked up opposite motion, so they canceled', 'The flip added a small delay that aligned the two mics', 'A thin snare always needs a polarity flip']}
        correct={1}
        explain="As a snare’s top head moves away from its mic, the bottom head moves toward its mic — near-mirror waveforms. Summed, they cancel; one flip turns the cancellation into reinforcement. The flip adds no time, but top and bottom still sit a small time apart, so fine alignment can follow."
        wrong={[
          'Nothing was broken. Both mics picked up the drum correctly, but from opposite sides.',
          undefined,
          'Ø adds NO time. It only flips the waveform upside down. The small time gap between top and bottom is fixed by alignment, not by the flip.',
          'The flip worked because these two mics face opposite sides of the drum. That is not the cause of every thin snare, so always CHECK before you flip.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 10 · ADVANCED DEPTH & SPATIAL DESIGN ═══════════════════════════════ */

function PageAdvDepth({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      {
        id: 'room',
        label: 'TIGHT ROOM',
        settings: { snare: { verbSendDb: -10 }, gtr: { verbSendDb: -14 }, lead: { verbSendDb: -12 } },
        sharedVerb: { space: 'room', returnDb: 0 },
      },
      {
        id: 'hall',
        label: 'BIG HALL',
        settings: { snare: { verbSendDb: -10 }, gtr: { verbSendDb: -14 }, lead: { verbSendDb: -12 } },
        sharedVerb: { space: 'hall', returnDb: 0 },
        matchTo: 'room',
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const [space, setSpace] = useState<'room' | 'hall'>('room');
  const depthItems = [
    { id: 'multi', name: 'Multiple spaces', blurb: 'A tight room for the band, a longer space for the vocal, a plate for the snare — layers of distance, each on its own return.' },
    { id: 'predelay', name: 'Pre-delay as position', blurb: 'Pre-delay is the gap before the reverb starts. A longer gap makes the voice seem closer, out in FRONT of its room.' },
    { id: 'filtered', name: 'Filtered ambience', blurb: 'High-pass the return so the room never muddies the low end; low-pass it to push the space farther back.' },
    { id: 'tempo', name: 'Tempo delays & throws', blurb: 'Delays locked to the beat blend into the groove. A THROW uses automation to send just one word to the delay, so only that word echoes.' },
  ] as const;
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const goals = [
    { label: 'Hear room vs hall', hit: pb.heard.includes('room') && pb.heard.includes('hall') },
    { label: 'Open all four tools', hit: seen.size >= depthItems.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>In Beginning Mixing, the whole mix shared ONE room. Here you design depth like a stage set: several spaces at different distances, filtered returns, and delays timed to the tempo, so the mix has a clear front and back.</Lead>
      <Card>
        <Eyebrow>THE SIZE OF THE ROOM, HEARD</Eyebrow>
        <Prompt>Same sends, two different shared spaces, level-matched: a TIGHT ROOM keeps everything close; a BIG HALL pushes the same parts farther back.</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setSpace(id as 'room' | 'hall')} note="Decide the distance first. Ask how far away THIS part should sound, then choose the reverb that puts it there." />
      </Card>
      <Card>
        <Eyebrow>THE TWO SPACES, MEASURED</Eyebrow>
        <Prompt>This is the measured decay of the shared reverb: how long the sound in each space takes to fall 60 dB (its RT60). A longer tail reads as a bigger, farther room.</Prompt>
        <DecayPlot space={space} />
      </Card>
      <Card>
        <GoDeeper title="THE SET-DESIGN TOOLKIT" openWhen={latched[0]} note="The check below draws on this list. The list opens by itself once you have played every version above.">
          <ConceptList items={depthItems.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
        </GoDeeper>
      </Card>
      <UnderstandingCheck
        question="The vocal needs a lush, long reverb — but the mix gets muddy the moment you add it. What is the best fix?"
        options={['Use a shorter reverb and accept losing the lushness', 'Keep it — high-pass the return and lengthen the pre-delay', 'Turn the whole reverb down until the mud finally goes', 'Move the reverb onto the mix bus where it is efficient']}
        correct={1}
        explain="The mud comes from the LOW end of the reverb tail, and from the tail covering the voice. High-pass the return to remove the low rumble. Lengthen the pre-delay so you hear the voice first, THEN the hall. The reverb stays lush and the mud goes away."
        wrong={[
          'A shorter reverb would clear some of the mud, but you would lose the lush sound. Look for the fix that keeps it.',
          undefined,
          'Turning it down only swaps mud for a dry vocal. Shaping the return lets you keep the reverb without the mud.',
          'A reverb on the mix bus covers EVERYTHING. You want it on the voice alone.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

export const MIXING_ADV_PAGES_B: PageDef[] = [
  { title: 'Parallel & Multibus Mixing', short: 'PARALLEL', Component: PageParallel, manualDone: true },
  { title: 'Advanced EQ & Masking', short: 'ADV EQ', Component: PageAdvEq, manualDone: true },
  { title: 'Advanced Dynamics', short: 'ADV DYN', Component: PageAdvDynamics, manualDone: true },
  { title: 'Phase, Polarity & Alignment', short: 'PHASE', Component: PagePhase, manualDone: true },
  { title: 'Advanced Depth & Space', short: 'DEPTH', Component: PageAdvDepth, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
  combLine: { color: colors.amber, fontFamily: fonts.mono, fontSize: 12.5, lineHeight: 18 },
});
