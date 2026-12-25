/**
 * Patchbay Signal Flow & Normalling — pages 1–7 (Phase A, owner brief
 * 2026-09-10). Teaching order per the brief: direction → thru → what
 * "normal" means → the physical contact → full-normal's four states →
 * the half-normal surprise. ALL COPY RATIFIED by the owner 2026-09-10 (sheet:
 * docs/APE_PATCHBAY_LAB_COPY_2026_09_10.md).
 *
 * Sources behind the teaching claims (cited in-app on the wrap page):
 * Neutrik patch-panel documentation (normalling definitions, half-normalled
 * top/bottom variants), Bittree (half-normal tap behavior), ART / Behringer
 * patchbay manuals (source-over-destination layout), Samson (Normal /
 * Half-Normal / Thru labeling).
 */
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import type { PageCtx, PageDef } from '../kit/PagedLab';
import { Body, Card, Eyebrow, Lead, Prompt } from '../tuning/components/primitives';
import { UnderstandingCheck } from '../tuning/components/check';
import { PredictCheck } from './predictCheck';
import { useRef, useState } from 'react';
import { PATCH_PAIR_GLASS_ASPECT, PairStatus, PatchPairDrawing, PatchPairView } from './art/PatchPairView';
import { JACK_ASPECT, JACK_BADGE, JackCutawayDrawing, useContactAnnounce } from './art/JackCutaway';
import { contactsOpen, resolvePair } from './engine/patchbay';
import { GoalChips, MantraCard, useStationState, useVisitGoals } from './bits';
import { PatchbayRack, cutawayBezel, insertionFader, jackKeys, pairBezel } from './rackLayout';
import { StudioBayView } from './art/StudioBayView';
import { STUDIO_PAIRS } from './engine/scenariosB';
import { CollapsibleSection } from '../LabShell';

/** Page 1's lead (PB-01, PB-04): what a patchbay is, the one convention, and the two parts. */
export const PB_PAGE1_LEAD =
  'This is a patchbay: the studio’s main audio inputs and outputs meet here. On most bays, and on every bay in this lab, the top row is OUT and the bottom row is IN; some bays are wired the other way, so check the label. The lab has two parts, and part one ends on page 13: a good place to stop.';

/** The single pair most pages teach on. */
const SRC = 'CONSOLE OUT 1';
const DST = 'INTERFACE IN 1';

/* ── 1 · Signal falls downhill ──────────────────────────────────────────── */

function PageDirection({ ctx }: { ctx: PageCtx }) {
  // PB-01 + PB-04 (owner 2026-11-15: "build waves 1 thru 3", D62), built as one change: page 1 opens
  // on the bay itself, rows marked OUT and IN, with the plain line and the two-parts line in the lead
  // it replaces (same length). The two row-lists the picture now shows fold away (a line in, a line
  // out); their ratified words are kept, unchanged, inside the fold.
  return (
    <View style={{ gap: 12 }}>
      <StudioBayView pairs={STUDIO_PAIRS} rowMarks reduceMotion={ctx.reduceMotion} />
      <Lead>{PB_PAGE1_LEAD}</Lead>
      <CollapsibleSection title="WHAT PLUGS INTO EACH ROW" startOpen={false}>
        <Card>
          <Eyebrow>TOP ROW = SOURCES · OUTPUTS</Eyebrow>
          <Body>Console direct outs · mic preamp outs · interface outs · playback outs · processor outs. Signal LEAVES equipment here.</Body>
        </Card>
        <Card>
          <Eyebrow>BOTTOM ROW = DESTINATIONS · INPUTS</Eyebrow>
          <Body>Console inputs · interface inputs · recorder inputs · processor inputs · amplifier inputs. Signal ENTERS equipment here.</Body>
        </Card>
      </CollapsibleSection>
      <Card tone="math">
        <Text style={local.hill}>Signal falls downhill. Top → Bottom.</Text>
        <Body>
          Keep that picture in mind for the whole lab. For every vertical pair of jacks, ask the same four questions: What is the
          source? What is the destination? Where does the signal travel with no patch cord inserted? And exactly what changes
          when I plug into the top or bottom jack?
        </Body>
      </Card>
      <MantraCard />
    </View>
  );
}

