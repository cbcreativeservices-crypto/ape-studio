/**
 * stageplot/inputs/BoxPanel — NUMBERED STAGE BOXES (owner GO 2026-11-13: "the
 * ability to place where stage boxes are"). A stage box is the box on the
 * stage the input cables plug into: a digital stage box sends its inputs to
 * the console over one network cable; an analog one is the end of a
 * multicore cable (a snake). Each box has a name (SB1, SB2…), a number of
 * input sockets as sold, optional returns, and a place on the stage drawing.
 *
 *   • AUTO-ASSIGN SOCKETS fills sockets in channel order on the box nearest each
 *     source (spAutoAssignBoxes). It never moves a socket chosen by hand, and
 *     one UNDO puts every socket back.
 *   • THE PATCH SUMMARY: each box with its sockets used and free.
 *   • A socket is chosen by hand in the input's own editor.
 *
 * Every change is one spModel edit through the editor's `apply`.
 */
import { useState } from 'react';
import { View } from 'react-native';
import { SP_SUPPLIER_WORD } from '../../../../features/stageplot/spCatalog';
import { spBoxLine, spBoxSizeWords, spBoxUse, spBoxUseWords } from '../../../../features/stageplot/spDerive';
import { SP_BOX_MAX, SP_BOX_SIZES, spAddBox, spAutoAssignBoxes, spBox, spBoxFeedWords, spBoxName, spBoxObject, spBoxes, spFeedTargets, spLocationWord, spRemoveBox, spSetBoxFeed, spSetBoxReturnFeed, spUpdateBox } from '../../../../features/stageplot/spModel';
import type { SpId, SpStageBox, SpSupplier } from '../../../../features/stageplot/spTypes';
import { spmBoxReturnLines } from '../monitors/monitorPlan';
import { useSpEditor } from '../spContext';
import { placeOnStage } from '../spIssueActions';
import { Button, Choice, Count, FocusMark, HelpTip, Note, NumberField, RowCard, Section, Switch, TextField, type SectionFold } from '../spForm';
import { Lines, RemoveStep, SheetBody, Small, SubTitle, bitStyles } from './bits';
import { spBoxNeedsFix } from './inputsFolds';
import { SP_SUPPLIERS, spBoxSocketLines } from './inputsLogic';

const SUPPLIER: { value: SpSupplier; label: string }[] = SP_SUPPLIERS.map((value) => ({ value, label: SP_SUPPLIER_WORD[value] }));
const KIND: { value: SpStageBox['kind']; label: string }[] = [
  { value: 'digital', label: 'Digital stage box' },
  { value: 'analog', label: 'Analog box on a multicore (snake)' },
  { value: 'unknown', label: 'To be confirmed' },
];
// (a size not sold as one of these is typed in the field under them: no chip is lit then)
const SIZES: { value: string; label: string }[] = SP_BOX_SIZES.map((n) => ({ value: String(n), label: `${n} inputs` }));

// (round 3, learner point 21) shortened to what a student needs
export const SP_BOX_HELP =
  'A stage box is where your microphone and DI cables plug in. A digital box has the microphone preamplifiers inside and sends every input to the console over a network cable, so it works only with a console that uses the same network type. An analog box is the end of a snake: a multicore cable to the console, often through a splitter that also feeds a monitor console. Most boxes also have returns: lines back to the stage for monitor mixes, and often for the PA amplifiers. A 16/8 box (also written 16 x 8) has 16 inputs and 8 returns. A small box that plugs into a main box, for example by the drums, is a sub-snake.';

/** (round 2) Help for the "Connects to" field of a digital box. */
export const SP_CONNECTS_HINT =
  'Type the console this box plugs into, and its network type if you know it (for example, Dante). A digital box works only with a console that uses the same network type. Usually that means a console from the same maker, unless both use Dante or the console has an extra network card.';

/** (round 2) Help for a sub-snake. */
export const SP_SUB_HINT =
  'Most boxes go straight to the console: a digital box by a network cable, an analog one by its multicore. A sub-snake is a small analog box, for example by the drums, whose own cable plugs into sockets of a main box. Each socket of the sub-snake then arrives on one socket of the main box. If the sub-snake has returns, they come through returns of the main box: say which ones under “Where its returns come from”. Boxes that already plug into this box are not in the list.';

