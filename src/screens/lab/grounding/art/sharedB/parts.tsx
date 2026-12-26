/**
 * Grounding & Electrical lab, page group B (Lessons 7, 8, 10) — the pieces
 * every group-B drawing shares, matched to the approved Lesson 1 pilot
 * (art/circuit/scene.tsx):
 *
 *   Lbl       — a word laid over the canvas at a fixed point size (≥ 9 pt via
 *               fitValue for values; × the full-screen text scale), placed
 *               from the drawing's own anchors.
 *   KeyStrip  — the drawing's KEY, always part of the drawing (owner rule
 *               2026-11-12): exactly the lesson's figure.key in its order, a
 *               small drawn symbol per line; lines whose symbol is not in the
 *               picture on screen are drawn dimmer; it scrolls INSIDE the
 *               display on a short glass with every line still there.
 *   PeMark    — the protective-earth mark (the earth symbol in a circle),
 *   ChassisMark — the chassis / frame mark (a bar with three hatches),
 *   Chevron   — a small arrowhead for a path.
 *
 * Polarity, grounding and earth marks follow the usual symbol shapes; their
 * meaning is always also written in words (never shape or color alone).
 */
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Canvas, Circle, Group, Line, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { colors, fonts } from '../../../../../theme/tokens';
import { fitValue } from '../../../../../theme/legibility';
import type { KeyLayout } from '../keyStripA/geometry';
import type { Rect as R } from './fit';
import { BraidTube } from './finish';

export const INK = {
  glass: '#0b0c0f',
  keyBg: '#0c0c10',
  print: '#e9eaee',
  dim: '#a6a8b0',
  faint: '#6e7280',
  amber: colors.amber,
  blue: '#6fa8ff',
  green: '#5bff85',
  red: '#ff6b5e',
  orange: '#ff9a3c',
  steel: '#8d929c',
  shield: '#c3c8d2',
  pe: '#7fe39a',
} as const;

export const mk = (d: string) => Skia.Path.MakeFromSVGString(d) ?? Skia.Path.Make();

/* ── words over the canvas ───────────────────────────────────────────────── */

export function Lbl({
  x,
  y,
  fs,
  color,
  children,
  face = 'label',
  align = 'center',
  width = 170,
  value = false,
  wrap = false,
  tight = false,
}: {
  x: number;
  y: number;
  fs: number;
  color: string;
  children: string;
  face?: 'label' | 'mono' | 'body';
  align?: 'center' | 'left' | 'right';
  width?: number;
  value?: boolean;
  /** Two lines, centered on y, when the words need them (never cut off). */
  wrap?: boolean;
  /** No letter spacing (a long line in a tight row). */
  tight?: boolean;
}) {
  const family = face === 'mono' ? fonts.mono : face === 'body' ? fonts.barlowMedium : fonts.oswaldMedium;
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  // Never under 9 pt (the display-text floor): a smaller ask is lifted to 9.
  const size = Math.max(9, fs);
  const spacing = face === 'label' && !tight ? 0.5 : 0;
  const two = wrap && children.length * (size * 0.55 + spacing) > width;
  return (
    <Text allowFontScaling={false}
      {...(two ? { numberOfLines: 2 } : value ? fitValue(size) : { numberOfLines: 1 })}
      style={{ position: 'absolute', left, top: y - size * 0.72 - (two ? size * 0.675 : 0), width, textAlign: align, color, fontFamily: family, fontSize: size, lineHeight: size * 1.35, letterSpacing: spacing }}
    >
      {children}
    </Text>
  );
}

/* ── marks (drawn in DU around their origin) ─────────────────────────────── */

