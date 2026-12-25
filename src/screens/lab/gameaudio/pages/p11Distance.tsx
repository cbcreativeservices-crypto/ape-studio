/**
 * Page 11 — EMITTERS AND DISTANCE (Chapter 3, Space).
 *
 * A positioned sound has an emitter (where it comes from) and is measured
 * against the listener (where the ears are and which way they face). The
 * learner picks a source, turns with FACING, walks with WALK (the lab's one
 * walking control, pages/shared `walkKey`: GA-05, 2026-11-15), and reads
 * DISTANCE and PAN, worked out from model/gaWorld by pages/data/chcSpace.
 *
 * The distance rule is the model's own (gaWorld.attenuationGain): full level
 * inside the minimum; −6 dB per doubling beyond it; over the last fifth of
 * the range an extra fade, so it is silent at the maximum. In this scene a
 * loop that passes its maximum goes VIRTUAL (the model's log line, and its
 * `virtual` fact) and is played again when the listener comes back. The page
 * opens on a clean scene (YOU on the stone path, facing the closed door,
 * nothing running), so every step says what to switch on.
 *
 * THE WALK TO VIRTUAL CANNOT GO WRONG (walk audit W1 F01). The generator's
 * maximum is 12 m and the west end of the stone path is past it (chcSpace
 * `WALK_GEN_RANGE_X`). Step 3 tells the learner to turn until the card's
 * DIRECTION says "straight behind" (the same test as the goal: chcSpace
 * `isStraightBehind`) and then to drag WALK west: that walk ends past the
 * maximum. A walk the door or the wall stops logs a NOTE saying why, and this
 * page's log shows NOTE lines as well as STATE lines (chcSpace `P11_LOG`).
 *
 * Said plainly, because it is the lesson: what is heard here is LEFT / RIGHT
 * PAN AND LEVEL only. A source straight ahead and one straight behind pan the
 * same. The scene knows the difference; this output cannot show it.
 *
 * Common mistake taught against: calling ordinary left/right panning complete
 * 3D sound.
 */
import { useState } from 'react';
import { Text, View } from 'react-native';
import type { PageCtx, PageDef } from '../../kit/PagedLab';
import type { DockParam } from '../../rack/rackTypes';
import { UnderstandingCheck } from '../../tuning/components/check';
import { GaRack } from '../GaLab';
import { ActivityLog, Do, GoalChips, Look, Note, P, Step, Terms, marked, useVisitGoals } from '../bits';
import { gaTerms } from '../gaTerms';
import { gaPlaying } from '../model/gaModel';
import { gaDispatch, useGa } from '../model/gaStore';
import { GA_ASSETS } from '../sounds/gaSoundBank';
import { ReadCard, TrayChip, onOff, tray } from './chcBits';
import { CHC_SOURCES, P11_LOG, chcSpace, directionWord, isStraightBehind, levelWord, panShort, panWord, statusWord, type ChcSource } from './data/chcSpace';
import { G11 } from './guides/p11';
import { facingKey, useSince, walkKey } from './shared';

const ASSETS: readonly string[] = ['door', 'door_rattle', 'gen_hum', 'gen_air', 'fountain', 'amb_room', 'amb_yard', 'ir_room', ...GA_ASSETS.filter((a) => a.id.startsWith('fs_')).map((a) => a.id)];
// owner 2026-11-15: "build waves 1 thru 3" (GA-01): the row keeps the words this page uses; Positional audio
// moved to the listener page; Cone attenuation is kept unshown (this page's text does not use it; its guide does)
const TERMS = gaTerms('Audio Emitter', 'Attenuation curve', 'Minimum distance', 'Maximum distance');

/** The SOURCES key's value: what is SWITCHED ON, said with ON / OFF. It read
 *  "SOURCES ▸ NONE" while the tray showed "✓ GENERATOR 1" chosen to measure,
 *  and a beginner took NONE for "nothing chosen" (beginner audit 2026-11-14,
 *  G5 page 11). Never a bare NONE. The guide quotes these four. */