/* ── 2 · One pair, two pictures ─────────────────────────────────────────── */

function PagePair({ ctx }: { ctx: PageCtx }) {
  // Deliberately a THRU pair (cognition pass 2026-09-10): the learner's first
  // touch must NOT show a normal — that reveal belongs to page 4, after thru
  // has established the problem normalling solves.
  const { state, toggle } = useStationState('thru');
  // Rack page (owner 2026-10-10): the pair pinned on the glass, the jacks in
  // the dock (the jack taps on the drawing still work), the status in the well.
  return (
    <PatchbayRack
      rack={{
        aspect: PATCH_PAIR_GLASS_ASPECT,
        draw: (w) => (
          <PatchPairDrawing glass w={w} state={state} sourceLabel={SRC} destLabel={DST} topPatchLabel="YOUR CABLE" bottomPatchLabel="YOUR CABLE" onToggleJack={toggle} reduceMotion={ctx.reduceMotion} />
        ),
        bezel: pairBezel(state, SRC, DST),
        params: jackKeys(state, toggle),
        initialParam: 'top',
      }}
    >
      <Lead>
        This is ONE vertical pair — the smallest unit of any patchbay. You will always see it two ways at once: the physical
        front panel on top (your pair is the outlined column), and the signal path underneath. The main thing to learn is how the two pictures match.
      </Lead>
      <PairStatus
        state={state}
        sourceLabel={SRC}
        destLabel={DST}
        caption="Marching dashes = signal flowing now. Dim dots = a possible path that is inactive. Gold = a patch cord."
      />
      <Prompt>Tap the TOP and BOTTOM jacks and just watch what changes — panel above, path below. No wrong moves here.</Prompt>
      <Body>
        These dashes, dots and colors mean the same thing on every page of the lab.
      </Body>
    </PatchbayRack>
  );
}

/* ── 3 · Thru first: nothing is connected yet ───────────────────────────── */

function PageThru({ ctx }: { ctx: PageCtx }) {
  const { state, toggle } = useStationState('thru');
  const flow = resolvePair(state);
  const routed = flow.destinationHears === 'patch' && state.topPlugged;
  const goals = [
    { label: 'SEE THE DEAD END (top only)', hit: state.topPlugged && !state.bottomPlugged },
    { label: 'COMPLETE THE ROUTE (both jacks)', hit: routed },
  ];
  const latched = useVisitGoals(ctx, goals);
  const chips = <GoalChips goals={goals} latched={latched} />;
  return (
    <PatchbayRack
      rack={{
        aspect: PATCH_PAIR_GLASS_ASPECT,
        draw: (w) => (
          <PatchPairDrawing
            glass
            w={w}
            state={state}
            sourceLabel={SRC}
            destLabel={DST}
            // The top cord's far-end label is honest about the dead end until the
            // route is actually completed (cognition pass 2026-09-10 — the picture
            // must never claim a connection the status denies).
            // R7-PB-01/02/03: routed = ONE cord looping top → bottom; labels
            // fit the 18-character trim; a lone bottom cord brings an ALT SOURCE
            topPatchLabel={routed ? 'TOP TO BOTTOM' : 'NOT PLUGGED IN'}
            bottomPatchLabel={routed ? 'TOP TO BOTTOM' : 'ALT SOURCE'}
            loopCord
            onToggleJack={toggle}
            reduceMotion={ctx.reduceMotion}
          />
        ),
        bezel: pairBezel(state, SRC, DST),
        params: jackKeys(state, toggle),
        initialParam: 'top',
      }}
    >
      <Lead>
        We start with the simplest wiring: THRU. On the back of the bay, the top connection goes only to the top front jack, and the bottom connection goes only to the bottom front jack. There is NO internal path between top and bottom.
      </Lead>
      <PairStatus state={state} sourceLabel={SRC} destLabel={DST} />
      {chips}
      <Prompt>
        First patch ONLY the top jack, and before reading the status line, answer for yourself: where does the console’s
        signal go now? Then patch the bottom too and connect the two by cable.
      </Prompt>
      <Body>
        A thru pair never makes a connection by itself: if the engineer does nothing, nothing is connected. A patch cord is the ONLY way from top to bottom. Remember that, because the next page changes it.
      </Body>
    </PatchbayRack>
  );
}

