/**
 * Electronics Workbench lab — the drawing's KEY (owner rule 2026-11-12: a drawing always carries its key).
 *
 * The Grounding lab's KeyStrip (art/sharedB/parts.tsx), with one difference: a line takes as many lines as it
 * needs, it is never cut after two (bench/keyStrip.ts says why and holds the layout). Everything else is the
 * same on purpose: the header, the swatch box, the dimmer line for a mark that is not in the picture on screen,
 * the scroll inside the display with ▼ MORE and END OF THE KEY.
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Canvas, Group, Line, Rect, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../theme/tokens';
import { fitValue, MIN_DISPLAY_PT } from '../../../../theme/legibility';
import { INK, type KeyCellSpec } from '../../grounding/art/sharedB/parts';
import { LINE_H, type KeyLayoutEW } from './keyStrip';

// The KEY is part of the drawing: its rows are laid out for this text size, so the phone's own text size
// must not grow them (at Large the words shrank to about 4 pt on the Pixel, 2026-12-25). FULL SCREEN enlarges it.
// allowFontScaling, not maxFontSizeMultiplier: on Android the multiplier leaves lineHeight growing, so the row overflows.
export function KeyStripEW({
  w,
  layout,
  shown,
  ts,
  items,
  cells,
}: {
  w: number;
  layout: KeyLayoutEW;
  /** The height the strip is given in the display (the shared split's). */
  shown: number;
  ts: number;
  /** The lesson's figure.key, in order (exactly the drawing's key lines). */
  items: readonly string[];
  cells: readonly KeyCellSpec[];
}) {
  // True once the key has been scrolled to its last line (only used when the key scrolls).
  const [atEnd, setAtEnd] = useState(false);
  const label = `Key: ${items.map((t) => t.replace(/\.$/, '')).join('; ')}.`;
  // A line the layout gave n lines may shrink a little before it would ever be cut, never under 9 pt.
  const shrink = Math.min(1, Math.ceil((MIN_DISPLAY_PT / layout.fs) * 1000) / 1000);
  const body = (
    <View pointerEvents="none" style={{ width: w, height: layout.height }}>
      <Canvas style={{ width: w, height: layout.height }}>
        <Rect x={0} y={0} width={w} height={layout.height} color={INK.keyBg} />
        <Line p1={vec(0, 0.5)} p2={vec(w, 0.5)} color="#26262d" strokeWidth={1} />
        {layout.cells.map((c) => {
          const spec = cells[c.i];
          if (!spec) return null;
          const k = c.swatch.h / 12;
          return (
            <Group key={c.i} opacity={spec.here ? 1 : 0.5} transform={[{ translateX: c.swatch.x }, { translateY: c.swatch.y }, { scale: k }]}>
              {spec.swatch}
            </Group>
          );
        })}
      </Canvas>
      <Text allowFontScaling={false} style={[styles.keyHead, { fontSize: 10 * ts, top: 3 * ts, left: 8 * ts }]}>KEY</Text>
      {layout.cells.map((c) => {
        const spec = cells[c.i];
        const text = items[c.i];
        if (!spec || text == null) return null;
        return (
          <View key={c.i} style={[StyleSheet.absoluteFill, { opacity: spec.here ? 1 : 0.55 }]}>
            {spec.letter ? (
              <Text allowFontScaling={false} style={{ position: 'absolute', left: c.swatch.x, top: c.swatch.y - 2 * ts, width: c.swatch.w, textAlign: 'center', color: spec.letterColor ?? INK.amber, fontFamily: fonts.mono, fontSize: 11 * ts, lineHeight: c.swatch.h + 4 * ts }}>
                {spec.letter}
              </Text>
            ) : null}
            <View style={{ position: 'absolute', left: c.textX, top: c.y, width: c.textW, height: c.h, justifyContent: 'center' }}>
              <Text allowFontScaling={false}
                {...(c.lines > 1 ? { numberOfLines: c.lines, adjustsFontSizeToFit: true, minimumFontScale: shrink } : fitValue(layout.fs))}
                style={{ color: INK.print, fontFamily: fonts.barlowMedium, fontSize: layout.fs, lineHeight: layout.fs * LINE_H }}
              >
                {text}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
  if (shown < layout.height - 0.5) {
    // The key is taller than its share of the display: it scrolls INSIDE the display, every line still there.
    return (
      <View style={{ width: w, height: shown }} accessible accessibilityRole="text" accessibilityLabel={label}>
        <ScrollView
          style={{ width: w, height: shown }}
          nestedScrollEnabled
          showsVerticalScrollIndicator
          persistentScrollbar
          scrollEventThrottle={32}
          onContentSizeChange={() => setAtEnd(false)}
          onScroll={(e) => {
            const n = e.nativeEvent;
            setAtEnd(n.contentOffset.y + n.layoutMeasurement.height >= n.contentSize.height - 1);
          }}
        >
          {body}
          <Text allowFontScaling={false} style={[styles.keyEnd, { fontSize: 9.5 * ts, paddingLeft: 8 * ts }]}>END OF THE KEY</Text>
        </ScrollView>
        {/* ▼ MORE says there is more key below. At the end of the key it would be false, so it goes (seen on screen
            2026-12-15: both "END OF THE KEY" and "▼ MORE" on one row). */}
        {atEnd ? null : (
          <View pointerEvents="none" style={styles.moreTag}>
            <Text allowFontScaling={false} style={[styles.moreText, { fontSize: 9.5 * ts }]}>▼ MORE</Text>
          </View>
        )}
      </View>
    );
  }
  return (
    <View style={{ width: w, height: shown, backgroundColor: INK.keyBg }} accessible accessibilityRole="text" accessibilityLabel={label}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  keyHead: { position: 'absolute', color: colors.amber, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1.4 },
  keyEnd: { paddingLeft: 8, paddingVertical: 3, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: '#6e7280', backgroundColor: INK.keyBg },
  moreTag: { position: 'absolute', right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: 'rgba(12,12,16,0.92)', borderTopLeftRadius: 4 },
  moreText: { fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: colors.amber },
});
