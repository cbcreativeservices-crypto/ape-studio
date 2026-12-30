/**
 * StepSlide — the page slide of our swipe pagers (components/detailSwipe.tsx, the topic popup) for a popup whose
 * page must NOT move with a drifting finger (owner 2026-09-30: "unwanted movement of the image"; owner 2026-12-30:
 * "it should have our swipe animation rather than a quick switch"). The parent decides that a step happened and
 * changes `slot` by one in the same update as `current`; the old page then slides out as the new one slides in.
 *
 * Every page keeps the place it was given (slot × width) for as long as it is mounted, and only the shared offset
 * animates, so nothing is ever re-centered and no frame can show the wrong page. The neighbors are mounted beside
 * the current page, so their pictures are ready before they slide in; they are hidden from touch and screen readers.
 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReduceMotionNav } from '../../navigation/reduceMotionNav';

export const STEP_SLIDE_MS = 300;
const PAGE_GAP = 8;

function Page({ offset, at, shown, children }: { offset: Animated.Value; at: number; shown: boolean; children: ReactNode }) {
  const translateX = useMemo(() => Animated.add(offset, at), [offset, at]);
  return (
    <Animated.View
      style={[shown ? null : styles.beside, { transform: [{ translateX }] }]}
      pointerEvents={shown ? 'auto' : 'none'}
      aria-hidden={!shown}
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
    >
      {children}
    </Animated.View>
  );
}

export function StepSlide<T extends { id: string }>({
  slot,
  width: pageWidth,
  prev,
  current,
  next,
  renderPage,
}: {
  slot: number;
  width: number;
  prev: T | null;
  current: T;
  next: T | null;
  renderPage: (item: T) => ReactNode;
}) {
  // A small gap, so a rounded edge never shows a hairline of the neighbor.
  const width = pageWidth + PAGE_GAP;
  const offset = useRef(new Animated.Value(-slot * width)).current;
  const was = useRef({ slot, width });
  const still = useReduceMotionNav();
  useEffect(() => {
    const stepped = was.current.slot !== slot && was.current.width === width;
    was.current = { slot, width };
    if (!stepped || still) {
      offset.setValue(-slot * width);
      return undefined;
    }
    const run = Animated.timing(offset, {
      toValue: -slot * width,
      duration: STEP_SLIDE_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    run.start();
    return () => run.stop();
  }, [offset, slot, width, still]);
  const pages = [
    { item: prev, at: slot - 1 },
    { item: current, at: slot },
    { item: next, at: slot + 1 },
  ];
  return (
    <View style={styles.clip}>
      {pages.map(({ item, at }) =>
        item ? (
          <Page key={item.id} offset={offset} at={at * width} shown={at === slot}>
            {renderPage(item)}
          </Page>
        ) : null,
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  beside: { position: 'absolute', top: 0, left: 0, right: 0 },
});