/* ── 4 · What “normal” means ────────────────────────────────────────────── */

function PageNormal({ ctx }: { ctx: PageCtx }) {
  const state = { config: 'full' as const, topPlugged: false, bottomPlugged: false };
  return (
    <View style={{ gap: 12 }}>
      <Lead>
        Same pair, one change inside: this bay is NORMALLED. Look — the signal is already flowing, and there is no patch cord
        anywhere.
      </Lead>
      <PatchPairView
        state={state}
        sourceLabel="CONSOLE OUT 1"
        destLabel="INTERFACE IN 1"
        reduceMotion={ctx.reduceMotion}
        caption="NO PATCH CORD REQUIRED — the connection above is happening inside the bay."
      />
      <Card tone="math">
        <Text style={local.hill}>Normal means there is already a connection before you plug in a patch cable.</Text>
        <Body>
          A normal is the patchbay saying: “If the engineer does nothing, I will connect this source to this destination.” That
          idea matters more than any of the terminology.
        </Body>
      </Card>
      <UnderstandingCheck
        question="With NO patch cord inserted anywhere, where does the signal from this console output go?"
        options={[
          'Nowhere — patch cords make every connection',
          'Down the internal normal, top to bottom, into Interface In 1',
          'To every destination on the patchbay at once',
          'Back into the console',
        ]}
        correct={1}
        explain="The internal normal contacts carry it from top to bottom. The default route is there before you plug in any cord."
        wrong={[
          'That was the THRU pair on the last page. A normalled pair has its default route already connected.',
          undefined,
          'A normal joins ONE vertical pair — this source to this destination, not the whole bay.',
          'Nothing reflects it backward — the normal carries it downhill to the destination below.',
        ]}
        onCorrect={() => {
          if (!ctx.isDone) ctx.markDone();
        }}
      />
    </View>
  );
}

/* ── 5 · The switching contact ──────────────────────────────────────────── */

function PageContact({ ctx }: { ctx: PageCtx }) {
  const [insertion, setInsertion] = useState(0);
  const open = contactsOpen(insertion);
  // "Restore" latches only after the learner has SEEN the break: a render-time
  // ref latch, same pattern as useVisitGoals (no setState during render).
  const wasOpenRef = useRef(false);
  if (open) wasOpenRef.current = true;
  const goals = [
    { label: 'BREAK THE NORMAL (insert fully)', hit: open },
    { label: 'RESTORE IT (pull the plug back out)', hit: wasOpenRef.current && !open },
  ];
  const latched = useVisitGoals(ctx, goals);
  useContactAnnounce(open);
  // Rack page (owner 2026-10-10): the cutaway pinned on the glass, the plug
  // driven by the PLUG INSERTION fader in the dock (it was a slider under the
  // drawing), the % / contacts readout on the bezel.
  const chips = <GoalChips goals={goals} latched={latched} />;
  return (
    <PatchbayRack
      rack={{
        aspect: JACK_ASPECT,
        draw: (w) => <JackCutawayDrawing insertion={insertion} reduceMotion={ctx.reduceMotion} w={w} h={w / JACK_ASPECT} />,
        badge: JACK_BADGE,
        bezel: cutawayBezel(insertion),
        params: [insertionFader(insertion, setInsertion)],
        initialParam: 'insertion',
        hideDragTag: true,
      }}
    >
      <Lead>
        Why does plugging in change the routing? Because a normal is a spring contact inside the jack, and the plug physically moves it. Drive the plug in slowly and watch the metal.
      </Lead>
      {chips}
      <Body>
        At rest, the tip spring presses on the normal contact and the source flows to the destination. As the plug seats, its
        tip wedges under the spring and lifts it off — the normal is BROKEN, and the spring now touches the plug instead, so the signal goes out on your patch cord. The plug has opened a switch.
      </Body>
      <Body>
        This cutaway shows a jack that breaks the normal on the source side — the top jack of a full-normal pair, for example. On the common
        half-normal bay this switch sits in the bottom (input) jack instead, so there your plug takes over the destination.
      </Body>
    </PatchbayRack>
  );
}