/** Protective earth: the earth symbol inside a circle. `at` is the center. */
export function PeMark({ x, y, color = INK.pe, k = 1 }: { x: number; y: number; color?: string; k?: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale: k }]}>
      <Circle cx={0} cy={0} r={6} style="stroke" strokeWidth={0.9} color={color} />
      <Line p1={vec(0, -4.4)} p2={vec(0, -1.2)} color={color} strokeWidth={0.9} />
      <Line p1={vec(-3.6, -1.2)} p2={vec(3.6, -1.2)} color={color} strokeWidth={0.9} />
      <Line p1={vec(-2.4, 0.9)} p2={vec(2.4, 0.9)} color={color} strokeWidth={0.9} />
      <Line p1={vec(-1.2, 3)} p2={vec(1.2, 3)} color={color} strokeWidth={0.9} />
    </Group>
  );
}

/** Chassis / frame: a stem down to a bar with three hatches. `at` is the top
 *  of the stem. */
export function ChassisMark({ x, y, color = INK.steel, k = 1 }: { x: number; y: number; color?: string; k?: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale: k }]}>
      <Line p1={vec(0, 0)} p2={vec(0, 4)} color={color} strokeWidth={1} />
      <Line p1={vec(-5, 4)} p2={vec(5, 4)} color={color} strokeWidth={1.1} />
      {[-5, 0, 5].map((dx) => (
        <Line key={dx} p1={vec(dx, 4)} p2={vec(dx - 2.6, 7.6)} color={color} strokeWidth={0.9} />
      ))}
    </Group>
  );
}

const CHEVRON_D = 'M-3.4 -3.4 L2.8 0 L-3.4 3.4 L-1.6 0 Z';
/** A small arrowhead at (x, y) pointing along `a` (radians). */
export function Chevron({ x, y, a, color, k = 1 }: { x: number; y: number; a: number; color: string; k?: number }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: a }, { scale: k }]}>
      <Path path={mk(CHEVRON_D)} color={color} />
      <Path path={mk(CHEVRON_D)} style="stroke" strokeWidth={0.6} color="#0a1426" />
    </Group>
  );
}
export const CHEVRON_PATH = CHEVRON_D;

/* ── the KEY (always part of the drawing) ────────────────────────────────── */

export type KeyCellSpec = {
  /** Is this line's symbol in the picture on screen? (dimmer when not) */
  here: boolean;
  /** The symbol, drawn in its 24 × 12 swatch box. */
  swatch: ReactNode;
  /** A letter or number drawn as text over the swatch, when that is the symbol. */
  letter?: string;
  letterColor?: string;
};

