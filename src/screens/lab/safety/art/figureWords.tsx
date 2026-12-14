/**
 * Pro Audio Safety Lab — the words laid over a drawing, kept out of a screen
 * reader's way (code audit S-C-011, 2026-12-14).
 *
 * A drawing is ONE image with a full spoken label (its caption). The words
 * over it (FigLabels: "STAGE", "1", "2", "3" …) are separate Text views, and
 * VoiceOver / TalkBack read each of them as a loose item after the label:
 * eighteen stops on Lesson 1 that say nothing new. `pointerEvents="none"`
 * does not hide a view from a screen reader, so the label-only layer is
 * wrapped here and hidden. Touch spots and walk anchors stay OUTSIDE this
 * wrapper: each keeps its own label and stays reachable.
 *
 * The wrapper fills the drawing's frame, so the words sit exactly where they
 * did, and it takes no touches.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function FigWords({ children }: { children: ReactNode }) {
  return (
    <View style={styles.fill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 },
});
