/**
 * A SCROLLING page brings the guide's card into view (audit 2026-12-14, seen
 * at 375 x 812 on the Safety and Grounding card lessons).
 *
 * The guide host was built for a rack page, which never scrolls: the card is
 * placed beside the part it explains and both are on screen. On a page that
 * scrolls (kit/PagedLab's reading pages) the host fills the page's CONTENT, so
 * the card for a part further down was placed 1,300 pt below the fold and
 * nothing moved the page: the student pressed START and the guide vanished.
 *
 * The page that owns the scroller provides `WalkRevealProvider`; the host
 * reports where each new card sits (and the part it lights) in WINDOW
 * coordinates, and the page scrolls by the least that shows them. With no
 * provider (every rack page, LabShell) nothing here runs.
 *
 * The GUIDE ME menu had the same fault: it centers itself in the host, which
 * on a scrolling page is the middle of the whole page (3,200 pt down on Safety
 * Lesson 1), so the header's ⓘ appeared to do nothing. `ScreenFrame` gives it
 * the part of the page that is on screen, and holds the scroll while it is up.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GuideRegionScope, measureView } from '../screenGuide/guideRegions';
import { REVEAL_MARGIN, REVEAL_RETRIES, REVEAL_RETRY_MS, revealDelta, revealLook, revealStep, type Span } from './revealDelta';
import { revealChased } from './revealDelta';
import { tallerThanScreen } from './revealDelta';

export { REVEAL_MARGIN, REVEAL_RETRIES, REVEAL_RETRY_MS, revealChased, revealDelta, revealLook, revealStep, type Span };
export { tallerThanScreen };


export type WalkRevealApi = {
  /** The guide is on this page: the page starts following its own scroll
   *  position. Returns the detach. */
  attach: () => () => void;
  /** Bring the card into view, with what it says to tap (`must`) and, where
   *  there is room, the part it lights (`focus`). `from` is the page's position
   *  when the card's measure began: 'moved' means the page has moved since, so
   *  nothing was asked. A `later` look (the same card, looked at again) never
   *  undoes a scroll the student has made `since` the card was shown. */
  reveal: (card: Span, focus: Span | null, must: Span | null, look: { from: number; later: boolean; since: number }) => Promise<'done' | 'moved'>;
  /** The page's scroll position now. */
  position: () => number;
  /** End any glide: the page stays where it is. */
  stop: () => void;
  /** The part of the page that is on screen now (the scroller's own frame). */
  viewport: () => Promise<Span | null>;
  /** A full-screen guide surface is up: the page does not scroll under it. */
  hold: (on: boolean) => void;
};

const Ctx = createContext<WalkRevealApi | null>(null);
/**
 * The page that owns the scroller wraps its content in this. It also marks the
 * content as ONE page for the guide's regions (guideRegions.ts GuideRegionScope):
 * the guide on this page is answered only by views inside it, never by the
 * rack of a screen left mounted underneath.
 */
export function WalkRevealProvider({ value, children }: { value: WalkRevealApi; children: ReactNode }) {
  return (
    <Ctx.Provider value={value}>
      <GuideRegionScope.Provider value={value}>{children}</GuideRegionScope.Provider>
    </Ctx.Provider>
  );
}

/**
 * The parts of the screen that are NOT in a scrolling page's content: the
 * header's ⓘ. The host never measures them there (their place, seen from a
 * frame that scrolls, changes with every scroll).
 */
export const offPage = (region: string): boolean => region === 'info';

/** The card takes a frame or two to reach its new place. */
export const REVEAL_SETTLE_MS = 90;
/**
 * The same card is looked at again after it has settled (it can grow, and the page under it can change height).
 * A look that finds the card in view asks nothing.
 */
export const REVEAL_AGAIN_MS = [700, 1700] as const;

/**
 * The host, while mounted on a scrolling page, has the page follow its scroll.
 * Returns whether the page scrolls: there the host's frame is the page's
 * CONTENT, so the screen's header is no part of it. (Seen 2026-12-14, Safety
 * Lesson 3's end card: the header's foot, measured from a frame that scrolls,
 * is the scroll position itself; used as the card's top limit it moved the
 * card every time the page was scrolled to it, and the two chased each other.)
 */
export function useWalkRevealAttach(): boolean {
  const api = useContext(Ctx);
  useEffect(() => api?.attach(), [api]);
  return api != null;
}

/**
 * How tall the part of the page that is ON SCREEN is (the scroller's own frame, `viewport`), or null: with no
 * provider (every rack page, LabShell) and until it is measured. Read when the host mounts and when the window
 * changes size, never while the page scrolls.
 *
 * The host uses it for one thing (owner 2026-12-15, E6): to know that the part a card is about is TALLER THAN
 * THE SCREEN (revealDelta.ts tallerThanScreen), so that card is placed above the part and the page shows the
 * part's top. A re-reading within 1 pt keeps the value held (a phone's pixel grid can return 705 and 706 for
 * the same frame).
 */
