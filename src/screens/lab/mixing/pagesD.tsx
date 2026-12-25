/**
 * Beginning Mixing — pages 12–15 (owner brief 2026-09-11; sections: Basic
 * Automation · Check & Finish · Basic Export · the guided FINAL EXERCISE).
 * ALL COPY IS NEW — owner ratification pending
 * (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { AbPlayer, ConceptList, GoalChips, MiniConsole, MixMantra, countTouched, useMixPlayback, useVisitGoals, type MixVariant } from './kit';
import { TRACK_IDS } from './engine/mixModel.ts';
import type { MixSettings } from './audio/mixAudio.ts';
import { BounceArt, MixMapArt } from './begArt';
import { AutomationLanes } from './advPlots';

/* ════ 12 · BASIC AUTOMATION ══════════════════════════════════════════════ */

/** A serviceable static base so the automation contrast is heard in a MIX,
 *  not on a wall (bars 1–2 read as the verse, 3–4 as the chorus). */
export const AUTO_BASE: MixSettings = {
  kick: { faderDb: -2 },
  snare: { faderDb: -4 },
  perc: { faderDb: -10, pan: 40 },
  bass: { faderDb: -5 },
  gtr: { faderDb: -9, pan: -45 },
  keys: { faderDb: -11, pan: 45 },
  lead: { faderDb: -3 },
  bgv: { faderDb: -14, pan: -30 },
};

