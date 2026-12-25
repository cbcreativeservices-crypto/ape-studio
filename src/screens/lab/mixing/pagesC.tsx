/**
 * Beginning Mixing — pages 8–11 (owner brief 2026-09-11; sections: Basic EQ in
 * Context · Basic Compression · Reverb & Delay · Auxes & Subgroups).
 * ALL COPY IS NEW — owner ratification pending
 * (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { AbPlayer, ConceptList, GoalChips, OpenLabLink, useMixPlayback, useVisitGoals, type MixVariant } from './kit';
import { PATH_TRUTHS, sendPathGain, vcaSilences, type Console as MixConsole } from './engine/routing.ts';
import type { MixSettings } from './audio/mixAudio.ts';
import { CompArt, DoubleRouteArt, MixMapArt, PrePostArt, SpaceArt, TermsArt, TRACK_COLOR, type TermKind } from './begArt';
import { EqPlot } from './advPlots';
import type { CompSettings } from './advArt';

/* ════ 8 · BASIC EQ IN CONTEXT (the masking solver) ═══════════════════════ */

/** The clash: guitar comp stabs sit right on the lead's range, both centred,
 *  guitar hot. Every solution below is a REAL settings change — the learner
 *  hears the fix, not a story about the fix. */
const CLASH: MixSettings = { gtr: { faderDb: 4 } };

const EQ_SOLUTIONS: { id: string; name: string; delta: MixSettings; note: string }[] = [
  { id: 'level', name: 'LEVEL — lower the guitar', delta: { gtr: { faderDb: -3 } }, note: 'The simplest fix. The guitar keeps its full tone — it just stops competing.' },
  { id: 'pan', name: 'PAN — split them apart', delta: { gtr: { faderDb: 4, pan: -60 }, keys: { pan: 45 } }, note: 'The levels stay the same. The guitar moves to one side and the keys to the other, so the lead has more room at the center.' },
  { id: 'eq', name: 'EQ — cut the guitar where the lead lives', delta: { gtr: { faderDb: 4, eq: { hz: 2600, gainDb: -6, q: 1.2 } } }, note: 'A cut in the collision zone. The guitar dips only where the lead needs the room.' },
  { id: 'hp', name: 'FILTER — high-pass the guitar', delta: { gtr: { faderDb: 4, hpHz: 350 } }, note: 'This removes the guitar’s low warmth from under the other parts. The change is subtle here, but it can help a lot in a busier mix.' },
  { id: 'mute', name: 'ARRANGEMENT — mute the guitar', delta: { gtr: { mute: true } }, note: 'This is the most drastic fix. The lead is completely clear, but you lose the guitar part. Sometimes that is the right choice.' },
];