/* ── 6 · Full-normal: the four states ───────────────────────────────────── */

function PageFullStates({ ctx }: { ctx: PageCtx }) {
  const { state, toggle } = useStationState('full');
  const goals = [
    { label: 'A · NOTHING PATCHED', hit: !state.topPlugged && !state.bottomPlugged },
    { label: 'B · TOP ONLY', hit: state.topPlugged && !state.bottomPlugged },
    { label: 'C · BOTTOM ONLY', hit: !state.topPlugged && state.bottomPlugged },
    { label: 'D · BOTH', hit: state.topPlugged && state.bottomPlugged },
  ];
  const latched = useVisitGoals(ctx, goals);
  // The description of the CURRENT state rides the diagram itself, so each
  // visit reads its own card at the moment of the state (cognition pass
  // 2026-09-10 — the meaning must bind to the state, not sit in a skippable
  // paragraph below).
  const stateCaption =
    !state.topPlugged && !state.bottomPlugged
      ? 'A — the normal carries signal from the source to the destination. No cords required.'
      : state.topPlugged && !state.bottomPlugged
        ? 'B — the top insertion broke the normal: the destination went silent, and the signal goes out on your cord.'
        : !state.topPlugged && state.bottomPlugged
          ? 'C — the bottom insertion broke the normal too: your patch replaced the source, which now dead-ends at its jack.'
          : 'D — both patched: the source feeds your top cord, and your bottom cord feeds the destination. The two routes are separate.';
  const chips = <GoalChips goals={goals} latched={latched} />;
  return (
    <PatchbayRack
      rack={{
        aspect: PATCH_PAIR_GLASS_ASPECT,
        draw: (w) => (
          <PatchPairDrawing glass w={w} state={state} sourceLabel={SRC} destLabel={DST} topPatchLabel="ANALYZER" bottomPatchLabel="DRUM MACHINE" onToggleJack={toggle} reduceMotion={ctx.reduceMotion} />
        ),
        bezel: pairBezel(state, SRC, DST),
        params: jackKeys(state, toggle),
        initialParam: 'top',
      }}
    >
      <Lead>
        FULL-NORMAL: inserting into EITHER front jack breaks the normal. From here on, the ✕ in the diagram marks exactly that
        — a normal that exists but is being held open by a plug. A full-normal pair has exactly four states — visit all four
        and read each one as you make it.
      </Lead>
      <PairStatus state={state} sourceLabel={SRC} destLabel={DST} caption={stateCaption} />
      {chips}
    </PatchbayRack>
  );
}

/* ── 7 · Half-normal: the surprise ──────────────────────────────────────── */

