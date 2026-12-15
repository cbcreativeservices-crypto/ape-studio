/**
 * Grounding & Electrical lab — the words laid over a card drawing, kept out
 * of a screen reader's way (owner answer F1, 2026-12-15; the same fix the
 * Safety lab has in safety/art/figureWords.tsx, code audit S-C-011).
 *
 * A card drawing (Lessons 2, 5, 9, 11, 12) is ONE image with a full spoken
 * label. The words over it (FigLabels: "L", "N", "PE", "MIXER" …) are separate
 * Text views, and VoiceOver / TalkBack read each of them as a loose item after
 * the label. `pointerEvents="none"` does not hide a view from a screen reader,
 * so the label-only layer is wrapped here and hidden. Touch spots, walk
 * anchors and a live region (Lesson 9's RISK LABEL) stay OUTSIDE this wrapper:
 * each keeps its own voice and stays reachable.
 *
 * The wrapper fills the drawing's frame, so the words sit exactly where they
 * did, and it takes no touches. The stage drawings (Lessons 1, 3, 4, 6, 7, 8,
 * 10) need none: their words already sit INSIDE the one accessible image.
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