function PageEqContext({ ctx }: { ctx: PageCtx }) {
  const [tried, setTried] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<string>('clash');
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'clash', label: 'THE CLASH', settings: CLASH },
      ...EQ_SOLUTIONS.map((s) => ({ id: s.id, label: s.name.split(' — ')[0], settings: s.delta, matchTo: 'clash' })),
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const goals = [
    { label: 'Hear the clash', hit: pb.heard.includes('clash') },
    { label: 'Hear two different fixes', hit: pb.heard.filter((h) => h !== 'clash').length >= 2 },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  const lastHeardFix = [...pb.heard].reverse().find((h) => h !== 'clash');
  // The trade-off follows the fix on the picture: a tap draws it with sound
  // off too, and the line under it used to wait for audio, saying "Audition a
  // fix" beside a picture titled FIX: EQ (novice audit G4, 2026-11-14).
  const lastNote = EQ_SOLUTIONS.find((s) => s.id === (pick !== 'clash' ? pick : lastHeardFix));
  return (
    <View style={styles.page}>
{/* BM-01 (owner 2026-11-15: "build waves 1 thru 3", D62): one plain first line; the lede is trimmed so the page reads no longer. */}
      <Lead>EQ means turning up or down only some frequencies of one sound: its low, middle or high part. In a mix it is about making tracks FIT, not sound good alone, and it is only one of several fixes for a frequency fight.</Lead>
      <Card>
        <Eyebrow>THE PROBLEM — LISTEN FIRST</Eyebrow>
        <Prompt>The guitar stabs and the lead line share the same range, both centered. Play THE CLASH: the lead’s fader has not moved, yet the lead feels buried.</Prompt>
        <AbPlayer pb={pb} variants={[variants[0]]} onPick={setPick} />
      </Card>
      <Card>
        <Eyebrow>FIVE LEGITIMATE FIXES — AUDITION THEM</Eyebrow>
        <Body>Each one applies a REAL change, level-matched to the clash. There is no single correct answer. Look for the smallest change that solves the problem for THIS song.</Body>
        <AbPlayer pb={pb} variants={variants.slice(1)} onPick={setPick} />
        <MixMapArt
          settings={variants.find((v) => v.id === pick)?.settings ?? CLASH}
          anchor="lead"
          only={['lead', 'gtr', 'keys']}
          title={pick === 'clash' ? 'THE CLASH · GTR +4 dB OVER THE LEAD' : `FIX: ${EQ_SOLUTIONS.find((f) => f.id === pick)!.name.split(' — ')[0]}`}
          state="LEAD RINGED"
        />
        {pick === 'eq' || pick === 'hp' ? (
          <EqPlot
            a11y={pick === 'eq' ? 'The guitar insert EQ: a 6 dB cut at 2.6 kilohertz, inside the lead’s range, shaded.' : 'The guitar insert high-pass at 350 hertz, rolling off the guitar’s low end near the bottom of the lead’s range, shaded.'}
            curves={[{ label: pick === 'eq' ? 'GTR EQ' : 'GTR HPF', color: TRACK_COLOR.gtr, bands: pick === 'eq' ? [{ hz: 2600, gainDb: -6, q: 1.2 }] : [{ hpHz: 350 }], bold: true }]}
            band={{ lo: 200, hi: 3000, label: 'WHERE THE LEAD PLAYS' }}
            h={170}
          />
        ) : null}
        {lastNote ? <Text style={styles.fixNote}>{lastNote.name}: {lastNote.note}</Text> : <Text style={styles.fixName}>Audition a fix to see its trade-off.</Text>}
      </Card>
      <Card tone="note">
        <Eyebrow>TWO HABITS THAT KEEP EQ HONEST</Eyebrow>
        <Body>Judge EQ IN CONTEXT. A track you EQ only in solo may sound great alone but not fit the mix. And after any boost, ask: did that fix the tone, or just make the track LOUDER? (If louder: undo, and match levels before judging.) For the full EQ toolkit — shelves, Q, dynamic EQ — the EQ Lab goes deep; this page is about the mix decision.</Body>
        <OpenLabLink route="EqLabHome" label="OPEN THE EQ LAB" />
      </Card>
      <UnderstandingCheck
        question="Kick and bass blur into one woolly low end. What is a good first move?"
        options={['Boost the kick’s low end so it clearly wins the range', 'Give one of them the very bottom; carve the other around it', 'Turn both of them up so both stay audible', 'Add a sub-bass enhancer across the mix bus']}
        correct={1}
        explain="Two sounds that fill the same low range blur together. First decide which one gets the very bottom (kick OR bass). Then clear the other one out of that range with a cut, a filter, or a lower level."
        wrong={[
          'Boosting the kick adds MORE energy to the crowded octave — the blur gets louder, not clearer.',
          undefined,
          'Turning both up makes the low end swallow the rest of the mix. They still share the same range, so the blur stays.',
          'An enhancer on the mix bus adds even more low end to the whole mix. Fix the two tracks that are fighting.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 9 · BASIC COMPRESSION ══════════════════════════════════════════════ */

const COMP_PARAMS = [
  { id: 'threshold', name: 'THRESHOLD', blurb: 'The level where the compressor starts working. Below it: untouched.' },
  { id: 'ratio', name: 'RATIO', blurb: 'How firmly it turns down what crosses the threshold. 4:1 = every 4 dB over the threshold comes out as 1 dB over.' },
  { id: 'attack', name: 'ATTACK', blurb: 'How fast it grabs. This shapes the FRONT of every note — the punch.' },
  { id: 'release', name: 'RELEASE', blurb: 'How fast it lets go. This shapes the TAIL of every note and changes how the groove feels.' },
  { id: 'makeup', name: 'MAKEUP GAIN', blurb: 'Restores the level the compression removed — so you can compare honestly.' },
] as const;

const SNARE_ONLY: MixSettings = { kick: { mute: true }, perc: { mute: true }, bass: { mute: true }, gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true } };

function PageCompression({ ctx }: { ctx: PageCtx }) {
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<string>('slow');
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'dry', label: 'NO COMP', settings: SNARE_ONLY },
      { id: 'fast', label: 'FAST ATTACK', settings: { ...SNARE_ONLY, snare: { comp: { thresholdDb: -30, ratio: 6, attackMs: 0.4, releaseMs: 90, lookaheadMs: 2 } } }, matchTo: 'dry' },
      { id: 'slow', label: 'SLOW ATTACK', settings: { ...SNARE_ONLY, snare: { comp: { thresholdDb: -30, ratio: 6, attackMs: 30, releaseMs: 90, lookaheadMs: 2 } } }, matchTo: 'dry' },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const heardAll = ['dry', 'fast', 'slow'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Open all five parameters', hit: opened.size >= COMP_PARAMS.length },
    { label: 'Hear dry, fast and slow attack', hit: heardAll },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>A compressor is an automatic fader that reacts in milliseconds. What it really changes is the SHAPE of every note: how fast the level is pulled down, and how fast it comes back.</Lead>
      <Card>
        <Eyebrow>THE FIVE PARAMETERS</Eyebrow>
        <ConceptList items={COMP_PARAMS.map((p) => ({ id: p.id, name: p.name, blurb: p.blurb }))} opened={opened} onOpen={(id) => setOpened((s) => new Set(s).add(id))} />
      </Card>
      <Card>
        <Eyebrow>HEAR THE ENVELOPE CHANGE</Eyebrow>
        <Prompt>Here is the snare alone, three ways, all level-matched: no compressor, a fast attack and a slow attack. The last two share the same threshold and ratio, and only ATTACK differs. Listen to the front of each hit.</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={setPick} note="Loudness is matched, so the difference you hear is the shape of each hit, called its envelope. Which one you PREFER depends on the song, and the choice is yours." />
        <CompArt settings={(variants.find((v) => v.id === pick)?.settings.snare?.comp as CompSettings | undefined) ?? null} />
        <Text style={styles.fixName}>The picture follows the button you press: the compressor’s knobs at that version’s settings, one real snare hit from the session, before compression (gray) and after it (amber), and the gain the compressor applies.</Text>
      </Card>
      <Card tone="note">
        <Eyebrow>THE HONEST COMPARISON RULE</Eyebrow>
        <Body>A compressor without makeup gain sounds “worse” (quieter); with generous makeup it sounds “better” (louder). Neither tells you if the compression itself helped. Compare with the compressor on and bypassed at MATCHED loudness. This lab matches it for you; in your DAW, you do it with makeup gain.</Body>
      </Card>
      <UnderstandingCheck
        question="You want the snare to keep its crack but sit steadier in the mix. Which parameter matters most here?"
        options={['Ratio — reach for more of it', 'Attack — slow it down so the crack escapes the clamp', 'Makeup gain — turn the whole thing up after', 'Threshold — set it above the snare entirely']}
        correct={1}
        explain="Attack decides whether the transient (the crack at the very start) gets through before the compressor turns the level down. With a slower attack, the crack passes and the body gets controlled. Ratio decides how firmly the level is turned down; attack decides WHAT gets caught."
        wrong={[
          'Ratio sets how hard everything caught is turned down — it cannot tell the crack apart from the body.',
          undefined,
          'Makeup gain only turns the level back up afterward. By then the compressor has already shaped each hit.',
          'A threshold the snare never crosses means no compression at all, so the snare gets no steadier.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 10 · REVERB & DELAY (shared space) ═════════════════════════════════ */

function PageReverbDelay({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const [pick, setPick] = useState<string>('shared');
  // The shared plate EVERY send feeds — without sharedVerb on the variant the
  // sends render silent (cognition audit P1-1: the page briefly shipped three
  // identical renders; never let that regress).
  const PLATE = { space: 'plate' as const, returnDb: 0 };
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'dry', label: 'BONE DRY', settings: {} },
      {
        id: 'shared',
        label: 'ONE SHARED ROOM',
        settings: { lead: { verbSendDb: -10 }, snare: { verbSendDb: -12 }, gtr: { verbSendDb: -14 }, bgv: { verbSendDb: -12 } },
        sharedVerb: PLATE,
        matchTo: 'dry',
      },
      {
        id: 'drown',
        label: 'DROWNED',
        settings: { lead: { verbSendDb: 2 }, snare: { verbSendDb: 0 }, gtr: { verbSendDb: 0 }, keys: { verbSendDb: 0 }, bgv: { verbSendDb: 2 } },
        sharedVerb: PLATE,
        matchTo: 'dry',
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const heardAll = ['dry', 'shared', 'drown'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Hear dry, shared, and drowned', hit: heardAll },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
{/* BM-01 (owner 2026-11-15: "build waves 1 thru 3", D62): one plain first line; the lede is trimmed so the page reads no longer. */}
      <Lead>Reverb is the sound of a room; delay is a distinct echo. Both answer the DEPTH question: what is close, what is far? A good start is one shared space, fed by sends (copies of each track), so the parts belong together.</Lead>
      <Card>
        <Eyebrow>THE DEPTH VOCABULARY</Eyebrow>
        <Body>DRY/WET sets how much reverb (wet) you hear next to the plain sound (dry). On a return fed by sends, set the reverb 100 % wet; the send sets how much reverb you hear. PRE-DELAY is the gap before the reverb starts, and a longer gap keeps the source up front. DECAY is how long the reverb takes to fade. A short reverb places a part in a room; a long reverb makes it sound bigger and dreamier. Delays locked to the tempo blend into the groove; delays that are not locked stand out more.</Body>
      </Card>
      <Card>
        <Eyebrow>ONE ROOM GLUES THE BAND</Eyebrow>
        <Prompt>Three versions, level-matched: no space at all, a single shared plate reverb fed by four sends, and everything drowned.</Prompt>
        <SpaceArt settings={variants.find((v) => v.id === pick)?.settings ?? {}} on={pick !== 'dry'} />
        <AbPlayer pb={pb} variants={variants} onPick={setPick} note="The shared room is ONE reverb with four sends into it — the parts start to feel like they were played in the same place. Drowned is a common beginner mix: when every part has that much reverb, nothing sounds close anymore." />
      </Card>
      <UnderstandingCheck
        question="Why feed one shared reverb from sends instead of inserting a separate reverb on each track?"
        options={['It saves CPU — one reverb instead of eight is the main engineering point', 'Shared space glues the parts, and sends keep each dry level intact', 'Insert reverbs are lower quality than send reverbs by design', 'Because classic professional consoles only ever had one reverb']}
        correct={1}
        explain="A send is an adjustable COPY: the dry track keeps playing at full strength while its copy goes to the shared reverb. When the parts share the SAME room, they sound like one band playing in one place, not like eight tracks in eight different rooms."
        wrong={[
          'It does save CPU — but that is a bonus, not the reason. The reason is that the parts sound like they belong together.',
          undefined,
          'An insert reverb can be the very same reverb. The difference is routing: an insert processes the WHOLE signal, and a send feeds the reverb a copy.',
          'Engineers do not share a reverb today just because of old gear. They do it because the parts share one space while each keeps its own dry level.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 11 · AUXES & SUBGROUPS (the six terms, live) ═══════════════════════ */

const CUE_CONSOLE: MixConsole = {
  channels: [
    { id: 'lead', name: 'LEAD', faderDb: 0, mute: false, out: 'mix', sends: { verb: { levelDb: -8, tap: 'post' }, cue: { levelDb: -4, tap: 'pre' } }, vca: undefined },
  ],
  subgroups: [],
  auxes: [
    { id: 'verb', name: 'REVERB', faderDb: 0, out: 'mix' },
    { id: 'cue', name: 'SINGER’S HEADPHONES', faderDb: 0, out: 'mix' },
  ],
  vcas: [],
};

/** Page 11 (split from one overloaded page — cognition pass P2-4): the six
 *  terms alone, learned by what actually TRAVELS. */
function PageSixTerms({ ctx }: { ctx: PageCtx }) {
  const [openedTerms, setOpenedTerms] = useState<Set<string>>(new Set());
  const [lastTerm, setLastTerm] = useState<TermKind | null>(null);
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Open all six terms', hit: openedTerms.size >= PATH_TRUTHS.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
{/* BM-01 (owner 2026-11-15: "build waves 1 thru 3", D62): one plain first line; the lede is trimmed so the page reads no longer. */}
      <Lead>Routing means where each sound goes after its channel. Six terms cover most of it, and people often mix them up. Learn them by what actually TRAVELS: audio, or only control.</Lead>
      <Card>
        <Eyebrow>WHAT EACH ONE ACTUALLY DOES</Eyebrow>
        {/* BM-02 (owner 2026-11-15: "build waves 1 thru 3", D62): the drawing
            sits ABOVE the six terms, so the path each tap lights stays in sight
            on a phone (it was pushed below the fold as the terms opened). */}
        <TermsArt focus={lastTerm} />
        {PATH_TRUTHS.map((p) => {
          const open = openedTerms.has(p.kind);
          return (
            <View key={p.kind} style={styles.termRow}>
              <Btn label={open ? `✓ ${p.name}` : p.name} tone={open ? 'primary' : 'plain'} selected={open} onPress={() => {
                  setOpenedTerms((s) => new Set(s).add(p.kind));
                  setLastTerm(p.kind);
                }} a11y={`Open ${p.name}`} />
              {open ? (
                <Text style={styles.termNote}>
                  {p.purpose} {p.carriesAudio ? 'Audio flows through it.' : p.remoteGainControl ? 'No audio flows through it — control only.' : p.isRenderedFile ? 'It is a delivered file, not a live path.' : 'No audio passes through the group itself.'}
                </Text>
              ) : null}
            </View>
          );
        })}
      </Card>
      <UnderstandingCheck
        question="Drum SUBGROUP vs drum VCA — what is the real difference?"
        options={['They are simply two names for the same drum rig', 'Audio sums THROUGH a subgroup; a VCA only moves the gains together', 'A VCA sounds noticeably warmer than a subgroup does', 'Subgroups are the analog version; VCAs are the digital one']}
        correct={1}
        explain="Audio flows THROUGH a subgroup — so one compressor there squeezes the whole kit. A VCA is remote control for the channel gains: convenient, but there is no summed path to process."
        wrong={[
          'They are routinely confused, and the difference decides whether shared processing is even possible.',
          undefined,
          'Neither has a sound — one is a signal path, and the other only controls levels.',
          'Both exist in analog and digital consoles alike — the technology is not the difference.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/** Page 12: pre/post-fader behaviour + the double-routing detective — the
 *  send-as-a-copy idea, given room to breathe after the six terms. */
function PagePrePost({ ctx }: { ctx: PageCtx }) {
  const [faderPulled, setFaderPulled] = useState(false);
  const [detective, setDetective] = useState<null | 'right' | 'wrong'>(null);
  const [checkDone, setCheckDone] = useState(false);

  const ch = { ...CUE_CONSOLE.channels[0], faderDb: faderPulled ? -60 : 0 };
  const verbGain = sendPathGain(ch, 'verb', CUE_CONSOLE);
  const cueGain = sendPathGain(ch, 'cue', CUE_CONSOLE);

  // W16 (2026-09-18): Android-only live region. Pre versus post IS this page's
  // lesson, and the proof is this line changing when the fader moves — which a
  // screen reader was never told. Keyed on the two booleans, so only a real
  // change in what is receiving speaks.
  const busKey = `${verbGain > 0}|${cueGain > 0}`;
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.announceForAccessibility(
      `Reverb, post-fader: ${verbGain > 0 ? 'receiving' : 'silent'}. Headphones, pre-fader: ${cueGain > 0 ? 'receiving' : 'silent'}.`,
    );
  }, [busKey]);

  const goals = [
    { label: 'Pull the lead fader all the way down', hit: faderPulled },
    { label: 'Solve the double-routing case', hit: detective === 'right' },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>A send is a COPY of your channel, and it matters WHERE the copy is taken. A post-fader copy is taken after the fader, so it follows your fader moves. A pre-fader copy is taken before the fader, so it ignores them.</Lead>
      <Card>
        <Eyebrow>PRE VS POST, WHERE IT MATTERS</Eyebrow>
        <Prompt>The singer’s headphone mix (the cue mix) is fed by a PRE-fader send; the reverb by a POST-fader send. Pull the lead’s fader all the way down and watch what each destination receives.</Prompt>
        <Row>
          <Btn label={faderPulled ? 'FADER: PULLED (−∞)' : 'FADER: 0 dB'} tone={faderPulled ? 'primary' : 'plain'} selected={faderPulled} onPress={() => setFaderPulled((v) => !v)} a11y="Toggle the lead fader between 0 dB and pulled down" />
        </Row>
        <PrePostArt faderDb={ch.faderDb} cueOn={cueGain > 0} verbOn={verbGain > 0} />
        <Text style={styles.busLine} accessibilityLiveRegion="polite">
          REVERB (post): {verbGain > 0 ? 'receiving' : 'SILENT'} · HEADPHONES (pre): {cueGain > 0 ? 'receiving' : 'SILENT'}
        </Text>
        <Body>{faderPulled ? 'The reverb went silent, because a post-fader send follows the fader. The singer still hears their own voice, because a pre-fader send ignores the fader. That is why cue mixes are usually pre-fader and effects are usually post-fader. Mixers differ, so always check yours.' : 'Both destinations receive. Now pull the fader.'}</Body>
      </Card>
      <Card>
        <Eyebrow>THE DOUBLE-ROUTING CASE</Eyebrow>
        <Prompt>Symptom: the lead sounds much louder than its fader says, and pulling the fader halfway barely changes it. In the routing, you find that the output goes to MIX and an old PRE-fader send also goes to MIX, at full level. What happened?</Prompt>
        <Row>
          <Btn label="THE FADER IS BROKEN" tone={detective === 'wrong' ? 'danger' : 'plain'} onPress={() => setDetective('wrong')} a11y="Answer: the fader is broken" />
          <Btn label="TWO LIVE PATHS TO THE MIX" tone={detective === 'right' ? 'primary' : 'plain'} onPress={() => setDetective('right')} a11y="Answer: two live paths to the mix" />
        </Row>
        {detective === 'right' ? <DoubleRouteArt /> : null}
        {detective === 'right' ? <Body>✓ The channel reaches the mix TWICE — main out plus the forgotten send’s copy. The fader controls only one of them. Turn off the extra path, and the fader controls the whole level again.</Body> : null}
        {detective === 'wrong' ? <Body>The fader works, but it controls only one path. The clue is “barely changes”: something ELSE also carries this channel to the mix. Look at the send.</Body> : null}
      </Card>
      <UnderstandingCheck
        question="Mid-take, the engineer nudges the lead’s FADER down 4 dB. What does the singer hear in headphones fed by a PRE-fader send?"
        options={['Their voice drops by the same 4 dB', 'No change — the pre-fader copy ignores the fader', 'Their voice disappears entirely from the cue', 'Only the reverb in the cue gets quieter']}
        correct={1}
        explain="Pre-fader means the copy is tapped BEFORE the fader, so fader moves never reach the singer’s headphones. That is the whole point: the engineer can mix freely without changing what the singer hears."
        wrong={[
          'That is what a POST-fader feed would do — and why cues are rarely fed post.',
          undefined,
          'Nothing was muted. The fader moved 4 dB, and the pre-fader copy is taken before the fader.',
          'In this setup, the headphones get only the pre-fader send. The reverb is a separate destination, fed by a post-fader send.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

export const MIXING_PAGES_C: PageDef[] = [
  { title: 'Basic EQ in Context', short: 'EQ', Component: PageEqContext, manualDone: true },
  { title: 'Basic Compression', short: 'COMP', Component: PageCompression, manualDone: true },
  { title: 'Reverb & Delay', short: 'SPACE', Component: PageReverbDelay, manualDone: true },
  { title: 'The Six Routing Terms', short: 'TERMS', Component: PageSixTerms, manualDone: true },
  { title: 'Pre/Post & the Double Route', short: 'SENDS', Component: PagePrePost, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
  fixRow: { gap: 4 },
  fixName: { color: colors.textSecondary, fontFamily: fonts.barlowMedium, fontSize: 12.5 },
  fixNote: { color: colors.green, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  termRow: { gap: 4 },
  termNote: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  busLine: { color: colors.amber, fontFamily: fonts.mono, fontSize: 12.5 },
});