const p11OnWord = (genOn: boolean, sceneOn: boolean): string => (genOn && sceneOn ? 'BOTH ON' : genOn ? 'GEN 1 ON' : sceneOn ? 'SCENE ON' : 'ALL OFF');

/** The SOURCES tray: which source to measure, and what is switched on. */
function SourcesTray({ src, setSrc }: { src: ChcSource; setSrc: (s: ChcSource) => void }) {
  const s = useGa();
  const gen = !!s.machines[0]?.on;
  const scene = gaPlaying(s, 'fountain');
  return (
    <View style={tray.tray}>
      <Text style={tray.head}>SOURCE TO MEASURE</Text>
      <View style={tray.row}>
        <TrayChip label={marked(CHC_SOURCES['generator-1'].name, src === 'generator-1')} selected={src === 'generator-1'} onPress={() => setSrc('generator-1')} />
        <TrayChip label={marked(CHC_SOURCES.fountain.name, src === 'fountain')} selected={src === 'fountain'} onPress={() => setSrc('fountain')} />
      </View>
      <Text style={tray.head}>SWITCH ON</Text>
      <View style={tray.row}>
        <TrayChip label={onOff('GENERATOR 1', gen)} selected={gen} onPress={() => gaDispatch({ type: 'machine', id: 'generator-1', on: !gen })} />
        <TrayChip label={onOff('SCENE', scene)} selected={scene} onPress={() => gaDispatch({ type: 'scene', on: !scene })} />
        <TrayChip label={s.doorOpen ? 'CLOSE DOOR' : 'OPEN DOOR'} onPress={() => gaDispatch({ type: 'door' })} />
      </View>
      <Text style={tray.note}>SCENE is the fountain and the background sound of each place.</Text>
    </View>
  );
}

