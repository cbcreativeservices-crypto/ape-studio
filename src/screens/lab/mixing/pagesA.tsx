/**
 * Beginning Mixing — pages 1–4 (owner brief 2026-09-11; sections: What Mixing
 * Does · Prepare the Session · Basic Signal Flow · Gain Staging).
 * ALL COPY IS NEW — owner ratification pending
 * (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row, useStableShuffle } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { ProNoteButton } from '../../../features/lab/ProNote';
import { AbPlayer, ConceptList, GoalChips, MixMantra, useFocalChoice, useMixPlayback, useVisitGoals, type MixVariant } from './kit';
import { DIMENSIONS, FOCAL_CHOICES, correlatedSumPeakDb, type DimensionId } from './engine/mixModel.ts';
import { FlowArt, HeadroomArt, MixMapArt, PrepArt } from './begArt';
import { AUTO_BASE } from './pagesD';
import { STORED_P4_LEVELS } from './storedLevels';
import type { MixSettings } from './audio/mixAudio.ts';

/** Page 1's picture: the demo balance the later pages build (AUTO_BASE),
 *  with the shared reverb on the lead and snare and the chorus ride. */
const DEMO_MIX: MixSettings = {
  ...AUTO_BASE,
  lead: { ...AUTO_BASE.lead, verbSendDb: -10, auto: { verseDb: 0, chorusDb: 3 } },
  snare: { ...AUTO_BASE.snare, verbSendDb: -12 },
  bgv: { ...AUTO_BASE.bgv, verbSendDb: -12, auto: { verseDb: -60, chorusDb: 8 } },
};
import { CHANNEL_PATH, STATION_ORDER, firstOrderMistake, isChannelOrderCorrect, type StationId } from './engine/routing.ts';

/* ════ 1 · WHAT MIXING DOES ═══════════════════════════════════════════════ */

