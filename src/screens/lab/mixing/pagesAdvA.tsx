/**
 * Advanced Mixing — pages 1–5 (owner brief 2026-09-11; gate + sections:
 * Advanced Mix Planning · Complex Session Management · Groups, Subgroups &
 * VCAs · Advanced Auxiliary Routing). ALL COPY IS NEW — owner ratification
 * pending (docs/APE_MIXING_LAB_COPY_2026_09_11.md).
 */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Body, Btn, Card, Eyebrow, Lead, Prompt, Row } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import { heldPaged, loadPagedProgress, withHeldPages } from '../../../features/lab/pagedProgress';
import { useLabKeysDone } from '../../../features/lab/labCompletion';
import { mixingPageKeyAt } from '../../../features/lab/trainingLabKeys';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { ProNoteButton } from '../../../features/lab/ProNote';
import { AbPlayer, ConceptList, GoalChips, OpenLabLink, useMixPlayback, useMixPriorities, useVisitGoals, type MixVariant } from './kit';
import type { MixSettings } from './audio/mixAudio.ts';
import { AuxArt, GroupsArt, RoutingMapArt, groupsPullReadout, type GroupComp, type GroupPull } from './advFigures';

/* ════ 1 · BEFORE YOU BEGIN (the prerequisite gate) ═══════════════════════ */

const BML_PAGE_COUNT = 16;
/** Beginning Mixing's per-page credit keys (the lab's own PAGE_KEYS). */
const BML_PAGE_KEYS = Array.from({ length: BML_PAGE_COUNT }, (_, i) => mixingPageKeyAt('beg', i));

/**
 * Is each Beginning Mixing page done? A page counts when its mark is stored,
 * held for this session (a guest), or its credit key is banked. The gate used
 * to read the stored marks alone, so a learner who had pressed START OVER
 * (PRACTICE) after finishing, or a guest who had just walked it, was told it
 * was not done (novice audit G4, 2026-11-14). Pure.
 */
export function beginningPagesDone(completed: readonly number[], banked: ReadonlySet<string>): number {
  let n = 0;
  for (let i = 0; i < BML_PAGE_COUNT; i++) if (completed.includes(i) || banked.has(BML_PAGE_KEYS[i])) n++;
  return n;
}