/** (round 3) Help for a sub-snake's returns. */
export const SP_SUB_RETURNS_HINT =
  'The sub-snake’s cable also brings monitor mixes out to it from the main box. Each return of the sub-snake is wired to one return of the main box, so those main-box returns cannot carry another mix.';

export function BoxPanel({ selectedId, onOpen, fold }: { selectedId: SpId | null; onOpen: (boxId: SpId) => void; fold?: SectionFold }) {
  const ed = useSpEditor();
  const p = ed.project;
  const uses = spBoxUse(p);
  /** What the last AUTO-ASSIGN SOCKETS did, said in words under it. */
  const [said, setSaid] = useState<string | null>(null);

  const add = () => {
    const made = spAddBox(p);
    ed.apply((q) => spAddBox(q).p);
    setSaid(null);
    onOpen(made.id);
  };
  const auto = () => {
    const r = spAutoAssignBoxes(p);
    ed.apply((q) => spAutoAssignBoxes(q).p);
    setSaid(
      [
        `${r.placed === 1 ? '1 input has' : `${r.placed} inputs have`} a socket chosen by AUTO-ASSIGN SOCKETS.${uses.length > 1 ? ' Each input goes to the box nearest it, so inputs next to each other in the list can be on different boxes.' : ''}`,
        r.left ? `${r.left === 1 ? '1 input still has' : `${r.left} inputs still have`} no socket: every box is full. Add a box, or choose a box with more sockets.` : '',
        r.wireless ? `${r.wireless === 1 ? '1 wireless input was' : `${r.wireless} wireless inputs were`} left for you: a receiver plugs in where its rack is, not where the singer stands. Choose the box by the rack in the input’s editor, or Console direct when the receivers are at front of house (FOH).` : '',
        'UNDO puts every socket back.',
      ]
        .filter(Boolean)
        .join(' '),
    );
  };
  const used = uses.reduce((n, u) => n + u.used.length, 0);
  const free = uses.reduce((n, u) => n + u.free, 0);

  return (
    <Section title="STAGE BOXES" hint="The boxes on the stage that your input cables plug into, and which socket each input uses." fold={fold}>
      <HelpTip title="Stage boxes, snakes and sockets" body={SP_BOX_HELP} />
      {uses.length ? (
        <View style={bitStyles.counts}>
          <Count value={uses.length} label={uses.length === 1 ? 'stage box' : 'stage boxes'} />
          <Count value={used} label={used === 1 ? 'socket used' : 'sockets used'} />
          <Count value={free} label={free === 1 ? 'socket free' : 'sockets free'} />
        </View>
      ) : (
        <Small>No stage box yet. Add one when you know where the cables plug in on the stage: the input list then says the box and socket of each input.</Small>
      )}
      {uses.map((u) => {
        const o = spBoxObject(p, u.box.id);
        const where = o ? spLocationWord(o, p.stage) : 'Not on the stage yet';
        return (
          <RowCard
            key={u.box.id}
            title={spBoxName(u.box)}
            subtitle={`${spBoxSizeWords(u.box)} · ${spBoxUseWords(u)}${u.fedBy.map((f) => ` · ${f.first === f.last ? `socket ${f.first}` : `sockets ${f.first}–${f.last}`} from ${spBoxName(f.box)}`).join('')}${u.retFedBy.map((f) => ` · returns ${f.first === f.last ? f.first : `${f.first}–${f.last}`} to ${spBoxName(f.box)}`).join('')}${u.box.feed ? ` · ${spBoxFeedWords(p, u.box)}` : ''} · ${where}`}
            badges={spBoxNeedsFix(u) ? ['NEEDS A CORRECTION'] : undefined}
            selected={selectedId === u.box.id}
            onPress={() => onOpen(u.box.id)}
            a11yLabel={`${spBoxLine(u, p)}. ${where}. Opens this stage box to edit it.`}
          />
        );
      })}
      <Button label="ADD A STAGE BOX" tone={uses.length ? 'plain' : 'primary'} onPress={add} a11yLabel="Add a stage box with 16 input sockets, and its symbol on the stage" />
      {uses.length && p.inputs.length ? (
        <>
          <Button label="AUTO-ASSIGN SOCKETS" tone="primary" onPress={auto} a11yLabel="Give every input with no socket the next free socket, in channel order, on the stage box nearest to it. Sockets you chose by hand are not moved." />
          <Small>AUTO-ASSIGN SOCKETS gives each input with no socket the next free socket on the box nearest to it, in channel order. {`Sockets you chose yourself, and inputs set to Console direct, are left alone.${spBoxes(p).some((x) => x.feed) ? ' Sockets a sub-snake plugs into are never used.' : ''} UNDO puts every socket back.`}</Small>
        </>
      ) : null}
      {said ? <Note>{said}</Note> : null}
    </Section>
  );
}

