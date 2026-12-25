/**
 * Page 7 — EVENTS AND INSTANCES.
 *
 * One event, two generators. The learner adds a second generator, starts
 * both, changes the SPEED of one, stops one and removes the second while it
 * runs: each instance is its own, and a loop needs someone to stop it.
 *
 * WHERE THE SPEED LIVES (lead's decision 6, accuracy audit A4): in this
 * model the value is kept on the generator, the game object (GaMachine.speed:
 * a speed set while nothing plays is kept, and a new instance starts at it),
 * and the playing instance on that object follows it. The text says so, and
 * says once that real tools differ on exactly this.
 *
 * Three keys: SPEED 1 and SPEED 2 (two lanes side by side, so "one changed,
 * the other did not" is read straight off the dock) and the GENERATORS tray
 * (each generator on or off, add, remove, and the rule for what a removal
 * does to a loop: the planted fault `orphanLoop` is that rule set wrong).
 * The word "machine" is kept for a player's computer (page 18); here the
 * objects are always generators.
 *
 * Common mistake taught against: keeping one value for every copy, so all
 * the generators change together.
 */
import { useState } from 'react';
import type { PageCtx, PageDef } from '../../kit/PagedLab';
import type { DockParam } from '../../rack/rackTypes';
import { UnderstandingCheck } from '../../tuning/components/check';
import { GaRack } from '../GaLab';
import { ActivityLog, Do, FaultCard, GoalChips, Look, Note, P, ProNote, Step, Terms, marked, useVisitGoals } from '../bits';
import { gaTerms } from '../gaTerms';
import { gaCopies, type GaMachine } from '../model/gaModel';
import { gaDispatch, gaGet, useGa } from '../model/gaStore';
import { TrayBox, TrayChip, TrayNote, TrayRow, onOff, useCountWhen, useFreshProof, usePlantedFault } from './chbBits';
import { gaPlantedWhere, type GaWhere } from '../bitsLogic';
import { chbOrphans } from './data/chbScene';
import { G07 } from './guides/p07';
import { gaFact, pct, speedKey, useSince } from './shared';

const ASSETS = ['gen_hum', 'gen_air'] as const;
const TERMS = gaTerms('Audio event (game)', 'Playback instance', 'Audio Emitter', 'One-shot asset');
const G1 = 'generator-1';
const G2 = 'generator-2';

const setOrphanRule = (on: boolean) => {
  if (gaGet().faults.orphanLoop !== on) gaDispatch({ type: 'fault', patch: { orphanLoop: on } });
};

/** The GENERATORS tray: every switch, add and remove on this page, in two
 *  rows and nothing else (the tray's room on a phone is 196 pt: lead's
 *  decision 15). With generator 2 in the scene the first row takes two
 *  lines: about 188 pt in all. No note says that an instance has lost its
 *  owner: that is the planted fault's symptom, read from PLAYING and the
 *  log (lead's decision 10). The rule row shows `leave`, the rule as the
 *  page shows it: while a planted fault is not yet found, the rule that was
 *  in use before START (R2-GA1-01); `pick` makes the learner's choice;
 *  `where` says whose rule that is, the project's or the build's (checker
 *  C-4). While a stray loop still holds generator 2's place, ADD is refused
 *  by the model, and the tray says so where it is pressed (checker C-3). */
function GeneratorsTray({ leave, pick, where }: { leave: boolean; pick: (on: boolean) => void; where: GaWhere }) {
  const s = useGa();
  const m1 = s.machines.find((m) => m.id === G1);
  const m2 = s.machines.find((m) => m.id === G2);
  const strayHolds2 = !m2 && s.inst.some((i) => i.event === 'generator' && i.owner === G2);
  return (
    <TrayBox>
      <TrayRow head="ONE EVENT, PLAY_GENERATOR, FOR BOTH">
        <TrayChip label={onOff('GENERATOR 1', !!m1?.on)} selected={!!m1?.on} onPress={() => gaDispatch({ type: 'machine', id: G1, on: !m1?.on })} />
        {m2 ? <TrayChip label={onOff('GENERATOR 2', m2.on)} selected={m2.on} onPress={() => gaDispatch({ type: 'machine', id: G2, on: !m2.on })} /> : null}
        {m2 ? <TrayChip label="REMOVE GENERATOR 2" onPress={() => gaDispatch({ type: 'removeMachine', id: G2 })} /> : <TrayChip label="ADD GENERATOR 2" onPress={() => gaDispatch({ type: 'addMachine' })} />}
      </TrayRow>
      {strayHolds2 ? <TrayNote>Press ■ STOP first: generator 2’s old loop is still playing.</TrayNote> : null}
      <TrayRow head={`WHEN A GENERATOR IS REMOVED · ${where === 'project' ? 'IN PROJECT' : 'IN BUILD'}`}>
        <TrayChip label={marked('STOP ITS LOOP', !leave)} selected={!leave} onPress={() => pick(false)} />
        <TrayChip label={marked('LEAVE IT PLAYING', leave)} selected={leave} onPress={() => pick(true)} />
      </TrayRow>
    </TrayBox>
  );
}

