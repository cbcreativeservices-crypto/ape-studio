/**
 * labMenuView — which view the two lab menus show: BY CATEGORY or LEARNING
 * PATH (owner 2026-11-29: "yes start the build"; spec
 * Downloads/2026-11-29_LAB_LEARNING_PATH_PROPOSAL.md section 4, HOLDs 1 and 3).
 *
 *   • The saved choice belongs to Audio Fundamentals only; BY CATEGORY until
 *     the learner picks otherwise (HOLD 1). Advanced Training Labs ALWAYS
 *     opens on BY CATEGORY and never saves a tap (owner 2026-12-01: "advanced
 *     labs should default to open on categories, not learning path"; this
 *     replaced HOLD 3's one choice shared by both menus — EarLabScreen
 *     `remembersView`).
 *   • createLocalStore (house helper, D47): a FAILED READ is unreadable, shows
 *     BY CATEGORY, and is never written over. The menu keeps a tap in its
 *     own state for that visit (EarLabScreen), so the switch still works.
 *   • A display preference: NOT on KEEP or GUEST_KEEP in
 *     clearLocalAccountData.ts. The ape:* sweep takes it on an account switch
 *     and on the guest wipe (owner ruling 2026-10-04: display prefs are swept),
 *     and createLocalStore registers its in-memory reset at creation.
 */
import { createLocalStore } from '../storage/localStore';

export type LabMenuView = 'category' | 'path';

export const LAB_MENU_VIEW_KEY = 'ape:labMenuView';
export const DEFAULT_LAB_MENU_VIEW: LabMenuView = 'category';

/** The stored JSON → a view. Anything else is not trusted (set aside as
 *  damaged by the store, which then starts at BY CATEGORY). Pure. */
export function parseLabMenuView(parsed: unknown): LabMenuView {
  if (parsed === 'category' || parsed === 'path') return parsed;
  throw new Error('labMenuView: not a view');
}

const store = createLocalStore<LabMenuView>({
  key: LAB_MENU_VIEW_KEY,
  empty: () => DEFAULT_LAB_MENU_VIEW,
  parse: parseLabMenuView,
});

/** The saved view (BY CATEGORY while unread, unreadable or never set). */
export function useLabMenuView(): LabMenuView {
  return store.use();
}

/** The last read failed: the saved value must not be written over. */
export function labMenuViewUnreadable(): boolean {
  return store.isUnreadable();
}

/** Save the learner's pick. True only when the device accepted the write. */
export function setLabMenuView(view: LabMenuView): Promise<boolean> {
  return store.set(view);
}