function PageHalfSurprise({ ctx }: { ctx: PageCtx }) {
  const { state, toggle } = useStationState('half', 'bottom');
  const flow = resolvePair(state);
  const [predicted, setPredicted] = useState(false);
  const goals = [
    { label: 'PREDICT IT (answer above)', hit: predicted },
    { label: 'THEN DO IT (patch the top)', hit: flow.isSplit },
  ];
  const latched = useVisitGoals(ctx, goals);
  const chips = <GoalChips goals={goals} latched={latched} />;
  return (
    <PatchbayRack
      rack={{
        aspect: PATCH_PAIR_GLASS_ASPECT,
        draw: (w) => (
          <PatchPairDrawing
            glass
            w={w}
            state={state}
            sourceLabel={SRC}
            destLabel={DST}
            topPatchLabel="ANALYZER"
            bottomPatchLabel="DRUM MACHINE"
            // The jacks stay INERT until the prediction is committed — the whole
            // point of predict-first is that the commitment precedes the evidence
            // (cognition pass 2026-09-10). ANY committed pick unlocks them, right
            // or wrong, so a wrong guess can be tested (beginner audit 2026-11-14).
            onToggleJack={predicted ? toggle : undefined}
            reduceMotion={ctx.reduceMotion}
          />
        ),
        bezel: pairBezel(state, SRC, DST),
        // …and so are their dock keys: they appear once the prediction is in.
        params: predicted ? jackKeys(state, toggle) : [],
        initialParam: 'top',
      }}
    >
      <Lead>
        This starts out looking just like full-normal: signal flows from the source to the destination through the normal. But this bay is
        HALF-NORMALLED. So — what’s different? Commit to a prediction before you touch anything.
      </Lead>
      <PredictCheck
        eyebrow="PREDICT BEFORE PATCHING"
        question="You plug a cable into the TOP front jack of this half-normal pair. What happens to the destination?"
        options={[
          'It goes silent, exactly like full-normal',
          'It keeps receiving the source — and the cable gets a copy too',
          'It starts receiving the cable’s far end instead',
        ]}
        correct={1}
        explain="That is the half-normal difference: the TOP insertion does NOT break the normal. The top jack becomes a tap of the source."
        wrong={[
          'Reasonable guess — that is exactly what full-normal would do. The jacks are unlocked: patch the TOP jack and watch the normal.',
          undefined,
          'Cables patched into the TOP carry signal OUT; it is the BOTTOM jack that feeds this destination from a cable. The jacks are unlocked: patch the TOP jack and see.',
        ]}
        onCommit={() => setPredicted(true)}
      />
      <PairStatus
        state={state}
        sourceLabel={SRC}
        destLabel={DST}
        caption={
          !predicted
            ? 'Commit to your prediction above first — then the jacks unlock.'
            : flow.isSplit
              ? 'The normal DID NOT break. One source, two destinations — this is the split.'
              : 'Jacks unlocked — now patch the TOP and watch the normal.'
        }
      />
      {chips}
      {flow.isSplit ? (
        <>
          <Card tone="ok">
            <Body>
              There it is. The source still feeds its destination AND your cable. The top jack of a full-normal pair would have cut the destination off; this one shares the signal. The next pages show why that is so useful — and where half-normal still breaks.
            </Body>
          </Card>
          <MantraCard />
        </>
      ) : null}
    </PatchbayRack>
  );
}

export const PATCHBAY_PAGES_A: PageDef[] = [
  { title: 'Signal falls downhill', short: 'TOP↓BTM', Component: PageDirection, reading: true },
  { title: 'One pair, two pictures', short: 'PAIR', Component: PagePair, reading: true, rack: true },
  { title: 'Thru: nothing is connected yet', short: 'THRU', Component: PageThru, manualDone: true, rack: true },
  { title: 'What “normal” means', short: 'NORMAL', Component: PageNormal, manualDone: true },
  { title: 'The switching contact', short: 'CONTACT', Component: PageContact, manualDone: true, rack: true },
  { title: 'Full-normal: the four states', short: 'FULL', Component: PageFullStates, manualDone: true, rack: true },
  { title: 'Half-normal: the surprise', short: 'HALF', Component: PageHalfSurprise, manualDone: true, rack: true },
];

const local = StyleSheet.create({
  // Amber, not gold: within this lab gold means exactly one thing — a patch
  // cord (design pass 2026-09-10).
  hill: { color: colors.amber, fontFamily: fonts.oswaldSemiBold, fontSize: 16, letterSpacing: 0.6, lineHeight: 22 },
});
