/**
 * learningPath — the LEARNING PATH view of the two lab menus (owner
 * 2026-11-29: "yes start the build"; spec
 * Downloads/2026-11-29_LAB_LEARNING_PATH_PROPOSAL.md, sections 2–5, all
 * HOLDs accepted as written).
 *
 * Two ordered lists, one per menu: Audio Fundamentals (12; 14 while the
 * hidden Safety & Electrical subject is shown) and Advanced Training Labs
 * (53). Each entry names a menu TILE, never a copy of it: the
 * path is built from the very leaves the BY CATEGORY view draws
 * (sectionCategories + categoryEntries), so a tile can never read, lock or
 * open differently between the two views.
 *
 * A tile is identified by the name the menu shows, except the seven Miking
 * family tiles, which are identified by route + lab id (they all open
 * 'MikingHub' with `params.lab`; their family names come from the registry).
 *
 * Absent tiles are SKIPPED: Mixing Guides shows only when
 * mixingGuidesVisible(), the Miking tiles only when mikingVisible(), the two
 * Safety & Electrical labs only when safetyElectricalVisible(), the
 * Electronics Workbench only when electronicsBenchVisible(). A menu
 * tile the path does not name is never hidden: it is added at the end (and
 * test/labLearningPath_20261129 fails, so it gets a place in the order).
 *
 * Pure data, React-free: tests import it directly.
 */
import { categoryEntries, sectionCategories, type LabLeaf, type LabSection } from './labCatalog';

/** How a path entry names its tile: the menu name, or a Miking family by id. */
export type PathRef = { name: string } | { miking: string };

/** The route every Miking family tile opens (with `params.lab`). */
export const MIKING_FAMILY_ROUTE = 'MikingHub';

const lab = (name: string): PathRef => ({ name });
const miking = (id: string): PathRef => ({ miking: id });

/**
 * AUDIO FUNDAMENTALS, the suggested order (spec section 2). The same order as
 * the category view, as one numbered run; every end-screen UP NEXT already
 * follows it.
 */
export const FUNDAMENTALS_PATH: readonly PathRef[] = [
  // Stage A: what sound is
  lab('Understanding Level & Amplitude'),
  lab('Foundations of Sound'),
  lab('Sound Playground'),
  // Stage B: hearing it, capturing it, and sound in a room
  lab('Microphone Principles'),
  lab('Wave Physics Laboratory'),
  // Stage C: sound as a signal
  lab('Visual Audio Analysis'),
  lab('Signal Chain Builder'),
  lab('Cable & Connector Fundamentals'),
  lab('Audio Connectors & Cable Selection'),
  // GROUNDING & ELECTRICAL FUNDAMENTALS (HOLD 2, accepted 2026-11-29): its
  // slot is HERE, right after Audio Connectors & Cable Selection and before
  // Gain Staging (Phase 6, owner's go 2026-12-15). The Pro Audio Safety Lab
  // has no ruling of its own for the path: it sits directly before Grounding,
  // the order of their subject (Safety decision S2). Both tiles are on the
  // menu only while safetyElectricalVisible() (labCatalog.ts); until then the
  // two entries have no tile and are skipped, so a store user's path is the
  // twelve labs it was.
  lab('Pro Audio Safety Lab'), // only while safetyElectricalVisible()
  lab('Grounding & Electrical Fundamentals'), // only while safetyElectricalVisible()
  lab('Gain Staging'),
  lab('Digital Audio Systems'),
  lab('Signal Detective'),
];

/**
 * ADVANCED TRAINING LABS, the suggested order (spec section 3; HOLD 5 for the
 * Miking families, HOLD 9 for the judgment calls). It starts where Audio
 * Fundamentals ends and closes on the Sound Systems Lab capstone.
 */
export const ADVANCED_PATH: readonly PathRef[] = [
  // Stage 1: how a sound is built
  lab('Oscillators'),
  lab('Harmonics'),
  lab('Noise'),
  lab('Sound Envelope & Transients Lab'),
  // Stage 2: tone
  lab('Equalizer'),
  lab('EQ Lab'),
  // Stage 3: level over time
  lab('Compression'),
  lab('Gate / Expander'),
  lab('Limiter'),
  lab('Smart Processors Lab'),
  // Stage 4: time and movement
  lab('Delay'),
  lab('Reverb'),
  lab('Chorus'),
  lab('Flanger'),
  lab('Phaser'),
  // Stage 5: color and sound design
  lab('Distortion'),
  lab('FM Synthesis'),
  lab('Modular Synth'),
  // Stage 6: phase and space
  lab('Phase'),
  lab('Stereo Imaging'),
  lab('Binaural Panner'),
  // Stage 7: listening checkpoint
  lab('Ear Training Lab'),
  // Stage 8: voices and microphones (Miking order: HOLD 5)
  lab('Speech & Voice Lab'),
  lab('Microphone Selection Lab'),
  miking('ensembles'), // Voice & Ensemble
  miking('strings'), // Chordophones
  miking('drums'), // Membranophones
  miking('percussion'), // Idiophones
  miking('winds'), // Aerophones
  miking('broadcast'), // Sports & Broadcast
  miking('field'), // Foley, Field & Scientific
  // Stage 9: pitch, tuning and vibration
  lab('Bass Guitar Physics'),
  lab('Tuning & Temperament Lab'),
  lab('Autotune'),
  lab('Harmonograph'),
  lab('Cymatics Lab: Sound Made Visible'),
  lab('Drum Tuning Lab'),
  // Stage 10: the studio and the mix
  lab('Room Design & Monitoring'),
  lab('Patchbay Signal Flow & Normalling'),
  lab('Beginning Mixing'),
  lab('Advanced Mixing'),
  lab('Mastering Lab: From Final Mix to Release'),
  lab('Mixing Guides'), // only while mixingGuidesVisible()
  // Stage 11: whole productions
  lab('Audio Pre-Production'),
  lab('Audio Post-Production'),
  lab('Game Audio Lab'),
  // Stage 12: electronics and live systems
  // Electronics Workbench (Phase 6, owner's go 2026-12-20, must-do D89): first of the stage, as it is
  // first under Audio Electronics: its bench basics (Ohm's law, the meter, the scope) come before tubes
  // and amplifiers. On the menu only while electronicsBenchVisible(); until then it is skipped.
  lab('Electronics Workbench'), // only while electronicsBenchVisible()
  lab('Vacuum Tube Fundamentals'),
  lab('Amplifier Principles Lab'),
  lab('Speaker Placement & Coverage'),
  lab('Cable Dressing & Installation'),
  lab('Stage Plot and Channel Designer'),
  lab('DJ Systems Lab'),
  lab('Sound Systems Lab'),
];

