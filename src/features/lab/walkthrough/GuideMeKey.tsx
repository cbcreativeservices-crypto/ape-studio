/**
 * "Guide me" (owner decision H2, 2026-11-29) — two ways in:
 *
 *   GuideMeMenu   — what the header ⓘ opens on a page with a walk: a small
 *                   popup (never a pulldown) with GUIDE ME FROM THE START, the
 *                   walk's cards and steps (tap one to start there; numbered
 *                   "1", "2" with the step's own words, never "N of total")
 *                   and EXPLAIN THIS SCREEN (today's stepped guide). Drawn in
 *                   the screen's own tree, not a native Modal (no
 *                   Modal-on-Modal); one tap off the card, ✕ or Android BACK
 *                   closes it.
 *   GuideMeButton — the large, spelled-out button on the page itself, so it
 *                   is easy to find: "▶ GUIDE ME STEP BY STEP".
 */
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../theme/tokens';
import { useBackWhileFocused } from '../../../lib/useBackWhileFocused';
import { SCREEN_GUIDE_KEY_LABEL } from '../screenGuide/types';
import { useGuideRegion } from '../screenGuide/guideRegions';
import { walkItemLabel, type WalkItem } from './flow';
import { requestWalkStart } from './walkFocus';

export const GUIDE_ME_TEXT = {
  title: 'GUIDE ME',
  fromStart: '▶ GUIDE ME FROM THE START',
  jump: 'OR START AT',
  explain: 'ⓘ EXPLAIN THIS SCREEN',
  button: '▶ GUIDE ME STEP BY STEP',
  buttonSub: 'Shows you each control, one at a time.',
} as const;

export function GuideMeMenu({
  title,
  items,
  onClose,
  onStart,
  onJump,
  onExplain,
}: {
  title: string;
  items: readonly WalkItem[];
  onClose: () => void;
  onStart: () => void;
  onJump: (at: number) => void;
  onExplain: () => void;
}) {
  useBackWhileFocused(true, () => {
    onClose();
    return true;
  });
  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {/* One tap off the card closes it (the house popup rule). */}
      <Pressable style={[StyleSheet.absoluteFill, styles.dim]} onPress={onClose} accessible={false} />
      <View style={styles.slot} pointerEvents="box-none">
        <View style={styles.card}>
          <View style={styles.head}>
            <Text style={styles.headText} accessibilityRole="header" numberOfLines={2}>
              {GUIDE_ME_TEXT.title} · {title}
            </Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeX} accessibilityRole="button" accessibilityLabel="Close">
              <Text style={styles.closeXText}>✕</Text>
            </Pressable>
          </View>
          <Pressable onPress={onStart} style={[styles.btn, styles.primary]} accessibilityRole="button" accessibilityLabel="Guide me from the start">
            <Text style={[styles.btnText, styles.primaryText]}>{GUIDE_ME_TEXT.fromStart}</Text>
          </Pressable>
          <Text style={styles.label}>{GUIDE_ME_TEXT.jump}</Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.listBody}>
            {items.map((it, i) =>
              it.kind === 'free' ? null : (
                <Pressable
                  key={i}
                  onPress={() => onJump(i)}
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`Start at ${walkItemLabel(it)}`}
                >
                  <Text style={it.kind === 'step' ? styles.rowText : styles.rowHead} numberOfLines={3}>
                    {walkItemLabel(it)}
                  </Text>
                </Pressable>
              ),
            )}
          </ScrollView>
          <Pressable onPress={onExplain} style={styles.btn} accessibilityRole="button" accessibilityLabel={SCREEN_GUIDE_KEY_LABEL}>
            <Text style={styles.btnText}>{GUIDE_ME_TEXT.explain}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

/** The large button at the top of the page (H2). It only asks the page's
 *  walk host to start; with no host it does nothing. */
export function GuideMeButton({ walkId }: { walkId: string }) {
  // A tap target (tapTargets.ts): the intro card's GUIDE ME line names it.
  const ref = useRef<View>(null);
  useGuideRegion('guideMe', ref);
  return (
    <Pressable
      ref={ref}
      onPress={() => requestWalkStart(walkId)}
      style={({ pressed }) => [styles.big, pressed && styles.bigPressed]}
      accessibilityRole="button"
      accessibilityLabel="Guide me step by step. Shows you each control, one at a time."
    >
      <Text style={styles.bigText}>{GUIDE_ME_TEXT.button}</Text>
      <Text style={styles.bigSub}>{GUIDE_ME_TEXT.buttonSub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 95, elevation: 95 },
  dim: { backgroundColor: 'rgba(0,0,0,0.62)' },
  slot: { position: 'absolute', top: 0, bottom: 0, left: 12, right: 12, alignItems: 'center', justifyContent: 'center' },
  card: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '82%',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.6)',
    backgroundColor: '#101014',
    padding: 13,
    gap: 9,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headText: { flex: 1, fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.1, color: colors.amber },
  closeX: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center' },
  closeXText: { fontFamily: fonts.barlowSemiBold, fontSize: 14, color: colors.textSecondary },
  label: { fontFamily: fonts.oswaldSemiBold, fontSize: 11, letterSpacing: 1.2, color: colors.textSub, marginTop: 2 },
  list: { flexGrow: 0, flexShrink: 1 },
  listBody: { gap: 6 },
  row: { borderWidth: 1, borderColor: '#2a2a31', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#15151a' },
  rowPressed: { backgroundColor: '#23232a' },
  rowHead: { fontFamily: fonts.oswaldSemiBold, fontSize: 12, letterSpacing: 1, color: colors.textSecondary },
  rowText: { fontFamily: fonts.barlowMedium, fontSize: 13, lineHeight: 17, color: colors.textPrimary },
  btn: { minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: '#2a2a31', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  primary: { borderColor: 'rgba(255,198,77,.5)', backgroundColor: 'rgba(255,198,77,.12)' },
  btnText: { fontFamily: fonts.oswaldSemiBold, fontSize: 12.5, letterSpacing: 1.1, color: colors.textSecondary },
  primaryText: { color: colors.amber },
  big: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,198,77,.6)',
    backgroundColor: 'rgba(255,198,77,.1)',
    paddingVertical: 9,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
  },
  bigPressed: { backgroundColor: 'rgba(255,198,77,.2)' },
  bigText: { fontFamily: fonts.oswaldSemiBold, fontSize: 14, letterSpacing: 1.2, color: colors.amber },
  bigSub: { fontFamily: fonts.barlowMedium, fontSize: 12.5, lineHeight: 16, color: colors.textSecondary },
});
