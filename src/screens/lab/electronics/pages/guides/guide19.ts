/**
 * Electronics Workbench Lab: Lesson 19's guide, beyond the words in data/lesson19.ts (`tour`, `walkthrough`): where
 * its named spots are on the bench page, the finish (kit/guideFinish.ts) and the page's "explain this screen" guide.
 * Builder BENCH-E1 (TAG BENCHE1), 2026-12-14. Pure data: no React, the node tests import it.
 *
 * THE PAGE (pages/BenchLessonPage.tsx, benches/lesson19.tsx): the dock is SELECT · LAYER · SHOW · BOARD · TOOL ·
 * POWER, all keys. It reports `{ select, layer, show, board, tool, power, state, refused, picks }`. BOARD changes the
 * circuit, so the page locks it while POWER is ON; LAYER is locked while SHOW is on SCHEMATIC (no copper layers).
 * The display is two panels, the board (or the schematic) over the instrument strip; the strip has no spot of its
 * own, so the guide's `drawing` spot covers both (bench/stageFit.ts wholeDrawing): step 1's NOTICE numbers (C2
 * 100 nF, "+9 V, U1 pin 7", "0 V, U1 pin 4") are the strip's parts-list lines.
 *
 * KEPT SETTINGS (the lesson header's KEEP lines; each hint names what unlocks the control first):
 *   select_c2     SHOW BOARD                         (NOTICE: C2 lit on the board, its two connections in the strip)
 *   return_path   SELECT C2                          (NOTICE: the C2 loop)
 *   layer_bottom  SHOW RETURN PATH, SELECT C2        (NOTICE: the lit return path through the plane)
 *   board_d       POWER OFF (BOARD needs it), SHOW RETURN PATH, LAYER BOTTOM (NOTICE: the crack shows on the bottom
 *                 layer of the board view; SHOW RETURN PATH is the value step 2 left, and a SCHEMATIC view would
 *                 hide the crack. The header's KEEP lists LAYER and POWER; SHOW is added for that reason)
 *   select_tp3    BOARD D, SHOW RETURN PATH, LAYER BOTTOM (NOTICE: the light stops at the crack, drawn on the bottom
 *                 layer)
 *   ohms_tp3      BOARD D, SELECT TP3, POWER OFF     (NOTICE: Ω reads OL; the bezel's BOARD C cell reads 0 Ω)
 * Walked from START (board C, TOP, BOARD view, R3, TOOL OFF, POWER OFF) every step's control is unlocked when its
 * step comes; the walk ends on board D, TP3, Ω, POWER OFF: reading OL, the state e19_d_found (rule 65).
 *
 * TRY THIS numbers are model19's (test/electronicsBenchE1Pass2_20261214 pins each one).
 */
import type { GuideFinish } from '../../../kit/guideFinish';
import type { EwGuide } from '../ewWalk';

/** pages/electronicsGuides.ts EW_END_NEXT and EW_FREE_PLAY, word for word (the test pins the match). Copied, not
 *  imported: electronicsGuides.ts imports this file once the lead registers GUIDE_19, and an import back would be a
 *  cycle that leaves both strings undefined while this module runs. */
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const FREE_PLAY = 'You’ve done every guided step. Now try anything you like on this page.';

const K = {
  off: { rule: { param: 'power', eq: 'off' }, hint: 'First, tap POWER and pick OFF.' },
  showBoard: { rule: { param: 'show', eq: 'board' }, hint: 'First, tap SHOW and pick BOARD.' },
  showReturn: { rule: { param: 'show', eq: 'return_path' }, hint: 'First, tap SHOW and pick RETURN PATH.' },
  c2: { rule: { param: 'select', eq: 'c2' }, hint: 'First, tap SELECT and pick C2.' },
  tp3: { rule: { param: 'select', eq: 'tp3' }, hint: 'First, tap SELECT and pick TP3.' },
  bottom: { rule: { param: 'layer', eq: 'bottom' }, hint: 'First, with SHOW on BOARD or RETURN PATH, tap LAYER and pick BOTTOM.' },
  boardD: { rule: { param: 'board', eq: 'd' }, hint: 'First, with POWER OFF, tap BOARD and pick D.' },
} as const;

