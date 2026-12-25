/**
 * Advanced Mixing — pages 11–14 (owner brief 2026-09-11; sections: Harmonic
 * Processing · Stereo Imaging · Advanced Automation · Mix-Bus Processing).
 * ALL COPY IS NEW — owner ratification pending
 * (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { AbPlayer, ConceptList, GoDeeper, GoalChips, useMixPlayback, useVisitGoals, type MixVariant } from './kit';
import type { MixSettings } from './audio/mixAudio.ts';
import { BusChainArt, type BusChain } from './advFigures';
import { AutomationLanes, DrivePlot, WidthArt, type Ride, type WidthView } from './advPlots';

/* ════ 11 · HARMONIC PROCESSING ═══════════════════════════════════════════ */

function PageHarmonic({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'clean', label: 'CLEAN', settings: {} },
      { id: 'warm', label: 'GENTLE DRIVE', settings: {}, busDriveDb: 6, matchTo: 'clean' },
      { id: 'hot', label: 'HARD DRIVE', settings: {}, busDriveDb: 14, matchTo: 'clean' },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  // Art fix 2026-10-16: the drawing shows the picked variant's drive.
  const [drive, setDrive] = useState<'clean' | 'warm' | 'hot'>('clean');
  const satItems = [
    { id: 'what', name: 'What saturation adds', blurb: 'Saturation adds harmonics: overtones related to the signal. They give density and “weight” that EQ cannot create. Saturation also gently rounds off the peaks.' },
    { id: 'flavors', name: 'Tape, console, tube', blurb: 'Each type bends the signal differently, but the idea is the same: a little distortion used as color. Whatever your DAW calls it, match the levels and judge with your ears, not by the label.' },
    { id: 'clip', name: 'Clipping as a tool', blurb: 'Clipping shaves off peaks at a hard or soft ceiling. On drums it is sometimes exactly right. If you clip everything, you will usually regret it.' },
    { id: 'evaluate', name: 'Level-matched evaluation', blurb: 'Saturation makes the sound louder, and louder often seems better. If the saturated sound is not clearly better at MATCHED loudness, it is just distortion.' },
  ] as const;
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const heardAll = ['clean', 'warm', 'hot'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Hear clean, gentle, hard drive', hit: heardAll },
    { label: 'Open all four cards', hit: seen.size >= satItems.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Harmonic processing adds overtones that nobody played. They appear when a device distorts the signal. Used gently, they add weight and glue. Used without listening, they are just distortion.</Lead>
      <Card>
        <Eyebrow>THE DRIVE, HEARD</Eyebrow>
        <Prompt>The full session through a soft saturator, level-matched: clean · gentle drive · hard drive. Listen for density first, then for what the hard version COSTS (the transients dull, the top fizzes).</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setDrive(id as 'clean' | 'warm' | 'hot')} note="The levels are matched on purpose. Saturation makes the mix louder. That extra level is removed here, so you hear only the change in color." />
        <DrivePlot driveDb={variants.find((v) => v.id === drive)?.busDriveDb ?? 0} />
      </Card>
      <Card>
        <GoDeeper title="THE TOOLKIT" openWhen={latched[0]} note="The check below draws on this list. The list opens by itself once you have played every version above.">
          <ConceptList items={satItems.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
        </GoDeeper>
      </Card>
      <UnderstandingCheck
        question="A saturation plugin makes the mix “bigger and more exciting” the instant it is enabled. What should you do next?"
        options={['Keep it — bigger and more exciting is the goal', 'Match the levels first; most of it is added loudness', 'Add a second instance for twice the size', 'Automate it louder in the chorus']}
        correct={1}
        explain="Saturation adds level and density together, so the meter goes up WITH the harmonics. Match the loudness, then listen again. Keep the plugin only if you like the color itself, not the extra volume."
        wrong={[
          'The goal is a better mix at EQUAL loudness — anything sounds bigger when it is louder.',
          undefined,
          'Twice the saturation is rarely twice as good, and it adds even more loudness to fool your ears.',
          'You have not judged yet whether the effect helps. Automating it only puts off that decision until the chorus.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 12 · STEREO IMAGING ════════════════════════════════════════════════ */

const WIDE_MIX: MixSettings = { gtr: { pan: -55 }, keys: { pan: 55 }, perc: { pan: 30 }, bgv: { pan: -35 } };

function PageImaging({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'mixed', label: 'AS MIXED', settings: WIDE_MIX },
      { id: 'wide', label: 'WIDENED 1.6×', settings: WIDE_MIX, masterWidth: 1.6, matchTo: 'mixed' },
      { id: 'widemono', label: 'WIDENED → MONO', settings: WIDE_MIX, masterWidth: 1.6, mono: true, matchTo: 'mixed' },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const [view, setView] = useState<WidthView>('mixed');
  const heardAll = ['mixed', 'wide', 'widemono'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Hear mixed, widened, and folded to mono', hit: heardAll },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Mid/side processing splits any stereo signal into the CENTER (mid) and the DIFFERENCE between left and right (side). Width tools turn the side up or down. That is powerful and tempting, but in mono the side channel disappears.</Lead>
      <Card>
        <Eyebrow>WIDTH AND ITS COST IN MONO, HEARD</Eyebrow>
        <Prompt>AS MIXED · the same mix WIDENED 1.6× (side channel scaled up) · and the widened mix folded to MONO. Level-matched throughout.</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setView(id as WidthView)} note="The widened mix sounds impressive on stereo speakers. Fold it to mono, and the parts that relied on the side channel thin out or vanish. Mono cannot keep width that was made by turning up the side." />
      </Card>
      <Card>
        <Eyebrow>WHERE EACH PART SITS — AND WHAT MONO COSTS IT</Eyebrow>
        <Prompt>This drawing shows where each part is panned, with the same pan and width settings as the audio you hear. The right column is the level each part loses when the mix folds to mono.</Prompt>
        <WidthArt view={view} />
      </Card>
      <Card tone="note">
        <Eyebrow>THE STABLE-CENTER RULE</Eyebrow>
        <Body>Width is decoration. The CENTER holds the mix together. Keep the kick, bass and lead solid in the center, and you can be freer with the sides. A common professional compromise is to widen the highs and keep the lows in mono. Test every width decision in mono before you deliver the mix.</Body>
      </Card>
      <UnderstandingCheck
        question="A stereo widener makes the pads huge, but the club’s mono system swallows them. What actually happened?"
        options={['The club’s sound system was faulty or set up wrong that night', 'The widener put the pads in the SIDE channel, which mono drops', 'Mono systems cannot reproduce wide pad sounds at all', 'The pads needed more reverb instead of a widener']}
        correct={1}
        explain="Mono plays only the mid. Whatever a widener pushes into the side channel is heard only in stereo, so it disappears when the mix is folded to mono."
        wrong={[
          'A perfectly healthy mono system would swallow them too. The cause is in the mix, not in the club.',
          undefined,
          'Mono can play pads just fine. Ask WHERE the widener put the sound of the pads.',
          'Reverb adds space, but it does not help in mono. Reverb in the side channel disappears too.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 13 · ADVANCED AUTOMATION ═══════════════════════════════════════════ */

const AUTO_BASE: MixSettings = {
  kick: { faderDb: -2 },
  snare: { faderDb: -4 },
  perc: { faderDb: -10, pan: 40 },
  bass: { faderDb: -5 },
  gtr: { faderDb: -9, pan: -45 },
  keys: { faderDb: -11, pan: 45 },
  lead: { faderDb: -3 },
  bgv: { faderDb: -14, pan: -30 },
};

function PageAdvAutomation({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'static', label: 'STATIC', settings: AUTO_BASE },
      {
        id: 'section',
        label: 'SECTION-DESIGNED',
        settings: {
          ...AUTO_BASE,
          lead: { ...AUTO_BASE.lead, auto: { verseDb: 0, chorusDb: 3 } },
          bgv: { ...AUTO_BASE.bgv, auto: { verseDb: -60, chorusDb: 10 } },
          perc: { ...AUTO_BASE.perc, auto: { verseDb: -6, chorusDb: 0 } },
          gtr: { ...AUTO_BASE.gtr, auto: { verseDb: 0, chorusDb: 2 } },
          keys: { ...AUTO_BASE.keys, auto: { verseDb: 2, chorusDb: -2 } },
        },
        matchTo: 'static',
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const [autoView, setAutoView] = useState<'static' | 'section'>('static');
  const rides = useMemo<readonly Ride[]>(() => {
    const v = variants.find((x) => x.id === autoView) ?? variants[0];
    return (['lead', 'bgv', 'perc', 'gtr', 'keys'] as const).map((id) => ({
      name: id === 'bgv' ? 'BGV PAD' : id.toUpperCase(),
      // A DAW volume lane shows the fader's level: the static balance plus
      // the section ride the renderer applies on top of it.
      verseDb: (v.settings[id]?.faderDb ?? 0) + (v.settings[id]?.auto?.verseDb ?? 0),
      chorusDb: (v.settings[id]?.faderDb ?? 0) + (v.settings[id]?.auto?.chorusDb ?? 0),
    }));
  }, [variants, autoView]);
  const autoItems = [
    { id: 'rides', name: 'Detailed rides', blurb: 'Word-level vocal rides — half a dB here, one dB there — that keep every syllable clear for the listener.' },
    { id: 'group', name: 'Subgroup & VCA automation', blurb: 'Ride a whole group at once: push the drum bus up into the chorus, or pull the music VCA down under the vocal.' },
    { id: 'plugin', name: 'Plugin automation', blurb: 'Any parameter can move: a filter that opens during a build, or a delay send turned up for just one line.' },
    { id: 'snapshots', name: 'Snapshots & sections', blurb: 'Save the verse settings and the chorus settings as scenes you can recall. Then shape the move from one to the other.' },
  ] as const;
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const goals = [
    { label: 'Hear static vs section-designed', hit: pb.heard.includes('static') && pb.heard.includes('section') },
    { label: 'Open all four moves', hit: seen.size >= autoItems.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Beginning automation moved three parts, all of them up. Advanced automation DESIGNS the song’s sections: five parts move at once, four up and one down, so the chorus gets louder and also feels like a different place.</Lead>
      <Card>
        <Eyebrow>SECTION DESIGN, HEARD</Eyebrow>
        <Prompt>Level-matched: one static balance vs a designed transition — lead and guitar rise into the chorus while the keys STEP BACK, the pad enters and the percussion comes up. Count how many parts move at once.</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setAutoView(id as 'static' | 'section')} note="The advanced move here is the keys getting QUIETER in the chorus. When one part drops, the parts that rise stand out more." />
        <AutomationLanes rides={rides} />
      </Card>
      <Card>
        <GoDeeper title="THE MOVES" openWhen={latched[0]} note="The check below draws on this list. The list opens by itself once you have played every version above.">
          <ConceptList items={autoItems.map((c) => ({ id: c.id, name: c.name, blurb: c.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
        </GoDeeper>
      </Card>
      <UnderstandingCheck
        question="You need the whole rhythm section to swell 2 dB into the final chorus — drums, bass and percussion, twelve tracks in all. What is the cleanest way to do it?"
        options={['Draw twelve identical fader ramps by hand', 'Automate one VCA or subgroup fader for the section', 'Raise the mix bus by 2 dB at that bar', 'Compress the section harder so it feels bigger']}
        correct={1}
        explain="One fader move controls the whole group. It is quick to write and easy to change, and no track gets left behind. That fader can be a VCA, or the subgroup if the tracks already run through it. The mix bus does not work, because it lifts EVERYTHING, vocal included."
        wrong={[
          'With twelve hand-drawn ramps, every later change has to be made twelve times, and it is easy to miss one.',
          undefined,
          'The mix bus lifts the vocal and everything else too, not only the rhythm section.',
          'Compression changes density. It does not give you the clean 2 dB rise you were asked for.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 14 · MIX-BUS PROCESSING ════════════════════════════════════════════ */

function PageMixBus({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'clean', label: 'NO BUS CHAIN', settings: {} },
      {
        id: 'gentle',
        label: 'CONSERVATIVE CHAIN',
        settings: {},
        // −20 dB threshold ≈ 2.3 dB of linked gain reduction (measured) — the
        // page's own "a dB or two of glue"; −14 was inert (0.09 dB — cognition
        // audit round 2).
        busComp: { thresholdDb: -20, ratio: 2, attackMs: 30, releaseMs: 200 },
        busDriveDb: 4,
        matchTo: 'clean',
      },
      {
        id: 'crushed',
        label: 'OVERCOOKED',
        settings: {},
        busComp: { thresholdDb: -26, ratio: 6, attackMs: 2, releaseMs: 60 },
        busDriveDb: 12,
        matchTo: 'clean',
      },
    ],
    [],
  );
  const pb = useMixPlayback(variants);
  const [busView, setBusView] = useState<'clean' | 'gentle' | 'crushed'>('clean');
  const chain = useMemo<BusChain>(() => {
    const v = variants.find((x) => x.id === busView) ?? variants[0];
    return { comp: v.busComp ?? null, driveDb: v.busDriveDb ?? 0 };
  }, [variants, busView]);
  const heardAll = ['clean', 'gentle', 'crushed'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Hear clean, conservative, overcooked', hit: heardAll },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>The mix bus touches EVERYTHING, so its processing stays conservative: a dB or two of linked compression (left and right turned down together), a little color, and headroom left over. Mastering is a separate stage that comes after the mix.</Lead>
      <Card>
        <Eyebrow>THE BUS CHAIN, THREE WAYS</Eyebrow>
        <Prompt>Level-matched: no chain · a conservative chain (2:1, slow attack, gentle drive, so the parts sound glued together) · an overcooked one (fast attack, deep compression, heavy drive, so the whole mix pumps up and down).</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setBusView(id as 'clean' | 'gentle' | 'crushed')} note="You should MISS conservative bus processing when you bypass it, but not notice it while it is on. If you can hear it working, it is working too hard." />
        <BusChainArt chain={chain} />
      </Card>
      <Card tone="note">
        <Eyebrow>THE MASTERING BORDER</Eyebrow>
        {/* AM-02 (owner 2026-11-15: "build waves 1 thru 3", D62): one plain sentence first. */}
        <Body>The mix ends at the mix bus; mastering starts after it.</Body>
        <Body>Mix-bus processing helps THIS mix while you can still move every fader that feeds it. Mastering gets the finished stereo file ready for the outside world: loudness targets, translation to other systems, and song order. When you push your bus chain to reach a LUFS number (a loudness reading), you have started mastering too early. Stop, leave headroom, and finish the mix.</Body>
      </Card>
      <UnderstandingCheck
        question="Your mix-bus limiter now does 6 dB of gain reduction “to hit a streaming number”. What is the honest description of this session?"
        options={['A modern, loudness-ready mix workflow', 'A mix being mastered by accident, with mixing tools', 'Standard mix-bus glue, just set slightly firm', 'A safe way to preview the master']}
        correct={1}
        explain="Six dB of bus limiting IS mastering-grade processing — decided before the mix is even finished, glued over every later fader move. Mix into gentle glue, leave headroom, and let the mastering stage (even if that is you, tomorrow) work on the finished mix."
        wrong={[
          'Calling it “modern” does not change the facts: it is early, deep processing that every bounce will carry.',
          undefined,
          'Listen to what six dB of gain reduction does to every transient — does that sound like “slightly firm”?',
          'A preview limiter is fine if you BYPASS it for every real decision. This one is always on.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

export const MIXING_ADV_PAGES_C: PageDef[] = [
  { title: 'Harmonic Processing', short: 'DRIVE', Component: PageHarmonic, manualDone: true },
  { title: 'Stereo Imaging', short: 'WIDTH', Component: PageImaging, manualDone: true },
  { title: 'Advanced Automation', short: 'MOTION', Component: PageAdvAutomation, manualDone: true },
  { title: 'Mix-Bus Processing', short: 'BUS', Component: PageMixBus, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
});