// The KEY is part of the drawing: its rows are laid out for this text size, so the phone's own text size
// must not grow them (at Large the words shrank to about 4 pt on the Pixel, 2026-12-25). FULL SCREEN enlarges it.
// allowFontScaling, not maxFontSizeMultiplier: on Android the multiplier leaves lineHeight growing, so the row overflows.
export function KeyStrip({
  w,
  layout,
  shown,
  ts,
  items,
  cells,
  note,
}: {
  w: number;
  layout: KeyLayout;
  shown: number;
  ts: number;
  /** The lesson's figure.key, in order (exactly the drawing's key lines). */
  items: readonly string[];
  cells: readonly KeyCellSpec[];
  /** The short line top right ("DIM LINES: …"). */
  note?: string;
}) {
  const label = `Key: ${items.map((t) => t.replace(/\.$/, '')).join('; ')}.`;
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
      {note ? <Text allowFontScaling={false} style={[styles.keyNote, { fontSize: 9.5 * ts, top: 3.5 * ts, right: 8 * ts }]}>{note}</Text> : null}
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
            <View style={{ position: 'absolute', left: c.textX, top: c.y, width: Math.max(10, c.x + c.w - c.textX - 2 * ts), height: 15 * ts * c.lines, justifyContent: 'center' }}>
              <Text allowFontScaling={false} {...(c.lines === 2 ? { numberOfLines: 2 } : fitValue(layout.fs))} style={{ color: INK.print, fontFamily: fonts.barlowMedium, fontSize: layout.fs, lineHeight: layout.fs * 1.3 }}>
                {text}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
  if (shown < layout.height - 0.5) {
    // A short glass: the key scrolls INSIDE the display, every line still there.
    return (
      <View style={{ width: w, height: shown }} accessible accessibilityRole="text" accessibilityLabel={label}>
        <ScrollView style={{ width: w, height: shown }} nestedScrollEnabled showsVerticalScrollIndicator persistentScrollbar>
          {body}
          {/* its left padding follows the full-screen text scale like every other key measure (it was a fixed 8 pt) */}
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

/* ── swatches shared by more than one key (24 × 12 design box) ────────────── */

export function SwPe(): ReactNode {
  return (
    <Group>
      <Line p1={vec(0, 6)} p2={vec(10, 6)} color={INK.pe} strokeWidth={1.4} />
      <PeMark x={16} y={6} k={0.85} />
    </Group>
  );
}
export function SwChassis(): ReactNode {
  return (
    <Group>
      <Rect x={1} y={1} width={11} height={10} style="stroke" strokeWidth={1.2} color={INK.steel} />
      <ChassisMark x={18} y={1} k={0.9} />
    </Group>
  );
}
export function SwPair(): ReactNode {
  return (
    <Group>
      <Line p1={vec(0, 4)} p2={vec(24, 4)} color={INK.amber} strokeWidth={1.4} />
      <Line p1={vec(0, 8)} p2={vec(24, 8)} color="#d9a43a" strokeWidth={1.4} />
    </Group>
  );
}
export function SwShield(): ReactNode {
  return (
    <Group>
      <Line p1={vec(0, 6)} p2={vec(24, 6)} color="#5b5f68" strokeWidth={3.4} />
      <Path path={mk('M0 4.6 L2 7.4 M3 4.6 L5 7.4 M6 4.6 L8 7.4 M9 4.6 L11 7.4 M12 4.6 L14 7.4 M15 4.6 L17 7.4 M18 4.6 L20 7.4 M21 4.6 L23 7.4')} style="stroke" strokeWidth={0.7} color={INK.shield} />
    </Group>
  );
}
export function SwArrows(color: string): ReactNode {
  return (
    <Group>
      <Line p1={vec(0, 6)} p2={vec(24, 6)} color="rgba(111,168,255,0.35)" strokeWidth={1} />
      <Chevron x={7} y={6} a={0} color={color} k={1} />
      <Chevron x={18} y={6} a={0} color={color} k={1} />
    </Group>
  );
}

/** A shield conductor drawn as a braid: a dark band with silver hatching. */
export function braidD(x0: number, x1: number, y: number): string {
  let d = '';
  for (let x = x0; x < x1 - 1; x += 3) d += `M${x} ${y - 1.4} L${x + 2} ${y + 1.4} `;
  return d.trim();
}

export function Braid({ x0, x1, y }: { x0: number; x1: number; y: number }) {
  if (x1 - x0 < 1) return null;
  // A tinned-copper braid drawn as a tube: crossing strands, a lit top and a
  // shaded underside (the finish shared by every drawing).
  return (
    <Group>
      <Line p1={vec(x0, y + 0.8)} p2={vec(x1, y + 0.8)} color="rgba(0,0,0,0.45)" strokeWidth={4.6} strokeCap="butt" />
      <BraidTube x0={x0} x1={x1} y={y} h={4.2} />
    </Group>
  );
}

export type { R };

const styles = StyleSheet.create({
  keyHead: { position: 'absolute', color: colors.amber, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1.4 },
  keyNote: { position: 'absolute', color: '#8f929b', fontFamily: fonts.oswaldMedium, letterSpacing: 0.6 },
  keyEnd: { paddingLeft: 8, paddingVertical: 3, fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: '#6e7280', backgroundColor: INK.keyBg },
  moreTag: { position: 'absolute', right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: 'rgba(12,12,16,0.92)', borderTopLeftRadius: 4 },
  moreText: { fontFamily: fonts.oswaldSemiBold, letterSpacing: 1, color: colors.amber },
});