export function useWalkPageHeight(): number | null {
  const api = useContext(Ctx);
  const win = useWindowDimensions();
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    if (!api) return undefined;
    let live = true;
    void api.viewport().then((v) => {
      if (!live || !v) return;
      const now = v.bottom - v.top;
      setH((was) => (was != null && Math.abs(was - now) <= 1 ? was : now));
    });
    return () => {
      live = false;
    };
  }, [api, win.width, win.height]);
  return api ? h : null;
}

/**
 * Renders nothing. Each time the card is placed somewhere new (`at` changes),
 * tells the page where the card and the part it lights are.
 * `focus` is in the host's own frame (the frame `rootRef` measures).
 */
export function RevealCard({
  cardRef,
  rootRef,
  focus,
  must = null,
  card,
  at,
  ready,
}: {
  cardRef: RefObject<View | null>;
  rootRef: RefObject<View | null>;
  focus: { y: number; h: number } | null;
  /** What the card says to tap now, in the host's own frame (a DO step's tap targets). */
  must?: { y: number; h: number } | null;
  /** Which card this is. The same card in a new place or at a new size (`at` changes, `card` does not) is
   *  looked at as a `later` look: it never undoes a scroll the student made since the card first appeared. */
  card?: string;
  at: string;
  ready: boolean;
}) {
  const api = useContext(Ctx);
  const fy = focus?.y ?? null;
  const fh = focus?.h ?? null;
  const my = must?.y ?? null;
  const mh = must?.h ?? null;
  const seen = useRef<{ key: string; since: number } | null>(null);
  // Where this card was at the last look, and whether it was found FOLLOWING THE SCREEN (revealDelta.ts
  // revealChased): such a card asks for no more scrolls. Both are forgotten when the card changes.
  const lastLook = useRef<{ key: string | undefined; at: number; top: number } | null>(null);
  const chased = useRef<{ key: string | undefined } | null>(null);
  useEffect(() => {
    if (!api || !ready) return undefined;
    let live = true;
    const first = revealLook(seen.current, card, Date.now());
    const since = first.since;
    seen.current = card != null ? { key: card, since } : null;
    const key = card;
    if (lastLook.current && lastLook.current.key !== key) lastLook.current = null;
    if (chased.current && chased.current.key !== key) chased.current = null;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const look = (later: boolean, tries: number) => {
      const from = api.position();
      void Promise.all([measureView(cardRef), measureView(rootRef)])
        .then(([card, root]) => {
          if (!live || !card) return 'done' as const;
          if (chased.current) return 'done' as const;
          const now = { at: from, top: card.y };
          if (revealChased(lastLook.current, now)) {
            chased.current = { key };
            return 'done' as const;
          }
          lastLook.current = { key, ...now };
          return api.reveal(
            { top: card.y, bottom: card.y + card.h },
            root && fy != null && fh != null ? { top: root.y + fy, bottom: root.y + fy + fh } : null,
            root && my != null && mh != null ? { top: root.y + my, bottom: root.y + my + mh } : null,
            { from, later, since },
          );
        })
        .then((r) => {
          if (!live || r !== 'moved' || tries <= 0) return;
          // The page was moving under the measure. A NEW card ends the glide an older card asked for;
          // a later look at the same card lets its own glide finish. Either way, look again at rest.
          if (!later) api.stop();
          timers.push(setTimeout(() => look(later, tries - 1), REVEAL_RETRY_MS));
        });
    };
    timers.push(setTimeout(() => look(first.later, REVEAL_RETRIES), REVEAL_SETTLE_MS));
    for (const ms of REVEAL_AGAIN_MS) timers.push(setTimeout(() => look(true, REVEAL_RETRIES), REVEAL_SETTLE_MS + ms));
    return () => {
      live = false;
      timers.forEach(clearTimeout);
    };
  }, [api, ready, card, at, fy, fh, my, mh, cardRef, rootRef]);
  return null;
}

/**
 * A surface that fills the SCREEN (the GUIDE ME menu). On a scrolling page it
 * is laid over the part of the page that is on screen, and the page is held
 * still while it is up. With no provider the children render as they always
 * did (the host fills the screen there already).
 */
export function ScreenFrame({ children }: { children: ReactNode }) {
  const api = useContext(Ctx);
  const probe = useRef<View>(null);
  const [frame, setFrame] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    if (!api) return undefined;
    api.hold(true);
    return () => api.hold(false);
  }, [api]);
  const place = useCallback(() => {
    if (!api) return;
    void Promise.all([measureView(probe), api.viewport()]).then(([host, view]) => {
      if (!host || !view) return;
      const top = view.top - host.y;
      const height = view.bottom - view.top;
      setFrame((f) => (f && Math.abs(f.top - top) < 1 && Math.abs(f.height - height) < 1 ? f : { top, height }));
    });
  }, [api]);
  if (!api) return <>{children}</>;
  return (
    <>
      {/* The host's own frame on the page (it scrolls with the page): where the screen is, seen from it. */}
      <View ref={probe} collapsable={false} pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={place} />
      {frame ? (
        <View pointerEvents="box-none" style={[styles.frame, { top: frame.top, height: frame.height }]}>
          {children}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  frame: { position: 'absolute', left: 0, right: 0 },
});