/** The path order for one menu. */
export function pathOrder(section: LabSection): readonly PathRef[] {
  return section === 'fundamentals' ? FUNDAMENTALS_PATH : ADVANCED_PATH;
}

/** A stable id for a path entry: `miking:<lab id>` or `name:<menu name>`. */
export function pathRefId(ref: PathRef): string {
  return 'miking' in ref ? `miking:${ref.miking}` : `name:${ref.name}`;
}

/** The Miking family lab id a tile opens, or '' for any other tile. Pure. */
export function mikingFamilyOf(leaf: Pick<LabLeaf, 'route' | 'params'>): string {
  if (leaf.route !== MIKING_FAMILY_ROUTE) return '';
  const id = (leaf.params as { lab?: unknown } | undefined)?.lab;
  return typeof id === 'string' ? id : '';
}

/** The same stable id, read off a menu tile. Pure. */
export function leafPathId(leaf: Pick<LabLeaf, 'name' | 'route' | 'params'>): string {
  const fam = mikingFamilyOf(leaf);
  return fam ? `miking:${fam}` : `name:${leaf.name}`;
}

/**
 * Every tile the BY CATEGORY view draws for this menu, in category order:
 * the leaves of its 'list' categories. A 'hub' subject (one big lab with its
 * own drill-down) draws a hub card, not a lab tile; neither menu has one
 * since the Calculator Laboratory got its own Home card, and the path test
 * fails if one comes back, so it is placed on purpose.
 */
export function menuTiles(section: LabSection): LabLeaf[] {
  return sectionCategories(section).flatMap((cat) => (cat.kind === 'list' ? categoryEntries(cat) : []));
}

/**
 * The menu's tiles in LEARNING PATH order. Entries whose tile is not on the
 * menu (a gated lab) are skipped; a menu tile the path does not name goes at
 * the end, so no tile ever disappears from the path view.
 */
export function learningPathLeaves(section: LabSection): LabLeaf[] {
  const tiles = menuTiles(section);
  const byId = new Map<string, LabLeaf>();
  for (const t of tiles) {
    const id = leafPathId(t);
    if (!byId.has(id)) byId.set(id, t);
  }
  const used = new Set<string>();
  const out: LabLeaf[] = [];
  for (const ref of pathOrder(section)) {
    const id = pathRefId(ref);
    const leaf = byId.get(id);
    if (!leaf || used.has(id)) continue;
    used.add(id);
    out.push(leaf);
  }
  for (const t of tiles) {
    const id = leafPathId(t);
    if (used.has(id)) continue;
    used.add(id);
    out.push(t);
  }
  return out;
}

/** What the path test checks: path entries with no tile, tiles with no path
 *  entry, and entries named twice. Pure. */
export function learningPathGaps(section: LabSection): { unplaced: string[]; absent: string[]; repeated: string[] } {
  const tileIds = menuTiles(section).map(leafPathId);
  const pathIds = pathOrder(section).map(pathRefId);
  const tileSet = new Set(tileIds);
  const pathSet = new Set(pathIds);
  return {
    unplaced: tileIds.filter((id) => !pathSet.has(id)),
    absent: pathIds.filter((id) => !tileSet.has(id)),
    repeated: pathIds.filter((id, i) => pathIds.indexOf(id) !== i),
  };
}

/** One path tile, as the UP NEXT rule sees it. */
export type UpNextTile = {
  /** It has a credit key, so it can ever show ✓ DONE (tileDoneKey non-empty). */
  trackable: boolean;
  done: boolean;
  /** This user can open the real lab: the member gate answered 'open', or it
   *  is a free Fundamentals lab. Never decided from `resolved` alone. */
  open: boolean;
};

/**
 * Which path tile carries UP NEXT (HOLD 4): the first one that is trackable,
 * not done and open to this user; -1 for none. On Audio Fundamentals with
 * nothing done yet, START HERE on the first tile already does this job, so
 * no UP NEXT shows. A marker only: never a lock, never an order. Pure.
 */
export function upNextIndex(section: LabSection, tiles: readonly UpNextTile[]): number {
  if (section === 'fundamentals' && !tiles.some((t) => t.done)) return -1;
  return tiles.findIndex((t) => t.trackable && !t.done && t.open);
}

/** The one line under the intro in LEARNING PATH view (spec section 4). */
export const PATH_LINE: Readonly<Record<LabSection, string>> = {
  fundamentals: 'A suggested order for a new learner. Any lab can be opened at any time.',
  training: 'A suggested order that starts where Audio Fundamentals ends. Any lab can be opened at any time.',
};

/** What a screen reader hears when the view changes (spec section 4). */
export const VIEW_ANNOUNCEMENT = {
  path: 'Labs shown in suggested order',
  category: 'Labs shown by category',
} as const;