function PageGate({ ctx }: { ctx: PageCtx }) {
  const [bmlMarks, setBmlMarks] = useState<number[] | null>(null);
  const banked = useLabKeysDone(BML_PAGE_KEYS);
  const [passed, setPassed] = useState(0);
  useEffect(() => {
    let alive = true;
    void loadPagedProgress('mixing-beg').then((p) => {
      if (alive) setBmlMarks(withHeldPages(p, heldPaged('mixing-beg')).completed);
    });
    return () => {
      alive = false;
    };
  }, []);
  const bmlPagesDone = bmlMarks == null ? null : beginningPagesDone(bmlMarks, banked);
  const bmlDone = bmlPagesDone == null ? null : bmlPagesDone >= BML_PAGE_COUNT;
  const unlocked = bmlDone === true || passed >= 3;
  const goals = [{ label: bmlDone ? 'Beginning Mixing complete' : 'Show you know the basics (3 checks)', hit: unlocked }];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      {/* BM-04 (owner 2026-11-15: "build waves 1 thru 3", D62): the note no
          longer opens by itself on arrival; this small link on page 1 is
          where it lives now (it was PagedLab's `proNote` link).
          AM-02 (same go): the Lead under it is one plain sentence; the
          boundary rule and the foundations follow as plain lines instead of
          one dense bold block. */}
      <ProNoteButton />
      <Lead>This lab uses the same five mix dimensions as Beginning Mixing, on a bigger, busier session.</Lead>
      <Body>Those five dimensions are balance, frequency, pan and width, depth, and movement. Beginning Mixing asked, “Can you make a clear, balanced stereo mix?” Advanced Mixing asks, “Can you manage, refine, troubleshoot and DELIVER a complex one?”</Body>
      <Body>This lab builds on three things from Beginning Mixing: the channel path, comparing mixes at matched levels, and the six routing terms.</Body>
      {bmlDone === true ? (
        <Card tone="ok">
          <Eyebrow>PREREQUISITE MET</Eyebrow>
          <Body>Your Beginning Mixing lab is complete on this device — carry on.</Body>
        </Card>
      ) : (
        <>
          <Card tone="note">
            <Eyebrow>TWO WAYS IN</Eyebrow>
            <Body>
              {bmlPagesDone
                ? 'You have started Beginning Mixing, and some of its pages still have goals open on this device (its WHAT’S LEFT screen names them). Finish those pages (suggested — this lab leans on them constantly), or show that you know the basics right here with three checks.'
                : 'Finish the Beginning Mixing lab (suggested — this lab leans on it constantly), or show that you know the basics right here with three checks.'}
            </Body>
            <OpenLabLink route="BeginningMixingLab" label="OPEN BEGINNING MIXING" />
          </Card>
          <UnderstandingCheck
            question="A post-fader send to a reverb: what happens to the reverb when you pull the channel fader down?"
            options={['Nothing — sends are independent of faders', 'It falls too — the send is taken after the fader', 'It gets louder to compensate automatically', 'The reverb switches itself to the next channel']}
            correct={1}
            explain="Post-fader means the copy is taken AFTER the fader, so it follows every fader move. That is why effects sends are usually post-fader and cue (headphone) sends are usually pre-fader."
            wrong={[
              'If that were true, the reverb would keep playing on its own after you pulled the fader down. Only a pre-fader send works that way.',
              undefined,
              'A mixer does not add gain on its own. Nothing in a send path makes up for a fader move.',
              'Signals do not move to another channel on their own. They go only where you route them.',
            ]}
            onCorrect={() => setPassed((n) => n + 1)}
          />
          <UnderstandingCheck
            question="You compare a processed mix with the bypassed mix, and the processed one is 2 dB louder. The comparison is…"
            options={['Fine — the processing made it louder', 'Invalid until the two are level-matched', 'Fine if the processing is subtle', 'Better done on headphones']}
            correct={1}
            explain="Louder usually sounds better to almost everyone. Match the loudness first, then judge. This whole lab depends on that rule."
            wrong={[
              'Louder usually sounds better. That is the loudness bias at work, not proof that the processing helped.',
              undefined,
              'Subtle processing is exactly where the loudness bias does the most damage.',
              'Headphones do not fix this. The louder mix will still sound better on them.',
            ]}
            onCorrect={() => setPassed((n) => n + 1)}
          />
          <UnderstandingCheck
            question="One compressor should squeeze the whole drum kit as a unit. You need…"
            options={['A VCA controlling all the drum channels', 'A subgroup that sums the drums’ audio', 'A control group linking the drum faders', 'Higher ratios on each drum’s own compressor']}
            correct={1}
            explain="Shared processing needs a shared AUDIO path — a subgroup. VCAs and control groups move controls; no summed signal exists for a compressor to grab."
            wrong={[
              'That moves the faders together — but what would the one compressor be inserted ON?',
              undefined,
              'Linked CONTROLS are not merged AUDIO.',
              'Separate compressors each react to their own drum, so the kit is not squeezed as one unit unless you link them.',
            ]}
            onCorrect={() => setPassed((n) => n + 1)}
          />
        </>
      )}
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 2 · ADVANCED MIX PLANNING ══════════════════════════════════════════ */

const PLANNING = [
  { id: 'priorities', name: 'Priorities first', blurb: 'Before you touch a fader, write down the three things THIS mix must do. Every other decision works around them.' },
  { id: 'refs', name: 'Reference analysis', blurb: 'Study two reference mixes. Where does the vocal sit? How wide is the mix? How much low end does it have? Borrow the decisions, not the sounds.' },
  { id: 'genre', name: 'Genre expectations', blurb: 'Listeners expect different things from a drill (hip-hop) mix and a folk mix. Know what your genre’s listeners expect before you start.' },
  { id: 'strategy', name: 'Processing strategy', blurb: 'Decide on your buses and shared reverbs BEFORE the session grows. Changing the routing in the middle of a mix is an easy way to make mistakes.' },
  { id: 'revisions', name: 'Revision planning', blurb: 'People will ask for changes to your mix. Plan for them from the start with version names, saved snapshots, and a way to recall old settings.' },
] as const;

export const PRIORITY_CHOICES = [
  { id: 'vocalForward', name: 'Vocal-forward' },
  { id: 'grooveFirst', name: 'Groove first' },
  { id: 'wideAndDeep', name: 'Wide & deep' },
  { id: 'punchTight', name: 'Punchy & tight' },
  { id: 'warmVintage', name: 'Warm & unhurried' },
  { id: 'translation', name: 'Translates everywhere' },
] as const;

function PagePlanning({ ctx }: { ctx: PageCtx }) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [checkDone, setCheckDone] = useState(false);
  const [priorities, togglePriority] = useMixPriorities();
  // A fourth pick is refused by the list (three at most) — and now SAYS so;
  // it used to do nothing at all (novice audit G4, 2026-11-14).
  const [overPick, setOverPick] = useState(false);
  const goals = [
    { label: 'Open every planning move', hit: seen.size >= PLANNING.length },
    { label: 'Commit to three priorities', hit: priorities.length >= 3 },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>Professional mixes start with a DECISION LIST, made before any fader moves, even the kick drum’s. On a 60-track session, good taste without a plan is not enough.</Lead>
      <Card>
        <Eyebrow>THE PLAN, BEFORE THE FADERS</Eyebrow>
        <ConceptList items={PLANNING.map((p) => ({ id: p.id, name: p.name, blurb: p.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
      </Card>
      <Card>
        <Eyebrow>COMMIT — YOUR THREE PRIORITIES</Eyebrow>
        <Prompt>This is a contract with yourself, not a quiz. Pick the THREE things this lab’s session must do. Page 20, the final repair, shows them to you again before you start.</Prompt>
        <Row>
          {PRIORITY_CHOICES.map((p) => {
            const on = priorities.includes(p.id);
            const press = () => {
              if (!on && priorities.length >= 3) {
                setOverPick(true);
                return;
              }
              setOverPick(false);
              togglePriority(p.id);
            };
            return <Btn key={p.id} label={on ? `✓ ${p.name}` : p.name} tone={on ? 'primary' : 'plain'} selected={on} onPress={press} a11y={`${on ? 'Remove' : 'Choose'} priority ${p.name}`} />;
          })}
        </Row>
        <Body>{priorities.length === 3 ? (overPick ? 'Three is the limit. Tap one of your three to drop it, then pick the new one.' : '✓ Three chosen. Every decision from here on should serve these three.') : `${3 - priorities.length} more to choose — a priority list longer than three is a wish list.`}</Body>
      </Card>
      <UnderstandingCheck
        question="Halfway through a dense mix, you realize that nine tracks (drums, percussion and two loops) all need the same treatment. What should you do?"
        options={['Copy the same plugin and settings onto all nine tracks now', 'Build one shared bus for them now — the plan should have had it', 'Mix the nine tracks quieter so the problem is less audible', 'Bounce everything to audio and start a new session']}
        correct={1}
        explain="Nine copies of one plugin can easily end up with different settings. Choosing a shared bus belongs in the planning stage. If you missed it then, adding the bus now is still the right fix."
        wrong={[
          'Nine copies drift apart: one gets tweaked and the other eight don’t. The real problem is how the tracks are routed.',
          undefined,
          'Turning the tracks down does not treat them. They still need the same processing, and now they are also too quiet.',
          'A restart costs the whole session to fix one missing bus — there is a cheaper repair.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 3 · COMPLEX SESSION MANAGEMENT ═════════════════════════════════════ */

const SESSION_MGMT = [
  { id: 'templates', name: 'Templates', blurb: 'A template saves your routing, buses, shared effects and track names, so every mix starts with the setup already done.' },
  { id: 'folders', name: 'Folders & visibility', blurb: 'Fold the drums into one lane until they need attention. What you cannot see cannot distract you.' },
  { id: 'maps', name: 'Routing maps', blurb: 'On big sessions, write the signal flow down. The map helps you catch a track that reaches the mix by two paths, which tired ears can miss late at night.' },
  { id: 'order', name: 'Processing order', blurb: 'Know WHY each insert sits where it does. EQ into a compressor sounds different from a compressor into EQ.' },
  { id: 'cpu', name: 'Resource management', blurb: 'Freeze, commit or bounce heavy plugin chains (turn them into plain audio). When playback stutters, it is hard to judge what you hear.' },
] as const;

function PageSessionMgmt({ ctx }: { ctx: PageCtx }) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Open every practice', hit: seen.size >= SESSION_MGMT.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>A mix with 80 tracks goes much better when you get the SESSION ready first: organized, mapped, and light enough for your computer to run.</Lead>
      <Card>
        <Eyebrow>THE PRACTICES</Eyebrow>
        <ConceptList items={SESSION_MGMT.map((p) => ({ id: p.id, name: p.name, blurb: p.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
      </Card>
      <Card>
        <Eyebrow>THIS SESSION’S ROUTING MAP</Eyebrow>
        <Body>This is the map for the 8-track session you will repair on the final page. Channels feed the family buses, and those buses feed the mix. On a real 80-track session, a map like this saves you from digging through tracks to find where a signal goes.</Body>
        {/* Art fix 2026-10-16: drawn as the mixer itself — strips, group and
            master faders, every wire on its own pin (advFigures). */}
        <RoutingMapArt />
      </Card>
      <UnderstandingCheck
        question="Should EQ go before the compressor or after it?"
        options={['Always EQ first — that is the professional standard', 'Always compressor first — it protects the EQ from peaks', 'It depends: EQ first changes what the compressor hears', 'The insert order makes no audible difference at all']}
        correct={2}
        explain="A cut before the compressor changes what its detector hears, so low rumble stops making the compressor pump. The same cut placed after the compressor only reshapes the output. Both can be right. The ORDER is your decision, and knowing why you chose it is the advanced skill."
        wrong={[
          'Be careful with the word “always.” No insert order is a law. What decides the order?',
          'Be careful with the word “always.” Neither order is the only right one. Each order gives a different result.',
          undefined,
          'The order is easy to hear. Send a sound with low rumble into a compressor. Try the EQ before it, then after it, and listen.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 4 · GROUPS, SUBGROUPS & VCAs — WHAT CARRIES AUDIO ══════════════════ */

const DRUMS_ONLY: MixSettings = { bass: { mute: true }, gtr: { mute: true }, keys: { mute: true }, lead: { mute: true }, bgv: { mute: true } };

function PageGroupsDeep({ ctx }: { ctx: PageCtx }) {
  const [checkDone, setCheckDone] = useState(false);
  // The comparison the six-terms page could only DESCRIBE, now heard: one
  // LINKED compressor across the summed kit (bus glue — shared envelope: the
  // kick's hit ducks the hat with it) vs the same compressor duplicated on
  // each drum separately (three private envelopes, no glue).
  const busVariants = useMemo<readonly MixVariant[]>(
    () => [
      { id: 'dry', label: 'KIT, NO COMP', settings: DRUMS_ONLY },
      { id: 'bus', label: 'ONE BUS COMP', settings: DRUMS_ONLY, busComp: { thresholdDb: -22, ratio: 4, attackMs: 8, releaseMs: 140 }, matchTo: 'dry' },
      { id: 'each', label: 'PER-TRACK COMP', settings: { ...DRUMS_ONLY, kick: { comp: { thresholdDb: -24, ratio: 4, attackMs: 8, releaseMs: 140 } }, snare: { comp: { thresholdDb: -24, ratio: 4, attackMs: 8, releaseMs: 140 } }, perc: { comp: { thresholdDb: -24, ratio: 4, attackMs: 8, releaseMs: 140 } } }, matchTo: 'dry' },
    ],
    [],
  );
  const pb = useMixPlayback(busVariants);
  // The drawing follows the picked variant at once (even with sound off),
  // and the PULL keys show where a −6 dB move acts (art fix 2026-10-16).
  const [comp, setComp] = useState<GroupComp>('dry');
  const [pull, setPull] = useState<GroupPull>('none');
  const heardAll = ['dry', 'bus', 'each'].every((id) => pb.heard.includes(id));
  const goals = [
    { label: 'Hear dry, bus comp, per-track comp', hit: heardAll },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>You met the six routing terms in Beginning Mixing. Now hear the difference that matters most in real routing: SHARED processing needs a shared audio path. One compressor across a summed kit does not behave like the same compressor copied onto each drum.</Lead>
      <Card>
        <Eyebrow>GLUE, HEARD</Eyebrow>
        <Prompt>Drums only, three ways, level-matched. In ONE BUS COMP the whole kit moves as a unit: when the kick hits, the compressor turns the hi-hat (on PERC) down too. In PER-TRACK COMP each drum is squeezed on its own, so the drums are controlled but not glued together.</Prompt>
        <AbPlayer pb={pb} variants={busVariants} onPick={(id) => setComp(id as GroupComp)} note="This is why one compressor on a drum subgroup makes the kit sound like one unit, and the same compressor on every drum does not." />
      </Card>
      <Card>
        <Eyebrow>WHERE THE COMPRESSOR SITS — AND WHERE A PULL ACTS</Eyebrow>
        <Prompt>The drawing follows your pick above. Then pull the VCA or the subgroup down 6 dB and watch where the cut acts.</Prompt>
        <GroupsArt comp={comp} pull={pull} />
        <Row>
          {(
            [
              { id: 'none', label: 'NO PULL' },
              { id: 'vca', label: 'PULL VCA −6' },
              { id: 'sub', label: 'PULL SUBGROUP −6' },
            ] as const
          ).map((o) => (
            <Btn key={o.id} label={o.label} tone={pull === o.id ? 'primary' : 'plain'} selected={pull === o.id} onPress={() => setPull(o.id)} a11y={o.id === 'none' ? 'No fader pulled' : `Pull the ${o.id === 'vca' ? 'VCA' : 'subgroup'} down 6 dB`} />
          ))}
        </Row>
        <Body>{groupsPullReadout(pull, comp)}</Body>
      </Card>
      <Card tone="note">
        <Eyebrow>WHEN EACH TOOL WINS</Eyebrow>
        {/* AM-02 (owner 2026-11-15: "build waves 1 thru 3", D62): a plain
            first sentence, then one short line per tool; the two bracketed
            asides are their own lines. Same facts, no nesting. */}
        <Body>Each tool wins at a different job. Advanced mixes use all three, on purpose.</Body>
        <Body>SUBGROUP: shared processing. The summed audio passes the bus inserts, then one fader trims the processed result. The channel faders feeding it set the drive INTO those inserts.</Body>
        <Body>VCA/DCA: one fader for many channels, with NO summed path. Right for level control that must not touch each channel’s own processing.</Body>
        <Body>A VCA does still change the drive into a bus compressor downstream, and it scales the channels’ post-fader sends, which a subgroup fader does not.</Body>
        <Body>CONTROL GROUP: linked controls for editing convenience.</Body>
      </Card>
      <UnderstandingCheck
        question="You can pull a VCA down 6 dB, or pull a drum subgroup’s fader down 6 dB. What is one difference that matters?"
        options={['None: they are identical in every audible way', 'The VCA also lowers each channel’s post-fader sends', 'The subgroup version always sounds cleaner and tighter', 'The VCA version changes the tone of the drums']}
        correct={1}
        explain="A VCA turns the CHANNELS down — so everything post-fader on each channel, sends included, follows. A subgroup fader turns down the summed result AFTER the subgroup’s processing — the channels (and their sends) keep feeding as before."
        wrong={[
          'Put a reverb send on each drum channel, try both moves, and listen. You will hear a difference.',
          undefined,
          'Neither one is cleaner. What differs is WHERE the gain changes.',
          'On its own, a VCA only changes level. The tone can change only when less level reaches a processor after it, such as a subgroup compressor.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ 5 · ADVANCED AUXILIARY ROUTING ═════════════════════════════════════ */

const AUX_TOPICS = [
  { id: 'returns', name: 'Multiple returns', blurb: 'You might use one reverb for drums, another for vocals, a tempo delay and a parallel path. Give each one its own return, so you can set its level or mute it alone.' },
  { id: 'cue', name: 'Cue mixes', blurb: 'Give each performer a headphone mix from pre-fader sends. Your fader moves never reach their ears, and the balance they want does not limit yours.' },
  { id: 'sidechain', name: 'Sidechain feeds', blurb: 'A send can feed a DETECTOR instead of an effect — the kick telling the bass compressor when to duck.' },
  { id: 'solosafe', name: 'Solo-safe returns', blurb: 'Soloing a track mutes the other channels and the returns. A return marked solo-safe is not muted, so the track’s reverb stays audible.' },
  { id: 'feedback', name: 'Feedback prevention', // ⛔ A RETURN DOES OUTPUT TO THE MIX — routing.ts declares `out: 'mix'`,
    //    and it is how every reverb in this lab is heard. What it has no
    //    default of is a SEND of its own, which is the actual point.
    blurb: 'If a return feeds a path that leads back into the same return, the signal loops and builds into loud feedback. A return outputs to the mix, but by default it does NOT have a send of its own, so a loop only exists if you create one. Check before you patch, and pull the monitors down while you do.' },
] as const;

function PageAuxAdvanced({ ctx }: { ctx: PageCtx }) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [checkDone, setCheckDone] = useState(false);
  const goals = [
    { label: 'Open every routing tool', hit: seen.size >= AUX_TOPICS.length },
    { label: 'Pass the check', hit: checkDone },
  ];
  const latched = useVisitGoals(ctx, goals);
  return (
    <View style={styles.page}>
      <Lead>The aux system can send a copy of any signal anywhere, at any level. A big part of advanced mixing is knowing which copies exist and where each one ends up.</Lead>
      <Card>
        <Eyebrow>THE TOOLS</Eyebrow>
        <Prompt>Open a tool — the drawing lights its path (every tool you have opened stays lit).</Prompt>
        <AuxArt opened={seen} />
        <ConceptList items={AUX_TOPICS.map((p) => ({ id: p.id, name: p.name, blurb: p.blurb }))} opened={seen} onOpen={(id) => setSeen((s) => new Set(s).add(id))} />
      </Card>
      <UnderstandingCheck
        question="You solo the lead vocal and its lush reverb vanishes with everything else. What is the professional fix?"
        options={['Never use solo while you mix', 'Mark the reverb RETURN solo-safe', 'Print the reverb onto the vocal track', 'Turn the reverb into an insert on the vocal']}
        correct={1}
        explain="A solo-safe return is not muted when you solo a track. Solo the vocal and you hear it with its reverb, which is the sound you are actually mixing."
        wrong={[
          'Solo is too useful to give up. The fix is one setting on the return.',
          undefined,
          'Printing locks today’s reverb onto the track for good. There is a simpler fix, and you can undo it at any time.',
          'An insert runs the WHOLE vocal through the reverb, and the other tracks can no longer share it.',
        ]}
        onCorrect={() => setCheckDone(true)}
      />
      <GoalChips goals={goals} latched={latched} />
    </View>
  );
}

/* ════ export ═════════════════════════════════════════════════════════════ */

export const MIXING_ADV_PAGES_A: PageDef[] = [
  { title: 'Before You Begin', short: 'GATE', Component: PageGate, manualDone: true },
  { title: 'Advanced Mix Planning', short: 'PLAN', Component: PagePlanning, manualDone: true },
  { title: 'Complex Session Management', short: 'SESSION', Component: PageSessionMgmt, manualDone: true },
  { title: 'Groups, Subgroups & VCAs', short: 'GROUPS', Component: PageGroupsDeep, manualDone: true },
  { title: 'Advanced Auxiliary Routing', short: 'AUX', Component: PageAuxAdvanced, manualDone: true },
];

const styles = StyleSheet.create({
  page: { gap: 12 },
});
