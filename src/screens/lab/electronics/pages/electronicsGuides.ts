/**
 * Electronics Workbench lab — THE GUIDES. The ONE place every page and every
 * test gets a lesson's finished guide from (the Grounding lab's
 * pages/groundingGuides.ts, for this lab).
 *
 * A lesson's guide WORDS (the Tour lines and each step's DO / NOTICE / WHY)
 * live in its data file (data/lessonNN.ts `tour` and `walkthrough`). Its
 * pages/guides/guideNN.ts holds the rest (ewWalk.ts `EwGuide`): where the
 * named spots are on the page, the finish (kit/guideFinish.ts: opening card,
 * abbreviations, done lines, kept settings, tap targets, ending), and the
 * page's "explain this screen" guide.
 *
 * ⏸ Shown only by the dev guide preview (`#labpreview/ElectronicsWorkbenchLabGuide`)
 * until the owner's go for Phase 6 [MD:D89].
 *
 * Pure data: no React, the node tests import it.
 */
import type { ScreenGuide } from '../../../../features/lab/screenGuide/types';
import type { Walk } from '../../../../features/lab/walkthrough/types';
import { finishGuide, type GuideFinish } from '../../kit/guideFinish';
import { ELECTRONICS_LESSONS } from '../data/index';
import { buildEwWalk, type EwGuide } from './ewWalk';
import { GUIDE_19 } from './guides/guide19';
import { GUIDE_07 } from './guides/guide07';
import { GUIDE_06 } from './guides/guide06';
import { GUIDE_05 } from './guides/guide05';
import { GUIDE_04 } from './guides/guide04';
import { GUIDE_03 } from './guides/guide03';
import { GUIDE_02 } from './guides/guide02';
import { GUIDE_15 } from './guides/guide15';
import { GUIDE_14 } from './guides/guide14';
import { GUIDE_13 } from './guides/guide13';
import { GUIDE_17 } from './guides/guide17';
import { GUIDE_16 } from './guides/guide16';
import { GUIDE_10 } from './guides/guide10';
import { GUIDE_09 } from './guides/guide09';
import { GUIDE_08 } from './guides/guide08';
import { GUIDE_12 } from './guides/guide12';
import { GUIDE_11 } from './guides/guide11';
import { GUIDE_01 } from './guides/guide01';
import { GUIDE_18 } from './guides/guide18';
import { GUIDE_20 } from './guides/guide20';

/** Every guide ends by sending the student to the page's three questions. */
export const EW_END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
/** True on every page (a page may have a key no step uses, so the end card never claims "every control"). */
export const EW_FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

/** One line per lesson with a finished guide (the lab's lead adds the line). */
const GUIDES: readonly EwGuide[] = [
  GUIDE_01,
  GUIDE_02,
  GUIDE_03,
  GUIDE_04,
  GUIDE_05,
  GUIDE_06,
  GUIDE_07,
  GUIDE_08,
  GUIDE_09,
  GUIDE_10,
  GUIDE_11,
  GUIDE_12,
  GUIDE_13,
  GUIDE_14,
  GUIDE_15,
  GUIDE_16,
  GUIDE_17,
  GUIDE_18,
  GUIDE_19,
  GUIDE_20,
];

const lessonOf = (num: number) => {
  const L = ELECTRONICS_LESSONS.find((l) => l.num === num);
  if (!L) throw new Error(`electronicsGuides: no lesson ${num}`);
  return L;
};

const byNum = <T,>(f: (g: EwGuide) => T): Readonly<Record<number, T>> => Object.fromEntries(GUIDES.map((g) => [g.num, f(g)]));

/** The walk as the lesson's data alone builds it (the tests compare a finish against it). */
export const ELECTRONICS_BARE_WALKS: Readonly<Record<number, Walk>> = byNum((g) => buildEwWalk(lessonOf(g.num), g.map));
/** The finished guides, by lesson number. */
export const ELECTRONICS_WALKS: Readonly<Record<number, Walk>> = byNum((g) => finishGuide(buildEwWalk(lessonOf(g.num), g.map), g.finish));
export const ELECTRONICS_GUIDE: Readonly<Record<number, GuideFinish>> = byNum((g) => g.finish);
export const ELECTRONICS_GUIDE_MAPS: Readonly<Record<number, EwGuide['map']>> = byNum((g) => g.map);
/** The "explain this screen" guides, by lesson number. */
export const ELECTRONICS_SCREEN_GUIDES: Readonly<Record<number, ScreenGuide>> = byNum((g) => g.screen);