const genWord = (m: GaMachine | undefined): string => (!m ? 'NONE' : m.on ? `ON ${pct(m.speed)}` : 'OFF');
const genA11y = (n: number, m: GaMachine | undefined): string => `generator ${n} ${!m ? 'is not in the scene' : m.on ? `is running at speed ${pct(m.speed)}` : 'is stopped'}`;

function Page({ ctx }: { ctx: PageCtx }) {
  const s = useGa();
  const { since } = useSince(s);
  const [check, setCheck] = useState(false);
  const m1 = s.machines.find((m) => m.id === G1);
  const m2 = s.machines.find((m) => m.id === G2);
  const copies = gaCopies(s, 'generator');
  const running = s.machines.filter((m) => m.on).length;
  const orphans = chbOrphans(s).length;

  // a speed moved on a PLAYING instance while two instances were playing
  const movedOne = useCountWhen(gaFact(s, `speed:${G1}`) + gaFact(s, `speed:${G2}`), copies >= 2) > 0;
  // a generator was stopped and an instance was still playing afterwards
  const stoppedOne = useCountWhen(gaFact(s, 'machineStopped'), copies >= 1) > 0;

  // the planted fault's symptom happened on this visit: a removal left a loop with no owner
  const orphanCount = since('orphan');
  const orphanSeen = orphanCount > 0;
  // THE CARD (bug test 2026-11-13, B-S3-10 / B-S3-11; round 2, R2-GA1-01).
  // Until one more orphan line than at START THE FAULT, the rule row shows
  // the rule that was in use before the start: no "?", no lock, no moved ✓.
  // FIXED needs a removal that really stopped its loop AFTER the rule was
  // corrected, not only the rule flipped back (page 6 likewise needs the
  // door to play again).
  const plant = usePlantedFault(orphanCount, s.faults.orphanLoop);
  const { unnamed } = plant;
  // a removal that stopped its loop AFTER THE NEWEST orphan (checker C-1)
  const repaired = useFreshProof(orphanCount, gaFact(s, 'cleanRemove'), orphanSeen && !s.faults.orphanLoop);
  const where = gaPlantedWhere(unnamed, orphanSeen);
  const fixed = orphanSeen && !s.faults.orphanLoop && orphans === 0 && repaired;
  // the card is active while the rule is wrong, and afterward until a removal proves the repair
  const faultArmed = s.faults.orphanLoop || (orphanSeen && !fixed);

  const goals = [
    { label: 'Run two generators from one event', hit: copies >= 2 && since('inst:generator') > 0 },
    { label: 'Run the two generators at different speeds', hit: movedOne && copies >= 2 && !!m1 && !!m2 && m1.speed !== m2.speed },
    { label: 'Stop one: the other keeps running', hit: stoppedOne },
    { label: 'Remove generator 2 while it runs', hit: since('cleanRemove') > 0 },
    { label: 'Pass the check', hit: check },
  ];
  const latched = useVisitGoals(ctx, goals);

  const generatorsKey: DockParam = {
    kind: 'group',
    id: 'machines',
    label: 'GENERATORS',
    valueLabel: `${running} ON`,
    valueA11y: `${genA11y(1, m1)}; ${genA11y(2, m2)}`,
    render: () => <GeneratorsTray leave={plant.shown} pick={(on) => plant.pick(on, setOrphanRule)} where={where} />,
  };

  return (
    <GaRack
      spec={{
        keys: [speedKey(s, G1, 'SPEED 1'), speedKey(s, G2, 'SPEED 2'), generatorsKey],
        initialParam: `speed-${G1}`,
        readouts: [
          { k: 'GEN 1', v: genWord(m1), vA11y: genA11y(1, m1) },
          { k: 'GEN 2', v: genWord(m2), vA11y: genA11y(2, m2) },
        ],
        showNames: true,
        show: { ids: true },
        assets: ASSETS,
      }}
    >
      <Step n={1}>
        <Look>The workshop has one generator. You will add a second one below it. Each is an emitter: a place a sound comes from.</Look>
        <P>An event is a definition. Each time the game posts it for an object, the audio side makes one playing instance for that object. Two generators give two instances of one event.</P>
        <P>A one-shot, such as the door, ends by itself. A loop plays until something stops it.</P>
        <Terms items={TERMS} />
      </Step>
      <Step n={2}>
        <Do parts={['Open GENERATORS.', 'Choose ADD GENERATOR 2.', 'Switch GENERATOR 1 and GENERATOR 2 on.']} />
        <P>The log shows the event name twice, each with its START lines. PLAYING counts instances. VOICES counts the sound files playing now. Each generator plays a hum and a fan, so two instances use four voices.</P>
        <ActivityLog state={s} lines={6} />
      </Step>
      <Step n={3}>
        <Do parts={['Move SPEED 2 only.', 'In GENERATORS, switch GENERATOR 1 off.', 'Choose REMOVE GENERATOR 2 while it runs.', 'Start the fault on the TROUBLESHOOT card.']} />
        <P>The VALUE line names GENERATOR 2 and its instance. Generator 1 keeps its speed. Switching it off fades its instance, and generator 2 runs on. Removing generator 2 must also stop its instance, because a loop does not end by itself.</P>
        <Note tone="mistake">Using one speed for every copy, so all generators change together. Each generator’s speed is kept on that generator, not on the event.</Note>
        {/* a tool detail, closed at the end of the step (owner 2026-11-15: "build waves 1 thru 3", GA-07) */}
        <ProNote hint="Pro note: where real tools keep a value like this.">
          <P>Here the speed is kept on the generator, and its instance follows it. Some tools keep such a value on the object, others on the playing instance. Check which in the tool you use.</P>
        </ProNote>
      </Step>
      <Step n={4}>
        <P>Do each of these once. Each one is marked done when it really happens in the scene.</P>
        <GoalChips goals={goals} latched={latched} />
        <FaultCard
          title="THE LOOP WITH NO OWNER"
          symptom="Start the fault. Add generator 2, switch it on, then remove it. The generator leaves the picture, but its instance is still playing, and no control for it exists anymore."
          // still active after the rule is corrected, while the orphan loop plays on
          armed={faultArmed}
          fixed={fixed}
          seen={!unnamed && orphanSeen}
          firstHint="First make the problem happen: open GENERATORS, add generator 2, switch it on, then remove it, and watch PLAYING."
          onStart={() => {
            plant.start(gaGet().faults.orphanLoop);
            setOrphanRule(true);
          }}
          hints={[
            'Watch PLAYING in the readouts when you remove generator 2. It does not go down.',
            'The FAULT line in the log says ORPHAN and gives an instance number. No object owns that instance now.',
            '■ STOP silences it. Then open GENERATORS and read the rule under WHEN A GENERATOR IS REMOVED. Then add generator 2, switch it on and remove it again: PLAYING must go down.',
          ]}
          why="The loop was started for an object. When the object was removed, nothing told its instance to stop, so the sound played on with no owner. Stopping an object’s sounds is part of removing the object."
        />
        {faultArmed ? <ActivityLog state={s} lines={4} /> : null}
      </Step>
      <Step n={5}>
        <UnderstandingCheck
          eyebrow="QUESTION"
          question="Two generators run from the same event. The game raises the speed of generator 2. What changes?"
          options={[
            'Only the instance that follows generator 2',
            'Both instances, because they share one event',
            'Nothing, until generator 2 is started again',
            'A third instance starts at the new speed',
          ]}
          correct={0}
          explain="The event is shared, but the speed is kept for each generator. Generator 2’s instance follows the new value, so generator 1 does not change."
          wrong={[
            undefined,
            'The event is only the definition. Ask where a value is stored.',
            'A parameter changes an instance while it plays. Nothing has to start again.',
            'A value change starts nothing new, so PLAYING does not change.',
          ]}
          onCorrect={() => setCheck(true)}
        />
      </Step>
    </GaRack>
  );
}

export const P07: PageDef = { title: 'Events and instances', short: 'INSTANCES', Component: Page, manualDone: true, rack: true, guide: G07 };
