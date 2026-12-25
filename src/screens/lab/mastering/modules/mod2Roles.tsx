/**
 * Module 2 — Mixing engineer and mastering engineer. LEARN (read: the
 * comparison table) → EXPLORE (rack: who has control of that?) → PRACTICE
 * → REVIEW.
 */
import { useState } from 'react';
import { flipFader } from '../MasteringRack';
import { ModuleSteps } from '../steps';
import { Body, Card, CompareTable, KeyTerms, Point, ScenarioDeck, SectionTitle } from '../kit';
import { CONTROL_ITEMS, CONTROL_OWNER_LABEL, KEY_TERMS, ROLE_SCENARIOS } from '../masteringContent';
import { CONTROL_ASPECT, ControlMapStage, controlItemById } from '../stages';
import { MODEL_BADGE, type ModuleProps } from './shared';

const ROWS: readonly [string, string][] = [
  ['Works with individual tracks, buses and effects.', 'Usually works with the approved stereo or multichannel mix.'],
  ['Shapes relationships among instruments.', 'Evaluates and adjusts the mix as a complete program.'],
  ['Can change a vocal, a snare or a bass independently.', 'Usually cannot change those independently without stems or a new mix.'],
  ['Builds the final mix for review and approval.', 'Prepares the approved mix for release and distribution.'],
  ['Focuses on balance and intent.', 'Focuses on translation, consistency, technical quality and delivery.'],
];

export function Mod2Roles({ onAnswered }: ModuleProps) {
  const [itemId, setItemId] = useState(CONTROL_ITEMS[0].id);
  const item = controlItemById(itemId);
  return (
    <ModuleSteps
      steps={[
        {
          key: 'table', title: 'Two jobs, side by side', kind: 'LEARN', layout: 'read',
          body: (
            <>
              <CompareTable left="MIXING ENGINEER" right="MASTERING ENGINEER" rows={ROWS} />
              <Card>
                <Point title="The roles can overlap">In smaller projects one person may do both. Two things still change: you hear the finished program with fresh ears, and you control a stereo file, not a session.</Point>
                <Point title={'Mastering is not simply "making it louder"'}>Level is only one decision among many. Compare every change at matched loudness, so that a version does not win just because it is louder.</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'control', title: 'Who has control of that?', kind: 'EXPLORE', layout: 'rack',
          rack: {
            render: (w, h) => <ControlMapStage width={w} height={h} item={item} />,
            aspect: CONTROL_ASPECT,
            badge: MODEL_BADGE,
            bezel: [
              // The SHORT name (≤ 9 characters): the full label (up to 31,
              // "Track spacing and running order") ellipsized at 375 AND 390
              // wide — the cell holds ~23 characters. The well card and the
              // tray carry the full request.
              { k: 'REQUEST', v: item.short, flex: 2.2 },
              // One word: "MASTERING ENGINEER" (18 characters) would crop to
              // an ellipsis at 375 wide; the drawing's verdict strip says it
              // in full.
              { k: 'ADDRESSED BY', v: CONTROL_OWNER_LABEL[item.owner].toUpperCase().split(' ')[0], flex: 1.6 },
            ],
            params: [
              flipFader({ id: 'item', label: 'REQUEST', items: CONTROL_ITEMS, selectedId: itemId, onSelect: setItemId, name: (c) => c.label, short: (c) => c.short, blurb: (c) => c.why, title: 'A CLIENT REQUEST', sticky: true }),
            ],
            initialParam: 'item',
            hideDragTag: true,
          },
          well: (
            <>
              <Body>Ride REQUEST (or tap it for the list). The signal flow on the display runs from the individual tracks, through the mix bus, to the stereo master and the delivery. The lit stage is where the request can normally be addressed — and the color says whose job it is.</Body>
              <Card tone="accent">
                <Point title={item.label}>{item.why}</Point>
              </Card>
            </>
          ),
        },
        {
          key: 'practice', title: 'Which role?', kind: 'PRACTICE', layout: 'read',
          body: <ScenarioDeck scenarios={ROLE_SCENARIOS} onAnswered={onAnswered} />,
        },
        {
          key: 'review', title: 'Review', kind: 'REVIEW', layout: 'read',
          body: (
            <>
              <SectionTitle>KEY IDEAS</SectionTitle>
              <Card>
                <Body>• The mixing engineer works inside the session; the mastering engineer works on the finished program.</Body>
                <Body>• Changing one element on its own is a job for the mix, or for stems if everyone agrees to use them.</Body>
                <Body>• Translation, consistency, technical quality and delivery are the mastering focus.</Body>
              </Card>
              <KeyTerms terms={KEY_TERMS.roles} />
            </>
          ),
        },
      ]}
    />
  );
}
