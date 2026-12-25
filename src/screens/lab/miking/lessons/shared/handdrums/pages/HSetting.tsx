/**
 * HAND DRUMS · Page 3 — THE SETTING: WHERE IT SITS (LESSON_JOURNEY §6 stage
 * 3, §8), the family's version of pages/PSetting.tsx.
 *
 *   IN THE BAND (rack)       the band from above — the lesson's drums (its
 *                            art), the player at them, the neighbours as
 *                            illustrated objects. Tap an item (or step through
 *                            ITEM) to read what it means for a mic here.
 *   STAGE AND STUDIO (rack)  the same plan on a STAGE (the lesson's monitor —
 *                            the one Studio-or-live uses later — and the
 *                            audience side) or in a STUDIO room.
 *   BEFORE ANY MIC (read)    ask the player first; hear the drums unamplified;
 *                            hearing safety; the three checks.
 * Credit: the three checks.
 */
import { useMemo, useState } from 'react';
import type { BezelItem, DockParam } from '../../../../../rack/rackTypes';
import { tapsWhenFew } from '../../../../engine/rack/fewStops.ts';
import type { SettingItem } from '../../../../engine/model/types.ts';
import { PageSteps, type MikingStep } from '../../../../engine/steps';
import { Body, Card, Landing, Note, Point, ScenarioList } from '../../../../engine/kit';
import type { PageProps } from '../../../../pages/pageTypes';
import { handOf } from '../family.ts';
import { HandPlan } from '../HandPlan';
import { modelArtPlan, turnArtPlan } from '../handPlanModel.ts';

/** (figure V2, wave 6 of D78) the hand-drum lessons whose only drawn person is this plan's player (their hands
 *  are the approved hand pages): switched on whole. The cajón (I02) is another builder's lesson: off until it switches. */
const HAND_PLAN_V2: ReadonlySet<string> = new Set(['M04a', 'M04b', 'M04c', 'M05']);