function PageAutomation({ ctx }: { ctx: PageCtx }) {
  const [liftDb, setLiftDb] = useState(3);
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'static', label: 'STATIC', settings: AUTO_BASE },
      {
        id: 'auto',
        label: 'AUTOMATED',
        settings: {
          ...AUTO_BASE,
          lead: { ...AUTO_BASE.lead, auto: { verseDb: 0, chorusDb: liftDb } },
          bgv: { ...AUTO_BASE.bgv, auto: { verseDb: -60, chorusDb: 8 } },
          perc: { ...AUTO_BASE.perc, auto: { verseDb: -4, chorusDb: 0 } },
        },
        matchTo: 'static',
      },
    ],
    [liftDb],
  );
  const pb = useMixPlayback(variants);
  const goals = [
    { label: 'Hear static vs automated', hit: pb.heard.includes('static') && pb.heard.includes('auto') },
    { label: 'Change the chorus lift', hit: liftDb !== 3 },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>A static mix answers four of the five questions. MOVEMENT — how the mix changes from section to section — is answered with automation: rides, mutes, and sends that follow the song.</Lead>
      <Card>
        <Eyebrow>THE MOVES</Eyebrow>
        <Body>Volume rides are fader moves that follow the song, like bringing the vocal up for the hook or raising one quiet word. Mutes hold a part back so its entrance stands out. You can also automate pan moves, raise a send, or add a delay throw (an echo on just one word, like the last word of the verse). Together, these moves help tell the song’s story.</Body>
      </Card>
      <Card>
        <Eyebrow>VERSE → CHORUS, TWO WAYS</Eyebrow>
        <Prompt>Bars 1–2 are the “verse”, bars 3–4 the “chorus”. STATIC plays one balance throughout. In the chorus, AUTOMATED raises the lead by the LIFT you choose, brings the backing pad IN, and turns the percussion up.</Prompt>
        <Row>
          <Btn label="LIFT +1" tone={liftDb === 1 ? 'primary' : 'plain'} selected={liftDb === 1} onPress={() => setLiftDb(1)} a11y="Chorus lift plus one dB" />
          <Btn label="LIFT +3" tone={liftDb === 3 ? 'primary' : 'plain'} selected={liftDb === 3} onPress={() => setLiftDb(3)} a11y="Chorus lift plus three dB" />
          <Btn label="LIFT +6" tone={liftDb === 6 ? 'primary' : 'plain'} selected={liftDb === 6} onPress={() => setLiftDb(6)} a11y="Chorus lift plus six dB" />
        </Row>
        <AutomationLanes
          rides={[
            { name: 'LEAD', verseDb: 0, chorusDb: liftDb },
            { name: 'BGV', verseDb: -60, chorusDb: 8 },
            { name: 'PERC', verseDb: -4, chorusDb: 0 },
          ]}
        />
        <AbPlayer pb={pb} variants={variants} note="Level-matched overall — what you hear is CONTRAST, not loudness. Notice how +1 is barely a lift and +6 is a big change. Choose what suits the song. The lanes above are the AUTOMATED version’s rides, on top of each fader." />
      </Card>
      <UnderstandingCheck
        question="The chorus needs to feel bigger, but the whole mix is already as loud as it can be. How can automation help?"
        options={['Push the mix bus up for the chorus anyway', 'Make the VERSE smaller so the chorus grows by contrast', 'Add another compressor across the whole chorus', 'Widen everything for the entire song’s length']}
        correct={1}
        explain="Bigness is relative. If the chorus cannot get any louder, make the verse smaller: mute a pad, lower the percussion, or use less reverb. The same chorus then feels much bigger."
        wrong={[
          'The mix is already at the ceiling. Pushing it higher gives you clipping, not a bigger chorus.',
          undefined,
          'Compression makes it denser, not bigger — and the ceiling problem remains.',
          'If the whole song is wide, listeners get used to it almost at once. A section feels big because it contrasts with the one before.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 13 · CHECK & FINISH ════════════════════════════════════════════════ */

const FINISH_HABITS = [
  { id: 'bypass', name: 'Bypass-compare, matched', why: 'Everything off vs everything on, at matched loudness. Is the processing actually helping?' },
  { id: 'refs', name: 'References, matched', why: 'Compare with your reference mixes, matched for perceived loudness. It can be humbling, but it is worth it.' },
  { id: 'quiet', name: 'Listen QUIETLY', why: 'At whisper level, what you mostly hear is the balance. If the anchor still leads, the balance is working.' },
  { id: 'mono', name: 'Check mono', why: 'People will hear your mix in mono, from one speaker in a shop or a phone on a table. Make sure nothing important vanishes.' },
  { id: 'systems', name: 'Headphones AND speakers', why: 'Every playback system changes the sound in its own way. Trust what you hear on all of them.' },
  { id: 'breaks', name: 'Take breaks', why: 'Ears get used to a sound within minutes and get tired over hours. You judge a mix better with fresh ears.' },
] as const;

function PageCheckFinish({ ctx }: { ctx: PageCtx }) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [mono, setMono] = useState(false);
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'mix', label: 'THE MIX', settings: AUTO_BASE },
      { id: 'mono', label: 'IN MONO', settings: AUTO_BASE, mono: true, matchTo: 'mix' },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const goals = [
    { label: 'Open all six habits', hit: seen.size >= FINISH_HABITS.length },
    { label: 'Run the mono check', hit: pb.heard.includes('mono') },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>A mix is finished when it passes your checks, not when it feels finished at 1 a.m. These six habits help a mix work everywhere, not only in the room where you made it.</Lead>
      <Card>
        <Eyebrow>THE FINISHING HABITS</Eyebrow>
        <ConceptList items={FINISH_HABITS.map((h) => ({ id: h.id, name: h.name, blurb: h.why }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
      </Card>
      <Card>
        <Eyebrow>RUN ONE NOW</Eyebrow>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setMono(id === 'mono')} note="This is the demo balance in stereo and folded to mono, at matched loudness. On your own mixes, folding to mono can make hard-panned parts quieter, and wide, out-of-phase effects can vanish." />
        <MixMapArt settings={AUTO_BASE} mono={mono} title={mono ? 'THE MIX · FOLDED TO MONO' : 'THE MIX · STEREO'} state={mono ? 'MONO FOLD' : 'STEREO'} />
      </Card>
      <UnderstandingCheck
        question="After three hours of mixing, everything sounds dull, so you reach for a big treble boost. What should you do now?"
        options={['Boost — trust exactly what you hear right now', 'Take a break — tired ears are the most likely cause', 'Boost, but on the mix bus so it is done efficiently', 'Switch over to headphones and boost it there instead']}
        correct={1}
        explain="Long, loud listening dulls your hearing most in the upper mids and highs — the mix probably did not get darker; your ears got tired. Come back fresh, THEN judge. Knowing when not to decide is part of finishing a mix."
        wrong={[
          'Right now is exactly when your judgment is least trustworthy — ask why everything went dull at once.',
          undefined,
          'That is only a quicker way to make a change you may regret in the morning. Where you add the boost is not the problem.',
          'Headphones will not help, because you are still listening with the same tired ears.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 14 · BASIC EXPORT ══════════════════════════════════════════════════ */

function PageExport({ ctx }: { ctx: PageCtx }) {
  const [rate, setRate] = useState<null | '44.1' | '48'>(null);
  const [depth, setDepth] = useState<null | '16' | '24'>(null);
  const [named, setNamed] = useState(false);
  const [inspected, setInspected] = useState(false);
  // The inspection inspects a BOUNCE, so it waits for one: it used to pass
  // with no sample rate chosen (novice audit G4, 2026-11-14).
  const [tooEarly, setTooEarly] = useState(false);
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Choose rate & depth', hit: rate != null && depth != null },
    { label: 'Build the file name', hit: named },
    { label: 'Inspect the bounce', hit: inspected },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
{/* BM-01 (owner 2026-11-15: "build waves 1 thru 3", D62): one plain first line; the lede is trimmed so the page reads no longer. */}
      <Lead>The exported file is what other people hear. Sample rate is how many snapshots of the sound are taken each second; bit depth is how finely each is measured. Set both, name the file clearly, and inspect it.</Lead>
      <Card>
        <Eyebrow>FORMAT — MATCH THE SESSION, DELIVER WHAT’S ASKED</Eyebrow>
        <Body>Default: export at the SESSION’s sample rate and 24-bit. Don’t change the sample rate without a reason. 44.1 kHz / 16-bit is the CD format; streaming masters are commonly delivered at 24-bit. If a client gives you a spec, follow it.</Body>
        <Text style={styles.microLabel}>SAMPLE RATE</Text>
        <Row>
          <Btn label="44.1 kHz" tone={rate === '44.1' ? 'primary' : 'plain'} selected={rate === '44.1'} onPress={() => setRate('44.1')} a11y="Choose 44.1 kilohertz" />
          <Btn label="48 kHz (session rate)" tone={rate === '48' ? 'primary' : 'plain'} selected={rate === '48'} onPress={() => setRate('48')} a11y="Choose 48 kilohertz, the session rate" />
        </Row>
        <Text style={styles.microLabel}>BIT DEPTH</Text>
        <Row>
          <Btn label="16-BIT" tone={depth === '16' ? 'primary' : 'plain'} selected={depth === '16'} onPress={() => setDepth('16')} a11y="Choose 16 bit" />
          <Btn label="24-BIT" tone={depth === '24' ? 'primary' : 'plain'} selected={depth === '24'} onPress={() => setDepth('24')} a11y="Choose 24 bit" />
        </Row>
        {rate && depth ? <Body>{rate === '48' && depth === '24' ? '✓ Session rate, 24-bit — the no-surprises default for a mix handoff.' : 'This is fine when a delivery spec asks for it. Just make sure you chose it on PURPOSE. The usual default is the session rate at 24-bit.'}</Body> : null}
        {depth === '16' ? <Body>Dropping to 16-bit? Turn on dither when you export. It adds a very faint noise so that rounding to 16 bits does not add a gritty sound.</Body> : null}
      </Card>
      <Card>
        <Eyebrow>NAME IT LIKE YOU MEAN TO FIND IT</Eyebrow>
        <Prompt>“final_FINAL_2.wav” tells you almost nothing. A good name gives the song, the version, and the date:</Prompt>
        <Btn label={named ? '✓ OurSong_Mix_v3_2026-09-11.wav' : 'BUILD: OurSong_Mix_v3_2026-09-11.wav'} tone={named ? 'primary' : 'plain'} selected={named} onPress={() => setNamed(true)} a11y="Build the file name: Our Song, mix, version three, September 11, 2026" />
        {named ? <Body>It gives the song, what the file is, the version and the date. Six months from now, this name will still tell you what you need to know.</Body> : null}
      </Card>
      <Card>
        <Eyebrow>INSPECT THE BOUNCE — ALWAYS</Eyebrow>
        <Prompt>Every export gets opened and checked before it ships. The list:</Prompt>
        <Body>Play the START (first note cut off? count-in left in?), the END (reverb tail cut off?), scan the waveform for clipping, confirm the duration, and listen for anything missing — a muted return, a bypassed insert, or a silent left or right side.</Body>
        <BounceArt rate={rate} depth={depth} named={named} inspected={inspected} />
        <Btn label={inspected ? '✓ BOUNCE INSPECTED' : 'RUN THE INSPECTION'} tone={inspected ? 'primary' : 'plain'} selected={inspected} onPress={() => (rate && depth ? setInspected(true) : setTooEarly(true))} a11y="Run the bounce inspection" />
        {inspected ? <Body>✓ Start clean · end tail complete · no clipped samples · length correct · all parts present. Do THIS check on every export, every time.</Body> : null}
        {!inspected && tooEarly && !(rate && depth) ? <Body>No bounce yet: choose a SAMPLE RATE and a BIT DEPTH above first. You inspect the file you actually exported.</Body> : null}
      </Card>
      <UnderstandingCheck
        question="Your bounce plays fine, then stops at 3:40 — but the song runs 3:55. What most likely happened?"
        options={['The exported file is corrupt; export again and hope', 'The export range ended early and truncated the tail', 'Fifteen seconds of end silence is normal in WAV files', 'The mastering stage will restore the missing ending']}
        correct={1}
        explain="A truncated tail almost always means the export selection ended early — the last fifteen seconds were outside the range. It is one of the most common export mistakes, and checking the END of the file catches it."
        wrong={[
          'A corrupt file often will not open at all — one that plays fine, then stops at the same point every time, usually points at a setting, not damage.',
          undefined,
          'Trailing SILENCE can be normal — a tail that CUTS OFF is not. Listen to how it ends.',
          'Mastering polishes what exists. It cannot invent the missing fifteen seconds.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 15 · THE FINAL EXERCISE ════════════════════════════════════════════ */

/** The final's steps: VERIFIED where the page can observe the work (console
 *  state, listening), ON-YOUR-HONOR only where it genuinely cannot see (your
 *  own DAW session) — cognition pass P2-3. */
type FinalStep = { id: string; name: string; blurb: string; verified: boolean };
const FINAL_STEPS: FinalStep[] = [
  { id: 'organize', name: '1 · Organize', blurb: 'Session prepped: named, ordered, cleaned, headroom left, untouched version saved. (On your honor — the app cannot see your session.)', verified: false },
  { id: 'static', name: '2 · Static mix', blurb: 'Shape at least five tracks on the console below — anchor, balance, pan.', verified: true },
  { id: 'masking', name: '3 · Fix one masking fight', blurb: 'Clear one collision with level, pan or MUTE on the console below (in your own session, a high-pass or an EQ cut often does this job). Tap when done.', verified: true },
  { id: 'comp', name: '4 · One compressor', blurb: 'YOUR MIX already has a compressor on the lead. Play it and listen for a steadier lead.', verified: true },
  { id: 'verb', name: '5 · One shared reverb', blurb: 'YOUR MIX already sends the lead and snare to one shared reverb. Play it and listen for the shared space.', verified: true },
  { id: 'auto', name: '6 · Automate the lead', blurb: 'YOUR MIX already raises the lead in the chorus. Play it and listen for the lift.', verified: true },
  { id: 'mono', name: '7 · Mono check', blurb: 'Play the YOURS, MONO version and check that nothing important disappears.', verified: true },
  { id: 'export', name: '8 · Export & inspect', blurb: 'Export at the session rate and 24-bit, with a clear file name. Then check the start and the end, and look for clipping. (On your honor.)', verified: false },
];

function PageFinal({ ctx }: { ctx: PageCtx }) {
  const [mix, setMix] = useState<MixSettings>({});
  const [tapped, setTapped] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<string>('final');
  const touched = countTouched(mix, TRACK_IDS);
  const maskingMove = TRACK_IDS.some((id) => mix[id]?.hpHz || mix[id]?.eq);
  // The full final settings — used by BOTH the stereo and mono variants, so
  // "YOURS, MONO" folds the SAME mix it claims to (cognition pass P2-3).
  const finalSettings = useMemo<MixSettings>(
    () => ({
      ...mix,
      lead: { ...(mix.lead ?? {}), comp: { thresholdDb: -26, ratio: 3, attackMs: 12, releaseMs: 120 }, verbSendDb: -10, auto: { verseDb: 0, chorusDb: 3 } },
      snare: { ...(mix.snare ?? {}), verbSendDb: -12 },
    }),
    [mix],
  );
  const PLATE = { space: 'plate' as const, returnDb: 0 };
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'wall', label: 'WHERE YOU STARTED', settings: {} },
      { id: 'final', label: 'YOUR MIX', settings: finalSettings, sharedVerb: PLATE, matchTo: 'wall' },
      { id: 'mono', label: 'YOURS, MONO', settings: finalSettings, sharedVerb: PLATE, mono: true, matchTo: 'wall' },
    ],
    [finalSettings],
  );
  const pb = useMixPlayback(variants);
  const heardFinal = pb.heard.includes('final');
  const stepDone = (s: FinalStep): boolean => {
    switch (s.id) {
      case 'static':
        return touched >= 5;
      case 'masking':
        return maskingMove || tapped.has('masking');
      case 'comp':
      case 'verb':
      case 'auto':
        return heardFinal;
      case 'mono':
        return pb.heard.includes('mono');
      default:
        return tapped.has(s.id);
    }
  };
  const finished = FINAL_STEPS.every(stepDone);
  const goals = [{ label: 'Complete all eight steps', hit: finished }];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <MixMantra />
      <Lead>Use everything this lab taught, in order, on the session you know. Work through the steps from top to bottom. Some steps check themselves off as you do the work.</Lead>
      <Card>
        <Eyebrow>THE PROCESS</Eyebrow>
        {FINAL_STEPS.map((s) => {
          const isDone = stepDone(s);
          const tappable = !s.verified || s.id === 'masking';
          return (
            <View key={s.id} style={styles.finalRow}>
              <Btn
                label={isDone ? `✓ ${s.name}` : s.name}
                tone={isDone ? 'primary' : 'plain'}
                selected={isDone}
                disabled={!tappable && !isDone}
                onPress={() => (tappable ? setTapped((t) => new Set(t).add(s.id)) : undefined)}
                a11y={`${s.name}: ${s.blurb}${isDone ? '. Done.' : ''}`}
              />
              <Text style={styles.finalBlurb}>{s.blurb}</Text>
            </View>
          );
        })}
      </Card>
      <Card>
        <Eyebrow>YOUR CONSOLE</Eyebrow>
        <MiniConsole tracks={TRACK_IDS} value={mix} onChange={setMix} show={{ fader: true, pan: true, mute: true, pol: true }} />
        <Text style={styles.consoleNote}>LEAD and BGV (backing vocals) are synth stand-ins for the vocal parts. Steps 4–6 are built into YOUR MIX: what you hear is your balance plus those three moves.</Text>
        <Btn label="RESET MIX" disabled={touched === 0} onPress={() => setMix({})} a11y="Reset every channel to flat" />
      </Card>
      <Card>
        <Eyebrow>LISTEN — THEN CALL IT</Eyebrow>
        <MixMapArt
          settings={pick === 'wall' ? {} : finalSettings}
          verb={pick !== 'wall'}
          mono={pick === 'mono'}
          title={pick === 'wall' ? 'WHERE YOU STARTED · THE WALL' : pick === 'mono' ? 'YOUR MIX · FOLDED TO MONO' : 'YOUR MIX'}
          state={pick === 'mono' ? 'MONO FOLD' : 'STEREO'}
        />
        <AbPlayer pb={pb} variants={variants} onPick={setPick} note="All three versions are matched in loudness. If YOUR MIX sounds better than the wall and still works in mono, you have made a real mix. Well done." />
      </Card>
      {finished ? (
        <Card tone="ok">
          <Eyebrow>WHERE TO GO DEEPER</Eyebrow>
          <Body>The Training section has the deep dives this lab points you to: the EQ Lab, the Compressor & Dynamics labs, the De-Esser, Ear Training, and the analyzers. The Advanced Mixing lab — complex routing, parallel paths, translation, stems and delivery — picks up exactly where this page ends.</Body>
        </Card>
      ) : null}
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

export const MIXING_PAGES_D: PageDef[] = [
  { title: 'Basic Automation', short: 'AUTO', Component: PageAutomation, manualDone: true },
  { title: 'Check & Finish', short: 'FINISH', Component: PageCheckFinish, manualDone: true },
  { title: 'Basic Export', short: 'EXPORT', Component: PageExport, manualDone: true },
  { title: 'The Final Mix', short: 'FINAL', Component: PageFinal, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
  consoleNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15 },
  microLabel: { color: colors.textSub, fontFamily: fonts.oswaldMedium, fontSize: 10, letterSpacing: 1.4, marginTop: 2 },
  finalRow: { gap: 4 },
  finalBlurb: { color: colors.textSecondary, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