function Page({ ctx }: { ctx: PageCtx }) {
  const s = useGa();
  const { since } = useSince(s);
  const [src, setSrc] = useState<ChcSource>('generator-1');
  const [check, setCheck] = useState(false);
  const r = chcSpace(s, src);
  const name = CHC_SOURCES[src].name;
  const genOn = gaPlaying(s, 'generator');
  const sceneOn = gaPlaying(s, 'fountain');
  const goals = [
    { label: 'Run the generator and the scene', hit: since('inst:generator') > 0 && genOn && sceneOn },
    { label: 'Turn until the source is straight behind you, or almost', hit: since('turned') > 0 && isStraightBehind(r.bearingDeg) },
    { label: 'Walk until a playing sound goes VIRTUAL', hit: since('virtual') > 0 },
    { label: 'Pass the check', hit: check },
  ];
  const latched = useVisitGoals(ctx, goals);

  // what is SWITCHED ON, said with ON / OFF: the key read "SOURCES ▸ NONE"
  // while the tray showed "✓ GENERATOR 1" chosen to measure, and a beginner
  // took NONE for "nothing chosen" (beginner audit 2026-11-14, G5 page 11)
  const onWord = p11OnWord(genOn, sceneOn);
  const sourcesKey: DockParam = {
    kind: 'group',
    id: 'sources',
    label: 'SOURCES',
    valueLabel: onWord,
    valueA11y: `switched on: ${genOn && sceneOn ? 'generator 1 and the scene' : genOn ? 'generator 1' : sceneOn ? 'the scene' : 'nothing'}; measuring ${name.toLowerCase()}`,
    render: () => <SourcesTray src={src} setSrc={setSrc} />,
  };

  return (
    <GaRack
      spec={{
        keys: [walkKey(s), facingKey(s), sourcesKey],
        initialParam: 'facing',
        readouts: [
          { k: 'DISTANCE', kNarrow: 'DIST.', v: `${r.distanceM.toFixed(1)} m`, vA11y: `${name.toLowerCase()} is ${r.distanceM.toFixed(1)} meters away` },
          { k: 'PAN', v: r.virtual ? '—' : panShort(r.pan), vA11y: r.virtual ? 'no pan: the source is virtual, not played' : `pan ${panWord(r.pan).toLowerCase()}` },
        ],
        select: src,
        assets: ASSETS,
      }}
    >
      <Step n={1}>
        <Look>Two dashed rings surround the source you chose: MIN, its minimum distance, and MAX, its maximum. A dotted line joins it to you.</Look>
        <P>Every positioned sound has an emitter, the spot it comes from. The game compares it with the listener: where you stand and the way you face.</P>
        <P>Inside the minimum the sound is at full level. Beyond it the level drops 6 dB each time the distance doubles. Over the last fifth of the way to the maximum it also fades to silence. A real game draws its own curve for each sound.</P>
        <Terms items={TERMS} />
      </Step>
      <Step n={2}>
        <Do parts={['Open SOURCES. Switch GENERATOR 1 and SCENE on, press OPEN DOOR, and choose a source.', 'Move FACING, then drag WALK.']} />
        <P>DISTANCE follows where you stand. PAN follows the angle between the way you face and the source.</P>
        <ReadCard
          title={`${name} · FROM WHERE YOU ARE`}
          rows={[
            { k: 'STATUS', v: statusWord(r) },
            { k: 'DISTANCE', v: `${r.distanceM.toFixed(1)} m (minimum ${r.atten.min} m, maximum ${r.atten.max} m)` },
            { k: 'LEVEL FROM DISTANCE', v: levelWord(r) },
            { k: 'DIRECTION', v: directionWord(r.bearingDeg, r.pan) },
            // a VIRTUAL source is not played, so nothing is panned (bug test B-S3-09)
            { k: 'PAN', v: r.virtual ? 'none: not played (VIRTUAL)' : panWord(r.pan) },
          ]}
          note={r.obstructed ? 'The closed door is in the way, so this source is also turned down and filtered. The next page is about that.' : undefined}
        />
      </Step>
      <Step n={3}>
        <Do parts={['Stand in the courtyard with GENERATOR 1 on and chosen.', 'Turn with FACING until DIRECTION on the card says “straight behind” (“almost” counts). The picture shows BEHIND YOU from a quarter turn onward, so keep turning.', 'Drag WALK west until STATUS reads VIRTUAL.']} />
        <P>Straight ahead and straight behind both pan to the center, so they sound the same here.</P>
        <P>A loop past its maximum distance becomes virtual in this scene: tracked, not played, and played again when you return. If the door or the wall stops you, a NOTE in the log says why.</P>
        <ActivityLog state={s} lines={4} only={P11_LOG} />
        <Note tone="mistake">Calling ordinary left and right panning complete 3D sound. Pan and level cannot tell front from back, or above from below.</Note>
      </Step>
      <Step n={4}>
        <P>Do each of these once. Each one is marked done when it really happens in the scene.</P>
        <GoalChips goals={goals} latched={latched} />
      </Step>
      <Step n={5}>
        <UnderstandingCheck
          // the step is already headed CHECK YOURSELF (bug test B-S3-07): one word, as on pages 6–10
          eyebrow="QUESTION"
          question="The generator is straight behind you, inside its maximum distance. What does the scene on this page do with it?"
          options={[
            'Plays it at the center, as if it were straight ahead',
            'Plays it in the left ear only, because it is behind you',
            'Makes it silent, because you are not facing it',
            'Makes it sound as if it comes from behind you',
          ]}
          correct={0}
          explain="A left and right pan has no front or back. Straight ahead and straight behind are both the center, so they sound the same. The only other clue is the level, and it tells you only how far away the sound is."
          wrong={[
            undefined,
            'A sound goes to one side only when it is on that side of where you face. Straight behind is neither left nor right.',
            'Level follows distance here, not where you look. Inside its maximum distance the generator plays.',
            'The scene knows it is behind you, but a left and right pan cannot show that. Front and back need a different output, such as the headphone 3D on the Output formats page.',
          ]}
          onCorrect={() => setCheck(true)}
        />
      </Step>
    </GaRack>
  );
}

export const P11: PageDef = { title: 'Emitters and distance', short: 'DISTANCE', Component: Page, manualDone: true, rack: true, guide: G11 };