export function HSetting({ lesson, art, answers, onAnswered, variant }: PageProps) {
  const H = handOf(lesson);
  const items = lesson.setting.items;
  const bandItems = items.filter((i) => i.scene === 'all' || i.scene === 'kit');
  const [bandSel, setBandSel] = useState<string | null>(null);
  const [where, setWhere] = useState<'stage' | 'studio'>('stage');
  const [wideSel, setWideSel] = useState<string | null>(null);
  const wideItems = items.filter((i) => i.scene === where || i.scene === 'all');
  const byId = (id: string | null): SettingItem | undefined => items.find((i) => i.id === id);
  const shortOf = (id: string) => byId(id)?.short ?? id.toUpperCase();
  const things = H.plan.things;
  // The drums' own footprint on the plan (the player is the plan's own figure).
  const artPlan = useMemo(() => turnArtPlan(modelArtPlan(lesson.model, variant, false), H.plan.turn), [lesson, variant, H.plan.turn]);

  const pickBand = (id: string) => {
    if (!bandItems.some((i) => i.id === id)) return;
    setBandSel(id);
  };
  const pickWide = (id: string) => {
    if (wideItems.some((i) => i.id === id)) setWideSel(id);
  };
  const render = (scene: 'kit' | 'stage' | 'studio', sel: string | null, onTap: (id: string) => void, label: string) => (w: number, h: number) => (
    <HandPlan w={w} h={h} scene={scene} variant={variant} Drums={art.Instrument as never} turnDrums={H.plan.turn != null} things={things} box={H.plan.box} art={artPlan} cue={H.plan.cue} shortOf={shortOf} highlight={sel} onTap={onTap} accessibilityLabel={label} v2={HAND_PLAN_V2.has(lesson.id)} />
  );
  const itemFader = (list: readonly SettingItem[], sel: string | null, pick: (id: string) => void): DockParam => {
    const idx = Math.max(0, list.findIndex((i) => i.id === sel));
    return tapsWhenFew(
      {
        kind: 'fader',
        id: 'item',
        label: 'ITEM',
        value: list.length > 1 ? idx / (list.length - 1) : 0,
        onChange: (v) => {
          const it = list[Math.round(v * (list.length - 1))];
          if (it) pick(it.id);
        },
        format: () => (sel ? `${shortOf(sel)} · ${byId(sel)?.tag ?? ''}` : `step through the ${list.length} items`),
        formatShort: () => (sel ? shortOf(sel).slice(0, 9) : 'PICK'),
      },
      list.length,
      list.findIndex((q) => q.id === sel),
      (i) => shortOf(list[i].id),
      (i) => pick(list[i].id),
    );
  };
  const bandParams: DockParam[] = useMemo(() => [itemFader(bandItems, bandSel, pickBand)], [bandItems, bandSel]); // eslint-disable-line react-hooks/exhaustive-deps
  const wideParams: DockParam[] = [
    itemFader(wideItems, wideSel, pickWide),
    {
      kind: 'options',
      id: 'where',
      label: where === 'stage' ? 'STAGE' : 'STUDIO',
      valueLabel: where === 'stage' ? 'LIVE' : 'STUDIO',
      selectedId: where,
      onSelect: (id) => {
        setWhere(id as 'stage' | 'studio');
        setWideSel(null);
      },
      sticky: true,
      options: [
        { id: 'stage', label: 'ON A STAGE (LIVE)', blurb: lesson.setting.stage },
        { id: 'studio', label: 'IN A STUDIO', blurb: lesson.setting.studio },
      ],
    },
  ];
  const bezel = (sel: SettingItem | undefined, extra?: BezelItem): BezelItem[] => [
    { k: 'ITEM', v: sel ? sel.short : 'TAP ONE', flex: 1.4 },
    { k: 'FOR A MIC HERE', v: sel ? sel.tag : '—', flex: 1.4 },
    ...(extra ? [extra] : []),
  ];
  const card = (it: SettingItem | undefined, prompt: string) =>
    it ? (
      <Card>
        <Point title={it.label.toUpperCase()}>{it.note}</Point>
      </Card>
    ) : (
      <Note>{prompt}</Note>
    );
  const bandSelItem = byId(bandSel);
  const wideSelItem = byId(wideSel);

  const steps: MikingStep[] = [
    {
      key: 'band',
      title: 'In the band',
      kind: 'LEARN',
      layout: 'rack',
      rack: {
        render: render('kit', bandSel, pickBand, `${H.plan.label} ${bandSelItem ? `Highlighted: ${bandSelItem.label}.` : ''} A typical layout.`),
        badge: H.plan.badge,
        bezel: bezel(bandSelItem),
        params: bandParams,
        initialParam: 'item',
      },
      well: (
        <>
          <Landing looking={H.plan.looking} prompt={H.plan.prompt} />
          {card(bandSelItem, H.plan.intro)}
        </>
      ),
    },
    {
      key: 'stage',
      title: 'Stage and studio',
      kind: 'LEARN',
      layout: 'rack',
      rack: {
        render: render(where, wideSel, pickWide, where === 'stage' ? `The band on a stage, from above, with the monitors and the audience side. ${wideSelItem ? `Highlighted: ${wideSelItem.label}.` : ''}` : `The same drums in a studio room, from above: no monitors on the floor — each player has a headphone mixer beside them. ${wideSelItem ? `Highlighted: ${wideSelItem.label}.` : ''}`),
        badge: where === 'stage' ? 'From above · monitors where a stage often puts them · audience below' : 'From above · a typical studio room',
        bezel: bezel(wideSelItem, { k: 'WHERE', v: where === 'stage' ? 'LIVE' : 'STUDIO', flex: 1 }),
        params: wideParams,
        initialParam: 'item',
      },
      well: (
        <>
          <Landing looking={where === 'stage' ? 'Plan · on a stage' : 'Plan · in a studio'} prompt="Switch between STAGE and STUDIO, and tap what is new around the drums." />
          <Body>{where === 'stage' ? lesson.setting.stage : lesson.setting.studio}</Body>
          {card(wideSelItem, where === 'stage' ? 'A floor monitor sits in front of the player and faces them, with the audience and the PA beyond it. Tap each one.' : 'There are no monitors on the floor. Each player listens on headphones, through a personal headphone mixer beside them. That mixer is fed from the control room. The room itself is part of the picture now.')}
        </>
      ),
    },
    {
      key: 'before',
      title: 'Before any mic',
      kind: 'CHECK',
      layout: 'read',
      body: (
        <>
          <Card>
            <Point title="ASK THE PLAYER FIRST">{H.before.ask}</Point>
            <Point title="WORK WITH THE DRUMS AS THEY ARE">{H.before.asIs}</Point>
          </Card>
          <Note tone="warn">Protect your hearing during loud strokes and soundcheck. NIOSH advises no more than 85 dBA averaged over an 8-hour day, halving the time for every 3 dB above that; the US legal limit (OSHA) is 90 dBA for 8 hours, halving the time for every 5 dB above that. These are limits for PEOPLE, measured where a person listens. They have nothing to do with a microphone’s maximum SPL rating. Keep levels and repetitions down, and use hearing protection.</Note>
          <ScenarioList items={lesson.scenarios.filter((s) => s.page === 'setting')} answers={answers} onAnswered={onAnswered} />
        </>
      ),
    },
  ];
  return <PageSteps steps={steps} />;
}