function PageWhatMixingDoes({ ctx }: { ctx: PageCtx }) {
  const [focal, setFocal] = useFocalChoice();
  const [dimSeen, setDimSeen] = useState<Set<string>>(new Set());
  const [lastDim, setLastDim] = useState<DimensionId | null>(null);
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Open all five dimensions', hit: dimSeen.size >= DIMENSIONS.length },
    { label: 'Choose your focal point', hit: focal != null },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      {/* BM-04 (owner 2026-11-15: "build waves 1 thru 3", D62): the note no
          longer opens by itself on arrival; this small link on page 1 is
          where it lives now (it was PagedLab's `proNote` link). */}
      <ProNoteButton />
      <MixMantra />
      <Lead>A mix is a SEQUENCE OF DECISIONS about what the listener should notice, not a stack of plugins. You make each decision by listening, and you check it by listening.</Lead>
      <Card>
        <Eyebrow>THE FIVE DIMENSIONS</Eyebrow>
        <Body>Every mixing decision you will ever make changes one of five things. Tap each dimension to open its question.</Body>
        <ConceptList
          items={DIMENSIONS.map((d) => ({ id: d.id, name: d.name, blurb: d.question }))}
          opened={dimSeen}
          onOpen={(id) => {
            setDimSeen((s) => new Set(s).add(id));
            setLastDim(id as DimensionId);
          }}
        />
        <MixMapArt
          settings={DEMO_MIX}
          verb
          chorus={lastDim === 'movement'}
          focus={lastDim}
          title={lastDim === 'movement' ? 'A MIX · THE CHORUS (BARS 3–4)' : 'A MIX · THE VERSE (BARS 1–2)'}
          state={lastDim === 'movement' ? 'LEAD +3 · BGV IN' : 'ALL FIVE AT ONCE'}
        />
        {/* SH-26 (owner 2026-11-15: "build waves 1 thru 3", D62): the three
            short track names a beginner cannot guess are spelled out where
            they first appear, in the sentence that already explains the picture. */}
        <Body>The picture shows every track of this lab’s session (PERC = percussion, GTR = guitar, BGV = backing vocals). Higher in the picture means a higher range, left or right shows the pan, wider means louder, and more glow means more reverb. Open MOVEMENT to see the chorus.</Body>
      </Card>
      <Card>
        <Eyebrow>YOUR FIRST DECISION</Eyebrow>
        <Prompt>Before you move a fader, decide: what should the listener notice most? Make that the focal point your whole mix will support.</Prompt>
        {FOCAL_CHOICES.map((f) => (
          <Btn
            key={f.id}
            label={focal === f.id ? `✓ ${f.name}` : f.name}
            tone={focal === f.id ? 'primary' : 'plain'}
            selected={focal === f.id}
            onPress={() => setFocal(f.id)}
            a11y={`${f.name}. ${f.note}`}
          />
        ))}
        {focal ? <Body>{FOCAL_CHOICES.find((f) => f.id === focal)!.note} There is no single correct choice, but your mix does need a focal point.</Body> : null}
      </Card>
      <UnderstandingCheck
        question="A guitar and a vocal blur into each other in the chorus. Which dimension is that?"
        options={['Balance — one of them is too loud', 'Frequency — they occupy the same range', 'Movement — the chorus changes too little', 'Depth — the reverb tail is too long']}
        correct={1}
        explain="When two sounds occupy the same frequency range they mask each other — a FREQUENCY problem. Balance or panning might also help, but the cause is that both sounds share the same range."
        wrong={[
          'Turning one down can hide the blur, but it is still there when neither one is too loud. Level is not the cause.',
          undefined,
          'Movement is about change across sections. This collision happens inside one section.',
          'This blur is there even with no reverb at all, so the reverb tail is not the cause.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 2 · PREPARE THE SESSION ════════════════════════════════════════════ */

const PREP_ITEMS = [
  { id: 'names', name: 'Name, order, color', why: 'KICK, SNARE, LEAD — not Audio_07. You cannot mix what you cannot find.' },
  { id: 'cleanup', name: 'Remove the junk', why: 'Remove unused tracks, count-ins, coughs and hum between phrases now, so you don’t have to fight them with plugins later.' },
  { id: 'clipgain', name: 'Clip gain first', why: 'Even out wild clip levels BEFORE the fader, so the fader only has to set the balance.' },
  { id: 'phase', name: 'Polarity, phase, timing', why: 'Check stereo files and anything recorded with two or more mics now. EQ cannot fix a phase problem.' },
  { id: 'headroom', name: 'Leave headroom', why: 'Keep peaks comfortably below zero. A mix that starts too loud leaves no room to turn anything up.' },
  { id: 'refs', name: 'Pick 1–2 references', why: 'Professional mixes you trust, ready to compare against at matched loudness.' },
  { id: 'version', name: 'Save the untouched version', why: 'Save one copy of the starting point, so you can always go back if a change doesn’t work.' },
] as const;

function PagePrepare({ ctx }: { ctx: PageCtx }) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Open every prep step', hit: seen.size >= PREP_ITEMS.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Good mixing starts with preparing the session. Ten minutes of preparation can save you an hour of trying to solve ORGANIZATIONAL problems with plugins.</Lead>
      <Card>
        <Eyebrow>THE PREP CHECKLIST</Eyebrow>
        {/* BM-02 (owner 2026-11-15: "build waves 1 thru 3", D62): the session
            window sits ABOVE the seven steps, so each tap tidies it in sight on
            a phone (it was drawn under all seven opened steps, off screen). */}
        <PrepArt opened={seen} />
        <Body>The session updates as you open each step: names and colors, the junk gone, the quiet clip leveled, headroom on the master meter, reference tracks added and muted, and an untouched copy saved.</Body>
        <ConceptList
          items={PREP_ITEMS.map((p) => ({ id: p.id, name: p.name, blurb: p.why }))}
          opened={seen}
          onOpen={(id) => setSeen((s) => new Set(s).add(id))}
        />
      </Card>
      <Card tone="note">
        <Eyebrow>SEPARATE THE JOBS</Eyebrow>
        <Body>Recording captures the performance. Editing repairs and arranges it. Producing decides which parts the song has, and mixing balances those parts. Mastering polishes the finished mix. If you catch yourself re-recording, re-arranging or mastering while you mix, stop, name the job, and do it on purpose.</Body>
      </Card>
      <UnderstandingCheck
        question="A verse vocal was recorded much quieter than the chorus. Where does that get fixed FIRST?"
        options={['Compression — even it out with a compressor', 'Clip gain — level the clips before anything else', 'The fader — ride it up in the verse', 'Mastering will take care of it']}
        correct={1}
        explain="Clip gain evens out the RECORDING so every later stage — compressor included — sees a consistent signal. Compression and fader moves can then shape the music instead of repairing uneven levels."
        wrong={[
          'A compressor CAN even it out, but then it has to work hard through the whole song. An earlier, simpler stage removes the problem in one move.',
          undefined,
          'Riding the fader only fixes the level from the fader onward. Your inserts (the processors on the channel) and any sends taken before the fader still get the uneven signal.',
          'Mastering polishes a finished stereo mix. It cannot reach one vocal clip inside your session.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 3 · BASIC SIGNAL FLOW (the builder) ════════════════════════════════ */

function PageSignalFlow({ ctx }: { ctx: PageCtx }) {
  const { shuffled } = useStableShuffle(CHANNEL_PATH, 'mix-flow');
  const [placed, setPlaced] = useState<StationId[]>([]);

  // W16 (2026-09-18): Android-only live region; silent on iOS. Building the signal
  // path is the whole exercise and the path read back to nobody.
  useEffect(() => {
    if (Platform.OS !== 'ios' || placed.length === 0) return;
    AccessibilityInfo.announceForAccessibility(
      placed.map((id) => CHANNEL_PATH.find((s) => s.id === id)!.name).join(', then '),
    );
  }, [placed]);
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const remaining = shuffled.filter((s) => !placed.includes(s.id));
  const goals = [{ label: 'Build the channel path in order', hit: solved }];
  const latched = useVisitGoals(ctx, goals);

  const tap = (id: StationId) => {
    const next = [...placed, id];
    setPlaced(next);
    if (next.length === STATION_ORDER.length) {
      if (isChannelOrderCorrect(next)) {
        setSolved(true);
        setFeedback('✓ That is the path most DAWs and consoles share. Some let you reorder it. Repeat it until you know it by heart.');
      } else {
        const m = firstOrderMistake(next);
        const s = CHANNEL_PATH.find((x) => x.id === m!.station)!;
        const f = CHANNEL_PATH.find((x) => x.id === m!.mustFollow)!;
        setFeedback(`Not yet — ${s.name} must go AFTER ${f.name}. (${f.blurb}) Tap RESET and follow the signal again.`);
      }
    }
  };

  return (
    <View style={styles.page}>
{/* BM-01 (owner 2026-11-15: "build waves 1 thru 3", D62): one plain first line; the lede is trimmed so the page reads no longer. */}
      <Lead>A channel is the path one sound takes through the mixer, from input to output. Audio flows through it in a set order. Some digital mixers and DAWs let you change that order, so check the one you use. Every later lesson in this lab builds on this path, so learn it well.</Lead>
      <Card>
        <Eyebrow>THE EIGHT STATIONS — STUDY THEM (ORDER HIDDEN)</Eyebrow>
        {shuffled.map((s) => (
          <View key={s.id} style={styles.flowRow} accessible accessibilityLabel={`${s.name}: ${s.blurb}`}>
            <View style={styles.flowBody}>
              <Text style={styles.flowName}>{s.name}</Text>
              <Text style={styles.flowBlurb}>{s.blurb}</Text>
            </View>
          </View>
        ))}
      </Card>
      <Card tone={solved ? 'ok' : 'plain'}>
        <Eyebrow>NOW BUILD THE PATH</Eyebrow>
        <Prompt>Tap the stations in signal order, from source to output. Work it out from what each one DOES.</Prompt>
        <FlowArt shuffled={shuffled.map((s) => s.id)} placed={placed} solved={solved} />
        <Text style={styles.builtLine} accessibilityLiveRegion="polite">
          {placed.length === 0 ? '—' : placed.map((id) => CHANNEL_PATH.find((s) => s.id === id)!.name).join(' → ')}
        </Text>
        <Row>
          {shuffled.map((s) => {
            const isPlaced = placed.includes(s.id);
            return <Btn key={s.id} label={isPlaced ? `✓ ${s.name}` : s.name} disabled={isPlaced || solved} selected={isPlaced} onPress={() => tap(s.id)} a11y={isPlaced ? `${s.name} placed` : `Place ${s.name} next`} />;
          })}
        </Row>
        {feedback ? <Body>{feedback}</Body> : null}
        <Btn
          label="RESET"
          disabled={placed.length === 0 || solved}
          onPress={() => {
            setPlaced([]);
            setFeedback(null);
          }}
          a11y="Reset the builder"
        />
      </Card>
      {solved ? (
        <Card tone="ok">
          <Eyebrow>THE STANDARD PATH — YOURS NOW</Eyebrow>
          {CHANNEL_PATH.map((s, i) => (
            <View key={s.id} style={styles.flowRow} accessible accessibilityLabel={`${i + 1}. ${s.name}: ${s.blurb}`}>
              <Text style={styles.flowNum}>{i + 1}</Text>
              <View style={styles.flowBody}>
                <Text style={styles.flowName}>{s.name}</Text>
                <Text style={styles.flowBlurb}>{s.blurb}</Text>
              </View>
            </View>
          ))}
        </Card>
      ) : null}
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 4 · GAIN STAGING ═══════════════════════════════════════════════════ */

function PageGainStaging({ ctx }: { ctx: PageCtx }) {
  const [verdict, setVerdict] = useState<null | 'a' | 'b' | 'same'>(null);
  // The louder-sounds-better trap, BLIND (cognition pass P2-2): the learner
  // votes on A vs B before learning that B is the same mix +3 dB; the reveal
  // then offers B matched back to A (i.e., identical audio — the point).
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'a', label: 'MIX A', settings: {}, masterDb: -3 },
      { id: 'b', label: 'MIX B', settings: {} },
      { id: 'c', label: 'B, MATCHED', settings: {}, matchTo: 'a' },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const heardAB = pb.heard.includes('a') && pb.heard.includes('b');
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Vote A vs B blind', hit: verdict != null },
    { label: 'Hear the reveal', hit: pb.heard.includes('c') },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  const sum = correlatedSumPeakDb(-6, 2);
  // SH-15 (owner 2026-11-15, D62): a mix pressed with sound off shows its
  // stored bar; while any bar is stored, the caption says so (checker
  // follow-up: "measured as they play" was false with sound off).
  const stored = Object.fromEntries(pb.studied.filter((id): id is 'a' | 'b' => id === 'a' || id === 'b').map((id) => [id, STORED_P4_LEVELS[id]]));
  const fromStore = Object.keys(stored).some((id) => !pb.measured[id]);
  const rightSide = fromStore ? 'Right: the two mixes below, measured in advance (sound is off, so NOT HEARD)' : 'Right: the two mixes below, measured as they play';
  return (
    <View style={styles.page}>
      <Lead>Healthy levels depend on HEADROOM, the space between your peaks and the ceiling, not on one magic number. You also need to know how loudness can fool your ears.</Lead>
      <Card tone="math">
        <Eyebrow>WHY HEADROOM</Eyebrow>
        <Body>Digital zero is a hard ceiling at the output and in a fixed-point file: anything that goes past it is clipped for good. Peaks also ADD UP: two identical −6 dB peaks landing together can reach {sum.toFixed(1)} dB. Eight tracks that each look “safe” can still overload the mix bus. So keep the peaks on every track comfortably below zero.</Body>
        <HeadroomArt measured={pb.measured} stored={stored} />
        {/* The answer waits for the blind vote (novice audit G4, 2026-11-14:
            the caption gave the vote away before it was cast). */}
        <Body>
          {verdict == null
            ? `Left: the worst case, identical peaks landing at once. ${rightSide}. Vote with your ears first, before you read the bars.`
            : `Left: the worst case, identical peaks landing at once. ${rightSide} — B’s bar sits 3 dB higher with nothing else changed.`}
        </Body>
      </Card>
      <Card>
        <Eyebrow>A OR B — BLIND</Eyebrow>
        <Prompt>Two mixes of the session. Play both, then vote: which one sounds better?</Prompt>
        <AbPlayer pb={pb} variants={variants.slice(0, 2)} />
        {heardAB && verdict == null ? (
          <Row>
            <Btn label="A SOUNDS BETTER" onPress={() => setVerdict('a')} a11y="Vote: A sounds better" />
            <Btn label="B SOUNDS BETTER" onPress={() => setVerdict('b')} a11y="Vote: B sounds better" />
            <Btn label="THEY’RE THE SAME" onPress={() => setVerdict('same')} a11y="Vote: they sound the same" />
          </Row>
        ) : null}
        {verdict != null ? (
          <>
            <Body>
              {verdict === 'b'
                ? 'Most people vote B. Here is the trap: B is the SAME mix, 3 dB louder — nothing else changed.'
                : verdict === 'a'
                  ? 'Interesting! Most people vote B. B is the SAME mix, 3 dB louder; louder usually FEELS better even when nothing else changed.'
                  : 'Good listening! They are the same mix — B is simply 3 dB louder, and louder usually FEELS better.'}{' '}
              Now play B, MATCHED — B pulled back to A’s measured loudness:
            </Body>
            <AbPlayer pb={pb} variants={[variants[0], variants[2]]} note="From here on, every comparison in this lab that changes loudness is level-matched by measured RMS (average level) before you judge it. Do the same in your own mixes." />
            {pb.heard.includes('c') ? <Body>✓ With the levels matched, B and A are the same. The pull toward the louder version never goes away, so professionals match levels before they judge.</Body> : null}
          </>
        ) : null}
      </Card>
      <UnderstandingCheck
        question="Your mix bus peaks at −0.2 dBFS and “feels powerful”. What does that peak level tell you?"
        options={['Great — close to zero means professional level', 'Almost no headroom — a louder chorus would clip', 'Fine, because the master fader can fix it later', 'Loud playback proves the mix is good']}
        correct={1}
        explain="−0.2 dBFS leaves 0.2 dB of headroom. Any louder moment will clip. Pull the whole mix down and keep working. The final loudness is set later with a meter, when you prepare the mix for delivery."
        wrong={[
          'A peak this close to zero is not a professional level. You have almost no headroom left to work with.',
          undefined,
          'Pulling the master down later hides the fact that earlier stages are already overloaded. Fix each level where it is set.',
          'Louder usually FEELS better. That is the trap this page warns you about.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

// Every page completes via its GOALS (useVisitGoals), never by mere visit.
export const MIXING_PAGES_A: PageDef[] = [
  { title: 'What Mixing Does', short: 'MIX', Component: PageWhatMixingDoes, manualDone: true },
  { title: 'Prepare the Session', short: 'PREP', Component: PagePrepare, manualDone: true },
  { title: 'Basic Signal Flow', short: 'FLOW', Component: PageSignalFlow, manualDone: true },
  { title: 'Gain Staging', short: 'GAIN', Component: PageGainStaging, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
  flowRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  flowNum: { color: colors.amber, fontFamily: fonts.mono, fontSize: 12, width: 18, textAlign: 'right', marginTop: 1 },
  flowBody: { flex: 1 },
  flowName: { color: colors.textPrimary, fontFamily: fonts.oswaldMedium, fontSize: 12.5, letterSpacing: 0.8 },
  flowBlurb: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  builtLine: { color: colors.textPrimary, fontFamily: fonts.mono, fontSize: 12, lineHeight: 17 },
});
