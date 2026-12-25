/**
 * Beginning Mixing — pages 5–7 (owner brief 2026-09-11; sections: Build a
 * Static Mix · Subtractive Mixing · Panning & Stereo Placement).
 * ALL COPY IS NEW — owner ratification pending
 * (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { AbPlayer, ConceptList, GoalChips, MiniConsole, countTouched, useFocalChoice, useMixPlayback, useVisitGoals, type MixVariant } from './kit';
import { FOCAL_CHOICES, SESSION_TRACKS, SUBTRACTIVE_MOVES, TRACK_IDS, panRisk, track, type TrackId } from './engine/mixModel.ts';
import type { MixSettings } from './audio/mixAudio.ts';
import { MixMapArt } from './begArt';
import { AUTO_BASE } from './pagesD';

/* ════ 5 · BUILD A STATIC MIX ═════════════════════════════════════════════ */

const ANCHOR_FOR_FOCAL: Record<string, TrackId> = { vocal: 'lead', groove: 'kick', instrument: 'gtr', atmosphere: 'keys' };

function PageStaticMix({ ctx }: { ctx: PageCtx }) {
  const [focal] = useFocalChoice();
  const suggested = ANCHOR_FOR_FOCAL[focal ?? 'vocal'] ?? 'lead';
  // Show the on-screen name the learner tapped on page 1, not the stored id.
  const focalName = focal ? (FOCAL_CHOICES.find((f) => f.id === focal)?.name ?? focal) : null;
  const [anchor, setAnchor] = useState<TrackId | null>(null);
  const [mix, setMix] = useState<MixSettings>({});
  const touched = countTouched(mix, TRACK_IDS);
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'wall', label: 'THE WALL', settings: {} },
      { id: 'mine', label: 'MY MIX', settings: mix, matchTo: 'wall' },
    ],
    [mix],
  );
  const pb = useMixPlayback(variants);
  const goals = [
    { label: 'Hear the unmixed wall', hit: pb.heard.includes('wall') },
    { label: 'Commit to an anchor', hit: anchor != null },
    { label: 'Shape at least five tracks', hit: touched >= 5 },
    { label: 'Compare against the wall', hit: touched >= 3 && pb.heard.includes('mine') },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>This page works on the BALANCE dimension, using only faders, pan, mute and polarity, with no plugins yet. If a mix does not work with those four controls, no plugin will save it.</Lead>
      <Card>
        <Eyebrow>STEP 1 — HEAR THE PROBLEM</Eyebrow>
        <Prompt>When every track is at the same level, you hear a solid wall of sound instead of a mix. Play it and notice that you can hear every part, but nothing stands out.</Prompt>
        <AbPlayer pb={pb} variants={variants} note="MY MIX is level-matched to the wall, so any improvement you hear comes from your decisions, not from loudness." />
      </Card>
      <Card>
        <Eyebrow>STEP 2 — COMMIT TO AN ANCHOR</Eyebrow>
        <Body>
          {focalName
            ? `Your focal point was “${focalName}” — that suggests ${track(suggested).name} as the anchor, the track you build the mix around. The choice is yours.`
            : `You haven’t chosen a focal point yet (page 1), so ${track(suggested).name} is suggested as the anchor, the track you build the mix around. The choice is yours.`}
        </Body>
        <Row>
          {SESSION_TRACKS.map((t) => (
            <Btn key={t.id} label={anchor === t.id ? `✓ ${t.name}` : t.name} tone={anchor === t.id ? 'primary' : 'plain'} selected={anchor === t.id} onPress={() => setAnchor(t.id)} a11y={`Anchor ${t.name}`} />
          ))}
        </Row>
      </Card>
      <Card>
        <Eyebrow>STEP 3 — BUILD AROUND IT</Eyebrow>
        <Body>Set the anchor where it feels strong, then add the others in order of importance — each one placed relative to what is already there. Mute anything the song does not need yet.</Body>
        <MixMapArt settings={mix} anchor={anchor} title={touched === 0 ? 'THE WALL · EVERY FADER AT 0' : 'YOUR BALANCE'} state={anchor ? `ANCHOR: ${track(anchor).name}` : undefined} />
        <MiniConsole tracks={TRACK_IDS} value={mix} onChange={setMix} show={{ fader: true, pan: true, mute: true, pol: true }} focus={anchor} />
        <Text style={styles.consoleNote}>The picture follows the console: wider = louder, sideways = panned, dashed = muted, Ø = polarity flipped. LEAD and BGV (backing vocals) are synth stand-ins for the vocal parts of this session.</Text>
        <Btn label="RESET MIX" disabled={touched === 0} onPress={() => setMix({})} a11y="Reset every channel to flat" />
      </Card>
      <Card tone="note">
        <Eyebrow>CHECK IT LIKE A MIXER</Eyebrow>
        <Body>Two habits, from today onward: compare against where you started (play THE WALL again), and check your balance at LOW volume — if the anchor still leads when the mix is quiet, your balance is working.</Body>
      </Card>
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 6 · SUBTRACTIVE MIXING ═════════════════════════════════════════════ */

type MoveVerdict = { ok: boolean; note: string };

const SCENARIO: {
  title: string;
  problem: string;
  verdicts: Record<string, MoveVerdict>;
} = {
  title: 'The crowded chorus',
  problem:
    'In the chorus, keys, guitar and backing pad all sustain at once. The lead is still the loudest thing — but the section feels smeared and the lead feels buried anyway.',
  verdicts: {
    arrangement: { ok: true, note: 'Muting one sustaining layer for the chorus instantly opens space — often the single strongest move.' },
    level: { ok: true, note: 'Lowering the competitors keeps their color and clears the lead — without pushing the lead into the ceiling.' },
    frequency: { ok: true, note: 'A cut where the other parts overlap the lead clears the collision while everything keeps playing.' },
    processing: { ok: false, note: 'Nothing here points to a plugin problem. This smear comes from the arrangement and the balance, not from processing.' },
    space: { ok: true, note: 'Each of those long, held parts has reverb on it. Taking the reverb off makes the section noticeably tighter.' },
    automation: { ok: false, note: 'Removing an element to make its RETURN hit harder is a movement trick — it does not un-crowd this chorus while it plays.' },
  },
};

/** The crowded chorus as settings: keys, guitar and the backing pad all
 *  sustaining near the lead, each with reverb — and what each move changes. */
const CROWD: MixSettings = {
  ...AUTO_BASE,
  gtr: { faderDb: -5, pan: -20, verbSendDb: -8 },
  keys: { faderDb: -5, pan: 15, verbSendDb: -8 },
  bgv: { faderDb: -6, pan: -5, verbSendDb: -8 },
  lead: { faderDb: -3, verbSendDb: -10 },
};
const down = (s: MixSettings, ids: readonly ('gtr' | 'keys' | 'bgv')[], patch: (t: NonNullable<MixSettings['gtr']>) => NonNullable<MixSettings['gtr']>): MixSettings =>
  Object.fromEntries(Object.entries(s).map(([k, v]) => [k, ids.includes(k as 'gtr') ? patch(v!) : v])) as MixSettings;
const MOVE_SETTINGS: Record<string, MixSettings> = {
  arrangement: { ...CROWD, bgv: { ...CROWD.bgv, mute: true } },
  level: down(CROWD, ['gtr', 'keys', 'bgv'], (t) => ({ ...t, faderDb: (t.faderDb ?? 0) - 5 })),
  frequency: down(CROWD, ['gtr', 'keys'], (t) => ({ ...t, eq: { hz: 1200, gainDb: -6, q: 1 } })),
  processing: CROWD,
  space: down(CROWD, ['gtr', 'keys', 'bgv'], (t) => ({ ...t, verbSendDb: undefined })),
  automation: CROWD,
};

function PageSubtractive({ ctx }: { ctx: PageCtx }) {
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [tried, setTried] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<string | null>(null);
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Open all six moves', hit: opened.size >= SUBTRACTIVE_MOVES.length },
    { label: 'Try three moves on the chorus', hit: tried.size >= 3 },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>When a mix isn’t working, ask “what can I take away?” before you ask “what do I ADD?” Each kind of subtraction works on one of the five dimensions. For example, lowering a level changes balance, an EQ cut changes frequency, less reverb changes depth, and automation changes movement.</Lead>
      <Card>
        <Eyebrow>SIX WAYS TO SUBTRACT</Eyebrow>
        <ConceptList
          items={SUBTRACTIVE_MOVES.map((m) => ({ id: m.id, name: m.name, blurb: m.blurb }))}
          opened={opened}
          onOpen={(id) => setOpened((s) => new Set(s).add(id))}
        />
      </Card>
      <Card>
        <Eyebrow>DECIDE — {SCENARIO.title.toUpperCase()}</Eyebrow>
        <Prompt>{SCENARIO.problem}</Prompt>
        <Body>Try any move to see how it lands here. Several are legitimate — mixing decisions usually have more than one professional answer.</Body>
        <MixMapArt
          settings={last ? MOVE_SETTINGS[last] : CROWD}
          verb
          chorus
          anchor="lead"
          only={['lead', 'gtr', 'keys', 'bgv']}
          title={last ? `AFTER: ${SUBTRACTIVE_MOVES.find((m) => m.id === last)!.name.toUpperCase()}` : 'THE CROWDED CHORUS'}
          state={last === 'processing' || last === 'automation' ? 'NOTHING CHANGES HERE' : 'LEAD RINGED'}
        />
        {SUBTRACTIVE_MOVES.map((m) => {
          const v = SCENARIO.verdicts[m.id];
          const wasTried = tried.has(m.id);
          return (
            <View key={m.id} style={styles.moveRow}>
              <Btn label={wasTried ? (v.ok ? `✓ ${m.name}` : `— ${m.name}`) : m.name} tone={wasTried ? (v.ok ? 'primary' : 'plain') : 'plain'} selected={wasTried} onPress={() => {
                  setTried((s) => new Set(s).add(m.id));
                  setLast(m.id);
                }} a11y={`Try ${m.name} on the crowded chorus`} />
              {wasTried ? <Text style={[styles.verdict, { color: v.ok ? colors.green : colors.textMuted }]}>{v.note}</Text> : null}
            </View>
          );
        })}
      </Card>
      <Card tone="note">
        <Eyebrow>CUTTING IS NOT ALWAYS BETTER</Eyebrow>
        <Body>Subtractive EQ is NOT automatically better than additive EQ — both are legitimate tools. What matters is the order: find the actual problem first, then make the SMALLEST change that solves it. That can be a cut or a boost, and often it is just a fader move.</Body>
      </Card>
      <UnderstandingCheck
        question="The vocal feels buried. You have already raised it twice this hour. What is the subtractive move here?"
        options={['Raise it a third time, a little more', 'Lower what competes with it instead', 'Add a brighter EQ boost so it cuts', 'Compress it harder so it stays on top']}
        correct={1}
        explain="If you keep raising the vocal, the whole mix climbs toward the ceiling. Lowering the parts that compete with it clears space, keeps your headroom, and leaves the vocal’s tone alone."
        wrong={[
          'A third raise helps only for a moment, just as the first two did. Needing it again and again is a sign that something else is covering the vocal.',
          undefined,
          'Brightness can help a vocal cut, but it treats a balance problem as a tone problem. The parts that compete with the vocal are still there.',
          'Harder compression changes the vocal, but the parts that compete with it stay just as loud. Those parts are the problem.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 7 · PANNING & STEREO PLACEMENT ═════════════════════════════════════ */

function PagePanning({ ctx }: { ctx: PageCtx }) {
  const [mix, setMix] = useState<MixSettings>({});
  const [view, setView] = useState<'stereo' | 'mono'>('stereo');
  const variants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'stereo', label: 'STEREO', settings: mix },
      { id: 'mono', label: 'MONO FOLD', settings: mix, mono: true, matchTo: 'stereo' },
    ],
    [mix],
  );
  const pb = useMixPlayback(variants);
  const risks = TRACK_IDS.map((id) => ({ id, risk: panRisk(track(id), mix[id]?.pan ?? 0) }));
  const offCentre = risks.filter((r) => (mix[r.id]?.pan ?? 0) !== 0).length;
  const badRisks = risks.filter((r) => r.risk === 'lowEndOffCentre' || r.risk === 'focalOffCentre');

  // W16 (2026-09-18): Android-only live region; silent on iOS. The pan warnings
  // are the feedback for this page; keyed on WHICH risks, so adjusting a pan
  // without changing the verdict stays quiet.
  const riskKey = badRisks.map((r) => r.risk).join('|');
  useEffect(() => {
    if (Platform.OS !== 'ios' || !riskKey) return;
    AccessibilityInfo.announceForAccessibility(`${badRisks.length} panning problem${badRisks.length === 1 ? '' : 's'}`);
  }, [riskKey]);
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Place three supporting parts off-center', hit: offCentre >= 3 && badRisks.length === 0 },
    { label: 'Hear the mono fold', hit: pb.heard.includes('mono') },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Pan answers one of the five questions: WHERE does each sound appear? A good starting point is to use the sides for supporting parts and keep the main parts of the mix at center.</Lead>
      <Card>
        <Eyebrow>PLACE THE SESSION</Eyebrow>
        <Body>This is common practice, not a rule, but it is a strong place to start: kick, bass and the focal part sit at or near center, and supporting parts go toward the sides. Put similar parts on opposite sides (guitar left, keys right) for balance.</Body>
        <MixMapArt settings={mix} mono={view === 'mono'} title={view === 'mono' ? 'YOUR PLACEMENT · FOLDED TO MONO' : 'YOUR PLACEMENT'} state={view === 'mono' ? 'MONO FOLD' : 'STEREO'} />
        <MiniConsole tracks={TRACK_IDS} value={mix} onChange={setMix} show={{ fader: false, pan: true, mute: true }} focus="gtr" />
        {badRisks.length > 0 ? (
          <Text style={styles.riskLine} accessibilityLiveRegion="polite">
            {badRisks
              .map((r) =>
                r.risk === 'lowEndOffCentre'
                  ? `${track(r.id).name}: low frequencies far off-center make one side too heavy, and this track’s level shifts when the mix folds to mono.`
                  : `${track(r.id).name}: this is the main part, and panning it far off-center makes the whole mix feel lopsided.`,
              )
              .join(' ')}
          </Text>
        ) : null}
      </Card>
      <Card>
        <Eyebrow>THE MONO TEST</Eyebrow>
        <Prompt>Many clubs, phones and hallway speakers play your mix in mono. Play MONO FOLD, which adds left and right together. Does any part vanish or get much quieter?</Prompt>
        <AbPlayer pb={pb} variants={variants} onPick={(id) => setView(id === 'mono' ? 'mono' : 'stereo')} note="The fold is level-matched. Wide placement should survive it: if a part disappears in mono, it depended too much on its width. The picture above folds with it: dashed = where each part sat in stereo." />
      </Card>
      <UnderstandingCheck
        question="Why do kick and bass conventionally sit at (or very near) center?"
        options={['Tradition — old consoles could not pan low end this way', 'Low end carries most of the energy — pan it and the image tilts', 'Low frequencies cannot be panned at all by a pan pot', 'Because the lead vocal needs the sides kept free']}
        correct={1}
        explain="Low frequencies carry most of a mix’s energy. Push that energy to one side and the whole image leans; when you fold to mono, off-center low end also changes level. Keeping kick and bass at center keeps the mix steady on any system."
        wrong={[
          'Consoles could pan low end fine; one old reason was vinyl, where bass on one side could make the cutting stylus jump. A DAW has no stylus, but the habit still makes sense because of how low end behaves on speakers and in mono.',
          undefined,
          'They CAN be panned — pan is just level between speakers. For kick and bass it is usually a bad idea, but it is not impossible.',
          'The vocal sits at center WITH them — the sides are mostly for supporting parts.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

// Every page completes via its GOALS (useVisitGoals), never by mere visit.
export const MIXING_PAGES_B: PageDef[] = [
  { title: 'Build a Static Mix', short: 'STATIC', Component: PageStaticMix, manualDone: true },
  { title: 'Subtractive Mixing', short: 'SUBTRACT', Component: PageSubtractive, manualDone: true },
  { title: 'Panning & Stereo Placement', short: 'PAN', Component: PagePanning, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
  consoleNote: { color: colors.textMuted, fontFamily: fonts.barlowRegular, fontSize: 11.5, lineHeight: 15 },
  moveRow: { gap: 4 },
  verdict: { fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
  riskLine: { color: colors.gold, fontFamily: fonts.barlowRegular, fontSize: 12.5, lineHeight: 17 },
});