export function BoxEditor({ boxId, onClose, onLeaveForStage }: { boxId: SpId; onClose: () => void; onLeaveForStage: () => void }) {
  const ed = useSpEditor();
  const p = ed.project;
  const b = spBox(p, boxId);
  if (!b) {
    return (
      <SheetBody>
        <Note>This stage box is no longer in the list.</Note>
        <Button label="CLOSE" onPress={onClose} />
      </SheetBody>
    );
  }
  const set = (patch: Partial<Omit<SpStageBox, 'id'>>) => ed.apply((q) => spUpdateBox(q, boxId, patch));
  const o = spBoxObject(p, boxId);
  const plugged = p.inputs.filter((i) => i.box?.boxId === boxId).length;
  const sizeValue = String(b.inputs);
  const lines = spBoxSocketLines(p, boxId);
  const over = p.inputs.filter((i) => i.box?.boxId === boxId && i.box.socket > b.inputs).length;
  // (round 2) sub-snake, returns
  const uses = spBoxUse(p);
  const u = uses.find((x) => x.box.id === boxId);
  const targets = spFeedTargets(p, boxId);
  const main = b.feed ? spBox(p, b.feed.boxId) : undefined;
  const carries = b.feed ? b.feed.last - b.feed.first + 1 : b.inputs;
  const clash = main ? uses.find((x) => x.box.id === main.id)?.feedClash.find((c) => c.sub.id === boxId) : undefined;
  const retLines = u?.returnsUsed.length || u?.retFedBy.length || b.retFeed ? spmBoxReturnLines(p, boxId) : [];
  // (round 3) a sub-snake's returns through returns of its main box
  const retCarries = b.retFeed ? b.retFeed.last - b.retFeed.first + 1 : (b.returns ?? 0);
  const retClash = main ? uses.find((x) => x.box.id === main.id)?.retFeedClash.find((c) => c.sub.id === boxId) : undefined;

  return (
    <SheetBody>
      {/* what to do next, while nothing is plugged in yet (learner review) */}
      {!plugged ? <Note>{`Next: move ${spBoxName(b)} to where the box really stands (${o ? 'LOCATE ON THE STAGE' : 'PLACE ON THE STAGE'}, below), then tap AUTO-ASSIGN SOCKETS under STAGE BOXES.${o ? ` For now it stands at: ${spLocationWord(o, p.stage)}.` : ''}`}</Note> : null}
      <TextField label="Name of this stage box" value={b.name} onCommit={(t) => (t.trim() && t.trim() !== b.name ? set({ name: t.trim() }) : undefined)} placeholder="SB1" hint="Printed beside its symbol on the plot, and with each socket in the input list (SB1 · 7)." />
      <Choice label="Input sockets" value={sizeValue} options={SIZES} onChange={(v) => (Number(v) === b.inputs ? undefined : set({ inputs: Number(v) }))} hint="Choose the size it is sold as, or type another size below." />
      <NumberField label="Another size (input sockets)" value={b.inputs} min={1} max={SP_BOX_MAX} onCommit={(n) => (n == null || n === b.inputs ? undefined : set({ inputs: n }))} width="half" />
      {over ? <Note tone="warning">{`${over === 1 ? '1 input is' : `${over} inputs are`} on a socket past ${b.inputs}. Move ${over === 1 ? 'it' : 'them'} in the input’s editor, or choose a size with more sockets.`}</Note> : null}
      <NumberField label="Returns (outputs to the stage), if known" value={b.returns} min={0} max={SP_BOX_MAX} onCommit={(n) => (n === b.returns ? undefined : set({ returns: n }))} hint="Outputs that bring monitor mixes back to the stage, for wedges or amplifiers. Leave it empty if you do not know. Each mix is given its return in MONITORS." width="half" />
      <Choice<SpStageBox['kind']> label="Digital or analog" value={b.kind} options={KIND} onChange={(kind) => (kind === b.kind ? undefined : set({ kind }))} hint="Digital: one network cable to the console. Analog: a multicore cable with one pair of wires for each channel." />
      <FocusMark k="supplier">
        <Choice<SpSupplier> label="Who brings it" value={b.supplier} options={SUPPLIER} onChange={(supplier) => (supplier === b.supplier ? undefined : set({ supplier }))} hint="Usually the venue (the house snake), or the band when it brings its own console and stage box. A band’s digital box must use the same network type as the console it connects to. Name the console and the network type under Connects to." />
      </FocusMark>
      {/* (round 2) which console a digital box connects to: it must speak its format */}
      {b.kind === 'digital' || b.connectsTo.trim() || b.connectsTbc ? (
        <FocusMark k="connectsTo">
          <TextField label="Connects to (which console)" value={b.connectsTo} onCommit={(t) => (t.trim() === b.connectsTo ? undefined : set({ connectsTo: t.trim() }))} placeholder="Yamaha CL5, Dante" hint={SP_CONNECTS_HINT} />
          {!b.connectsTo.trim() ? <Switch label="Console not known yet (to be confirmed)" value={b.connectsTbc} onChange={(v) => set({ connectsTbc: v })} hint="Turn this on if you do not know yet. The packet then lists it as to be confirmed." /> : null}
        </FocusMark>
      ) : null}
      <TextField label="Note" value={b.note} onCommit={(t) => (t === b.note ? undefined : set({ note: t }))} multiline placeholder="Shared with the support act" />

      {/* (round 2) A SUB-SNAKE: this box plugs into sockets of another box */}
      {spBoxes(p).length > 1 && b.kind === 'digital' ? <Small>{`${spBoxName(b)} is digital: it joins another box or the console over the network, never through a box’s sockets. If it joins another box, say how in the note.`}</Small> : null}
      {spBoxes(p).length > 1 && b.kind !== 'digital' ? (
        <FocusMark k="feed">
          <View style={bitStyles.gap}>
            <SubTitle>Where this box plugs in</SubTitle>
            <Choice
              label={`${spBoxName(b)} connects to`}
              value={b.feed ? b.feed.boxId : ''}
              options={[{ value: '', label: 'Straight to the console' }, ...targets.map((t) => ({ value: t.id, label: `Into ${spBoxName(t)}’s sockets (this box is a sub-snake)` }))]}
              onChange={(v) => (v === (b.feed ? b.feed.boxId : '') ? undefined : ed.apply((q) => spSetBoxFeed(q, boxId, v ? { boxId: v } : null)))}
              hint={SP_SUB_HINT}
            />
            {b.feed && main ? (
              <>
                <NumberField
                  label={`First socket on ${spBoxName(main)}`}
                  value={b.feed.first}
                  min={1}
                  max={SP_BOX_MAX}
                  width="half"
                  onCommit={(n) => (n == null || !b.feed || n === b.feed.first ? undefined : ed.apply((q) => spSetBoxFeed(q, boxId, { boxId: main.id, first: n, last: n + carries - 1 })))}
                  hint={`Where socket 1 of ${spBoxName(b)} arrives.`}
                />
                <NumberField
                  label={`Last socket on ${spBoxName(main)}`}
                  value={b.feed.last}
                  min={1}
                  max={SP_BOX_MAX}
                  width="half"
                  onCommit={(n) => (n == null || !b.feed || n === b.feed.last ? undefined : ed.apply((q) => spSetBoxFeed(q, boxId, { boxId: main.id, first: b.feed?.first ?? 1, last: n })))}
                  hint={`${carries === 1 ? '1 socket' : `${carries} sockets`} of ${spBoxName(main)} ${carries === 1 ? 'carries' : 'carry'} ${spBoxName(b)}.`}
                />
                <Small>{`In the input list, socket 1 of ${spBoxName(b)} reads “${spBoxName(b)} · 1, via ${spBoxName(main)} · ${b.feed.first}”.`}</Small>
                {u?.feedPast.length ? <Note tone="warning">{`${spBoxName(main)} has ${main.inputs} input sockets, so socket${u.feedPast.length === 1 ? '' : 's'} ${u.feedPast[0]}${u.feedPast.length > 1 ? `–${u.feedPast[u.feedPast.length - 1]}` : ''} ${u.feedPast.length === 1 ? 'does' : 'do'} not exist. Choose sockets it has.`}</Note> : null}
                {u?.feedShort.length ? <Note tone="warning">{`The cable of ${spBoxName(b)} carries its ${carries === 1 ? 'socket 1' : `sockets 1–${carries}`} only, and ${u.feedShort.length === 1 ? 'an input is on socket' : 'inputs are on sockets'} ${u.feedShort.join(', ')}. Plug ${spBoxName(b)} into more sockets of ${spBoxName(main)}, or move ${u.feedShort.length === 1 ? 'that input' : 'those inputs'}.`}</Note> : null}
                {clash ? <Note tone="warning">{`${spBoxName(main)} socket${clash.sockets.length === 1 ? '' : 's'} ${clash.sockets.join(', ')} ${clash.sockets.length === 1 ? 'is' : 'are'} also given to ${clash.with.join(', ')}. One socket takes one cable: move whatever else is plugged in there, or choose other sockets here.`}</Note> : null}
              </>
            ) : null}
          </View>
        </FocusMark>
      ) : null}

      {/* (round 3) A SUB-SNAKE'S RETURNS come through returns of its main box */}
      {b.feed && main ? (
        <FocusMark k="retFeed">
          <View style={bitStyles.gap}>
            <SubTitle>Where its returns come from</SubTitle>
            {(b.returns ?? 0) > 0 ? (
              <>
                <Choice
                  label={`${spBoxName(b)}’s returns come from`}
                  value={b.retFeed ? 'main' : ''}
                  options={[
                    { value: '', label: 'Not chosen yet' },
                    { value: 'main', label: `Returns of ${spBoxName(main)}` },
                  ]}
                  onChange={(v) => (v === (b.retFeed ? 'main' : '') ? undefined : ed.apply((q) => spSetBoxReturnFeed(q, boxId, v ? {} : null)))}
                  hint={SP_SUB_RETURNS_HINT}
                />
                {b.retFeed ? (
                  <>
                    <NumberField
                      label={`First return on ${spBoxName(main)}`}
                      value={b.retFeed.first}
                      min={1}
                      max={SP_BOX_MAX}
                      width="half"
                      onCommit={(n) => (n == null || !b.retFeed || n === b.retFeed.first ? undefined : ed.apply((q) => spSetBoxReturnFeed(q, boxId, { first: n, last: n + retCarries - 1 })))}
                      hint={`Where return 1 of ${spBoxName(b)} comes from.`}
                    />
                    <NumberField
                      label={`Last return on ${spBoxName(main)}`}
                      value={b.retFeed.last}
                      min={1}
                      max={(b.retFeed?.first ?? 1) + Math.max(1, b.returns ?? 1) - 1}
                      width="half"
                      onCommit={(n) => (n == null || !b.retFeed || n === b.retFeed.last ? undefined : ed.apply((q) => spSetBoxReturnFeed(q, boxId, { first: b.retFeed?.first ?? 1, last: n })))}
                      hint={`${retCarries === 1 ? '1 return' : `${retCarries} returns`} of ${spBoxName(main)} ${retCarries === 1 ? 'carries' : 'carry'} ${spBoxName(b)}’s returns.`}
                    />
                    <Small>{`A mix on return 1 of ${spBoxName(b)} reads “${spBoxName(b)} · return 1, via ${spBoxName(main)} · return ${b.retFeed.first}”.`}</Small>
                    {u?.retFeedPast.length ? <Note tone="warning">{`${spBoxName(main)} has ${main.returns ? `${main.returns} return${main.returns === 1 ? '' : 's'}` : 'no returns listed'}, so return${u.retFeedPast.length === 1 ? '' : 's'} ${u.retFeedPast[0]}${u.retFeedPast.length > 1 ? `–${u.retFeedPast[u.retFeedPast.length - 1]}` : ''} ${u.retFeedPast.length === 1 ? 'does' : 'do'} not exist. Choose returns it has, or correct its number of returns.`}</Note> : null}
                    {u?.retFeedShort.length ? <Note tone="warning">{`${retCarries === 1 ? `Return ${b.retFeed.first} of ${spBoxName(main)} carries return 1` : `Returns ${b.retFeed.first}–${b.retFeed.last} of ${spBoxName(main)} carry returns 1–${retCarries}`} of ${spBoxName(b)} only, and a mix or another box is on ${spBoxName(b)} · return ${u.retFeedShort.join(', ')}. Use more returns of ${spBoxName(main)}, or move that mix or box to another return.`}</Note> : null}
                    {retClash ? <Note tone="warning">{`${spBoxName(main)} return${retClash.rets.length === 1 ? '' : 's'} ${retClash.rets.join(', ')} ${retClash.rets.length === 1 ? 'is' : 'are'} also given to ${retClash.with.join(', ')}. One return carries one thing: give ${retClash.with.length === 1 ? 'it' : 'them'} other returns, or choose other returns here.`}</Note> : null}
                  </>
                ) : (
                  <Small>{`Until you choose “Returns of ${spBoxName(main)}”, no mix can be given a return of ${spBoxName(b)}.`}</Small>
                )}
              </>
            ) : (
              <Small>{`If ${spBoxName(b)} has returns, type how many under Returns above. They then come through returns of ${spBoxName(main)}.`}</Small>
            )}
          </View>
        </FocusMark>
      ) : null}

      {/* (round 2) its returns, as the monitor plan gives them */}
      {(b.returns ?? 0) > 0 || u?.returnsUsed.length || u?.retFedBy.length ? (
        <View style={bitStyles.gap}>
          <SubTitle>{`Returns of ${spBoxName(b)}`}</SubTitle>
          {retLines.length ? <Lines lines={retLines} /> : <Small>No monitor mix is on a return yet.</Small>}
          <Small>Each monitor mix is given its return in MONITORS: in the mix’s editor, or with AUTO-ASSIGN RETURNS.</Small>
          <Button
            label="GO TO MONITORS"
            onPress={() => {
              onClose();
              ed.goTo('monitors');
            }}
            a11yLabel="Go to the Monitors area, where each mix is given its return"
          />
        </View>
      ) : null}

      <View style={bitStyles.gap}>
        <SubTitle>{`Sockets of ${spBoxName(b)}`}</SubTitle>
        {lines.some((l) => !l.startsWith('Free')) ? <Lines lines={lines} /> : <Small>Nothing is plugged in yet. Use AUTO-ASSIGN SOCKETS under STAGE BOXES, or choose a socket in an input’s editor.</Small>}
      </View>

      <View style={bitStyles.gap}>
        <SubTitle>On the stage</SubTitle>
        <Small>{o ? spLocationWord(o, p.stage) : 'Not on the stage yet. Place it where the box really stands, so AUTO-ASSIGN SOCKETS and AUTO-ASSIGN RETURNS can choose the nearest box.'}</Small>
        <Button
          label={o ? 'LOCATE ON THE STAGE' : 'PLACE ON THE STAGE'}
          onPress={() => {
            onLeaveForStage();
            // PLACE really places (2026-11-14): one edit, then the stage with the box selected
            if (o) ed.goTo('stage', { kind: 'object', id: o.id });
            else placeOnStage(ed, { kind: 'box', id: boxId });
          }}
          a11yLabel={o ? `Locate ${spBoxName(b)} on the stage` : `Place ${spBoxName(b)} on the stage and show it there`}
        />
      </View>

      <RemoveStep
        label="REMOVE THIS STAGE BOX"
        question={`Remove ${spBoxName(b)}?${o ? ' Its symbol leaves the stage.' : ''}${plugged ? ` ${plugged === 1 ? 'The input plugged into it then has' : `The ${plugged} inputs plugged into it then have`} no socket.` : ''}${u?.fedBy.length ? ` ${u.fedBy.map((f) => spBoxName(f.box)).join(' and ')} then ${u.fedBy.length === 1 ? 'connects' : 'connect'} to the console directly.` : ''}${u?.returnsUsed.length ? ' The mixes on its returns then have no return.' : ''}`}
        yes="YES, REMOVE IT"
        onRemove={() => {
          ed.apply((q) => spRemoveBox(q, boxId));
          onClose();
        }}
      />
    </SheetBody>
  );
}
