/**
 * Page group A drawings — the KEY strip (the Lesson 1 pilot's KeyStrip with
 * the symbols handed in). Every line of the lesson's figure.key, in order,
 * each with the symbol the drawing uses for it; a line whose symbol is not
 * in the picture on screen right now is drawn dimmer (never hidden). On a
 * short glass the key scrolls inside the display (▼ MORE, END OF THE KEY).
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Canvas, Group, Line, Rect as SkRect, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import type { KeyLayout, Rect } from './geometry';

const KEY_BG = '#0c0c10';
const PRINT = '#e9eaee';

// The KEY is part of the drawing: its rows are laid out for this text size, so the phone's own text size
// must not grow them (at Large the words shrank to about 4 pt on the Pixel, 2026-12-25). FULL SCREEN enlarges it.
// allowFontScaling, not maxFontSizeMultiplier: on Android the multiplier leaves lineHeight growing, so the row overflows.
export function KeyStripA({
  w,
  layout,
  shown,
  ts,
  items,
  swatch,
  here,
  letter,
  note,
}: {
  w: number;
  layout: KeyLayout;
  shown: number;
  ts: number;
  /** The lesson's figure.key, in order. */
  items: readonly string[];
  /** The Skia symbol for key line i, drawn in its swatch box. */
  swatch: (i: number, r: Rect) => ReactNode;
  /** Is key line i's symbol in the picture on screen now? */
  here: (i: number) => boolean;
  /** A text symbol for key line i (a letter or word drawn over the swatch). */
  letter?: (i: number) => { text: string; color: string } | null;
  /** The small note at the right of the KEY head (what the dim lines mean). */
  note?: string;
}) {
  const label = `Key: ${items.map((t) => t.replace(/\.$/, '')).join('; ')}.`;
  const body = (
    <View pointerEvents="none" style={{ width: w, height: layout.height }}>
      <Canvas style={{ width: w, height: layout.height }}>
        <SkRect x={0} y={0} width={w} height={layout.height} color={KEY_BG} />
        <Line p1={vec(0, 0.5)} p2={vec(w, 0.5)} color="#26262d" strokeWidth={1} />
        {layout.cells.map((c) => (
          <SwatchGroup key={c.i} dim={!here(c.i)}>
            {swatch(c.i, c.swatch)}
          </SwatchGroup>
        ))}
      </Canvas>
      <Text allowFontScaling={false} style={[styles.keyHead, { fontSize: 10 * ts, top: 3 * ts, left: 8 * ts }]}>KEY</Text>
      {note ? <Text allowFontScaling={false} style={[styles.keyNote, { fontSize: 9.5 * ts, top: 3.5 * ts, right: 8 * ts }]}>{note}</Text> : null}
      {layout.cells.map((c) => {
        const text = items[c.i];
        if (text == null) return null;
        const l = letter?.(c.i) ?? null;
        return (
          <View key={c.i} style={[StyleSheet.absoluteFill, { opacity: here(c.i) ? 1 : 0.55 }]}>
            {l ? (
              <Text allowFontScaling={false}
                {...fitValue(11 * ts)}
                style={{ position: 'absolute', left: c.swatch.x - 2 * ts, top: c.swatch.y - 2 * ts, width: c.swatch.w + 4 * ts, textAlign: 'center', color: l.color, fontFamily: fonts.mono, fontSize: 11 * ts, lineHeight: c.swatch.h + 4 * ts }}
              >
                {l.text}
              </Text>
            ) : null}
            <View style={{ position: 'absolute', left: c.textX, top: c.y, width: Math.max(10, c.x + c.w - c.textX - 2 * ts), height: 15 * ts * c.lines, justifyContent: 'center' }}>
              <Text allowFontScaling={false} {...(c.lines > 1 ? { numberOfLines: c.lines } : fitValue(layout.fs))} style={{ color: PRINT, fontFamily: fonts.barlowMedium, fontSize: layout.fs, lineHeight: layout.fs * 1.3 }}>
                {text}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
  if (shown < layout.height - 0.5) {
    return (
      <View style={{ width: w, height: shown }} accessible accessibilityRole="text" accessibilityLabel={label}>
        <ScrollView style={{ width: w, height: shown }} nestedScrollEnabled showsVerticalScrollIndicator persistentScrollbar>
          {body}
          <Text allowFontScaling={false} style={[styles.keyEnd, { fontSize: 9.5 * ts, paddingLeft: 8 * ts }]}>END OF THE KEY</Text>
        </ScrollView>
        <View pointerEvents="none" style={styles.moreTag}>
          <Text allowFontScaling={false} style={[styles.moreText, { fontSize: 9.5 * ts }]}>▼ MORE</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={{ width: w, height: shown }} accessible accessibilityRole="text" accessibilityLabel={label}>
      {body}
    </View>
  );
}

function SwatchGroup({ dim, children }: { dim: boolean; children: ReactNode }) {
  // A symbol not in the picture on screen now is drawn dimmer, never hidden.
  return <Group opacity={dim ? 0.5 : 1}>{children}</Group>;
}

const styles = StyleSheet.create({
  keyHead: { position: 'absolute', color: colors.amber, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1.4 },
  keyNote: { position: 'absolute', color: '#8f929b', fontFamily: fonts.oswaldMedium, letterSpacing: 0.6 },
  keyEnd: { paddingLeft: 8, paddingVertical: 3, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: '#6e7280', backgroundColor: KEY_BG },
  moreTag: { position: 'absolute', right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: 'rgba(12,12,16,0.92)', borderTopLeftRadius: 4 },
  moreText: { fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: colors.amber },
});