const FINISH_19: GuideFinish = {
  walkIntro: {
    learn: 'How a schematic becomes a circuit board, and how a clue plus one reading finds a fault.',
    next: 'You’ll follow a part’s tracks and its return loop, then find a cracked track and prove it.',
  },
  abbreviations: {
    V: 'volt',
    Ω: 'ohm',
    DC: 'direct current',
    nF: 'nanofarad',
    OL: 'over limit',
  },
  endNext: END_NEXT,
  freePlay: FREE_PLAY,
  steps: {
    select_c2: { doneLine: 'You selected C2.', keep: [K.showBoard] },
    return_path: { doneLine: 'You set SHOW to RETURN PATH.', keep: [K.c2] },
    layer_bottom: { doneLine: 'You set LAYER to BOTTOM.', keep: [K.showReturn, K.c2] },
    board_d: { doneLine: 'You set BOARD to D.', keep: [K.off, K.showReturn, K.bottom] },
    select_tp3: { doneLine: 'You selected TP3.', keep: [K.boardD, K.showReturn, K.bottom] },
    ohms_tp3: { doneLine: 'You set TOOL to Ω.', keep: [K.off, K.boardD, K.tp3] },
  },
};

export const GUIDE_19: EwGuide = {
  num: 19,
  map: {
    dock: { select: 'keys', layer: 'keys', show: 'keys', board: 'keys', tool: 'keys', power: 'keys' },
    titles: {
      t_board: 'THE BOARD AND ITS KEY',
      t_views: 'SELECT, SHOW AND LAYER',
      t_boards: 'BOARD AND POWER',
      t_tool: 'TOOL AND THE READOUTS',
    },
    taps: {
      t_boards: ['ew.19.board'],
      t_tool: ['ew.19.tool'],
      select_c2: ['ew.19.select'],
      return_path: ['ew.19.show'],
      layer_bottom: ['ew.19.layer'],
      board_d: ['ew.19.board'],
      select_tp3: ['ew.19.select'],
      ohms_tp3: ['ew.19.tool'],
    },
  },
  finish: FINISH_19,
  screen: {
    intro: {
      learning: 'How the parts on a schematic become parts, tracks and test points on a two-layer board, and how a visible clue plus one reading finds a board fault.',
      start: 'Tap SELECT and pick C2: it lights up beside U1, and the strip under the board lists its two connections. Then tap SHOW and pick RETURN PATH to see its current loop.',
    },
    seeing: [
      'The board from above: every part with its name, the copper tracks, the vias and TP1 to TP4. The column on the right names the board and the layer shown.',
      'LAYER BOTTOM draws the bottom copper (the 0 V plane and one track) as seen through the board from above, so every part keeps its place.',
      'Under the board, the strip: the selected part’s name, value and connections on the left, the tool and its reading on the right.',
      'The readouts: BOARD, the tool’s reading, and BOARD C, what the good board reads at the same spot.',
    ],
    control: [
      'SELECT: R3, C2, C3, U1 or TP3. The part and every track joined to it light up.',
      'SHOW: BOARD, SCHEMATIC or RETURN PATH. LAYER: TOP or BOTTOM, locked while SHOW is on SCHEMATIC.',
      'BOARD: A to F, six boards from one schematic; locked while POWER is ON.',
      'TOOL: OFF, Ω, V DC or SCOPE. POWER: OFF or ON. Ω needs POWER OFF; with POWER ON it is refused.',
    ],
    changes: [
      'A part on a cracked track lights only up to the crack: the copper past it is not joined.',
      'RETURN PATH draws the loop the current takes back to its source, solid on the layer shown and dashed on the other.',
      'Ω reads across the spot SELECT picks; OL means no connection, and 0 Ω means a short.',
      'With POWER ON and C2 missing, the supply line on TP1 carries small fast spikes.',
    ],
    teaches: [
      'A part has the same reference name on the board, on the schematic and in the parts list.',
      'A bypass capacitor beside a chip keeps the chip’s quick bursts of current in a short loop.',
      'A visible clue on the board is confirmed by one reading before any part is changed.',
    ],
    tryThis: [
      'BOARD A with SELECT R3 and TOOL Ω: 100 kΩ, where BOARD C reads 10 kΩ. Its third band is yellow, not orange.',
      'BOARD B with SELECT U1 and TOOL Ω: 0 Ω from pin 3 to pin 4, where BOARD C reads 110 kΩ.',
      'BOARD E with SELECT C2, TOOL SCOPE and POWER ON: the 9 V line on TP1 shows spikes; BOARD C’s is clean.',
    ],
  },
};
